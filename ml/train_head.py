"""HeadNet: where is the head in a cut-out pet? 4-channel 96 px input (colour x alpha, alpha), output box centre and size, relative to the cut-out.

The movies use it to keep faces in frame and out from behind the other animal. Data: Oxford-IIIT Pet head boxes, which exist for the
trainval split only. Same 10% held-out photos as PetCut choose the number of epochs; a second 10% is scored once."""

import json, os, xml.etree.ElementTree as ET
from pathlib import Path
import numpy as np, torch, torch.nn as nn, torch.nn.functional as F
from PIL import Image
from concurrent.futures import ThreadPoolExecutor
from train_petcut import ROOT, split_trainval

N = 96
WEB = Path(__file__).parents[1] / "web/models"


def item(r):
    x = ROOT / "pets/annotations/xmls" / f"{r[0]}.xml"
    if not x.exists():
        return None
    b = ET.parse(x).find(".//bndbox")
    hb = np.array([float(b.find(k).text) for k in ("xmin", "ymin", "xmax", "ymax")])
    im, tm = Image.open(ROOT / "pets/images" / f"{r[0]}.jpg").convert("RGB"), np.asarray(
        Image.open(ROOT / "pets/annotations/trimaps" / f"{r[0]}.png")
    )
    fg = tm != 2
    if not fg.any():
        return None
    ys, xs = np.nonzero(fg)
    x0, x1, y0, y1 = xs.min(), xs.max() + 1, ys.min(), ys.max() + 1
    w, h = x1 - x0, y1 - y0
    a = Image.fromarray((fg * 255).astype(np.uint8)).crop((x0, y0, x1, y1)).resize((N, N), Image.BILINEAR)
    c = im.crop((x0, y0, x1, y1)).resize((N, N), Image.BILINEAR)
    a = np.asarray(a, np.float32) / 255
    c = np.asarray(c, np.float32) / 255 * a[..., None]
    t = (hb - [x0, y0, x0, y0]) / [w, h, w, h]
    t = np.clip(t, 0, 1)
    return np.concatenate([c, a[..., None]], 2).transpose(2, 0, 1), np.array(
        [(t[0] + t[2]) / 2, (t[1] + t[3]) / 2, t[2] - t[0], t[3] - t[1]], np.float32
    )


def pack(rows):
    with ThreadPoolExecutor(16) as ex:
        q = [z for z in ex.map(item, rows) if z]
    return torch.tensor(np.stack([a for a, _ in q])).cuda().float(), torch.tensor(np.stack([b for _, b in q])).cuda().float()


class HeadNet(nn.Module):
    def __init__(s):
        super().__init__()
        L, c = [], 4
        for o in (16, 32, 48, 64, 96):
            L += [nn.Conv2d(c, o, 3, 1 if c == 4 else 1, 1), nn.BatchNorm2d(o), nn.ReLU(), nn.MaxPool2d(2)]
            c = o
        s.f = nn.Sequential(*L)
        s.o = nn.Sequential(nn.Flatten(), nn.Dropout(0.3), nn.Linear(96 * 9, 64), nn.ReLU(), nn.Linear(64, 4))

    def forward(s, x):
        return torch.sigmoid(s.o(s.f(x)))


def aug(x, t):
    n = len(x)
    t = t.clone()
    fl = torch.rand(n, device="cuda") < 0.5
    x = torch.where(fl[:, None, None, None], x.flip(3), x)
    t[:, 0] = torch.where(fl, 1 - t[:, 0], t[:, 0])
    s, d = (
        1 + 0.2 * torch.rand(n, 2, device="cuda") - 0.1,
        0.12 * torch.rand(n, 2, device="cuda") - 0.06,
    )  # zoom and shift: cut-outs are never boxed as neatly as the labels
    th = torch.zeros(n, 2, 3, device="cuda")
    th[:, 0, 0] = s[:, 0]
    th[:, 1, 1] = s[:, 1]
    th[:, :, 2] = d
    x = F.grid_sample(x, F.affine_grid(th, x.shape, align_corners=False), align_corners=False)
    c = ((t[:, :2] * 2 - 1) - d) / s
    t = torch.cat([(c + 1) / 2, t[:, 2:] / s], 1).clamp(0, 1)
    col = x[:, :3] * (0.6 + 0.8 * torch.rand(n, 1, 1, 1, device="cuda")) * (0.85 + 0.3 * torch.rand(n, 3, 1, 1, device="cuda"))
    return torch.cat([col.clamp(0, 1), x[:, 3:]], 1), t


def score(m, x, t):
    m.eval()
    with torch.no_grad():
        p = (m(x) + m(x.flip(3)) * torch.tensor([-1, 1, 1, 1], device="cuda") + torch.tensor([1, 0, 0, 0], device="cuda")) / 2
    d = p - t
    inside = ((d[:, 0].abs() < t[:, 2] / 2) & (d[:, 1].abs() < t[:, 3] / 2)).float().mean().item()
    clear = (t[:, 0] - 0.5).abs() > 0.1
    side = ((p[:, 0] > 0.5) == (t[:, 0] > 0.5))[clear].float().mean().item()
    g = x[:, 3, :19]
    xs = torch.arange(N, device="cuda") / N
    old = (g * xs).sum((1, 2)) / g.sum((1, 2)).clamp(min=1e-3)
    return dict(inside=inside, side=side, side_top20=((old > 0.5) == (t[:, 0] > 0.5))[clear].float().mean().item(), n=len(x))


if __name__ == "__main__":
    torch.manual_seed(0)
    tr, va = split_trainval()
    rng = np.random.default_rng(0)
    rng.shuffle(tr)
    k = len(va)
    X, Y = pack(tr[k:])
    V = pack(va)
    T = pack(tr[:k])
    m = HeadNet().cuda()
    E = 70
    B = 64
    opt = torch.optim.AdamW(m.parameters(), 2e-3, weight_decay=0.03)
    sch = torch.optim.lr_scheduler.OneCycleLR(opt, 3e-3, E * (len(X) // B))
    best = 0
    for e in range(E):
        m.train()
        q = torch.randperm(len(X), device="cuda")
        for i in range(0, len(X) - B + 1, B):
            x, t = aug(X[q[i : i + B]], Y[q[i : i + B]])
            l = F.smooth_l1_loss(m(x), t, beta=0.05)
            opt.zero_grad()
            l.backward()
            opt.step()
            sch.step()
        if e % 5 == 4:
            s = score(m, *V)
            print(e + 1, {a: round(b, 3) for a, b in s.items()})
            v = s["inside"] + s["side"]
            best, W = (v, {a: b.clone() for a, b in m.state_dict().items()}) if v >= best else (best, W if best else None)
    m.load_state_dict(W)
    r = score(m, *T)
    print("held-out", r)
    m.eval().cpu()
    torch.save(m.state_dict(), WEB.parents[1] / "models/head.pt")
    torch.onnx.export(
        m,
        torch.zeros(1, 4, N, N),
        WEB / "head.onnx",
        input_names=["x"],
        output_names=["head"],
        opset_version=17,
        dynamic_axes={"x": {0: "n"}, "head": {0: "n"}},
        dynamo=False,
    )
    r["kb"] = (WEB / "head.onnx").stat().st_size / 1000
    json.dump(r, open(Path(__file__).parent / "head_metrics.json", "w"), indent=1)
    print(r)
