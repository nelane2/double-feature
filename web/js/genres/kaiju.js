// Monster movie: a very large pet over a very small Kuala Lumpur, painted like a 1960s matinee poster.
import { W, H, noise, seg, ease, lerp } from '../engine.js';
const C = {
  sky0: '#b3163f',
  sky1: '#f0503c',
  sky2: '#ffc94a',
  far: '#c9434a',
  mid: '#0f5e66',
  near: '#083840',
  win: '#ffe08a',
  ink: '#2a0a18',
  cream: '#fff3d6',
};

function sky(g) {
  const q = g.createLinearGradient(0, 0, 0, 1500);
  q.addColorStop(0, C.sky0);
  q.addColorStop(0.55, C.sky1);
  q.addColorStop(1, C.sky2);
  g.fillStyle = q;
  g.fillRect(-200, -200, W + 400, H + 400);
  g.save();
  g.translate(W / 2, 1180);
  g.globalAlpha = 0.17;
  g.fillStyle = C.sky2;
  for (let i = 0; i < 26; i++) {
    g.rotate((Math.PI * 2) / 26);
    g.beginPath();
    g.moveTo(0, 0);
    g.lineTo(-95, -1900);
    g.lineTo(95, -1900);
    g.fill();
  }
  g.restore();
  g.fillStyle = C.sky2;
  g.beginPath();
  g.arc(W / 2, 1180, 330, 0, 7);
  g.fill();
  for (let i = 0; i < 9; i++) {
    const y = 180 + noise(i) * 620,
      x = noise(i + 9) * W,
      s = 0.5 + noise(i + 30);
    g.fillStyle = i % 2 ? '#d9384a' : '#ff8a5c';
    g.globalAlpha = 0.55;
    for (let k = 0; k < 6; k++) {
      g.beginPath();
      g.ellipse(x + (k - 2.5) * 78 * s, y - Math.sin(k * 0.9) * 34 * s, 92 * s, 34 * s, 0, 0, 7);
      g.fill();
    }
  }
  g.globalAlpha = 1;
}
function blocks(g, base, col, seed, n, lo, hi, win) {
  const w = (W + 240) / n;
  for (let i = 0; i < n; i++) {
    const x = -120 + i * w,
      h = lerp(lo, hi, noise(seed + i)),
      y = base - h,
      bw = w * lerp(0.86, 1.12, noise(seed + i + 50));
    g.fillStyle = col;
    g.fillRect(x, y, bw, h + 900);
    const cap = noise(seed + i + 80);
    if (cap > 0.66) g.fillRect(x + bw * 0.4, y - 46, bw * 0.2, 50);
    else if (cap > 0.33) {
      g.beginPath();
      g.moveTo(x, y);
      g.lineTo(x + bw / 2, y - 40);
      g.lineTo(x + bw, y);
      g.fill();
    }
    g.fillStyle = 'rgba(0,0,0,.18)';
    g.fillRect(x + bw * 0.66, y, bw * 0.34, h + 900);
    if (win) {
      g.fillStyle = win;
      const c = Math.max(2, Math.floor(bw / 34));
      for (let r = 0; r < (h + 200) / 44; r++)
        for (let k = 0; k < c; k++)
          if (noise(seed * 3 + i * 97 + r * 13 + k) > 0.52) g.fillRect(x + 14 + (k * (bw - 20)) / c, y + 26 + r * 44, 13, 21);
    }
  }
}
function towers(g) {
  for (const x of [250, 830]) {
    let y = 1560,
      w = 176;
    g.fillStyle = C.mid;
    for (const [h, k] of [
      [470, 1],
      [130, 0.84],
      [104, 0.66],
      [84, 0.48],
      [62, 0.3],
    ]) {
      g.fillStyle = C.mid;
      g.fillRect(x - (w * k) / 2, y - h, w * k, h + 4);
      g.fillStyle = 'rgba(0,0,0,.2)';
      g.fillRect(x + w * k * 0.16, y - h, w * k * 0.34, h + 4);
      g.fillStyle = '#3aa79f';
      for (let r = 16; r < h; r += 26) g.fillRect(x - (w * k) / 2 + 6, y - r, w * k - 12, 6);
      y -= h;
    }
    g.fillStyle = C.mid;
    g.beginPath();
    g.moveTo(x - 13, y);
    g.lineTo(x, y - 190);
    g.lineTo(x + 13, y);
    g.fill();
    g.fillStyle = C.sky2;
    g.beginPath();
    g.arc(x, y - 64, 12, 0, 7);
    g.fill();
  }
}
function front(g) {
  blocks(g, 1660, C.near, 11, 8, 40, 190, C.win);
  g.fillStyle = C.ink;
  g.fillRect(-200, 1760, W + 400, 700);
  g.strokeStyle = C.ink;
  g.lineWidth = 12;
  for (const x of [130, 940]) {
    g.beginPath();
    g.moveTo(x, 1800);
    g.lineTo(x, 1430);
    g.moveTo(x - 74, 1476);
    g.lineTo(x + 74, 1476);
    g.moveTo(x - 54, 1520);
    g.lineTo(x + 54, 1520);
    g.stroke();
  }
  g.lineWidth = 4;
  for (const y of [1476, 1520]) {
    g.beginPath();
    g.moveTo(-200, y + 20);
    g.quadraticCurveTo(-40, y + 70, 130, y);
    g.quadraticCurveTo(530, y + 130, 940, y);
    g.quadraticCurveTo(1100, y + 60, 1300, y + 10);
    g.stroke();
  }
}
function heli(g, x, y, s, T, flip) {
  g.save();
  g.translate(x, y);
  g.scale(flip ? -s : s, s);
  g.fillStyle = 'rgba(255,243,214,.12)';
  g.beginPath();
  g.moveTo(40, 20);
  g.lineTo(560, 330);
  g.lineTo(420, 520);
  g.fill();
  g.fillStyle = C.ink;
  g.beginPath();
  g.ellipse(0, 0, 62, 34, 0, 0, 7);
  g.fill();
  g.fillRect(-170, -10, 130, 15);
  g.fillRect(-180, -40, 15, 50);
  g.fillRect(-46, 40, 92, 7);
  g.fillRect(-4, -56, 8, 26);
  g.fillStyle = C.sky2;
  g.beginPath();
  g.ellipse(28, -6, 24, 16, 0, 0, 7);
  g.fill();
  g.fillStyle = 'rgba(42,10,24,.65)';
  const r = 130 * Math.abs(Math.cos(T * 34));
  g.fillRect(-r, -60, r * 2, 7);
  g.restore();
}
function treat(g, x, y, s, r) {
  g.save();
  g.translate(x, y);
  g.rotate(r);
  g.scale(s, s);
  g.fillStyle = C.cream;
  g.strokeStyle = C.ink;
  g.lineWidth = 7;
  g.beginPath();
  for (const [a, b] of [
    [-52, -17],
    [-52, 17],
    [52, 17],
    [52, -17],
  ]) {
    g.moveTo(a + 24, b);
    g.arc(a, b, 24, 0, 7);
  }
  g.rect(-52, -19, 104, 38);
  g.stroke();
  g.fill();
  g.restore();
}
const fish = g => {
  g.beginPath();
  g.ellipse(-8, 0, 62, 30, 0, 0, 7);
  g.moveTo(44, 0);
  g.lineTo(92, -34);
  g.lineTo(92, 34);
  g.closePath();
  g.stroke();
  g.fill();
  g.fillStyle = C.ink;
  g.beginPath();
  g.arc(-42, -6, 6, 0, 7);
  g.fill();
};
const clock = g => {
  g.beginPath();
  g.arc(-34, -44, 20, 0, 7);
  g.moveTo(54, -44);
  g.arc(34, -44, 20, 0, 7);
  g.moveTo(54, 0);
  g.arc(0, 0, 54, 0, 7);
  g.stroke();
  g.fill();
  g.beginPath();
  g.moveTo(0, -32);
  g.lineTo(0, 0);
  g.lineTo(26, 0);
  g.lineWidth = 9;
  g.stroke();
};
const pillow = g => {
  g.beginPath();
  g.moveTo(-78, -48);
  g.quadraticCurveTo(0, -30, 78, -48);
  g.quadraticCurveTo(62, 0, 78, 48);
  g.quadraticCurveTo(0, 30, -78, 48);
  g.quadraticCurveTo(-62, 0, -78, -48);
  g.stroke();
  g.fill();
  g.strokeStyle = '#d9384a';
  g.beginPath();
  for (const y of [-14, 12]) {
    g.moveTo(-58, y);
    g.lineTo(58, y);
  }
  g.stroke();
};
const vac = g => {
  g.lineWidth = 20;
  g.beginPath();
  g.moveTo(10, -40);
  g.quadraticCurveTo(-60, -110, -78, 40);
  g.stroke();
  g.strokeStyle = C.cream;
  g.lineWidth = 8;
  g.stroke();
  g.strokeStyle = C.ink;
  g.lineWidth = 7;
  g.beginPath();
  g.rect(-104, 36, 54, 20);
  g.stroke();
  g.fill();
  g.fillStyle = '#d9384a';
  g.beginPath();
  g.roundRect(-24, -46, 100, 88, 34);
  g.stroke();
  g.fill();
  g.fillStyle = C.ink;
  for (const x of [-4, 56]) {
    g.beginPath();
    g.arc(x, 48, 15, 0, 7);
    g.fill();
  }
};
const sock = g => {
  g.beginPath();
  g.moveTo(-30, -70);
  g.lineTo(22, -70);
  g.lineTo(22, 14);
  g.quadraticCurveTo(66, 24, 66, 50);
  g.quadraticCurveTo(60, 72, 20, 68);
  g.lineTo(-10, 66);
  g.quadraticCurveTo(-34, 60, -30, 20);
  g.closePath();
  g.stroke();
  g.fill();
  g.fillStyle = '#d9384a';
  for (const y of [-58, -34, -10]) g.fillRect(-28, y, 48, 11);
};
const PROP = { fish, clock, pillow, vac, sock };
function prop(g, kind, x, y, s, r) {
  if (!PROP[kind]) return treat(g, x, y, s, r);
  g.save();
  g.translate(x, y);
  g.rotate(r);
  g.scale(s * 1.1, s * 1.1);
  g.fillStyle = C.cream;
  g.strokeStyle = C.ink;
  g.lineWidth = 7;
  g.lineJoin = 'round';
  PROP[kind](g);
  g.restore();
}
const TAG = {
  hungry: 'Bigger. Fluffier. Hungrier.',
  zoomies: 'No brakes. No bedtime.',
  naps: 'Five more minutes. Or else.',
  vacuum: 'Somebody pull the plug.',
  thief: 'No drawer is safe.',
};
const RIM = ['#ffd06a', 13, -9],
  RIM2 = ['#ffd06a', -13, -9],
  TINT = ['#ff9d86', 0.5];
const shout = (g, S, s, y, o = {}) =>
  S.text(g, s, { y, w: 940, size: 150, font: 'Bangers', color: C.cream, stroke: C.ink, strokeW: 26, maxLines: 2, lh: 1, rot: -0.035, ...o });
const small = (g, S, s, y, o = {}) =>
  S.text(g, s, { y, w: 900, size: 74, font: 'Bangers', color: C.sky2, stroke: C.ink, strokeW: 18, maxLines: 2, rot: -0.02, ...o });

const L = {
  hungry: (a, b, v) => [
    'The Appetite of ' + a,
    [
      'Kuala Lumpur closed early for lunch.',
      `${a} did not get any.`,
      'Only one creature knew where the snacks were.',
      v === 'bark' ? 'Now the whole city is out of bones.' : 'Now the whole city smells of tuna.',
    ],
  ],
  zoomies: (a, b) => ['3 A.M. ' + a, ['Kuala Lumpur was fast asleep.', `${a} was not.`, 'Something had to slow the zoomies.', 'It made them worse.']],
  naps: (a, b) => [
    'Do Not Wake ' + a,
    ['Rush hour. Eight million car horns.', `${a} was mid-nap.`, 'One brave soul knew the lullaby.', 'It involved a lot of roaring.'],
  ],
  vacuum: (a, b, v) => [
    a + ' vs. The Vacuum',
    ['It came from the cupboard under the stairs.', `Only ${a} dared to ${v} back.`, 'No hero fights alone.', 'Tonight, the noise ends.'],
  ],
  thief: (a, b) => [
    'Sock-Zilla: ' + a,
    ['Every left sock in the city was gone.', `${a} looked innocent.`, 'There was a witness.', `${b} wanted a cut of the socks.`],
  ],
};

const FRONT = 1480; // the front row of roofs starts here: faces stay above it
export default {
  id: 'kaiju',
  name: 'Monster movie',
  blurb: 'Giant pet, tiny city',
  fonts: ['Bangers'],
  palette: { card: '#b3163f', onCard: '#fff3d6', accent: '#ffc94a' },
  music: { style: 'kaiju', bpm: 132, root: 33 },
  words(q, star, co) {
    const cat = star.species === 'cat',
      [title, lines] = L[q](star.name, co.name, cat ? 'hiss' : 'bark');
    return {
      title,
      lines,
      tagline: TAG[q],
      prop: { hungry: cat ? 'fish' : 'bone', zoomies: 'clock', naps: 'pillow', vacuum: 'vac', thief: 'sock' }[q],
    };
  },
  scenes: [
    {
      dur: 2.5,
      draw(g, t, T, S) {
        const p = ease.io(t);
        S.draw(g, 'k.sky', sky, 0, -60 * p);
        g.save();
        g.translate(-50 * p, 0);
        S.draw(g, 'k.far', g => blocks(g, 1470, C.far, 3, 13, 80, 330), 0, -40, 1.06);
        g.restore();
        g.save();
        g.translate(0, 30 * p);
        S.draw(g, 'k.tow', towers);
        g.restore();
        heli(g, lerp(-200, 760, t), 620 - 60 * t, 0.8, T);
        g.save();
        g.translate(40 * p, 0);
        S.draw(g, 'k.front', front, -50, -50, 1.06);
        g.restore();
        g.fillStyle = C.ink;
        g.globalAlpha = 0.55 * ease.io(seg(t, 0.45, 1));
        g.beginPath();
        g.ellipse(W / 2, 1800, 900 * p, 640 * p, 0, 0, 7);
        g.fill();
        g.globalAlpha = 1;
        small(g, S, S.words.lines[0], 330, { size: 92, alpha: seg(t, 0.1, 0.25) });
      },
    },
    {
      dur: 2.9,
      draw(g, t, T, S) {
        const up = ease.back(seg(t, 0.05, 0.45)),
          k = seg(t, 0.05, 0.5) * (1 - seg(t, 0.5, 0.75));
        g.translate((noise(Math.floor(T * 24)) - 0.5) * 34 * k, (noise(Math.floor(T * 24) + 7) - 0.5) * 34 * k);
        S.draw(g, 'k.sky', sky, -40, -40, 1.08);
        S.draw(g, 'k.far', g => blocks(g, 1470, C.far, 3, 13, 80, 330), -27, -40, 1.05);
        S.draw(g, 'k.tow', towers, -27, -40, 1.05);
        S.pet(g, S.star, {
          x: W / 2 + Math.sin(T * 2) * 8,
          y: lerp(2900, S.lift(S.star, { y: 1790, h: 1220, w: 1020 }, FRONT, 90), up),
          h: 1220,
          w: 1020,
          sy: 1 + 0.012 * Math.sin(T * 5),
          rim: RIM,
          tint: TINT,
        });
        heli(g, 190 + 40 * Math.sin(T * 1.7), 420, 0.85, T);
        heli(g, 930 + 30 * Math.sin(T * 1.3), 560, 0.7, T + 1, true);
        S.draw(g, 'k.front', front, -27, 30, 1.05);
        small(g, S, S.words.lines[1], 1650, { size: 104, color: C.cream, alpha: seg(t, 0.25, 0.35) });
      },
    },
    {
      dur: 2.8,
      draw(g, t, T, S) {
        const x = lerp(1700, 600, ease.out(seg(t, 0, 0.4)));
        S.draw(g, 'k.sky', sky, -80 + 60 * t, 0, 1.1);
        g.save();
        g.translate(-90 * t, 0);
        S.draw(g, 'k.far', g => blocks(g, 1470, C.far, 3, 13, 80, 330), 0, -80, 1.1);
        g.restore();
        S.pet(g, S.co, {
          x,
          y: S.lift(S.co, { y: 1790, h: 1080, w: 960 }, FRONT, 90),
          h: 1080,
          w: 960,
          flip: S.face(S.co, 1),
          rim: RIM2,
          tint: TINT,
          rot: 0.02 * Math.sin(T * 6) * (1 - seg(t, 0.4, 0.6)),
        });
        S.draw(g, 'k.front', front, 0, 40);
        small(g, S, S.words.lines[2], 260, { alpha: seg(t, 0.05, 0.2) });
        small(g, S, 'and introducing', 1450, { size: 66, alpha: seg(t, 0.42, 0.5) });
        shout(g, S, S.co.name, 1600, { raw: true, size: 230, maxLines: 1, alpha: seg(t, 0.45, 0.52) });
      },
    },
    {
      dur: 2.8,
      draw(g, t, T, S) {
        const j = Math.abs(Math.sin(T * 4.2)),
          i = Math.abs(Math.sin(T * 4.2 + 0.9));
        S.draw(g, 'k.sky', sky, -30, -30, 1.06);
        S.draw(g, 'k.far', g => blocks(g, 1470, C.far, 3, 13, 80, 330), 0, 12 * j);
        for (let n = 0; n < 9; n++) {
          const q = (T * 0.55 + noise(n)) % 1;
          prop(g, S.words.prop, 80 + noise(n + 20) * 920, lerp(-120, 1900, q), 0.8 + noise(n + 40) * 0.7, T * 2 + n);
        }
        const f = S.face(S.star, -1);
        const [A, B] = S.pair(S.star, S.co, { x: 330, h: 900, w: 640 }, { x: 780, h: 820, w: 600 });
        S.pet(g, S.star, {
          ...A,
          y: S.lift(S.star, { ...A, y: 1800 }, FRONT, 90) - 110 * j,
          rot: -0.05,
          flip: f,
          rim: f ? RIM2 : RIM,
          tint: TINT,
        });
        S.pet(g, S.co, {
          ...B,
          y: S.lift(S.co, { ...B, y: 1800 }, FRONT, 90) - 110 * i,
          flip: S.face(S.co, 1),
          rot: 0.05,
          rim: RIM2,
          tint: TINT,
        });
        S.draw(g, 'k.front', front, 0, 50 - 14 * j);
        small(g, S, S.words.lines[3], 300, { size: 96, alpha: seg(t, 0.08, 0.2) });
      },
    },
  ],
  title: {
    dur: 3,
    draw(g, t, T, S) {
      const z = 1 + 0.035 * t,
        a = ease.out(seg(t, 0, 0.18));
      g.translate(W / 2, H / 2);
      g.scale(z, z);
      g.translate(-W / 2, -H / 2);
      S.draw(g, 'k.sky', sky, 0, 0);
      S.draw(g, 'k.far', g => blocks(g, 1470, C.far, 3, 13, 80, 330));
      S.draw(g, 'k.tow', towers);
      const wide = S.star.cut.width > S.star.cut.height * 1.2; // a pet photographed from the side stands in front, or the co-star would hide its face
      if (wide) S.medal(g, S.co, { x: 540, y: 560, r: 290, fill: C.cream, line: C.ink, tint: TINT });
      const f = S.face(S.star, -1);
      S.pet(
        g,
        S.star,
        wide
          ? { x: 540, y: S.lift(S.star, { y: 1470, h: 740, w: 980 }, 1400), h: 740, w: 980, rim: RIM, tint: TINT }
          : { x: 440, y: S.lift(S.star, { y: 1560, h: 1060, w: 860 }, 1400), h: 1060, w: 860, flip: f, rim: f ? RIM2 : RIM, tint: TINT },
      );
      if (!wide)
        S.pet(g, S.co, { x: 800, y: S.lift(S.co, { y: 1500, h: 640, w: 520 }, 1400), h: 640, w: 520, flip: S.face(S.co, 1), rim: RIM2, tint: TINT });
      S.draw(g, 'k.front', front, 0, 0);
      S.text(g, S.words.tagline, { y: 170, w: 940, size: 74, font: 'Bangers', color: C.cream, stroke: C.ink, strokeW: 16, maxLines: 1 });
      g.save();
      g.translate(W / 2, 1610);
      g.scale(lerp(2.4, 1, a), lerp(2.4, 1, a));
      g.translate(-W / 2, -1610);
      S.text(g, S.words.title, {
        y: 1625,
        w: 930,
        size: 205,
        font: 'Bangers',
        color: C.sky2,
        stroke: C.ink,
        strokeW: 34,
        maxLines: 2,
        lh: 0.95,
        rot: -0.04,
        alpha: a,
      });
      g.restore();
      S.text(g, `Starring ${S.star.name} with ${S.co.name}`, { y: 1862, w: 940, size: 50, weight: 700, color: C.cream, maxLines: 1 });
    },
  },
};
