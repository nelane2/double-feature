"""Who should get the co-star role? Compares casting rules in a simulated year, at launch size and at full size.

Real inputs, taken together from the same 10,035 listings of the competition data: predicted long-wait risk (from folds without that rescuer),
who REALLY was still listed after 100 days, and how appealing the first photo is (ml/train_appeal.py). So plain animals that wait longer
do so here as often as they did on PetFinder.my. Bill sizes are set around published Klang Valley vet prices. Invented, therefore swept: how much
an animal's looks change the chance that a visitor buys, how many trailers are made, how many end in a ticket, how fast new bills arrive.
The appeal score sees only part of what people see, so the true link between looks and waiting may be stronger. `looks` replaces the measured
appeal by an invented one with that correlation to waiting: 0 = no link, -0.45 = the measured -0.18 divided by the 0.4 that the score itself reaches.
No rule is told an animal's true looks.

Rules: gallery = visitors go for the most appealing animals; random; oldest bill first; highest predicted risk first; smallest amount left
first; ours_draw, the rule the site runs = risk x sqrt(buy rate) / ringgit left. The buy rate is a random draw from what is known about this
animal's own trailers and tickets (gamma-Poisson posterior, Thompson sampling), so new animals get a try. It never counts as less than half the
average (`LOW`), so nobody can bury a rival by making many trailers. The square root keeps plain animals, which sell worse, from sinking.
ours_norisk leaves the risk out, ours_norate leaves the buy rate out (risk / ringgit left). `choose` is the share of trailers whose co-star the visitor picks; those visitors behave like the gallery.

How the rule was chosen: variants (power of the buy rate, floor, bonus for old bills, power of the risk) were compared on seeds from 10,000 up,
with looks at 0 and -0.4, before the competition data was in. The bonus for old bills made every group wait longer, so it went. The numbers below come from other seeds (0, 1, 2 ...).

Waits are counted to the end of the year, also for bills that are still open. `true` = animals that really waited over 100 days.
`diff` = ours minus the rival on the same seeds, in days for `true`, with its standard error.
Usage: python casting_sim.py launch & python casting_sim.py full & wait; python casting_sim.py merge
"""

import json, os, sys
from concurrent.futures import ProcessPoolExecutor
from pathlib import Path
import numpy as np, pandas as pd

DATA = Path(os.environ.get("DF_DATA", Path.home() / ".cache/double-feature"))
T = pd.read_csv(DATA / "comp/adoption.csv", usecols=["PetID", "Quantity", "AdoptionSpeed"])
T["risk"] = np.load(DATA / "comp/oof_wait.npy")
for k in ("logistic", "age"):  # simpler scores in place of the trees
    T[k] = np.load(DATA / f"comp/oof_{k}.npy")
T = T.merge(pd.read_csv(DATA / "comp/adopt_appeal.csv"), on="PetID")
T = T[(T.Quantity == 1) & ~T.seen]  # one animal per listing, and no photo the appeal score was trained on
RISK, LONG = T.risk.to_numpy(), (T.AdoptionSpeed == 4).to_numpy()
PLAIN = {k: T[k].to_numpy() for k in ("logistic", "age")}
LOOK = ((T.appeal - T.appeal.mean()) / T.appeal.std()).clip(-3, 3).to_numpy()
RULES = ["gallery", "random", "oldest", "risk", "smallest", "ours_norisk", "ours_norate", "ours_draw"]
LAUNCH = dict(visitors=33, p0=0.014, arrivals=0.05, pool0=11)
FULL = dict(visitors=1500, p0=0.014, arrivals=0.6, pool0=40)
FLOOR, LOW, POWER = 20, 0.5, 0.5  # also in js/casting.js
SHAPE = 3.5  # prior strength: spread of a log-normal appeal with sd 0.5; also in js/casting.js


def year(
    rule,
    seed,
    visitors,
    p0,
    arrivals,
    pool0,
    b_appeal=0.5,
    net=8.75,
    days=365,
    choose=0.0,
    looks=None,
    low=LOW,
    fake=0,
    score=None,
):
    r = np.random.default_rng(seed)
    n0 = pool0 + r.poisson(arrivals * days)
    day = np.r_[-r.integers(0, 40, pool0), np.sort(r.integers(0, days, n0 - pool0))]
    batch = max(1, visitors // 10)
    ix = r.integers(0, len(RISK), n0)
    risk, true = RISK[ix], LONG[ix]
    says = PLAIN[score][ix] if score else risk  # what our rule believes
    app = LOOK[ix]
    if looks is not None:
        app = looks * (true - LONG.mean()) / LONG.std() + (1 - looks**2) ** 0.5 * r.normal(size=n0)
    bill = np.clip(r.lognormal(5.6, 0.6, n0), 80, 3000)
    q = np.minimum(0.5, p0 * np.exp(b_appeal * app - b_appeal**2 / 2))
    got, end, shown, sold, raised = np.zeros(n0), np.full(n0, -1), np.zeros(n0), np.zeros(n0), 0.0
    cheat = pool0 // 2  # with fake > 0 the owner of this animal, open from the first day, has a bot make that many trailers a day
    for d in range(days):
        live = np.flatnonzero((day <= d) & (end < 0))
        if fake and end[cheat] < 0:
            if rule == "watched":
                shown[cheat] += fake  # push the own animal up
            else:
                shown[live[live != cheat]] += fake  # unsold trailers push every rival down
        for _ in range(r.poisson(visitors / batch)):
            if not len(live):
                break
            rem = bill[live] - got[live]
            if rule == "gallery" or choose and r.random() < choose:
                sc = app[live] + r.gumbel(size=len(live)) * 0.5
            elif rule == "random":
                sc = r.random(len(live))
            elif rule == "oldest":
                sc = -day[live]
            elif rule == "risk":
                sc = risk[live]
            elif rule == "smallest":
                sc = -rem
            elif rule == "watched":  # the usual way: most watched first
                sc = shown[live] + r.random(len(live))
            else:
                a, b = SHAPE + sold[live], SHAPE / p0 + shown[live]
                rate = r.gamma(a, 1 / b)
                rate = 1 if rule == "ours_norate" else np.maximum(rate, low * p0) ** POWER
                w = 1 if rule == "ours_norisk" else says[live]
                sc = w * rate / np.maximum(rem, FLOOR)
            j = np.argmax(sc)
            i = live[j]
            k = r.binomial(batch, q[i])
            shown[i] += batch
            sold[i] += k
            raised += k * net
            spill = k * net
            while spill > 0 and len(live):  # money beyond one bill goes to the next animal in line, as on the site
                give = min(spill, bill[i] - got[i])
                got[i] += give
                spill -= give
                if got[i] >= bill[i] - 1e-9:
                    end[i] = d
                    ok = live != i
                    live, sc = live[ok], sc[ok]
                    i = live[np.argmax(sc)] if len(live) else i
    t = np.where(end >= 0, end, days) - day
    hi = risk >= np.quantile(RISK, 0.8)
    mean = lambda v, m: float(v[m].mean()) if m.any() else np.nan
    return dict(
        raised=raised,
        cleared=int((end >= 0).sum()),
        arrived=int(n0),
        wait=float(t.mean()),
        wait_high=mean(t, hi),
        wait_low=mean(t, ~hi),
        wait_true=mean(t, true),
        wait_nottrue=mean(t, ~true),
        wait_cheat=float(t[cheat]),
        wait_rivals=float(np.delete(t[:pool0], cheat).mean()),
        wait_big=mean(t, bill >= 460),  # the dearest fifth
        closed_true=mean(end >= 0, true),
        closed_high=mean(end >= 0, hi),
    )


def job(a):
    size, kw, rule, seed = a
    return year(rule, seed, **{**(LAUNCH if size == "launch" else FULL), **kw})


def plan(size):
    """(scenario, rules, runs): many runs for what the site leads with, fewer for the side questions."""
    many, few = (400, 400) if size == "launch" else (60, 24)
    base, top = (LAUNCH if size == "launch" else FULL), ["gallery", "smallest", "ours_draw"]
    yield {}, RULES, many
    for v in (0.0, -0.45):
        yield dict(looks=v), top, many
    for kw in dict(b_appeal=0.0), dict(b_appeal=1.0), dict(p0=0.007), dict(p0=0.02), dict(arrivals=base["arrivals"] * 2):
        yield kw, top, few
    for c in (0.25, 0.5, 0.75):
        yield dict(choose=c), ["ours_draw"], many
    if (
        size == "launch"
    ):  # a bot against the line, with and without the lower limit on the buy rate, and against "most watched first"
        yield dict(low=0.0), ["ours_draw"], many
        for f in (1, 100, 10000):
            yield dict(fake=f), ["ours_draw", "watched"], many
            yield dict(fake=f, low=0.0), ["ours_draw"], many
        yield dict(fake=0), ["watched"], many
        for k in PLAIN:
            yield dict(score=k), ["ours_draw"], many


if __name__ == "__main__":
    H, size = Path(__file__).parent, sys.argv[1]
    if size == "merge":
        parts = {z: json.load(open(DATA / f"casting_{z}.json")) for z in ("launch", "full")}
        json.dump(dict(launch_setup=LAUNCH, full_setup=FULL, **parts), open(H / "casting_metrics.json", "w"), indent=1)
        sys.exit()
    P = list(plan(size))
    jobs = [(size, kw, r, s) for kw, rules, n in P for r in rules for s in range(n)]
    with ProcessPoolExecutor(int(os.environ.get("DF_WORKERS", 8))) as ex:
        done = iter(ex.map(job, jobs, chunksize=8))
        R = [(json.dumps(kw), {r: [next(done) for _ in range(n)] for r in rules}, n) for kw, rules, n in P]
    out = {}
    stat = lambda v: [float(np.nanmean(v)), float(np.nanstd(v) / np.isfinite(v).sum() ** 0.5)]
    for k, d, n in R:
        col = lambda r, m: np.array([x[m] for x in d[r]], float)
        out[k] = {r: {m: stat(col(r, m)) for m in d[r][0]} for r in d}
        out[k]["runs"] = n
        if "smallest" in d:
            out[k]["diff"] = {
                r: stat(col("ours_draw", "wait_true") - col(r, "wait_true"))
                for r in ("gallery", "smallest", "ours_norate")
                if r in d
            }
        print(size, k, "diff", out[k].get("diff"))
        for r in d:
            print("  %-12s" % r, {m: round(v[0], 2) for m, v in out[k][r].items()})
    json.dump(out, open(DATA / f"casting_{size}.json", "w"))
