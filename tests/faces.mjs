// How much of each face can the audience see? Every movie, every scene with pets, each photo as star and as co-star.
// The TRUE head box, drawn by the Oxford annotators, is painted over and the frame drawn again: pixels that change are pixels of the head that are
// visible. The movie itself only knows the box HeadNet predicted, so a wrong prediction costs points here. Photos: the 369 that HeadNet never saw
// (tests/fixtures/heads.txt; PetCut did see 90% of the trainval photos, but not their head boxes). Each shot is measured in the middle and near its end.
// Usage: node tests/faces.mjs [photos, default 24] [names,with,commas] [sheet folder]
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { serve } from '../tools/server.mjs';
const DATA = (process.env.DF_DATA || homedir() + '/.cache/double-feature').replaceAll('\\', '/').replace(/\/*$/, '/'),
  { chromium } = createRequire(DATA + 'npm/')('playwright-core');
const N = +(process.argv[2] ?? 24),
  names = (process.argv[3] || '').split(',').filter(Boolean),
  out = process.argv[4],
  truth = Object.fromEntries(
    readFileSync('tests/fixtures/heads.txt', 'utf8')
      .trim()
      .split('\n')
      .map(l => {
        const [n, ...b] = l.trim().split(' ');
        return [n, b.map(Number)];
      }),
  ),
  pool = Object.keys(truth);
for (let i = 0; i < N; i++) names.push(pool[Math.floor((i * pool.length) / N)]);
const s = await serve(),
  b = await chromium.launch({ channel: 'msedge', headless: true }),
  rows = [],
  hits = [];
let next = 0;
async function worker() {
  const p = await b.newPage();
  p.on('pageerror', e => console.log('PAGE ERROR', e.message));
  await p.goto(`http://localhost:${s.port}/tests/frames.html`);
  await p.evaluate(async () => {
    const M = await import('/js/model.js'),
      E = await import('/js/engine.js'),
      G = await Promise.all(['kaiju', 'space', 'noir', 'romance'].map(n => import(`/js/genres/${n}.js`).then(m => m.default)));
    for (const g of G) await E.loadFonts(g);
    const C = await (await fetch('/cast.json')).json(),
      m = C.animals.find(a => a.name === 'Milo'),
      bmp = await createImageBitmap(await (await fetch(`/img/${m.id}.webp`)).blob()),
      cv = document.createElement('canvas');
    cv.width = bmp.width;
    cv.height = bmp.height;
    cv.getContext('2d').drawImage(bmp, 0, 0);
    const milo = { ...m, cut: cv, bill: 180, raised: 0 },
      HH = 400,
      WW = 225;
    window.run = async (b64, sheet, box) => {
      const r = await M.analyse(await M.readPhoto(new File([Uint8Array.from(atob(b64), c => c.charCodeAt(0))], 'x.jpg', { type: 'image/jpeg' })));
      if (!r.ok) return { refused: r.reason };
      const [X0, Y0, X1, Y1] = [box[0] - r.at[0], box[1] - r.at[1], box[2] - r.at[0], box[3] - r.at[1]].map((v, i) =>
          Math.min(1, Math.max(0, v / (i % 2 ? r.cut.height : r.cut.width))),
        ),
        real = { x: (X0 + X1) / 2, y: (Y0 + Y1) / 2, w: X1 - X0, h: Y1 - Y0 },
        hit = Math.abs(r.head.x - real.x) < real.w / 2 && Math.abs(r.head.y - real.y) < real.h / 2;
      const k = Math.min(1, 700 / Math.max(r.cut.width, r.cut.height)),
        cut = document.createElement('canvas');
      cut.width = r.cut.width * k;
      cut.height = r.cut.height * k;
      cut.getContext('2d').drawImage(r.cut, 0, 0, cut.width, cut.height);
      // some movies crop the cut-out: the crop that turned the predicted box into q turns the true box the same way
      const moved = q => {
        const cw = r.head.w / q.w,
          ch = r.head.h / q.h;
        return { x: (real.x - r.head.x) / cw + q.x, y: (real.y - r.head.y) / ch + q.y, w: real.w / cw, h: real.h / ch };
      };
      // paints the head box of any prepared cut-out; returns the picture and how many of its pixels are head
      const paint = (c, q) => {
        const o = document.createElement('canvas');
        o.width = c.width;
        o.height = c.height;
        const g = o.getContext('2d');
        g.drawImage(c, 0, 0);
        const im = g.getImageData(0, 0, c.width, c.height),
          d = im.data;
        let n = 0;
        for (let Y = 0; Y < c.height; Y++)
          for (let X = 0; X < c.width; X++)
            if (Math.abs(X / c.width - q.x) < q.w / 2 && Math.abs(Y / c.height - q.y) < q.h / 2) {
              const i = (Y * c.width + X) * 4;
              if (d[i + 3] > 128) n++;
              for (let k = 0; k < 3; k++) d[i + k] = d[i + k] > 128 ? 0 : 255;
            }
        g.putImageData(im, 0, 0);
        return [o, n];
      };
      const res = [],
        grid = sheet && document.createElement('canvas');
      if (grid) {
        grid.width = WW * 24;
        grid.height = HH * 2;
        grid.getContext('2d', { willReadFrequently: true });
      }
      for (const gen of G)
        for (const role of ['star', 'co']) {
          const made = [0, 1].map(mark => {
            const pet = {
                id: 'me',
                name: 'Mochi',
                species: r.species,
                cut,
                cutBottom: r.cutBottom,
                cutL: r.cutL,
                cutR: r.cutR,
                head: r.head,
                bill: 180,
                raised: 0,
              },
              star = role === 'star' ? pet : milo,
              co = role === 'co' ? pet : milo;
            const v = document.createElement('canvas');
            v.getContext('2d', { willReadFrequently: true });
            const T = new E.Trailer(
                v,
                {
                  genre: gen,
                  star,
                  co,
                  words: gen.words('hungry', star, co),
                  link: 'http://x',
                  quirk: 'hungry',
                  ticket: { paid: 'RM 8.75', name: 'Milo' },
                },
                HH,
              ),
              S = T.S,
              graded = S.graded.bind(S),
              pet0 = S.pet.bind(S),
              seen = new Map(),
              one = { v, T, want: 0, tall: {} };
            let last = 0;
            S.graded = (c, o) => {
              const z = graded(c, o);
              if (!String(c.id).startsWith('me')) return z;
              if (!seen.has(z)) seen.set(z, paint(z, moved(E.headOf(c))));
              last = seen.get(z)[1] / z.width / z.height;
              return mark ? seen.get(z)[0] : z;
            };
            S.pet = (g, c, o) => {
              const z = pet0(g, c, o),
                m = g.getTransform(),
                me = String(c.id).startsWith('me');
              if (!o.flat && g.canvas === v) one.tall[me ? 'me' : 'mate'] = z.h * E.headOf(c).h * Math.sqrt(Math.abs(m.a * m.d - m.b * m.c));
              if (String(c.id).startsWith('me') && !o.flat && g.canvas === v)
                one.want = Math.max(one.want, z.w * z.h * Math.abs(m.a * m.d - m.b * m.c) * last);
              return z;
            };
            return one;
          });
          for (const [shot, at] of [0, 1, 2, 3, 4, 5].flatMap(s => [
            [s, 0.5],
            [s, 0.8],
          ])) {
            const [x, y] = made.map(o => {
                o.want = 0;
                o.tall = {};
                o.T.frame(o.T.cues[1 + shot] + o.T.scenes[1 + shot].dur * at);
                return o.v.getContext('2d').getImageData(0, 0, o.v.width, HH).data;
              }),
              { v: A, want, tall } = made[0];
            if (!want) continue;
            let n = 0;
            for (let i = 0; i < x.length; i += 4) if (Math.abs(x[i] - y[i]) + Math.abs(x[i + 1] - y[i + 1]) + Math.abs(x[i + 2] - y[i + 2]) > 24) n++;
            res.push([
              gen.id,
              shot === 5 ? 'bow' : shot === 4 ? 'title' : 'scene ' + (shot + 1),
              role,
              Math.min(1, n / want),
              want / A.width / HH,
              tall.mate ? tall.me / tall.mate : null,
            ]);
            if (grid && at === 0.8) grid.getContext('2d').drawImage(A, WW * (G.indexOf(gen) * 6 + shot), role === 'star' ? 0 : HH, WW, HH);
          }
          for (const o of made) {
            for (const c of o.T.S.cache.values()) if (c instanceof HTMLCanvasElement) c.width = 0;
            o.v.width = 0;
          }
        }
      return { res, hit, url: grid ? grid.toDataURL('image/jpeg', 0.85) : '' };
    };
  });
  while (next < names.length) {
    const f = names[next++];
    let r;
    try {
      r = await p.evaluate(([a, sh, q]) => run(a, sh, q), [readFileSync(`${DATA}pets/images/${f}.jpg`).toString('base64'), !!out, truth[f]]);
    } catch (e) {
      r = { refused: e.message.slice(0, 200) };
    }
    if (r.refused) {
      console.log(f, r.refused);
      continue;
    }
    hits.push(r.hit);
    for (const q of r.res) rows.push([f, ...q]);
    if (out) writeFileSync(`${out}/f-${f}.jpg`, Buffer.from(r.url.split(',')[1], 'base64'));
  }
}
await Promise.all(Array.from({ length: 4 }, worker));
await b.close();
s.close();
const mean = a => a.reduce((x, y) => x + y, 0) / a.length,
  by = {};
for (const r of rows) (by[`${r[1]} ${r[2]} ${r[3]}`] ??= []).push(r[4]);
for (const [k, v] of Object.entries(by).sort()) console.log(k.padEnd(24), 'mean', mean(v).toFixed(2), 'worst', Math.min(...v).toFixed(2));
const size = rows
    .filter(r => r[3] === 'star' && r[6])
    .map(r => r[6])
    .sort((a, b) => a - b), // the paying visitor's pet beside the rescue, by head height
  small = size.filter(v => v < 0.75).length / size.length;
console.log(
  `star's head against the co-star's in ${size.length} two-shots: worst ${size[0]?.toFixed(2)}, middle ${size[size.length >> 1]?.toFixed(2)}, under three quarters in ${(small * 100).toFixed(1)}%`,
);
for (const r of rows.filter(r => r[3] === 'star' && r[6] && r[6] < 0.75).slice(0, 12)) console.log('   small', r[0], r[1], r[2], r[6].toFixed(2));
const bad = rows.filter(r => r[4] < 0.6).sort((a, b) => a[4] - b[4]);
console.log(`head found through the real cut-out: ${hits.filter(Boolean).length} of ${hits.length}`);
console.log(
  `${rows.length} frames, ${names.length} photos: mean visible ${mean(rows.map(r => r[4])).toFixed(3)}, at least 60% visible in ${(100 - (bad.length / rows.length) * 100).toFixed(1)}%`,
);
for (const r of bad.slice(0, 30)) console.log('  ', r[0], r[1], r[2], r[3], r[4].toFixed(2), 'head is', (r[5] * 100).toFixed(1) + '% of the frame');
if (N >= 100 && process.argv.length < 4)
  writeFileSync(
    'ml/faces_metrics.json',
    JSON.stringify({
      photos: hits.length,
      frames: rows.length,
      found: hits.filter(Boolean).length,
      over60: +(1 - bad.length / rows.length).toFixed(4),
      mean: +mean(rows.map(r => r[4])).toFixed(4),
      worst: +Math.min(...rows.map(r => r[4])).toFixed(3),
    }),
  );
if (!rows.length || bad.length > rows.length * 0.03) process.exitCode = 1;
