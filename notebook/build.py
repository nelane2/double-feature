"""Writes double-feature.ipynb and runs it from top to bottom.
On Kaggle: attach the competition data and one dataset with this repository's `models/` and `web/models/` folders, then Run All.
Here: DF_ZIP=petfinder-ai-fur-good.zip (or a folder) python notebook/build.py"""

import os, sys
from pathlib import Path
import nbformat as nbf
from nbclient import NotebookClient

HERE = Path(__file__).parent
C = []
md = lambda s: C.append(nbf.v4.new_markdown_cell(s.strip("\n")))
code = lambda s: C.append(nbf.v4.new_code_cell(s.strip("\n")))

md("""
# Double Feature: who gets the second lead?

**The product.** A pet owner uploads a photo. Their browser films a 20-second movie trailer in which their pet stars next to a real rescue. A ticket (RM 9.90) pays RM 8.75 towards that rescue's vet bill.

**The question for data science.** Which rescue should get the part? If visitors choose, the cutest animals win and the rest wait. This notebook builds and tests the three models that answer it, then tests the rule that joins them.

| Part of the product | Model | Section |
|---|---|---|
| Chance that an animal waits over 100 days for a home | Gradient-boosted trees on the listing form | 2 |
| Which photo of an animal will get the most looks | One linear layer on the network that already cuts out the pet | 3 |
| Do plain-looking animals wait longer? | Both of the above, on listings neither was trained on | 4 |
| Who is cast, and can a bot cheat? | A rule with Thompson sampling, in a simulated year | 5 |
| Cut the pet out of its photo, in the browser | PetCut, a small multi-task network | 6 |

Data: **PetFinder.my** Adoption Prediction (14,993 listings) and Pawpularity (9,912 photos), both from the competition page. PetCut was trained on the Oxford-IIIT Pet Dataset (CC BY-SA 4.0).
""")

code("""
import io, json, os, re, time, warnings, zipfile, hashlib, threading
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import numpy as np, pandas as pd, matplotlib.pyplot as plt, lightgbm as lgb, torch, torch.nn as nn, torch.nn.functional as F
from PIL import Image
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from scipy.stats import spearmanr
from sklearn.compose import make_column_transformer
from sklearn.linear_model import LogisticRegression, Ridge
from sklearn.metrics import roc_auc_score, brier_score_loss
from sklearn.model_selection import StratifiedGroupKFold, StratifiedKFold, GroupKFold
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import KBinsDiscretizer, OneHotEncoder, StandardScaler
warnings.filterwarnings("ignore")
T0 = time.time()
RED, GREY, TEAL = "#a3122f", "#8b8f98", "#0f5e66"
plt.rcParams.update({"figure.dpi": 110, "axes.spines.top": False, "axes.spines.right": False, "font.size": 10})

def find(name, root):
    # first match, at most five folders deep: the photo folders are too large to search completely
    for depth in range(6):
        for p in Path(root).glob("*/" * depth + name): return p
COMP = os.environ.get("DF_ZIP") or str(find("petfinder-adoption-prediction", "/kaggle/input").parent)
KIT = Path(os.environ.get("DF_KIT") or find("petcut.pt", "/kaggle/input").parents[1])  # this project's trained weights
A, P = "petfinder-adoption-prediction/", "petfinder-pawpularity-score/"
LOCAL = threading.local()

def read(name):
    \"\"\"Bytes of one competition file, from the folder on Kaggle or from the downloaded archive.\"\"\"
    if Path(COMP).is_dir():
        return (Path(COMP) / name).read_bytes()
    if not hasattr(LOCAL, "z"):
        LOCAL.z = zipfile.ZipFile(COMP)
    return LOCAL.z.read(name)
csv = lambda name: pd.read_csv(io.BytesIO(read(name)))
ad, paw = csv(A + "train/train.csv"), csv(P + "train.csv")
breeds, colors = csv(A + "breed_labels.csv").set_index("BreedID").BreedName, csv(A + "color_labels.csv").set_index("ColorID").ColorName
DEV = "cuda" if torch.cuda.is_available() else "cpu"
print(len(ad), "listings by", ad.RescuerID.nunique(), "rescuers;", len(paw), "photos with page views;", DEV)
""")

md("""
## 1. What the data says

`AdoptionSpeed` 4 means the animal was still listed after 100 days. That is the outcome we care about: these animals cost their rescuer the most.
""")
code("""
y = (ad.AdoptionSpeed == 4).to_numpy(int)
fig, ax = plt.subplots(1, 3, figsize=(13, 3.3))
n = ad.AdoptionSpeed.value_counts(normalize=True).sort_index()
ax[0].bar(["same day", "1st week", "1st month", "2-3 months", "over 100 days"], n, color=[GREY] * 4 + [RED]); ax[0].tick_params(axis="x", rotation=25)
ax[0].set_title("When was the animal adopted?"); ax[0].set_ylabel("share of listings")
b = pd.cut(ad.Age, [-1, 1, 3, 6, 12, 36, 300], labels=["0-1", "2-3", "4-6", "7-12", "13-36", "37+"])
g = pd.Series(y).groupby(b, observed=True).mean(); ax[1].bar(g.index.astype(str), g, color=RED); ax[1].set_title("Still waiting after 100 days, by age in months")
k = ad.groupby("RescuerID").size().sort_values(ascending=False); ax[2].plot(np.arange(1, len(k) + 1) / len(k), k.cumsum() / len(ad), color=TEAL)
ax[2].set_title("A few rescuers post most listings"); ax[2].set_xlabel("share of rescuers"); ax[2].set_ylabel("share of listings")
plt.tight_layout(); plt.show()
print(f"still waiting after 100 days: {y.mean():.1%}. The busiest tenth of rescuers posts {k.iloc[:len(k)//10].sum()/len(ad):.0%} of listings.")
""")
md("""
The third picture decides how we validate. One rescuer posts many similar animals with similar texts and habits. If the same rescuer is in training and test, the score looks better than it will be for a new rescuer. So every split below keeps a rescuer, and listings that share their opening text, on one side.
""")

md("""
## 2. Chance of a long wait

**Inputs** are only facts about the animal that a reviewer can check: species, age, sex, size, fur, colour, health, vaccination, neutering, mixed breed. Fee, number of photos and text length would raise the score, but a lister could change them to move up the line. We measure what leaving them out costs.
""")
code("""
yes = ["Yes", "No", "Not Sure"]
code_ = lambda c, v: ad[c].map(dict(enumerate(v, 1)))
CATS = dict(Type=["Dog", "Cat"], Gender=["Male", "Female", "Mixed"], MaturitySize=["Small", "Medium", "Large", "Extra Large"], FurLength=["Short", "Medium", "Long"],
            Vaccinated=yes, Sterilized=yes, Health=["Healthy", "Minor Injury", "Serious Injury"])
X = pd.DataFrame({c: pd.Categorical(code_(c, v), v).codes for c, v in CATS.items()})
X["Color1"] = pd.Categorical(ad.Color1.map(colors)).codes
X["Mixed"] = ad.Breed1.map(breeds).str.contains("Mixed|Domestic", na=False).astype(int)
X["Age"] = ad.Age
cats = [c for c in X if c != "Age"]

def linked(*cols):
    \"\"\"One group for everything connected through a shared value in any column.\"\"\"
    n, r, c, k = len(ad), [], [], len(ad)
    for v in cols:
        f, u = pd.factorize(v); r.append(np.arange(n)); c.append(k + f); k += len(u)
    r, c = np.concatenate(r), np.concatenate(c)
    return connected_components(coo_matrix((np.ones(len(r)), (r, c)), (k, k)), directed=False)[1][:n]
txt = ad.Description.fillna("")
key = [hashlib.md5(re.sub(r"\\W+", "", t.lower())[:60].encode()).hexdigest() if len(t) > 20 else f"u{i}" for i, t in enumerate(txt)]
group = linked(ad.RescuerID, pd.Series(key))
PAR = dict(objective="binary", learning_rate=0.03, num_leaves=12, min_child_samples=60, feature_fraction=0.7, bagging_fraction=0.8, bagging_freq=1, lambda_l2=5, verbose=-1, seed=0)
trees = lambda X, y: lgb.train(PAR, lgb.Dataset(X, y), 260)
logit = lambda cats, num: make_pipeline(make_column_transformer((OneHotEncoder(handle_unknown="ignore"), cats), (KBinsDiscretizer(12, encode="onehot"), num)), LogisticRegression(C=0.3, max_iter=3000))

def fair(m, Z):
    \"\"\"'Not sure' is scored as whichever answer gives the lower risk, here and on the site, so nobody gains from it.\"\"\"
    out = np.full(len(Z), np.inf)
    for v in (0, 1):
        for s in (0, 1):
            Q = Z.copy(); Q["Vaccinated"] = np.where(Z.Vaccinated == 2, v, Z.Vaccinated); Q["Sterilized"] = np.where(Z.Sterilized == 2, s, Z.Sterilized)
            out = np.minimum(out, m.predict(Q))
    return out

def cross(run, X, folds, seeds=3):
    \"\"\"Out-of-fold predictions, averaged over seeds, and the AUC of every fold.\"\"\"
    p, a = np.zeros(len(y)), []
    for s in range(seeds):
        for tr, te in folds(s):
            q = run(X.iloc[tr], y[tr], X.iloc[te]); p[te] += q / seeds; a.append(roc_auc_score(y[te], q))
    return p, np.mean(a), np.std(a)
byresc = lambda s: StratifiedGroupKFold(5, shuffle=True, random_state=s).split(X, y, group)
anyhow = lambda s: StratifiedKFold(5, shuffle=True, random_state=s).split(X, y)
R = {}
R["age alone"] = cross(lambda a, b, c: c.Age.to_numpy(float), X, byresc, 1)
R["logistic regression, same facts"] = cross(lambda a, b, c: logit(cats, ["Age"]).fit(a, b).predict_proba(c)[:, 1], X, byresc)
R["boosted trees (on the site)"] = cross(lambda a, b, c: fair(trees(a, b), c), X, byresc)
R["boosted trees, rescuers in both train and test (wrong)"] = cross(lambda a, b, c: fair(trees(a, b), c), X, anyhow)
Xg = X.assign(Fee=ad.Fee, Photos=ad.PhotoAmt, Text=txt.str.len())
R["boosted trees + fee, photo count, text length (can be gamed)"] = cross(lambda a, b, c: fair(trees(a, b), c), Xg, byresc)
display(pd.DataFrame({k: dict(AUC=v[1], sd=v[2]) for k, v in R.items()}).T.round(3))
risk = R["boosted trees (on the site)"][0]
by_age = cross(lambda a, b, c: make_pipeline(KBinsDiscretizer(12, encode="onehot"), LogisticRegression(max_iter=3000)).fit(a[["Age"]], b).predict_proba(c[["Age"]])[:, 1], X, byresc)[0]  # age as a probability, for section 5a
""")
md("""
- The trees beat logistic regression by very little. We keep them because they need no hand-made age bins and are a 95 KB file in the browser, but the honest message is that **the facts carry the signal, not the model**.
- Mixing rescuers makes the score look better than it is. Here the gap is small, less than 0.01, because the inputs describe the animal and not the rescuer. We still report the stricter number.
- Leaving out the fields that can be gamed costs some accuracy. We pay that price on purpose.
""")
code("""
one = (ad.Quantity == 1).to_numpy()
def ci(f, n, k=400, seed=0):
    r = np.random.default_rng(seed); v = [f(r.integers(0, n, n)) for _ in range(k)]
    return f(np.arange(n)), *np.quantile(v, [.025, .975])
fig, ax = plt.subplots(1, 2, figsize=(12, 3.6))
b = pd.qcut(risk, 10, labels=False); q = pd.DataFrame(dict(b=b, p=risk, y=y)).groupby("b").mean()
ax[0].bar(q.index + 1, q.y, color=RED, label="really waited"); ax[0].plot(q.index + 1, q.p, "k_", ms=22, mew=3, label="the model said"); ax[0].legend(); ax[0].set_title("Calibration by tenth of listings (unseen rescuers)")
W = {}
for name, m in {"cats": ad.Type == 2, "dogs": ad.Type == 1, "single animals": one, "litters": ~one, "up to 3 months": ad.Age <= 3, "4 to 12 months": ad.Age.between(4, 12), "over a year": ad.Age > 12}.items():
    i = np.flatnonzero(m); W[name] = (len(i), y[i].mean(), *ci(lambda j: roc_auc_score(y[i][j], risk[i][j]), len(i), 200))
W = pd.DataFrame(W, index=["n", "really waited", "AUC", "low", "high"]).T
ax[1].barh(W.index, W.AUC, color=TEAL, xerr=[W.AUC - W.low, W.high - W.AUC]); ax[1].set_xlim(.5, .8); ax[1].set_title("Where it is weaker (AUC, 95% interval)"); ax[1].invert_yaxis()
plt.tight_layout(); plt.show(); display(W.round(3))
top = risk >= np.quantile(risk, .8)
print(f"top fifth by risk: {y[top].mean():.1%} really waited, against {y.mean():.1%} overall")
""")
md("""
**Error analysis.** The probabilities can be trusted as probabilities, which the casting rule needs. Much of the ranking comes from age, so among animals of a similar age, and most of all under a year, the model knows less: treat it as a nudge, never as a verdict about one animal. That is why it is only one of three inputs to casting, and why the site prints the estimate where everyone can see it.
""")

md("""
## 3. Which photo will get the most looks?

`Pawpularity` comes from page views. The site already runs PetCut (section 6) on every photo, so we ask whether **one linear layer on its pooled features** is enough. If so, the photo score costs the visitor 4 KB.
""")
code("""
S, MEAN, STD = 320, (0.485, 0.456, 0.406), (0.229, 0.224, 0.225)
class Up(nn.Module):
    def __init__(s, ci, cs, co):
        super().__init__(); s.skip, s.inp = nn.Conv2d(cs, co, 1), nn.Conv2d(ci, co, 1)
        d = lambda k: [nn.Conv2d(co, co, k, padding=k // 2, groups=co, bias=False), nn.BatchNorm2d(co), nn.Conv2d(co, co, 1), nn.Hardswish()]
        s.f = nn.Sequential(*d(5), *d(3))
    def forward(s, x, k):
        return s.f(F.interpolate(s.inp(x), scale_factor=2.0, mode="bilinear", align_corners=False) + s.skip(k))
class PetCut(nn.Module):
    \"\"\"MobileNetV3-Large body; heads for the outline, cat / dog / no pet, breed (training only) and a fingerprint.\"\"\"
    TAPS = {1: 16, 3: 24, 6: 40, 12: 112}
    def __init__(s):
        super().__init__()
        from torchvision.models import mobilenet_v3_large
        s.b = mobilenet_v3_large().features
        s.u1, s.u2, s.u3, s.u4 = Up(960, 112, 128), Up(128, 40, 80), Up(80, 24, 48), Up(48, 16, 32)
        s.mask = nn.Conv2d(32, 1, 3, padding=1)
        s.species, s.breed = (nn.Sequential(nn.Dropout(.2), nn.Linear(960, k)) for k in (3, 37))
        s.emb = nn.Sequential(nn.Linear(960, 256), nn.Hardswish(), nn.Linear(256, 128))
    def forward(s, x):
        k = {}
        for i, l in enumerate(s.b):
            x = l(x)
            if i in s.TAPS: k[i] = x
        g = x.mean((2, 3)); d = s.u4(s.u3(s.u2(s.u1(x, k[12]), k[6]), k[3]), k[1])
        return F.interpolate(s.mask(d), scale_factor=2.0, mode="bilinear", align_corners=False)[:, 0], s.species(g), g
net = PetCut().to(DEV).eval(); net.load_state_dict(torch.load(KIT / "models/petcut.pt", map_location=DEV, weights_only=True))

def square(im):
    \"\"\"The whole photo on a grey square, exactly as the site feeds it.\"\"\"
    k = S / max(im.size); w, h = max(1, round(im.width * k)), max(1, round(im.height * k))
    o = Image.new("RGB", (S, S), (124, 116, 104)); o.paste(im.resize((w, h), Image.BILINEAR), ((S - w) // 2, (S - h) // 2)); return o
def load(name):
    im = Image.open(io.BytesIO(read(name))); im.draft("RGB", (S * 2, S * 2)); return np.asarray(square(im.convert("RGB")))
norm = lambda u: (u.permute(0, 3, 1, 2).float() / 255 - torch.tensor(MEAN, device=DEV).view(1, 3, 1, 1)) / torch.tensor(STD, device=DEV).view(1, 3, 1, 1)
@torch.no_grad()
def features(names, B=64):
    G, M, E, Q = [], [], [], []
    with ThreadPoolExecutor(6) as ex:
        for i in range(0, len(names), B):
            x = norm(torch.from_numpy(np.stack(list(ex.map(load, names[i:i + B])))).to(DEV))
            with torch.autocast(DEV, dtype=torch.float16, enabled=DEV == "cuda"):
                g, m = net.b(x).mean((2, 3)), net.b(x.flip(3)).mean((2, 3))
            g = g.float(); G.append(g.cpu().numpy()); M.append(m.float().cpu().numpy()); E.append(F.normalize(net.emb(g), dim=1).cpu().numpy()); Q.append(net.species(g).softmax(1).cpu().numpy())
    return [np.concatenate(v) for v in (G, M, E, Q)]
t = time.time(); G, M, E, _ = features([f"{P}train/{i}.jpg" for i in paw.Id]); print(len(G), "photos in", round(time.time() - t), "seconds")
""")
md("""
**Protocol.** 2,005 photos were set aside before any setting was compared, and scored once. Look-alike photos (same fingerprint) stay on one side. The strength of the penalty is chosen by 5-fold cross-validation on the rest.
""")
code("""
v, flags = paw.Pawpularity.to_numpy(float), paw.drop(columns=["Id", "Pawpularity"]).to_numpy(float)
def twins(E, t=.95):
    a, b = [], []
    for i in range(0, len(E), 1024):
        r, c = np.nonzero(E[i:i + 1024] @ E.T > t); a.append(r + i); b.append(c)
    a, b = np.concatenate(a), np.concatenate(b)
    return connected_components(coo_matrix((np.ones(len(a)), (a, b)), (len(E),) * 2), directed=False)[1]
look = twins(E)
test = np.array(json.load(open(find("appeal_test_rows.json", KIT)))); dev = np.setdiff1d(np.arange(len(v)), test); dev = dev[~np.isin(look[dev], look[test])]
fit = lambda G, M, y, a: make_pipeline(StandardScaler(), Ridge(alpha=a)).fit(np.r_[G, M], np.r_[y, y])  # every photo also mirrored
rmse = lambda a, b: float(np.sqrt(((a - b) ** 2).mean()))
def order(y, p, gap=20):
    a, b = np.random.default_rng(0).integers(0, len(y), (2, 200000)); k = np.abs(y[a] - y[b]) >= gap; a, b = a[k], b[k]
    return float(np.where(p[a] == p[b], .5, (p[a] > p[b]) == (y[a] > y[b])).mean())
cv = {}
for a in (1000, 3000, 10000, 30000):
    p = np.zeros(len(dev))
    for tr, te in GroupKFold(5).split(dev, groups=look[dev]): p[te] = fit(G[dev[tr]], M[dev[tr]], v[dev[tr]], a).predict(G[dev[te]])
    cv[a] = rmse(v[dev], p)
best = min(cv, key=cv.get); print("cross-validated error by penalty:", {k: round(x, 2) for k, x in cv.items()}, "-> best", best)
p = fit(G[dev], M[dev], v[dev], best).predict(G[test]); yt = v[test]
B = {"always the average": np.full(len(test), v[dev].mean()), "12 hand-made photo flags": Ridge(1.).fit(flags[dev], v[dev]).predict(flags[test]), "linear layer on PetCut (on the site)": p}
display(pd.DataFrame({k: {"error (RMSE)": rmse(yt, q), "rank correlation": 0 if np.ptp(q) < 1e-6 else spearmanr(yt, q).statistic, "clear pairs in the right order": order(yt, q)} for k, q in B.items()}).T.round(3))
""")
code("""
i, j = np.random.default_rng(1).integers(0, len(test), (2, 300000)); k = yt[i] != yt[j]; gap, ok = np.abs(p[i] - p[j])[k], ((p[i] > p[j]) == (yt[i] > yt[j]))[k]
fig, ax = plt.subplots(1, 3, figsize=(13, 3.4))
f = pd.DataFrame(dict(b=pd.qcut(p, 5, labels=False), p=p, y=yt)).groupby("b").mean(); ax[0].bar(f.index + 1, f.y, color=RED); ax[0].plot(f.index + 1, f.p, "k_", ms=30, mew=3); ax[0].set_title("Real score by predicted fifth (black: predicted)")
e = [0, 2, 4, 6, 8, 12, 60]; c = [ok[(gap >= a) & (gap < b)].mean() for a, b in zip(e, e[1:])]
ax[1].bar(["0-2", "2-4", "4-6", "6-8", "8-12", "12+"], c, color=[GREY] * 3 + [TEAL] * 3); ax[1].axhline(.5, color="k", lw=1); ax[1].set_ylim(.4, .85); ax[1].set_title("Right order, by difference in score"); ax[1].set_xlabel("points between two photos")
r = yt - p; g = pd.Series({n: r[flags[test][:, m] == 1].mean() for m, n in enumerate(paw.columns[1:-1])}).sort_values(); ax[2].barh(g.index, g, color=TEAL); ax[2].set_title("Average miss for photos with each flag"); plt.tight_layout(); plt.show()
print(f"two photos less than 6 points apart: right {ok[gap < 6].mean():.1%} of the time, so the site calls it a tie. 6 or more: {ok[gap >= 6].mean():.1%}")
print(f"very popular photos (real score 90+) get {p[yt >= 90].mean():.0f} on average: the model never dares to say so")
""")
md("""
**Error analysis.** It is a hint, not a judge. It finds the direction, but it pulls every photo towards the middle and misses the hits, because page views also depend on the animal, the day and the text. The site therefore compares a rescuer's own photos, says "about the same" for small differences, and says that the model is often wrong. It never moves an animal in the line.

What the model likes and dislikes, from the photos set aside (photos: PetFinder.my):
""")
code("""
fig, ax = plt.subplots(2, 6, figsize=(13, 4.6)); o = np.argsort(p)
for r, (ids, t) in enumerate([(o[-6:][::-1], "predicted high"), (o[:6], "predicted low")]):
    for a, n in zip(ax[r], ids): a.imshow(load(f"{P}train/{paw.Id[test[n]]}.jpg")); a.axis("off"); a.set_title(f"said {p[n]:.0f}, real {yt[n]:.0f}", fontsize=9)
    ax[r, 0].text(-.12, .5, t, rotation=90, va="center", ha="center", transform=ax[r, 0].transAxes)
plt.tight_layout(); plt.show()
""")

md("""
## 4. Do plain-looking animals wait longer?

Now both models meet on data neither has seen: the first photo of adoption listings (single animals only), without listings whose photo is also in the Pawpularity training set.
""")
code("""
have = [i for i, n in zip(ad.PetID, ad.PhotoAmt) if n >= 1]
Ga, _, Ea, Qa = features([f"{A}train_images/{i}-1.jpg" for i in have])
final = fit(G, M, v, best); score = lambda Z: np.clip(final.predict(Z), 0, 100)
seen = np.concatenate([(Ea[i:i + 1024] @ E.T).max(1) for i in range(0, len(Ea), 1024)]) > .95
L = pd.DataFrame(dict(PetID=have, appeal=score(Ga), seen=seen, cat=Qa[:, 0], dog=Qa[:, 1], none=Qa[:, 2])).merge(ad.assign(risk=risk, y=y, logistic=R["logistic regression, same facts"][0], by_age=by_age), on="PetID")
gate = json.load(open(KIT / "web/models/petcut.json"))["none"]; k = L.none <= gate
print(f"PetCut on {len(L):,} real listing photos: finds an animal in {k.mean():.1%}; of those, cat or dog is right in {((L.dog > L.cat) == (L.Type == 1))[k].mean():.1%}")
Q = L[~L.seen & (L.Quantity == 1)].reset_index(drop=True); a, w = Q.appeal.to_numpy(), Q.y.to_numpy()
odds = np.log(Q.risk / (1 - Q.risk)).to_numpy(); Z = np.c_[odds, (a - a.mean()) / a.std()]
lr = lambda i: LogisticRegression(C=1e6, max_iter=1000).fit(Z[i], w[i])
print(f"{len(Q):,} listings. correlation of photo score and a long wait: %.3f (95%% %.3f to %.3f)" % ci(lambda i: np.corrcoef(a[i], w[i])[0, 1], len(Q)))
print("odds of a long wait for +1 sd of photo score, facts held equal: %.2f (%.2f to %.2f)" % ci(lambda i: np.exp(lr(i).coef_[0, 1]), len(Q), 200))
f = pd.Series(w).groupby(pd.qcut(a, 5, labels=False)).mean()
plt.figure(figsize=(6, 3)); plt.bar(["plainest\\nfifth", "2nd", "middle", "4th", "most\\nappealing"], f, color=RED); [plt.text(i, x + .005, f"{x:.0%}", ha="center") for i, x in enumerate(f)]; plt.title("Still waiting after 100 days, by photo score"); plt.show()
""")
md("""
This is the reason for the whole casting rule. Animals with the plainest photos wait over 100 days about three times as often as those with the most appealing ones, and part of that link remains with the facts held equal. **If visitors pick, money goes to the animals that need it least.** It is a correlation: age and health show in a photo too.

One more honest check: does the score agree with the photo that rescuers put first?
""")
code("""
more = ad[(ad.PhotoAmt >= 3) & (ad.Quantity == 1)].sample(1500, random_state=0); more = more[more.PetID.isin(Q.PetID)]
N = [(i, j) for i, n in zip(more.PetID, more.PhotoAmt) for j in range(1, min(int(n), 8) + 1)]
def there(x):
    try: load(f"{A}train_images/{x[0]}-{x[1]}.jpg"); return True
    except Exception: return False
with ThreadPoolExecutor(6) as ex: N = [x for x, t in zip(N, ex.map(there, N)) if t]
s = pd.DataFrame(N, columns=["pet", "j"]); s["s"] = score(features([f"{A}train_images/{i}-{j}.jpg" for i, j in N])[0])
win = np.array([(g.s[g.j != 1] < g.s[g.j == 1].iloc[0]).mean() for _, g in s.groupby("pet") if len(g) > 2 and (g.j == 1).any()])
print(f"{len(win):,} listings: the rescuer's first photo beats another photo of the same animal %.1f%% of the time (95%% %.1f to %.1f)" % tuple(100 * np.array(ci(lambda i: win[i].mean(), len(win)))))
""")
md("""
Hardly more than chance. Either rescuers rarely choose by looks, or the score is weak at comparing photos **of the same animal**, which it was never trained to do. We cannot tell which without a trial, so the site only offers a suggestion.
""")

md("""
## 5. The casting rule, and a bot that attacks it

**Rule:** chance of a long wait × √(sales rate) ÷ money still needed.

- The *sales rate* (tickets per trailer) is learned per animal with a gamma-Poisson model. We draw from its posterior (Thompson sampling), so new animals get a try.
- The square root keeps plain animals, which sell worse, from sinking.
- The rate never counts as less than half the average. Section 5b shows why.

**Simulation.** One year at launch size: 1,000 trailers a month, about 29 bills, animals drawn from the real listings above with their real risk, photo score and outcome together. **Assumed, not measured:** 1.4% of trailers sell a ticket, and an animal that is one standard deviation more appealing sells 1.65 times as often. Rivals see the same animals on the same seeds.
""")
code("""
RISK, LONG, LOOK = Q.risk.to_numpy(), w.astype(bool), ((Q.appeal - Q.appeal.mean()) / Q.appeal.std()).clip(-3, 3).to_numpy()
SHAPE, FLOOR, P0, NET, DAYS = 3.5, 20, .014, 8.75, 365
SAYS = {"trees": RISK, "logistic": Q.logistic.to_numpy(), "age": Q.by_age.to_numpy(), "none": np.ones(len(Q))}
def year(rule, seed, visitors=33, arrivals=.05, pool=11, beta=.5, low=.5, fake=0, says="trees", P0=P0):
    r = np.random.default_rng(seed); n = pool + r.poisson(arrivals * DAYS)
    day = np.r_[-r.integers(0, 40, pool), np.sort(r.integers(0, DAYS, n - pool))]; ix = r.integers(0, len(RISK), n)
    risk, long, app = SAYS[says][ix], LONG[ix], LOOK[ix]; bill = np.clip(r.lognormal(5.6, .6, n), 80, 3000)
    q = np.minimum(.5, P0 * np.exp(beta * app - beta ** 2 / 2)); got, end, shown, sold, raised = np.zeros(n), np.full(n, -1), np.zeros(n), np.zeros(n), 0.
    batch, cheat = max(1, visitors // 10), pool // 2
    for d in range(DAYS):
        live = np.flatnonzero((day <= d) & (end < 0))
        if fake and end[cheat] < 0:  # a bot films trailers and never buys
            if rule == "watched": shown[cheat] += fake   # push the own animal up
            else: shown[live[live != cheat]] += fake     # make every rival look unpopular
        for _ in range(r.poisson(visitors / batch)):
            if not len(live): break
            rem = bill[live] - got[live]
            if rule == "visitors": sc = app[live] + r.gumbel(size=len(live)) * .5
            elif rule == "smallest": sc = -rem
            elif rule == "watched": sc = shown[live] + r.random(len(live))
            else:
                rate = r.gamma(SHAPE + sold[live], 1 / (SHAPE / P0 + shown[live]))
                sc = risk[live] * np.maximum(rate, low * P0) ** .5 / np.maximum(rem, FLOOR)
            i = live[np.argmax(sc)]; k = r.binomial(batch, q[i]); shown[i] += batch; sold[i] += k; raised += k * NET; spill = k * NET
            while spill > 0 and len(live):  # what one bill no longer needs goes to the next in line
                give = min(spill, bill[i] - got[i]); got[i] += give; spill -= give
                if got[i] >= bill[i] - 1e-9: end[i] = d; ok = live != i; live, sc = live[ok], sc[ok]; i = live[np.argmax(sc)] if len(live) else i
    t = np.where(end >= 0, end, DAYS) - day
    return dict(long=t[long].mean() if long.any() else np.nan, helped=(end[long] >= 0).mean() if long.any() else np.nan, raised=raised, paid=(end >= 0).sum(), bills=n, cheat=t[cheat])
RUNS = 200
sim = lambda **k: pd.DataFrame([year(seed=s, **k) for s in range(RUNS)])
t = time.time(); base = {n: sim(rule=r) for n, r in {"visitors pick": "visitors", "smallest bill first": "smallest", "our rule": "ours"}.items()}
O = pd.DataFrame({n: {"long waiters whose bill is paid by the end of the year, %": 100 * d.helped.mean(), "days a long waiter's bill stays open in that year": d.long.mean(), "bills paid": d.paid.mean(), "raised for vets, RM": d.raised.mean()} for n, d in base.items()}).T.round(1); display(O)
for n in ("visitors pick", "smallest bill first"):
    d = base["our rule"].long - base[n].long; print(f"ours against {n}: {d.mean():+.1f} days (standard error {d.std() / d.count() ** .5:.1f})")
print(round(time.time() - t), "seconds")
""")
md("""
This notebook runs 200 simulated years to stay short; the site shows 400 with a separate implementation (`ml/casting_sim.py`), so numbers differ a little: 31%, 25% and 7% paid, and 210, 218 and 251 days there. Days are counted to the end of the year, also for bills that are still open.

The rule does what it is for: animals that really wait long get help earlier. It has a price, and we show it: letting visitors pick raises clearly more money, because cute animals sell. A simulation only compares rules under our assumptions; it does not show that people will buy.

**How much does the assumption about looks matter?**
""")
code("""
rows = []
for b in (0., .5, 1.):
    d = {n: sim(rule=r, beta=b).long.mean() for n, r in {"visitors pick": "visitors", "smallest bill first": "smallest", "our rule": "ours"}.items()}
    rows.append({"looks change sales": {0.: "not at all", .5: "as assumed", 1.: "twice as strongly"}[b], **d})
display(pd.DataFrame(rows).set_index("looks change sales").round(0))
""")
md("""
### 5a. Two weak spots

**Does our model matter for the rule?** We put simpler scores in its place. **What if fewer people buy?** We halve the share of trailers that end in a ticket to 0.7%.
""")
code("""
m = {n: sim(rule="ours", says=k) for n, k in {"boosted trees (on the site)": "trees", "logistic regression": "logistic", "age alone": "age", "no risk score": "none"}.items()}
display(pd.DataFrame({n: {"days a long waiter's bill stays open": d.long.mean(), "raised for vets, RM": d.raised.mean()} for n, d in m.items()}).T.round(0))
low = {r: sim(rule=r, P0=.007) for r in ("smallest", "ours")}; d = low["ours"].long - low["smallest"].long
print(f"if only 0.7% buy, ours against smallest bill first: {d.mean():+.1f} days (standard error {d.std() / d.count() ** .5:.1f})")
""")
md("""
A risk score helps, but which model gives it hardly matters: logistic regression does as well as the trees, and age alone gets most of the way. If only 0.7% buy, the lead over "smallest bill first" is small.
""")
md("""
### 5b. What can a bot win?

A dishonest lister films trailers with a bot, without buying, so that every rival looks unpopular. We follow the cheater's own bill. The usual design, "most watched first", is the comparison: there the bot simply watches its own animal.
""")
code("""
bots = pd.DataFrame({n: {f: sim(rule=r, low=l, fake=f).cheat.mean() for f in (0, 1, 100, 10000)} for n, (r, l) in
    {"most watched first": ("watched", .5), "our rule without the lower limit": ("ours", 0.), "our rule": ("ours", .5)}.items()})
bots.index.name = "fake trailers a day"; display(bots.round(0))
print("days won with 10,000 fake trailers a day:", (bots.loc[0] - bots.loc[10000]).round(0).to_dict())
""")
md("""
With 400 runs the site finds 225 days against 17. The lower limit on the sales rate is what stops the bot. More fake trailers do not help, because the harm is capped. On top of that the site counts one free trailer per visitor and day, money moves only when someone pays, and a person checks each bill with the clinic.
""")

md("""
## 6. PetCut: the network in the browser

One network (MobileNetV3-Large body, 7 MB) does five jobs in one pass: outline, cat / dog / no pet, breed (a training aid), a fingerprint that catches reused photos, and the photo score from section 3. It was trained on the Oxford-IIIT Pet Dataset with `ml/train_petcut.py`; the official test split was never trained on. One later step, the repair of collars, was adjusted while watching that score; it is worth under half a point. These are the recorded results of the shipped file, measured **in a real browser** where marked:
""")
code("""
K = json.load(open(KIT / "web/models/metrics.json")); c = K["petcut"]
display(pd.DataFrame([
    ["outline overlap (IoU) in the browser, 3,669 test photos, refused ones counted as zero", f"{c['browser']['miou'] * (1 - c['browser']['refused'] / c['browser']['n']):.1%}"],
    ["cats and dogs told apart on PetFinder.my listing photos", f"{K['listings']['species']:.1%}"],
    ["reused photo found after a 25% crop (a standard image hash)", f"{c['dup']['recall']['cropped 25%'][0]:.1%} ({c['dup']['recall']['cropped 25%'][1]:.1%})"],
    ["head found by the second network, held-out photos", f"{K['head']['inside']:.1%}"]], columns=["measured", "result"]).style.hide(axis="index"))
pick = Q[Q.none < .01].sample(6, random_state=5); fig, ax = plt.subplots(2, 6, figsize=(13, 4.6))
for n, i in enumerate(pick.PetID):
    u = load(f"{A}train_images/{i}-1.jpg")
    with torch.no_grad(): m = net(norm(torch.from_numpy(u.copy())[None].to(DEV)))[0].sigmoid()[0].float().cpu().numpy()[..., None]
    ax[0, n].imshow(u); m = np.clip((m - .35) / .3, 0, 1); ax[1, n].imshow((u * m + 255 * (1 - m)).astype(np.uint8)); ax[0, n].axis("off"); ax[1, n].axis("off")
fig.suptitle("Random listing photos (PetFinder.my) and what the network keeps"); plt.tight_layout(); plt.show()
""")
md("""
The site cleans the edge further (`web/js/model.js`). Nobody has drawn outlines on PetFinder.my photos, so there we can only look, not score. Hard cases are cage bars, hands, and two animals in one photo; the site shows the cut-out before anyone pays.

## 7. Is this what the site runs?

The site loads `wait.json` (the trees) and `petcut.onnx`. We compare both files with the models trained above.
""")
code("""
J = json.load(open(KIT / "web/models/wait.json"))
Xs = pd.DataFrame({c: (pd.Categorical(ad.Color1.map(colors) if c == "Color1" else code_(c, CATS[c]), J["cats"][c]).codes if c in J["cats"] else X[c]) for c in J["features"]})
def walk(n, x):
    while isinstance(n, list): n = n[2] if x[n[0]] <= n[1] else n[3]
    return n
I = np.random.default_rng(0).integers(0, len(ad), 400); shipped = np.array([1 / (1 + np.exp(-sum(walk(t, x) for t in J["trees"]))) for x in Xs.to_numpy()[I]])
mine = trees(X, y).predict(X.iloc[I]); print(f"long wait: rank correlation of the shipped file and this notebook's model {spearmanr(shipped, mine).statistic:.3f}")
try:
    import onnxruntime as ort
    s = ort.InferenceSession(str(KIT / "web/models/petcut.onnx"), providers=["CPUExecutionProvider"]); names = [f"{A}train_images/{i}-1.jpg" for i in Q.PetID[:40]]
    o = np.array([s.run(["appeal"], {"x": norm(torch.from_numpy(load(n).copy())[None].to(DEV)).cpu().numpy()})[0][0, 0] for n in names]); print(f"photo score: largest difference on {len(o)} photos {np.abs(np.clip(o, 0, 100) - Q.appeal[:40]).max():.2f} points of 100")
except ImportError:
    print("onnxruntime is not installed here, so the photo score was not compared")
""")
md("""
## 8. Cost, use and limits

| | |
|---|---|
| Inference | RM 0. All models run on the visitor's device: 7.6 MB of models and a 15 MB runtime, loaded once |
| Hosting | Static files fit a free plan; about $5 (RM 20-25) a month covers a shared ledger if it outgrows one |
| Refreshing the models | `docs/MODELS.md`: point one variable at a fresh export in the same layout. The wait model and the photo score retrain in minutes without touching the network |

**What we do not know**
1. Whether people will buy. The 1.4% is a guess between published app figures; only a trial can tell.
2. Whether the photo score can choose between photos of one animal.
3. How clean cut-outs are on PetFinder.my photos: we looked, we did not measure.
4. The listings are from past years. A launch should retrain on recent ones and watch the calibration.
""")
code("""print(f"finished in {(time.time() - T0) / 60:.1f} minutes on {DEV}")""")

nb = nbf.v4.new_notebook(cells=C, metadata=dict(kernelspec=dict(name="python3", display_name="Python 3", language="python"), language_info=dict(name="python")))
if __name__ == "__main__":
    os.environ.setdefault("DF_KIT", str(HERE.parent))
    NotebookClient(nb, timeout=3000, kernel_name="python3").execute() if "--dry" not in sys.argv else None
    for c in nb.cells:
        c.metadata.pop("execution", None)
    nbf.write(nb, HERE / "double-feature.ipynb")
    for c in nb.cells:
        for o in c.get("outputs", []):
            print(o.get("text") or o.get("data", {}).get("text/plain", ""))
