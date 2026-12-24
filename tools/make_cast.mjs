// Builds web/cast.json and web/img/*.webp with the SAME browser code visitors run (js/model.js). Needs Edge installed.
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { serve } from './server.mjs';
const DATA = (process.env.DF_DATA || (await import('node:os')).homedir() + '/.cache/double-feature').replaceAll('\\', '/').replace(/\/*$/, '/');
const { chromium } = createRequire(DATA + 'npm/')('playwright-core');
const C = JSON.parse(readFileSync('tools/cast.config.json')),
  P = DATA + 'pets/images/';
mkdirSync('web/img', { recursive: true });
const s = await serve(),
  b = await chromium.launch({ channel: 'msedge', headless: true }),
  p = await b.newPage();
p.on('pageerror', e => console.log('PAGE ERROR', e.message));
await p.goto(`http://localhost:${s.port}/tests/frames.html`);
for (const a of [...C.animals, ...C.stars]) {
  const r = await p.evaluate(
    async ([b64, violet]) => {
      const { readPhoto, analyse } = await import('/js/model.js'),
        f = new File([Uint8Array.from(atob(b64), c => c.charCodeAt(0))], 'x.jpg', { type: 'image/jpeg' }),
        ph = await readPhoto(f),
        r = await analyse(ph);
      if (!r.ok) return r;
      const k = Math.min(1, 760 / r.cut.height, 760 / r.cut.width),
        c = document.createElement('canvas');
      c.width = r.cut.width * k;
      c.height = r.cut.height * k;
      const g = c.getContext('2d');
      g.imageSmoothingQuality = 'high';
      g.drawImage(r.cut, 0, 0, c.width, c.height);
      if (violet) {
        // black fur on a coloured backdrop: the JPEG leaves violet blocks along the edge. Take the colour out, and drop the loose ones.
        const I = g.getImageData(0, 0, c.width, c.height),
          d = I.data;
        for (let i = 0; i < d.length; i += 4) {
          const v = (d[i] + d[i + 2]) / 2 - d[i + 1];
          if (v > 45) d[i + 3] = 0;
          else if (v > 6 && d[i + 2] > d[i]) d[i] = d[i + 2] = d[i + 1];
        }
        g.putImageData(I, 0, 0);
      }
      return { ...r, cut: c.toDataURL('image/webp', 0.88), w: c.width, h: c.height };
    },
    [readFileSync(P + a.photo + '.jpg').toString('base64'), a.violet],
  );
  if (!r.ok) {
    console.log('REJECTED', a.id, r.reason);
    continue;
  }
  writeFileSync(`web/img/${a.id}.webp`, Buffer.from(r.cut.split(',')[1], 'base64'));
  if (r.species !== a.species) console.log('SPECIES MISMATCH', a.id, r.species);
  a.cutBottom = r.cutBottom;
  a.cutL = r.cutL;
  a.cutR = r.cutR;
  a.head = r.head;
  a.emb = r.emb.map(v => +v.toFixed(4));
  a.w = r.w;
  a.h = r.h;
  if (a.history) {
    const g = a.history.find(h => h[0] === 'gift');
    if (g) a.sponsor = g[3];
    a.history = a.history.map(([type, sen, ago, by]) => ({ type, sen, ago, by }));
  }
  console.log(a.id, r.species, r.conf.toFixed(3), r.w + 'x' + r.h, 'bottom', r.cutBottom, Math.round(r.ms) + ' ms');
}
writeFileSync('web/cast.json', JSON.stringify(C));
await b.close();
s.close();
