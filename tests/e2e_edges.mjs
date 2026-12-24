// What goes wrong in real life: lost files, two tabs, slow pictures, impatient people. node tests/e2e_edges.mjs
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, statSync } from 'node:fs';
import { serve } from '../tools/server.mjs';
const DATA = (process.env.DF_DATA || (await import('node:os')).homedir() + '/.cache/double-feature').replaceAll('\\', '/').replace(/\/*$/, '/');
const { chromium } = createRequire(DATA + 'npm/')('playwright-core'),
  out = process.argv[2] || DATA + 'e2e';
mkdirSync(out, { recursive: true });
const PH = DATA + 'pets/images/',
  s = await serve(),
  U = `http://localhost:${s.port}/`,
  b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] });
let bad = 0;
const ok = (n, c, x = '') => {
  console.log((c ? 'ok   ' : 'FAIL ') + n + (x !== '' ? '  ' + x : ''));
  if (!c) bad++;
};
const open = async (o = {}) => {
  const cx = await b.newContext({ viewport: { width: 1280, height: 860 }, acceptDownloads: true, ...o }),
    p = await cx.newPage();
  return { cx, p, T: q => p.locator(q).innerText(), shot: n => p.screenshot({ path: `${out}/x-${n}.png` }) };
};
const start = async (p, h = '') => {
  await p.goto(U + h);
  await p.waitForFunction(
    () => (document.querySelector('.screen.open') || document.querySelector('#p-studio').hidden) && document.documentElement.dataset.ready,
    null,
    { timeout: 20000 },
  );
};
const pay = async (p, n = 0) => {
  await p.click((await p.locator('#again').isVisible()) ? '#again' : '#buy');
  await p.click(`dialog .tiers label >> nth=${n}`);
  await p.click('dialog >> text=Simulate paying');
  await p.waitForTimeout(300);
};
const run = (name, f) => f().catch(e => ok(`${name} stopped: ${e.message.split('\n')[0]}`, false));
await Promise.all([
  ...[
    ['fonts', '**/bangers*'],
    ['a pet picture', '**/img/tompok.webp'],
    ['a movie file', '**/genres/noir.js'],
  ].map(([n, url]) =>
    run(n, async () => {
      const { p, T, shot } = await open();
      await p.route(url, r => r.abort());
      await p.goto(U + '#/?with=tompok');
      await p.waitForTimeout(7000);
      const st = await T('#status'),
        up = await p.locator('.screen.open').count();
      ok(`lost file (${n}): movie plays or the page says why`, n === 'fonts' ? up === 1 : /did not load/.test(st), st);
      await shot('lost-' + n.replace(/\W/g, ''));
    }),
  ),
  run('two tabs', async () => {
    const { cx, p, T } = await open();
    await start(p);
    const q = await cx.newPage();
    await start(
      q,
      '#/?with=' +
        (await p.evaluate(async () => {
          const n = document.querySelector('#costar b').textContent.replace('Co-starring ', '');
          return (await (await fetch('/cast.json')).json()).animals.find(a => a.name === n).id;
        })),
    );
    const was = await T('#costar b');
    await q.bringToFront();
    await pay(q, 2);
    await p.bringToFront();
    await p.waitForTimeout(900);
    const now = await T('#costar b');
    ok(
      'co-star paid in another tab: replaced and explained',
      now !== was && /bill is paid\. /.test(await T('#status')),
      `${was} -> ${now}. ${await T('#status')}`,
    );
    await p.click('#buy');
    await p.waitForSelector('dialog video', { timeout: 45000 });
    ok('and filming then finishes', true);
  }),
  run('slow picture', async () => {
    const { p } = await open();
    await start(p);
    await p.route('**/img/*.webp', async r => {
      await new Promise(k => setTimeout(k, 1500));
      r.continue();
    });
    await p.click('#recast');
    await p.click('#free');
    await p.waitForSelector('dialog video', { timeout: 45000 });
    ok('filming during a slow recast finishes', true);
  }),
  run('drawing error', async () => {
    const { p, T } = await open();
    await start(p);
    await p.click('#free');
    await p.waitForTimeout(3000);
    await p.evaluate(async () => {
      const { Trailer } = await import('/js/engine.js');
      Trailer.prototype.frame = () => {
        throw new Error('test');
      };
    });
    await p.waitForTimeout(1200);
    ok('a drawing error ends the filming with a message', /camera stopped/i.test(await T('dialog')), await T('#dlgh'));
  }),
  run('rescuer', async () => {
    const { p, T } = await open();
    await start(p, '#/rescuers');
    await p.click('#rform .btn.big');
    const y = await p.evaluate(() => {
      const r = document.querySelector('#rerr').getBoundingClientRect();
      return r.top > 0 && r.bottom < innerHeight;
    });
    ok(
      '“add a photo first” is on screen and the field is marked',
      y && /photo/.test(await T('#rerr')) && (await p.getAttribute('#rfile', 'aria-invalid')) === 'true',
    );
    await p.click('#rsample');
    await p.waitForFunction(() => /found no match|same as/.test(document.querySelector('#rstatus').textContent), null, { timeout: 40000 });
    await p.evaluate(
      async b64 => {
        const f = new File([Uint8Array.from(atob(b64), c => c.charCodeAt(0))], 'x.jpg', { type: 'image/jpeg' }),
          d = new DataTransfer(),
          i = document.querySelector('#rfile');
        d.items.add(f);
        i.files = d.files;
        i.dispatchEvent(new Event('change', { bubbles: true }));
        document.querySelector('#rform .btn.big').click();
      },
      readFileSync(PH + 'Ragdoll_121.jpg').toString('base64'),
    );
    ok('sending while a new photo is checked waits', /still being checked/.test(await T('#rerr')) && !(await T('#rlist')).includes('Lobak'));
    await p.waitForFunction(() => /Found a cat|same as|found no match/.test(document.querySelector('#rstatus').textContent), null, {
      timeout: 40000,
    });
    await p.fill('#rage', '3.7');
    await p.click('#rform .btn.big');
    ok('part months are refused', /whole number/.test(await p.locator('#rform').innerText()));
  }),
  run('partner', async () => {
    const { p, T, shot } = await open();
    await start(p, '#/sponsors');
    ok('monthly giving is off until chosen', !(await p.isChecked('#smonthly')));
    await p.fill('#sname', 'Kopitiam Seri');
    await p.check('#smonthly');
    await p.click('#sgo');
    await p.waitForTimeout(400);
    ok('monthly gift says so', /Next month/.test(await T('#sdone')), await T('#sdone'));
    const [d] = await Promise.all([p.waitForEvent('download'), p.click('text=Save your counter poster')]);
    await d.saveAs(out + '/counter.png');
    ok('counter poster saves', statSync(out + '/counter.png').size > 5e4);
    await shot('sponsor');
    await p.click('text=See what your customers see');
    await p.waitForTimeout(1500);
    ok(
      'shop link casts an animal that shop helped',
      /Kopitiam Seri helped/.test(await T('#cowhy')) && /Kopitiam Seri sent you/.test(await T('#status')),
      await T('#status'),
    );
    await start(p, '#/?by=klinik');
    ok('seeded clinic link works too', /sent you/.test(await T('#status')), await T('#status'));
  }),
  run('shop link elsewhere', async () => {
    const { p, T } = await open();
    await start(p, '#/?by=spnowhere&with=oyen');
    ok(
      'poster of an unknown shop still opens its animal and says why the shop is missing',
      /Oyen/.test(await T('#costar b')) && /saved only on the device/.test(await T('#status')),
      await T('#status'),
    );
  }),
  run('own pet', async () => {
    const { p, T } = await open();
    await start(p);
    await p.setInputFiles('#file', PH + 'Ragdoll_121.jpg');
    await p.waitForFunction(() => /Found a/.test(document.querySelector('#status').textContent), null, { timeout: 40000 });
    await p.fill('#petname', 'Brown');
    await p.click('#samples .mine');
    ok('clicking your own pet again keeps its name', (await p.inputValue('#petname')) === 'Brown');
    await p.selectOption('#quirk', 'naps');
    await p.click('#g-noir');
    await p.click('#recast');
    const co = (await T('#costar b')).split(' ').at(-1);
    await p.click('#lang');
    await p.waitForFunction(() => document.documentElement.lang === 'ms' && document.documentElement.dataset.ready, null, { timeout: 20000 });
    ok(
      'changing the language keeps photo, name, movie and co-star',
      (await p.locator('#samples .mine[aria-pressed=true]').count()) === 1 &&
        (await p.inputValue('#petname')) === 'Brown' &&
        (await p.inputValue('#quirk')) === 'naps' &&
        (await p.getAttribute('#g-noir', 'aria-pressed')) === 'true' &&
        (await T('#costar b')).endsWith(co),
      await T('#costar b'),
    );
    await p.goto(U + '#/rescuers');
    await p.click('#rsample');
    await p.waitForFunction(() => /ditemui/.test(document.querySelector('#rstatus').textContent), null, { timeout: 40000 });
    await p.fill('#rname', 'Brown');
    await p.click('#rform .btn.big');
    await p.click('#rlist .btn >> nth=0');
    await p.goto(U + '#/showing');
    await p.waitForTimeout(300);
    const names = await p.locator('.card h3').allInnerTexts();
    ok('names are never translated', names.includes('Brown') && !names.includes('Coklat'), names.join(', '));
  }),
  run('calm visitor', async () => {
    const { p, T, shot } = await open({ reducedMotion: 'reduce' });
    await start(p);
    const light = () =>
      p.evaluate(() => {
        const c = document.querySelector('#screen'),
          d = c.getContext('2d').getImageData(0, 0, c.width, c.height).data;
        let n = 0;
        for (let i = 0; i < d.length; i += 4) n += d[i] + d[i + 1] + d[i + 2] > 90;
        return n / (d.length / 4);
      });
    ok('a paused preview shows a picture', (await light()) > 0.3);
    await p.click('#recast');
    await p.waitForTimeout(700);
    ok('and still does after a recast', (await light()) > 0.3);
    await shot('calm');
    const at = () => p.evaluate(async () => (await import('/js/shared.js')).st.trailer.T);
    await p.focus('#seek');
    const t0 = await at();
    await p.keyboard.press('ArrowRight');
    ok('an arrow key moves the film by one second', Math.abs((await at()) - t0 - 1) < 0.05);
    await p.click('#sound');
    await p.click('#play');
    await p.click('#sound');
    ok(
      'turning the sound off does not start a paused film',
      !(await p.evaluate(async () => (await import('/js/shared.js')).st.trailer.playing)),
      await T('#play'),
    );
  }),
  run('photo being checked', async () => {
    const { p } = await open();
    await start(p);
    await p.setInputFiles('#file', PH + 'Ragdoll_121.jpg');
    ok('no ticket and no film while a photo is checked', (await p.isDisabled('#buy')) && (await p.isDisabled('#free')));
    await p.waitForFunction(() => /Found a/.test(document.querySelector('#status').textContent), null, { timeout: 40000 });
    ok('and both work again afterwards', !(await p.isDisabled('#buy')) && !(await p.isDisabled('#free')));
  }),
  run('film kept', async () => {
    const { p } = await open();
    await start(p, '#/?with=oyen');
    await p.click('#recast');
    ok('own choice clears the animal from the address', !/with=/.test(p.url()), p.url());
    await p.click('#free');
    await p.waitForSelector('dialog video', { timeout: 45000 });
    await p.keyboard.press('Escape');
    await p.waitForTimeout(200);
    ok('focus returns to the page after closing', (await p.evaluate(() => document.activeElement.tagName)) !== 'BODY');
    await p.click('#last');
    ok('a closed film can be opened again', (await p.locator('dialog video').count()) === 1);
  }),
  run('forms and language', async () => {
    const { p } = await open();
    await start(p, '#/rescuers');
    await p.click('#rsample');
    await p.waitForFunction(() => /found no match/.test(document.querySelector('#rstatus').textContent), null, { timeout: 40000 });
    await p.fill('#rname', 'Mek Som');
    await p.click('#lang');
    await p.waitForFunction(() => document.documentElement.lang === 'ms' && document.documentElement.dataset.ready, null, { timeout: 20000 });
    ok('changing the language keeps the listing form', (await p.inputValue('#rname')) === 'Mek Som');
    await p.waitForTimeout(300);
    await p.click('#rform .btn.big');
    ok('and its photo, so it can be sent', /Mek Som/.test(await p.locator('#rlist').innerText()));
  }),
  run('language without storage', async () => {
    const { p } = await open();
    await p.addInitScript(() => {
      Storage.prototype.setItem = () => {
        throw new Error('blocked');
      };
    });
    await start(p);
    await p.click('#lang');
    await p.waitForFunction(() => document.documentElement.lang === 'ms', null, { timeout: 15000 });
    ok('language changes even without storage', true);
  }),
  run('reset elsewhere', async () => {
    const { cx, p, T } = await open();
    await start(p, '#/rescuers');
    await p.click('#rsample');
    await p.waitForFunction(() => /found no match/.test(document.querySelector('#rstatus').textContent), null, { timeout: 40000 });
    await p.click('#rform .btn.big');
    ok('reviewer sees whether the bill is usual', /within the usual range for neutering/.test(await T('#rlist')));
    await p.click('#rlist .btn >> nth=0');
    await p.goto(U + '#/showing');
    await p.click('.card:has-text("Lobak") >> text=Star with');
    await p.waitForTimeout(1200);
    await p.click('#buy');
    const q = await cx.newPage();
    await start(q, '#/how');
    await q.dblclick('#reset');
    ok('a double click does not reset the demo', /Lobak/.test(await q.evaluate(() => JSON.stringify(localStorage))));
    await q.waitForTimeout(700);
    await q.click('#reset');
    await p.bringToFront();
    await p.click('dialog >> text=Simulate paying');
    await p.waitForTimeout(900);
    ok(
      'paying for a listing that is gone: no crash, and it is explained',
      !(await p.locator('dialog[open]').count()) && /no longer listed/.test(await T('#status')),
      await T('#status'),
    );
  }),
  run('big bill', async () => {
    const { p, T } = await open();
    await start(p, '#/rescuers');
    await p.click('#rsample');
    await p.waitForFunction(() => /found no match/.test(document.querySelector('#rstatus').textContent), null, { timeout: 40000 });
    await p.fill('#rbill', '3000');
    await p.selectOption('#rbreed', '0');
    await p.click('#rform .btn.big');
    ok(
      'a bill far above the usual price is flagged',
      /higher than usual/.test(await p.locator('#rlist .err').innerText()) && /pedigree/.test(await T('#rlist')),
    );
  }),
  run('phone table', async () => {
    const { p } = await open({ viewport: { width: 320, height: 640 } });
    await start(p, '#/showing');
    const lines = await p.evaluate(() =>
      [...document.querySelectorAll('#ledger th')].map(h => {
        const r = document.createRange();
        r.selectNodeContents(h);
        return r.getClientRects().length;
      }),
    );
    ok(
      'ledger headings stay on one line at 320 px',
      lines.every(n => n === 1),
      lines.join(' '),
    );
    await start(p);
    await p.click('#buy');
    await p.waitForTimeout(300);
    await p.screenshot({ path: out + '/x-checkout320.png' });
    await p.evaluate(() => document.querySelector('dialog .receipt').scrollIntoView({ block: 'nearest' }));
    const cover = await p.evaluate(() => {
      const b = document.querySelector('dialog .btn.big').getBoundingClientRect(),
        r = document.querySelector('dialog .receipt').getBoundingClientRect();
      return b.top < r.bottom && b.bottom > r.top;
    });
    ok('the receipt can be read above the pay button at 320 px', !cover);
  }),
  run('widths', async () => {
    const { p } = await open();
    for (const w of [321, 361, 375, 389, 521, 600, 680, 760, 860]) {
      await p.setViewportSize({ width: w, height: 700 });
      for (const h of ['', 'how', 'showing', 'sponsors', 'rescuers']) {
        await p.goto(U + '#/' + h);
        await p.waitForTimeout(120);
        const x = await p.evaluate(() => document.documentElement.scrollWidth);
        const lap = await p.evaluate(() => {
          const r = [...document.querySelectorAll('.top a, .top button')].map(e => e.getBoundingClientRect());
          return r.some((a, i) =>
            r.some(
              (b, j) =>
                j > i && Math.min(a.right, b.right) - Math.max(a.left, b.left) > 1 && Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > 1,
            ),
          );
        });
        if (lap) ok(`menu items overlap ${h || 'studio'} ${w}`, false);
        if (x > w) ok(`no sideways scroll ${h || 'studio'} ${w}`, false, x);
      }
    }
    ok('no sideways scroll and no menu overlap at 9 widths on 5 pages', true);
  }),
  run('long words', async () => {
    const { p } = await open({ viewport: { width: 360, height: 740 } });
    await start(p);
    const x = await p.evaluate(() => {
      document.querySelector('#costar b').textContent = 'W'.repeat(14);
      document.querySelector('#coneed').textContent = 'x'.repeat(60);
      return document.documentElement.scrollWidth;
    });
    ok('long unbroken text stays inside', x <= 360, x);
  }),
  run('front of the line', async () => {
    const { p, T } = await open();
    for (let i = 0; i < 5; i++) {
      await start(p);
      const name = (await T('#costar b')).replace('Co-starring ', '');
      const line = await p.evaluate(async () => (await import('/js/shared.js')).queue().map(x => x.a.name));
      if (line[0] !== name) ok('the first in line gets the part', false, `${name}, line: ${line.slice(0, 3)}`);
    }
    ok('five visits: the first in line always gets the part', true);
  }),
  run('wrong animal', async () => {
    const { p, T } = await open();
    await start(p, '#/?with=tompok');
    await p.click('#free');
    await p.waitForSelector('dialog video', { timeout: 45000 });
    const said = await p.locator('dialog .offer b').innerText();
    await p.keyboard.press('Escape');
    await p.click('#recast');
    await p.click('#last');
    ok('an old film still names what its own animal needs', (await p.locator('dialog .offer b').innerText()) === said, said);
    await p.click('dialog .offer .btn');
    await p.waitForSelector('dialog .tiers');
    ok('and its ticket is for that animal', /Tompok/.test(await T('dialog .receipt')));
    await p.keyboard.press('Escape');
    await p.waitForTimeout(300);
    ok('which then has the part', /Tompok/.test(await T('#costar b')));
    p.once('dialog', d => d.dismiss());
    await p.click('#lang');
    await p.waitForTimeout(400);
    ok('changing the language asks first if a trailer is not saved', await p.evaluate(() => document.documentElement.lang === 'en'));
  }),
  run('slow co-star', async () => {
    const { p } = await open(),
      errs = [];
    p.on('pageerror', e => errs.push(e.message));
    await start(p);
    await p.route('**/img/*.webp', async r => {
      await new Promise(k => setTimeout(k, 1500));
      r.continue();
    });
    await p.click('#recast');
    await p.waitForTimeout(200);
    await p.click('#buy');
    await p.waitForSelector('dialog .tiers', { timeout: 6000 });
    ok('buying while a new co-star is loading opens the ticket', !errs.length, errs.join());
    await p.click('dialog >> text=Simulate paying');
    await p.keyboard.press('Escape');
    const [d] = await Promise.all([p.waitForEvent('download', { timeout: 9000 }), p.click('#poster')]);
    ok('a ticket holder can save the poster of the chosen movie at once', /poster\.png$/.test(d.suggestedFilename()), d.suggestedFilename());
  }),
  run('gift form', async () => {
    const { p, T } = await open();
    await start(p, '#/sponsors');
    await p.click('#packs button >> nth=2');
    await p.click('#scolors button >> nth=3');
    await p.fill('#sname', 'Random');
    await p.click('#lang');
    await p.waitForFunction(() => document.documentElement.lang === 'ms' && document.documentElement.dataset.ready, null, { timeout: 20000 });
    ok(
      'amount and colour survive a language change',
      (await p.getAttribute('#packs button >> nth=2', 'aria-pressed')) === 'true' &&
        (await p.getAttribute('#scolors button >> nth=3', 'aria-pressed')) === 'true',
    );
    await p.click('#sgo');
    const path = await p.getAttribute('#scounter a', 'href'),
      id = path.split('with=')[1];
    await start(p, path);
    ok(
      'the counter poster opens with the animal printed on it',
      await p.evaluate(async id => (await import('/js/shared.js')).st.co.id === id, id),
      id,
    );
  }),
  run('two cats', async () => {
    const { p, T } = await open();
    await start(p, '#/rescuers');
    await p.click('#rsample');
    await p.waitForFunction(() => /found no match/.test(document.querySelector('#rstatus').textContent), null, { timeout: 40000 });
    await p.setInputFiles('#rfile', PH + 'Bengal_105.jpg');
    await p.waitForFunction(() => /more than one|Found a/.test(document.querySelector('#rstatus').textContent), null, { timeout: 40000 });
    ok('a photo with two cats is questioned', /more than one/.test(await T('#rstatus')));
    await p.selectOption('#rtype', 'Dog');
    await p.click('#rform .btn.big');
    ok(
      'the reviewer sees both doubts',
      /more than one animal/.test(await T('#rlist')) && /looks like a cat, but the form says Dog/.test(await T('#rlist')),
    );
  }),
  run('urgent', async () => {
    const { p, T } = await open();
    await start(p, '#/rescuers');
    await p.click('#rsample');
    await p.waitForFunction(() => /found no match/.test(document.querySelector('#rstatus').textContent), null, { timeout: 40000 });
    await p.fill('#rneed', 'emergency surgery');
    await p.fill('#rbill', '3000');
    await p.click('#rform .btn.big');
    await p.screenshot({ path: out + '/x-urgent.png', fullPage: true });
    await p.click('text=Approve as urgent');
    await p.click('#rmsg a');
    await p.waitForTimeout(400);
    const first = await T('#wall .card >> nth=0');
    ok('an urgent bill is first on the wall and marked', /Lobak/.test(first) && /Urgent/.test(first));
    await start(p);
    ok('and gets the part, with the reason', /Lobak/.test(await T('#costar b')) && /cannot wait/.test(await T('#cowhy')), await T('#cowhy'));
  }),
  run('header', async () => {
    const { p } = await open();
    for (const lang of ['en', 'ms']) {
      await p.goto(U + `?lang=${lang}#/how`);
      await p.waitForFunction(() => document.documentElement.dataset.ready);
      const bad = [];
      for (let w = 320; w <= 1300; w += 20) {
        await p.setViewportSize({ width: w, height: 700 });
        const hit = await p.evaluate(() => {
          const b = document.querySelector('#lang').getBoundingClientRect(),
            over = [...document.querySelectorAll('.top a')].some(a => {
              const r = a.getBoundingClientRect();
              return r.right > b.left && r.left < b.right && r.bottom > b.top && r.top < b.bottom;
            });
          return over || document.documentElement.scrollWidth > innerWidth;
        });
        if (hit) bad.push(w);
      }
      ok(`${lang}: menu and language button never collide, 320 to 1300 px`, !bad.length, bad.join(' '));
    }
  }),
  run('slow start', async () => {
    const { p, T } = await open();
    await p.route('**/cast.json', async r => {
      await new Promise(k => setTimeout(k, 2500));
      r.continue();
    });
    await p.route('**/petcut.onnx', async r => {
      await new Promise(k => setTimeout(k, 3000));
      r.continue();
    });
    await p.goto(U);
    await p.waitForSelector('#file', { state: 'attached' });
    await p.setInputFiles('#file', PH + 'Bengal_85.jpg');
    await p.waitForFunction(() => /Loading the photo model|Opening the photo/.test(document.querySelector('#status').textContent), null, {
      timeout: 15000,
    });
    ok('a photo chosen while the page loads is not forgotten', true);
    await p.click('#samples button >> nth=1');
    await p.waitForTimeout(7000);
    ok('a sample pet chosen meanwhile leaves no loading bar behind', !(await p.locator('#mbar').isVisible()));
  }),
  run('reload', async () => {
    const { p, T } = await open();
    await start(p);
    await p.setInputFiles('#file', PH + 'Bengal_85.jpg');
    await p.waitForFunction(() => /Found a/.test(document.querySelector('#status').textContent), null, { timeout: 40000 });
    await p.fill('#petname', 'Miko');
    await p.waitForTimeout(500);
    await p.reload();
    await p.waitForFunction(() => document.documentElement.dataset.ready);
    ok('the uploaded pet is still there after a reload', (await p.inputValue('#petname')) === 'Miko');
    await p.click('#free');
    await p.waitForSelector('dialog video', { timeout: 45000 });
    await p.keyboard.press('Escape');
    let asked = '';
    p.on('dialog', d => {
      asked = d.type();
      d.accept();
    });
    await p.reload();
    ok('the browser asks before a trailer nobody saved is lost', asked === 'beforeunload', asked);
    await p.waitForFunction(() => document.documentElement.dataset.ready);
    await p.goto(U + '#/showing');
    await p.waitForTimeout(400);
    await p.evaluate(() => scrollTo(0, 900));
    await p.waitForTimeout(150);
    await p.evaluate(() => document.querySelector('nav a[href="#/sponsors"]').click()); // a real click would first scroll up to the menu
    await p.waitForTimeout(300);
    ok('a link opens a page at the top', (await p.evaluate(() => scrollY)) === 0);
    await p.goBack();
    await p.waitForTimeout(400);
    ok('Back returns to the same place', Math.abs((await p.evaluate(() => scrollY)) - 900) < 5, await p.evaluate(() => scrollY));
  }),
  run('phone shapes', async () => {
    const { p } = await open({ viewport: { width: 844, height: 390 } });
    await start(p);
    ok(
      'a phone on its side shows the whole picture',
      (await p.evaluate(() => document.querySelector('.screen').getBoundingClientRect().height)) < 390,
    );
    for (const [width, height] of [
      [812, 375],
      [667, 375],
      [568, 320],
    ]) {
      await p.setViewportSize({ width, height });
      ok(
        `the sound button holds its words at ${width} px`,
        await p.evaluate(() => {
          const b = document.querySelector('#sound');
          return b.scrollWidth <= b.clientWidth && b.getBoundingClientRect().right <= innerWidth;
        }),
      );
    }
    await p.setViewportSize({ width: 375, height: 700 });
    await p.goto(U + '#/how');
    await p.waitForTimeout(400);
    const seen = await p.evaluate(
      () => [...document.querySelectorAll('#rules2 .me td')].filter(c => c.getBoundingClientRect().right <= innerWidth).length,
    );
    ok('all four numbers of a rule are on a phone screen', seen === 4, seen);
    const bars = await p.evaluate(() =>
      [...document.querySelectorAll('.bars i')]
        .filter(i => +i.style.getPropertyValue('--v') > 0.1)
        .map(i => i.getBoundingClientRect().width / +i.style.getPropertyValue('--v')),
    );
    ok('chart bars keep their proportions on a phone', Math.max(...bars) - Math.min(...bars) < 1.5, bars.map(Math.round).join(' '));
  }),
  run('Malay', async () => {
    const { p, T } = await open({ locale: 'ms-MY' });
    await start(p);
    ok(
      'Malay browser gets Malay',
      /haiwan|treler/i.test(await T('#p-studio h1')) && (await p.evaluate(() => document.documentElement.lang === 'ms')),
      await T('#p-studio h1'),
    );
    await p.click('#lang');
    await p.waitForTimeout(1500);
    ok('and one click brings English back', /Your pet gets/.test(await T('#p-studio h1')));
  }),
]);
console.log(bad ? `${bad} FAILED` : 'ALL PASSED');
await b.close();
s.close();
