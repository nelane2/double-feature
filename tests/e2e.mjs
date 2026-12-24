// Drives the whole site in headless Edge with real files. node tests/e2e.mjs [outdir]
import { createRequire } from 'node:module';
import { mkdirSync, readFileSync, writeFileSync, statSync } from 'node:fs';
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
const errs = [],
  open = async (o = {}) => {
    const cx = await b.newContext({ viewport: { width: 1280, height: 860 }, acceptDownloads: true, ...o }),
      p = await cx.newPage(),
      reqs = [];
    p.on('pageerror', e => errs.push(e.message));
    p.on('console', m => m.type() === 'error' && errs.push(m.text()));
    p.on('response', r => r.status() >= 400 && errs.push(r.status() + ' ' + r.url()));
    p.on('request', r => reqs.push(r));
    return { p, reqs, T: q => p.locator(q).innerText(), shot: (n, o) => p.screenshot({ path: `${out}/${n}.png`, ...o }) };
  };
/** A drawing with no pet in it. */
const house = async p => {
  return Buffer.from(
    await p.evaluate(() => {
      const c = document.createElement('canvas');
      c.width = 800;
      c.height = 600;
      const g = c.getContext('2d');
      const q = g.createLinearGradient(0, 0, 0, 600);
      q.addColorStop(0, '#7ab');
      q.addColorStop(1, '#685');
      g.fillStyle = q;
      g.fillRect(0, 0, 800, 600);
      g.fillStyle = '#a55';
      g.fillRect(200, 220, 300, 260);
      g.fillStyle = '#ddd';
      g.fillRect(240, 260, 60, 60);
      return c.toDataURL('image/jpeg').split(',')[1];
    }),
    'base64',
  );
};
const start = async p => {
  await p.goto(U);
  await p.waitForFunction(() => document.querySelector('.screen.open'));
};
const film = async (p, label, w, h, name) => {
  const t0 = Date.now();
  await p.waitForSelector('dialog video', { timeout: 60000 });
  const v = await p.evaluate(async () => {
    const v = document.querySelector('dialog video');
    v.preload = 'auto';
    if (!v.videoWidth)
      await new Promise(r => {
        v.onloadedmetadata = r;
        v.load();
      });
    v.muted = true;
    await v.play();
    await new Promise(r => setTimeout(r, 1500));
    return [v.videoWidth, v.videoHeight, v.webkitAudioDecodedByteCount, v.currentTime];
  });
  const [d] = await Promise.all([p.waitForEvent('download'), p.click('dialog >> text=Save video')]);
  const f = `${out}/${name}${d.suggestedFilename().match(/\.\w+$/)[0]}`;
  await d.saveAs(f);
  ok(
    label,
    v[0] === w && v[1] === h && v[2] > 0 && v[3] > 0.5,
    `${v[0]}x${v[1]}, sound ${v[2] > 0}, ${(statSync(f).size / 1e6).toFixed(1)} MB, ${d.suggestedFilename()}, ${((Date.now() - t0) / 1000).toFixed(0)} s`,
  );
};

await Promise.all([
  (async () => {
    const { p, reqs, T, shot } = await open();
    await start(p);
    await p.waitForTimeout(2500);
    await shot('studio');
    ok('first visit does not download the photo model', !reqs.some(r => /onnx|ort-wasm.*wasm$/.test(r.url())));
    ok(
      'first visit size',
      true,
      Math.round(await p.evaluate(() => performance.getEntriesByType('resource').reduce((s, e) => s + e.encodedBodySize, 0) / 1024)) + ' KB',
    );
    // photos
    for (const [f, sp] of [
      ['Ragdoll_121', 'cat'],
      ['saint_bernard_73', 'dog'],
    ]) {
      await p.setInputFiles('#file', PH + f + '.jpg');
      await p.waitForFunction(() => /Found|could not|cannot/.test(document.querySelector('#status').textContent), null, { timeout: 60000 });
      const t = await T('#status');
      ok('upload ' + f, t.includes('Found a ' + sp), t);
      if (sp === 'cat') await p.fill('#petname', 'Mochi');
    }
    await p.waitForTimeout(1500);
    await p.evaluate(() => {
      document.querySelector('#seek').value = 560;
      document.querySelector('#seek').dispatchEvent(new Event('input'));
    });
    await shot('uploaded');
    const none = await house(p);
    await p.setInputFiles('#file', { name: 'house.jpg', mimeType: 'image/jpeg', buffer: none });
    await p
      .waitForFunction(() => /could not/.test(document.querySelector('#status').textContent), null, { timeout: 9000 })
      .then(
        () => ok('photo without a pet is refused', true),
        () => ok('photo without a pet is refused', false),
      );
    await p.setInputFiles('#file', { name: 'x.txt', mimeType: 'text/plain', buffer: Buffer.from('hi') });
    await p.waitForTimeout(300);
    ok('broken file gives a clear message', /cannot open/.test(await T('#status')));
    ok('photo never leaves the browser', !reqs.some(r => r.method() !== 'GET' || (!r.url().startsWith(U) && !/^(blob|data):/.test(r.url()))));
    for (const g of ['space', 'noir', 'romance', 'kaiju']) {
      await p.click('#g-' + g);
      await p.waitForTimeout(1500);
      await p.evaluate(() => {
        document.querySelector('#seek').value = 640;
        document.querySelector('#seek').dispatchEvent(new Event('input'));
      });
      await p.waitForTimeout(100);
      await p.locator('.screen').screenshot({ path: `${out}/g-${g}.png` });
    }
    await p.fill('#petname', '');
    await p.locator('#petname').pressSequentially('Sir Fluffington the Third of Ipoh');
    ok('names are limited', (await p.inputValue('#petname')).length === 20);
    await p.fill('#petname', '<b>x</b>');
    await p.waitForTimeout(1500);
    ok(
      'a name with tags is only text',
      /starring <b>x<\/b> with/.test(await p.getAttribute('#screen', 'aria-label')),
      await p.getAttribute('#screen', 'aria-label'),
    );
    await p.fill('#petname', 'Mochi');
  })().catch(e => ok('scenario stopped: ' + e.message.split('\n')[0], false)),
  (async () => {
    const { p, T, shot } = await open();
    await start(p);
    await p.fill('#petname', 'Mochi');
    const before = await p.evaluate(() => JSON.parse(localStorage['double-feature-v2'])),
      co = (await T('#costar b')).replace('Co-starring ', '');
    await p.click('#buy');
    await p.waitForTimeout(300);
    await shot('checkout');
    await p.click('dialog .tiers label >> nth=0');
    await p.click('dialog >> text=Simulate paying');
    await p.waitForTimeout(300);
    await shot('paid');
    ok('focus moves to the new step', await p.evaluate(() => document.activeElement.id === 'dlgh'));
    const after = await p.evaluate(() => JSON.parse(localStorage['double-feature-v2'])),
      sum = S => S.ledger.reduce((a, e) => a + e.sen, 0);
    ok('a ticket adds RM 8.75 to the ledger', sum(after) - sum(before) === 875, co);
    await p.click('text=Film the HD trailer');
    await p.waitForTimeout(2500);
    await shot('filming');
    await film(p, 'HD video', 1080, 1920, 'hd');
    await shot('wrap');
    {
      const [d] = await Promise.all([p.waitForEvent('download'), p.click('dialog >> text=Save the poster')]);
      await d.saveAs(out + '/poster.png');
      ok('demo poster has a strip that names the photo source', readFileSync(out + '/poster.png').readUInt32BE(20) === 1976);
      ok('poster saves', statSync(out + '/poster.png').size > 5e4);
    }
    await p.click('#dlgx');
    await p.waitForTimeout(300);
    ok(
      'the ticket survives closing',
      /Film the HD/.test(await T('#buy')) && /covers HD/.test(await T('#split')),
      `${await T('#buy')} / ${await T('#split')}`,
    );
    await p.reload();
    await p.waitForFunction(() => document.querySelector('.screen.open'));
    ok('and a reload', /Film the HD/.test(await T('#buy')));
    await p.click('#buy');
    await p.waitForTimeout(1200);
    await p.keyboard.press('Escape');
    await p.waitForTimeout(300);
    ok('closing stops filming and says so', /ticket still works/.test(await T('#status')));
    await p.click('#again');
    await p.click('dialog .tiers label >> nth=-1');
    await shot('tiers');
    await p.click('dialog >> text=Simulate paying');
    await p.waitForTimeout(400);
    ok('finishing a bill is celebrated', /You finished/.test(await T('#dlgh')), await T('#dlgh'));
    await shot('finished');
    await p.click('dialog >> text=Film the HD trailer');
    await p.waitForTimeout(400);
    await p.evaluate(() => 0);
    await p.keyboard.press('Escape');
    await p.waitForTimeout(500);
    ok('the next animal takes over', /is paid\. |ticket still works/.test(await T('#status')), await T('#status'));
    await p.click('nav >> text=Now showing');
    await p.waitForTimeout(400);
    ok('ledger shows my ticket', (await T('#ledger tbody')).includes('Mochi'));
  })().catch(e => ok('scenario stopped: ' + e.message.split('\n')[0], false)),
  (async () => {
    const { p } = await open();
    await start(p);
    await p.click('#free');
    await film(p, 'free video', 720, 1280, 'free');
    ok(
      'free film offers the ticket, not the poster',
      (await p.locator('dialog .offer').count()) === 1 && (await p.locator('dialog >> text=Save the poster').count()) === 0,
    );
    await p.screenshot({ path: out + '/freewrap.png' });
  })().catch(e => ok('scenario stopped: ' + e.message.split('\n')[0], false)),
  (async () => {
    const { p, T, shot } = await open();
    await start(p);
    // showing
    await p.click('nav >> text=Now showing');
    await p.waitForTimeout(500);
    await shot('showing', { fullPage: true });
    await p.click('.card >> nth=4 >> button');
    await p.waitForTimeout(1200);
    ok('Star with picks that animal', /Your pick/.test(await T('#costar')));
    // rescuers
    await p.click('nav >> text=For rescuers');
    await p.waitForTimeout(600);
    await p.click('button:has-text("Send for review")');
    ok('empty form explains what is missing', /photo/.test(await T('#rerr')) && (await p.locator('#rform .err:text("Add")').count()) >= 2);
    await p.setInputFiles('#rfile', PH + 'Bombay_4.jpg');
    await p.waitForFunction(() => /looks the same|Found|could not/.test(document.querySelector('#rstatus').textContent), null, { timeout: 30000 });
    ok('photo of a listed animal is flagged', /same as Arang/.test(await T('#rstatus')), await T('#rstatus'));
    // several photos of one animal
    const pick = async files => {
      await p.setInputFiles('#rfile', files);
      await p.waitForFunction(
        () => !document.querySelector('#rpick').hidden && /looks the same|Found|more than one/.test(document.querySelector('#rstatus').textContent),
        null,
        { timeout: 45000 },
      );
    };
    const jpg = n => ({ name: n + '.jpg', mimeType: 'image/jpeg', buffer: readFileSync(PH + n + '.jpg') });
    await pick([jpg('Bengal_105'), jpg('pug_30'), { name: 'house.jpg', mimeType: 'image/jpeg', buffer: await house(p) }, jpg('Bengal_85')]);
    const look = await T('#rlooks');
    ok(
      'three photos to choose from, one refused',
      (await p.locator('#rpick input').count()) === 3 && /could not use photo 3/.test(look) && /most looks|about the same/.test(look),
      look,
    );
    ok('one of them is already chosen', (await p.locator('#rpick input:checked').count()) === 1);
    await p.click('#rpick label:has-text("Photo 2")');
    ok('choosing the dog changes the form', (await p.inputValue('#rtype')) === 'Dog');
    await p.click('#rpick label:has-text("Photo 4")');
    ok('choosing the cat changes it back', (await p.inputValue('#rtype')) === 'Cat' && /Found a cat/.test(await T('#rstatus')));
    await p.waitForTimeout(400);
    await shot('photos');
    await p.click('#rsample').catch(() => p.evaluate(() => 0));
    await p.goto(U + '#/rescuers');
    await p.reload();
    await p.waitForTimeout(800);
    await p.click('#rsample');
    await p.waitForFunction(() => /found no match|looks the same/.test(document.querySelector('#rstatus').textContent), null, { timeout: 30000 });
    ok('new photo passes', /found no match/.test(await T('#rstatus')));
    await p.waitForTimeout(700);
    await shot('rescuers', { fullPage: true });
    await p.click('button:has-text("Send for review")');
    await p.waitForTimeout(400);
    await shot('review');
    ok('reviewer sees the estimate and the answers', /still waiting for a home/.test(await T('#rlist')) && /Neutered/.test(await T('#rlist')));
    await p.click('#rlist >> text=Approve');
    await p.click('nav >> text=Now showing');
    await p.waitForTimeout(400);
    ok('approved listing is on the wall', (await T('#wall')).includes('Lobak'));
    await p.reload();
    await p.waitForTimeout(900);
    ok('it is still there after reload', (await T('#wall')).includes('Lobak'));
    // sponsors
    await p.click('nav >> text=For sponsors');
    await p.waitForTimeout(600);
    await p.fill('#sname', 'Kopitiam Seri');
    await p.waitForTimeout(300);
    await shot('sponsors', { fullPage: true });
    const gifts = () => p.evaluate(() => JSON.parse(localStorage['double-feature-v2']).ledger.filter(e => e.type === 'gift').length),
      g0 = await gifts(),
      want = +(await T('#sgo')).match(/RM\s([\d,]+)/)[1].replace(',', '') / 50;
    await p.dblclick('#sgo');
    await p.waitForTimeout(200);
    ok('double click gives once, for the amount on the button', (await gifts()) - g0 === want && want > 0, `${want} gifts`);
    ok('gift is spread over animals', /Simulated, /.test(await T('#sdone')), await T('#sdone'));
    await p.click('nav >> text=Behind the scenes');
    await p.waitForTimeout(500);
    await shot('how', { fullPage: true });
    const c0 = await T('#cout b');
    await p.evaluate(() => {
      const i = document.querySelector('#cbuy');
      i.value = 20;
      i.dispatchEvent(new Event('input'));
    });
    ok('calculator reacts', c0 !== (await T('#cout b')), `${c0} -> ${await T('#cout b')}`);
    await p.goto(U + '#/?with=oyen');
    await p.waitForTimeout(1000);
    ok('trailer link opens with its co-star', /Oyen/.test(await T('#costar')) && /waiting for a co-star/.test(await T('#status')));
    await p.goto(U + '#/?with=nobody');
    await p.waitForTimeout(500);
    ok('unknown link explains itself', /no longer listed/.test(await T('#status')));
    await p.goto(U + '#/showing');
    await p.waitForTimeout(300);
    await p.focus('.skip');
    await p.keyboard.press('Enter');
    await p.waitForTimeout(200);
    ok('skip link stays on the page', await p.locator('#p-showing').isVisible());
    await p.click('.card >> nth=0 >> text=Meet');
    ok('Meet opens the profile', /Meet /.test(await T('#dlgh')));
    await shot('meet');
    await p.keyboard.press('Escape');
  })().catch(e => ok('scenario stopped: ' + e.message.split('\n')[0], false)),
  (async () => {
    // phone
    const m = await (await b.newContext({ viewport: { width: 375, height: 760 }, deviceScaleFactor: 2, hasTouch: true, isMobile: true })).newPage();
    m.on('pageerror', e => errs.push('phone ' + e.message));
    for (const r of ['', 'showing', 'rescuers', 'sponsors', 'how']) {
      await m.goto(U + '#/' + r);
      await m.reload();
      await m.waitForTimeout(r ? 700 : 2600);
      const w = await m.evaluate(() => [
        document.documentElement.scrollWidth,
        [
          ...document.querySelectorAll(
            'main button, main .btn, main select, main input:not([type=file]):not([type=range]):not([type=checkbox]), main .check, nav a',
          ),
        ].filter(e => e.offsetParent && !e.classList.contains('link') && e.getBoundingClientRect().height < 43).length,
      ]);
      ok('phone ' + (r || 'studio'), w[0] <= 375 && !w[1], `width ${w[0]}, small targets ${w[1]}`);
      await m.screenshot({ path: `${out}/m-${r || 'studio'}.png`, fullPage: true });
    }
  })().catch(e => ok('scenario stopped: ' + e.message.split('\n')[0], false)),
  (async () => {
    const { p, T } = await open();
    await start(p);
    await p.evaluate(() => {
      const S = JSON.parse(localStorage['double-feature-v2']);
      for (const k in S.money) S.money[k].raised = 1e7;
      localStorage['double-feature-v2'] = JSON.stringify(S);
    });
    await p.reload();
    await start(p);
    ok(
      'all bills paid: studio still works, tickets close',
      /Every vet bill is paid/.test(await T('#costar')) && (await p.locator('#buy').isHidden()) && (await p.locator('#free').isVisible()),
    );
    await p.goto(U + '#/showing');
    await p.waitForTimeout(300);
    ok('all bills paid: wall thanks', (await T('#wall')).includes('Paid in full'));
    await p.goto(U + '#/sponsors');
    await p.waitForTimeout(400);
    await p.click('#sgo');
    ok('all bills paid: sponsor told', /already has a gift/.test(await T('#sdone')));
    await p.goto(U + '#/constructor');
    await p.waitForTimeout(300);
    ok('odd address opens the studio', await p.locator('#p-studio').isVisible());
  })().catch(e => ok('scenario stopped: ' + e.message.split('\n')[0], false)),
  (async () => {
    const { p } = await open();
    await start(p);
    const q = await p.context().newPage();
    await start(q);
    const n = () => p.evaluate(() => JSON.parse(localStorage['double-feature-v2']).ledger.length),
      a = await n();
    for (const t of [p, q]) {
      await t.bringToFront();
      await t.waitForTimeout(400);
      await t.click((await t.locator('#again').isVisible()) ? '#again' : '#buy');
      await t.click('dialog >> text=Simulate paying');
      await t.waitForTimeout(300);
    }
    ok('two tabs lose no ticket', (await n()) === a + 2);
  })().catch(e => ok('scenario stopped: ' + e.message.split('\n')[0], false)),
  (async () => {
    const { p, T } = await open();
    await p.addInitScript(() => {
      const f = AudioContext.prototype.resume;
      AudioContext.prototype.resume = function () {
        return new Promise(r => setTimeout(r, 700)).then(() => f.call(this));
      };
    });
    await start(p);
    await p.click('#free');
    await p.waitForTimeout(150);
    await p.keyboard.press('Escape');
    await p.waitForTimeout(24000);
    ok('early cancel stays cancelled', !(await p.locator('dialog[open]').count()));
  })().catch(e => ok('scenario stopped: ' + e.message.split('\n')[0], false)),
  (async () => {
    const { p, T } = await open();
    await p.addInitScript(() => {
      Storage.prototype.setItem = () => {
        throw new DOMException('full', 'QuotaExceededError');
      };
      Storage.prototype.removeItem = () => {
        throw new Error('blocked');
      };
    });
    await start(p);
    ok('no storage: visitor is told', await p.locator('#nosave').isVisible());
    await p.goto(U + '#/how');
    await p.waitForTimeout(300);
    await p.click('#reset');
    await p.waitForTimeout(700);
    await p.click('#reset');
    ok('no storage: reset works', /Demo reset/.test(await T('#reset')));
  })().catch(e => ok('scenario stopped: ' + e.message.split('\n')[0], false)),
  (async () => {
    const { p, T } = await open();
    await p.route('**/petcut.onnx', r => r.abort());
    await start(p);
    const mute = errs.length;
    await p.setInputFiles('#file', PH + 'Ragdoll_121.jpg');
    await p.waitForTimeout(3500);
    ok(
      'failed model download is explained',
      /did not download/.test(await T('#status')) && (await p.locator('#mbar').isHidden()),
      await T('#status'),
    );
    await p.unroute('**/petcut.onnx');
    await p.setInputFiles('#file', PH + 'Ragdoll_121.jpg');
    await p.waitForFunction(() => /Found/.test(document.querySelector('#status').textContent), null, { timeout: 40000 });
    ok('and a retry works', true);
    errs.splice(mute);
  })().catch(e => ok('scenario stopped: ' + e.message.split('\n')[0], false)),
  (async () => {
    for (const [w, h] of [
      [1366, 768],
      [1024, 768],
      [1440, 900],
      [390, 844],
      [360, 640],
    ]) {
      const { p } = await open({ viewport: { width: w, height: h } });
      await start(p);
      await p.waitForTimeout(1500);
      const y = await p.evaluate(() =>
        [document.querySelector('#buy').getBoundingClientRect().bottom, document.querySelector('.arch').getBoundingClientRect().top].map(Math.round),
      );
      if (w > 860) ok(`buy button on first screen ${w}x${h}`, y[0] <= h, y[0]);
      else {
        ok(`trailer starts on first phone screen ${w}x${h}`, y[1] < h * 0.75, y[1]);
        await p.evaluate(() => document.querySelector('.arch').scrollIntoView({ block: 'end' }));
        await p.waitForTimeout(400);
        const v = await p.evaluate(() => document.querySelector('#buy').getBoundingClientRect().bottom);
        ok(`buy button appears with the trailer ${w}x${h}`, v <= h, Math.round(v));
      }
      await p.screenshot({ path: `${out}/v-${w}.png` });
    }
  })().catch(e => ok('scenario stopped: ' + e.message.split('\n')[0], false)),
  (async () => {
    const q = await (await b.newContext({ reducedMotion: 'reduce', viewport: { width: 1000, height: 800 } })).newPage();
    await q.goto(U);
    await q.waitForTimeout(1500);
    const t1 = await q.inputValue('#seek');
    await q.waitForTimeout(700);
    ok('reduced motion: nothing plays by itself', t1 === (await q.inputValue('#seek')));
  })().catch(e => ok('scenario stopped: ' + e.message.split('\n')[0], false)),
  (async () => {
    const { p, T } = await open();
    await p.goto(U + '#/showing');
    await p.waitForFunction(() => document.documentElement.dataset.ready);
    ok('shelf: hidden before the first film', !(await p.isVisible('#films')));
    const n = await p.evaluate(async () => {
      const D = await import('/js/store.js'),
        a = (await (await fetch('cast.json')).json()).animals,
        film = (x, title) => D.filmed(x.id, { free: true, title }),
        views = x => D.state().money[x.id].made;
      film(a[1], 'Paid Film');
      const v0 = views(a[1]);
      film(a[1], 'Paid Film');
      const v1 = views(a[1]);
      film(a[0], 'Open Film');
      D.buyTicket(D.finishTotal(a[1]), a[1], a.slice(2), 'Miko');
      return { v0, v1, open: a[0].name, paid: a[1].name };
    });
    ok('a second free trailer on one day does not count', n.v0 === n.v1, `${n.v0} ${n.v1}`);
    await p.reload();
    await p.waitForFunction(() => document.documentElement.dataset.ready);
    const shelf = await T('#reel');
    ok(
      'shelf: open and paid bills are told apart',
      shelf.includes(`With ${n.paid}, 2 films. The bill is paid`) && new RegExp(`With ${n.open}\\. RM\\s[\\d.]+ to go`).test(shelf),
      shelf.replace(/\s+/g, ' ').slice(0, 160),
    );
    ok('shelf: thanks for the own payment', /RM\s[\d.]+ of it came from you/.test(shelf));
    ok('shelf: only the open bill offers a sequel', (await p.locator('#reel button').count()) === 1);
    await p.click('#reel button');
    await p.waitForFunction(() => !document.querySelector('#p-studio').hidden);
    ok('sequel: the same co-star is cast', (await T('#p-studio')).includes(`Co-starring ${n.open}`));
    await p.goto(U + '#/how');
    await p.waitForSelector('#bots td');
    const bots = await p.locator('#bots tbody tr').evaluateAll(r => r.map(x => [...x.querySelectorAll('td')].map(c => +c.textContent.match(/\d+$/))));
    ok('bot table: four attacks, three rules', bots.length === 4 && bots.every(r => r.length === 3 && r.every(x => x > 0)), JSON.stringify(bots));
    ok(
      'bot table: our rule resists best',
      bots[0][2] - bots[3][2] < bots[0][1] - bots[3][1] && bots[0][1] - bots[3][1] < bots[0][0] - bots[3][0] + 1,
    );
  })().catch(e => ok('shelf stopped: ' + e.message.split('\n')[0], false)),
]);
ok('no console errors', !errs.length, errs.join(' | '));
console.log(bad ? `${bad} FAILED` : 'ALL PASSED');
await b.close();
s.close();
