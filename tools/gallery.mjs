// Cover and screenshots for the Kaggle Writeup, taken from the running site. node tools/gallery.mjs [outdir]
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { serve } from './server.mjs';
const DATA = (process.env.DF_DATA || homedir() + '/.cache/double-feature').replaceAll('\\', '/').replace(/\/*$/, '/'),
  { chromium } = createRequire(DATA + 'npm/')('playwright-core'),
  OUT = process.argv[2] || fileURLToPath(new URL('../docs/gallery', import.meta.url));
mkdirSync(OUT, { recursive: true });
const s = await serve(),
  U = `http://localhost:${s.port}/`,
  b = await chromium.launch({ channel: 'msedge', headless: true }),
  p = await (await b.newContext({ viewport: { width: 1280, height: 800 }, deviceScaleFactor: 1.5, reducedMotion: 'reduce' })).newPage(),
  shot = async (n, height = 800) => {
    await p.setViewportSize({ width: 1280, height });
    await p.waitForTimeout(300);
    await p.screenshot({ path: `${OUT}/${n}.jpg`, type: 'jpeg', quality: 88 });
  },
  ready = () => p.waitForFunction(() => document.documentElement.dataset.ready),
  heading = t =>
    p.evaluate(t => {
      const h = [...document.querySelectorAll('h2,h3')].find(e => e.offsetParent && e.textContent.trim().startsWith(t));
      scrollTo(0, h.getBoundingClientRect().top + scrollY - 30);
    }, t);
p.on('pageerror', e => console.log('ERROR', e.message));
await p.goto(U);
await ready();
await p.waitForTimeout(2500);
/** The four posters, as the site draws them. */
const stills = await p.evaluate(async () => {
  const [{ spec, GENRES }, { poster, loadFonts }, { words }] = await Promise.all(['shared', 'engine', 'i18n'].map(m => import(`/js/${m}.js`)));
  const out = [];
  for (const genre of GENRES) {
    await loadFonts(genre);
    const s = spec();
    out.push(poster({ ...s, genre, words: words(genre, s.quirk, s.star, s.co) }, 1200).toDataURL('image/jpeg', 0.92));
  }
  return out;
});
await p.click('#genres button >> nth=0');
await p.waitForTimeout(700);
await shot('1-studio');
await p.click('#buy');
await p.waitForSelector('dialog .btn.big');
await p.waitForTimeout(600);
await shot('2-ticket', 1000);
await p.click('dialog .btn.big');
await p.waitForTimeout(1200);
await p.keyboard.press('Escape');
await p.evaluate(async () => {
  // the shelf fills when a film is made; here two films are noted without waiting for the camera
  const D = await import('/js/store.js'),
    { st, spec } = await import('/js/shared.js'),
    [a, b] = [
      st.co,
      (await import('/js/shared.js'))
        .queue()
        .map(x => x.a)
        .find(x => x.id !== st.co.id),
    ];
  D.filmed(b.id, { free: true, title: 'The Second Dinner of Ginger' });
  D.filmed(a.id, { free: true, title: spec().words.title });
});
await p.goto(U + '#/showing');
await p.waitForTimeout(700);
await shot('3-now-showing', 1290);
await p.goto(U + '#/rescuers');
await p.setInputFiles(
  '#rfile',
  ['Abyssinian_100', 'Abyssinian_121', 'Abyssinian_112'].map(n => `${DATA}pets/images/${n}.jpg`),
);
await p.waitForSelector('#rpick input', { timeout: 60000 });
await p.waitForTimeout(1500);
await shot('4-rescuers', 1000);
await p.goto(U + '#/how');
await p.waitForTimeout(700);
await p.setViewportSize({ width: 1280, height: 900 });
await heading('Animals with plain photos');
await shot('5-plain-photos-wait', 352);
await p.goto(U);
await ready();
await p.waitForTimeout(1500);
// what a ticket buys, next to the free posters
const call = await p.evaluate(async () => {
  const [{ spec }, { curtainStill }] = await Promise.all([import('/js/shared.js'), import('/js/engine.js')]);
  return curtainStill(spec(), 1200).toDataURL('image/jpeg', 0.92);
});
const c = await (await b.newContext({ viewport: { width: 1120, height: 560 }, deviceScaleFactor: 2 })).newPage();
await c.route('**/card.html', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html>' }));
await c.goto(U + 'card.html');
await c.setContent(`<style>@font-face{font-family:L;src:url(${U}fonts/limelight-latin-400-normal.woff2)}@font-face{font-family:I;src:url(${U}fonts/instrument-sans-latin-600-normal.woff2)}
body{margin:0;height:560px;background:#3a0a18;color:#fff;display:flex;align-items:center;gap:34px;padding:0 0 0 48px;box-sizing:border-box;overflow:hidden}
h1{font:400 68px/1.04 L;color:#ffd35c;margin:0 0 22px}p{font:600 25px/1.35 I;margin:0}div{flex:0 0 370px}
section{display:flex;gap:14px}img{height:360px;border-radius:10px;border:5px solid #ffd35c;box-sizing:border-box}</style>
<div><h1>Double Feature</h1><p>Your pet’s movie trailer pays a rescue’s vet bill</p></div><section>${stills
  .slice(0, 3)
  .map(x => `<img src="${x}">`)
  .join(
    '',
  )}</section><small style="position:absolute;right:16px;bottom:12px;font:600 15px I;color:#e9c9a8">Photos: Oxford-IIIT Pet Dataset, CC BY-SA 4.0</small>`);
await c.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map(i => i.decode())]));
await c.screenshot({ path: `${OUT}/0-cover.jpg`, type: 'jpeg', quality: 90 });
await c.setContent(`<style>@font-face{font-family:I;src:url(${U}fonts/instrument-sans-latin-600-normal.woff2)}
body{margin:0;height:560px;background:#3a0a18;color:#fff;display:flex;align-items:center;justify-content:center;gap:14px;font:600 24px/1.35 I}img{height:362px;border-radius:8px}p{width:190px}</style>
${stills.map(x => `<img src="${x}">`).join('')}<img src="${call}"><small style="position:absolute;right:16px;bottom:10px;font:600 15px I;color:#e9c9a8">Photos: Oxford-IIIT Pet Dataset, CC BY-SA 4.0</small>
<p style="position:absolute;left:30px;top:8px;width:auto">Four movies, and the curtain call that comes with a ticket</p>`);
await c.evaluate(() => Promise.all([document.fonts.ready, ...[...document.images].map(i => i.decode())]));
await c.screenshot({ path: `${OUT}/6-movies.jpg`, type: 'jpeg', quality: 90 });
await b.close();
console.log('saved to', OUT);
process.exit(0);
