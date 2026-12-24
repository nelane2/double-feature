// Tiny static server for local work. Usage: node tools/server.mjs [port]
import http from 'node:http';
import { readFile } from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const root = path.join(path.dirname(fileURLToPath(import.meta.url)), '..'),
  M = {
    html: 'text/html; charset=utf-8',
    js: 'text/javascript',
    mjs: 'text/javascript',
    css: 'text/css',
    json: 'application/json',
    wasm: 'application/wasm',
    jpg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
    woff2: 'font/woff2',
    svg: 'image/svg+xml',
  };
export const serve = (port = 0, base = 'web') =>
  new Promise(ok => {
    const s = http
      .createServer(async (q, r) => {
        const u = decodeURIComponent(new URL(q.url, 'http://x').pathname),
          dir = u.startsWith('/tests/') ? root : path.join(root, base),
          f = path.join(dir, u.endsWith('/') ? u + 'index.html' : u);
        if (!f.startsWith(root)) {
          r.writeHead(403);
          return r.end();
        }
        try {
          const b = await readFile(f);
          r.writeHead(200, {
            'content-type': M[f.split('.').pop()] || 'application/octet-stream',
            'cache-control': 'no-store',
            'cross-origin-opener-policy': 'same-origin',
            'cross-origin-embedder-policy': 'require-corp',
            'x-content-type-options': 'nosniff',
          });
          r.end(b);
        } catch {
          r.writeHead(404);
          r.end('not found');
        }
      })
      .listen(port, '127.0.0.1', () => ok({ port: s.address().port, close: () => s.close() }));
  });
if (process.argv[1] && path.resolve(process.argv[1]) === fileURLToPath(import.meta.url))
  serve(+process.argv[2] || 8420).then(s => console.log('http://localhost:' + s.port));
