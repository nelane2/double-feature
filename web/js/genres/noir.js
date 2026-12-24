// Detective noir: a wet night in George Town, printed in two inks. Blue-black, bone paper, and one red that means trouble.
import { tr } from '../i18n.js';
import { W, H, noise, seg, ease, lerp, clamp, cropHead } from '../engine.js';
const C = {
    ink: '#0a0f20',
    ink2: '#121a33',
    deep: '#1a2647',
    slate: '#2b3d68',
    steel: '#4d6596',
    mist: '#8ea3c8',
    bone: '#f1e7d0',
    red: '#dc2a1b',
    redInk: '#7c1518',
  },
  F = 'Special Elite';
const bone = a => `rgba(241,231,208,${a})`,
  ink = a => `rgba(10,15,32,${a})`;
const poly = (g, p, col) => {
  g.fillStyle = col;
  g.beginPath();
  p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.closePath();
  g.fill();
};
const line = (g, p, col, w) => {
  g.strokeStyle = col;
  g.lineWidth = w;
  g.lineCap = g.lineJoin = 'round';
  g.beginPath();
  p.forEach(([x, y], i) => (i ? g.lineTo(x, y) : g.moveTo(x, y)));
  g.stroke();
};
const ramp = (g, x0, y0, x1, y1, ...s) => {
  const q = g.createLinearGradient(x0, y0, x1, y1);
  s.forEach((c, i) => q.addColorStop(i / (s.length - 1), c));
  return q;
};
const halo = (g, x, y, r, col, a) => {
  const q = g.createRadialGradient(x, y, 0, x, y, r);
  q.addColorStop(0, col);
  q.addColorStop(1, 'transparent');
  g.save();
  g.globalAlpha = a;
  g.fillStyle = q;
  g.fillRect(x - r, y - r, r * 2, r * 2);
  g.restore();
};
const rect = (g, x, y, w, h, col) => {
  g.fillStyle = col;
  g.fillRect(x, y, w, h);
};
/** Cheap-paper print grain: baked into every backdrop so flat ink never looks like flat vector. */
function grain(g, n = 5200) {
  for (let i = 0; i < n; i++) {
    const s = 1.5 + noise(i + 5) * 3;
    rect(g, noise(i) * W, noise(i + 9000) * H, s, s, i % 3 ? ink(0.2) : bone(0.07));
  }
}

// ---------- the cast, developed like a photograph ----------
/** One-off darkroom pass: drop stray specks, trim the halo, round off sides cropped by the photo, auto-expose, print in two inks. */
function develop(S, c) {
  const key = 'n.cast|' + c.id;
  if (S.cache.has(key)) return S.cache.get(key);
  const sc = Math.min(1, 720 / Math.max(c.cut.width, c.cut.height)),
    w = Math.round(c.cut.width * sc),
    h = Math.round(c.cut.height * sc),
    mk = (a, b) => {
      const e = document.createElement('canvas');
      e.width = a;
      e.height = b;
      return e;
    },
    cpu = { willReadFrequently: true },
    src = mk(w, h),
    a = mk(w, h),
    g = a.getContext('2d', cpu),
    r = Math.max(w, h) * 0.006;
  src.getContext('2d', cpu).drawImage(c.cut, 0, 0, w, h);
  g.drawImage(src, 0, 0);
  g.globalCompositeOperation = 'destination-in';
  for (let i = 0; i < 6; i++) g.drawImage(src, Math.cos(i * 1.047) * r, Math.min(0, Math.sin(i * 1.047) * r));
  g.globalCompositeOperation = 'source-over';
  const im = g.getImageData(0, 0, w, h),
    d = im.data,
    id = new Int32Array(w * h),
    st = new Int32Array(w * h);
  let best = 0,
    size = 0,
    n = 0;
  for (let s = 0; s < id.length; s++) {
    if (id[s] || d[s * 4 + 3] < 90) continue;
    let k = 0,
      m = 0;
    st[k++] = s;
    id[s] = ++n;
    while (k) {
      const p = st[--k],
        x = p % w;
      m++;
      for (const q of [x ? p - 1 : -1, x < w - 1 ? p + 1 : -1, p - w, p + w])
        if (q >= 0 && q < id.length && !id[q] && d[q * 4 + 3] >= 90) {
          id[q] = n;
          st[k++] = q;
        }
    }
    if (m > size) {
      size = m;
      best = n;
    }
  }
  let x0 = w,
    x1 = 0,
    y0 = h,
    y1 = 0;
  const hist = new Uint32Array(256),
    lum = p => d[p] * 0.3 + d[p + 1] * 0.59 + d[p + 2] * 0.11;
  for (let p = 0; p < id.length; p++) {
    if (id[p] && id[p] !== best) d[p * 4 + 3] = 0;
    if (id[p] !== best) continue;
    const x = p % w,
      y = (p - x) / w;
    x0 = Math.min(x0, x);
    x1 = Math.max(x1, x);
    y0 = Math.min(y0, y);
    y1 = Math.max(y1, y);
    hist[lum(p * 4) | 0]++;
  }
  if (!size) {
    x0 = y0 = 0;
    x1 = w - 1;
    y1 = h - 1;
    size = 1;
  }
  // sides where the photo itself cropped the animal: give it a shoulder instead of a ruler-straight edge
  const cw = x1 - x0 + 1,
    ch = y1 - y0 + 1,
    side = {},
    solid = (x, y) => d[(y * w + x) * 4 + 3] > 90;
  for (const [k, e, dir] of [
    ['l', x0, 1],
    ['r', x1, -1],
  ]) {
    const run = q => {
        let m = 0,
          top = 0;
        for (let y = y0; y <= y1; y++)
          if (solid(clamp(e + dir * q, 0, w - 1), y)) {
            if (!m) top = y;
            m++;
          }
        return [m, top];
      },
      [m, top] = run(Math.ceil(r) + 2),
      deep = run(Math.ceil(r + cw * 0.03))[0];
    if (m < ch * 0.12 || m < deep * 0.72) continue;
    side[k] = top;
    const reach = [],
      drop = (y1 - top) * 0.62;
    for (let q = 0; q < cw * 0.2; q++) {
      let y = Math.min(y1, top + 4);
      while (y > y0 && solid(e + dir * q, y - 1)) y--;
      if (q > r + 2 && y < top - ch * 0.1) break;
      reach.push(Math.max(y, y0));
    }
    reach.forEach((y, q) => {
      const u = 1 - q / reach.length,
        end = y + drop * (1 - Math.sqrt(1 - Math.min(0.998, u) ** 2)) + noise(q >> 1) * 2 * u;
      for (let v = y0; v <= y1; v++) if (v >= y - 2) d[(v * w + e + dir * q) * 4 + 3] *= clamp((v - end) / 2 + 0.5);
    });
  }
  const at = q => {
      let s = 0,
        i = 0;
      while (i < 255 && (s += hist[i]) < size * q) i++;
      return i;
    },
    lo = Math.min(at(0.02), 60),
    hi = Math.max(at(0.985), 112);
  const A = [13, 19, 40],
    B = [104, 126, 170],
    D = [250, 244, 230];
  for (let y = y0; y <= y1; y++)
    for (let x = x0; x <= x1; x++) {
      const p = (y * w + x) * 4;
      if (!d[p + 3]) continue;
      const L = lum(p);
      let v = clamp((L - lo) / (hi - lo)) ** 0.88;
      v = lerp(v, v * v * (3 - 2 * v), 0.55);
      for (let k = 0; k < 3; k++) d[p + k] = clamp((v < 0.5 ? lerp(A[k], B[k], v * 2) : lerp(B[k], D[k], v * 2 - 1)) + (d[p + k] - L) * 0.2, 0, 255);
    }
  const o = mk(cw, ch);
  o.getContext('2d').putImageData(im, -x0, -y0);
  const res = { id: c.id + '.noir', cut: o, side, head: cropHead(c, x0 / w, y0 / h, cw / w, ch / h) };
  S.cache.set(key, res);
  return res;
}
/** Every pet goes through here. Light always comes from the left; `near` is the frame edge the pet leans on, so photo crops hide there. */
function pet(g, S, c, o, near = -1) {
  const { mode = 'lit', turn, ...rest } = o;
  const k = develop(S, c),
    crop = k.side.r !== undefined && k.side.l === undefined ? 1 : k.side.l !== undefined && k.side.r === undefined ? -1 : 0,
    flip = crop && !turn ? crop !== near : turn ? S.face(k, near) : near > 0,
    m = flip ? 1 : -1;
  const look =
    mode === 'lit' ? { rim: ['#ffffff', 14 * m, -7] } : mode === 'dark' ? { tint: ['#26335c', 1], rim: ['#b9caee', 9 * m, -6] } : { flat: mode };
  return S.pet(g, k, { ...rest, ...look, flip });
}

/** Two pets side by side: shrink both rather than let one sit on the other's face. Returns placements for star and co. */
function duo(S, [ha, wa], [hb, wb], over, span) {
  const box = (c, h, w) => {
      const q = develop(S, c).cut,
        k = Math.min(h / q.height, w / q.width);
      return [q.width * k, q.height * k];
    },
    [A, B] = S.pair(develop(S, S.star), develop(S, S.co), { h: ha, w: wa }, { h: hb, w: wb }, 1.4),
    a = box(S.star, A.h, A.w),
    b = box(S.co, B.h, B.w),
    need = a[0] + b[0] - over * Math.min(a[0], b[0]),
    f = Math.min(1, span / need),
    half = (need * f) / 2;
  return {
    A: { x: W / 2 - half + (a[0] * f) / 2, h: a[1] * f, w: W * 2 },
    B: { x: W / 2 + half - (b[0] * f) / 2, h: b[1] * f, w: W * 2 },
    tall: Math.max(a[1], b[1]) * f,
  };
}

// ---------- captions: strips of typed paper ----------
const cut = (g, x, y, w, h, s, col) => {
  const j = i => (noise(s + i) - 0.5) * 9;
  poly(
    g,
    [
      [x + j(1), y + j(2)],
      [x + w * 0.4, y + j(3) * 0.5],
      [x + w + j(4), y + j(5)],
      [x + w + j(6), y + h + j(7)],
      [x + w * 0.6, y + h + j(8) * 0.5],
      [x + j(9), y + h + j(10)],
    ],
    col,
  );
};
/** Types a line onto paper strips. T is seconds since it started; text is complete within .7 s. */
function typed(g, str, y, T, { size = 78, w = 880, x = W / 2, col = C.ink, paper = C.bone, max = 3, seed = 1 } = {}) {
  if (T <= 0) return;
  g.save();
  g.textBaseline = 'middle';
  g.textAlign = 'left';
  if ('letterSpacing' in g) g.letterSpacing = '0px';
  const fits = (n, words) => {
    const L = [''];
    for (const q of words) {
      const t = L[L.length - 1] ? L[L.length - 1] + ' ' + q : q;
      if (g.measureText(t).width > n && L[L.length - 1]) L.push(q);
      else L[L.length - 1] = t;
    }
    return L;
  };
  const ok = (L, n) => L.every(l => g.measureText(l).width <= n),
    balance = (q, n) => {
      let L = fits(n, q);
      for (let m = n * 0.97; m > n * 0.3; m -= n * 0.03) {
        const t = fits(m, q);
        if (t.length > L.length || !ok(t, m)) break;
        L = t;
      }
      return L;
    }; // no orphans
  const set = k => {
      g.font = `${k}px "${F}"`;
      return k;
    },
    parts = str.split(/(?<=[^m][.!?]) /).map(q => q.split(' ')),
    words = str.split(' '),
    s0 = size;
  let L = null;
  for (; !L && size > s0 * 0.8; size *= 0.97) {
    set(size);
    const t = parts.flatMap(q => balance(q, w));
    if (t.length <= max && ok(t, w)) {
      L = t;
      break;
    }
  } // a sentence per strip if it stays big, so the punchline lands alone
  for (size = L ? size : s0; !L; size *= 0.95) {
    set(size);
    const t = balance(words, w);
    if ((t.length <= max && ok(t, w)) || size < 24) {
      L = t;
      break;
    }
  }
  const lh = size * 1.32;
  y = Math.max(y, 128 + (L.length * lh) / 2);
  const cps = Math.max(48, str.length / 0.7);
  let left = Math.floor(T * cps);
  L.forEach((l, i) => {
    if (left <= 0) return;
    const full = g.measureText(l).width,
      part = l.slice(0, left),
      pw = g.measureText(part).width,
      yy = y + (i - (L.length - 1) / 2) * lh;
    left -= l.length;
    g.save();
    g.translate(x, yy);
    g.rotate((noise(seed + i * 3) - 0.5) * 0.03);
    cut(g, -full / 2 - 30 + 9, -lh * 0.46 + 11, pw + 60, lh * 0.92, seed + i * 11, ink(0.55));
    cut(g, -full / 2 - 30, -lh * 0.46, pw + 60, lh * 0.92, seed + i * 11, paper);
    g.fillStyle = col;
    g.fillText(part, -full / 2, size * 0.07);
    g.restore();
  });
  g.restore();
}

// ---------- weather ----------
const RW = 1080,
  RH = 1920,
  streaks = (n, len, lw, a, s) => g => {
    g.lineCap = 'round';
    for (let i = 0; i < n; i++) {
      const x = noise(s + i) * RW,
        y = noise(s + i + 700) * RH,
        l = len * (0.6 + noise(s + i + 1400) * 0.8);
      g.strokeStyle = `rgba(206,220,246,${a * (0.4 + noise(s + i + 2100) * 0.6)})`;
      g.lineWidth = lw * (0.6 + noise(s + i + 90) * 0.7);
      for (const ox of [0, x - l * 0.16 < 0 ? RW : null])
        for (const oy of [0, y + l > RH ? -RH : null]) {
          if (ox === null || oy === null) continue;
          g.beginPath();
          g.moveTo(x + ox, y + oy);
          g.lineTo(x + ox - l * 0.16, y + oy + l);
          g.stroke();
        }
    }
  };
function rain(g, S, T, far = true, near = true) {
  const pass = (key, fn, v) => {
    const y = (T * v) % RH,
      x = -((T * v * 0.16) % RW),
      c = S.layer(key, fn, RW, RH);
    for (const ox of [0, RW]) for (const oy of [0, -RH]) if (x + ox < W && y + oy < H) g.drawImage(c, x + ox, y + oy, RW, RH);
  };
  if (far) pass('n.rain1', streaks(230, 70, 2.4, 0.42, 3), 2100);
  if (near) pass('n.rain2', streaks(60, 190, 4.2, 0.4, 41), 3300);
}
function splashes(g, T, y0, y1, n = 16) {
  g.lineWidth = 3;
  for (let i = 0; i < n; i++) {
    const u = (T * 1.9 + noise(i)) % 1,
      k = Math.floor(T * 1.9 + noise(i)),
      x = noise(i * 7 + k * 3) * W,
      y = lerp(y0, y1, noise(i * 5 + k));
    g.strokeStyle = bone(0.5 * (1 - u));
    g.beginPath();
    g.ellipse(x, y, 8 + 34 * u, 2 + 8 * u, 0, 0, 7);
    g.stroke();
  }
}

// ---------- George Town ----------
function shutter(g, x, y, w, h, col, slat) {
  rect(g, x, y, w, h, col);
  for (let yy = y + 12; yy < y + h - 10; yy += 15) rect(g, x + 9, yy, w - 18, 5, slat);
  rect(g, x, y + h * 0.5 - 6, w, 12, col);
  rect(g, x, y, 4, h, slat);
}
const arch = (g, cx, y, w, h) => {
  g.beginPath();
  g.moveTo(cx - w / 2, y + h);
  g.lineTo(cx - w / 2, y);
  g.arc(cx, y, w / 2, Math.PI, 0);
  g.lineTo(cx + w / 2, y + h);
  g.closePath();
};
function windowBay(g, cx, y, w, h, lit) {
  g.fillStyle = C.steel;
  arch(g, cx, y, w + 44, h + 16);
  g.fill();
  g.fillStyle = C.ink2;
  arch(g, cx, y, w, h);
  g.fill();
  rect(g, cx - w / 2 - 36, y + h, w + 72, 24, C.mist);
  rect(g, cx - w / 2 - 36, y + h + 24, w + 72, 10, C.ink);
  if (lit) {
    g.save();
    arch(g, cx, y, w, h);
    g.clip();
    g.fillStyle = ramp(g, 0, y - w / 2, 0, y + h, '#fffaf0', C.bone, '#c9b991');
    g.fillRect(cx - w, y - w, w * 2, h + w * 2);
    g.restore();
    shutter(g, cx - w / 2 - 92, y - 4, 88, h, C.slate, C.ink);
    shutter(g, cx + w / 2 + 4, y - 4, 88, h, C.deep, C.ink);
  } else {
    shutter(g, cx - w / 2, y, w / 2 - 3, h, C.slate, C.ink2);
    shutter(g, cx + w / 2 - w / 2 + 3, y, w / 2 - 3, h, C.deep, C.ink);
  }
  g.strokeStyle = lit ? C.ink2 : C.slate;
  g.lineWidth = 9;
  g.beginPath();
  g.moveTo(cx - w / 2, y);
  g.lineTo(cx + w / 2, y);
  for (const a of [0.25, 0.5, 0.75]) {
    g.moveTo(cx, y);
    g.lineTo(cx - (Math.cos(a * Math.PI) * w) / 2, y - (Math.sin(a * Math.PI) * w) / 2);
  }
  g.stroke();
}
function hang(g, x, y, w, word, bg, fg, lh = 92) {
  const h = word.length * lh + 34;
  line(
    g,
    [
      [x + w * 0.2, y - 34],
      [x + w * 0.2, y],
    ],
    C.ink,
    6,
  );
  line(
    g,
    [
      [x + w * 0.8, y - 34],
      [x + w * 0.8, y],
    ],
    C.ink,
    6,
  );
  line(
    g,
    [
      [x - 14, y - 36],
      [x + w + 60, y - 36],
    ],
    C.ink,
    9,
  );
  rect(g, x + 9, y + 9, w, h, ink(0.6));
  rect(g, x, y, w, h, bg);
  g.strokeStyle = fg;
  g.lineWidth = 4;
  g.strokeRect(x + 8, y + 8, w - 16, h - 16);
  g.fillStyle = fg;
  g.font = `${lh * 0.92}px "${F}"`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  [...word].forEach((l, i) => g.fillText(l, x + w / 2, y + 24 + (i + 0.5) * lh));
}
const WIN = { x: 520, y: 700, w: 270, h: 330 };
function town(g) {
  rect(g, 0, 0, W, H, ramp(g, 0, 0, 0, 1500, C.ink, C.deep, '#5b74a6', C.mist));
  for (let i = 0; i < 16; i++) {
    g.fillStyle = i % 2 ? ink(0.28) : 'rgba(142,163,200,.12)';
    g.beginPath();
    g.ellipse(noise(i) * W, 60 + noise(i + 4) * 560, 220 + noise(i + 8) * 260, 34 + noise(i + 2) * 46, -0.06, 0, 7);
    g.fill();
  }
  halo(g, 930, 1270, 460, C.bone, 0.75);
  // far end of the street, then both receding rows
  const row = (a, b, n, col, dk, lits) => {
    const k = (b[2] - b[1]) / (a[2] - a[1]),
      P = (u, v) => {
        const s = u / (u + (1 - u) * k);
        return [lerp(a[0], b[0], s), lerp(lerp(a[1], b[1], s), lerp(a[2], b[2], s), v)];
      };
    const quad = (u0, u1, v0, v1, c) => poly(g, [P(u0, v0), P(u1, v0), P(u1, v1), P(u0, v1)], c);
    quad(0, 1, 0, 1, col);
    for (let i = 0; i < n; i++) {
      const u = i / n,
        d = 1 / n;
      quad(u, u + d * 0.05, -0.02, 1, dk);
      quad(u, u + d, 0.4, 0.43, dk);
      quad(u, u + d, 0, 0.035, dk);
      for (const q of [0.16, 0.58]) quad(u + d * q, u + d * (q + 0.28), 0.13, 0.34, lits.includes(i * 2 + (q > 0.3)) ? C.bone : dk);
      quad(u + d * 0.14, u + d * 0.92, 0.55, 1, C.ink);
    }
  };
  for (let i = 0; i < 7; i++) rect(g, 850 + i * 24, 1190 - noise(i + 3) * 90, 26, 300, '#6d84b2');
  row([740, 380, 1600], [896, 1120, 1395], 5, C.slate, C.ink2, [3, 6]);
  row([1190, 40, 1720], [962, 1120, 1395], 5, C.deep, C.ink, [2, 5]);
  hang(g, 905, 1000, 62, 'UBAT', C.slate, C.bone, 50);
  hang(g, 912, 560, 116, 'KOPI', C.red, C.bone);
  // corner shophouse, square to camera
  poly(
    g,
    [
      [-80, 250],
      [650, 250],
      [790, 440],
      [-80, 440],
    ],
    C.ink2,
  );
  for (let x = -60; x < 790; x += 30)
    line(
      g,
      [
        [Math.min(x, 640), 256],
        [x + 14, 436],
      ],
      C.slate,
      5,
    );
  rect(g, -80, 238, 744, 18, C.slate);
  rect(g, -80, 432, 880, 26, C.ink);
  rect(g, -80, 458, 836, 1140, ramp(g, 0, 0, 756, 0, '#6a82b2', C.slate));
  rect(g, 738, 458, 18, 1140, C.ink2);
  for (let x = -50; x < 730; x += 52) rect(g, x, 462, 26, 26, C.ink2);
  windowBay(g, 120, WIN.y, 230, WIN.h, false);
  windowBay(g, WIN.x, WIN.y, WIN.w, WIN.h, true);
  rect(g, -80, 1088, 846, 16, C.mist);
  rect(g, -80, 1104, 846, 116, C.ink);
  g.fillStyle = C.bone;
  g.font = `92px "${F}"`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('KEDAI KOPI', 372, 1170);
  rect(g, -80, 1220, 846, 12, C.ink2);
  for (const x of [170, 540]) {
    g.fillStyle = C.mist;
    arch(g, x, 1400, 330, 200);
    g.fill();
    g.fillStyle = C.ink;
    arch(g, x, 1400, 296, 200);
    g.fill();
    for (let i = 0; i < 6; i++) rect(g, x - 126 + i * 43, 1330, 36, 262, i % 2 ? C.ink2 : C.deep);
    g.fillStyle = ramp(g, 0, 1300, 0, 1600, ink(0.9), ink(0.1));
    arch(g, x, 1400, 296, 200);
    g.fill();
  }
  halo(g, WIN.x, 850, 430, '#fff3d0', 0.34);
  rect(g, -80, 1592, W + 160, 22, C.mist);
  rect(g, -80, 1612, W + 160, 16, C.ink);
}
function street(g, S) {
  g.drawImage(S.layer('n.town', town), 0, 0, W, H);
  const src = S.layer('n.town', town),
    k = src.height / H;
  for (let y = 0; y < 300; y += 7) {
    const sy = 1600 - y * 3.4;
    g.globalAlpha = 0.62;
    g.drawImage(src, 0, sy * k, src.width, 24 * k, (noise(y) - 0.5) * (10 + y * 0.16), 1626 + y, W, 8);
  }
  g.globalAlpha = 1;
  rect(g, 0, 1626, W, 300, ramp(g, 0, 1626, 0, 1920, ink(0.15), ink(0.72)));
  for (let i = 0; i < 46; i++) rect(g, noise(i + 60) * W, 1640 + noise(i + 61) * 270, 40 + noise(i + 62) * 150, 3, bone(0.05 + noise(i) * 0.16));
  grain(g);
}
function bicycle(g, x, y, s, col, hi) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  const wheel = c => {
    g.strokeStyle = col;
    g.lineWidth = 11;
    g.beginPath();
    g.arc(c, 0, 96, 0, 7);
    g.stroke();
    g.strokeStyle = hi;
    g.lineWidth = 3;
    g.beginPath();
    g.arc(c, 0, 101, 2.6, 4.6);
    g.stroke();
    for (let i = 0; i < 9; i++)
      line(
        g,
        [
          [c, 0],
          [c + Math.cos(i * 0.7) * 92, Math.sin(i * 0.7) * 92],
        ],
        col,
        2,
      );
  };
  wheel(-150);
  wheel(150);
  line(
    g,
    [
      [-150, 0],
      [-70, -130],
      [96, -140],
      [-10, 0],
      [-150, 0],
    ],
    col,
    13,
  );
  line(
    g,
    [
      [-88, -176],
      [-10, 0],
    ],
    col,
    13,
  );
  line(
    g,
    [
      [150, 0],
      [86, -196],
      [128, -214],
    ],
    col,
    13,
  );
  line(
    g,
    [
      [-126, -182],
      [-50, -178],
    ],
    col,
    22,
  );
  line(
    g,
    [
      [-70, -136],
      [96, -146],
    ],
    hi,
    3,
  );
  rect(g, 92, -190, 90, 66, col);
  g.restore();
}
function streetFront(g) {
  for (const [y, s] of [
    [70, 60],
    [120, 95],
    [150, 60],
  ]) {
    g.strokeStyle = C.ink;
    g.lineWidth = 5;
    g.beginPath();
    g.moveTo(-60, y);
    g.quadraticCurveTo(560, y + s * 2.2, 1150, y - 50);
    g.stroke();
  }
  g.fillStyle = C.ink;
  g.beginPath();
  g.moveTo(-60, 1862);
  g.quadraticCurveTo(540, 1826, 1140, 1868);
  g.lineTo(1140, 2000);
  g.lineTo(-60, 2000);
  g.fill();
  line(
    g,
    [
      [-60, 1862],
      [250, 1848],
      [540, 1844],
      [800, 1850],
      [1140, 1868],
    ],
    bone(0.5),
    5,
  );
  bicycle(g, 770, 1762, 1.0, C.ink, bone(0.75));
  for (const [x, s] of [
    [84, 1.1],
    [236, 0.78],
  ]) {
    for (let i = 0; i < 11; i++) {
      const a = -2.95 + i * 0.275,
        l = (150 + noise(i + x) * 70) * s,
        tx = x + Math.cos(a) * l,
        ty = 1760 - 70 * s + Math.sin(a) * l,
        nx = -Math.sin(a) * 26 * s,
        ny = Math.cos(a) * 26 * s,
        mx = (x + tx) / 2,
        my = (1690 + ty) / 2 - 12;
      g.fillStyle = C.ink;
      g.beginPath();
      g.moveTo(x, 1768 - 70 * s);
      g.quadraticCurveTo(mx + nx, my + ny, tx, ty);
      g.quadraticCurveTo(mx - nx, my - ny, x, 1768 - 70 * s);
      g.fill();
      if (i < 7) {
        g.strokeStyle = 'rgba(142,163,200,.8)';
        g.lineWidth = 3;
        g.beginPath();
        g.moveTo(x, 1768 - 70 * s);
        g.quadraticCurveTo(mx, my, tx, ty);
        g.stroke();
      }
    }
    poly(
      g,
      [
        [x - 62 * s, 1862 - 112 * s],
        [x + 62 * s, 1862 - 112 * s],
        [x + 44 * s, 1868],
        [x - 44 * s, 1868],
      ],
      C.ink,
    );
    line(
      g,
      [
        [x + 60 * s, 1862 - 110 * s],
        [x - 60 * s, 1862 - 110 * s],
        [x - 44 * s, 1856],
      ],
      bone(0.65),
      4,
    );
  }
}

// ---------- the office ----------
function office(g) {
  rect(g, 0, 0, W, H, ramp(g, 0, 0, W, 500, C.steel, C.slate, C.deep));
  for (let x = 0; x < W; x += 54) rect(g, x, 0, 22, H, ink(0.07));
  // blind light thrown across the wall
  for (let i = 0; i < 15; i++) {
    const y = 250 + i * 86;
    poly(
      g,
      [
        [380, y],
        [W + 60, y + 170],
        [W + 60, y + 214],
        [380, y + 44],
      ],
      bone(0.2),
    );
  }
  // window: the street burns behind the slats
  rect(g, -40, 330, 500, 830, C.ink);
  rect(g, -40, 352, 474, 786, ramp(g, 0, 352, 0, 1138, '#ffffff', C.bone, '#bfae88'));
  for (const [x, y, w] of [
    [-40, 860, 130],
    [90, 780, 100],
    [190, 900, 120],
    [310, 820, 130],
  ])
    rect(g, x, y, w, 300, 'rgba(77,101,150,.5)');
  for (let y = 356; y < 1140; y += 43) {
    rect(g, -40, y, 474, 17, C.ink2);
    rect(g, -40, y + 15, 474, 3, C.steel);
  }
  rect(g, 196, 340, 16, 800, C.ink);
  line(
    g,
    [
      [110, 352],
      [110, 1130],
    ],
    C.ink,
    4,
  );
  line(
    g,
    [
      [330, 352],
      [330, 1130],
    ],
    C.ink,
    4,
  );
  line(
    g,
    [
      [400, 352],
      [408, 1010],
    ],
    C.bone,
    5,
  );
  rect(g, -40, 1136, 520, 34, C.mist);
  // licence on the wall, cabinet with one drawer that never shuts
  g.save();
  g.translate(938, 500);
  g.rotate(0.045);
  rect(g, -112 + 10, -92 + 12, 224, 184, ink(0.5));
  rect(g, -112, -92, 224, 184, C.ink);
  rect(g, -96, -76, 192, 152, C.bone);
  g.fillStyle = C.ink;
  g.textAlign = 'center';
  g.font = `34px "${F}"`;
  g.fillText(tr('LICENCE'), 0, -34, 180);
  g.fillText(tr('TO SNIFF'), 0, 8, 180);
  g.fillStyle = C.red;
  g.beginPath();
  g.arc(54, 46, 20, 0, 7);
  g.fill();
  rect(g, -76, 40, 84, 4, C.ink);
  g.restore();
  rect(g, 800, 960, 320, 800, C.ink2);
  for (let i = 0; i < 4; i++) {
    rect(g, 818, 984 + i * 176, 300, 156, C.deep);
    rect(g, 818, 984 + i * 176, 6, 156, C.mist);
    rect(g, 930, 1040 + i * 176, 90, 14, C.mist);
  }
  poly(
    g,
    [
      [856, 962],
      [880, 900],
      [1090, 912],
      [1090, 962],
    ],
    '#b7ab90',
  );
  poly(
    g,
    [
      [870, 962],
      [900, 880],
      [1100, 890],
      [1100, 962],
    ],
    C.bone,
  );
  rect(g, 0, 1250, 800, 14, C.ink2);
  rect(g, 0, 1264, 800, 500, ink(0.35));
  halo(g, 60, 700, 620, C.bone, 0.3);
  rect(g, 0, 0, W, 420, ramp(g, 0, 0, 0, 420, ink(0.75), ink(0)));
  grain(g);
}
function desk(g) {
  poly(
    g,
    [
      [-80, 1536],
      [1160, 1536],
      [1160, 1770],
      [-80, 1770],
    ],
    ramp(g, 0, 0, W, 0, '#3d5386', C.deep, C.slate),
  );
  rect(g, -80, 1530, 1240, 9, C.mist);
  for (let i = 0; i < 9; i++) {
    const y = 1556 + i * 24;
    line(
      g,
      [
        [-60, y],
        [400, y + (noise(i) - 0.5) * 16],
        [1140, y],
      ],
      ink(0.22),
      3,
    );
  }
  poly(
    g,
    [
      [560, 1640],
      [1160, 1552],
      [1160, 1770],
      [700, 1770],
    ],
    bone(0.13),
  );
  rect(g, -80, 1766, 1240, 240, C.ink);
  rect(g, -80, 1764, 1240, 7, bone(0.75));
  for (const x of [40, 600]) {
    g.strokeStyle = C.slate;
    g.lineWidth = 5;
    g.strokeRect(x, 1812, 440, 150);
  }
  // evidence file
  g.save();
  g.translate(208, 1648);
  g.rotate(-0.09);
  rect(g, -178, -62, 372, 150, ink(0.55));
  poly(
    g,
    [
      [-190, -80],
      [-60, -80],
      [-44, -98],
      [70, -98],
      [84, -80],
      [180, -80],
      [190, 66],
      [-196, 66],
    ],
    '#cfc09a',
  );
  poly(
    g,
    [
      [-172, -70],
      [166, -64],
      [176, 54],
      [-178, 50],
    ],
    C.bone,
  );
  g.font = `44px "${F}"`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = C.red;
  g.strokeStyle = C.red;
  g.lineWidth = 6;
  g.strokeRect(-138, -44, 268, 72);
  g.fillText(tr('EVIDENCE'), -4, -4, 250);
  g.restore();
  // lamp and kopi-o
  g.fillStyle = C.ink;
  g.beginPath();
  g.ellipse(962, 1690, 92, 24, 0, 0, 7);
  g.fill();
  rect(g, 952, 1470, 18, 220, C.ink);
  rect(g, 952, 1470, 5, 210, C.mist);
  poly(
    g,
    [
      [884, 1470],
      [908, 1384],
      [1016, 1384],
      [1050, 1470],
    ],
    C.redInk,
  );
  poly(
    g,
    [
      [884, 1470],
      [908, 1384],
      [940, 1384],
      [924, 1470],
    ],
    C.red,
  );
  g.fillStyle = '#fffaf0';
  g.beginPath();
  g.ellipse(967, 1470, 83, 14, 0, 0, 7);
  g.fill();
  poly(
    g,
    [
      [884, 1474],
      [1050, 1474],
      [1180, 1690],
      [770, 1690],
    ],
    bone(0.16),
  );
}
const fan = (g, T) => {
  g.save();
  g.translate(660, 300);
  g.scale(1, 0.42);
  g.rotate(T * 1.9);
  g.fillStyle = ink(0.42);
  for (let i = 0; i < 4; i++) {
    g.rotate(Math.PI / 2);
    g.beginPath();
    g.moveTo(40, -16);
    g.lineTo(150, -62);
    g.quadraticCurveTo(620, -92, 640, 0);
    g.quadraticCurveTo(600, 70, 150, 44);
    g.lineTo(40, 16);
    g.fill();
  }
  g.beginPath();
  g.arc(0, 0, 74, 0, 7);
  g.fill();
  g.restore();
};
const slats = (g, off, upto) => {
  g.beginPath();
  for (let i = -4; i < 26; i++) {
    const y = i * 92 + off;
    if (y > upto) break;
    g.moveTo(0, y);
    g.lineTo(W, y + 170);
    g.lineTo(W, y + 224);
    g.lineTo(0, y + 54);
    g.closePath();
  }
  g.clip();
};

// ---------- the lane ----------
function lane(g) {
  rect(g, 0, 0, W, H, ramp(g, 0, 0, W, 0, C.slate, C.deep, C.ink2));
  for (let y = 0, r = 0; y < 1000; y += 46, r++)
    for (let x = -60; x < W; x += 118)
      if (noise(r * 31 + x) > 0.6) rect(g, x + (r % 2) * 59, y, 112, 40, noise(r + x * 3) > 0.5 ? ink(0.16) : 'rgba(142,163,200,.08)');
  for (const x of [70, 540, 1010]) {
    g.fillStyle = C.steel;
    arch(g, x, 760, 420, 900);
    g.fill();
    g.fillStyle = C.ink2;
    arch(g, x, 760, 376, 900);
    g.fill();
    for (let i = 0; i < 4; i++) shutter(g, x - 172 + i * 88, 790, 80, 780, i % 2 ? C.deep : '#223259', C.ink);
    g.fillStyle = ramp(g, 0, 560, 0, 1000, ink(0.8), ink(0.1));
    arch(g, x, 760, 376, 900);
    g.fill();
  }
  for (const x of [305, 775]) {
    rect(g, x - 40, 740, 80, 860, ramp(g, x - 40, 0, x + 40, 0, C.mist, C.slate));
    rect(g, x - 54, 726, 108, 26, C.mist);
  }
  rect(g, 0, 440, W, 92, C.ink);
  g.font = `64px "${F}"`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillStyle = C.mist;
  g.fillText('KEDAI RUNCIT', 730, 492);
  rect(g, 0, 532, W, 8, C.steel);
  rect(g, 0, 1570, W, 350, ramp(g, 0, 1570, 0, 1920, C.steel, C.ink));
  rect(g, 0, 1566, W, 8, C.mist);
  // the lamp: a hard cone with a paler heart
  poly(
    g,
    [
      [300, 462],
      [420, 462],
      [1090, 1600],
      [-40, 1600],
    ],
    ramp(g, 0, 460, 0, 1600, bone(0.62), bone(0.3)),
  );
  poly(
    g,
    [
      [325, 462],
      [395, 462],
      [860, 1600],
      [160, 1600],
    ],
    ramp(g, 0, 460, 0, 1600, bone(0.5), bone(0.12)),
  );
  g.fillStyle = bone(0.5);
  g.beginPath();
  g.ellipse(525, 1604, 570, 66, 0, 0, 7);
  g.fill();
  line(
    g,
    [
      [-30, 390],
      [200, 378],
      [360, 404],
    ],
    C.ink,
    20,
  );
  poly(
    g,
    [
      [270, 464],
      [326, 396],
      [394, 396],
      [450, 464],
    ],
    C.ink,
  );
  line(
    g,
    [
      [272, 462],
      [326, 398],
    ],
    C.mist,
    5,
  );
  g.fillStyle = '#fffdf5';
  g.beginPath();
  g.ellipse(360, 464, 78, 15, 0, 0, 7);
  g.fill();
  halo(g, 360, 470, 330, '#fff7e0', 0.75);
  grain(g);
}
function crate(g, x, y, w, h, r = 0, word = '') {
  g.save();
  g.translate(x, y);
  g.rotate(r);
  rect(g, 0, 0, w, h, C.ink);
  const n = Math.max(2, Math.round(h / 84)),
    p = h / n;
  for (let i = 0; i < n; i++) {
    rect(g, 6, i * p + 6, w - 12, p - 10, ramp(g, 0, 0, w, 0, '#4a6093', '#2a3a66'));
    rect(g, 6, i * p + 6, w - 12, 5, bone(i ? 0.3 : 0.95));
    line(
      g,
      [
        [60, i * p + p * 0.6],
        [w * 0.5, i * p + p * 0.5],
        [w - 60, i * p + p * 0.62],
      ],
      ink(0.25),
      3,
    );
  }
  for (const q of [6, w - 48]) {
    rect(g, q, 6, 42, h, '#5b73a6');
    rect(g, q, 6, 6, h, bone(0.75));
    rect(g, q + 42, 6, 6, h, ink(0.45));
    for (let i = 0; i < n; i++) {
      g.fillStyle = C.ink;
      g.beginPath();
      g.arc(q + 22, i * p + p * 0.5, 5, 0, 7);
      g.fill();
    }
  }
  if (word) {
    g.fillStyle = C.ink;
    g.font = `58px "${F}"`;
    g.textAlign = 'center';
    g.textBaseline = 'middle';
    g.fillText(word, w / 2, h / n / 2 + 10);
  }
  g.restore();
}
function crates(g) {
  crate(g, 300, 1660, 500, 360);
  crate(g, 720, 1636, 460, 380, 0.014, 'KICAP');
  crate(g, 790, 1470, 290, 176, -0.03, 'TELUR');
  crate(g, -90, 1690, 440, 330, -0.012);
  g.fillStyle = ramp(g, 40, 0, 330, 0, C.mist, C.slate);
  g.beginPath();
  g.moveTo(46, 1700);
  g.quadraticCurveTo(20, 1590, 92, 1560);
  g.quadraticCurveTo(180, 1530, 268, 1562);
  g.quadraticCurveTo(346, 1600, 322, 1700);
  g.fill();
  poly(
    g,
    [
      [140, 1548],
      [118, 1500],
      [176, 1514],
      [236, 1494],
      [214, 1550],
    ],
    C.mist,
  );
  line(
    g,
    [
      [138, 1548],
      [214, 1550],
    ],
    C.ink,
    7,
  );
  g.strokeStyle = bone(0.9);
  g.lineWidth = 6;
  g.beginPath();
  g.moveTo(46, 1696);
  g.quadraticCurveTo(22, 1592, 92, 1560);
  g.lineTo(134, 1548);
  g.stroke();
  g.font = `54px "${F}"`;
  g.fillStyle = C.ink;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  g.fillText('BERAS', 184, 1636);
}

// ---------- the line-up ----------
function wall(g) {
  rect(g, 0, 0, W, H, ramp(g, 0, 0, W, 300, '#a9b9d6', '#7288b6', C.slate));
  halo(g, 250, 620, 900, C.bone, 0.55);
  for (let i = 0; i < 13; i++) {
    const y = 420 + i * 100,
      big = i % 2 === 0;
    rect(g, 0, y, W, big ? 9 : 4, ink(big ? 0.8 : 0.35));
    if (big) {
      g.fillStyle = C.ink;
      g.font = `62px "${F}"`;
      g.textBaseline = 'alphabetic';
      g.textAlign = 'left';
      g.fillText(String(120 - i * 10), 64, y - 12);
      g.textAlign = 'right';
      g.fillText(String(120 - i * 10), W - 64, y - 12);
    }
  }
  rect(g, 0, 0, W, 330, ramp(g, 0, 0, 0, 330, ink(0.7), ink(0)));
  poly(
    g,
    [
      [760, 0],
      [W, 0],
      [W, H],
      [980, H],
    ],
    ink(0.22),
  );
  grain(g);
}
function ledge(g) {
  rect(g, -80, 1640, 1240, 400, C.ink);
  rect(g, -80, 1640, 1240, 8, bone(0.85));
  rect(g, -80, 1656, 1240, 4, C.steel);
  for (const x of [270, 810]) {
    rect(g, x - 12, 1600, 24, 60, C.ink);
  }
}
function placard(g, S, x, y, name, role, no, r) {
  g.save();
  g.translate(x, y);
  g.rotate(r);
  rect(g, -222, -94, 460, 212, ink(0.6));
  rect(g, -232, -106, 464, 212, C.ink);
  g.strokeStyle = C.bone;
  g.lineWidth = 5;
  g.strokeRect(-220, -94, 440, 188);
  S.text(g, name, { raw: true, x: 0, y: -28, w: 400, size: 104, font: F, color: C.bone, maxLines: 1 });
  S.text(g, role, { x: -200, y: 56, w: 270, size: 46, font: F, color: C.mist, align: 'left', maxLines: 1 });
  S.text(g, no, { x: 200, y: 56, w: 140, size: 46, font: F, color: '#ff5a45', align: 'right', maxLines: 1 });
  g.restore();
}

// ---------- the paperback ----------
function cover(g) {
  rect(g, 0, 0, W, H, C.bone);
  rect(g, 0, 700, W, H, ramp(g, 0, 700, 0, 1700, C.ink, C.deep, C.slate));
  g.save();
  g.beginPath();
  g.rect(0, 700, W, 1220);
  g.clip();
  g.fillStyle = C.red;
  g.beginPath();
  g.arc(560, 1190, 440, 0, 7);
  g.fill();
  for (let i = 0; i < 9; i++) rect(g, 0, 1230 + i * 46, W, 5 + i * 3.4, C.ink2);
  const roof = (x, w, y, col) => {
    poly(
      g,
      [
        [x - 14, y],
        [x + 22, y - 74],
        [x + w - 22, y - 74],
        [x + w + 14, y],
      ],
      C.ink,
    );
    rect(g, x, y, w, 1000, col);
    for (const q of [0.2, 0.6]) {
      g.fillStyle = C.ink;
      arch(g, x + w * (q + 0.1), y + 90, w * 0.22, 120);
      g.fill();
    }
    rect(g, x, y + 250, w, 10, C.ink);
    rect(g, x, y, 5, 900, bone(0.4));
  };
  roof(-70, 250, 1090, C.slate);
  roof(180, 210, 1240, C.deep);
  roof(700, 200, 1220, C.deep);
  roof(900, 260, 1040, C.slate);
  for (const [x, y] of [
    [126, 1180],
    [1058, 1130],
  ]) {
    g.fillStyle = C.bone;
    arch(g, x - (x < 500 ? 21 : 2), y, x < 500 ? 55 : 57, 120);
    g.fill();
  }
  g.restore();
  poly(
    g,
    Array.from({ length: 28 }, (_, i) => [i * 40, 700 + (noise(i + 3) - 0.5) * 16]).concat([
      [W, 640],
      [0, 640],
    ]),
    C.bone,
  );
  grain(g, 3800);
}
function coverFront(g) {
  poly(
    g,
    Array.from({ length: 28 }, (_, i) => [i * 40, 1590 + (noise(i + 33) - 0.5) * 14]).concat([
      [W + 9, H],
      [-9, H],
    ]),
    C.bone,
  );
  poly(
    g,
    Array.from({ length: 28 }, (_, i) => [i * 40, 1604 + (noise(i + 33) - 0.5) * 14]).concat([
      [W + 9, H],
      [-9, H],
    ]),
    C.ink,
  );
  // wear: creased spine, rubbed corners, a scuff or two
  rect(g, 0, 0, 26, H, ink(0.16));
  rect(g, 26, 0, 3, H, 'rgba(255,255,255,.55)');
  for (const [x, y, s] of [
    [W, 0, 1],
    [W, H, 1.3],
    [0, H, 0.8],
  ])
    poly(
      g,
      [
        [x, y],
        [x + (x ? -74 : 74) * s, y],
        [x + (x ? -30 : 30) * s, y + (y ? -28 : 28) * s],
        [x, y + (y ? -86 : 86) * s],
      ],
      '#fffaf0',
    );
  for (let i = 0; i < 60; i++) {
    const y = noise(i + 300) * H;
    rect(g, i % 2 ? W - 4 - noise(i) * 9 : 0, y, 5 + noise(i + 4) * 9, 6 + noise(i + 8) * 40, 'rgba(255,250,240,.75)');
  }
}

const K = {
  hungry: a => [
    'Farewell, My Curry Puff',
    'Somebody licked the evidence.',
    [
      'Rain in George Town. A curry puff, gone.',
      `${a} took the case. And the crumbs.`,
      'One witness. Strong smell of sardine.',
      'Both were guilty. Both wanted seconds.',
    ],
  ],
  zoomies: (a, b) => [
    'The Fast Goodbye',
    'No brakes. No motive. No regrets.',
    [
      '3 a.m. Someone was running. Indoors.',
      `${a} had an alibi. It had skid marks.`,
      'The witness saw it all. Eleven times.',
      `I said freeze. ${a} and ${b} did a lap.`,
    ],
  ],
  naps: a => [
    'The Big Nap',
    'Wake them and you answer for it.',
    [
      'This city never sleeps. One suspect does.',
      `${a} took the case lying down.`,
      'A partner came to keep watch. Briefly.',
      'Case closed. So were all four eyes.',
    ],
  ],
  vacuum: a => [
    'A Touch of Dust',
    'Fear comes with a hose.',
    [
      'Every Saturday, it came for the crumbs.',
      `${a} had a plan: hide behind the desk.`,
      'Then a stranger mentioned the plug.',
      'One tug. The best silence in Penang.',
    ],
  ],
  thief: a => [
    'The Sock That Knew Too Much',
    'Every left sock has a story.',
    [
      'Fourteen socks missing. All of them left.',
      `${a} asked the questions. Sitting on one.`,
      'The witness talked. Mouth full of cotton.',
      'Two suspects. One sock. No shame.',
    ],
  ],
};

export default {
  id: 'noir',
  name: 'Detective noir',
  blurb: 'Rain, shadows, one suspect',
  fonts: [F],
  palette: { card: C.ink2, onCard: C.bone, accent: C.red },
  music: { style: 'noir', bpm: 92, root: 38 },
  words(q, star, co) {
    const [title, tagline, lines] = K[q](star.name, co.name);
    return { title, tagline, lines };
  },
  scenes: [
    {
      dur: 2.7,
      draw(g, t, T, S) {
        develop(S, S.star);
        develop(S, S.co); // both now, under the cut to black, before any backdrop is queued
        const p = ease.io(t),
          z = 1.02 + 0.15 * p;
        g.save();
        g.translate(830, 900);
        g.scale(z, z);
        g.translate(-830, -900);
        S.draw(g, 'n.street', g => street(g, S));
        g.save();
        arch(g, WIN.x, WIN.y, WIN.w - 4, WIN.h);
        g.clip();
        pet(g, S, S.star, { x: WIN.x + lerp(34, -6, p), y: WIN.y + WIN.h + 50, h: 370, w: 250, mode: C.ink });
        g.fillStyle = C.ink2;
        g.fillRect(WIN.x - 5, WIN.y, 10, WIN.h);
        g.restore();
        halo(g, 970, 760, 300, '#ff4a30', 0.2 + 0.1 * (noise(Math.floor(T * 9)) > 0.25));
        splashes(g, T, 1650, 1780);
        g.restore();
        rain(g, S, T, true, false);
        g.save();
        g.translate(540, 1920);
        g.scale(1.06 + 0.16 * p, 1.06 + 0.16 * p);
        g.translate(-540 - 40 * p, -1920);
        S.draw(g, 'n.sfront', streetFront);
        g.restore();
        rain(g, S, T, false);
        typed(g, S.words.lines[0], 262, T - 0.15, { seed: 4 });
      },
    },
    {
      dur: 3,
      draw(g, t, T, S) {
        const d = ease.io(t),
          up = ease.io(seg(t, 0.1, 0.55)),
          at = {
            x: 540,
            y: S.lift(develop(S, S.star), { y: 1756, h: 1200, w: 1010 }, 1480, 50) + 5 * Math.sin(T * 2.2),
            h: 1200,
            w: 1010,
            sy: 1 + 0.006 * Math.sin(T * 2.2),
          };
        g.translate(W / 2, 1100);
        g.scale(1.0 + 0.05 * d, 1.0 + 0.05 * d);
        g.translate(-W / 2, -1100);
        S.draw(g, 'n.office', office, -20 - 14 * d, -30, 1.05);
        fan(g, T);
        pet(g, S, S.star, { ...at, mode: 'dark' });
        pet(g, S, S.star, { ...at, alpha: 0.72 * up });
        g.save();
        slats(g, 60 * T, lerp(200, 2100, seg(t, 0.04, 0.5)));
        pet(g, S, S.star, at);
        g.restore();
        S.draw(g, 'n.desk', desk, -27 - 20 * d, -46, 1.05);
        g.save();
        g.translate(590, 1662);
        poly(
          g,
          [
            [-216, 62],
            [-196, -56],
            [196, -56],
            [216, 62],
          ],
          C.ink,
        );
        poly(
          g,
          [
            [-196, -56],
            [196, -56],
            [199, -46],
            [-198, -46],
          ],
          C.bone,
        );
        S.text(g, S.star.name, { raw: true, x: 0, y: -8, w: 350, size: 72, font: F, color: C.bone, maxLines: 1 });
        S.text(g, 'PRIVATE EYE', { x: 0, y: 40, w: 340, size: 36, font: F, color: C.mist, maxLines: 1, track: 5 });
        g.restore();
        typed(g, S.words.lines[1], 262, T - 0.45, { seed: 9 });
      },
    },
    {
      dur: 2.9,
      draw(g, t, T, S) {
        const s = ease.out(seg(t, 0.02, 0.42)),
          x = lerp(1560, 545, s),
          lit = ease.io(seg(s, 0.55, 0.97)),
          at = {
            x,
            y: S.lift(develop(S, S.co), { y: 1760, h: 1130, w: 960 }, 1480, 50) - 16 * Math.abs(Math.sin(T * 7)) * (1 - s),
            h: 1130,
            w: 960,
            rot: 0.018 * Math.sin(T * 7) * (1 - s),
          };
        S.draw(g, 'n.lane', lane, -30 - 24 * t, -24, 1.06);
        rain(g, S, T, true, false);
        pet(g, S, S.co, { ...at, mode: 'dark' }, 1);
        pet(g, S, S.co, { ...at, alpha: lit }, 1);
        splashes(g, T, 1575, 1625, 8);
        S.draw(g, 'n.crates', crates, -20 - 50 * t, -60, 1.07);
        rain(g, S, T, false);
        typed(g, S.words.lines[2], 230, T - 0.15, { seed: 14 });
        const k = seg(t, 0.44, 0.52);
        typed(g, tr('and introducing'), 1590, T - 1.25, { size: 56, seed: 22, paper: C.ink, col: C.bone });
        if (k > 0) {
          g.save();
          g.translate(W / 2, 1730);
          g.scale(lerp(1.5, 1, ease.out(k)), lerp(1.5, 1, ease.out(k)));
          g.globalAlpha = k;
          g.rotate(-0.025);
          g.font = `190px "${F}"`;
          const w = Math.min(880, g.measureText(S.co.name).width);
          cut(g, -w / 2 - 44, -98, w + 110, 216, 5, ink(0.6));
          cut(g, -w / 2 - 54, -112, w + 108, 216, 5, C.red);
          S.text(g, S.co.name, { raw: true, x: 0, y: 12, w: 890, size: 190, font: F, color: C.bone, maxLines: 1 });
          g.restore();
        }
      },
    },
    {
      dur: 2.9,
      draw(g, t, T, S) {
        const e = ease.out(seg(t, 0, 0.25)),
          z = 1.04 + 0.04 * ease.io(t),
          b = 5 * Math.sin(T * 2.4),
          P = duo(S, [1130, 720], [1000, 680], 0.1, 1110),
          up = clamp((1020 - P.tall) * 0.6, 40, 230),
          feet = (who, o) => S.lift(develop(S, who), { ...o, y: 1642 + o.h * 0.14 - up }, 1556 - up), // the name boards start at 1576 - up
          A = { ...P.A, turn: true, y: feet(S.star, P.A) + 300 * (1 - e) + b },
          B = { ...P.B, turn: true, y: feet(S.co, P.B) + 420 * (1 - e) - b };
        g.save();
        g.translate(W / 2, 1300);
        g.scale(z, z);
        g.translate(-W / 2, -1300);
        S.draw(g, 'n.wall', wall);
        g.globalAlpha = 0.5;
        pet(g, S, S.star, { ...A, x: A.x + 70, y: A.y + 24, mode: C.ink });
        pet(g, S, S.co, { ...B, x: B.x + 70, y: B.y + 24, mode: C.ink }, 1);
        g.globalAlpha = 1;
        pet(g, S, S.star, A);
        pet(g, S, S.co, B, 1);
        S.draw(g, 'n.ledge', ledge, 0, -up);
        rect(g, -80, 1900 - up, 1240, 300, C.ink);
        S.text(g, 'DO NOT FEED THE SUSPECTS', { y: 1824 - up * 0.6, w: 800, size: 50, font: F, color: C.mist, maxLines: 1 });
        placard(g, S, 290, 1682 - up, S.star.name, 'SUSPECT', 'No. 1', -0.02);
        placard(g, S, 790, 1688 - up, S.co.name, 'SUSPECT', 'No. 2', 0.022);
        g.restore();
        const f = seg(T, 0.8, 0.86) * (1 - ease.out(seg(T, 0.86, 1.3)));
        if (f > 0) {
          g.fillStyle = `rgba(255,250,238,${0.62 * f})`;
          g.fillRect(0, 0, W, H);
        }
        typed(g, S.words.lines[3], 262, T - 0.2, { seed: 31 });
      },
    },
  ],
  title: {
    dur: 3,
    draw(g, t, T, S) {
      const z = 1 + 0.03 * t,
        a = ease.out(seg(t, 0, 0.16));
      g.translate(W / 2, H / 2);
      g.scale(z, z);
      g.translate(-W / 2, -H / 2);
      const P = duo(S, [1000, 800], [700, 580], 0.3, 1060);
      S.draw(g, 'n.cover', cover);
      if (S.star.cut.width > S.star.cut.height * 1.2) {
        S.medal(g, develop(S, S.co), { x: 540, y: 1010, r: 250, fill: C.bone, line: C.ink });
        pet(g, S, S.star, { x: 540, h: 560, w: 960, y: 1650 + 120 * (1 - a) });
      } else {
        pet(g, S, S.star, { ...P.A, turn: true, y: S.lift(develop(S, S.star), { ...P.A, y: 1740 }, 1590) + 120 * (1 - a) });
        pet(g, S, S.co, { ...P.B, turn: true, y: S.lift(develop(S, S.co), { ...P.B, y: 1745 }, 1590) + 200 * (1 - a) }, 1);
      }
      S.draw(g, 'n.coverf', coverFront);
      S.text(g, 'A GEORGE TOWN MYSTERY', { x: 80, y: 158, w: 640, size: 46, font: F, color: C.ink, align: 'left', maxLines: 1 });
      g.fillStyle = C.ink;
      g.fillRect(80, 192, 920, 5);
      g.fillStyle = C.red;
      g.beginPath();
      g.arc(934, 146, 72, 0, 7);
      g.fill();
      S.text(g, 'RM 1.50', { x: 934, y: 150, w: 128, size: 42, font: F, color: C.bone, maxLines: 1, rot: -0.12 });
      S.text(g, S.words.title, {
        x: W / 2,
        y: 462,
        w: 920,
        size: S.words.title.length < 17 ? 210 : 164,
        font: F,
        color: C.ink,
        shadow: [C.red, 8, 8],
        maxLines: 3,
        lh: 0.98,
        alpha: a,
      });
      S.text(g, S.words.tagline, { y: 1684, w: 900, size: 64, font: F, color: C.bone, maxLines: 1 });
      S.text(g, `Starring ${S.star.name} with ${S.co.name}`, { y: 1790, w: 860, size: 56, font: F, color: C.mist, maxLines: 1 });
    },
  },
};
