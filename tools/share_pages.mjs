// One small page per demo animal, because chat apps ignore everything after # in a link. It carries the title, text and picture for the preview
// and sends people on to the studio. Before publishing, run it with the real address: SITE=https://example.org/ node tools/share_pages.mjs
import { createRequire } from 'node:module';
import { readFileSync, writeFileSync, mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { serve } from './server.mjs';
const DATA = (process.env.DF_DATA || homedir() + '/.cache/double-feature').replaceAll('\\', '/').replace(/\/*$/, '/'),
  { chromium } = createRequire(DATA + 'npm/')('playwright-core');
const SITE = process.env.SITE ? process.env.SITE.replace(/\/*$/, '/') : '',
  C = JSON.parse(readFileSync('web/cast.json')),
  esc = s => s.replace(/[&<>"]/g, c => `&#${c.charCodeAt(0)};`);
const s = await serve(),
  b = await chromium.launch({ channel: 'msedge', headless: true }),
  p = await b.newPage();
p.on('pageerror', e => console.log('PAGE ERROR', e.message));
await p.goto(`http://localhost:${s.port}/tests/frames.html`);
/** 1200 x 630: what a link to `co` looks like in a chat. */
const picture = (star, co, title, sub) =>
  p.evaluate(
    async ([star, co, title, sub]) => {
      const E = await import('/js/engine.js');
      await E.loadFonts({ fonts: [] });
      const c = document.createElement('canvas');
      c.width = 1200;
      c.height = 630;
      const g = c.getContext('2d');
      for (let i = 0; i < 10; i++) {
        const q = g.createLinearGradient(i * 120, 0, i * 120 + 120, 0);
        q.addColorStop(0, '#8f0f29');
        q.addColorStop(0.5, '#b81c3c');
        q.addColorStop(1, '#8f0f29');
        g.fillStyle = q;
        g.fillRect(i * 120, 0, 121, 630);
      }
      g.fillStyle = '#ffd35c';
      g.beginPath();
      g.ellipse(890, 640, 310, 520, 0, 0, 7);
      g.fill();
      g.fillStyle = '#cfe8f2';
      g.beginPath();
      g.ellipse(890, 640, 284, 492, 0, 0, 7);
      g.fill();
      const put = async (a, x, w, h, side) => {
        const i = await createImageBitmap(await (await fetch(`/img/${a.id}.webp`)).blob()),
          cv = document.createElement('canvas');
        cv.width = i.width;
        cv.height = i.height;
        cv.getContext('2d').drawImage(i, 0, 0);
        const who = E.shoulder({ ...a, cut: cv }),
          k = Math.min(w / i.width, h / i.height),
          right = E.headOf(a).x > 0.56,
          flip = side < 0 ? right : side > 0 ? !right : false;
        g.save();
        g.translate(x, 0);
        g.scale(flip ? -1 : 1, 1);
        g.drawImage(who.cut, (-i.width * k) / 2, 640 - i.height * k, i.width * k, i.height * k);
        g.restore();
      };
      if (star) {
        await put(co, 1010, 300, 400, 1);
        await put(star, 780, 300, 400, -1);
      } else await put(co, 890, 440, 450, 0);
      E.text(g, title, { x: 60, y: 210, w: 520, size: 74, font: 'Limelight', color: '#fff', align: 'left', maxLines: 4, lh: 1.05 });
      E.text(g, sub, { x: 60, y: 440, w: 500, size: 34, weight: 600, color: '#fff', align: 'left', maxLines: 3 });
      E.text(g, 'Double Feature', { x: 60, y: 560, w: 500, size: 38, font: 'Limelight', color: '#ffd35c', align: 'left', maxLines: 1 });
      return c.toDataURL('image/jpeg', 0.86).split(',')[1];
    },
    [star, co, title, sub],
  );
const tags = (title, text, path, image) =>
  [
    ['og:type', 'website'],
    ['og:site_name', 'Double Feature'],
    ['og:title', title],
    ['og:description', text],
    ...(SITE ? [['og:url', SITE + path]] : []),
    ['og:image', SITE ? SITE + path + image : image],
    ['og:image:width', '1200'],
    ['og:image:height', '630'],
  ]
    .map(([k, v]) => `<meta property="${k}" content="${esc(v)}">`)
    .join('\n') + '\n<meta name="twitter:card" content="summary_large_image">';
for (const a of C.animals) {
  const title = `Put your pet in a movie with ${a.name}`,
    text = `${a.name} needs help with a vet bill: ${a.need}. Your ticket helps pay it. Demo: this animal and bill are made up.`;
  mkdirSync(`web/a/${a.id}`, { recursive: true });
  writeFileSync(`web/a/${a.id}/card.jpg`, Buffer.from(await picture(null, a, title, `Your ticket helps with a vet bill. (Demo)`), 'base64'));
  writeFileSync(
    `web/a/${a.id}/index.html`,
    `<!doctype html>\n<html lang="en"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1">\n<title>${esc(title)} | Double Feature</title>\n<meta name="description" content="${esc(text)}">\n${tags(title, text, `a/${a.id}/`, 'card.jpg')}\n<meta http-equiv="refresh" content="0;url=../../#/?with=${a.id}">\n</head><body><p><a href="../../#/?with=${a.id}">${esc(title)}</a></p></body></html>\n`,
  );
}
const T = 'Your pet gets a movie trailer',
  X = 'Your ticket helps pay a rescue’s vet bill. Demo: payments and rescue profiles are made up.';
writeFileSync(
  'web/img/card.jpg',
  Buffer.from(await picture(C.stars[0], C.animals[1], T, 'Your ticket helps pay a rescue’s vet bill. (Demo)'), 'base64'),
);
const H = readFileSync('web/index.html', 'utf8').replace(
  /<!-- share -->[\s\S]*<!-- \/share -->/,
  `<!-- share -->\n${tags(T, X, '', 'img/card.jpg')}\n<!-- /share -->`,
);
writeFileSync('web/index.html', H);
console.log(C.animals.length, 'pages', SITE || '(no SITE given: previews need a full address)');
await b.close();
s.close();
