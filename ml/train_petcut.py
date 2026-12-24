"""PetCut: one small network that (1) cuts a pet out of its photo, (2) says cat / dog / no pet,
(3) embeds the photo so a re-uploaded copy is recognised. Runs in the visitor's browser.

Data: Oxford-IIIT Pet (CC BY-SA 4.0), official split. 10% of trainval is held out for model
selection and thresholds; the official test split is scored once, by eval_petcut.py.
"""

import os, argparse, io, json, math, random, time
from pathlib import Path
import numpy as np, torch, torch.nn as nn, torch.nn.functional as F
from PIL import Image, ImageEnhance
from torchvision.models import mobilenet_v3_large

ROOT = Path(os.environ.get("DF_DATA", Path.home() / ".cache/double-feature"))
WEIGHTS = Path(__file__).parents[1] / "models/petcut.pt"  # what the site runs, before export
S = 320
MEAN, STD = np.array([0.485, 0.456, 0.406], np.float32), np.array([0.229, 0.224, 0.225], np.float32)


def read_split(name):
    rows = []
    for l in (ROOT / "pets/annotations" / f"{name}.txt").read_text().splitlines():
        if l and l[0] != "#":
            n, c, sp, _ = l.split()
            rows.append((n, int(c) - 1, int(sp) - 1))  # species 0 = cat, 1 = dog
    return rows


def split_trainval(seed=0):
    rows, rng, by = read_split("trainval"), random.Random(seed), {}
    for r in rows:
        by.setdefault(r[1], []).append(r)
    tr, va = [], []
    for c in sorted(by):
        rng.shuffle(by[c])
        k = round(len(by[c]) * 0.1)
        va += by[c][:k]
        tr += by[c][k:]
    return tr, va


def load(name, cap=480):
    im = Image.open(ROOT / "pets/images" / f"{name}.jpg").convert("RGB")
    tm = Image.open(ROOT / "pets/annotations/trimaps" / f"{name}.png")
    s = min(1, cap / min(im.size))
    if s < 1:
        z = (round(im.width * s), round(im.height * s))
        im, tm = im.resize(z, Image.BILINEAR), tm.resize(z, Image.NEAREST)
    return im, tm


def soft_mask(tm):
    """trimap 1 = pet, 2 = background, 3 = border; the border becomes 0.5 so edges stay soft."""
    a = np.asarray(tm)
    return np.where(a == 1, 1.0, np.where(a == 3, 0.5, 0.0)).astype(np.float32)


def letterbox(im, size=S, fill=(124, 116, 104), mode=Image.BILINEAR):
    s = size / max(im.size)
    w, h = max(1, round(im.width * s)), max(1, round(im.height * s))
    out = Image.new(im.mode, (size, size), fill)
    x, y = (size - w) // 2, (size - h) // 2
    out.paste(im.resize((w, h), mode), (x, y))
    return out, (x, y, w, h)


def to_tensor(im):
    return torch.from_numpy(((np.asarray(im, np.float32) / 255 - MEAN) / STD).transpose(2, 0, 1).copy())


def jpeg(im, q):
    b = io.BytesIO()
    im.save(b, "JPEG", quality=q)
    b.seek(0)
    return Image.open(b).convert("RGB")


def bg_crop(im, tm, rng):
    """A square with no pet in it: a true 'no pet' example."""
    fg = np.asarray(tm) != 2
    H, W = fg.shape
    I = np.pad(fg.astype(np.int32).cumsum(0).cumsum(1), ((1, 0), (1, 0)))
    for _ in range(40):
        z = rng.randint(80, max(81, int(min(H, W) * 0.7)))
        if z >= min(H, W):
            continue
        x, y = rng.randint(0, W - z), rng.randint(0, H - z)
        if I[y + z, x + z] - I[y, x + z] - I[y + z, x] + I[y, x] == 0:
            return im.crop((x, y, x + z, y + z))
    return None


C = 400  # side of the letterboxed originals kept in GPU memory


class GpuPets:
    """All photos live on the GPU as uint8; every crop, rotation and colour change happens there."""

    def __init__(s, rows, bg=True):
        rng, X, Y, box, s.neg = random.Random(1), [], [], [], []
        for i, (n, _, _) in enumerate(rows):
            im, tm = load(n)
            a, b = letterbox(im, C)
            m, _ = letterbox(tm, C, 2, Image.NEAREST)
            X.append(np.asarray(a))
            Y.append((soft_mask(m) * 2).astype(np.uint8))
            box.append(b)
            if bg:
                x, y, w, h = b
                fg = np.asarray(m) != 2
                I = np.pad(fg.astype(np.int32).cumsum(0).cumsum(1), ((1, 0), (1, 0)))
                k = 0
                for _ in range(30):
                    z = rng.randint(70, max(71, int(min(w, h) * 0.7)))
                    if z >= min(w, h) or k == 3:
                        continue
                    u, v = rng.randint(x, x + w - z), rng.randint(y, y + h - z)
                    if I[v + z, u + z] - I[v, u + z] - I[v + z, u] + I[v, u] == 0:
                        s.neg.append((i, u, v, z, z))
                        k += 1
        s.X = torch.from_numpy(np.stack(X)).permute(0, 3, 1, 2).cuda()
        s.Y = torch.from_numpy(np.stack(Y))[:, None].cuda()
        s.box = torch.tensor(box, dtype=torch.float32).cuda()
        s.sp = torch.tensor([r[2] for r in rows]).cuda()
        s.br = torch.tensor([r[1] for r in rows]).cuda()
        s.neg = torch.tensor(s.neg, dtype=torch.float32).cuda() if s.neg else None
        s.mean, s.std = (torch.tensor(v).view(1, 3, 1, 1).cuda() for v in (MEAN, STD))
        print("negatives", 0 if s.neg is None else len(s.neg), flush=True)

    def views(s, idx, box, neg):
        B = len(idx)
        U = lambda lo, hi: torch.rand(B, device="cuda") * (hi - lo) + lo
        x, y, w, h = box.unbind(1)
        a, r = U(0.45, 1), U(-0.3, 0.3).exp()
        cw, ch = torch.minimum(w, w * a.sqrt() * r), torch.minimum(h, h * a.sqrt() / r)
        cx, cy = x + cw / 2 + U(0, 1) * (w - cw), y + ch / 2 + U(0, 1) * (h - ch)
        side = torch.maximum(cw, ch) / 2
        th = U(-0.26, 0.26) * (U(0, 1) < 0.35)
        f = torch.where(U(0, 1) < 0.5, -1.0, 1.0)
        c, sn = th.cos(), th.sin()
        T = torch.stack(
            [torch.stack([c * side * f, -sn * side, cx], 1), torch.stack([sn * side * f, c * side, cy], 1)], 1
        )  # output [-1,1] -> pixels
        G = F.affine_grid(torch.eye(2, 3, device="cuda")[None].repeat(B, 1, 1), (B, 1, S, S), align_corners=False).view(B, -1, 2)
        P = G @ T[:, :, :2].transpose(1, 2) + T[:, :, 2][:, None]
        q = (P / C * 2 - 1).view(B, S, S, 2)
        inside = (
            ((P[..., 0] - cx[:, None]).abs() <= cw[:, None] / 2) & ((P[..., 1] - cy[:, None]).abs() <= ch[:, None] / 2)
        ).view(B, 1, S, S)
        im = F.grid_sample(s.X[idx].float() / 255, q, mode="bilinear", align_corners=False)
        m = F.grid_sample(s.Y[idx].float() / 2, q, mode="bilinear", align_corners=False)
        v = lambda k, p: (1 + U(-k, k) * (U(0, 1) < p)).view(B, 1, 1, 1)
        im = im * v(0.35, 0.7)
        mu = im.mean((1, 2, 3), keepdim=True)
        im = (im - mu) * v(0.35, 0.7) + mu
        gr = im.mean(1, keepdim=True)
        im = gr + (im - gr) * v(0.45, 0.7) * (U(0, 1) > 0.1).view(B, 1, 1, 1)
        lo = F.interpolate(F.interpolate(im, scale_factor=0.45, mode="bilinear", antialias=True), size=(S, S), mode="bilinear")
        im = torch.where((U(0, 1) < 0.3).view(B, 1, 1, 1), lo, im) + torch.randn_like(im) * (U(0, 0.05) * (U(0, 1) < 0.4)).view(
            B, 1, 1, 1
        )
        im = (im.clamp(0, 1) - s.mean) / s.std * inside
        m = m * inside * (~neg).view(B, 1, 1, 1)
        return im, m[:, 0]

    def batch(s, idx, pneg=0.15):
        neg = torch.rand(len(idx), device="cuda") < pneg
        k = s.neg[torch.randint(len(s.neg), (len(idx),), device="cuda")]
        i = torch.where(neg, k[:, 0].long(), idx)
        box = torch.where(neg[:, None], k[:, 1:], s.box[idx])
        V = [s.views(i, box, neg) for _ in range(2)]
        sp = torch.where(neg, 2, s.sp[i])
        br = torch.where(neg, -1, s.br[i])
        u = torch.arange(len(idx), device="cuda")
        return torch.cat([V[0][0], V[1][0]]), torch.cat([V[0][1], V[1][1]]), sp.repeat(2), br.repeat(2), u.repeat(2)

    def plain(s, i):
        x = F.interpolate(s.X[i].float() / 255, size=(S, S), mode="bilinear", antialias=True)
        return (x - s.mean) / s.std, s.Y[i, 0].float() / 2


class Up(nn.Module):
    def __init__(s, ci, cs, co):
        super().__init__()
        s.skip = nn.Conv2d(cs, co, 1)
        s.inp = nn.Conv2d(ci, co, 1)
        s.f = nn.Sequential(
            nn.Conv2d(co, co, 5, padding=2, groups=co, bias=False),
            nn.BatchNorm2d(co),
            nn.Conv2d(co, co, 1),
            nn.Hardswish(),
            nn.Conv2d(co, co, 3, padding=1, groups=co, bias=False),
            nn.BatchNorm2d(co),
            nn.Conv2d(co, co, 1),
            nn.Hardswish(),
        )

    def forward(s, x, k):
        return s.f(F.interpolate(s.inp(x), scale_factor=2.0, mode="bilinear", align_corners=False) + s.skip(k))


class PetCut(nn.Module):
    TAPS = {1: 16, 3: 24, 6: 40, 12: 112}

    def __init__(s, weights=None):
        super().__init__()
        m = mobilenet_v3_large()
        if weights:
            m.load_state_dict(torch.load(weights, map_location="cpu", weights_only=True))
        s.b = m.features
        s.u1, s.u2, s.u3, s.u4 = Up(960, 112, 128), Up(128, 40, 80), Up(80, 24, 48), Up(48, 16, 32)
        s.mask = nn.Conv2d(32, 1, 3, padding=1)
        s.species = nn.Sequential(nn.Dropout(0.2), nn.Linear(960, 3))
        s.breed = nn.Sequential(nn.Dropout(0.2), nn.Linear(960, 37))
        s.emb = nn.Sequential(nn.Linear(960, 256), nn.Hardswish(), nn.Linear(256, 128))

    def forward(s, x):
        k = {}
        for i, l in enumerate(s.b):
            x = l(x)
            if i in s.TAPS:
                k[i] = x
        g = x.mean((2, 3))
        d = s.u4(s.u3(s.u2(s.u1(x, k[12]), k[6]), k[3]), k[1])
        m = F.interpolate(s.mask(d), scale_factor=2.0, mode="bilinear", align_corners=False)
        return m[:, 0], s.species(g), s.breed(g), F.normalize(s.emb(g), dim=1)


def iou(prob, y):
    """IoU at 0.5 on decided pixels only (the hand-marked border band is left out)."""
    k = y != 0.5
    p, t = (prob > 0.5) & k, (y == 1) & k
    return (p & t).sum((1, 2)) / ((p | t) & k).sum((1, 2)).clamp(min=1)


def seg_loss(l, y):
    p = l.sigmoid()
    d = 1 - (2 * (p * y).sum((1, 2)) + 1) / ((p * p).sum((1, 2)) + (y * y).sum((1, 2)) + 1)
    return F.binary_cross_entropy_with_logits(l, y) + d.mean()


def ntxent(z, ids, t=0.1):
    s = z @ z.T / t
    n = len(z)
    eye = torch.eye(n, dtype=torch.bool, device=z.device)
    pos = (ids[:, None] == ids[None]) & ~eye
    s = s.masked_fill(eye, -1e4)
    return -(s.log_softmax(1)[pos]).mean()


def main():
    ap = argparse.ArgumentParser()
    ap.add_argument("--epochs", type=int, default=45)
    ap.add_argument("--bs", type=int, default=32)
    ap.add_argument(
        "--resume", action="store_true", help="start from models/petcut.pt and fine-tune, with a tenth of the learning rate"
    )
    a = ap.parse_args()
    random.seed(0)
    np.random.seed(0)
    torch.manual_seed(0)
    torch.backends.cudnn.benchmark = True
    out = ROOT / "runs"
    out.mkdir(exist_ok=True)
    tr, va = split_trainval()
    D, V = GpuPets(tr), GpuPets(va, bg=False)
    nb = len(tr) // a.bs
    net = PetCut(None if a.resume else ROOT / "weights/mbv3l_v2.pth")
    if a.resume:
        net.load_state_dict(torch.load(WEIGHTS, map_location="cpu", weights_only=True))
    net = net.cuda()
    slow = 0.1 if a.resume else 1
    ema = PetCut().cuda()
    ema.load_state_dict(net.state_dict())
    ema.eval()
    bb = list(net.b.parameters())
    ids = {id(p) for p in bb}
    rest = [p for p in net.parameters() if id(p) not in ids]
    opt = torch.optim.AdamW([{"params": bb, "lr": 3e-4 * slow}, {"params": rest, "lr": 2e-3 * slow}], weight_decay=0.02)
    T = a.epochs * nb
    sch = torch.optim.lr_scheduler.LambdaLR(opt, lambda i: min(1, (i + 1) / 300) * 0.5 * (1 + math.cos(math.pi * i / T)))
    sc = torch.amp.GradScaler()
    best, log, step = 0, [], 0
    for ep in range(a.epochs):
        net.train()
        t0 = time.time()
        tot = np.zeros(4)
        for ix in torch.randperm(len(tr), device="cuda")[: nb * a.bs].view(nb, a.bs):
            x, y, sp, br, idx = D.batch(ix)
            with torch.autocast("cuda", dtype=torch.float16):
                m, s, b, z = net(x)
            m, s, b, z = m.float(), s.float(), b.float(), z.float()
            L = [
                seg_loss(m, y),
                F.cross_entropy(s, sp),
                F.cross_entropy(b, br, ignore_index=-1, label_smoothing=0.1),
                ntxent(z, idx),
            ]
            loss = 2 * L[0] + 0.5 * L[1] + 0.3 * L[2] + 0.3 * L[3]
            opt.zero_grad(set_to_none=True)
            sc.scale(loss).backward()
            sc.unscale_(opt)
            nn.utils.clip_grad_norm_(net.parameters(), 5.0)
            sc.step(opt)
            sc.update()
            sch.step()
            step += 1
            d = min(0.998, (1 + step) / (10 + step))
            with torch.no_grad():
                for p, q in zip(ema.state_dict().values(), net.state_dict().values()):
                    p.lerp_(q, 1 - d) if p.is_floating_point() else p.copy_(q)
            tot += [float(v.detach()) for v in L]
        I, ok, okb, n = 0.0, 0, 0, 0
        with torch.no_grad():
            for ix in torch.arange(len(va), device="cuda").split(32):
                x, y = V.plain(ix)
                m, sq, bq, _ = ema(x)
                m = F.interpolate(m[:, None], size=(C, C), mode="bilinear")[:, 0]
                I += iou(m.sigmoid(), y).sum().item()
                ok += (sq.argmax(1) == V.sp[ix]).sum().item()
                okb += (bq.argmax(1) == V.br[ix]).sum().item()
                n += len(ix)
        r = dict(
            ep=ep,
            loss=[round(v, 4) for v in tot / nb],
            val_iou=I / n,
            val_species=ok / n,
            val_breed=okb / n,
            sec=round(time.time() - t0),
        )
        log.append(r)
        print(json.dumps(r), flush=True)
        if I / n > best:
            best = I / n
            torch.save(ema.state_dict(), out / "petcut.pt")
        (out / "log.json").write_text(json.dumps(log))


if __name__ == "__main__":
    main()
