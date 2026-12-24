// Demo ledger. All money is simulated and kept as whole sen in this browser only.
// A live deployment swaps this module for the same calls against a small server (see docs/PLAN.en.md).
export const PRICE = { ticket: 990, platform: 100, fee: 0.015 }; // RM 9.90 = 8.75 vet bills + 1.00 PetFinder.my running costs + 0.15 QR fee
export const GIFT = 5000,
  PASS = 864e5; // one sponsor opening gift: RM 50; a ticket covers HD for 24 hours
export const rm = sen => 'RM\u00a0' + (sen / 100).toLocaleString('en-MY', { minimumFractionDigits: sen % 100 ? 2 : 0, maximumFractionDigits: 2 });
const KEY = 'double-feature-v2',
  DAY = 864e5;
let S = null;
const skip = (k, v) => (k === 'cut' || k === 'risk' ? undefined : v); // drawn canvas and cached score stay in memory
const save = () => {
  if (!saved) return onsave?.(false);
  try {
    localStorage.setItem(KEY, JSON.stringify(S, skip));
    saved = true;
  } catch {
    saved = false;
  }
  onsave?.(saved);
};
let saved = true /* after one failed write this tab stays in memory, so it can never overwrite another tab's newer copy */,
  onsave = null;
export const onSave = f => {
  onsave = f;
  f(saved);
};
/** Another tab may have written since: every change starts from what is stored, unless storage does not work. */
const sync = () => {
  if (!saved) return;
  try {
    const T = JSON.parse(localStorage.getItem(KEY));
    if (T && T.v === S.v) S = T;
  } catch {
    /* keep memory */
  }
};
export const onOtherTab = f =>
  addEventListener('storage', e => {
    if (e.key === KEY && e.newValue) {
      sync();
      f();
    }
  });
const code = n => 'DF-' + (46656 + ((n * 7919) % 1632959)).toString(36).toUpperCase();

export function init(cast) {
  try {
    S = JSON.parse(localStorage.getItem(KEY));
  } catch {
    S = null;
  }
  if (!S || S.v !== cast.version) seed(cast);
  return S;
}
function seed(cast) {
  const now = Date.now();
  S = { v: cast.version, extra: [], money: {}, sponsors: cast.sponsors.map(s => ({ ...s })), ledger: [], n: 0, platform: 0, fees: 0, pass: null };
  for (const a of cast.animals) {
    S.money[a.id] = { raised: 0, since: now - a.days * DAY, made: a.made, sold: 0, sponsor: a.sponsor || null };
    for (const e of a.history) {
      if (e.type === 'ticket') {
        S.platform += PRICE.platform;
        S.fees += fee(PRICE.ticket);
        S.money[a.id].sold++;
        post({ ...e, id: code(++S.n), animal: a.id, t: now - e.ago * 36e5 });
      } else post({ ...e, animal: a.id, t: now - e.ago * 36e5 });
    }
  }
  S.ledger.sort((a, b) => b.t - a.t);
  save();
}
export const reset = cast => {
  saved = true;
  try {
    localStorage.removeItem(KEY);
  } catch {
    /* storage blocked: the demo lives in memory */
  }
  seed(cast);
};
const NONE = Object.freeze({ raised: 0, since: 0, made: 0, sold: 0, sponsor: null }); // an animal that a reset in another tab removed
export const state = () => S,
  money = id => S.money[id] || NONE,
  raised = id => money(id).raised;
/** Reads what other tabs have stored. */
export const refresh = () => sync();
function post(e) {
  S.ledger.unshift(e);
  S.money[e.animal].raised += e.sen;
}
export const days = id => (S.money[id] ? Math.max(0, Math.floor((Date.now() - S.money[id].since) / DAY)) : 0);
export const left = a => (S.money[a.id] ? Math.max(0, a.bill - S.money[a.id].raised) : 0);
const fee = total => Math.round(total * PRICE.fee);

/** Smallest total that pays the rest of this bill after the fee and running costs. */
export function finishTotal(a) {
  let t = Math.floor((left(a) + PRICE.platform) / (1 - PRICE.fee)) - 2;
  while (t - fee(t) - PRICE.platform < left(a)) t++;
  return t;
}
/** How a payment is split. What the co-star no longer needs goes to the next animals in line; only when no bill is open does it join running costs. */
export function quote(total, co, next) {
  const qr = fee(total);
  let rest = total - qr - PRICE.platform;
  const parts = [];
  for (const a of [co, ...next]) {
    const sen = Math.min(rest, left(a));
    if (sen > 0) {
      parts.push({ animal: a, sen });
      rest -= sen;
    }
    if (!rest) break;
  }
  return { total, parts, qr, platform: PRICE.platform + rest };
}
/** Money from this visitor: the shelf thanks them for it, and it is no news to them. */
function own(id, sen) {
  S.mine = { ...S.mine, [id]: mine(id) + sen };
  for (const f of films()) if (f.animal === id) f.seen += sen;
}
export const mine = id => S.mine?.[id] || 0;
export function buyTicket(total, co, next, star) {
  sync();
  const q = quote(total, co, next),
    t = Date.now(),
    id = code(++S.n);
  for (const p of q.parts) post({ type: 'ticket', animal: p.animal.id, sen: p.sen, t, id, star });
  S.platform += q.platform;
  S.fees += q.qr;
  S.money[co.id].sold++;
  S.money[co.id].made++;
  for (const p of q.parts) own(p.animal.id, p.sen);
  S.pass = { id, until: t + PASS, sen: q.parts.reduce((s, p) => s + p.sen, 0), name: q.parts.length === 1 ? q.parts[0].animal.name : null };
  save();
  return { ...q, id };
}
export const pass = () => (S.pass && S.pass.until > Date.now() ? S.pass : null);
const today = () => new Date().toLocaleDateString('en-CA');
/** A free film is a chance to sell, so it lowers the sales rate; HD films belong to a ticket that is already counted.
 * Only the first free film of a visitor and day counts, so remaking trailers cannot push an animal down the line. A server has to enforce this at launch.
 * Every film goes on the visitor's own shelf, in one row per co-star. */
export function filmed(id, { free, title }) {
  sync();
  const m = S.money[id];
  if (!m) return;
  if (free && S.counted !== today()) {
    m.made++;
    S.counted = today();
  }
  const old = films().find(f => f.animal === id),
    first = old || { n: 0, raised: m.raised, mine: mine(id) };
  S.films = [{ ...first, animal: id, title, n: (first.n || 1) + (old ? 1 : 0), seen: m.raised }, ...films().filter(f => f !== old)].slice(0, 12);
  save();
}
/** The visitor's shelf, newest first, one row per co-star: {animal, title of the newest film, n films, seen}. raised, mine: what the bill had at the first film, and how much of it was the visitor's. */
export const films = () => (S.films || []).filter(f => S.money[f.animal]);
/** Co-stars that got money from others since the visitor last looked, [{animal, sen}], the largest sum first. Asking marks all of them as seen. */
export function news() {
  sync();
  const out = films()
    .map(f => ({ animal: f.animal, sen: raised(f.animal) - f.seen }))
    .filter(x => x.sen > 0)
    .sort((a, b) => b.sen - a.sen);
  for (const f of films()) f.seen = raised(f.animal);
  if (out.length) save();
  return out;
}
export function sponsor(s, animals) {
  sync();
  const t = Date.now(),
    id = 'sp' + t.toString(36);
  S.sponsors.push({ ...s, id });
  const given = [];
  for (const a of animals) {
    if (!S.money[a.id] || S.money[a.id].sponsor) continue;
    const sen = Math.min(GIFT, left(a));
    if (sen > 0) {
      post({ type: 'gift', animal: a.id, sen, t, by: id });
      Object.assign(S.money[a.id], { sponsor: id, gift: sen });
      own(a.id, sen);
      given.push({ animal: a, sen });
    }
  }
  save();
  return given;
}
export const sponsorOf = a => {
  const m = S.money[a.id],
    s = m?.sponsor && S.sponsors.find(s => s.id === m.sponsor);
  return s ? { ...s, gift: (m.gift || GIFT) / 100 } : null;
};
export function addAnimal(a) {
  sync();
  S.extra.push(a);
  S.money[a.id] = { raised: 0, since: Date.now(), made: 0, sold: 0, sponsor: null };
  save();
}
/** An urgent case goes first for two weeks only: at launch size one large bill could otherwise hold the line for years. */
export const URGENT = 14;
export const urgent = a => !!a.urgent && Date.now() - a.urgent < URGENT * DAY;
/** False if the listing is gone, for example rejected in another tab. */
export function approve(id, isUrgent = false) {
  sync();
  const a = S.extra.find(a => a.id === id);
  if (a) {
    a.status = 'open';
    if (isUrgent) a.urgent = Date.now();
  }
  save();
  return !!a;
}
export function removeAnimal(id) {
  sync();
  S.extra = S.extra.filter(a => a.id !== id);
  delete S.money[id];
  save();
}
