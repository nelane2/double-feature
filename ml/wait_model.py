"""P(still listed after 100 days) from the listing form. One input to casting, not the headline.
Data: PetFinder.my Adoption Prediction, all 14,993 labelled listings. Listings by the same rescuer, and listings that share their opening text,
are kept in one fold, so the figures say how the score does on rescuers it has never seen.
Only facts about the animal go in. Fee, photo count and text length help the score a little, but a lister could change them to
move up the line. "Not Sure" is scored as whichever answer gives the lower risk, here and on the site, so every figure below
belongs to the score that casting really uses. A listing for a whole litter counts in training; the site takes one animal at a time,
so the score is also reported for single animals only."""

import json, os, re, hashlib
from pathlib import Path
import numpy as np, pandas as pd, lightgbm as lgb
from scipy.sparse import coo_matrix
from scipy.sparse.csgraph import connected_components
from sklearn.linear_model import LogisticRegression
from sklearn.preprocessing import KBinsDiscretizer, OneHotEncoder
from sklearn.compose import make_column_transformer
from sklearn.pipeline import make_pipeline
from sklearn.model_selection import StratifiedGroupKFold
from sklearn.metrics import roc_auc_score, average_precision_score, brier_score_loss

WEB = Path(__file__).parents[1] / "web/models"
DATA = Path(os.environ.get("DF_DATA", Path.home() / ".cache/double-feature"))
raw = pd.read_csv(DATA / "comp/adoption.csv")
name = lambda f, c: pd.read_csv(DATA / f"comp/{f}.csv").set_index(c + "ID")[c + "Name"]
code = lambda c, *v: raw[c].map(dict(enumerate(v, 1)))  # the table stores answers as 1, 2, 3 ...
yes = ("Yes", "No", "Not Sure")
df = pd.DataFrame(
    dict(
        Type=code("Type", "Dog", "Cat"),
        Gender=code("Gender", "Male", "Female", "Mixed"),
        Color1=raw.Color1.map(name("colors", "Color")),
        MaturitySize=code("MaturitySize", "Small", "Medium", "Large", "Extra Large"),
        FurLength=code("FurLength", "Short", "Medium", "Long"),
        Vaccinated=code("Vaccinated", *yes),
        Sterilized=code("Sterilized", *yes),
        Health=code("Health", "Healthy", "Minor Injury", "Serious Injury"),
        Breed1=raw.Breed1.map(name("breeds", "Breed")),
        Age=raw.Age,
    )
)
y = (raw.AdoptionSpeed == 4).astype(int).values
txt = raw.Description.fillna("")
one = (raw.Quantity == 1).values
CATS = {
    "Type": ["Cat", "Dog"],
    "Gender": ["Male", "Female", "Mixed"],
    "Color1": sorted(df.Color1.unique()),
    "MaturitySize": ["Small", "Medium", "Large", "Extra Large"],
    "FurLength": ["Short", "Medium", "Long"],
    "Vaccinated": ["Yes", "No", "Not Sure"],
    "Sterilized": ["Yes", "No", "Not Sure"],
    "Health": ["Healthy", "Minor Injury", "Serious Injury"],
}
X = pd.DataFrame({c: pd.Categorical(df[c], v).codes for c, v in CATS.items()})
print("unmapped", int((X < 0).sum().sum()), "n", len(df), "rate", y.mean().round(4))
X["Mixed"] = df.Breed1.str.contains("Mixed|Domestic", na=False).astype(int)
X["Age"] = df.Age
num = ["Age"]
cat = list(CATS) + ["Mixed"]
# one group = everything linked by a shared rescuer or a shared opening text
t = txt.map(lambda t: hashlib.md5(re.sub(r"\W+", "", t.lower())[:60].encode()).hexdigest() if len(t) > 20 else None)
t = t.where(t.notna(), pd.Series([f"u{i}" for i in range(len(df))]))
n = len(df)
link = coo_matrix(
    (np.ones(2 * n), (np.r_[range(n), range(n)], np.r_[n + pd.factorize(raw.RescuerID)[0], 2 * n + pd.factorize(t)[0]])),
    (3 * n, 3 * n),
)
g = connected_components(link, directed=False)[1][:n]
P = dict(
    objective="binary",
    learning_rate=0.03,
    num_leaves=12,
    min_child_samples=60,
    feature_fraction=0.7,
    bagging_fraction=0.8,
    bagging_freq=1,
    lambda_l2=5,
    verbose=-1,
    seed=0,
    num_threads=8,
)
N = 260
lr = lambda: make_pipeline(
    make_column_transformer(
        (OneHotEncoder(handle_unknown="ignore"), cat), (KBinsDiscretizer(12, encode="onehot", strategy="quantile"), num)
    ),
    LogisticRegression(alpha=1 / 0.3, max_iter=3000),
)  # age in 12 steps, because risk does not rise in a straight line


def site(m, Z):
    """Same rule as fair() in web/js/casting.js."""
    out = np.full(len(Z), np.inf)
    for v in (0, 1):
        for s in (0, 1):
            Q = Z.copy()
            Q["Vaccinated"] = np.where(Z.Vaccinated == 2, v, Z.Vaccinated)
            Q["Sterilized"] = np.where(Z.Sterilized == 2, s, Z.Sterilized)
            out = np.minimum(out, m.predict(Q))
    return out


R, oof = [], np.zeros(len(y))
plain = dict(
    logistic=np.zeros(len(y)), age=np.zeros(len(y))
)  # simpler scores, to see in casting_sim.py whether the trees matter there
for seed in range(3):
    for tr, te in StratifiedGroupKFold(5, shuffle=True, random_state=seed).split(X, y, g):
        m = lgb.train(P, lgb.Dataset(X.iloc[tr], y[tr]), N)
        p = site(m, X.iloc[te])
        oof[te] += p / 3
        q = lr().fit(X.iloc[tr], y[tr]).predict_proba(X.iloc[te])[:, 1]
        a = X.Age.values[te]
        plain["logistic"][te] += q / 3
        by_age = make_pipeline(KBinsDiscretizer(12, encode="onehot", strategy="quantile"), LogisticRegression(max_iter=3000))
        plain["age"][te] += by_age.fit(X[["Age"]].iloc[tr], y[tr]).predict_proba(X[["Age"]].iloc[te])[:, 1] / 3
        for n, v in (("gbm", p), ("logistic", q), ("age_only", a)):
            R.append(
                dict(
                    model=n,
                    auc=roc_auc_score(y[te], v),
                    ap=average_precision_score(y[te], v),
                    brier=brier_score_loss(y[te], v) if n != "age_only" else np.nan,
                )
            )
R = pd.DataFrame(R).groupby("model").agg(["mean", "std"]).round(4)
print(R)
b = pd.qcut(oof, 10, labels=False, duplicates="drop")
cal = [[float(oof[b == i].mean()), float(y[b == i].mean()), int((b == i).sum())] for i in range(b.max() + 1)]
print("calibration", [(round(a, 3), round(c, 3)) for a, c, _ in cal])
sub = {t: float(roc_auc_score(y[(df.Type == t).values], oof[(df.Type == t).values])) for t in ("Cat", "Dog")}
print("auc by species", sub)
solo = float(roc_auc_score(y[one], oof[one]))
print("rescuers", raw.RescuerID.nunique(), "groups", g.max() + 1, "single animals", int(one.sum()), "auc", round(solo, 3))
top = oof >= np.quantile(oof, 0.8)
print("top 20% by risk: share still waiting", y[top].mean().round(3), "vs base", y.mean().round(3))

m = lgb.train(P, lgb.Dataset(X, y), N)
(WEB.parents[1] / "models/wait.txt").write_text(m.model_to_string())  # LightGBM's own format, to look into or to continue from


def tree(n):
    return (
        round(n["leaf_value"], 5)
        if "leaf_value" in n
        else [n["split_feature"], n["threshold"], tree(n["left_child"]), tree(n["right_child"])]
    )


d = m.dump_model()
assert all("categorical" not in str(t.get("decision_type")) for t in d["tree_info"])
WEB.mkdir(parents=True, exist_ok=True)
json.dump(
    dict(features=list(X.columns), cats=CATS, base=float(y.mean()), trees=[tree(t["tree_structure"]) for t in d["tree_info"]]),
    open(WEB / "wait.json", "w"),
    separators=(",", ":"),
)
r = np.random.default_rng(1)  # invented animals: rows of the competition data may not be passed on
s = pd.DataFrame({c: r.integers(0, 120 if c == "Age" else len(CATS.get(c, "01")), 200) for c in X})
json.dump(dict(x=s.values.tolist(), p=m.predict(s).tolist()), open(Path(__file__).parents[1] / "tests/wait_parity.json", "w"))
met = dict(
    n=len(y),
    rescuers=int(raw.RescuerID.nunique()),
    auc_single=solo,
    base_rate=float(y.mean()),
    calibration=cal,
    auc_by_species=sub,
    top20_rate=float(y[top].mean()),
    **{
        k: dict(auc=float(R.loc[k, ("auc", "mean")]), auc_sd=float(R.loc[k, ("auc", "std")]), ap=float(R.loc[k, ("ap", "mean")]))
        for k in R.index
    },
)
json.dump(met, open(Path(__file__).parents[1] / "ml/wait_metrics.json", "w"), indent=1)
print("json KB", (WEB / "wait.json").stat().st_size // 1024)
np.save(DATA / "comp/oof_wait.npy", oof)
for k, v in plain.items():
    np.save(DATA / f"comp/oof_{k}.npy", v)
