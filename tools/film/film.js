// The film for the contest, drawn frame by frame. Every cut sits on a beat of the song (104 a minute).
import { cast, photos, loadCast, movie, HOME } from './cast.js';
import { GENRES } from '/js/shared.js';
import { risk, loadWait } from '/js/casting.js';
import { clamp, lerp, ease, seg, noise, qr, poster } from '/js/engine.js';
export const BT = 60 / 104,
  BAR = 4 * BT,
  W = 1920,
  H = 1080;
const C = { night: '#1c0610', wine: '#3a0a18', red: '#a30f2d', hot: '#c8102e', sun: '#ffd35c', sky: '#cfe8ee', ink: '#1c0610', white: '#fff', pink: '#e8a0b0' },
  SHOW = 'Limelight',
  SANS = '"Instrument Sans"',
  make = (w, h) => Object.assign(document.createElement('canvas'), { width: Math.round(w), height: Math.round(h) });
const { sin, cos, PI, min, max, floor, abs } = Math;
const M = {}, // trailers
  P = {}, // still pictures
  UI = {}; // pictures of the site

// ---------- small tools
const at = (g, x, y, r, s, f) => {
  g.save();
  g.translate(x, y);
  g.rotate(r);
  g.scale(s, s);
  f();
  g.restore();
};
const rr = (g, x, y, w, h, r) => {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
};
const fill = (g, c, x = -60, y = -60, w = W + 120, h = H + 120) => {
  g.fillStyle = c;
  g.fillRect(x, y, w, h);
};
const beat = s => Math.exp(-(((s % BT) + BT) % BT) * 9); // 1 on the beat, then fades
/** Rays that turn slowly behind the bold shots. */
function rays(g, t, a, b, cx = W / 2, cy = H * 0.62, n = 14) {
  fill(g, a);
  g.fillStyle = b;
  for (let i = 0; i < n; i++) {
    const q = t * 0.12 + (i * 2 * PI) / n;
    g.beginPath();
    g.moveTo(cx, cy);
    g.lineTo(cx + 2600 * cos(q), cy + 2600 * sin(q));
    g.lineTo(cx + 2600 * cos(q + PI / n), cy + 2600 * sin(q + PI / n));
    g.fill();
  }
  const v = g.createRadialGradient(cx, cy, 100, cx, cy, 1300);
  v.addColorStop(0, 'rgba(255,255,255,.10)');
  v.addColorStop(1, 'rgba(20,0,8,.42)');
  fill(g, v);
}
/** Words that jump up one after the other out of their own line. */
function say(g, lines, { x, y, size, lh = 1.06, font = SHOW, weight = 400, color = C.sun, align = 'left', t = 9, step = 0.055, shadow = 0, w = 1700, out = 0 }) {
  if (t < 0) return;
  let k = 0;
  g.save();
  g.textBaseline = 'alphabetic';
  lines.forEach((line, i) => {
    let s = size;
    g.font = `${weight} ${s}px ${font}`;
    const m = g.measureText(line).width;
    if (m > w) g.font = `${weight} ${(s *= w / m)}px ${font}`;
    const words = line.split(' '),
      sp = g.measureText(' ').width,
      full = words.reduce((a, q) => a + g.measureText(q).width, 0) + sp * (words.length - 1);
    let px = align === 'center' ? x - full / 2 : align === 'right' ? x - full : x;
    const py = y + i * size * lh;
    for (const q of words) {
      const p = ease.back(seg(t, k * step, k * step + 0.3)),
        ww = g.measureText(q).width,
        o = ease.in(seg(out, k * 0.02, k * 0.02 + 0.25));
      if (t > k * step) {
        g.save();
        g.beginPath();
        g.rect(px - 40, py - s * 1.05, ww + 80 + shadow, s * 1.42);
        g.clip();
        g.translate(0, (1 - p) * s * 1.25 - o * s * 1.4);
        if (shadow) {
          g.fillStyle = C.ink;
          g.fillText(q, px + shadow, py + shadow);
        }
        g.fillStyle = color;
        g.fillText(q, px, py);
        g.restore();
      }
      px += ww + sp;
      k++;
    }
  });
  g.restore();
}
/** One line that lands hard. */
function slam(g, str, { x = W / 2, y, size, font = SHOW, weight = 400, color = C.sun, t, rot = 0, stroke = 0, shadow = 10, w = 1760, from = 1.8, align = 'center', ink = C.ink }) {
  if (t < 0) return;
  const p = ease.out(seg(t, 0, 0.16));
  g.save();
  g.font = `${weight} ${size}px ${font}`;
  const m = g.measureText(str).width;
  g.translate(x, y);
  g.rotate(rot);
  const k = lerp(from, 1, p) * min(1, w / m) * (1 + 0.02 * Math.exp(-max(0, t - 0.16) * 14) * sin(t * 60));
  g.scale(k, k);
  g.globalAlpha *= p;
  g.textAlign = align;
  g.textBaseline = 'middle';
  g.lineJoin = 'round';
  if (stroke) {
    g.lineWidth = stroke * 2;
    g.strokeStyle = ink;
    g.strokeText(str, shadow, shadow);
    g.strokeText(str, 0, 0);
  }
  if (shadow) {
    g.fillStyle = ink;
    g.fillText(str, shadow, shadow);
  }
  g.fillStyle = color;
  g.fillText(str, 0, 0);
  g.restore();
}
/** A small honest label. */
function tag(g, str, x = 60, y = 1022, a = 1, light = true) {
  g.save();
  g.globalAlpha *= a;
  g.font = `600 27px ${SANS}`;
  const w = g.measureText(str).width;
  rr(g, x, y - 34, w + 40, 50, 25);
  g.fillStyle = light ? 'rgba(20,4,10,.72)' : 'rgba(20,4,10,.88)';
  g.fill();
  g.fillStyle = '#fff';
  g.textBaseline = 'middle';
  g.fillText(str, x + 20, y - 8);
  g.restore();
}
/** Cut-out with a white edge, like a sticker. */
function sticker(cut, h, edge = 9, color = '#fff') {
  const k = h / cut.height,
    w = cut.width * k,
    c = make(w + edge * 2, h + edge * 2),
    s = make(w, h),
    g = c.getContext('2d'),
    q = s.getContext('2d');
  q.drawImage(cut, 0, 0, w, h);
  q.globalCompositeOperation = 'source-in';
  q.fillStyle = color;
  q.fillRect(0, 0, w, h);
  for (let i = 0; i < 28; i++) g.drawImage(s, edge + edge * cos((i / 28) * 2 * PI), edge + edge * sin((i / 28) * 2 * PI));
  g.drawImage(cut, edge, edge, w, h);
  return c;
}
/** Picture with its feet at x, y. */
const stand = (g, c, x, y, { r = 0, s = 1, sy = 1, flip = 1, a = 1 } = {}) => {
  g.save();
  g.globalAlpha *= a;
  g.translate(x, y);
  g.rotate(r);
  g.scale(s * flip, s * sy);
  g.drawImage(c, -c.width / 2, -c.height);
  g.restore();
};
/** Fills the frame with one part of a trailer. cy: height of the middle of the shot, 0 to 1. */
function close(g, T, sec, cy, z = 1, cx = 0.5, x = 0, y = 0, w = W, h = H) {
  T.frame(sec);
  const c = T.cv,
    sw = c.width / z,
    sh = (sw * h) / w,
    sx = clamp(c.width * cx - sw / 2, 0, c.width - sw),
    sy = clamp(c.height * cy - sh / 2, 0, c.height - sh);
  g.drawImage(c, sx, sy, sw, sh, x, y, w, h);
}
const whole = (g, T, sec, x, y, h) => {
  T.frame(sec);
  g.drawImage(T.cv, x - (h * 9) / 32, y - h / 2, (h * 9) / 16, h);
};
const cue = (T, i, f) => T.cues[i] + f * T.scenes[i].dur;
/** Red cloth on both sides. open: 0 shut, 1 gone. */
function drapes(g, open, t = 0) {
  const w = lerp(W / 2 + 30, 0, open);
  if (w < 4) return;
  for (const side of [0, 1]) {
    g.save();
    if (side) {
      g.translate(W, 0);
      g.scale(-1, 1);
    }
    g.drawImage(P.cloth, -10, -10 + 3 * sin(t * 2), w + 10, H + 24);
    g.restore();
  }
}
function valance(g, y = 0) {
  g.drawImage(P.valance, 0, y);
}
/** A light from above. */
function beam(g, x, y, w, a = 0.34) {
  const q = g.createLinearGradient(0, -40, 0, y);
  q.addColorStop(0, `rgba(255,236,190,${a * 1.2})`);
  q.addColorStop(1, `rgba(255,236,190,${a * 0.32})`);
  g.fillStyle = q;
  g.beginPath();
  g.moveTo(x * 0.4 + W * 0.3 - 60, -40);
  g.lineTo(x * 0.4 + W * 0.3 + 60, -40);
  g.lineTo(x + w, y);
  g.lineTo(x - w, y);
  g.fill();
  g.fillStyle = `rgba(255,226,170,${a})`;
  g.beginPath();
  g.ellipse(x, y, w, w * 0.17, 0, 0, 7);
  g.fill();
}
function phone(g, x, y, h, r, draw) {
  const w = (h * 390) / 844,
    b = h * 0.016;
  at(g, x, y, r, 1, () => {
    g.fillStyle = 'rgba(10,0,4,.4)';
    rr(g, -w / 2 - b + 26, -h / 2 - b + 34, w + 2 * b, h + 2 * b, h * 0.062);
    g.fill();
    g.fillStyle = '#12060b';
    rr(g, -w / 2 - b, -h / 2 - b, w + 2 * b, h + 2 * b, h * 0.062);
    g.fill();
    rr(g, -w / 2, -h / 2, w, h, h * 0.05);
    g.clip();
    g.translate(-w / 2, -h / 2);
    g.scale(h / 844, h / 844);
    draw();
  });
}
/** A browser window that shows one part of a page of the site. */
function page(g, name, x, y, w, h, r, [px, py, pw]) {
  const u = UI[name],
    k = w / pw;
  at(g, x, y, r, 1, () => {
    g.fillStyle = 'rgba(10,0,4,.38)';
    rr(g, -w / 2 + 26, -h / 2 + 34, w, h, 26);
    g.fill();
    rr(g, -w / 2, -h / 2, w, h, 26);
    g.fillStyle = '#fff';
    g.fill();
    g.clip();
    g.drawImage(u.img, px * 2, py * 2, pw * 2, (h / k) * 2, -w / 2, -h / 2, w, h);
    g.lineWidth = 12;
    g.strokeStyle = C.ink;
    rr(g, -w / 2, -h / 2, w, h, 26);
    g.stroke();
  });
  return (qx, qy) => {
    const a = -w / 2 + (qx - px) * k,
      b = -h / 2 + (qy - py) * k;
    return [x + a * cos(r) - b * sin(r), y + a * sin(r) + b * cos(r)];
  };
}
function ring(g, x, y, w, h, t, color = C.hot) {
  // a hand-drawn loop around what matters
  const p = ease.io(seg(t, 0, 0.35));
  if (p <= 0) return;
  g.save();
  g.strokeStyle = color;
  g.lineWidth = 11;
  g.lineCap = 'round';
  g.beginPath();
  for (let i = 0; i <= 60 * p; i++) {
    const q = -2.2 + (i / 60) * 6.7,
      k = 1 + 0.05 * sin(q * 1.7);
    g.lineTo(x + w * k * cos(q), y + h * k * sin(q));
  }
  g.stroke();
  g.restore();
}
function hand(g, x, y, press) {
  at(g, x, y, 0, 1 - 0.14 * press, () => {
    g.beginPath();
    for (const [a, b] of [[0, 0], [0, 62], [15, 49], [25, 72], [36, 67], [26, 45], [46, 44]]) g.lineTo(a * 1.25, b * 1.25);
    g.closePath();
    g.lineJoin = 'round';
    g.lineWidth = 9;
    g.strokeStyle = '#fff';
    g.stroke();
    g.fillStyle = C.ink;
    g.fill();
  });
}
function stamp(g, str, x, y, size, r, t, color = C.hot) {
  if (t < 0) return;
  const p = ease.out(seg(t, 0, 0.14));
  g.save();
  g.translate(x, y);
  g.rotate(r);
  g.scale(lerp(2.4, 1, p), lerp(2.4, 1, p));
  g.globalAlpha *= p;
  g.font = `700 ${size}px ${SANS}`;
  g.textAlign = 'center';
  g.textBaseline = 'middle';
  const w = g.measureText(str).width + size * 0.7;
  g.fillStyle = 'rgba(255,255,255,.94)';
  rr(g, -w / 2, -size * 0.72, w, size * 1.44, size * 0.16);
  g.fill();
  g.lineWidth = size * 0.1;
  g.strokeStyle = color;
  g.stroke();
  g.fillStyle = color;
  g.fillText(str, 0, size * 0.06);
  g.restore();
}
function confetti(g, t, n = 110) {
  if (t < 0) return;
  for (let i = 0; i < n; i++) {
    const v = 240 + 260 * noise(i),
      y = -60 - 500 * noise(i + 9) + v * t,
      x = W * noise(i + 50) + 50 * sin(t * 2 + i);
    if (y > H + 30) continue;
    at(g, x, y, t * (2 + 3 * noise(i + 3)) + i, 1, () => {
      g.fillStyle = [C.sun, '#fff', '#ff8fa8', '#7fd6e0', C.hot][i % 5];
      g.fillRect(-9, -5 * abs(cos(t * 4 + i)) - 1, 18, 11 * abs(cos(t * 4 + i)) + 2);
    });
  }
}
/** Bulbs that chase each other around a sign. */
function bulbs(g, x, y, w, h, t, gap = 52) {
  const n = floor((2 * (w + h)) / gap);
  for (let i = 0; i < n; i++) {
    let d = (i * 2 * (w + h)) / n,
      px,
      py;
    if (d < w) [px, py] = [x + d, y];
    else if ((d -= w) < h) [px, py] = [x + w, y + d];
    else if ((d -= h) < w) [px, py] = [x + w - d, y + h];
    else [px, py] = [x, y + h - (d - w)];
    const on = (i + floor(t / (BT / 2))) % 3 === 0;
    if (on) {
      g.fillStyle = 'rgba(255,211,92,.28)';
      g.beginPath();
      g.arc(px, py, 24, 0, 7);
      g.fill();
    }
    g.fillStyle = on ? '#fff6d8' : '#b57a2a';
    g.beginPath();
    g.arc(px, py, 10, 0, 7);
    g.fill();
  }
}
function seats(g, t, hop = 1) {
  P.crowd.forEach(([c, x, d], i) => {
    const b = beat(t + (i % 2) * BT * 0) * 16 * hop * (i % 3 ? 1 : 0.5);
    const low = abs(x + c.width / 2 - W / 2) < 330 ? 135 : 60; // the title on the screen stays readable
    g.drawImage(c, x, H - d - b + low);
  });
  const q = g.createLinearGradient(0, H - 120, 0, H);
  q.addColorStop(0, 'rgba(12,2,8,0)');
  q.addColorStop(1, 'rgba(12,2,8,1)');
  g.fillStyle = q;
  g.fillRect(-60, H - 120, W + 120, 200);
}
/** The hall: a tall screen, cloth, and an audience with ears. */
function hall(g, T, sec, t, z, h = 820) {
  fill(g, '#12030a');
  at(g, W / 2, H * 0.44, 0, z, () => {
    g.translate(-W / 2, -H * 0.44);
    const w = (h * 9) / 16;
    g.drawImage(P.cloth, 0, -30, 560, H + 60);
    g.save();
    g.translate(W, 0);
    g.scale(-1, 1);
    g.drawImage(P.cloth, 0, -30, 560, H + 60);
    g.restore();
    const glow = g.createRadialGradient(W / 2, H * 0.44, 200, W / 2, H * 0.44, 950);
    glow.addColorStop(0, 'rgba(255,190,150,.50)');
    glow.addColorStop(1, 'rgba(255,120,120,0)');
    g.fillStyle = glow;
    g.fillRect(-200, -200, W + 400, H + 400);
    g.fillStyle = '#0b0206';
    g.fillRect(W / 2 - w / 2 - 16, H * 0.44 - h / 2 - 16, w + 32, h + 32);
    whole(g, T, sec, W / 2, H * 0.44, h);
    bulbs(g, W / 2 - w / 2 - 40, H * 0.44 - h / 2 - 40, w + 80, h + 80, t);
  });
}
const num = (x, d = 0) => x.toFixed(d);

// ---------- the shots. [first bar, transition, draw(g, s)] ; s: seconds since the shot began
const small = (g, str, y, color = '#ffffffb8', x = W / 2, align = 'center') => {
  g.font = `600 30px ${SANS}`;
  g.fillStyle = color;
  g.textAlign = align;
  g.textBaseline = 'alphabetic';
  g.fillText(str, x, y);
  g.textAlign = 'left';
};
function arangAlone(g, s, k = 1) {
  fill(g, '#12030a');
  const z = 1 + 0.02 * s;
  at(g, 1330, 700, 0, z, () => {
    g.translate(-1330, -700);
    beam(g, 1330, 985, 430, 0.36 * k);
    stand(g, P.arang, 1330, 1000);
  });
}
const GN = ['Monster movie', 'Space opera', 'Detective noir', 'Friendship weepie'],
  GC = [
    ['#c8102e', '#f0532d'],
    ['#3b1569', '#6a2c8f'],
    ['#0f1b33', '#26406b'],
    ['#d9467e', '#f08aa8'],
  ];
const dotcats = (g, x, y, n, t, color) => {
  for (let i = 0; i < 100; i++) {
    const c = i % 10,
      r = floor(i / 10),
      on = i < n * ease.io(seg(t, 0.25, 1.1)),
      px = x + c * 55,
      py = y + r * 42,
      a = ease.back(seg(t, (c + r) * 0.018, (c + r) * 0.018 + 0.2));
    if (a <= 0) continue;
    at(g, px, py, 0, a * (on ? 1.3 : 1.08), () => {
      g.fillStyle = on ? color : 'rgba(255,255,255,.16)';
      g.beginPath();
      g.arc(0, 3, 14, 0, 7);
      g.fill();
      g.beginPath();
      g.moveTo(-14, 2);
      g.lineTo(-12, -17);
      g.lineTo(-2, -9);
      g.lineTo(2, -9);
      g.lineTo(12, -17);
      g.lineTo(14, 2);
      g.fill();
    });
  }
};
function shades(g, x, y, w, r) {
  at(g, x, y, r, w / 200, () => {
    g.fillStyle = '#0a0a0c';
    g.strokeStyle = C.sun;
    g.lineWidth = 7;
    for (const q of [-1, 1]) {
      g.beginPath();
      g.moveTo(q * 10, -24);
      g.lineTo(q * 98, -30);
      g.quadraticCurveTo(q * 100, 40, q * 56, 42);
      g.quadraticCurveTo(q * 14, 40, q * 10, -24);
      g.fill();
      g.stroke();
      g.fillStyle = 'rgba(255,255,255,.55)';
      g.beginPath();
      g.moveTo(q * 54 - 22, -18);
      g.lineTo(q * 54 - 6, -19);
      g.lineTo(q * 54 - 22, 22);
      g.lineTo(q * 54 - 32, 14);
      g.fill();
      g.fillStyle = '#0a0a0c';
    }
    g.beginPath();
    g.moveTo(-12, -20);
    g.lineTo(12, -20);
    g.stroke();
  });
}
const EYES = { x: 0.25, y: 0.203, w: 0.31, r: 0.42 }; // where the sunglasses go on Arang

// ---------- the real site, recorded by footage.mjs and played on the beat (cuts.json)
let CAM, CUTS;
const seen = new Map(); // pictures of the recording that are in memory
export const missing = new Set(); // pictures this frame needs first: load them, then draw it again
export async function fetchMissing() {
  await Promise.all([...missing].map(async f => {
    seen.set(f, await createImageBitmap(await (await fetch('/cam/' + f)).blob()));
  }));
  missing.clear();
  for (const [f, b] of seen) {
    if (seen.size <= 24) break;
    b.close();
    seen.delete(f);
  }
}
const track = (list, x, e = q => q) => { // the value at x of [[x, ...numbers], ...]
  let i = 0;
  while (i < list.length - 1 && list[i + 1][0] <= x) i++;
  const a = list[i], b = list[min(i + 1, list.length - 1)], p = b[0] > a[0] ? e(clamp((x - a[0]) / (b[0] - a[0]))) : 0;
  return a.slice(1).map((v, k) => lerp(v, b[k + 1], p));
};
function camera(g, s, cut) {
  const L = CAM[cut.clip],
    when = ([, k, d = 0]) => (k === 'start' ? 0 : L.marks[k]) + d,
    [t] = track(cut.keys.map(k => [k[0] * BT, when(k)]), s),
    [cx, cy, z] = track(cut.zoom.map(q => [q[0] * BT, ...q.slice(1)]), s, ease.io),
    K = W / L.w,
    VH = L.h * K;
  let i = 0;
  while (i < L.frames.length - 1 && L.frames[i + 1][0] <= t) i++;
  const pic = seen.get(L.frames[i][1]);
  fill(g, C.ink);
  if (!pic) return missing.add(L.frames[i][1]);
  const vw = L.w / z, vh = L.h / z,
    x0 = clamp(cx - vw / 2, 0, L.w - vw),
    y0 = clamp(cy - vh / 2, 0, L.h - vh),
    k = pic.width / L.w,
    X = x => (x - x0) * K * z,
    Y = y => (y - y0) * K * z;
  g.save();
  g.beginPath();
  g.rect(-60, -60, W + 120, VH + 60);
  g.clip();
  g.imageSmoothingQuality = 'high';
  g.drawImage(pic, x0 * k, y0 * k, vw * k, vh * k, 0, 0, W, VH);
  const [mx, my] = track(L.mouse, t),
    c = L.clicks.reduce((m, q) => (t >= q[0] ? q : m), null),
    u = c ? t - c[0] : 9;
  if (u < 0.5) {
    g.lineWidth = 7 * (1 - u * 2);
    g.strokeStyle = C.sun;
    g.beginPath();
    g.arc(X(c[1]), Y(c[2]), 20 + 130 * ease.out(u * 2), 0, 7);
    g.stroke();
  }
  at(g, X(mx), Y(my), 0, 0.62, () => hand(g, 0, 0, Math.exp(-u * 9)));
  g.restore();
  g.fillStyle = C.sun;
  g.fillRect(-60, VH, W + 120, 5);
  g.font = `600 28px ${SANS}`;
  g.fillStyle = '#e9c9a8';
  g.textAlign = 'right';
  g.fillText('double-feature-pets.pages.dev', W - 56, VH + 75);
  g.textAlign = 'left';
  const q = max(0, cut.say.findLastIndex(q => s >= q[0] * BT)); // a transition draws the shot a moment before it starts
  say(g, [cut.say[q][1]], { x: 56, y: VH + 81, size: 50, font: SANS, weight: 700, color: '#fff', t: s - cut.say[q][0] * BT, step: 0.03, w: 1330 });
}

// how well a model does: 100 pairs, the right ones lit, against the 50 that guessing gets
function score(g, s, n, lines) {
  say(g, [n + ' of 100'], { x: 1180, y: 235, size: 150, t: s - 1.5 * BT });
  g.save();
  g.translate(1200, 330);
  g.scale(1.2, 1.2);
  dotcats(g, 0, 0, n, s - BT, C.sun);
  g.restore();
  const p = ease.out(seg(s, 4 * BT, 4 * BT + 0.3));
  if (p > 0) {
    g.fillStyle = '#7fd6e0';
    g.fillRect(1170, 326 + 4.5 * 42 * 1.2, 640 * p, 6);
    g.font = `700 34px ${SANS}`;
    const w = g.measureText('Guessing: 50').width + 32;
    g.globalAlpha *= p;
    rr(g, 1810 - w, 326 + 4.5 * 42 * 1.2 - 25, w, 54, 12);
    g.fill();
    g.fillStyle = C.ink;
    g.fillText('Guessing: 50', 1826 - w, 326 + 4.5 * 42 * 1.2 + 14);
    g.globalAlpha /= p;
  }
  say(g, lines, { x: 1180, y: 865, size: 37, font: SANS, weight: 700, color: '#fff', t: s - 2 * BT, step: 0.03, lh: 1.25 });
}
const MODELS = [
  [36, 'whip', (g, s) => {
    fill(g, '#24061a');
    beam(g, 760, 850, 190, 0.3 * seg(s, 2.5 * BT, 2.5 * BT + 0.3));
    say(g, ['Who may wait longest?'], { x: 100, y: 190, size: 88, t: s, w: 1000 });
    say(g, ['Learned from 14,993 real PetFinder.my listings.'], { x: 100, y: 262, size: 38, font: SANS, weight: 600, color: '#fff', t: s - 0.5 * BT, step: 0.03, w: 1000 });
    ['kelabu', 'arang'].forEach((id, i) => {
      const x = 340 + i * 420,
        p = ease.back(seg(s, (0.5 + i * 0.5) * BT, (0.5 + i * 0.5) * BT + 0.35)),
        t = s - (2 + i * 0.5) * BT;
      if (p <= 0) return;
      stand(g, P['row_' + id], x, 855, { s: p });
      if (t < 0) return;
      say(g, [`${Math.round(risk(cast[id]) * 100)}%`], { x, y: 955, size: 90, align: 'center', color: i ? C.sun : '#c98aa0', t });
    });
    small(g, 'Chance of still waiting for a home after 100 days, as the site shows it. Demo animals.', 1022, '#ffffffb8', 100, 'left');
    score(g, s, 71, ['times it picks the animal that really', 'waited longer. Tested on new rescuers.']);
  }],
  [38, 'whip', (g, s) => {
    fill(g, '#24061a');
    say(g, ['Which photo gets looks?'], { x: 100, y: 190, size: 88, t: s, w: 1000 });
    say(g, ['9,912 rated PetFinder.my photos, 2,005 kept for the test.'], { x: 100, y: 262, size: 38, font: SANS, weight: 600, color: '#fff', t: s - 0.5 * BT, step: 0.03, w: 1000 });
    P.pair.forEach((c, i) => {
      const p = ease.back(seg(s, (0.5 + i * 0.5) * BT, (0.5 + i * 0.5) * BT + 0.35));
      if (p > 0) at(g, 330 + i * 460, 600, i ? 0.03 : -0.04, p, () => g.drawImage(c, -c.width / 2, -c.height / 2));
    });
    ring(g, 790, 600, 235, 290, s - 2.5 * BT, C.sun);
    small(g, 'The ring is the site’s own pick. It is a hint: when two photos are close, it is right 54 times in 100.', 1022, '#ffffffb8', 100, 'left');
    score(g, s, 69, ['times it picks the better rated photo', 'when two photos clearly differ.']);
  }],
];

const SHOTS = [
  [0, null, (g, s) => {
    arangAlone(g, s);
    say(g, ['This is', 'Arang.'], { x: 130, y: 470, size: 210, t: s - 0.5 * BT, out: s - 3.6 * BT });
    const bill = s - 4 * BT; // second bar
    say(g, ['A plain photo.', 'A RM 120 vet bill.'], { x: 130, y: 330, size: 96, t: bill, color: '#fff' });
    if (bill > 1.5 * BT - 0.2)
      at(g, 520, 720, -0.07, lerp(1.5, 1, ease.out(seg(bill, 1.5 * BT - 0.2, 1.5 * BT))), () => {
        g.globalAlpha *= seg(bill, 1.5 * BT - 0.2, 1.5 * BT - 0.05);
        g.fillStyle = '#fdf7e8';
        g.fillRect(-360, -170, 720, 340);
        g.fillStyle = C.ink;
        g.font = `700 40px ${SANS}`;
        g.fillText('Vet bill', -310, -95);
        g.font = `600 36px ${SANS}`;
        g.fillText('Arang, neutering', -310, 0);
        g.font = `400 92px ${SHOW}`;
        g.textAlign = 'right';
        g.fillText('RM 120', 315, 120);
        g.fillRect(-310, -62, 620, 4);
      });
    tag(g, 'Demo: this animal and bill are made up', 60, 1022, seg(s, 0.6, 1));
    const p = seg(s, 0.05, 0.95); // the light finds the eyes first
    if (p < 1) {
      const R = lerp(58, 1900, ease.in(p)) * ease.out(seg(s, 0, 0.12));
      g.fillStyle = '#050104';
      g.beginPath();
      g.rect(-60, -60, W + 120, H + 120);
      g.moveTo(P.eyes[0] + max(0.1, R), P.eyes[1]);
      g.arc(P.eyes[0], P.eyes[1], max(0.1, R), 0, 2 * PI);
      g.fill('evenodd');
    }
  }],
  [2, 'whip', (g, s) => {
    fill(g, '#24061a');
    say(g, ['Still waiting for a home after 100 days:'], { x: W / 2, y: 150, size: 62, align: 'center', color: '#fff', t: s, font: SANS, weight: 700 });
    for (const [x, n, c, l] of [
      [250, 35, C.sun, 'of animals with the plainest photos'],
      [1090, 12, '#7fd6e0', 'of animals with the best photos'],
    ]) {
      const t = s - (x > 900 ? BT : 0);
      if (t < 0) continue;
      dotcats(g, x + 145, 240, n, t, c);
      say(g, [num(n * ease.io(seg(t, 0.25, 1.1))) + '%'], { x: x + 392, y: 830, size: 230, align: 'center', color: c, t: 9 });
      g.font = `600 40px ${SANS}`;
      g.fillStyle = '#fff';
      g.textAlign = 'center';
      g.fillText(l, x + 392, 905);
      g.textAlign = 'left';
    }
    small(g, '10,035 past PetFinder.my listings, photos scored by our model', 1010);
  }],
  [3.25, 'cut', (g, s) => {
    arangAlone(g, s + 3, 1);
    const p = ease.out(seg(s, 1.6 * BT, 2 * BT)),
      b = P.arangBox,
      z = 1 + 0.02 * (s + 3);
    say(g, ['So we got Arang', 'a movie deal.'], { x: 100, y: 480, size: 98, t: s, step: 0.07 });
    if (s > 1.5 * BT) shades(g, 1330 + (b.ex - 1330) * z, lerp(-160, 700 + (b.ey - 700) * z, p), b.ew * z, EYES.r);
    tag(g, 'Demo: this animal and bill are made up');
  }],
  ...[0, 1, 2, 3].map(i => [4 + i / 2, i ? 'cut' : 'flash', (g, s) => {
    const T = M['big' + i],
      two = s >= BT;
    if (!two) close(g, T, cue(T, 2, (i === 1 ? 0.55 : 0.2) + 0.35 * s), [0.405, 0.555, 0.365, 0.41][i] - 0.01 * s, 1.0 + 0.22 * s, [0.5, 0.45, 0.6, 0.5][i]);
    else close(g, T, cue(T, 3, 0.15 + 0.3 * (s - BT)), [0.53, 0.385, 0.475, 0.635][i], 1.05 + 0.22 * (s - BT), [0.68, 0.52, 0.68, 0.66][i]);
    const f = ['Bangers', 'Michroma', '"Special Elite"', 'Lobster'][i];
    slam(g, GN[i], { x: W / 2, y: 930, size: [190, 118, 150, 180][i], font: f, color: [C.sun, '#ffe3b0', '#fdf7e8', '#fff'][i], stroke: 16, t: s, w: 1640, rot: [-0.03, 0, 0.01, -0.02][i], ink: ['#1a0a1e', '#1c0a3a', '#0d1526', '#5a1236'][i] });
  }]),
  [6, 'zoom', (g, s) => {
    wall(g, s, 0.62);
    const k = 1 + 0.012 * beat(s);
    at(g, W / 2, 480, 0, k, () => {
      const p = ease.out(seg(s, 0, 0.2));
      g.globalAlpha *= p;
      g.fillStyle = C.wine;
      rr(g, -800, -210, 1600, 390, 30);
      g.fill();
      g.lineWidth = 10;
      g.strokeStyle = C.sun;
      g.stroke();
      bulbs(g, -770, -180, 1540, 330, s);
    });
    slam(g, 'Double Feature', { y: 470, size: 205, t: s - 0.02, w: 1400 });
    if (s > 3.6 * BT) {
      const p = ease.out(seg(s, 3.6 * BT, 4 * BT));
      fill(g, C.sun, -60, lerp(H + 20, 760, p), W + 120, 400);
      say(g, ['Your pet’s movie trailer', 'pays a rescue’s vet bill.'], { x: W / 2, y: 870, size: 100, align: 'center', color: C.ink, t: s - 3.75 * BT, font: SHOW });
    }
  }],
  [8, 'whip', (g, s) => {
    const ph = photos.miko,
      k = 760 / ph.height,
      w = ph.width * k,
      x0 = 1420 - w / 2,
      y0 = 150,
      go = seg(s, 2.6 * BT, 4 * BT),
      pop = ease.back(seg(s, 4 * BT, 4 * BT + 0.35));
    rays(g, s, '#7d0c26', '#950f2d', 1420, 560);
    at(g, 1420, y0 + 380, lerp(0.05, 0.02, ease.out(seg(s, 0, 0.4))), lerp(1.25, 1, ease.out(seg(s, 0, 0.25))), () => {
      g.translate(-1420, -y0 - 380);
      g.fillStyle = 'rgba(10,0,4,.4)';
      g.fillRect(x0 - 26 + 24, y0 - 26 + 30, w + 52, 812 + 40);
      g.fillStyle = '#fff';
      g.fillRect(x0 - 26, y0 - 26, w + 52, 812 + 40);
      g.drawImage(ph, x0, y0, w, 760);
      const cutX = x0 + w * go;
      g.save();
      g.beginPath();
      g.rect(x0, y0, cutX - x0, 760);
      g.clip();
      g.fillStyle = '#ffc94a';
      g.fillRect(x0, y0, w, 760);
      const o = P.off,
        c = cast.miko.cut;
      if (pop <= 0) g.drawImage(c, x0 + o.x * k, y0 + o.y * k, c.width * k, c.height * k);
      g.restore();
      if (go > 0 && go < 1) {
        g.fillStyle = '#fff';
        g.fillRect(cutX - 5, y0 - 30, 10, 820);
        const q = g.createLinearGradient(cutX - 160, 0, cutX, 0);
        q.addColorStop(0, 'rgba(255,255,255,0)');
        q.addColorStop(1, 'rgba(255,255,255,.5)');
        g.fillStyle = q;
        g.fillRect(max(x0, cutX - 160), y0, min(160, cutX - x0), 760);
      }
      if (pop > 0) {
        const c = P.miko,
          cx = x0 + (P.off.x + cast.miko.cut.width / 2) * k,
          cy = y0 + (P.off.y + cast.miko.cut.height) * k;
        stand(g, c, cx, cy + 9 + 30 * pop, { s: 1 + 0.2 * pop, r: 0.03 * sin(s * 5) * pop });
      }
    });
    say(g, ['One photo.'], { x: 110, y: 430, size: 126, t: s });
    say(g, ['Your pet is cut out', 'on your own phone.'], { x: 110, y: 610, size: 62, font: SANS, weight: 700, color: '#fff', t: s - 4 * BT, lh: 1.25 });
    say(g, ['The photo never leaves it.'], { x: 110, y: 790, size: 48, font: SANS, weight: 600, color: C.sun, t: s - 5.4 * BT });
  }],
  [10, 'whip', (g, s) => {
    const i = clamp(floor(s / (1.5 * BT)), 0, 3),
      u = s - i * 1.5 * BT,
      [a, b] = GC[i];
    rays(g, s, a, b, 1300, 560);
    say(g, ['Pick', 'a movie.'], { x: 110, y: 400, size: 150, t: s, shadow: 8 });
    slam(g, GN[i], { x: 110, y: 760, size: [96, 62, 80, 96][i], font: ['Bangers', 'Michroma', '"Special Elite"', 'Lobster'][i], color: '#fff', t: u, align: 'left', from: 1.3, shadow: 6, w: 700 });
    const k = 1 - 0.02 * beat(u);
    at(g, 1610, 560, 0.07, lerp(0.86, 1, ease.back(seg(u, 0, 0.22))) * k, () => {
      g.fillStyle = 'rgba(10,0,4,.4)';
      g.fillRect(-237 + 26, -420 + 30, 474, 840);
      g.fillStyle = C.sun;
      g.fillRect(-250, -433, 500, 866);
      whole(g, M['m' + i], cue(M['m' + i], 5, 0.25 + 0.2 * u), 0, 0, 840);
    });
    phone(g, 1120, 556, 930, -0.04, () => {
      g.drawImage(UI['m-genre' + i].img, 0, 0, 390, 844);
    });
    const G = UI['m-genre0'].genres,
      px = 1120 + (((i % 2) + 0.62) * G[2] * 0.5 + G[0] - 195) * (930 / 844),
      py = 556 + ((floor(i / 2) + 0.6) * G[3] * 0.5 + G[1] - 422) * (930 / 844);
    hand(g, px, py - 20, Math.exp(-max(0, u) * 8));
  }],
  [12, 'drape', (g, s) => {
    const T = M.miko;
    hall(g, T, cue(T, 1, 0.08 + 0.8 * seg(s, 0, BAR)), s, 0.98 + 0.08 * ease.io(s / BAR));
    seats(g, s, 0.6);
  }],
  [13, 'cut', (g, s) => {
    const T = M.big1;
    close(g, T, cue(T, 2, 0.42 + 0.22 * s), 0.6 - 0.03 * s, 1.04 + 0.1 * s, 0.44);
    slam(g, 'Miko heard it.', { y: 930, size: 120, font: 'Michroma', color: '#fff', stroke: 14, ink: '#1c0a3a', t: s - BT, from: 1.2 });
  }],
  [14, 'cut', (g, s) => {
    fill(g, C.ink);
    [0, 1, 2].forEach(i => {
      const p = ease.out(seg(s, i * BT * 0.25 - 0.1, i * BT * 0.25 + 0.1));
      if (p <= 0) return;
      g.save();
      g.translate(0, (1 - p) * (i % 2 ? -H : H));
      const T = M['m' + [0, 1, 2][i]];
      T.frame(cue(T, 3, clamp(0.3 + 0.24 * s, 0, 0.93)));
      const w = 632;
      g.drawImage(T.cv, 0, T.cv.height * 0.04, T.cv.width, (T.cv.width * H) / w, 6 + i * 638, 0, w, H);
      g.restore();
    });
  }],
  [15, 'cut', (g, s) => {
    const T = M.miko;
    hall(g, T, cue(T, 5, 0.1 + 0.26 * s), s, 1.1 - 0.12 * ease.io(s / BAR));
    seats(g, s, 1.5);
    confetti(g, s - 0.1, 70);
  }],
  [16, 'whip', (g, s) => {
    rays(g, s, '#0e5a63', '#137380', W / 2, 520);
    say(g, ['A ticket costs RM 9.90.'], { x: W / 2, y: 190, size: 112, align: 'center', color: '#fff', t: s, shadow: 7 });
    const parts = [
        [1040, 'RM 8.75', 'for vet bills', C.sun],
        [330, 'RM 1', 'to run PetFinder.my', '#fff'],
        [250, 'RM 0.15', 'payment fee', C.pink],
      ],
      tear = s - 3 * BT,
      k = lerp(1.35, 1, ease.out(seg(s, 0, 0.2)));
    let x = -810;
    at(g, W / 2, 590, -0.025, k, () => {
      parts.forEach(([w, a, b, c], i) => {
        const go = ease.back(seg(tear - i * 0.06, 0, 0.35)),
          dx = go * [-26, 26, 74][i],
          dy = go * [0, 34, -26][i],
          r = go * [-0.01, 0.045, -0.05][i];
        at(g, x + w / 2 + dx, dy, r, 1, () => {
          g.fillStyle = 'rgba(0,20,24,.4)';
          g.fillRect(-w / 2 + 18, -200 + 24, w, 400);
          g.fillStyle = go > 0 ? c : C.sun;
          g.beginPath();
          g.rect(-w / 2, -200, w, 400);
          g.fill();
          g.fillStyle = '#0e5a63';
          for (let q = 0; q < 9; q++) for (const e of [i === 0 ? -1 : 0, i === 2 ? 1 : 0]) if (e) {
            g.beginPath();
            g.arc((e * w) / 2, -178 + q * 44.5, 13, 0, 7);
            g.fill();
          }
          if (go > 0) {
            g.fillStyle = C.ink;
            g.textAlign = 'center';
            {
              g.font = `400 ${[200, 72, 47][i]}px ${SHOW}`;
              g.fillText(a, 0, i ? 0 : 40);
              g.font = `700 ${i ? 32 : 58}px ${SANS}`;
              b.length > 14 && i ? (g.fillText('to run', 0, 58), g.fillText('PetFinder.my', 0, 96)) : g.fillText(b, 0, i ? 58 : 130);
            }
            g.textAlign = 'left';
          }
        });
        x += w;
      });
      if (tear <= 0) {
        g.fillStyle = C.ink;
        g.textAlign = 'center';
        g.font = `400 190px ${SHOW}`;
        g.fillText('Admit one pet', 0, 62);
        g.lineWidth = 6;
        g.strokeStyle = C.ink;
        g.strokeRect(-765, -168, 1530, 336);
        g.textAlign = 'left';
      }
    });
    say(g, ['Plus: HD video, all four movies and an extra scene.'], { x: W / 2, y: 930, size: 52, font: SANS, weight: 700, color: '#fff', align: 'center', t: s - 5 * BT });
    tag(g, 'Demo: payments are simulated');
  }],
  [18, 'whip', (g, s) => {
    rays(g, s, '#b3122f', '#c91d3b', 420, 620);
    const u = s - 3 * BT,
      n = clamp(floor(u / (BT / 2)) + 1, 0, 8),
      shop = seg(s, BT, BT + 0.25),
      v = 50 * ease.out(shop) + 8.75 * (n - (n && 1) + (n ? ease.out(seg(u - (n - 1) * (BT / 2), 0, 0.15)) : 0)),
      paid = s - 7 * BT,
      X = 760,
      Y = 520,
      Wd = 1040;
    stand(g, P.arangSt, 420, 1010, { s: 1 + 0.03 * beat(s), sy: 1 - 0.03 * beat(s), r: 0.02 * sin(s * 5) });
    say(g, ['Arang’s vet bill'], { x: X, y: 330, size: 110, t: s, color: '#fff', shadow: 7 });
    g.fillStyle = C.ink;
    rr(g, X - 14, Y - 14, Wd + 28, 148, 74);
    g.fill();
    g.save();
    rr(g, X, Y, Wd, 120, 60);
    g.clip();
    g.fillStyle = 'rgba(255,255,255,.16)';
    g.fillRect(X, Y, Wd, 120);
    g.fillStyle = '#7fd6e0';
    g.fillRect(X, Y, (Wd * min(v, 50)) / 120, 120);
    g.fillStyle = C.sun;
    g.fillRect(X + (Wd * 50) / 120, Y, (Wd * max(0, v - 50)) / 120, 120);
    g.fillStyle = C.ink;
    for (let i = 1; i < n; i++) g.fillRect(X + (Wd * (50 + 8.75 * i)) / 120 - 2, Y, 4, 120);
    g.restore();
    g.font = `700 46px ${SANS}`;
    g.fillStyle = C.ink;
    if (shop > 0.8) g.fillText('A shop: RM 50', X + 44, Y + 76);
    say(g, [`RM ${num(v, v % 1 > 0.004 && v < 119.99 ? 2 : 0)} of RM 120`], { x: X, y: 790, size: 88, t: 9, color: C.sun });
    say(g, ['One shop opens it. Eight tickets close it.'], { x: X, y: 890, size: 50, font: SANS, weight: 700, color: '#fff', t: s - 3 * BT });
    for (let i = 0; i < 8; i++) {
      const q = seg(u - i * (BT / 2), -0.42, 0);
      if (q <= 0 || q >= 1) continue;
      const e = ease.in(q);
      at(g, lerp(1500 - i * 60, X + (Wd * (50 + 8.75 * (i + 0.5))) / 120, e), lerp(-90, Y + 40, e), 0.4 - 0.4 * q + (i % 2 ? 0.2 : -0.2), 1.1, () => {
        g.fillStyle = C.sun;
        g.strokeStyle = C.ink;
        g.lineWidth = 6;
        rr(g, -85, -42, 170, 84, 10);
        g.fill();
        g.stroke();
        g.fillStyle = C.ink;
        g.textAlign = 'center';
        g.font = `400 40px ${SHOW}`;
        g.fillText('8.75', 0, 15);
        g.textAlign = 'left';
      });
    }
    stamp(g, 'PAID', 1560, 480, 150, -0.16, paid);
    confetti(g, paid, 90);
    tag(g, 'Demo: payments are simulated');
  }],
  [20, 'cut', (g, s) => {
    fill(g, '#0d0208');
    const line = ['cloud', 'roti', 'momo', 'arang', 'santan', 'oyen'],
      X = i => 210 + i * 300,
      look = s < 4 * BT ? [0, 1, 2, 4][clamp(floor(s / BT), 0, 3)] : 3,
      from = s < 4 * BT ? [0, 0, 1, 2][clamp(floor(s / BT), 0, 3)] : 4,
      since = s < 4 * BT ? s % BT : s - 4 * BT,
      bx = lerp(X(from), X(look), ease.out(seg(since, 0, 0.24)));
    beam(g, bx, 985, 190, 0.42);
    line.forEach((id, i) => {
      const d = abs(X(i) - bx),
        a = 0.13 + 0.87 * clamp(1 - d / 210);
      g.save();
      g.filter = `brightness(${a})`;
      stand(g, P['row_' + id], X(i), 985, { s: 1 + 0.06 * clamp(1 - d / 210) });
      g.restore();
    });
    say(g, ['Who gets the part?'], { x: W / 2, y: 200, size: 130, align: 'center', t: s, out: s - 3.6 * BT });
    say(g, ['Not the cutest. The one', 'likely to wait the longest.'], { x: W / 2, y: 180, size: 100, align: 'center', t: s - 4 * BT });
  }],
  [22, 'whip', (g, s) => {
    fill(g, '#24061a');
    say(g, ['Animals likely to wait long: vet bill paid within a year'], { x: W / 2, y: 130, size: 58, font: SANS, weight: 700, color: '#fff', align: 'center', t: s });
    [
      ['Visitors choose', 7, '#8d5a72', 'cloud'],
      ['Smallest bill first', 25, '#c98aa0', 'kelabu'],
      ['Our rule', 31, C.sun, 'arang'],
    ].forEach(([l, n, c, who], i) => {
      const t = s - (0.5 + i) * BT,
        p = ease.back(seg(t, 0, 0.5)),
        h = 14 * n * p,
        x = 400 + i * 560,
        y = 880;
      if (t < 0) return;
      g.fillStyle = c;
      g.fillRect(x - 150, y - h, 300, h);
      stand(g, P['bar_' + who], x, y - h + 12, { s: 1 + (i === 2 ? 0.05 * beat(s) : 0) });
      g.textAlign = 'center';
      g.font = `400 ${i === 2 ? 130 : 100}px ${SHOW}`;
      g.fillStyle = i === 0 ? '#fff' : C.ink;
      g.fillText(num(n * clamp(p)) + '%', x, i === 0 ? y - 14 : y - h + 150);
      g.font = `700 42px ${SANS}`;
      g.fillStyle = i === 2 ? C.sun : '#fff';
      g.fillText(l, x, y + 62);
      g.textAlign = 'left';
    });
    small(g, 'Simulated first year on real PetFinder.my listings. The price: 45% less money than when visitors choose.', 1026);
  }],
  [24, 'flash', (g, s) => {
    rays(g, s, '#137380', '#1a8a99', 600, 560);
    const p = ease.out(seg(s, 0, 0.35)),
      z = ease.io(seg(s, 0.9 * BT, 2 * BT)),
      w = lerp(860, 470, z),
      f = page(g, 'd-pick', lerp(2500, 1400, p), 560, 940, 780, 0.025, [lerp(20, 40, z), lerp(110, 415, z), w]),
      r = UI['d-pick'].pick,
      [x, y] = f(r[0] + 304, r[1] + 108);
    if (z >= 1) ring(g, x, y, 150, 195, s - 2.1 * BT);
    say(g, ['Rescuers add', 'a photo and', 'a vet bill.'], { x: 100, y: 370, size: 94, t: s, color: '#fff', shadow: 7 });
    say(g, ['A model suggests', 'the best photo.'], { x: 100, y: 810, size: 54, font: SANS, weight: 700, color: C.sun, t: s - 2 * BT, lh: 1.2 });
  }],
  [25.25, 'whip', (g, s) => {
    rays(g, s, '#b3122f', '#c91d3b', 1400, 560);
    const z = ease.io(seg(s, 0.2, 1)),
      f = page(g, 'd-dup', 660, 540, 1080, 760, -0.02, [lerp(20, 36, z), lerp(240, 370, z), lerp(1100, 700, z)]),
      _ = f;
    const q = ease.back(seg(s, 1.7 * BT, 1.7 * BT + 0.3));
    if (q > 0) at(g, 660, 640, 0.03, q, () => {
      rr(g, -470, -230, 940, 460, 26);
      g.fillStyle = '#fff';
      g.fill();
      g.lineWidth = 12;
      g.strokeStyle = C.hot;
      g.stroke();
      stand(g, P.twin, -200, 105);
      stand(g, P.twin, 200, 105, { flip: -1 });
      g.fillStyle = C.ink;
      g.textAlign = 'center';
      g.font = `700 110px ${SANS}`;
      g.fillText('=', 0, 0);
      g.font = `700 40px ${SANS}`;
      g.fillText('“This photo looks the same as Arang’s listing.”', 0, 180);
      g.textAlign = 'left';
    });
    say(g, ['Copied', 'photos', 'get flagged.'], { x: 1290, y: 400, size: 112, t: s, color: '#fff', shadow: 7, w: 590 });
  }],
  [26.25, 'whip', (g, s) => {
    rays(g, s, '#4a1a6b', '#5c2584', 600, 560);
    const z = ease.io(seg(s, 0.1, 1)),
      f = page(g, 'd-review', 1330, 540, 1050, 760, 0.02, [lerp(30, 45, z), lerp(260, 345, z), lerp(900, 720, z)]),
      r = UI['d-review'].ok,
      [x, y] = f(r[0] + r[2] / 2, r[1] + r[3] / 2),
      q = ease.io(seg(s, BT, 2 * BT));
    say(g, ['A person calls', 'the clinic.', 'Then it opens.'], { x: 90, y: 400, size: 86, t: s, color: '#fff', shadow: 7, w: 660 });
    hand(g, lerp(1900, x, q), lerp(1150, y, q), Math.exp(-abs(s - 2.05 * BT) * 12));
    stamp(g, 'APPROVED', 1420, 470, 120, -0.14, s - 2.5 * BT, '#0e7a4d');
  }],
  [27.25, 'whip', (g, s) => {
    const m = s < 1.5 * BT ? 0 : 1,
      u = m ? s - 1.5 * BT : s,
      k = m ? abs(cos((PI / 2) * (1 - ease.out(seg(u, 0, 0.2))) )) : 1;
    rays(g, s, '#c98a1b', '#dba02e', W / 2, 560);
    g.save();
    g.translate(W / 2, 0);
    g.scale(max(0.03, k), 1);
    g.translate(-W / 2, 0);
    page(g, m ? 'd-malay' : 'd-studio', W / 2, 610, 1300, 780, 0, [0, 0, 1280]);
    g.restore();
    slam(g, m ? 'Bahasa Melayu' : 'English', { y: 120, size: 120, t: u, color: '#fff', stroke: 12, from: 1.3 });
  }],
  [28, 'flash', (g, s) => {
    rays(g, s, '#7d0c26', '#950f2d', 1400, 560);
    slam(g, 'RM 0', { x: 640, y: 500, size: 440, t: s, w: 1000 });
    say(g, ['to film a trailer.'], { x: 640, y: 780, size: 100, align: 'center', color: '#fff', t: s - BT });
    say(g, ['The visitor’s own device does the work.'], { x: 640, y: 880, size: 48, font: SANS, weight: 700, color: C.sun, align: 'center', t: s - 2 * BT });
    phone(g, 1510, 550, 900, 0.07 + 0.01 * sin(s * 3), () => {
      const [x, y, w, h] = UI['m-top'].screen;
      g.save();
            g.drawImage(UI['m-top'].img, 0, 0, 390, 844);
      M.m3.frame(cue(M.m3, 4, 0.1 + 0.3 * s));
      g.drawImage(M.m3.cv, x, y, w, h);
      g.restore();
      g.drawImage(UI['m-top'].img, 0, 776 * 3, 1170, 68 * 3, 0, 776, 390, 68);
    });
  }],
  [29.25, 'whip', (g, s) => {
    rays(g, s, '#0e5a63', '#137380', W / 2, 480);
    say(g, ['1,000 trailers'], { x: 500, y: 400, size: 108, align: 'center', color: '#fff', t: s, shadow: 7, w: 900 });
    say(g, ['RM 97'], { x: 1430, y: 420, size: 240, align: 'center', color: C.sun, t: s - BT, shadow: 10 });
    say(g, ['from tickets for vet bills'], { x: 1420, y: 520, size: 48, font: SANS, weight: 700, align: 'center', color: '#fff', t: s - BT });
    say(g, ['if 1.4% of people buy one.'], { x: 500, y: 500, size: 48, font: SANS, weight: 700, align: 'center', color: '#fff', t: s - 0.5 * BT });
    if (s > 2.2 * BT) {
      const p = ease.out(seg(s, 2.2 * BT, 2.5 * BT));
      fill(g, C.sun, -60, lerp(H + 10, 650, p), W + 120, 500);
      say(g, ['That 1.4% is our guess.', 'A trial of 3,000 trailers will tell.'], { x: W / 2, y: 790, size: 92, align: 'center', color: C.ink, t: s - 2.5 * BT, lh: 1.2 });
    }
  }],
  ...[
    ['Your cat.', 'w0', 'w1'],
    ['Your dog.', 'w2', 'w3'],
    ['Their movie.', 'w4', 'w5'],
  ].map(([str, a, b], i) => [31 + i * 0.25, 'cut', (g, s) => {
    [a, b].forEach((k, j) => {
      const { T, at: sec, cy, cx } = M[k];
      g.save();
      g.beginPath();
      g.moveTo(j ? 1030 : -60, -60);
      g.lineTo(j ? W + 60 : 1016, -60);
      g.lineTo(j ? W + 60 : 890, H + 60);
      g.lineTo(j ? 904 : -60, H + 60);
      g.clip();
      close(g, T, sec + s, cy, 1.05 + 0.25 * s, cx, j ? 890 : -60, -30, 1100, H + 60);
      g.restore();
    });
    slam(g, str, { y: 860, size: 210, t: s, color: C.sun, stroke: 18, shadow: 12, from: 1.35 });
  }]),
  [31.75, 'cut', (g, s) => {
    rays(g, s, '#e0a526', '#f3bd3c', 1500, 700);
    stand(g, P.star, 1560, 1070, { s: 1 + 0.04 * beat(s) });
    slam(g, 'One vet bill', { x: 620, y: 430, size: 170, t: s, from: 1.15, color: C.ink, shadow: 0, w: 1000 });
    slam(g, 'less.', { x: 620, y: 640, size: 220, t: s - 0.5 * BT, from: 1.4, color: C.hot, shadow: 0, w: 1000 });
  }],
  [32, 'cut', (g, s) => {
    fill(g, '#5a0a1e');
    g.drawImage(P.cloth, -20, -10, 990, H + 20);
    g.save();
    g.translate(W, 0);
    g.scale(-1, 1);
    g.drawImage(P.cloth, -20, -10, 990, H + 20);
    g.restore();
    const q = g.createRadialGradient(W / 2, 500, 80, W / 2, 500, 900);
    q.addColorStop(0, 'rgba(255,214,150,.55)');
    q.addColorStop(1, 'rgba(30,0,10,.5)');
    fill(g, q);
    const p2 = ease.io(seg(s, 4 * BT, 5 * BT)); // the cast makes room for the address
    [
      ['kopi', 170], ['belang', 420], ['cloud', 690], ['arang', 960], ['miko', 1230], ['oyen', 1500], ['santan', 1750],
    ].forEach(([id, x], i) => {
      const t = s - abs(i - 3) * 0.12,
        p = ease.back(seg(t, 0, 0.4)),
        bow = ease.io(seg(s, 2 * BT, 2.5 * BT)) * (1 - ease.io(seg(s, 3 * BT, 3.5 * BT)));
      if (t < 0) return;
      stand(g, P['end_' + id], x, 1045 + (1 - p) * 700, { sy: 1 - 0.14 * bow - 0.025 * beat(s), r: 0.02 * sin(s * 4 + i) });
    });
    g.fillStyle = '#2a0612';
    g.fillRect(-60, 1030, W + 120, 120);
    for (let i = 0; i < 20; i++) {
      g.fillStyle = C.sun;
      g.beginPath();
      g.ellipse(50 + i * 96, 1036, 26, 14, 0, PI, 0);
      g.fill();
    }
    valance(g);
    if (p2 < 1) {
      g.save();
      g.globalAlpha *= 1 - p2;
      slam(g, 'Double Feature', { y: 330, size: 190, t: s, stroke: 14 });
      g.restore();
    }
    if (p2 > 0) {
      g.save();
      g.globalAlpha *= p2;
      g.fillStyle = 'rgba(28,6,16,.94)';
      rr(g, 190, 150, 1540, 470, 34);
      g.fill();
      g.lineWidth = 8;
      g.strokeStyle = C.sun;
      g.stroke();
      g.restore();
      say(g, ['Put your pet', 'in a movie.'], { x: 260, y: 300, size: 122, t: s - 4.2 * BT });
      say(g, ['double-feature-pets.pages.dev'], { x: 260, y: 550, size: 60, font: SANS, weight: 700, color: '#fff', t: s - 5.5 * BT, w: 960 });
      const z = ease.back(seg(s, 5 * BT, 5 * BT + 0.3));
      if (z > 0) at(g, 1510, 385, 0, z, () => {
        g.drawImage(P.qr, -180, -180, 360, 360);
      });
    }
    confetti(g, s, 130);
    if (s > 8 * BT) {
      g.save();
      g.globalAlpha *= seg(s, 8 * BT, 9 * BT);
      g.fillStyle = 'rgba(20,4,10,.9)';
      g.fillRect(-60, 938, W + 120, 200);
      small(g, 'Rescue profiles, shops and payments in this demo are made up. No real money moves.', 978, C.sun);
      small(g, 'Data: PetFinder.my. Pet photos: Oxford-IIIT Pet Dataset, CC BY-SA 4.0.', 1020, '#fff');
      small(g, 'Music: “Very Important Pineapple” by Scoobadive. Music and sounds: Epidemic Sound. Computer voice: Kokoro.', 1060, '#fff');
      g.restore();
    }
    drapes(g, 1 - ease.io(seg(s, 4 * BAR - 0.2, 4 * BAR + 0.9)), s);
  }],
];
export const END = 56 * BAR + 1.5;
/** The shots above keep their own bars; here they get their place in the film, and the recording goes between them. */
async function arrange() {
  [CAM, CUTS] = await Promise.all(['/cam/cam.json', '/film/cuts.json'].map(u => fetch(u).then(r => r.json())));
  const take = (a, b, to) => SHOTS.filter(q => q[0] >= a && q[0] < b).map(q => [q[0] - a + to, ...q.slice(1)]),
    all = [
      ...take(0, 10, 0), ...take(12, 16, 20), ...take(16, 18, 24), ...take(18, 20, 30), ...take(20, 24, 32), ...MODELS, ...take(27.25, 28, 47.25), ...take(28, 32, 48), ...take(32, 40, 52),
      ...CUTS.map(c => Object.assign([c.bar, c.bar === 17 ? 'cut' : 'whip', (g, s) => camera(g, s, c)], { still: true })),
    ].sort((a, b) => a[0] - b[0]);
  SHOTS.splice(0, SHOTS.length, ...all);
}

/** Many trailers on a tilted wall that slides. */
function wall(g, s, dark) {
  fill(g, C.ink);
  at(g, W / 2, H / 2, -0.2, 1.12 + 0.03 * s, () => {
    for (let c = -4; c <= 4; c++)
      for (let r = -2; r <= 2; r++) {
        const i = (((c * 5 + r * 3) % P.posters.length) + P.posters.length) % P.posters.length,
          y = r * 510 + (c % 2 ? 1 : -1) * (s * 70 + 60) + (c % 2 ? 0 : 200);
        g.drawImage(P.posters[i], c * 290 - 135, y - 240, 270, 480);
      }
  });
  fill(g, `rgba(28,6,16,${dark * ease.out(seg(s, 0, 0.5))})`);
}

// ---------- transitions
const A = make(W, H),
  B = make(W, H);
const DUR = { whip: 0.3, zoom: 0.26, drape: 0.9, flash: 0.16, cut: 0 };
const paint = (cv, i, T) => {
  const g = cv.getContext('2d');
  g.setTransform(1, 0, 0, 1, 0, 0);
  g.globalAlpha = 1;
  g.globalCompositeOperation = 'source-over';
  g.filter = 'none';
  g.save();
  SHOTS[i][2](g, T - SHOTS[i][0] * BAR);
  g.restore();
};
const smear = (g, c, x, d, n = 9) => {
  for (let k = 0; k < n; k++) {
    g.globalAlpha = 1 / (k + 1);
    g.drawImage(c, x + d * (k / n - 0.5), 0);
  }
  g.globalAlpha = 1;
};
export function render(g, T) {
  let i = SHOTS.length - 1;
  while (i > 0 && SHOTS[i][0] * BAR > T + 1e-6) i--;
  const nx = SHOTS[i + 1],
    nk = nx && nx[1],
    nd = nk ? DUR[nk] : 0;
  g.setTransform(1, 0, 0, 1, 0, 0);
  const inNext = nx && nk !== 'flash' && nd && T > nx[0] * BAR - nd / 2,
    k = SHOTS[i][1],
    d = k ? DUR[k] : 0,
    inPrev = i > 0 && k !== 'flash' && d && T < SHOTS[i][0] * BAR + d / 2;
  if (inNext || inPrev) {
    const j = inNext ? i + 1 : i,
      kind = SHOTS[j][1],
      D = DUR[kind],
      p = (T - (SHOTS[j][0] * BAR - D / 2)) / D,
      dir = j % 2 ? 1 : -1;
    if (kind !== 'drape' || p < 0.5) paint(A, j - 1, T);
    if (kind !== 'drape' || p >= 0.5) paint(B, j, T);
    if (kind === 'whip') {
      const q = p < 0.5 ? 4 * p ** 3 : 1 - (2 - 2 * p) ** 3 / 2,
        v = sin(PI * p) * 420;
      smear(g, A, -dir * q * W, v);
      g.save();
      g.beginPath();
      dir > 0 ? g.rect(W - q * W, 0, W, H) : g.rect(0, 0, q * W, H);
      g.clip();
      smear(g, B, dir * (1 - q) * W, v);
      g.restore();
    } else if (kind === 'zoom') {
      const z = (c, s, a) => {
        g.globalAlpha = a;
        g.drawImage(c, W / 2 - (W * s) / 2, H / 2 - (H * s) / 2, W * s, H * s);
        g.globalAlpha = 1;
      };
      if (p < 0.5) for (let q = 0; q < 6; q++) z(A, 1 + p * (1 + q * 0.12), 1 / (q + 1));
      else for (let q = 0; q < 6; q++) z(B, 1 + (1 - p) * (0.5 + q * 0.1), 1 / (q + 1));
    } else {
      g.drawImage(p < 0.5 ? A : B, 0, 0);
      drapes(g, abs(p * 2 - 1) ** 1.6, T);
    }
  } else {
    paint(A, i, T);
    const s = T - SHOTS[i][0] * BAR,
      b = T > 4 * BAR && !SHOTS[i].still && !(T > 32 * BAR && T < 40 * BAR) ? 0.011 * beat(T) : 0,
      hit = [4, 6, 24, 48].reduce((m, q) => max(m, T >= q * BAR ? Math.exp(-(T - q * BAR) * 9) : 0), 0),
      z = 1 + b + 0.03 * hit,
      sx = hit * 14 * sin(T * 90),
      sy = hit * 11 * cos(T * 77);
    g.drawImage(A, W / 2 - (W * z) / 2 + sx, H / 2 - (H * z) / 2 + sy, W * z, H * z);
    if (k === 'flash' && s < 0.16) fill(g, `rgba(255,248,225,${0.6 * (1 - s / 0.16) ** 2})`);
  }
  // one look for the whole film
  if (!SHOTS[i].still) g.drawImage(P.vignette, 0, 0);
  const n = floor(T * 24);
  g.globalAlpha = 0.045;
  g.globalCompositeOperation = 'overlay';
  g.drawImage(P.grain, -floor(200 * noise(n)), -floor(200 * noise(n + 7)));
  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = 1;
  const f = seg(T, END - 0.5, END - 0.1);
  if (f) fill(g, `rgba(0,0,0,${f})`);
}

/** Finds where the cut-out sits in its photo (the site only keeps the trimmed picture). */
function offset(photo, cut) {
  const q = 8,
    small = c => {
      const s = make(c.width / q, c.height / q),
        g = s.getContext('2d', { willReadFrequently: true });
      g.drawImage(c, 0, 0, s.width, s.height);
      return { w: s.width, h: s.height, d: g.getImageData(0, 0, s.width, s.height).data };
    },
    a = small(photo),
    b = small(cut);
  let best = [1e18, 0, 0];
  for (let y = 0; y <= max(0, a.h - b.h); y++)
    for (let x = 0; x <= max(0, a.w - b.w); x++) {
      let e = 0;
      for (let j = 0; j < b.h; j += 2)
        for (let i = 0; i < b.w; i += 2) {
          const o = (j * b.w + i) * 4;
          if (b.d[o + 3] < 250) continue;
          const u = ((y + j) * a.w + x + i) * 4;
          e += abs(b.d[o] - a.d[u]) + abs(b.d[o + 1] - a.d[u + 1]) + abs(b.d[o + 2] - a.d[u + 2]);
        }
      if (e < best[0]) best = [e, x * q, y * q];
    }
  return { x: best[1], y: best[2] };
}
export async function init() {
  await arrange();
  await Promise.all([loadCast(), loadWait()]);
  const info = await (await fetch('/ui/info.json')).json();
  await Promise.all(Object.entries(info).map(async ([k, v]) => {
    const img = new Image();
    img.src = `/ui/${k}.png`;
    await img.decode();
    UI[k] = { img: await createImageBitmap(img), ...v };
  }));
  for (const f of ['Limelight', 'Bangers', 'Michroma', '"Special Elite"', 'Lobster']) await document.fonts.load(`40px ${f}`);
  for (const w of [600, 700]) await document.fonts.load(`${w} 40px ${SANS}`);
  // cloth
  P.cloth = make(1000, 1100);
  {
    const g = P.cloth.getContext('2d');
    for (let x = 0; x < 1000; x++) {
      const v = 0.5 + 0.5 * sin(x / 21 + 1.2 * sin(x / 90)),
        q = 0.25 + 0.75 * v;
      g.fillStyle = `rgb(${60 + 135 * q},${4 + 14 * q},${20 + 30 * q})`;
      g.fillRect(x, 0, 1, 1100);
    }
    const s = g.createLinearGradient(0, 0, 0, 1100);
    s.addColorStop(0, 'rgba(20,0,8,.55)');
    s.addColorStop(0.3, 'rgba(20,0,8,0)');
    s.addColorStop(1, 'rgba(20,0,8,.5)');
    g.fillStyle = s;
    g.fillRect(0, 0, 1000, 1100);
    g.fillStyle = C.sun;
    g.fillRect(986, 0, 14, 1100);
  }
  P.valance = make(W, 170);
  {
    const g = P.valance.getContext('2d');
    for (let i = 0; i < 10; i++) {
      g.fillStyle = '#8e0d28';
      g.beginPath();
      g.ellipse(96 + i * 192, 40, 100, 104, 0, 0, 7);
      g.fill();
      g.lineWidth = 9;
      g.strokeStyle = C.sun;
      g.stroke();
    }
    g.fillStyle = '#6d0a20';
    g.fillRect(0, 0, W, 52);
    g.fillStyle = C.sun;
    g.fillRect(0, 48, W, 8);
  }
  P.vignette = make(W, H);
  {
    const g = P.vignette.getContext('2d'),
      q = g.createRadialGradient(W / 2, H / 2, 620, W / 2, H / 2, 1180);
    q.addColorStop(0, 'rgba(10,0,6,0)');
    q.addColorStop(1, 'rgba(10,0,6,.34)');
    g.fillStyle = q;
    g.fillRect(0, 0, W, H);
  }
  P.grain = make(W + 200, H + 200);
  {
    const g = P.grain.getContext('2d'),
      t = make(512, 512),
      q = t.getContext('2d'),
      d = q.createImageData(512, 512);
    let r = 7;
    for (let i = 0; i < d.data.length; i += 4) {
      r = (r * 1103515245 + 12345) & 0x7fffffff;
      d.data[i] = d.data[i + 1] = d.data[i + 2] = (r >> 16) & 255;
      d.data[i + 3] = 255;
    }
    q.putImageData(d, 0, 0);
    g.fillStyle = g.createPattern(t, 'repeat');
    g.fillRect(0, 0, P.grain.width, P.grain.height);
  }
  // cast
  P.arang = sticker(cast.arang.cut, 880, 0);
  P.arangSt = sticker(cast.arang.cut, 760, 10);
  P.twin = sticker(cast.arang.cut, 300, 0);
  const aw = P.arang.width,
    left = 1330 - aw / 2,
    top = 1000 - 880;
  P.arangBox = { ex: left + aw * EYES.x, ey: top + 880 * EYES.y, ew: aw * EYES.w };
  P.eyes = [P.arangBox.ex, P.arangBox.ey];
  for (const id of ['cloud', 'roti', 'momo', 'arang', 'santan', 'oyen', 'kelabu']) P['row_' + id] = sticker(cast[id].cut, min(520, (300 * cast[id].cut.height) / cast[id].cut.width), 0);
  for (const id of ['cloud', 'kelabu', 'arang']) P['bar_' + id] = sticker(cast[id].cut, 250, 6);
  for (const id of ['kopi', 'belang', 'cloud', 'arang', 'miko', 'oyen', 'santan']) P['end_' + id] = sticker(cast[id].cut, id === 'miko' ? 380 : min(430, (290 * cast[id].cut.height) / cast[id].cut.width), 7);
  P.pair = await Promise.all(['Maine_Coon_25', 'Maine_Coon_24'].map(async f => { // two photos of the rescuer who comes next, as prints
    const b = await createImageBitmap(await (await fetch(`/photos/${f}.jpg`)).blob()),
      c = make(420, 520),
      q = c.getContext('2d'),
      k = max(384 / b.width, 484 / b.height);
    q.fillStyle = '#fff';
    q.fillRect(0, 0, 420, 520);
    q.beginPath();
    q.rect(18, 18, 384, 484);
    q.clip();
    q.drawImage(b, 210 - (b.width * k) / 2, 260 - (b.height * k) / 2, b.width * k, b.height * k);
    return c;
  }));
  P.off = offset(photos.miko, cast.miko.cut);
  P.miko = sticker(cast.miko.cut, (cast.miko.cut.height * 760) / photos.miko.height, 9);
  // the audience: dark shapes of the cast, seen from behind
  P.crowd = ['belang', 'momo', 'oyen', 'santan', 'miko', 'kelabu', 'cloud', 'arang'].map((id, i) => {
    const h = 300 + 40 * (i % 3),
      c = sticker(cast[id].cut, h, 4, '#d06a80'),
      g = c.getContext('2d');
    g.globalCompositeOperation = 'source-atop';
    g.fillStyle = 'rgba(16,3,10,.93)';
    g.fillRect(4, 9, c.width, c.height);
    return [c, 20 + i * 235 + 60 * noise(i) - 30, 215 + 40 * (i % 2)];
  });
  P.qr = make(400, 400);
  qr(P.qr.getContext('2d'), HOME, 0, 0, 400, C.ink, '#fff');
  P.star = sticker(cast.arang.cut, 1000, 12);
  shades(P.star.getContext('2d'), 12 + (P.star.width - 24) * EYES.x, 12 + 1000 * EYES.y, (P.star.width - 24) * EYES.w, EYES.r);
  // trailers
  const S = ['momo', 'miko', 'abu', 'cloud'];
  for (let i = 0; i < 4; i++) {
    M['big' + i] = movie(i, S[i], 'arang', 2000);
    M['m' + i] = movie(i, i === 1 ? 'miko' : S[i], 'arang', 1140);
  }
  for (let i = 0; i < 4; i++) if (i !== 1) M['m' + i] = movie(i, 'miko', 'arang', 1140);
  M.miko = M.m1;
  const w = (k, g, star, co, scene, f, cy, cx) => {
    const T = movie(g, star, co, 1300);
    M[k] = { T, at: cue(T, scene, f), cy, cx };
  };
  w('w0', 0, 'miko', 'arang', 2, 0.3, 0.4, 0.35);
  w('w1', 3, 'abu', 'belang', 2, 0.3, 0.42, 0.5);
  w('w2', 0, 'cloud', 'kopi', 2, 0.3, 0.42, 0.5);
  w('w3', 1, 'roti', 'santan', 2, 0.6, 0.47, 0.5);
  w('w4', 1, 'momo', 'oyen', 3, 0.3, 0.4, 0.5);
  w('w5', 3, 'momo', 'kerepek', 3, 0.3, 0.62, 0.6);
  P.posters = [
    [0, 'momo', 'arang'], [1, 'miko', 'arang'], [2, 'abu', 'arang'], [3, 'cloud', 'arang'], [0, 'miko', 'santan'], [1, 'cloud', 'oyen'], [2, 'roti', 'belang'], [3, 'abu', 'kopi'], [0, 'roti', 'kelabu'], [1, 'momo', 'santan'], [2, 'cloud', 'arang'], [3, 'miko', 'oyen'],
  ].map(([g, a, b]) => poster(movie(g, a, b, 640).spec, 640));
}
