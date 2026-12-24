// PetCut in the browser: photo in, cut-out + species + fingerprint + appeal score out. Nothing is uploaded.
const S = 320,
  MEAN = [0.485, 0.456, 0.406],
  STD = [0.229, 0.224, 0.225];
export const GATE = { none: 0.5, minArea: 0.035, dup: 0.9 }; // replaced by validated thresholds from models/petcut.json
let session = null,
  finder = null,
  loading = null,
  ort = null;

async function bytes(url, tick, signal) {
  const r = await fetch(url, { signal });
  if (!r.ok) throw new Error('Could not load ' + url);
  const total = +r.headers.get('content-length') || 0,
    rd = r.body.getReader(),
    parts = [];
  let n = 0;
  for (;;) {
    const { done, value } = await rd.read();
    if (done) break;
    parts.push(value);
    n += value.length;
    tick?.(n, total);
  }
  const out = new Uint8Array(n);
  let o = 0;
  for (const p of parts) {
    out.set(p, o);
    o += p.length;
  }
  return out;
}
const TOTAL = 22.5; // MB: runtime 14.8 + PetCut 7.0 + head finder 0.6
/** Loads runtime and both networks once. onprogress gets megabytes received and expected. */
export function load(onprogress) {
  return (loading ??= (async () => {
    let a = 0,
      b = 0,
      c = 0;
    const stop = new AbortController(),
      say = () => stop.signal.aborted || onprogress?.((a + b + c) / 1e6, TOTAL);
    const base = new URL('..', import.meta.url).href;
    const [m, wasm, net, headnet, th] = await Promise.all([
      import('../vendor/ort.wasm.min.mjs'),
      bytes(
        base + 'vendor/ort-wasm-simd-threaded.wasm',
        n => {
          a = n;
          say();
        },
        stop.signal,
      ),
      bytes(
        base + 'models/petcut.onnx',
        n => {
          b = n;
          say();
        },
        stop.signal,
      ),
      bytes(
        base + 'models/head.onnx',
        n => {
          c = n;
          say();
        },
        stop.signal,
      ),
      fetch(base + 'models/petcut.json').then(r => r.json()),
    ]).catch(e => {
      stop.abort();
      console.warn('Photo model:', e.message);
      throw new Error('The photo model did not download. Check your connection, then choose the photo again.');
    });
    ort = m.default?.InferenceSession ? m.default : m;
    Object.assign(GATE, th);
    ort.env.wasm.wasmBinary = wasm.buffer;
    ort.env.wasm.wasmPaths = base + 'vendor/';
    ort.env.wasm.numThreads = self.crossOriginIsolated ? Math.min(4, navigator.hardwareConcurrency || 1) : 1;
    session = await ort.InferenceSession.create(net, { executionProviders: ['wasm'] });
    finder = await ort.InferenceSession.create(headnet, { executionProviders: ['wasm'] });
    return session;
  })().catch(e => {
    loading = null;
    throw e;
  }));
}
const canvas = (w, h) => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
};
const ctx = c => {
  const g = c.getContext('2d', { willReadFrequently: true });
  g.imageSmoothingQuality = 'high';
  return g;
};

export async function readPhoto(file) {
  if (file.size > 40e6) throw new Error('That file is over 40 MB. Please pick a smaller photo.');
  let bmp;
  try {
    bmp = await createImageBitmap(file);
  } catch {
    throw new Error('This browser cannot open that file. Please use a JPG, PNG or WebP photo.');
  }
  if (Math.min(bmp.width, bmp.height) < 120) throw new Error('That photo is too small. Please use one at least 120 pixels wide.');
  const k = Math.min(1, 1400 / Math.max(bmp.width, bmp.height)),
    c = canvas(bmp.width * k, bmp.height * k);
  ctx(c).drawImage(bmp, 0, 0, c.width, c.height);
  bmp.close();
  return c;
}

/** Keeps the largest blob and any other at least 30% of its size; drops specks. */
function mainBlobs(m, w, h) {
  const id = new Int32Array(w * h),
    size = [0],
    st = new Int32Array(w * h);
  for (let i = 0; i < w * h; i++)
    if (m[i] > 0.5 && !id[i]) {
      const k = size.length;
      let n = 0,
        p = 0;
      st[p++] = i;
      id[i] = k;
      while (p) {
        const j = st[--p];
        n++;
        const x = j % w;
        for (const q of [x ? j - 1 : -1, x < w - 1 ? j + 1 : -1, j - w, j + w])
          if (q >= 0 && q < w * h && !id[q] && m[q] > 0.5) {
            id[q] = k;
            st[p++] = q;
          }
      }
      size.push(n);
    }
  const big = Math.max(...size),
    keep = new Uint8Array(w * h);
  for (let i = 0; i < w * h; i++) if (id[i] && size[id[i]] >= big * 0.3) keep[i] = 1;
  const out = new Float32Array(w * h),
    R = 3; // soft edge pixels survive only next to a kept blob
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++) {
      const i = y * w + x;
      if (!(m[i] > 0.02)) continue;
      let ok = keep[i];
      for (let v = Math.max(0, y - R); !ok && v <= Math.min(h - 1, y + R); v++)
        for (let u = Math.max(0, x - R); u <= Math.min(w - 1, x + R); u++)
          if (keep[v * w + u]) {
            ok = 1;
            break;
          }
      if (ok) out[i] = m[i];
    }
  return { m: out, area: big / (w * h), many: size.slice(1).filter(n => n >= big * 0.3).length > 1 };
}
/** The training outlines leave collars, harnesses and tags out, so the network cuts see-through strips and holes there. Candidates are thin gaps
    with solid pet above and below, and enclosed holes. `realGap` decides which of them really show the background (between legs, under a tail). */
function collars(m, w, h, d, tap) {
  let y0 = h,
    y1 = 0,
    n = 0;
  for (let i = 0; i < w * h; i++)
    if (m[i] > 0.5) {
      const y = (i / w) | 0;
      if (y < y0) y0 = y;
      y1 = y;
      n++;
    }
  if (!n) return m;
  const tall = y1 - y0 + 1,
    max = Math.max(2, Math.round(tall * 0.12)),
    add = new Uint8Array(w * h),
    o = Float32Array.from(m),
    near = (i, out) => {
      const x = i % w,
        y = (i / w) | 0;
      for (const q of [x ? i - 1 : -1, x < w - 1 ? i + 1 : -1, i - w, i + w]) if (q >= 0 && q < w * h) out(q);
    };
  for (let x = 0; x < w; x++) {
    let run = 0,
      gap = 0,
      above = 0;
    for (let y = y0; y <= y1 + 1; y++) {
      if (y <= y1 && m[y * w + x] > 0.5) {
        if (gap && gap <= max && above >= gap * 1.5) {
          let below = 0;
          while (y + below <= y1 && m[(y + below) * w + x] > 0.5) below++;
          if (below >= gap * 1.5) for (let k = 1; k <= gap; k++) add[(y - k) * w + x] = 1;
        }
        gap = 0;
        run++;
      } else {
        if (run) {
          above = run;
          run = 0;
        }
        if (above) gap++;
      }
    }
  }
  const seen = new Uint8Array(w * h),
    out = new Float32Array(w * h),
    open = i => m[i] <= 0.5 && !add[i];
  for (let s = 0; s < w * h; s++)
    if (!seen[s] && open(s)) {
      const c = [s],
        st = [s];
      seen[s] = 1;
      let edge = false;
      while (st.length) {
        const j = st.pop(),
          x = j % w,
          y = (j / w) | 0;
        if (!x || !y || x === w - 1 || y === h - 1) edge = true;
        near(j, q => {
          if (!seen[q] && open(q)) {
            seen[q] = 1;
            c.push(q);
            st.push(q);
          }
        });
      }
      if (edge) for (const j of c) out[j] = 1;
      else if (c.length < n * 0.15) for (const j of c) add[j] = 1;
    }
  // average colour of true background and of solid pet near a spot, and how much the background varies there
  const around = (pick, R) => {
    const mean = f => {
        const a = new Float32Array(w * h);
        for (let i = 0; i < w * h; i++) if (pick(i)) a[i] = f(i);
        return box(a, w, h, R);
      },
      ch = [0, 1, 2].map(k => mean(i => d[i * 4 + k])),
      sq = mean(i => d[i * 4] ** 2 + d[i * 4 + 1] ** 2 + d[i * 4 + 2] ** 2),
      N = mean(() => 1);
    return i => (N[i] < 0.004 ? null : [ch[0][i] / N[i], ch[1][i] / N[i], ch[2][i] / N[i], sq[i] / N[i]]);
  };
  const sky = i => out[i] && m[i] < 0.05,
    bg = [18, 45, 110].map(R => around(sky, R)),
    pet = around(i => m[i] > 0.95, 14),
    done = new Uint8Array(w * h);
  for (let s = 0; s < w * h; s++)
    if (add[s] && !done[s]) {
      const c = [s],
        st = [s];
      done[s] = 1;
      while (st.length)
        near(st.pop(), q => {
          if (add[q] && !done[q]) {
            done[q] = 1;
            c.push(q);
            st.push(q);
          }
        });
      const col = [0, 0, 0],
        B = [0, 0, 0, 0],
        P = [0, 0, 0, 0];
      let nb = 0,
        np = 0,
        p = 0,
        rim = 0,
        touch = 0,
        X0 = w,
        X1 = 0,
        Y0 = h,
        Y1 = 0,
        cy = 0;
      for (const i of c) {
        const x = i % w,
          y = (i / w) | 0;
        cy += y;
        if (x < X0) X0 = x;
        if (x > X1) X1 = x;
        if (y < Y0) Y0 = y;
        if (y > Y1) Y1 = y;
        for (let k = 0; k < 3; k++) col[k] += d[i * 4 + k] / c.length;
        p += m[i] / c.length;
        const b = bg[0](i) || bg[1](i) || bg[2](i),
          f = pet(i);
        if (b) {
          nb++;
          for (let k = 0; k < 4; k++) B[k] += b[k];
        }
        if (f) {
          np++;
          for (let k = 0; k < 4; k++) P[k] += f[k];
        }
        near(i, q => {
          if (!add[q]) {
            rim++;
            if (out[q]) touch++;
          }
        });
      }
      const dist = (V, N) => (N ? Math.hypot(...col.map((v, k) => v - V[k] / N)) : 999),
        sd = nb ? Math.sqrt(Math.max(0, B[3] / nb - (B[0] / nb) ** 2 - (B[1] / nb) ** 2 - (B[2] / nb) ** 2)) : 0;
      const f = {
          bg: dist(B, nb),
          sd,
          pet: dist(P, np),
          p,
          touch: touch / Math.max(1, rim),
          size: c.length / n,
          y: (cy / c.length - y0) / tall,
          wide: (X1 - X0 + 1) / (Y1 - Y0 + 1),
        },
        gap = realGap(f);
      tap?.({ ...f, gap, box: [X0, Y0, X1, Y1] });
      if (gap) continue;
      for (const j of c) {
        const x = j % w,
          y = (j / w) | 0;
        for (let v = Math.max(0, y - 2); v <= Math.min(h - 1, y + 2); v++)
          for (let u = Math.max(0, x - 2); u <= Math.min(w - 1, x + 2); u++) if ((v === y && u === x) || m[v * w + u] > 0.15) o[v * w + u] = 1;
      }
    }
  // well inside the outline the pet is solid: no half-transparent patches where the network was unsure
  const body = new Float32Array(w * h);
  for (let i = 0; i < w * h; i++) body[i] = o[i] > 0.5 ? 1 : 0;
  const deep = box(body, w, h, 4);
  for (let i = 0; i < w * h; i++) if (deep[i] > 0.999) o[i] = 1;
  return o;
}
/** Chosen on 414 regions from training photos, labelled by eye (ml/gap_labels.py): fills 93% of collars, keeps 82% of real gaps.
    Real gaps are mostly tall slivers that touch the outside; enclosed ones must closely match the background. */
const realGap = f => (f.touch > 0.2 ? (f.wide < 0.4 && f.bg < 150) || (f.bg < 60 && f.p < 0.46) : f.bg < 32 && f.bg < f.pet * 0.4);
function box(a, w, h, r) {
  // mean filter, O(1) per pixel
  const t = new Float32Array(w * h),
    o = new Float32Array(w * h);
  for (let y = 0; y < h; y++) {
    let s = 0,
      n = 0;
    for (let x = -r; x < w; x++) {
      if (x + r < w) {
        s += a[y * w + x + r];
        n++;
      }
      if (x - r - 1 >= 0) {
        s -= a[y * w + x - r - 1];
        n--;
      }
      if (x >= 0) t[y * w + x] = s / n;
    }
  }
  for (let x = 0; x < w; x++) {
    let s = 0,
      n = 0;
    for (let y = -r; y < h; y++) {
      if (y + r < h) {
        s += t[(y + r) * w + x];
        n++;
      }
      if (y - r - 1 >= 0) {
        s -= t[(y - r - 1) * w + x];
        n--;
      }
      if (y >= 0) o[y * w + x] = s / n;
    }
  }
  return o;
}
/** Fast guided filter: the 320 px mask follows the edges of the full-size photo. */
function alpha(photo, m, w, h) {
  const lo = canvas(w, h);
  ctx(lo).drawImage(photo, 0, 0, w, h);
  const d = ctx(lo).getImageData(0, 0, w, h).data,
    n = w * h,
    I = new Float32Array(n),
    II = new Float32Array(n),
    Ip = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    I[i] = (0.3 * d[i * 4] + 0.59 * d[i * 4 + 1] + 0.11 * d[i * 4 + 2]) / 255;
    II[i] = I[i] * I[i];
    Ip[i] = I[i] * m[i];
  }
  const r = 3,
    mI = box(I, w, h, r),
    mp = box(m, w, h, r),
    mII = box(II, w, h, r),
    mIp = box(Ip, w, h, r),
    a = new Float32Array(n),
    b = new Float32Array(n);
  for (let i = 0; i < n; i++) {
    a[i] = (mIp[i] - mI[i] * mp[i]) / (mII[i] - mI[i] * mI[i] + 2e-3);
    b[i] = mp[i] - a[i] * mI[i];
  }
  // colour of solid pet and of clear background near each spot, to take leftover background out of the edge
  const near = (pick, R) => {
    const N = box(Float32Array.from(m, pick), w, h, R),
      ch = [0, 1, 2].map(k =>
        box(
          Float32Array.from(m, (v, i) => pick(v, i) * d[i * 4 + k]),
          w,
          h,
          R,
        ),
      );
    return [N, ch];
  };
  const inside = box(
      Float32Array.from(m, v => (v > 0.97 ? 1 : 0)),
      w,
      h,
      1,
    ),
    [FN, F] = near((v, i) => (inside[i] > 0.99 ? 1 : 0), 6),
    [GN, G] = near(v => (v < 0.03 ? 1 : 0), 6);
  const A = box(a, w, h, r),
    B = box(b, w, h, r),
    W = photo.width,
    H = photo.height,
    out = canvas(W, H),
    g = ctx(out);
  g.drawImage(photo, 0, 0);
  const im = g.getImageData(0, 0, W, H),
    q = im.data;
  for (let y = 0; y < H; y++) {
    const v = Math.min(h - 1, Math.max(0, ((y + 0.5) * h) / H - 0.5)),
      y0 = v | 0,
      y1 = Math.min(h - 1, y0 + 1),
      fy = v - y0;
    for (let x = 0; x < W; x++) {
      const u = Math.min(w - 1, Math.max(0, ((x + 0.5) * w) / W - 0.5)),
        x0 = u | 0,
        x1 = Math.min(w - 1, x0 + 1),
        fx = u - x0,
        s = z => (z[y0 * w + x0] * (1 - fx) + z[y0 * w + x1] * fx) * (1 - fy) + (z[y1 * w + x0] * (1 - fx) + z[y1 * w + x1] * fx) * fy;
      const i = (y * W + x) * 4,
        hard = s(m),
        I = (0.3 * q[i] + 0.59 * q[i + 1] + 0.11 * q[i + 2]) / 255;
      let p = hard > 0.97 ? 1 : hard < 0.03 ? 0 : s(A) * I + s(B);
      p = Math.min(1, Math.max(0, (p - 0.42) / 0.34));
      p = p * p * (3 - 2 * p);
      const j = Math.round(v) * w + Math.round(u);
      if (p > 0.01 && FN[j] > 0.02 && GN[j] > 0.02) {
        // an edge: where does this colour sit between background (0) and pet (1)?
        let dot = 0,
          len = 0;
        const f = [],
          z = [];
        for (let k = 0; k < 3; k++) {
          f[k] = F[k][j] / FN[j];
          z[k] = G[k][j] / GN[j];
          dot += (q[i + k] - z[k]) * (f[k] - z[k]);
          len += (f[k] - z[k]) ** 2;
        }
        const t = dot / len,
          off = Math.hypot(...z.map((c, k) => q[i + k] - c));
        if (len > 3600 && t < 0.5 && off < 60) {
          const keep = Math.max(0, t * 2);
          p *= keep;
          for (let k = 0; k < 3; k++) q[i + k] += (1 - keep) * (f[k] - z[k]);
        }
      }
      q[i + 3] = 255 * p;
    }
  }
  g.putImageData(im, 0, 0);
  return out;
}
function trim(c) {
  const w = c.width,
    h = c.height,
    d = ctx(c).getImageData(0, 0, w, h).data;
  let x0 = w,
    y0 = h,
    x1 = 0,
    y1 = 0,
    low = 0,
    top = 0;
  for (let y = 0; y < h; y++)
    for (let x = 0; x < w; x++)
      if (d[(y * w + x) * 4 + 3] > 40) {
        if (x < x0) x0 = x;
        if (x > x1) x1 = x;
        if (y < y0) y0 = y;
        if (y > y1) y1 = y;
        if (y >= h - 4) low++;
        if (y < 3) top++;
      }
  if (x1 <= x0 || y1 <= y0) return null;
  const side = x => {
      let n = 0;
      for (let y = 0; y < h; y++) if (d[(y * w + x) * 4 + 3] > 40) n++;
      return n;
    },
    o = canvas(x1 - x0 + 1, y1 - y0 + 1),
    g = ctx(o);
  g.drawImage(c, -x0, -y0);
  g.globalCompositeOperation = 'destination-out'; // photo cropped the pet at the side: fade instead of a hard wall
  for (const [on, a, b] of [
    [x0 < 3, 0, 1],
    [x1 > w - 4, o.width, -1],
  ])
    if (on) {
      const f = o.width * 0.07,
        q = g.createLinearGradient(a, 0, a + b * f, 0);
      q.addColorStop(0, '#000');
      q.addColorStop(1, 'transparent');
      g.fillStyle = q;
      g.fillRect(b > 0 ? 0 : o.width - f, 0, f, o.height);
    }
  if (top > w * 0.06) {
    const f = o.height * 0.06,
      q = g.createLinearGradient(0, 0, 0, f);
    q.addColorStop(0, '#000');
    q.addColorStop(1, 'transparent');
    g.fillStyle = q;
    g.fillRect(0, 0, o.width, f);
  }
  return { cut: o, at: [x0, y0], cutBottom: low > w * 0.06, cutL: x0 < 3 && side(0) > h * 0.06, cutR: x1 > w - 4 && side(w - 1) > h * 0.06 };
}

/** Head box of a cut-out as fractions of its size: centre x, y and w, h. Mean of the picture and its mirror image. */
async function findHead(cut) {
  const n = 96,
    c = canvas(n, n),
    g = ctx(c);
  g.drawImage(cut, 0, 0, n, n);
  const d = g.getImageData(0, 0, n, n).data,
    x = new Float32Array(8 * n * n);
  for (let i = 0; i < n * n; i++) {
    const a = d[i * 4 + 3] / 255,
      m = i - (i % n) + n - 1 - (i % n);
    for (let k = 0; k < 4; k++) {
      const v = k < 3 ? (d[i * 4 + k] / 255) * a : a;
      x[k * n * n + i] = v;
      x[(k + 4) * n * n + m] = v;
    }
  }
  const o = (await finder.run({ x: new ort.Tensor('float32', x, [2, 4, n, n]) })).head.data,
    r = v => +v.toFixed(3);
  return { x: r((o[0] + 1 - o[4]) / 2), y: r((o[1] + o[5]) / 2), w: r((o[2] + o[6]) / 2), h: r((o[3] + o[7]) / 2) };
}

/** photo: canvas. Returns {ok, reason?, cut, cutBottom, head, species, conf, emb, appeal, ms}. appeal: likely attention for the whole photo, 0 to 100 (ml/train_appeal.py). */
export async function analyse(photo, tap) {
  await load();
  const t0 = performance.now(),
    W = photo.width,
    H = photo.height,
    k = S / Math.max(W, H),
    w = Math.round(W * k),
    h = Math.round(H * k),
    ox = (S - w) >> 1,
    oy = (S - h) >> 1;
  const c = canvas(S, S),
    g = ctx(c);
  g.fillStyle = 'rgb(124,116,104)';
  g.fillRect(0, 0, S, S);
  g.drawImage(photo, ox, oy, w, h);
  const d = g.getImageData(0, 0, S, S).data,
    x = new Float32Array(3 * S * S);
  for (let i = 0; i < S * S; i++) for (let j = 0; j < 3; j++) x[j * S * S + i] = (d[i * 4 + j] / 255 - MEAN[j]) / STD[j];
  const r = await session.run({ x: new ort.Tensor('float32', x, [1, 3, S, S]) }),
    sp = r.species.data,
    emb = Array.from(r.emb.data),
    M = r.mask.data,
    m = new Float32Array(w * h);
  for (let y = 0; y < h; y++) for (let q = 0; q < w; q++) m[y * w + q] = M[(y + oy) * S + q + ox];
  const ms = performance.now() - t0,
    base = {
      species: sp[0] >= sp[1] ? 'cat' : 'dog',
      conf: Math.max(sp[0], sp[1]) / (sp[0] + sp[1]),
      none: sp[2],
      emb,
      appeal: Math.min(100, Math.max(0, r.appeal.data[0])),
      ms,
    };
  if (sp[2] > GATE.none)
    return { ...base, ok: false, reason: 'We could not find a cat or dog in this photo. Try one where your pet fills most of the picture.' };
  const lo = canvas(w, h);
  ctx(lo).drawImage(photo, 0, 0, w, h);
  const rgb = ctx(lo).getImageData(0, 0, w, h).data;
  const { m: mm, area, many } = mainBlobs(collars(m, w, h, rgb, tap), w, h);
  if (area < GATE.minArea) return { ...base, ok: false, reason: 'Your pet is very small in this photo. Try a closer one.' };
  const t = trim(alpha(photo, mm, w, h));
  if (!t) return { ...base, ok: false, reason: 'We could not separate your pet from the background. Try a photo with a plainer background.' };
  return { ...base, ok: true, area, many, ...t, head: await findHead(t.cut), ms: performance.now() - t0 };
}
export const cosine = (a, b) => {
  let s = 0;
  for (let i = 0; i < a.length; i++) s += a[i] * b[i];
  return s;
};
