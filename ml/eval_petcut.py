"""Scores PetCut once on the official Oxford test split, compares with baselines, exports ONNX (fp16 weights)."""

import json, random, sys
from pathlib import Path
import numpy as np, torch, torch.nn.functional as F, onnx
from onnx import helper, numpy_helper, TensorProto
from PIL import Image, ImageOps, ImageEnhance
from train_petcut import *

HERE = Path(__file__).parent
WEB = HERE.parent / "web/models"
net = PetCut().cuda().eval()
net.load_state_dict(torch.load(ROOT / "runs/petcut.pt", weights_only=True))
_, va = split_trainval()
te = read_split("test")
M = {}


@torch.no_grad()
def run(ims):
    out = [[], [], [], []]
    for i in range(0, len(ims), 64):
        x = torch.stack([to_tensor(letterbox(im)[0]) for im in ims[i : i + 64]]).cuda()
        for o, v in zip(out, net(x)):
            o.append(v.float().cpu())
    return [torch.cat(o) for o in out]


# ---- segmentation and species on the untouched test split, at 400 px, border band excluded
D = GpuPets(te, bg=False)
Dv = GpuPets(va, bg=False)


@torch.no_grad()
def seg(D):
    I, sp, br, mx = [], [], [], []
    for ix in torch.arange(len(D.X), device="cuda").split(64):
        x, y = D.plain(ix)
        m, s, b, _ = net(x)
        p = F.interpolate(m[:, None], size=(C, C), mode="bilinear")[:, 0].sigmoid()
        I.append(iou(p, y).cpu())
        sp.append(s.softmax(1).cpu())
        br.append((b.argmax(1) == D.br[ix]).cpu())
    return torch.cat(I).numpy(), torch.cat(sp).numpy(), torch.cat(br).numpy()


I, sp, br = seg(D)
ysp = D.sp.cpu().numpy()
boot = [np.random.default_rng(i).choice(I, len(I)).mean() for i in range(500)]
M["seg"] = dict(
    n=len(I),
    miou=float(I.mean()),
    ci=[float(np.quantile(boot, q)) for q in (0.025, 0.975)],
    p10=float(np.quantile(I, 0.1)),
    below_70=float((I < 0.7).mean()),
)
M["species"] = dict(
    acc=float((sp[:, :2].argmax(1) == ysp).mean()), breed_acc=float(br.mean()), pet_called_none=float((sp.argmax(1) == 2).mean())
)


# baseline: one centred ellipse in the photo area, size chosen on validation photos
def ell(D, k):
    u = torch.arange(C, device="cuda").float()
    r = []
    for ix in torch.arange(len(D.X), device="cuda").split(256):
        x, y, w, h = D.box[ix].T[..., None, None]
        p = ((u[None, None] - x - w / 2) / (w * k)) ** 2 + ((u[None, :, None] - y - h / 2) / (h * k)) ** 2 < 1
        r.append(iou(p.float(), D.Y[ix, 0].float() / 2).cpu())
    return torch.cat(r).mean().item()


k = max(np.arange(0.25, 0.75, 0.05), key=lambda k: ell(Dv, k))
M["seg"]["baseline_ellipse"] = ell(D, k)

# ---- 'no pet' gate: pet-free crops of test photos the network never saw
G = GpuPets(te, bg=True).neg.cpu().numpy().astype(int)
Xn = D.X.cpu().permute(0, 2, 3, 1).numpy()
neg = [Image.fromarray(Xn[i, y : y + h, x : x + w]) for i, x, y, w, h in G[::3]]
sn = run(neg)[1].softmax(1).numpy()
thr = float(np.quantile(seg(Dv)[1][:, 2], 0.99))
thr = max(0.5, thr)
M["gate"] = dict(
    threshold=thr, n_neg=len(neg), neg_blocked=float((sn[:, 2] > thr).mean()), pets_blocked=float((sp[:, 2] > thr).mean())
)
del D, Dv
torch.cuda.empty_cache()


# ---- duplicate photos: network embedding vs the classic 64-bit difference hash
def dhash(im):
    a = np.asarray(im.convert("L").resize((9, 8), Image.LANCZOS), int)
    return (a[:, 1:] > a[:, :-1]).ravel()


def hdist(A, B):
    return np.minimum((A[0] ^ B[0]).sum(-1), (A[1] ^ B[0]).sum(-1))  # a mirrored copy must not fool the baseline


def crop(im, k, rng):
    w, h = im.size
    a, b = int(w * (1 - k)), int(h * (1 - k))
    x, y = rng.randint(0, w - a), rng.randint(0, h - b)
    return im.crop((x, y, x + a, y + b))


rng = random.Random(7)
T = {
    "resaved": lambda im: jpeg(im.resize((im.width * 2 // 3, im.height * 2 // 3)), 40),
    "mirrored": ImageOps.mirror,
    "cropped 10%": lambda im: crop(im, 0.1, rng),
    "cropped 25%": lambda im: crop(im, 0.25, rng),
    "cropped 40%": lambda im: crop(im, 0.4, rng),
    "recoloured": lambda im: ImageEnhance.Color(ImageEnhance.Brightness(im).enhance(1.25)).enhance(0.5),
    "tilted 8°": lambda im: im.rotate(8, Image.BILINEAR, fillcolor=(255, 255, 255)),
}


def pack(rows):
    ims = [load(r[0], 360)[0] for r in rows]
    return ims, run(ims)[3].numpy(), (np.stack([dhash(i) for i in ims]), np.stack([dhash(ImageOps.mirror(i)) for i in ims]))


rs = random.Random(3)
sub = rs.sample(te, 1200)
_, ev, hv = pack(va)
ims, et, ht = pack(sub)
iu = np.triu_indices(len(ev), 1)
sv = (ev @ ev.T)[iu]
dv = hdist([q[:, None] for q in hv], [q[None] for q in hv])[iu]
FPR = 1e-4
te_cos = float(np.quantile(sv, 1 - FPR))
te_h = int(np.quantile(dv, FPR)) - 1
ju = np.triu_indices(len(et), 1)
st = (et @ et.T)[ju]
dt = hdist([q[:, None] for q in ht], [q[None] for q in ht])[ju]
br = np.array([r[0].rsplit("_", 1)[0] for r in sub])
same = (br[:, None] == br[None])[ju]
M["dup"] = dict(
    target_fpr=FPR,
    cos_threshold=te_cos,
    hash_threshold=te_h,
    fpr_embedding=float((st >= te_cos).mean()),
    fpr_hash=float((dt <= te_h).mean()),
    fpr_same_breed=float((st[same] >= te_cos).mean()),
    fpr_hash_same_breed=float((dt[same] <= te_h).mean()),
    recall={},
)
for n, f in T.items():
    v = [f(i) for i in ims]
    e = run(v)[3].numpy()
    h = np.stack([dhash(i) for i in v])
    M["dup"]["recall"][n] = [float(((e * et).sum(1) >= te_cos).mean()), float((hdist(ht, [h]) <= te_h).mean())]

# ---- export
WEB.mkdir(parents=True, exist_ok=True)


class Wrap(nn.Module):
    def __init__(s):
        super().__init__()
        s.n = net

    def forward(s, x):
        m, sp, b, e = s.n(x)
        return m.sigmoid(), sp.softmax(1), e


f32 = str(ROOT / "runs/petcut32.onnx")
w = Wrap().cpu().eval()
torch.onnx.export(
    w, torch.zeros(1, 3, S, S), f32, input_names=["x"], output_names=["mask", "species", "emb"], opset_version=17, dynamo=False
)
g = onnx.load(f32)
casts = []
for t in list(g.graph.initializer):
    if t.data_type == TensorProto.FLOAT and np.prod(t.dims) > 64:
        a = numpy_helper.to_array(t).astype(np.float16)
        nm = t.name
        g.graph.initializer.remove(t)
        g.graph.initializer.append(numpy_helper.from_array(a, nm + "_h"))
        casts.append(helper.make_node("Cast", [nm + "_h"], [nm], to=TensorProto.FLOAT))
for c in casts[::-1]:
    g.graph.node.insert(0, c)
onnx.checker.check_model(g)
onnx.save(g, str(WEB / "petcut.onnx"))
import onnxruntime as ort

x = to_tensor(letterbox(ims[0])[0])[None]
so = ort.InferenceSession(str(WEB / "petcut.onnx"), providers=["CPUExecutionProvider"]).run(None, {"x": x.numpy()})
with torch.no_grad():
    ref = w(x)
M["export"] = dict(
    kb=(WEB / "petcut.onnx").stat().st_size // 1024, max_abs_diff=[float(np.abs(a - b.numpy()).max()) for a, b in zip(so, ref)]
)
json.dump(M, open(HERE / "petcut_metrics.json", "w"), indent=1)
print(json.dumps(M, indent=1))
