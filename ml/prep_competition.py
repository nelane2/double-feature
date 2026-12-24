"""Reads the competition archive without unpacking it and keeps what training needs outside the project.

The rules forbid passing the data on, so nothing from it goes into the repository or onto the site: only models and totals do.
Input: env DF_ZIP, either petfinder-ai-fur-good.zip or a folder laid out the same way (Kaggle, or a fresh export of listings). Output in DF_DATA/comp: the tables, and PetCut's features of every photo used.
"""

import io, os, sys, zipfile
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np, pandas as pd, torch
from PIL import Image

DATA = Path(os.environ.get("DF_DATA", Path.home() / ".cache/double-feature")) / "comp"
ZIP = os.environ.get("DF_ZIP", str(DATA / "petfinder-ai-fur-good.zip"))
A, P = "petfinder-adoption-prediction/", "petfinder-pawpularity-score/"
S = 320
Z = None
DEV = "cuda" if torch.cuda.is_available() else "cpu"


class Folder:
    """A folder with the few methods of ZipFile used here."""

    def __init__(s, root):
        s.root = Path(root)

    def read(s, name):
        return (s.root / name).read_bytes()

    def open(s, name):
        return open(s.root / name, "rb")

    def namelist(s):
        return [p.relative_to(s.root).as_posix() for p in s.root.rglob("*") if p.is_file()]


source = lambda: Folder(ZIP) if Path(ZIP).is_dir() else zipfile.ZipFile(ZIP)


def square(name):
    """The whole photo on a grey square, exactly as web/js/model.js feeds PetCut."""
    global Z
    Z = Z or source()
    im = Image.open(io.BytesIO(Z.read(name)))
    im.draft("RGB", (S * 2, S * 2))
    im = im.convert("RGB")
    k = S / max(im.size)
    w, h = max(1, round(im.width * k)), max(1, round(im.height * k))
    o = Image.new("RGB", (S, S), (124, 116, 104))
    o.paste(im.resize((w, h), Image.BILINEAR), ((S - w) // 2, (S - h) // 2))
    return np.asarray(o)


def tables():
    z = source()
    for out, name in dict(
        adoption=A + "train/train.csv", paw=P + "train.csv", breeds=A + "breed_labels.csv", colors=A + "color_labels.csv"
    ).items():
        pd.read_csv(z.open(name)).to_csv(DATA / f"{out}.csv", index=False)
    return set(z.namelist())


def features(tag, names):
    """Pooled features (960) and fingerprint (128) of PetCut for each photo, and the pooled features of its mirror image."""
    from train_petcut import MEAN, STD, PetCut, WEIGHTS

    net = PetCut().to(DEV).eval()
    net.load_state_dict(torch.load(WEIGHTS, map_location=DEV, weights_only=True))
    mean, std = (torch.tensor(v).view(1, 3, 1, 1).to(DEV) for v in (MEAN, STD))
    G, M, E, B = [], [], [], 128
    with ProcessPoolExecutor(int(os.environ.get("DF_WORKERS", 5))) as ex, torch.no_grad():
        it = ex.map(square, names, chunksize=32)
        for i in range(0, len(names), B):
            x = torch.from_numpy(np.stack([next(it) for _ in names[i : i + B]])).to(DEV).permute(0, 3, 1, 2).float()
            x = (x / 255 - mean) / std
            with torch.autocast(DEV, dtype=torch.float16, enabled=DEV == "cuda"):
                g = net.b(x).mean((2, 3))
                m = net.b(x.flip(3)).mean((2, 3))
            G.append(g.float().cpu().numpy())
            M.append(m.float().cpu().numpy())
            E.append(torch.nn.functional.normalize(net.emb(g.float()), dim=1).cpu().numpy())
    np.savez(DATA / f"{tag}.npz", names=np.array(names), g=np.concatenate(G), m=np.concatenate(M), e=np.concatenate(E))
    print(tag, len(names), flush=True)


if __name__ == "__main__":
    DATA.mkdir(parents=True, exist_ok=True)
    have = tables()
    ad = pd.read_csv(DATA / "adoption.csv")
    first = lambda i, j=1: f"{A}train_images/{i}-{j}.jpg"
    if sys.argv[1] == "paw":
        features("paw_f", [f"{P}train/{i}.jpg" for i in pd.read_csv(DATA / "paw.csv").Id])
    if sys.argv[1] == "adopt":
        features("adopt_f", [first(i) for i in ad.PetID if first(i) in have])  # photo 1 is the one people see in the list
    if sys.argv[1] == "more":  # other photos of 1,500 single animals that have at least three
        k = ad[(ad.PhotoAmt >= 3) & (ad.Quantity == 1)]
        k = k.sample(min(1500, len(k)), random_state=0)
        features("more_f", [first(i, j) for i in k.PetID for j in range(1, 9) if first(i, j) in have])
