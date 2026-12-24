// Opens the film page next to the site's own files.
import { createRequire } from 'node:module';
import { readFileSync, existsSync } from 'node:fs';
import { homedir } from 'node:os';
import { fileURLToPath } from 'node:url';
import { serve } from '../server.mjs';
export const DATA = (process.env.DF_DATA || homedir() + '/.cache/double-feature').replaceAll('\\', '/').replace(/\/*$/, '/');
const { chromium } = createRequire(DATA + 'npm/')('playwright-core'), HERE = fileURLToPath(new URL('.', import.meta.url));
const TYPE = { js: 'text/javascript', html: 'text/html', png: 'image/png', jpg: 'image/jpeg', json: 'application/json' };
export async function host(out) {
  const s = await serve(), b = await chromium.launch({ channel: 'msedge', headless: true, args: ['--enable-gpu', '--ignore-gpu-blocklist'] });
  const page = async () => {
    const p = await (await b.newContext({ viewport: { width: 1920, height: 1080 } })).newPage();
    p.on('pageerror', e => console.log('PAGE ERROR', e.stack || e.message));
    p.on('console', m => ['error', 'warning'].includes(m.type()) && !/onnx|GPU|WebGPU/i.test(m.text()) && console.log('console', m.text()));
    const from = (glob, dir) => p.route(glob, r => {
      const f = dir + new URL(r.request().url()).pathname.split('/').pop();
      if (!existsSync(f)) return r.fulfill({ status: 404, body: '' });
      return r.fulfill({ body: readFileSync(f), headers: { 'content-type': TYPE[f.split('.').pop()], 'cross-origin-embedder-policy': 'require-corp', 'cross-origin-opener-policy': 'same-origin' } });
    });
    await from('**/film/*', HERE);
    await from('**/film.html', HERE); // at the root, so that the site's own relative addresses work
    await from('**/photos/*', DATA + 'pets/images/');
    await from('**/ui/*', out + 'ui/');
    await from('**/cam/*', out + 'cam/');
    await p.goto(`http://localhost:${s.port}/film.html`);
    return p;
  };
  return { page, close: () => b.close() };
}
