"""Appeal: how much attention will this listing photo get? 0 to 100, learned from page views (the Pawpularity data).

PetCut already looks at every photo in the browser, so the score is one linear layer on its pooled features: nothing more to download.
Used in two places: a rescuer who picks several photos sees which one is likely to be looked at most, and the casting simulation gets a
measured link between looks and a long wait in place of an assumed one. It never changes an animal's place in line.

Protocol: look-alike photos stay together. 2,005 photos were set aside before the settings were compared, and scored once. Settings were compared
by 5-fold cross-validation on the other 7,907. Fine-tuning a whole network was tried on one fold and was worse (RMSE 20.0 against 19.6).
Then two questions on the adoption listings, without those whose photo is also in the training set:
1. Do plain-looking animals wait longer?   2. Does the score agree with the photo that rescuers put first?
Run: python prep_competition.py paw & ... adopt & ... more; python wait_model.py; python train_appeal.py"""

import json, os
from pathlib import Path
import numpy as np, onnx, onnxruntime, pandas as pd
from onnx import TensorProto, helper, numpy_helper
from scipy.stats import spearmanr
from sklearn.linear_model import LogisticRegression, Ridge
from sklearn.metrics import roc_auc_score
from sklearn.model_selection import GroupKFold
from sklearn.pipeline import make_pipeline
from sklearn.preprocessing import StandardScaler
from prep_competition import DATA as D

HERE = Path(__file__).parent
WEB = HERE.parent / "web/models"
CLOSE = 6  # points between two photos below which the site calls it a tie; also in js/rescuers.js
GRID = [1000, 3000, 10000, 30000]
r = np.random.default_rng(0)


def look_alikes(E, t=0.95):
    """Photos whose fingerprints are closer than t end up in one group."""
    g = np.arange(len(E))

    def root(i):
        while g[i] != i:
            i = g[i]
        return i

    for i in range(0, len(E), 1024):
        for a, b in zip(*np.nonzero(E[i : i + 1024] @ E.T > t)):
            a, b = root(a + i), root(b)
            g[max(a, b)] = min(a, b)
    return np.array([root(i) for i in range(len(g))])


def fit(G, M, y, lam):
    """Every photo counts twice, once mirrored."""
    return make_pipeline(StandardScaler(), Ridge(alpha=lam)).fit(np.r_[G, M], np.r_[y, y])


def pairs(y, p, gap=20):
    """Two random photos whose true scores differ by at least `gap`: how often is the order right?"""
    a, b = np.random.default_rng(0).integers(0, len(y), (2, 200000))
    k = np.abs(y[a] - y[b]) >= gap
    a, b = a[k], b[k]
    return float(np.where(p[a] == p[b], 0.5, (p[a] > p[b]) == (y[a] > y[b])).mean())


def boot(f, n, k=1000):
    """Value and 95% interval over resampled animals."""
    v = [f(r.integers(0, n, n)) for _ in range(k)]
    return [float(f(np.arange(n))), *map(float, np.quantile(v, [0.025, 0.975]))]


def report(y, p):
    flat = np.ptp(p) < 1e-6
    return dict(
        rmse=float(np.sqrt(((p - y) ** 2).mean())),
        spearman=0.0 if flat else float(spearmanr(y, p).statistic),
        pairs20=pairs(y, p),
    )


# ---- choose, test once, refit
df = pd.read_csv(D / "paw.csv")
y = df.Pawpularity.to_numpy(float)
flags = df.drop(columns=["Id", "Pawpularity"]).to_numpy(float)
W = np.load(D / "paw_f.npz")
G, M, E = W["g"], W["m"], W["e"]
g = look_alikes(E)
ROWS = HERE / "appeal_test_rows.json"  # row numbers in train.csv, drawn before settings were compared
if not ROWS.exists():  # new data: draw a fifth, whole groups of look-alikes, and keep it
    u = np.random.default_rng(0).permutation(np.unique(g))
    json.dump(np.flatnonzero(np.isin(g, u[: len(u) // 5])).tolist(), open(ROWS, "w"))
test = np.array(json.load(open(ROWS)))
assert test.max() < len(y), "the table changed: delete appeal_test_rows.json to draw a new test set"
dev = np.setdiff1d(np.arange(len(y)), test)
keep = ~np.isin(g[dev], g[test])  # nothing in training may look like a test photo
print("training photos dropped because they resemble a test photo:", int((~keep).sum()))
dev = dev[keep]
cv = {}
for lam in GRID:
    p = np.zeros(len(dev))
    for a, b in GroupKFold(5, shuffle=True, random_state=3).split(dev, y[dev], g[dev]):
        p[b] = fit(G[dev[a]], M[dev[a]], y[dev[a]], lam).predict(G[dev[b]])
    cv[lam] = report(y[dev], p)
lam = min(cv, key=lambda k: cv[k]["rmse"])
p = fit(G[dev], M[dev], y[dev], lam).predict(G[test])
T = dict(
    mean=report(y[test], np.full(len(test), y[dev].mean())),
    flags=report(y[test], Ridge(1.0).fit(flags[dev], y[dev]).predict(flags[test])),
    ours=report(y[test], p),
)
T["spearman_range"] = boot(lambda i: spearmanr(y[test][i], p[i]).statistic, len(test), 500)
i, j = np.random.default_rng(1).integers(0, len(test), (2, 300000))
k = y[test][i] != y[test][j]
gap, right = np.abs(p[i] - p[j])[k], ((p[i] > p[j]) == (y[test][i] > y[test][j]))[k]
T["right_close"], T["right_clear"] = float(right[gap < CLOSE].mean()), float(right[gap >= CLOSE].mean())
T["share_close"] = float((gap < CLOSE).mean())
b = pd.qcut(p, 5, labels=False)
T["fifths"] = [[float(p[b == i].mean()), float(y[test][b == i].mean())] for i in range(5)]
out = dict(n=len(y), n_dev=len(dev), n_test=len(test), alpha=lam, cv=cv[lam], test=T)
print(json.dumps(out, indent=1))
m = fit(G, M, y, lam)
w = (m[1].coef_ / m[0].scale_).astype(np.float32)
c = float(m[1].intercept_ - (m[1].coef_ * m[0].mean_ / m[0].scale_).sum())
score = lambda F: np.clip(F @ w + c, 0, 100)

# ---- 1. looks and waiting
A = np.load(D / "adopt_f.npz")
pid = [n.split("/")[-1].rsplit("-", 1)[0] for n in A["names"]]
seen = np.concatenate([(A["e"][i : i + 1024] @ E.T).max(1) for i in range(0, len(pid), 1024)]) > 0.95
ad = pd.read_csv(D / "adoption.csv")
ad["risk"] = np.load(D / "oof_wait.npy")
q = pd.DataFrame(dict(PetID=pid, appeal=score(A["g"]), seen=seen)).merge(ad, on="PetID")
q[["PetID", "appeal", "seen"]].to_csv(D / "adopt_appeal.csv", index=False)
out["listings_seen"] = int(q.seen.sum())
q = q[~q.seen & (q.Quantity == 1)].reset_index(drop=True)
long, a = (q.AdoptionSpeed == 4).to_numpy(int), q.appeal.to_numpy()
b = pd.qcut(a, 5, labels=False)
F = np.c_[np.log(q.risk / (1 - q.risk)), (a - a.mean()) / a.std()]
lr = lambda i: LogisticRegression(alpha=1e-6).fit(F[i], long[i])
out["looks"] = dict(
    n=len(q),
    corr=boot(lambda i: np.corrcoef(a[i], long[i])[0, 1], len(q)),
    long_by_fifth=[float(long[b == i].mean()) for i in range(5)],
    odds_per_sd_beyond_facts=boot(lambda i: float(np.exp(lr(i).coef_[0, 1])), len(q), 200),
    auc_facts=float(roc_auc_score(long, F[:, 0])),
    auc_facts_and_looks=float(roc_auc_score(long, lr(slice(None)).predict_proba(F)[:, 1])),
)
out["tenths"] = [round(float(v), 1) for v in np.quantile(a, np.arange(0.1, 1, 0.1))]  # where a score stands among real listings

# ---- 2. several photos of one animal
O = np.load(D / "more_f.npz")
t = pd.DataFrame(dict(n=O["names"], s=score(O["g"])))
t["pet"] = t.n.str.extract(r"/([^/]+)-\d+\.jpg$")[0]
t["first"] = t.n.str.endswith("-1.jpg")
t = t[t.pet.isin(set(q.PetID))]
S = [(v.s.to_numpy(), v["first"].to_numpy()) for _, v in t.groupby("pet") if len(v) > 2 and v["first"].any()]
win = np.array([(v[~f] < v[f][0]).mean() for v, f in S])
out["choice"] = dict(
    listings=len(S),
    photos=int(sum(len(v) for v, _ in S)),
    first_beats_other=boot(lambda i: win[i].mean(), len(S)),
    first_is_best=float(np.mean([f[v.argmax()] for v, f in S])),
    by_luck=float(np.mean([1 / len(v) for v, _ in S])),
    median_spread=float(np.median([np.ptp(v) for v, _ in S])),
    gain_over_first=float(np.mean([v.max() - v[f][0] for v, f in S])),
)

# ---- one more output for the network the site already has
net = onnx.load(WEB / "petcut.onnx")
R = net.graph
for z in [z for z in R.output if z.name == "appeal"]:
    R.output.remove(z)
for z in [z for z in R.node if z.name.startswith("appeal")]:
    R.node.remove(z)
for z in [z for z in R.initializer if z.name.startswith("appeal")]:
    R.initializer.remove(z)
made = {o: n for n in R.node for o in n.output}
node = made["species"]
while node.op_type != "Gemm":
    node = made[node.input[0]]
pool = node.input[0]
R.initializer.extend(
    [numpy_helper.from_array(w[:, None], "appeal_w"), numpy_helper.from_array(np.array([c], np.float32), "appeal_c")]
)
R.node.append(helper.make_node("Gemm", [pool, "appeal_w", "appeal_c"], ["appeal"], name="appeal_head"))
R.output.append(helper.make_tensor_value_info("appeal", TensorProto.FLOAT, [1, 1]))
onnx.checker.check_model(net)
onnx.save(net, WEB / "petcut.onnx")
from prep_competition import square
from train_petcut import MEAN, STD

e = onnxruntime.InferenceSession(str(WEB / "petcut.onnx"), providers=["CPUExecutionProvider"])
d = [
    e.run(["appeal"], {"x": ((square(n).astype(np.float32) / 255 - MEAN) / STD).transpose(2, 0, 1)[None]})[0][0, 0]
    - (A["g"][i] @ w + c)
    for i, n in enumerate(A["names"][:24])
]
out["export"] = dict(kb_added=round((w.nbytes + 200) / 1000, 1), worst_difference=float(np.abs(d).max()))
json.dump(out, open(HERE / "appeal_metrics.json", "w"), indent=1)
print(json.dumps({k: out[k] for k in ("listings_seen", "looks", "tenths", "choice", "export")}, indent=1))
