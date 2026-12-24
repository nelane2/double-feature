// Sharp pictures of the running site for the film: real photos, real models, real pages. node tools/film/shots.mjs <outdir>
import { createRequire } from 'node:module';
import { mkdirSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { serve } from '../server.mjs';
const DATA = (process.env.DF_DATA || homedir() + '/.cache/double-feature').replaceAll('\\', '/').replace(/\/*$/, '/'),
  { chromium } = createRequire(DATA + 'npm/')('playwright-core'),
  OUT = process.argv[2].replaceAll('\\', '/').replace(/\/*$/, '/') + 'ui/',
  PH = DATA + 'pets/images/',
  s = await serve(),
  U = process.argv[3] || `http://localhost:${s.port}/`,
  b = await chromium.launch({ channel: 'msedge', headless: true });
mkdirSync(OUT, { recursive: true });
const info = {};
const open = async (width, height, deviceScaleFactor) => {
  const p = await (await b.newContext({ viewport: { width, height }, deviceScaleFactor, reducedMotion: 'reduce' })).newPage();
  p.on('pageerror', e => console.log('ERROR', e.message));
  await p.goto(U);
  await p.waitForFunction(() => document.documentElement.dataset.ready);
  return p;
};
/** A picture plus the places of the elements the film points at. */
const snap = async (p, name, marks = {}) => {
  await p.waitForTimeout(350);
  await p.screenshot({ path: `${OUT}${name}.png` });
  const v = p.viewportSize();
  info[name] = { w: v.width, h: v.height };
  for (const [k, sel] of Object.entries(marks)) {
    const r = await p.locator(sel).first().boundingBox({ timeout: 4000 });
    info[name][k] = r && [r.x, r.y, r.width, r.height].map(x => Math.round(x * 10) / 10);
  }
};
const found = p => p.waitForFunction(() => /Found|more than one/.test(document.querySelector('#status').textContent), null, { timeout: 60000 });
const phone = async () => {
  const p = await open(390, 844, 3);
  await snap(p, 'm-start', { screen: '#screen' });
  await p.setInputFiles('#file', PH + 'Bengal_85.jpg');
  await found(p);
  await p.fill('#petname', 'Miko');
  await p.locator('#petname').blur();
  for (let i = 0; i < 4; i++) {
    await p.click(`#genres button >> nth=${i}`);
    await p.evaluate(() => document.querySelector('#genres').scrollIntoView({ block: 'center' }));
    await p.waitForTimeout(i ? 200 : 1500);
    await snap(p, 'm-genre' + i, { genres: '#genres', screen: '#screen' });
  }
  await p.evaluate(() => scrollTo(0, 0));
  await snap(p, 'm-top', { screen: '#screen' });
  await p.click('#buy');
  await snap(p, 'm-ticket', { pay: 'dialog .btn.big' });
  await p.click('dialog .btn.big');
  await snap(p, 'm-receipt', {});
};
const desk = async () => {
  const p = await open(1280, 800, 2);
  await p.setInputFiles('#file', PH + 'Bengal_85.jpg');
  await found(p);
  await p.fill('#petname', 'Miko');
  await p.locator('#petname').blur();
  await p.click('#genres button >> nth=1');
  await p.waitForTimeout(1500);
  await snap(p, 'd-studio', { screen: '#screen' });
  await p.evaluate(() => (location.hash = '#/showing'));
  await snap(p, 'd-showing', {});
  await p.evaluate(() => (location.hash = '#/rescuers'));
  await p.setInputFiles('#rfile', ['Maine_Coon_25', 'Maine_Coon_23', 'Maine_Coon_24'].map(n => `${PH}${n}.jpg`));
  await p.waitForSelector('#rpick input', { timeout: 60000 });
  await p.evaluate(() => scrollTo(0, 0));
  await snap(p, 'd-pick', { pick: '#rpick', status: '#rstatus' });
  await p.setInputFiles('#rfile', PH + 'Bombay_4.jpg');
  await p.waitForFunction(() => /same as/.test(document.querySelector('#rstatus').textContent), null, { timeout: 60000 });
  await p.evaluate(() => scrollTo(0, 0));
  await snap(p, 'd-dup', { status: '#rstatus' });
  await p.reload();
  await p.waitForFunction(() => document.documentElement.dataset.ready);
  await p.click('#rsample');
  await p.waitForFunction(() => /found no match|looks the same/.test(document.querySelector('#rstatus').textContent), null, { timeout: 30000 });
  await p.click('button:has-text("Send for review")');
  await p.waitForTimeout(600);
  await p.evaluate(() => document.querySelector('#rlist').scrollIntoView({ block: 'center' }));
  await snap(p, 'd-review', { list: '#rlist', ok: '#rlist >> text=Approve' });
  await p.evaluate(() => (location.hash = '#/sponsors'));
  await p.waitForTimeout(300);
  await p.click('#packs button >> nth=0');
  await p.evaluate(() => scrollTo(0, 0));
  await snap(p, 'd-shop', { packs: '#packs' });
  await p.evaluate(() => (location.hash = '#/'));
  await p.click('button:has-text("Bahasa Melayu")');
  await p.waitForTimeout(700);
  await p.evaluate(() => scrollTo(0, 0));
  await snap(p, 'd-malay', { screen: '#screen' });
};
await Promise.all([phone(), desk()]);
writeFileSync(OUT + 'info.json', JSON.stringify(info, null, 1));
console.log(JSON.stringify(info));
await b.close();
process.exit(0);
