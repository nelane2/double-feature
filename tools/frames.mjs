// Contact sheet of a genre: node tools/frames.mjs <genre> [out.jpg] [star] [co] [quirk] ; add --time for frame cost, --big=<seconds> for one full frame
import { createRequire } from 'node:module';
import { writeFileSync } from 'node:fs';
import { serve } from './server.mjs';
const DATA = (process.env.DF_DATA || (await import('node:os')).homedir() + '/.cache/double-feature').replaceAll('\\', '/').replace(/\/*$/, '/');
const { chromium } = createRequire(DATA + 'npm/')('playwright-core');
const pos = process.argv.slice(2).filter(a => !a.startsWith('--')),
  [genre, out = `frames-${genre}.jpg`, star = 'ginger', co = 'arang', quirk = 'hungry'] = pos,
  big = process.argv.find(a => a.startsWith('--big='))?.slice(6),
  time = process.argv.includes('--time');
const s = await serve(),
  b = await chromium.launch({ channel: 'msedge', headless: true }),
  p = await b.newPage();
p.on('pageerror', e => console.log('PAGE ERROR', e.message));
p.on('console', m => m.type() === 'error' && console.log('console', m.text()));
await p.goto(`http://localhost:${s.port}/tests/frames.html`);
const r = await p.evaluate(
  async ({ genre, star, co, quirk, big, time }) => {
    const { Trailer, loadFonts } = await import('/js/engine.js'),
      G = (await import(`/js/genres/${genre}.js`)).default,
      F = await (await fetch('/tests/fixtures/cast.json')).json();
    await loadFonts(G);
    const cast = async k => {
      const i = new Image();
      i.src = `/tests/fixtures/${k}.png`;
      await i.decode();
      const c = document.createElement('canvas');
      c.width = i.width;
      c.height = i.height;
      c.getContext('2d').drawImage(i, 0, 0);
      return { id: k, cut: c, ...F[k] };
    };
    const a = await cast(star),
      c = { ...(await cast(co)), bill: 180, raised: 62, need: 'neutering' },
      spec = {
        genre: G,
        star: a,
        co: c,
        words: G.words(quirk, a, c),
        link: 'https://example.org/#/watch',
        sponsor: { name: 'Kedai Bulu', line: 'Pet food and grooming, Petaling Jaya', bg: '#cfe8f2', ink: '#12303c', gift: 50 },
      };
    const cv = document.createElement('canvas');
    if (big) {
      const T = new Trailer(cv, spec, 1280);
      T.frame(+big);
      return { url: cv.toDataURL('image/jpeg', 0.9), info: T.cues };
    }
    const T = new Trailer(cv, spec, 960),
      n = 24,
      W = 216,
      sh = document.createElement('canvas');
    sh.width = W * 12;
    sh.height = 384 * 2;
    const g = sh.getContext('2d');
    let ms = [];
    if (time) {
      for (let i = 0; i < 90; i++) T.frame((i / 90) * T.dur);
      for (let i = 0; i < 180; i++) {
        const t0 = performance.now();
        T.frame((i / 180) * T.dur);
        T.g.getImageData(0, 0, 1, 1);
        ms.push([performance.now() - t0, (i / 180) * T.dur]);
      }
      ms.sort((x, y) => y[0] - x[0]);
    }
    for (let i = 0; i < n; i++) {
      T.frame(((i + 0.5) / n) * T.dur);
      g.drawImage(cv, (i % 12) * W, Math.floor(i / 12) * 384, W, 384);
    }
    return {
      url: sh.toDataURL('image/jpeg', 0.85),
      info: {
        dur: T.dur,
        cues: T.cues,
        slowest: ms.slice(0, 4).map(m => m.map(v => +v.toFixed(1))),
        median: ms.length ? +ms[90][0].toFixed(1) : undefined,
      },
    };
  },
  { genre, star, co, quirk, big, time },
);
writeFileSync(out, Buffer.from(r.url.split(',')[1], 'base64'));
console.log(out, JSON.stringify(r.info));
await b.close();
s.close();
