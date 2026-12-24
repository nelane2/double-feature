// Films the live site while it is used: real clicks, real photos, real models. node tools/film/footage.mjs <folder> <address>
// Every frame keeps its time, and the pointer and the clicks are logged, so the film can cut them to the beat.
import { createRequire } from 'node:module';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { DATA } from './host.mjs';
const { chromium } = createRequire(DATA + 'npm/')('playwright-core'),
  OUT = process.argv[2].replaceAll('\\', '/').replace(/\/*$/, '/') + 'cam/',
  U = process.argv[3],
  PH = DATA + 'pets/images/',
  W = 1280,
  H = 634,
  K = 1.5;
rmSync(OUT, { recursive: true, force: true });
mkdirSync(OUT, { recursive: true });
const b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--autoplay-policy=no-user-gesture-required', '--enable-gpu', '--ignore-gpu-blocklist', `--force-device-scale-factor=${K}`] }),
  ready = p => p.waitForFunction(() => document.documentElement.dataset.ready),
  all = {};
async function camera(clip) {
  const p = await (await b.newContext({ viewport: { width: W, height: H }, deviceScaleFactor: K })).newPage(),
    cdp = await p.context().newCDPSession(p),
    L = { w: W, h: H, frames: [], mouse: [], clicks: [], marks: {}, boxes: {} };
  p.on('pageerror', e => console.log('ERROR', clip, e.message));
  let n = 0, x = W * 0.62, y = H * 0.7, on = false;
  const now = () => Date.now() / 1000;
  cdp.on('Page.screencastFrame', f => {
    if (on) {
      const file = `${clip}${String(n++).padStart(5, '0')}.jpg`;
      writeFileSync(OUT + file, Buffer.from(f.data, 'base64'));
      L.frames.push([f.metadata.timestamp, file]);
    }
    cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
  });
  const C = {
    p,
    wait: t => p.waitForTimeout(t),
    mark: k => (L.marks[k] = now()),
    box: async (k, sel) => { const r = await (typeof sel === 'string' ? p.locator(sel).first() : sel).boundingBox(); L.boxes[k] = [r.x, r.y, r.width, r.height]; return r; },
    async roll() {
      on = true;
      L.mouse.push([now(), x, y]);
      await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 94, maxWidth: W * K, maxHeight: H * K, everyNthFrame: 1 });
    },
    async cut() {
      C.mark('end');
      await C.wait(150);
      on = false;
      await cdp.send('Page.stopScreencast');
      const t0 = L.frames[0][0];
      for (const a of [L.frames, L.mouse, L.clicks]) for (const f of a) f[0] = +(f[0] - t0).toFixed(3);
      for (const k in L.marks) L.marks[k] = +(L.marks[k] - t0).toFixed(3);
      all[clip] = L;
      console.log(clip, L.frames.length, 'frames', JSON.stringify(L.marks));
    },
    async to(sel, ms = 450, fx = 0.5, fy = 0.5) {
      const l = typeof sel === 'string' ? p.locator(sel).first() : sel,
        r = await l.boundingBox(), x0 = x, y0 = y, x1 = r.x + r.width * fx, y1 = r.y + r.height * fy, t0 = now();
      for (;;) {
        const q = Math.min(1, (now() - t0) / (ms / 1000)), e = q * q * (3 - 2 * q);
        x = x0 + (x1 - x0) * e; y = y0 + (y1 - y0) * e;
        await p.mouse.move(x, y);
        L.mouse.push([now(), x, y]);
        if (q === 1) break;
        await C.wait(12);
      }
    },
    async click(sel, ms, fx, fy) {
      await C.to(sel, ms, fx, fy);
      await C.wait(90);
      L.clicks.push([now(), x, y]);
      L.mouse.push([now(), x, y]);
      await p.mouse.down(); await C.wait(60); await p.mouse.up();
    },
    async files(sel, names) {
      const [ch] = await Promise.all([p.waitForEvent('filechooser'), C.click(sel)]);
      await ch.setFiles(names.map(n => `${PH}${n}.jpg`));
    },
    async glide(sel, block = 'center') { await p.evaluate(([s, block]) => [...document.querySelectorAll(s)].find(e => e.offsetParent)?.scrollIntoView({ behavior: 'smooth', block }), [sel, block]); await C.wait(650); },
  };
  await p.goto(U);
  await ready(p);
  return C;
}
async function owner() {
  const c = await camera('a'), p = c.p;
  await p.click('#samples button >> nth=1'); // another animal is on the screen first, so the new photo is easy to see
  await c.wait(1500);
  await c.wait(900);
  await c.roll();
  await c.wait(900);
  await c.box('choose', '#drop');
  await c.files('#drop', ['Bengal_85']);
  c.mark('chosen');
  await p.waitForFunction(() => /Found|more than one/.test(document.querySelector('#status').textContent), null, { timeout: 60000 });
  c.mark('found');
  await c.wait(2200);
  await c.box('name', '#petname');
  await c.click('#petname', 500);
  await p.keyboard.press('Control+A');
  c.mark('name');
  await p.keyboard.type('Miko', { delay: 110 });
  await c.wait(300);
  c.mark('named');
  for (let i = 0; i < 4; i++) {
    const n = [2, 3, 0, 1][i];
    await c.click(`#genres button >> nth=${n}`, 330);
    c.mark('genre' + i);
    await c.wait(i === 3 ? 2600 : 1000);
  }
  await c.box('screen', '#screen'); await c.box('genres', '#genres');
  c.mark('film0');
  await c.click('#free', 500);
  await p.waitForSelector('dialog .film canvas');
  c.mark('filming');
  await p.waitForSelector('dialog video', { timeout: 90000 });
  c.mark('filmed');
  await c.wait(2600);
  c.mark('shown');
  await c.box('video', 'dialog video');
  await c.click('dialog .offer .btn', 500);
  await c.wait(700);
  c.mark('ticket');
  await c.box('pay', 'dialog .btn.big'); await c.box('dialog', 'dialog[open]');
  await c.wait(2600);
  await c.click('dialog .btn.big', 500);
  c.mark('paid');
  await c.wait(2600);
  await c.box('receipt', 'dialog[open]');
  await p.keyboard.press('Escape');
  await c.click('nav a[href="#/showing"], a[href="#/showing"]', 450);
  c.mark('showing');
  await c.wait(1200);
  await p.evaluate(() => { const h = [...document.querySelectorAll('h2,h3')].find(e => e.offsetParent && e.textContent.trim().startsWith('Box office')); scrollTo({ top: h.getBoundingClientRect().top + scrollY - 90, behavior: 'smooth' }); });
  await c.wait(700);
  c.mark('office');
  await c.wait(2600);
  await c.cut();
}
async function rescuer() {
  const c = await camera('b'), p = c.p;
  await p.evaluate(() => (location.hash = '#/rescuers'));
  await c.wait(800);
  await p.evaluate(() => scrollTo(0, 0));
  await c.roll();
  await c.wait(600);
  await c.files('#rdrop', ['Maine_Coon_25', 'Maine_Coon_23', 'Maine_Coon_24']);
  c.mark('chosen');
  await p.waitForSelector('#rpick input', { timeout: 60000 });
  c.mark('picked');
  await c.wait(300);
  await p.mouse.wheel(0, 150);
  await c.wait(500);
  await c.box('pick', '#rpick');
  await c.wait(2400);
  c.mark('second');
  await c.files('#rdrop', ['Bombay_4']);
  await p.waitForFunction(() => /same as/.test(document.querySelector('#rstatus').textContent), null, { timeout: 60000 });
  c.mark('copy');
  await c.box('copy', '#rstatus');
  await c.wait(2600);
  c.mark('sample0');
  await c.click('#rsample', 450);
  await p.waitForFunction(() => /found no match|looks the same/.test(document.querySelector('#rstatus').textContent), null, { timeout: 30000 });
  c.mark('sample');
  await c.wait(900);
  await c.glide('#rform button[type=submit], #rform .btn.big');
  await c.wait(500);
  c.mark('form');
  await c.click(p.locator('button:has-text("Send for review")'), 450);
  await c.wait(400);
  c.mark('sent');
  await c.glide('#rlist');
  await c.wait(900);
  c.mark('review');
  await c.box('review', '#rlist');
  await c.click(p.locator('#rlist >> text=Approve').first(), 500);
  c.mark('approved');
  await c.wait(2200);
  await c.cut();
}
await Promise.all([owner(), rescuer()]);
writeFileSync(OUT + 'cam.json', JSON.stringify(all));
await b.close();
process.exit(0);
