// Who gets the co-star role. The same index as rule "ours_draw" in ml/casting_sim.py:
// risk of a long wait x square root of a plausible buy rate, drawn from this animal's own record / ringgit still needed (at least RM 20).
// The square root keeps plain animals, which sell worse, from sinking. The rate never counts as less than half the average, so nobody can bury a rival with fake trailers.
// The draw (Thompson sampling) lets new animals prove themselves and gives different visitors different co-stars.
import { cosine } from './model.js';
import { left, money, urgent } from './store.js';
export const P0 = 0.014,
  SHAPE = 3.5,
  FLOOR = 20,
  LOW = 0.5;
let M = null;
export const loadWait = async () => (M ??= await (await fetch(new URL('../models/wait.json', import.meta.url))).json());
const walk = (n, x) => {
  while (Array.isArray(n)) n = x[n[0]] <= n[1] ? n[2] : n[3];
  return n;
};
/** x in the order of wait.json `features`. Returns P(still listed after 100 days). */
export const predict = (x, m = M) => 1 / (1 + Math.exp(-m.trees.reduce((s, t) => s + walk(t, x), 0)));
export function features(p, m = M) {
  return m.features.map(f => (f in m.cats ? Math.max(0, m.cats[f].indexOf(p[f])) : +p[f] || 0));
}
/** “Not sure” counts as whichever answer gives the lower risk, so nobody gains from it. ml/wait_model.py measures exactly this rule. */
export const fair = p =>
  Math.min(
    ...['Yes', 'No'].flatMap(v =>
      ['Yes', 'No'].map(n =>
        predict(
          features({ ...p, Vaccinated: p.Vaccinated === 'Not Sure' ? v : p.Vaccinated, Sterilized: p.Sterilized === 'Not Sure' ? n : p.Sterilized }),
        ),
      ),
    ),
  );
export const risk = a => (a.risk ??= fair(a.profile));
/** Share of trailers that sold a ticket, pulled towards the average while there is little data. */
export const buyRate = (sold, made) => (SHAPE + sold) / (SHAPE / P0 + made);
/** One draw from the gamma posterior of the buy rate (Marsaglia and Tsang; shape is always above 1 here). */
export function drawRate(sold, made, rnd = Math.random) {
  const d = SHAPE + sold - 1 / 3,
    c = 1 / Math.sqrt(9 * d);
  for (;;) {
    const x = Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd()),
      v = (1 + c * x) ** 3;
    if (v > 0 && Math.log(1 - rnd()) < (x * x) / 2 + d - d * v + d * Math.log(v)) return (d * v) / (SHAPE / P0 + made);
  }
}
const luck = new Map(); // one draw per animal and visit, so the order holds still while someone is browsing
export const index = (risk, rate, ringgit) => (risk * Math.sqrt(Math.max(rate, LOW * P0))) / Math.max(ringgit, FLOOR);

export function rank(animals) {
  return animals
    .filter(a => a.status !== 'review' && left(a) > 0)
    .map(a => {
      const m = money(a.id);
      if (!luck.has(a.id)) luck.set(a.id, drawRate(m.sold, m.made));
      const r = { a, risk: risk(a), rate: luck.get(a.id), mean: buyRate(m.sold, m.made), left: left(a) };
      return { ...r, index: index(r.risk, r.rate, r.left / 100) };
    })
    .sort((x, y) => urgent(y.a) - urgent(x.a) || y.index - x.index); // a reviewer can put an urgent case first
}
/** Plain-language reasons, strongest first. */
export function why(r, all) {
  const out = [],
    med = k => {
      const v = all.map(x => x[k]).sort((a, b) => a - b);
      return v[v.length >> 1];
    };
  if (urgent(r.a)) out.push('the clinic says this treatment cannot wait');
  if (r.risk >= med('risk')) out.push(`there is a ${Math.round(r.risk * 100)}% chance of waiting over 100 days for a home`);
  if (r.left <= med('left')) out.push('little is left to pay');
  if (r.mean > med('mean')) out.push('visitors buy tickets for them often');
  return out.slice(0, 2);
}
/** Fraud check for new listings: is this photo already in use? */
export const duplicate = (emb, animals, thr) =>
  animals
    .filter(a => a.emb)
    .map(a => ({ a, s: cosine(emb, a.emb) }))
    .filter(x => x.s >= thr)
    .sort((x, y) => y.s - x.s)[0]?.a || null;
