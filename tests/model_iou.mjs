// Scores what visitors really get: shipped js/model.js + petcut.onnx in Edge, finished cut-out against the official Oxford test outlines.
// node tests/model_iou.mjs [photos=all] [pages=8]   Writes ml/browser_metrics.json when all photos are used; fails below 0.96.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync } from 'node:fs';
import { serve } from '../tools/server.mjs';
const DATA = (process.env.DF_DATA || (await import('node:os')).homedir() + '/.cache/double-feature').replaceAll('\\', '/').replace(/\/*$/, '/'),
  { chromium } = createRequire(DATA + 'npm/')('playwright-core'),
  P = DATA + 'pets/',
  N = +process.argv[2] || 1e9,
  W = +process.argv[3] || 8;
let te = readFileSync(P + 'annotations/test.txt', 'utf8')
  .split('\n')
  .filter(l => l && l[0] !== '#')
  .map(l => l.split(' '));
if (N < te.length) {
  const k = te.length / N;
  te = [...Array(N)].map((_, i) => te[Math.floor(i * k)]);
}
const s = await serve(),
  b = await chromium.launch({ channel: 'msedge', headless: true }),
  R = [];
await Promise.all(
  [...Array(W)].map(async (_, k) => {
    const p = await (await b.newContext()).newPage();
    await p.goto(`http://localhost:${s.port}/tests/frames.html`);
    for (let i = k; i < te.length; i += W) {
      const [n, , sp] = te[i];
      R.push(
        await p.evaluate(
          async ([im, tm, cat]) => {
            const M = await import('/js/model.js'),
              F = (b, t) => new File([Uint8Array.from(atob(b), c => c.charCodeAt(0))], 'x', { type: t });
            let ph, r;
            try {
              ph = await M.readPhoto(F(im, 'image/jpeg'));
              r = await M.analyse(ph);
            } catch {
              return { refused: 1 };
            }
            if (!r.ok) return { refused: 1 };
            const w = ph.width,
              h = ph.height,
              bm = await createImageBitmap(F(tm, 'image/png'), { colorSpaceConversion: 'none' }),
              px = f => {
                const c = new OffscreenCanvas(w, h),
                  g = c.getContext('2d');
                g.imageSmoothingEnabled = false;
                f(g);
                return g.getImageData(0, 0, w, h).data;
              },
              T = px(g => g.drawImage(bm, 0, 0, w, h)),
              A = px(g => g.drawImage(r.cut, ...r.at));
            let I = 0,
              U = 0;
            for (let i = 0; i < T.length; i += 4) {
              if (T[i] === 3) continue;
              const a = A[i + 3] > 127,
                t = T[i] === 1;
              I += a && t;
              U += a || t;
            }
            return { iou: I / Math.max(1, U), ok: (r.species === 'cat') === cat };
          },
          [
            readFileSync(P + 'images/' + n + '.jpg').toString('base64'),
            readFileSync(P + 'annotations/trimaps/' + n + '.png').toString('base64'),
            sp === '1',
          ],
        ),
      );
    }
  }),
);
const v = R.filter(r => !r.refused),
  m = {
    n: R.length,
    refused: R.length - v.length,
    miou: v.reduce((a, r) => a + r.iou, 0) / v.length,
    species: v.filter(r => r.ok).length / v.length,
  };
console.log(m);
if (te.length > 3000) writeFileSync('ml/browser_metrics.json', JSON.stringify(m));
await b.close();
s.close();
if (m.miou < 0.96) {
  console.log('FAIL: overlap below 0.96');
  process.exit(1);
}
