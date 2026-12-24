// Walks the whole site in Malay and fails if any visible English sentence is left. node tests/malay.mjs [outdir]
import { createRequire } from 'node:module';
import { mkdirSync } from 'node:fs';
import { serve } from '../tools/server.mjs';
const DATA = (process.env.DF_DATA || (await import('node:os')).homedir() + '/.cache/double-feature').replaceAll('\\', '/').replace(/\/*$/, '/'),
  out = process.argv[2] || DATA + 'e2e';
mkdirSync(out, { recursive: true });
const { chromium } = createRequire(DATA + 'npm/')('playwright-core'),
  s = await serve(),
  b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] }),
  U = `http://localhost:${s.port}/`;
const left = new Set(),
  errs = [],
  own =
    /^(Double Feature|PetFinder\.my|Studio|Rawak|English|.*\bRM [\d.,]+|INV-|Klinik|Kedai|Billplz|[A-Z][a-z]+)$|^(Huck and Rasul, 2011|RevenueCat, 2026|Oxford-IIIT Pet Dataset)$|^(Sedang|Untuk|Di sebalik) .+ \| Double Feature$/;
async function walk(size, tag, act) {
  const p = await (await b.newContext({ viewport: size, locale: 'ms-MY' })).newPage();
  p.on('pageerror', e => errs.push(e.message));
  const wait = (q, re) => p.waitForFunction(([q, re]) => new RegExp(re).test(document.querySelector(q)?.textContent), [q, re], { timeout: 45000 });
  const page = async (h, f) => {
    await p.goto(U + h);
    await p.waitForFunction(() => document.documentElement.dataset.ready);
    await p.waitForTimeout(700);
    if (act) await f?.();
    const seen = await p.evaluate(() => {
      const w = document.createTreeWalker(document.body, NodeFilter.SHOW_TEXT),
        o = [];
      while (w.nextNode())
        if (w.currentNode.parentElement.checkVisibility() && !w.currentNode.parentElement.closest('[data-en],script,style'))
          o.push(w.currentNode.data);
      return o;
    });
    // a pattern can translate half a sentence, so everyday English words count as a miss too
    for (const t of seen)
      if (/\b(the|and|is|are|your|with|for|from|under|of|paid)\b/i.test(t.replace(/Paws and Co|Huck and Rasul/, ''))) left.add(t.trim());
    if (/undefined|NaN/.test(await p.innerText('body'))) errs.push(`undefined or NaN on ${h || 'studio'}`);
    await p.screenshot({ path: `${out}/ms-${tag}-${h.slice(2) || 'studio'}.png`, fullPage: true });
  };
  await page('', async () => {
    await p.setInputFiles('#file', DATA + 'pets/images/Bengal_85.jpg');
    await wait('#status', 'ditemui');
    await p.fill('#petname', 'Miko');
    for (let i = 0; i < 3; i++) await p.click('#recast');
    await p.click('#meet');
    await p.keyboard.press('Escape');
    await p.click('#free');
    await p.waitForSelector('dialog video', { timeout: 60000 });
    await p.keyboard.press('Escape');
    await p.click('#buy');
    await p.click('dialog .tiers label >> nth=-1');
    await p.click('dialog .btn.big');
    await p.waitForTimeout(300);
    await p.keyboard.press('Escape');
    await p.waitForTimeout(300);
  });
  await page('#/showing');
  // the shelf after a paid bill, after money from others, and the greeting that follows
  await p.evaluate(async () => {
    const D = await import('/js/store.js'),
      [a, b, c, ...rest] = (await (await fetch('cast.json')).json()).animals.filter(x => D.left(x));
    for (const x of [a, b, c]) D.filmed(x.id, { free: true, title: 'Filem' });
    D.filmed(a.id, { free: true, title: 'Filem 2' });
    D.buyTicket(D.finishTotal(b), b, rest, 'Miko');
    D.buyTicket(990, a, rest, 'Miko');
    const s = D.state();
    for (const x of [a, c]) s.money[x.id].raised += 500; // money from someone else
    localStorage.setItem('double-feature-v2', JSON.stringify(s));
  });
  await page('#/showing');
  await page('');
  await page('#/rescuers', async () => {
    await p.click('#rform .btn.big');
    await p.setInputFiles(
      '#rfile',
      ['Bengal_105', 'pug_30', 'Bengal_85'].map(n => `${DATA}pets/images/${n}.jpg`),
    );
    await p.waitForSelector('#rpick input', { timeout: 45000 });
    await p.waitForTimeout(400);
    await p.click('#rsample');
    await wait('#rstatus', 'ditemui');
    await p.click('#rform .btn.big');
    await p.waitForTimeout(300);
  });
  await page('#/sponsors', async () => {
    await p.click('#sgo');
    await p.waitForTimeout(1100);
    await p.click('#scounter a');
    await p.waitForTimeout(500);
    await p.goto(U + '#/sponsors');
    await p.waitForTimeout(300);
  });
  await page('#/how');
  for (const t of await p.evaluate(async () => [...(await import('/js/i18n.js')).misses])) if (!own.test(t)) left.add(t);
  await p.close();
}
await Promise.all([walk({ width: 1280, height: 860 }, 'd', true), walk({ width: 375, height: 812 }, 'm', false)]);
console.log(
  left.size || errs.length ? `FAIL ${[...left, ...errs].map(t => JSON.stringify(t)).join('\n     ')}` : 'ok   no English sentence is left in Malay',
);
process.exitCode = left.size || errs.length ? 1 : 0;
await b.close();
s.close();
