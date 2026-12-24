// node --test tests/unit.test.mjs   (no dependencies)
import test from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
const mem = {};
globalThis.localStorage = {
  getItem: k => mem[k] ?? null,
  setItem: (k, v) => {
    mem[k] = v;
  },
  removeItem: k => {
    delete mem[k];
  },
};
const DB = await import('../web/js/store.js'),
  K = await import('../web/js/casting.js'),
  J = f => JSON.parse(readFileSync(new URL(f, import.meta.url)));
const M = J('../web/models/wait.json'),
  P = J('wait_parity.json');
globalThis.fetch = async () => ({ ok: true, json: async () => M });
await K.loadWait();
const cfg = J('../tools/cast.config.json'),
  fresh = () => {
    const C = structuredClone(cfg);
    C.animals.forEach(a => {
      a.history = a.history.map(([type, sen, ago, by]) => ({ type, sen, ago, by }));
      const g = a.history.find(h => h.type === 'gift');
      if (g) a.sponsor = g.by;
      a.emb = null;
    });
    DB.reset(C);
    return C;
  };

/** Money from somebody else, written the way another tab would write it. */
const others = (id, sen) => {
  const s = JSON.parse(mem['double-feature-v2']);
  s.money[id].raised += sen;
  mem['double-feature-v2'] = JSON.stringify(s);
  DB.refresh();
};

test('browser wait model equals LightGBM on 200 listings', () =>
  P.x.forEach((x, i) => assert.ok(Math.abs(K.predict(x, M) - P.p[i]) < 2e-3, `row ${i}`)));
test('every profile value in the demo cast is known to the model', () =>
  cfg.animals.forEach(a => {
    for (const c in M.cats) assert.ok(M.cats[c].includes(a.profile[c]), `${a.id} ${c}`);
  }));
test('only the first free trailer of a day counts, and the shelf has one row per co-star with all films counted', () => {
  const [a, b] = fresh().animals,
    made = () => [DB.money(a.id).made, DB.money(b.id).made],
    [x, y] = made();
  for (let i = 0; i < 50; i++) DB.filmed(a.id, { free: true, title: 'A' });
  DB.filmed(b.id, { free: true, title: 'B' });
  DB.filmed(b.id, { free: false, title: 'C' });
  assert.deepEqual(made(), [x + 1, y]);
  assert.deepEqual(
    DB.films().map(f => [f.animal, f.title, f.n]),
    [
      [b.id, 'C', 2],
      [a.id, 'A', 50],
    ],
  );
});
test('a returning visitor hears about new money once, and not about their own ticket', () => {
  const [a, b, ...rest] = fresh().animals;
  DB.filmed(a.id, { free: true, title: 'A' });
  DB.buyTicket(990, a, [b, ...rest], 'x');
  assert.deepEqual(DB.news(), []);
  assert.equal(DB.mine(a.id), 875);
  const gift = rest.find(q => !DB.money(q.id).sponsor);
  DB.filmed(gift.id, { free: true, title: 'B' });
  DB.sponsor({ name: 'Shop' }, [gift]);
  assert.deepEqual(DB.news(), [], 'a gift from the same visitor is no news');
  others(a.id, 500);
  others(gift.id, 2000);
  assert.deepEqual(DB.news(), [
    { animal: gift.id, sen: 2000 },
    { animal: a.id, sen: 500 },
  ]);
  assert.deepEqual(DB.news(), []);
});
test('a sequel keeps the first film: the row counts money since then', () => {
  const [a] = fresh().animals,
    was = DB.money(a.id).raised;
  DB.filmed(a.id, { free: true, title: 'One' });
  others(a.id, 700);
  DB.filmed(a.id, { free: true, title: 'Two' });
  const [f] = DB.films();
  assert.deepEqual([f.title, f.n, f.raised, f.seen], ['Two', 2, was, was + 700]);
});
test('a RM 9.90 ticket splits to 8.75 + 1.00 + 0.15', () => {
  const C = fresh();
  const [co, ...rest] = C.animals;
  const q = DB.quote(990, co, rest);
  assert.deepEqual([q.parts.reduce((s, p) => s + p.sen, 0), q.platform, q.qr], [875, 100, 15]);
});
test('the page shows the same split it charges, for every amount', () => {
  const C = fresh();
  const [co, ...rest] = C.animals;
  for (const t of [990, 2500, DB.finishTotal(co)]) {
    const q = DB.quote(t, co, rest),
      r = DB.buyTicket(t, co, rest, 'x');
    assert.deepEqual(r.parts, q.parts);
    assert.equal(r.parts.reduce((s, p) => s + p.sen, 0) + r.platform + r.qr, t);
  }
});
test('"pays the rest" closes the bill and is the smallest such amount', () => {
  for (const a of fresh().animals) {
    const t = DB.finishTotal(a),
      l = DB.left(a);
    assert.ok(DB.quote(t, a, []).parts[0].sen === l);
    assert.ok(DB.quote(t - 1, a, []).parts[0].sen < l);
  }
});
test('no bill is ever overfunded and no sen disappears', () => {
  const C = fresh(),
    S0 = DB.state();
  let vet = 0,
    plat = 0,
    fees = 0,
    paid = 0;
  const start = C.animals.reduce((s, a) => s + a.bill - DB.left(a), 0),
    total = C.animals.reduce((s, a) => s + a.bill, 0),
    p0 = S0.platform,
    f0 = S0.fees;
  for (let n = 0; n < 900; n++) {
    const q = K.rank(C.animals).map(x => x.a);
    if (!q.length) break;
    const t = n % 7 ? 990 : 2500,
      r = DB.buyTicket(t, q[0], q.slice(1), 'x');
    paid += t;
    vet += r.parts.reduce((s, p) => s + p.sen, 0);
    plat += r.platform;
    fees += r.qr;
  }
  assert.equal(start + vet, total);
  assert.equal(vet + plat + fees, paid);
  assert.equal(DB.state().platform - p0, plat);
  assert.equal(DB.state().fees - f0, fees);
  C.animals.forEach(a => assert.ok(DB.money(a.id).raised <= a.bill));
  assert.equal(
    DB.state().ledger.reduce((s, e) => s + e.sen, 0),
    total,
  );
});
test('opening gifts never exceed what is left', () => {
  const C = fresh();
  const a = C.animals.find(x => !DB.sponsorOf(x));
  while (DB.left(a) > 1000) DB.buyTicket(990, a, [], 'x');
  const l = DB.left(a),
    g = DB.sponsor({ name: 's' }, [a]);
  assert.equal(g[0].sen, l);
  assert.equal(DB.left(a), 0);
});
test('a ticket is valid for 24 hours', () => {
  const C = fresh();
  assert.equal(DB.pass(), null);
  DB.buyTicket(990, C.animals[0], [], 'x');
  assert.ok(DB.pass());
  DB.state().pass.until = Date.now() - 1;
  assert.equal(DB.pass(), null);
});
test('casting order follows the published index; paid and unreviewed animals are never cast', () => {
  const C = fresh();
  C.animals[1].status = 'review';
  while (DB.left(C.animals[2])) DB.buyTicket(990, C.animals[2], [], 'x');
  const r = K.rank(C.animals);
  assert.ok(!r.some(x => x.a === C.animals[1] || x.a === C.animals[2]));
  for (let i = 1; i < r.length; i++) assert.ok(r[i - 1].index >= r[i].index);
  r.forEach(x => {
    const m = DB.money(x.a.id);
    assert.ok(
      Math.abs(x.mean - (3.5 + m.sold) / (250 + m.made)) < 1e-12 &&
        Math.abs(x.index - (x.risk * Math.sqrt(Math.max(x.rate, 0.007))) / Math.max(x.left / 100, 20)) < 1e-12,
    );
  });
});
test('a tiny bill cannot jump the queue', () => {
  assert.equal(K.index(0.3, 0.014, 1), K.index(0.3, 0.014, 20));
});
test('fake trailers can push an animal down by 30% at most', () => {
  assert.ok(K.index(0.3, 1e-9, 200) / K.index(0.3, 0.014, 200) > 0.7);
});
test('Python simulation uses the same constants', () => {
  const py = readFileSync(new URL('../ml/casting_sim.py', import.meta.url), 'utf8');
  assert.match(py, /SHAPE = 3\.5/);
  assert.match(py, /p0=0?\.014/);
  assert.match(py, /FLOOR, LOW, POWER = 20, 0\.5, 0\.5/);
  assert.equal(K.P0, 0.014);
  assert.equal(K.SHAPE, 3.5);
  assert.equal(K.FLOOR, 20);
  assert.equal(K.LOW, 0.5);
});
test('the lucky draw has the mean and spread of the learned sales rate', () => {
  for (const [sold, made] of [
    [0, 0],
    [4, 190],
    [20, 600],
  ]) {
    const n = 40000,
      x = Array.from({ length: n }, () => K.drawRate(sold, made)),
      m = x.reduce((a, b) => a + b) / n,
      sd = Math.sqrt(x.reduce((a, b) => a + (b - m) ** 2, 0) / n),
      M = K.buyRate(sold, made);
    assert.ok(Math.abs(m / M - 1) < 0.02, `mean ${m} ${M}`);
    assert.ok(Math.abs(sd / (M / Math.sqrt(3.5 + sold)) - 1) < 0.04);
  }
});
test('order holds still during one visit', () => {
  const C = fresh(),
    a = K.rank(C.animals).map(x => x.a.id);
  assert.deepEqual(
    K.rank(C.animals).map(x => x.a.id),
    a,
  );
});
test('“not sure” cannot move an animal up, and the model asks nothing a lister could pad', () => {
  assert.ok(!M.features.some(f => /Fee|PhotoAmt|DescLen/.test(f)));
  for (const a of fresh().animals) {
    const p = a.profile,
      b = K.fair(p);
    assert.equal(K.fair({ ...p }), b);
    for (const k of ['Vaccinated', 'Sterilized'])
      assert.ok(K.fair({ ...p, [k]: 'Not Sure' }) <= Math.min(K.fair({ ...p, [k]: 'Yes' }), K.fair({ ...p, [k]: 'No' })) + 1e-12);
  }
});
test('a sponsor never replaces another sponsor', () => {
  const C = fresh(),
    a = C.animals.find(x => DB.sponsorOf(x));
  const was = DB.sponsorOf(a).name;
  assert.equal(DB.sponsor({ name: 'other' }, [a]).length, 0);
  assert.equal(DB.sponsorOf(a).name, was);
});

test('every fixed Malay sentence still belongs to a sentence on the site', async () => {
  globalThis.location ??= { search: '' };
  const D = (await import('../web/js/ms.js')).default,
    at = f => readFileSync(new URL('../web/' + f, import.meta.url), 'utf8'),
    js = ['app', 'casting', 'dom', 'engine', 'how', 'i18n', 'model', 'rescuers', 'shared', 'showing', 'sponsors', 'store', 'studio', 'tickets'],
    html = at('index.html').replace(/<[^>]+>/g, m => ` | ${[...m.matchAll(/="([^"]*)"/g)].map(x => x[1]).join(' | ')} | `),
    all = [html, at('cast.json'), ...js.map(f => at(`js/${f}.js`)), ...['kaiju', 'space', 'noir', 'romance'].map(f => at(`js/genres/${f}.js`))]
      .join(' ')
      .replace(/&nbsp;|\\u00a0/g, ' ')
      .replace(/&amp;/g, '&')
      .replace(/\\'/g, "'")
      .replace(/\s+/g, ' ');
  const built = /^(Launch|Busy site), (none|measured|stronger)$|^(Resaved|Mirrored|Recoloured|Cropped \d+%|Tilted 8°)$/; // put together from parts
  assert.deepEqual(
    Object.keys(D.exact).filter(k => !all.includes(k) && !built.test(k)),
    [],
  );
});

test('an urgent bill goes first, but only for two weeks', () => {
  const C = fresh(),
    last = K.rank(C.animals).at(-1).a;
  last.urgent = Date.now();
  assert.equal(K.rank(C.animals)[0].a, last);
  assert.match(K.why(K.rank(C.animals)[0], K.rank(C.animals))[0], /cannot wait/);
  last.urgent = Date.now() - (DB.URGENT + 1) * 864e5;
  assert.notEqual(K.rank(C.animals)[0].a, last);
});

test('every Malay pattern catches as many values as its sentence uses', async () => {
  const D = (await import('../web/js/ms.js')).default;
  for (const [re, f] of D.patterns) {
    const groups = new RegExp(re.source + '|').exec('').length - 1;
    assert.ok(f.length <= groups, `${re.source.slice(0, 80)}: ${groups} caught, ${f.length} used`);
  }
});
