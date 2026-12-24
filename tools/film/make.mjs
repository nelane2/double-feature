// Makes the contest film. node tools/film/make.mjs <folder> [first bar] [last bar]
// 1. node tools/film/shots.mjs <folder> <public address>   sharp pictures of the site
// 2. node tools/film/footage.mjs <folder> <public address> the site being used, recorded with its real clicks
// 3. put the song and the effects in <folder>/snd (licensed from Epidemic Sound, so they are not in this repository)
// 4. optional: python tools/film/voice.py <kokoro files> <folder>/voice   the narrator
// 5. this file: draws every frame, mixes the sound, writes film.mp4
import { execFileSync, spawn } from 'node:child_process';
import { host, DATA } from './host.mjs';
import { fileURLToPath } from 'node:url';
const OUT = process.argv[2].replaceAll('\\', '/').replace(/\/*$/, '/'),
  FPS = 60,
  WORKERS = 4,
  h = await host(OUT),
  t0 = Date.now(),
  pages = await Promise.all(Array.from({ length: WORKERS }, () => h.page()));
const [END, BAR] = (await Promise.all(pages.map(p => p.evaluate(async () => {
  const F = (window.F = await import('/film/film.js'));
  await F.init();
  window.cv = Object.assign(document.createElement('canvas'), { width: 1920, height: 1080 });
  window.G = cv.getContext('2d');
  window.shot = async i => {
    F.render(G, i / 60);
    while (F.missing.size) await F.fetchMissing(), F.render(G, i / 60);
    const b = await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.96)), u = new Uint8Array(await b.arrayBuffer());
    let o = '';
    for (let k = 0; k < u.length; k += 32768) o += String.fromCharCode(...u.subarray(k, k + 32768));
    return btoa(o);
  };
  return [F.END, F.BAR];
}))))[0];
const A = Math.round((+process.argv[3] || 0) * BAR * FPS), Z = process.argv[4] ? Math.round(+process.argv[4] * BAR * FPS) : Math.round(END * FPS);
const ff = spawn('ffmpeg', ['-y', '-v', 'error', '-f', 'image2pipe', '-c:v', 'mjpeg', '-framerate', FPS, '-i', '-', '-vf', 'scale=out_range=tv:out_color_matrix=bt709,format=yuv420p', '-c:v', 'libx264', '-preset', 'medium', '-crf', '17', '-threads', '8',
  '-color_range', 'tv', '-colorspace', 'bt709', '-color_primaries', 'bt709', '-color_trc', 'bt709', OUT + 'picture.mp4'], { stdio: ['pipe', 'inherit', 'inherit'] });
const done = new Promise(r => ff.on('close', r)), B = 12, ready = new Map();
let next = A, out = A;
const drain = async () => {
  while (ready.has(out)) {
    const b = ready.get(out);
    ready.delete(out);
    out += B;
    for (const f of b) if (!ff.stdin.write(f)) await new Promise(r => ff.stdin.once('drain', r));
  }
};
let chain = Promise.resolve();
await Promise.all(pages.map(async p => {
  while (next < Z) {
    const a = next;
    next += B;
    while (a - out > 400) await new Promise(r => setTimeout(r, 50)); // do not fill the memory
    const f = await p.evaluate(async ([a, n]) => { const o = []; for (let i = 0; i < n; i++) o.push(await shot(a + i)); return o; }, [a, Math.min(B, Z - a)]);
    ready.set(a, f.map(x => Buffer.from(x, 'base64')));
    await (chain = chain.then(drain));
  }
}));
await chain;
ff.stdin.end();
await done;
await h.close();
console.log('picture', Z - A, 'frames', ((Date.now() - t0) / 1000).toFixed(0), 's');
if (!process.argv[3]) {
  execFileSync(DATA + 'venv/Scripts/python.exe', [fileURLToPath(new URL('sound.py', import.meta.url)), OUT, OUT + 'sound.wav', END.toFixed(3)], { stdio: 'inherit' });
  execFileSync('ffmpeg', ['-y', '-v', 'error', '-i', OUT + 'picture.mp4', '-i', OUT + 'sound.wav', '-c:v', 'copy', '-c:a', 'aac', '-b:a', '256k', '-movflags', '+faststart', '-shortest', OUT + 'film.mp4'], { stdio: 'inherit' });
}
process.exit(0);
