// Makes the demo video from the running site: real clicks, real models, captions on screen. node tools/record_demo.mjs [outdir] [public address]
// Needs ffmpeg, Edge and the Oxford photos in DF_DATA. The photos are from the official test list, so the networks never trained on them.
// The site's own engine draws the moving pictures frame by frame, and its own synthesiser plays the music.
import { createRequire } from 'node:module';
import { execFileSync } from 'node:child_process';
import { mkdirSync, rmSync, writeFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { serve } from './server.mjs';
const DATA = (process.env.DF_DATA || homedir() + '/.cache/double-feature').replaceAll('\\', '/').replace(/\/*$/, '/'),
  { chromium } = createRequire(DATA + 'npm/')('playwright-core'),
  OUT = (process.argv[2] || DATA + 'video').replaceAll('\\', '/').replace(/\/*$/, '/'),
  TMP = OUT + 'parts/',
  PH = DATA + 'pets/images/',
  FPS = 30;
rmSync(TMP, { recursive: true, force: true });
mkdirSync(TMP, { recursive: true });
const s = await serve(),
  U = process.argv[3] ? process.argv[3].replace(/\/*$/, '/') : `http://localhost:${s.port}/`,
  b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--autoplay-policy=no-user-gesture-required'] }),
  open = async (width, height, deviceScaleFactor = 1) => {
    const p = await (await b.newContext({ viewport: { width, height }, deviceScaleFactor })).newPage();
    p.on('pageerror', e => console.log('ERROR', e.message));
    return p;
  },
  ready = p => p.waitForFunction(() => document.documentElement.dataset.ready);
const ff = (...a) => execFileSync('ffmpeg', ['-y', '-loglevel', 'error', ...a], { cwd: TMP, stdio: 'inherit' }),
  // prettier-ignore
  CODE = ['-an', '-r', FPS, '-c:v', 'libx264', '-preset', 'veryfast', '-crf', '18', '-threads', '6', '-video_track_timescale', '15360',
    '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709'],
  parts = []; // [file, seconds]
/** Every part gets the same size, rate and colour range, or the joined film would change its colours in the middle. */
const add = (name, input, filter = 'null') => {
  ff(
    ...input,
    '-filter_complex',
    `${filter},scale=1920:1080:flags=lanczos:out_range=tv:out_color_matrix=bt709,format=yuv420p`,
    ...CODE,
    name + '.mp4',
  );
  const n = +execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'stream=duration', '-of', 'csv=p=0', name + '.mp4'], { cwd: TMP });
  parts.push([name + '.mp4', n]);
};
const at = () => parts.reduce((a, [, n]) => a + n, 0);

// ---------- pictures with words
const cards = await open(1920, 1080);
await cards.route('**/card.html', r => r.fulfill({ contentType: 'text/html', body: '<!doctype html><title>card</title>' }));
await cards.goto(U + 'card.html');
const card = async (name, html, seconds) => {
  await cards.setContent(`<style>@font-face{font-family:L;src:url(${U}fonts/limelight-latin-400-normal.woff2)}@font-face{font-family:I;src:url(${U}fonts/instrument-sans-latin-600-normal.woff2)}
body{margin:0;height:1080px;display:grid;place-content:center;justify-items:center;gap:34px;text-align:center;background:#3a0a18;color:#fff;padding:0 170px;box-sizing:border-box;font:600 44px/1.35 I}
h1{font:400 104px/1.1 L;margin:0;color:#ffd35c}p{margin:0;max-width:1500px}.two{display:grid;grid-template-columns:1fr 1fr;gap:110px}.two.three{grid-template-columns:1fr 1fr 1fr;gap:70px}.two b{display:block;font:400 190px/1 L;color:#ffd35c}.two i{font-style:normal}.dim b{color:#c99aa4}small{font-size:30px;color:#e9c9a8}
.side{position:absolute;top:0;bottom:0;width:560px;display:grid;align-content:center;text-align:left;font-size:42px}</style>${html}`);
  await cards.evaluate(() => document.fonts.ready);
  await cards.screenshot({ path: `${TMP}${name}.png` });
  if (seconds) add(name, ['-loop', '1', '-t', seconds, '-i', name + '.png']);
};

// ---------- trailers drawn frame by frame
const site = await open(1280, 900);
const load = async (photo, name, movie) => {
  await site.goto(U);
  await site.evaluate(() => localStorage.clear());
  await site.reload();
  await ready(site);
  await site.setInputFiles('#file', `${PH}${photo}.jpg`);
  await site.waitForFunction(() => /Found|more than one/.test(document.querySelector('#status').textContent), null, { timeout: 60000 });
  await site.fill('#petname', name);
  await site.click(`#genres button >> nth=${movie}`);
  await site.waitForTimeout(500);
};
/** Frames of the current trailer as JPEG files, from second a for n seconds. a: a number, or a scene to start from. */
const draw = async (name, free, height, from, n) => {
  await site.evaluate(
    async ([free, height, from]) => {
      const [{ spec }, { Trailer, loadFonts }] = await Promise.all([import('/js/shared.js'), import('/js/engine.js')]);
      const q = spec(free);
      await loadFonts(q.genre);
      const T = (window.T = new Trailer(document.createElement('canvas'), q, height)),
        title = T.scenes.findIndex(x => x.title);
      window.A = from === 'title' ? T.titleAt - 1.2 : from === 'call' ? T.cues[title + 1] : from;
    },
    [free, height, from],
  );
  const N = Math.round(n * FPS);
  for (let i = 0; i < N; i += 30) {
    const f = await site.evaluate(
      async ([i, n, FPS]) => {
        const o = [];
        for (let k = 0; k < n; k++) {
          T.frame(A + (i + k) / FPS);
          o.push(T.cv.toDataURL('image/jpeg', 0.93).split(',')[1]);
          if (k % 10 === 9) await new Promise(r => setTimeout(r));
        }
        return o;
      },
      [i, Math.min(30, N - i), FPS],
    );
    f.forEach((x, k) => writeFileSync(`${TMP}${name}-${String(i + k).padStart(4, '0')}.jpg`, Buffer.from(x, 'base64')));
  }
};
const CAST = [
  ['shiba_inu_9', 'Momo', 0],
  ['samoyed_2', 'Cloud', 1],
  ['British_Shorthair_27', 'Abu', 2],
  ['pug_202', 'Roti', 3],
];
for (const [i, c] of CAST.entries()) {
  await load(...c);
  await draw('m' + i, true, 810, 'title', 5.5);
}
await card(
  'montage',
  '<div style="position:absolute;left:0;right:0;bottom:52px;text-align:center;font:400 72px/1 L;color:#ffd35c">Your pet. In a movie.</div>',
);
{
  // four trailers side by side, one appearing after the other
  const x = i => 35 + i * 468;
  add(
    'a',
    ['-loop', '1', '-framerate', FPS, '-t', 5.5, '-i', 'montage.png', ...CAST.flatMap((_, i) => ['-framerate', FPS, '-i', `m${i}-%04d.jpg`])],
    CAST.map((_, i) => `[${i ? 'v' + i : '0:v'}][${i + 1}:v]overlay=${x(i)}:70:enable='gte(t,${i * 0.7})'${i < 3 ? `[v${i + 1}]` : ''}`).join(';'),
  );
}
await card('title', '<h1>Double Feature</h1><p>Your pet’s movie trailer pays a rescue’s vet bill</p>', 3);
await card(
  'problem',
  '<h1>The plain ones wait</h1><div class="two"><i><b>35%</b>of animals with the plainest photos</i><i class="dim"><b>12%</b>of animals with the best photos</i></div><p>were still waiting for a home after 100 days</p><small>10,035 past PetFinder.my listings, photos scored by our model</small>',
  6.5,
);

// ---------- the site, filmed while it is used
const W = 1600,
  H = 900,
  p = await open(W, H),
  cdp = await p.context().newCDPSession(p);
let shots = [],
  n = 0,
  fast = null; // [from, to]: the wait for the filming runs faster
const now = () => Date.now() / 1000,
  wait = t => p.waitForTimeout(t);
cdp.on('Page.screencastFrame', f => {
  const file = `s${String(n++).padStart(5, '0')}.jpg`;
  writeFileSync(TMP + file, Buffer.from(f.data, 'base64'));
  shots.push([file, f.metadata.timestamp]);
  cdp.send('Page.screencastFrameAck', { sessionId: f.sessionId }).catch(() => {});
});
const roll = async () => {
    shots = [];
    fast = null;
    await cdp.send('Page.startScreencast', { format: 'jpeg', quality: 93, everyNthFrame: 1 });
  },
  cut = async name => {
    const end = now();
    await cdp.send('Page.stopScreencast');
    const FAST = 5,
      q = x => (fast ? x - Math.max(0, Math.min(x, fast[1]) - fast[0]) * (1 - 1 / FAST) : x),
      t = shots.map(f => q(f[1])),
      list = shots.map(([f], i) => `file '${f}'\nduration ${Math.max(0.001, (t[i + 1] ?? Math.max(q(end), t[i] + 0.1)) - t[i]).toFixed(4)}`);
    writeFileSync(`${TMP}${name}.txt`, list.join('\n') + `\nfile '${shots.at(-1)[0]}'\n`);
    const long = (Math.max(q(end), t.at(-1) + 0.1) - t[0]).toFixed(3);
    add(name, ['-f', 'concat', '-safe', '0', '-i', name + '.txt', '-t', long], `fps=${FPS}`);
  };
/** Caption: a bar at the bottom, or a column on the left while a window is open, so that no button is covered. */
const say = async (t, ms = 0) => {
  await p.evaluate(t => {
    let c = document.querySelector('#cap');
    if (!c) {
      c = document.createElement('div');
      c.id = 'cap';
      c.popover = 'manual';
      document.body.append(c);
    }
    const side = document.querySelector('dialog[open]');
    c.style.cssText =
      'position:fixed;margin:0;border:0;background:#1c0610f2;color:#fff;font:600 31px/1.32 "Instrument Sans",sans-serif;box-sizing:border-box;pointer-events:none;max-width:none;' +
      (side
        ? 'inset:auto auto auto 50px;top:50%;transform:translateY(-50%);width:430px;padding:30px;text-align:left;border-radius:10px'
        : 'inset:auto 0 0 0;width:100%;padding:18px 60px 22px;text-align:center');
    c.textContent = t;
    if (c.matches(':popover-open')) c.hidePopover();
    if (t) c.showPopover();
  }, t);
  if (ms) await wait(ms);
};
const heading = (t, d = 90) =>
  p.evaluate(
    ([t, d]) => {
      const h = [...document.querySelectorAll('h2,h3')].find(e => e.offsetParent && e.textContent.trim().startsWith(t));
      scrollTo({ top: h.getBoundingClientRect().top + scrollY - d, behavior: 'smooth' });
    },
    [t, d],
  );
const go = async h => {
  await p.evaluate(() => document.querySelector('#cap')?.remove()); // the old caption does not belong to the next page
  await p.evaluate(h => (location.hash = h), h);
  await wait(400);
  await p.evaluate(() => scrollTo(0, 0));
};
await p.goto(U);
await ready(p);
await wait(800);
await roll();
await say('A pet owner opens the site. No account, nothing to install.', 3200);
await say('They choose a photo. It never leaves the device: two small networks run in the browser.');
await p.setInputFiles('#file', PH + 'Bengal_85.jpg');
await p.waitForFunction(() => /Found|more than one/.test(document.querySelector('#status').textContent), null, { timeout: 60000 });
await wait(2200);
await p.fill('#petname', '');
await p.type('#petname', 'Miko', { delay: 150 });
await say('The pet is cut out and cast in four movies.', 2600);
await p.click('#genres button >> nth=1');
await wait(2600);
await say('A rescue plays the second lead. A rule picks it: likely to wait long, trailers that sell, little left to pay.', 5200);
await p.click('#free');
await p.waitForSelector('dialog .film canvas');
const f0 = now();
await say('The browser films the trailer in 21 seconds (sped up here). It costs us RM 0.');
await p.waitForSelector('dialog video', { timeout: 60000 });
const f1 = now();
await wait(300);
fast = [f0 + 1, f1];
await cut('b');

// ---------- the finished trailer, straight from the site
const blob = await p.evaluate(async () => {
  const u = new Uint8Array(await (await fetch(document.querySelector('dialog video').src)).arrayBuffer());
  let o = '';
  for (let i = 0; i < u.length; i += 32768) o += String.fromCharCode(...u.subarray(i, i + 32768));
  return btoa(o);
});
writeFileSync(TMP + 'trailer.bin', Buffer.from(blob, 'base64'));
await card(
  'trailer',
  '<div class="side" style="left:80px">The finished trailer.<br>One photo in, a film out.</div><div class="side" style="right:20px;width:540px">It ends with the rescue, the bill and a QR code, so every share asks for help.</div>',
);
const t0 = at();
add(
  'c',
  ['-loop', '1', '-framerate', FPS, '-i', 'trailer.png', '-i', 'trailer.bin'],
  `[1:v]fps=${FPS},scale=-2:1080:flags=lanczos[t];[0:v][t]overlay=(W-w)/2:0:shortest=1`,
);
const t1 = at();

await roll();
await say('The free version carries a shop’s name.', 2200);
await p.click('dialog .offer .btn');
await wait(700);
await say('A ticket costs RM 9.90. RM 8.75 goes to the vet bill, RM 1.00 to PetFinder.my, RM 0.15 is the payment fee.', 5600);
await say('Payments are simulated in this demo.', 1500);
await p.hover('dialog .btn.big');
await wait(500);
await p.click('dialog .btn.big');
await wait(400);
await say('The money is marked for Arang’s neutering.', 3000);
await cut('d');

// what the ticket buys: the curtain call, drawn from the same state
await load('Bengal_85', 'Miko', 1);
await site.click('#buy');
await site.click('dialog .btn.big');
await site.waitForTimeout(500);
await site.keyboard.press('Escape');
await draw('call', false, 1080, 'call', 4);
await card('extra', '<div class="side" style="left:80px">What the ticket buys:<br>an extra scene, HD, posters and all four movies.</div>');
add(
  'e',
  ['-loop', '1', '-framerate', FPS, '-t', 4, '-i', 'extra.png', '-framerate', FPS, '-i', 'call-%04d.jpg'],
  '[0:v][1:v]overlay=(W-w)/2:0:shortest=1',
);

await p.keyboard.press('Escape');
await go('#/showing');
await wait(500);
await roll();
await say('Your films stay on a shelf. Come back to see how each bill is doing, or film a sequel.', 4800);
await heading('Box office');
await say('Every payment is listed: what for, and from which ticket or shop.', 3800);
await go('#/rescuers');
await say('A rescuer adds an animal. The model hints which photo may get the most looks. It is often wrong.');
await p.setInputFiles(
  '#rfile',
  ['Maine_Coon_25', 'Maine_Coon_23', 'Maine_Coon_24'].map(n => `${PH}${n}.jpg`),
);
await p.waitForSelector('#rpick input', { timeout: 60000 });
await wait(4200);
await say('A photo that is already in another listing is flagged.');
await p.setInputFiles('#rfile', PH + 'Bombay_4.jpg');
await p.waitForFunction(() => /same as/.test(document.querySelector('#rstatus').textContent), null, { timeout: 60000 });
await wait(3600);
await cut('f');
await p.reload();
await ready(p);
await p.click('#rsample');
await p.waitForFunction(() => /found no match|looks the same/.test(document.querySelector('#rstatus').textContent), null, { timeout: 30000 });
await wait(600);
await roll();
await say('Ten facts, one vet bill, and the form is done.', 2200);
await p.evaluate(() => document.querySelector('#rform button[type=submit], #rform .btn.big').scrollIntoView({ behavior: 'smooth', block: 'center' }));
await wait(1500);
await p.click('button:has-text("Send for review")');
await wait(500);
await p.evaluate(() => document.querySelector('#rlist').scrollIntoView({ behavior: 'smooth', block: 'center' }));
await say('A person checks the bill with the clinic before the listing opens.', 4200);
await p.click('#rlist >> text=Approve');
await wait(1200);
await go('#/sponsors');
await p.click('#packs button >> nth=0');
await say('Shops give RM 50 to one animal. Their name ends the free trailers.', 5000);
await cut('g');

await card(
  'rule',
  '<h1>Does the rule help?</h1><p>Animals that wait long for a home: how many have their vet bill paid within a year?</p><div class="two three"><i><b>31%</b>with our rule</i><i class="dim"><b>25%</b>with “smallest bill first”</i><i class="dim"><b>7%</b>if visitors pick</i></div><p>The price: 45% less money than if visitors pick, because cute animals sell.</p><small>Simulated first year on real PetFinder.my listings, 1,000 trailers a month</small>',
  8.5,
);
await card(
  'bots',
  '<h1>Can a bot cheat it?</h1><div class="two"><i><b>17</b>days earlier a cheater’s bill is paid, with 10,000 fake trailers a day</i><i class="dim"><b>225</b>days earlier if “most watched” went first</i></div><small>Same simulation. Every model was tested on data it was not trained on.</small>',
  6.5,
);
await card(
  'money',
  '<h1>1,000 trailers a month</h1><div class="two"><i><b>RM 97</b>from tickets for vet bills, if 1.4% buy</i><i class="dim"><b>RM 0</b>to make the videos.<br>Hosting: RM 0 to 21</i></div><p>1.4% is a guess. No real visitor has paid yet.</p><small>A trial with PetFinder.my would settle it: 3,000 trailers, and we go on if 30 or more end in a ticket.</small>',
  7,
);
await card(
  'end',
  '<h1>Put your pet in a movie</h1><p>Help a rescue get the second lead.</p><small>Data: PetFinder.my. Demo pets: Oxford-IIIT Pet Dataset, CC BY-SA 4.0.<br>Payments, sponsors and rescue profiles are made up. Music: made by the site.</small>',
  4.5,
);

// ---------- music: the site's waltz, stretched to the length of the video, and the trailer's own sound in the middle
const LONG = at();
const wav = await site.evaluate(async LONG => {
  const [{ spec, GENRES }, { Trailer }, { score }] = await Promise.all([import('/js/shared.js'), import('/js/engine.js'), import('/js/score.js')]);
  const tr = new Trailer(document.createElement('canvas'), { ...spec(true), genre: GENRES[3], ticket: null }, 96),
    K = LONG - tr.dur,
    late = tr.scenes.findIndex(x => x.title),
    long = {
      spec: { ...tr.spec, sponsor: null, open: false },
      scenes: tr.scenes,
      titleAt: tr.titleAt + K,
      dur: LONG,
      cues: tr.cues.map((c, i) => (i >= late ? c + K : c)),
    },
    ctx = new OfflineAudioContext(2, Math.ceil(LONG * 44100), 44100);
  score(ctx, ctx.destination, long);
  const a = await ctx.startRendering(),
    L = a.getChannelData(0),
    v = new Int16Array(L.length);
  for (let i = 0; i < v.length; i++) v[i] = Math.max(-1, Math.min(1, L[i])) * 32767;
  const u = new Uint8Array(v.buffer);
  let o = '';
  for (let i = 0; i < u.length; i += 32768) o += String.fromCharCode(...u.subarray(i, i + 32768));
  return btoa(o);
}, LONG + 4);
writeFileSync(TMP + 'music.raw', Buffer.from(wav, 'base64'));
writeFileSync(TMP + 'all.txt', parts.map(([f]) => `file '${f}'`).join('\n'));
const quiet = `volume='if(between(t,${t0.toFixed(2)},${t1.toFixed(2)}),0,if(between(t,${(t0 - 1).toFixed(2)},${t0.toFixed(2)}),(${t0.toFixed(2)}-t)*0.45,if(between(t,${t1.toFixed(2)},${(t1 + 1).toFixed(2)}),(t-${t1.toFixed(2)})*0.45,0.45)))':eval=frame`;
ff(
  ...['-f', 'concat', '-safe', '0', '-i', 'all.txt', '-f', 's16le', '-ar', 44100, '-ac', 1, '-i', 'music.raw', '-i', 'trailer.bin'],
  '-filter_complex',
  `[1:a]${quiet},aresample=48000,pan=stereo|c0=c0|c1=c0[m];[2:a]aresample=48000,adelay=${Math.round(t0 * 1000)}:all=1[t];[m][t]amix=inputs=2:duration=first:normalize=0,afade=t=out:st=${(LONG - 1.5).toFixed(2)}:d=1.5,loudnorm=I=-18:TP=-1.5:LRA=11,aresample=48000[a]`,
  ...['-map', '0:v', '-map', '[a]', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '192k', '-movflags', '+faststart', '-shortest', OUT + 'demo.mp4'],
);
await b.close();
let t = 0;
for (const [f, d] of parts) {
  console.log(`${Math.floor(t / 60)}:${(t % 60).toFixed(1).padStart(4, '0')}  ${f}  ${d.toFixed(1)} s`);
  t += d;
}
rmSync(TMP, { recursive: true, force: true });
if (t > 178) console.log('TOO LONG: the limit is 3 minutes');
process.exit(0);
