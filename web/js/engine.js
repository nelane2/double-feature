// Trailer engine: a deterministic timeline drawn on one canvas. Genres plug in as scene lists.
// Logical frame is always 1080 x 1920; the canvas may be smaller for preview.
import { tr } from './i18n.js';
import qrcode from '../vendor/qrcode.mjs';
import { score } from './score.js';
export const W = 1080,
  H = 1920;

export const clamp = (x, a = 0, b = 1) => Math.min(b, Math.max(a, x));
export const lerp = (a, b, t) => a + (b - a) * t;
export const ease = {
  out: t => 1 - (1 - clamp(t)) ** 3,
  in: t => clamp(t) ** 3,
  io: t => {
    t = clamp(t);
    return t * t * (3 - 2 * t);
  },
  back: t => {
    t = clamp(t) - 1;
    return 1 + 2.7 * t ** 3 + 1.7 * t * t;
  },
};
export const seg = (t, a, b) => clamp((t - a) / (b - a)); // progress of t inside [a, b]
const canvas = (w, h) => {
  const c = document.createElement('canvas');
  c.width = Math.max(1, Math.round(w));
  c.height = Math.max(1, Math.round(h));
  return c;
};

/** Deterministic pseudo-random in [0,1): same trailer, same frame, every time. */
export const noise = n => {
  const x = Math.sin(n * 127.1 + 311.7) * 43758.5453;
  return x - Math.floor(x);
};

function wrap(g, str, w) {
  const out = [];
  let line = '';
  for (const word of str.split(/[ \n]+/)) {
    const t = line ? line + ' ' + word : word;
    if (g.measureText(t).width > w && line) {
      out.push(line);
      line = word;
    } else line = t;
  }
  return line ? [...out, line] : out;
}

/** Text that always fits: shrinks until it is inside w and maxLines. y is the vertical centre of the block. */
export function text(
  g,
  str,
  {
    x = W / 2,
    y,
    w = 920,
    size = 90,
    font = 'Instrument Sans',
    weight = 400,
    color = '#fff',
    align = 'center',
    lh = 1.08,
    maxLines = 3,
    stroke,
    strokeW = 0,
    shadow,
    alpha = 1,
    rot = 0,
    track = 0,
    base = 'center',
    raw = false,
  },
) {
  // raw: a name, never translated
  if (!str || alpha <= 0) return { h: 0, size };
  if (!raw) str = tr(str);
  str = str.replace(/RM (?=\d)/g, 'RM\u00a0'); // an amount never breaks across lines
  g.save();
  g.globalAlpha *= alpha;
  g.textAlign = align;
  g.textBaseline = 'middle';
  if ('letterSpacing' in g) g.letterSpacing = track + 'px';
  let lines;
  for (; ; size *= 0.94) {
    g.font = `${weight} ${size}px "${font}", sans-serif`;
    lines = wrap(g, str, w);
    if ((lines.length <= maxLines && lines.every(l => g.measureText(l).width <= w)) || size < 20) break;
  }
  for (let v = w * 0.95; lines.length > 1 && v > w * 0.4; v -= w * 0.05) {
    const l = wrap(g, str, v);
    if (l.length > lines.length || l.some(s => g.measureText(s).width > v)) break;
    lines = l;
  } // no orphan words
  const h = lines.length * size * lh;
  g.translate(x, y);
  g.rotate(rot);
  const top = base === 'top' ? (size * lh) / 2 : base === 'bottom' ? -h + (size * lh) / 2 : -h / 2 + (size * lh) / 2;
  lines.forEach((l, i) => {
    const yy = top + i * size * lh;
    if (shadow) {
      g.fillStyle = shadow[0];
      g.fillText(l, shadow[1], yy + shadow[2]);
    }
    if (stroke) {
      g.lineJoin = 'round';
      g.strokeStyle = stroke;
      g.lineWidth = strokeW;
      g.strokeText(l, 0, yy);
    }
    g.fillStyle = color;
    g.fillText(l, 0, yy);
  });
  g.restore();
  return { h, size, lines: lines.length };
}

/** Head box as fractions of the cut-out (centre x, y, size w, h), found by models/head.onnx. */
export const headOf = c => c.head || { x: 0.5, y: 0.25, w: 0.5, h: 0.4 };
/** The same box after the cut-out is cropped to x, y, w, h (fractions). */
export const cropHead = (c, x, y, w, h) => {
  const q = headOf(c);
  return { x: (q.x - x) / w, y: (q.y - y) / h, w: q.w / w, h: q.h / h };
};

const shoulders = new WeakMap();
/** A photo that crops the pet at the side leaves a ruler-straight flank. Carve it into a furry shoulder, but never into the head. */
export function shoulder(who) {
  if (!who.cutL && !who.cutR) return who;
  if (shoulders.has(who.cut)) return { ...who, cut: shoulders.get(who.cut) };
  const w = who.cut.width,
    h = who.cut.height,
    cut = canvas(w, h),
    g = cut.getContext('2d', { willReadFrequently: true }),
    q = headOf(who);
  g.drawImage(who.cut, 0, 0);
  const d = g.getImageData(0, 0, w, h).data;
  g.globalCompositeOperation = 'destination-out';
  for (const right of [false, true]) {
    if (!(right ? who.cutR : who.cutL)) continue;
    const at = Math.round(w * 0.08),
      x = right ? w - 1 - at : at;
    let a = 0;
    while (a < h && d[(a * w + x) * 4 + 3] < 110) a++;
    if (a > h * 0.9) continue;
    const room = Math.max(0.05, right ? 1 - q.x - q.w / 2 : q.x - q.w / 2),
      deep = Math.min(1, room / 0.26),
      edge = i => {
        const u = i / 60;
        return w * (deep * (0.02 + 0.13 * Math.max(0, 1 - u / 0.3) ** 2 + 0.15 * u ** 1.6) + 0.012 * noise(i) * (i % 2));
      };
    g.beginPath();
    g.moveTo(right ? w + 9 : -9, -9);
    g.lineTo(right ? w - edge(0) : edge(0), -9);
    for (let i = 0; i <= 60; i++) g.lineTo(right ? w - edge(i) : edge(i), a + ((h - a) * i) / 60);
    g.lineTo(right ? w + 9 : -9, h + 9);
    g.filter = `blur(${w / 260}px)`;
    g.fill();
    g.filter = 'none';
  }
  shoulders.set(who.cut, cut);
  return { ...who, cut };
}

/** Per-trailer toolbox handed to every scene. */
class Stage {
  constructor(spec, scale) {
    Object.assign(this, spec, { star: shoulder(spec.star), co: shoulder(spec.co) });
    this.scale = scale;
    this.cache = new Map();
    this.W = W;
    this.H = H;
  }
  /** Two-shots put the star left (-1) and the co-star right (1). Should this pet be mirrored, so its head is on the outside, where the other one cannot cover it? */
  face(who, side) {
    const right = headOf(who).x > 0.56;
    return side < 0 ? right : !right;
  }
  /**
   * y for the feet so that the chin stays above `edge`, the top of whatever stands in front. Small, flat pets move up; tall ones stay.
   * The feet stay at least `sink` below the edge, or a pet that lies down would float.
   */
  lift(who, { y, h, w = 900 }, edge, sink = 12) {
    const { width, height } = who.cut,
      ph = height * Math.min(h / height, w / width),
      q = headOf(who),
      chin = y - ph * (1 - Math.min(1, q.y + q.h / 2));
    return y - clamp(chin - edge, 0, Math.max(0, y - edge - sink));
  }
  /**
   * Sizes for a two-shot, by head and not by outline: a side-on cat must not look tiny beside a close-up of a dog. a, b = boxes { x, h, w } of star and co-star.
   * The star's box may widen up to `grow` times (its body then runs behind the co-star, the head stays in the picture); after that the co-star shrinks.
   */
  pair(star, co, a, b, grow = 1.6) {
    const fit = (who, o) => Math.min(o.h / who.cut.height, o.w / who.cut.width),
      headH = (who, o) => headOf(who).h * who.cut.height * fit(who, o),
      want = headH(co, b) / (headH(star, a) * 1.05),
      A = { ...a },
      B = { ...b };
    if (want > 1) {
      A.w = a.w * Math.min(want, grow);
      const k = Math.max(0.5, fit(star, A) / fit(star, a) / want);
      B.h = b.h * k;
      B.w = b.w * k;
    }
    const q = headOf(star),
      hx = this.face(star, -1) ? 1 - q.x : q.x,
      pw = star.cut.width * fit(star, A);
    if (want > 1 && a.x) A.x = Math.max(a.x, 40 + pw * (0.5 - hx + q.w / 2));
    // The co-star may stand in front only where it leaves the star's head free.
    const free = A.x + pw * (hx + q.w / 2 - 0.5) < B.x - (co.cut.width * fit(co, B)) / 2 + 20;
    return [A, B, free];
  }
  /** Draw something expensive once, at output resolution. fn(g) uses logical units. */
  layer(key, fn, w = W, h = H) {
    if (!this.cache.has(key)) {
      const c = canvas(w * this.scale, h * this.scale),
        g = c.getContext('2d');
      g.scale(this.scale, this.scale);
      fn(g, w, h);
      c.lw = w;
      c.lh = h;
      this.cache.set(key, c);
    }
    return this.cache.get(key);
  }
  draw(g, key, fn, x = 0, y = 0, z = 1, w = W, h = H) {
    const c = this.layer(key, fn, w, h);
    g.drawImage(c, x, y, w * z, h * z);
  }
  /** Cut-out re-lit for a scene: tint multiplies, rim adds an edge light from one side. */
  graded(cast, o) {
    const key = `${cast.id}|${o.tint}|${o.rim}|${o.glow}|${o.flat}`;
    if (!this.cache.has(key)) {
      const s = cast.cut,
        w = s.width,
        h = s.height,
        c = canvas(w, h),
        g = c.getContext('2d');
      g.drawImage(s, 0, 0);
      const clip = () => {
        g.globalCompositeOperation = 'destination-in';
        g.globalAlpha = 1;
        g.drawImage(s, 0, 0);
        g.globalCompositeOperation = 'source-over';
      };
      if (o.flat) {
        g.globalCompositeOperation = 'source-in';
        g.fillStyle = o.flat;
        g.fillRect(0, 0, w, h);
        g.globalCompositeOperation = 'source-over';
      }
      if (o.tint) {
        const [col, amt] = o.tint;
        g.globalCompositeOperation = 'multiply';
        g.globalAlpha = amt;
        g.fillStyle = col;
        g.fillRect(0, 0, w, h);
        clip();
      }
      if (o.glow) {
        const [col, amt, dir = 1] = o.glow,
          q = g.createLinearGradient(dir > 0 ? w : 0, 0, dir > 0 ? 0 : w, h * 0.3);
        q.addColorStop(0, col);
        q.addColorStop(0.7, 'transparent');
        g.globalCompositeOperation = 'screen';
        g.globalAlpha = amt;
        g.fillStyle = q;
        g.fillRect(0, 0, w, h);
        clip();
      }
      if (o.rim) {
        const [col, dx, dy] = o.rim,
          k = Math.max(w, h) / 900,
          e = canvas(w, h),
          q = e.getContext('2d');
        q.drawImage(s, 0, 0);
        q.globalCompositeOperation = 'source-in';
        q.fillStyle = col;
        q.fillRect(0, 0, w, h);
        q.globalCompositeOperation = 'destination-out';
        q.filter = `blur(${3 * k}px)`;
        q.drawImage(s, -dx * k, -dy * k);
        g.globalCompositeOperation = 'screen';
        g.drawImage(e, 0, 0);
        clip();
      }
      this.cache.set(key, c);
    }
    return this.cache.get(key);
  }
  /**
   * Place a cast member. x = centre, y = feet, h = max height, w = max width (both logical px).
   * tint [colour, 0..1], rim [colour, dx, dy] (light comes from +dx/+dy), glow [colour, 0..1, side], flat colour = silhouette.
   */
  pet(
    g,
    cast,
    { x, y, h, w = 900, flip = false, rot = 0, sx = 1, sy = 1, alpha = 1, tint = null, rim = null, glow = null, flat = null, ground = null },
  ) {
    const c = this.graded(cast, { tint, rim, glow, flat }),
      k = Math.min(h / c.height, w / c.width),
      pw = c.width * k,
      ph = c.height * k;
    g.save();
    g.globalAlpha *= alpha;
    g.translate(x, y);
    if (ground) {
      g.save();
      g.scale(1, 0.16);
      const q = g.createRadialGradient(0, 0, 0, 0, 0, pw * 0.55);
      q.addColorStop(0, ground);
      q.addColorStop(1, 'transparent');
      g.fillStyle = q;
      g.beginPath();
      g.arc(0, 0, pw * 0.55, 0, 7);
      g.fill();
      g.restore();
    }
    g.rotate(rot);
    g.scale((flip ? -1 : 1) * sx, sy);
    g.drawImage(c, -pw / 2, -ph, pw, ph);
    g.restore();
    return { w: pw, h: ph, top: y - ph };
  }
  /** Round portrait, for posters where a side-on star needs the whole width. */
  medal(g, who, { x, y, r, fill, line, tint }) {
    g.save();
    g.beginPath();
    g.arc(x, y, r, 0, 7);
    g.fillStyle = fill;
    g.fill();
    g.lineWidth = 14;
    g.strokeStyle = line;
    g.stroke();
    g.clip();
    this.pet(g, who, { x, y: y + r * 1.04, h: r * 1.86, w: r * 1.75, tint });
    g.restore();
  }
  text(g, s, o) {
    return text(g, s, o);
  }
}

export function qr(g, url, x, y, size, dark = '#111', light = '#fff') {
  const q = qrcode(0, 'M');
  q.addData(url);
  q.make();
  const n = q.getModuleCount(),
    pad = 4,
    u = size / (n + pad * 2);
  g.fillStyle = light;
  g.fillRect(x, y, size, size);
  g.fillStyle = dark;
  for (let r = 0; r < n; r++) for (let c = 0; c < n; c++) if (q.isDark(r, c)) g.fillRect(x + (c + pad) * u, y + (r + pad) * u, u + 0.6, u + 0.6);
}

// ---------- shared cards ----------
const rating = {
  dur: 1.5,
  draw(g, t, T, S) {
    const p = S.genre.palette;
    g.fillStyle = p.card;
    g.fillRect(0, 0, W, H);
    const a = ease.out(seg(t, 0, 0.2));
    g.globalAlpha = a;
    g.strokeStyle = p.onCard;
    g.lineWidth = 6;
    g.strokeRect(70, 560, W - 140, 800);
    g.lineWidth = 2;
    g.strokeRect(88, 578, W - 176, 764);
    text(g, 'The following preview has been approved for', { y: 672, w: 760, size: 50, weight: 600, color: p.onCard, maxLines: 2 });
    const good = S.star.species === 'cat' ? 'All cats and the humans they own' : 'All good dogs and their humans';
    text(g, good, { y: 915, w: 800, size: 112, font: 'Limelight', color: p.onCard, maxLines: 3 });
    g.fillStyle = p.onCard;
    g.fillRect(140, 1130, W - 280, 3);
    text(g, 'Rated PAW: may contain zoomies, treats and one vet bill', { y: 1230, w: 760, size: 46, weight: 600, color: p.onCard, maxLines: 2 });
    g.globalAlpha = 1;
  },
};

const CREDIT = {
  hungry: 'Catering was gone before filming began',
  zoomies: 'Shaky camera caused by zoomies',
  naps: 'Filmed between naps',
  vacuum: 'The vacuum cleaner was not invited back',
  thief: 'Missing props may be under the sofa',
};
/** Only in the ticket version: both animals take a bow, and the credits say what the ticket paid. spec.ticket: {paid: 'RM 8.75', name}. */
const curtainCall = {
  dur: 4.6,
  draw(g, t, T, S) {
    S.draw(g, 'cc-back', g => {
      g.fillStyle = '#7d0d26';
      g.fillRect(0, 0, W, H);
      for (let i = 0; i < 12; i++) {
        const q = g.createLinearGradient(i * 90, 0, i * 90 + 90, 0);
        q.addColorStop(0, '#5a0819');
        q.addColorStop(0.45, '#b81c3c');
        q.addColorStop(1, '#5a0819');
        g.fillStyle = q;
        g.fillRect(i * 90, 0, 91, 1400);
      }
      g.fillStyle = '#ffd35c';
      for (let i = 0; i < 7; i++) {
        g.beginPath();
        g.arc((W / 14) * (i * 2 + 1), 0, 92, 0, Math.PI);
        g.fill();
      }
      g.fillStyle = '#a3122f';
      for (let i = 0; i < 7; i++) {
        g.beginPath();
        g.arc((W / 14) * (i * 2 + 1), 0, 74, 0, Math.PI);
        g.fill();
      }
    });
    S.draw(g, 'cc-spot', g => {
      const q = g.createRadialGradient(W / 2, 960, 80, W / 2, 960, 640);
      q.addColorStop(0, 'rgba(255,240,200,.62)');
      q.addColorStop(0.7, 'rgba(255,225,160,.22)');
      q.addColorStop(1, 'transparent');
      g.fillStyle = q;
      g.fillRect(0, 0, W, 1400);
    });
    const up = ease.back(seg(t, 0, 0.16)),
      bow = (a, b) => Math.sin(seg(t, a, b) * Math.PI),
      edge = 1330;
    const [A, B, free] = S.pair(S.star, S.co, { x: 305, h: 900, w: 590 }, { x: 785, h: 900, w: 590 });
    const stand = (who, { x, ...o }, side, b) => {
      S.pet(g, who, {
        ...o,
        x,
        y: S.lift(who, { ...o, y: 1450 }, edge) + (1 - up) * 500,
        flip: S.face(who, side),
        rot: -side * b * 0.1,
        sy: 1 - b * 0.09,
        rim: ['#ffe9b0', 0, -14],
      });
    };
    const cast = [
      () => stand(S.star, A, -1, Math.max(bow(0.18, 0.36), bow(0.66, 0.84))),
      () => stand(S.co, B, 1, Math.max(bow(0.34, 0.52), bow(0.66, 0.84))),
    ];
    for (const f of free ? cast : cast.reverse()) f();
    for (let i = 0; i < 26; i++) {
      const f = (T * (0.16 + noise(i) * 0.12) + noise(i + 40)) % 1;
      g.save();
      g.translate(noise(i + 80) * W + Math.sin(T * 2 + i) * 26, f * 1420 - 40);
      g.rotate(T * (1 + noise(i + 9)) + i);
      g.fillStyle = ['#ffd35c', '#cfe8f2', '#fff3d6'][i % 3];
      g.fillRect(-13, -8, 26, 16);
      g.restore();
    }
    S.draw(g, 'cc-front', g => {
      g.fillStyle = '#2a0a18';
      g.fillRect(0, edge, W, H - edge);
      g.fillStyle = '#ffd35c';
      g.fillRect(0, edge, W, 10);
      for (let i = 0; i < 9; i++) {
        const x = 60 + i * 120,
          q = g.createRadialGradient(x, edge + 4, 0, x, edge + 4, 64);
        q.addColorStop(0, '#fff3d6');
        q.addColorStop(0.25, 'rgba(255,211,92,.6)');
        q.addColorStop(1, 'transparent');
        g.fillStyle = q;
        g.fillRect(x - 64, edge - 60, 128, 128);
      }
    });
    text(g, 'Curtain call', { y: 300, w: 960, size: 170, font: 'Limelight', color: '#fff3d6', maxLines: 1, alpha: up });
    text(g, S.star.name, { x: 285, y: 1450, w: 480, size: 68, weight: 700, color: '#ffd35c', maxLines: 1, raw: true });
    text(g, S.co.name, { x: 795, y: 1450, w: 480, size: 68, weight: 700, color: '#ffd35c', maxLines: 1, raw: true });
    text(g, CREDIT[S.quirk] || CREDIT.naps, { y: 1562, w: 940, size: 56, color: '#fff', maxLines: 1, alpha: seg(t, 0.2, 0.28) });
    if (S.ticket)
      text(
        g,
        S.ticket.name ? `This ticket paid ${S.ticket.paid} of ${S.ticket.name}’s vet bill` : `This ticket paid ${S.ticket.paid} for vet bills`,
        { y: 1692, w: 940, size: 68, weight: 700, color: '#fff', maxLines: 2, alpha: seg(t, 0.3, 0.38) },
      );
    if (S.demo) text(g, 'Demo: no real money moved', { y: 1850, w: 960, size: 42, weight: 600, color: '#fff', maxLines: 1 });
  },
};

export const SOURCE = 'Photos: Oxford-IIIT Pet Dataset, CC BY-SA 4.0';
const endCard = {
  dur: 3.2,
  draw(g, t, T, S) {
    const p = S.genre.palette,
      c = S.co;
    g.fillStyle = p.card;
    g.fillRect(0, 0, W, H);
    g.translate(0, -60); // apps put their own buttons over the lowest part of a video
    const a = ease.out(seg(t, 0, 0.22));
    g.save();
    g.fillStyle = p.accent;
    g.beginPath();
    g.arc(W / 2, 640, 430 * a, 0, 7);
    g.fill();
    g.restore();
    g.save();
    g.beginPath();
    g.rect(0, 0, W, 1070);
    g.clip();
    S.pet(g, c, { x: W / 2, y: 1072 + (1 - a) * 200, h: 800, w: 860 });
    g.restore();
    g.fillStyle = p.card;
    g.fillRect(0, 1066, W, H - 1066);
    const paid = c.raised >= c.bill;
    text(g, paid ? `${c.name}’s vet bill is paid` : `Help pay ${c.name}’s vet bill`, {
      y: 1190,
      w: 940,
      size: 92,
      font: 'Limelight',
      color: p.onCard,
      maxLines: 2,
    });
    const left = Math.max(0, c.bill - c.raised),
      y = 1326,
      bw = 900,
      f = clamp(c.raised / c.bill);
    g.fillStyle = p.onCard;
    g.globalAlpha = 0.22;
    g.fillRect(90, y, bw, 34);
    g.globalAlpha = 1;
    g.fillStyle = p.accent;
    g.fillRect(90, y, bw * f * ease.io(seg(t, 0.15, 0.5)), 34);
    text(g, paid ? `Thank you, ${S.star.name}` : `RM ${left % 1 ? left.toFixed(2) : left} to go for ${c.need}`, {
      x: 90,
      y: y + 88,
      w: 900,
      size: 56,
      weight: 700,
      color: p.onCard,
      align: 'left',
      maxLines: 1,
    });
    qr(g, S.link, 90, 1510, 270);
    text(g, paid ? 'Put your pet in a trailer. Your ticket helps the next animal.' : 'Put your pet in a trailer. Your ticket helps pay the vet.', {
      x: 400,
      y: 1554,
      w: 600,
      size: 52,
      weight: 600,
      color: p.onCard,
      align: 'left',
      maxLines: 3,
      base: 'center',
    });
    if (S.demo) text(g, 'Demo: this animal and bill are made up', { y: 1858, w: 960, size: 42, weight: 600, color: p.onCard, maxLines: 1 });
    if (S.credit) text(g, SOURCE, { y: 1916, w: 960, size: 40, weight: 400, color: p.onCard, maxLines: 1 });
    text(g, S.link.replace(/^https?:\/\//, ''), { x: 400, y: 1752, w: 600, size: 46, weight: 600, color: p.onCard, align: 'left', maxLines: 1 });
    text(g, 'Double Feature', { x: 400, y: 1684, w: 600, size: 58, font: 'Limelight', color: p.onCard, align: 'left', maxLines: 1 });
  },
};

const openCard = {
  dur: 2,
  draw(g, t, T, S) {
    g.fillStyle = '#cfe8f2';
    g.fillRect(0, 0, W, H);
    const a = ease.out(seg(t, 0, 0.25)),
      o = { color: '#12303c', alpha: a };
    text(g, 'Your shop could be here', { y: 860 + (1 - a) * 40, w: 940, size: 150, font: 'Limelight', maxLines: 3, lh: 1, ...o });
    text(g, `RM 50 opens a vet bill like ${S.co.name}’s and puts your name on every free trailer.`, {
      y: 1230,
      w: 860,
      size: 62,
      weight: 600,
      maxLines: 4,
      ...o,
    });
    if (S.demo) text(g, 'Demo: sponsorship is simulated', { y: 1850, w: 960, size: 42, weight: 600, color: '#12303c', maxLines: 1 });
  },
};

const sponsorCard = {
  dur: 2,
  draw(g, t, T, S) {
    const s = S.sponsor;
    g.fillStyle = s.bg;
    g.fillRect(0, 0, W, H);
    const a = ease.out(seg(t, 0, 0.25));
    text(g, `RM ${s.gift} of ${S.co.name}’s vet bill came from`, { y: 720, w: 860, size: 64, weight: 600, color: s.ink, alpha: a, maxLines: 3 });
    text(g, s.name, { raw: true, y: 990 + (1 - a) * 40, w: 940, size: 150, font: 'Limelight', color: s.ink, maxLines: 2, lh: 1, alpha: a });
    text(g, s.line, { raw: true, y: 1240, w: 880, size: 50, color: s.ink, alpha: a, maxLines: 2 });
    if (S.demo) text(g, 'Demo: this sponsor is made up', { y: 1850, w: 960, size: 42, weight: 600, color: s.ink, maxLines: 1 });
  },
};

/** spec: {genre, star, co, words, link, quirk, sponsor|null, open: no sponsor yet, ticket|null: adds the curtain call}. star/co: {id,name,species,cut,cutBottom}; co also {bill,raised,need}. */
export class Trailer {
  constructor(cv, spec, height = 960) {
    this.cv = cv;
    this.spec = spec;
    cv.height = height;
    cv.width = Math.round((height * W) / H);
    this.g = cv.getContext('2d');
    this.scale = height / H;
    this.S = new Stage(spec, this.scale);
    const G = spec.genre;
    this.scenes = [
      rating,
      ...G.scenes,
      { dur: G.title.dur, draw: G.title.draw, title: 1 },
      ...(spec.ticket ? [curtainCall] : []),
      endCard,
      ...(spec.sponsor ? [sponsorCard] : spec.open ? [openCard] : []),
    ];
    let t = 0;
    this.cues = this.scenes.map(s => {
      const c = t;
      t += s.dur;
      return c;
    });
    this.dur = t;
    this.titleAt = this.cues[this.scenes.findIndex(s => s.title)];
    this.T = 0;
    this.playing = false;
    this.onend = null;
    this.onframe = null;
  }
  frame(T) {
    T = clamp(T, 0, this.dur - 1e-3);
    this.T = T;
    let i = this.cues.length - 1;
    while (this.cues[i] > T) i--;
    const s = this.scenes[i],
      u = T - this.cues[i],
      g = this.g;
    g.setTransform(this.scale, 0, 0, this.scale, 0, 0);
    g.globalAlpha = 1;
    g.globalCompositeOperation = 'source-over';
    g.filter = 'none';
    g.save();
    s.draw(g, u / s.dur, u, this.S);
    g.restore();
    const d = Math.min(u, s.dur - u);
    if (d < 0.09 && !(i === 0 && u < 0.09)) {
      g.globalAlpha = 1 - d / 0.09;
      g.fillStyle = '#000';
      g.fillRect(0, 0, W, H);
      g.globalAlpha = 1;
    }
    this.onframe?.(T);
  }
  /** Plays from `from`. Returns a promise that resolves true at the end, false if stopped. */
  async play({ from = 0, sound = null, loop = false } = {}) {
    this.stop();
    this.playing = true;
    const run = (this.run = {});
    let stopSound = sound ? score(sound.ctx, sound.out, this, from) : null;
    const clock = sound ? () => sound.ctx.currentTime : () => performance.now() / 1000;
    let t0 = clock() + (sound ? 0.06 : 0) - from;
    return new Promise((res, rej) => {
      run.done = v => {
        stopSound?.();
        this.playing = false;
        this.run = null;
        res(v);
      };
      const tick = () => {
        if (this.run !== run) return;
        try {
          const T = clock() - t0;
          if (T >= this.dur) {
            if (loop) {
              t0 = clock();
            } else {
              this.frame(this.dur);
              return run.done(true);
            }
          }
          this.frame(Math.max(0, clock() - t0));
          requestAnimationFrame(tick);
        } catch (e) {
          stopSound?.();
          this.playing = false;
          this.run = null;
          rej(e);
        }
      }; // a drawing error must reach the screen, not hang the film
      tick();
    });
  }
  stop() {
    const r = this.run;
    this.run = null;
    r?.done(false);
  }
  /** Real-time capture of canvas + soundtrack. Rejects if the tab is hidden, because frames would be lost. */
  async record(ctx, onprogress) {
    const types = ['video/mp4;codecs=avc1.640028,mp4a.40.2', 'video/mp4', 'video/webm;codecs=vp9,opus', 'video/webm;codecs=vp8,opus', 'video/webm'],
      type = types.find(t => window.MediaRecorder?.isTypeSupported(t));
    if (!type || !this.cv.captureStream) throw new Error('This browser cannot record video. The poster still works.');
    const out = ctx.createMediaStreamDestination(),
      st = this.cv.captureStream(30);
    out.stream.getAudioTracks().forEach(t => st.addTrack(t));
    const rec = new MediaRecorder(st, { mimeType: type, videoBitsPerSecond: this.cv.height >= 1900 ? 12e6 : 6e6 }),
      parts = [];
    rec.ondataavailable = e => e.data.size && parts.push(e.data);
    const ended = new Promise(ok => {
      rec.onstop = ok;
    });
    rec.onerror = () => {
      this.stop();
    };
    let hidden = document.hidden;
    const hide = () => {
      if (document.hidden) {
        hidden = true;
        this.stop();
      }
    };
    document.addEventListener('visibilitychange', hide);
    let ok;
    try {
      this.onframe = T => onprogress?.(T / this.dur);
      this.frame(0);
      rec.start(500);
      ok = await this.play({ sound: { ctx, out } });
      await new Promise(r => setTimeout(r, 150));
      if (rec.state !== 'inactive') {
        rec.stop();
        await ended;
      }
    } finally {
      document.removeEventListener('visibilitychange', hide);
      this.onframe = null;
      st.getTracks().forEach(t => t.stop());
    }
    if (hidden) throw new Error('Recording stopped because the tab was hidden. Keep it open and try again.');
    if (!ok) throw new Error('Recording was stopped.');
    return { blob: new Blob(parts, { type: type.split(';')[0] }), ext: type.includes('mp4') ? 'mp4' : 'webm' };
  }
}

/** Fonts must be ready before the first frame, or the canvas silently falls back. */
export const loadFonts = genre =>
  Promise.all(
    [...genre.fonts.map(f => `40px "${f}"`), '40px Limelight', ...[400, 600, 700].map(w => `${w} 40px "Instrument Sans"`)].map(f =>
      Promise.race([document.fonts.load(f), new Promise(r => setTimeout(r, 5000))]).catch(() => null),
    ),
  ); // a missing font falls back, it never blocks the movie

/** Still of the curtain call, to show at the ticket window what a ticket adds. */
export function curtainStill(spec, height) {
  const c = canvas((height * W) / H, height),
    T = new Trailer(c, { ...spec, sponsor: null, ticket: spec.ticket || { paid: 'RM 8.75', name: spec.co.name } }, height);
  T.frame(T.cues[T.scenes.indexOf(curtainCall)] + 2.2);
  return c;
}
/** Still poster, 1080 x 1920 by default. */
export function poster(spec, height = H) {
  const c = canvas((height * W) / H, height),
    T = new Trailer(c, { ...spec, sponsor: null, open: false, ticket: null }, height);
  T.frame(T.titleAt + spec.genre.title.dur * 0.8);
  return c;
}
/** The poster as a file. With demo pictures it gets a strip below the artwork that names their source. */
export function savedPoster(spec) {
  const p = poster(spec);
  if (!spec.credit) return p;
  const c = canvas(W, H + 56),
    g = c.getContext('2d');
  g.fillStyle = '#1c0610';
  g.fillRect(0, 0, W, H + 56);
  g.drawImage(p, 0, 0);
  text(g, SOURCE, { y: H + 39, w: 1000, size: 32, weight: 600, color: '#fff', maxLines: 1 });
  return c;
}
