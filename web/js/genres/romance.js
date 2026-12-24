// Friendship weepie: a 1950s studio melodrama by the sea, painted like a hand-tinted lobby card. Best friends only; light always comes from the right.
import { W, H, noise, seg, ease, lerp, clamp, cropHead } from '../engine.js';
const C = {
  blue: '#4b9ac2',
  pale: '#a9d4e2',
  cream: '#fff3d4',
  butter: '#ffd977',
  rose: '#f491ae',
  hib: '#d8316f',
  deepHib: '#a31a50',
  palm: '#2f8562',
  leaf: '#1c6450',
  deep: '#0d423f',
  ink: '#3d0f2f',
  sand: '#f4d29b',
  sandD: '#d9a072',
  sea: '#2f93a6',
  wood: '#8a4a3c',
  woodD: '#5d2a30',
};
const TAU = Math.PI * 2;
const grad = (g, y0, y1, ...s) => {
  const q = g.createLinearGradient(0, y0, 0, y1);
  s.forEach(([p, c]) => q.addColorStop(p, c));
  return q;
};
const poly = (g, col, ...p) => {
  g.fillStyle = col;
  g.beginPath();
  for (let i = 0; i < p.length; i += 2) g.lineTo(p[i], p[i + 1]);
  g.fill();
};
const oval = (g, col, x, y, rx, ry = rx, r = 0) => {
  g.fillStyle = col;
  g.beginPath();
  g.ellipse(x, y, rx, ry, r, 0, TAU);
  g.fill();
};
const line = (g, col, w, ...p) => {
  g.strokeStyle = col;
  g.lineWidth = w;
  g.lineCap = 'round';
  g.beginPath();
  g.moveTo(p[0], p[1]);
  for (let i = 2; i < p.length; i += 4) g.quadraticCurveTo(p[i], p[i + 1], p[i + 2], p[i + 3]);
  g.stroke();
};
/** Dry brush: long translucent dabs that break up flat colour. */
function brush(g, seed, n, x0, x1, y0, y1, cols, a = 0.16, len = 230) {
  g.save();
  g.globalAlpha = a;
  for (let i = 0; i < n; i++)
    oval(
      g,
      cols[i % cols.length],
      lerp(x0, x1, noise(seed + i)),
      lerp(y0, y1, noise(seed + i + 333)),
      len * (0.4 + noise(seed + i + 77)),
      7 + 17 * noise(seed + i + 555),
      (noise(seed + i + 99) - 0.5) * 0.12,
    );
  g.restore();
}
function cloud(g, x, y, s, seed, [dark, mid, light] = ['#e59db8', '#fbd3cf', '#fff1d6']) {
  const pass = (col, dx, dy, k) => {
    g.fillStyle = col;
    g.beginPath();
    for (let i = 0; i < 9; i++) {
      const d = 1 - Math.abs(i - 4) / 5.4,
        r = (44 + 62 * noise(seed + i)) * s * d + 16 * s,
        cx = x + (i - 4) * 66 * s + dx * s,
        cy = y - r * 0.75 * d + dy * s;
      g.moveTo(cx, cy);
      g.arc(cx, cy, r * k, 0, TAU);
    }
    g.fill();
  };
  pass(dark, -6, 14, 1);
  pass(mid, 3, 0, 0.95);
  pass(light, 16, -13, 0.72);
}
function frond(g, x, y, a, len, droop, col) {
  const at = t => [x + Math.cos(a) * len * t, y + Math.sin(a) * len * t + droop * t * t];
  g.fillStyle = col;
  for (let i = 1; i < 25; i++) {
    const t = i / 25,
      [px, py] = at(t),
      [qx, qy] = at(t + 0.03),
      ta = Math.atan2(qy - py, qx - px),
      l = len * 0.36 * Math.sin(Math.PI * (0.14 + 0.8 * t));
    for (const s of [-1, 1]) {
      const b = ta + s * (0.95 - 0.35 * t),
        ex = px + Math.cos(b) * l,
        ey = py + Math.sin(b) * l + l * 0.3;
      g.beginPath();
      g.moveTo(px - Math.cos(ta) * 9, py - Math.sin(ta) * 9);
      g.quadraticCurveTo((px + ex) / 2, (py + ey) / 2 - l * 0.14, ex, ey);
      g.quadraticCurveTo((px + ex) / 2, (py + ey) / 2 + 3, px + Math.cos(ta) * 9, py + Math.sin(ta) * 9);
      g.fill();
    }
  }
  const [mx, my] = at(0.5),
    [ex, ey] = at(1);
  line(g, col, 7, x, y, 2 * mx - (x + ex) / 2, 2 * my - (y + ey) / 2, ex, ey);
}
function palm(g, x, y, h, lean, s, [trunk, lit, back, front] = [C.woodD, '#c98263', C.leaf, C.palm]) {
  const tx = x + lean,
    ty = y - h,
    P = t => [lerp(x, tx, t * t), lerp(y, ty, t)],
    w = t => lerp(34, 15, t) * s;
  for (const [col, a, b] of [
    [trunk, -1, 1],
    [lit, 0.25, 1],
  ]) {
    g.fillStyle = col;
    g.beginPath();
    for (let i = 0; i <= 20; i++) {
      const [px, py] = P(i / 20);
      g.lineTo(px + a * w(i / 20), py);
    }
    for (let i = 20; i >= 0; i--) {
      const [px, py] = P(i / 20);
      g.lineTo(px + b * w(i / 20), py);
    }
    g.fill();
  }
  for (let i = 1; i < 26; i++) {
    const [px, py] = P(i / 26);
    line(g, trunk, 4 * s, px - w(i / 26), py, px, py + 12 * s, px + w(i / 26), py - 3);
  }
  [-2.9, -2.3, -1.2, -0.35, 0.1].forEach((a, i) => frond(g, tx, ty, a, (330 + 40 * noise(i)) * s, 210 * s, back));
  for (const [dx, dy] of [
    [-24, 26],
    [20, 30],
    [0, 44],
  ]) {
    oval(g, trunk, tx + dx * s, ty + dy * s, 25 * s);
    oval(g, lit, tx + (dx + 7) * s, ty + (dy - 7) * s, 10 * s);
  }
  [-3.25, -2.6, -1.75, -0.75, -0.05].forEach((a, i) => frond(g, tx, ty, a, (350 + 50 * noise(i + 5)) * s, 250 * s, front));
}
function petal(g, s, col) {
  g.fillStyle = col;
  g.beginPath();
  g.moveTo(0, 0);
  g.bezierCurveTo(-42 * s, -22 * s, -46 * s, -84 * s, -13 * s, -96 * s);
  g.quadraticCurveTo(0, -84 * s, 13 * s, -98 * s);
  g.bezierCurveTo(48 * s, -82 * s, 40 * s, -20 * s, 0, 0);
  g.fill();
}
function hibiscus(g, x, y, s, r, col = C.hib, light = '#f26d9b') {
  g.save();
  g.translate(x, y);
  g.rotate(r);
  g.scale(1, 0.92);
  for (let i = 0; i < 5; i++) {
    g.save();
    g.rotate((i * TAU) / 5);
    petal(g, s * 1.08, C.deepHib);
    petal(g, s, col);
    g.translate(5 * s, -14 * s);
    petal(g, s * 0.72, light);
    line(g, col, 3 * s, 0, -10 * s, -6 * s, -34 * s, -9 * s, -58 * s, 6 * s, -34 * s, 10 * s, -56 * s);
    g.restore();
  }
  oval(g, C.deepHib, 0, 0, 17 * s);
  line(g, C.butter, 8 * s, 0, 0, 18 * s, -28 * s, 48 * s, -52 * s);
  for (let i = 0; i < 7; i++) oval(g, i % 2 ? C.butter : C.cream, (34 + noise(i) * 26) * s, (-34 - noise(i + 9) * 30) * s, 6 * s);
  g.restore();
}
function blade(g, x, y, l, a, col, rib) {
  g.save();
  g.translate(x, y);
  g.rotate(a);
  g.fillStyle = col;
  g.beginPath();
  g.moveTo(0, 0);
  g.bezierCurveTo(l * 0.3, -l * 0.36, l * 0.72, -l * 0.26, l, 0);
  g.bezierCurveTo(l * 0.7, l * 0.24, l * 0.3, l * 0.3, 0, 0);
  g.fill();
  if (rib) line(g, rib, l * 0.025, l * 0.06, 0, l * 0.5, -l * 0.05, l * 0.9, 0);
  g.restore();
}
function house(g, x, y) {
  g.save();
  g.translate(x, y);
  for (const p of [20, 150, 290, 430, 540]) {
    poly(g, C.woodD, p - 11, -190, p + 11, -190, p + 14, 0, p - 14, 0);
    poly(g, '#e6b98c', p - 20, -16, p + 20, -16, p + 24, 6, p - 24, 6);
  }
  poly(g, 'rgba(61,15,47,.5)', 0, -190, 560, -190, 545, -120, 15, -120);
  g.fillStyle = '#c9705c';
  g.fillRect(0, -410, 560, 225);
  for (let i = 0; i < 20; i++) {
    g.fillStyle = i % 2 ? '#bb6152' : '#d98268';
    g.fillRect(i * 28, -410, 25, 225);
  }
  poly(g, 'rgba(61,15,47,.3)', 0, -410, 560, -410, 560, -372, 0, -350);
  g.fillStyle = C.woodD;
  g.fillRect(-14, -194, 588, 20);
  for (const wx of [52, 392]) {
    g.fillStyle = C.cream;
    g.fillRect(wx - 8, -374, 126, 146);
    g.fillStyle = C.butter;
    g.fillRect(wx, -366, 110, 130);
    g.fillStyle = '#fff0b8';
    g.fillRect(wx + 30, -350, 50, 114);
    for (const sx of [wx - 34, wx + 100]) {
      g.fillStyle = C.palm;
      g.fillRect(sx, -372, 44, 142);
      for (let k = 0; k < 9; k++) {
        g.fillStyle = C.deep;
        g.fillRect(sx + 6, -364 + k * 15, 32, 5);
      }
    }
    g.fillStyle = C.cream;
    for (let k = 0; k < 7; k++) g.fillRect(wx + 2 + k * 17, -264, 6, 30);
    g.fillRect(wx, -268, 110, 7);
  }
  g.fillStyle = C.cream;
  g.fillRect(216, -384, 118, 196);
  g.fillStyle = C.woodD;
  g.fillRect(226, -374, 98, 186);
  g.fillStyle = C.butter;
  g.fillRect(238, -362, 74, 174);
  for (let i = 0; i < 6; i++) {
    poly(
      g,
      i % 2 ? C.cream : C.rose,
      208 - i * 11,
      -186 + i * 32,
      342 + i * 11,
      -186 + i * 32,
      353 + i * 11,
      -152 + i * 32,
      197 - i * 11,
      -152 + i * 32,
    );
    g.fillStyle = 'rgba(61,15,47,.22)';
    g.fillRect(200 - i * 11, -164 + i * 32, 150 + i * 22, 11);
  }
  g.fillStyle = C.leaf;
  g.beginPath();
  g.moveTo(-70, -388);
  g.quadraticCurveTo(40, -470, 96, -660);
  g.quadraticCurveTo(280, -636, 464, -660);
  g.quadraticCurveTo(520, -470, 630, -388);
  g.fill();
  for (let r = 0; r < 8; r++) {
    const f = r / 8,
      yy = lerp(-640, -402, f),
      x0 = lerp(104, -48, f ** 1.3),
      x1 = lerp(456, 608, f ** 1.3);
    line(g, r % 2 ? C.palm : '#48a07a', 9, x0, yy, 280, yy + 16, x1, yy);
  }
  poly(g, 'rgba(255,217,119,.28)', 464, -660, 520, -520, 630, -388, 470, -388, 400, -650);
  line(g, C.cream, 13, -72, -386, 280, -366, 632, -386);
  for (let i = 0; i < 28; i++) poly(g, C.cream, -66 + i * 25, -380, -44 + i * 25, -380, -55 + i * 25, -352);
  for (const [a, b] of [
    [96, 1],
    [464, -1],
  ]) {
    line(g, C.cream, 11, a + 34 * b, -628, a, -670, a - 30 * b, -716);
    line(g, C.cream, 11, a - 22 * b, -630, a, -670, a + 16 * b, -712);
  }
  g.restore();
}
function sunset(g) {
  g.fillStyle = grad(g, 0, 1200, [0, C.blue], [0.34, '#8cc6d8'], [0.58, '#f5cdbd'], [0.8, '#f08aa4'], [1, '#ffc46f']);
  g.fillRect(0, 0, W, H);
  brush(g, 1, 90, 0, W, 0, 520, ['#fff', C.blue, '#bfe3ea'], 0.13);
  brush(g, 41, 70, 0, W, 620, 1180, [C.rose, C.butter, '#e96f93'], 0.2);
  g.save();
  g.translate(735, 1010);
  g.globalAlpha = 0.15;
  for (let i = 0; i < 22; i++) {
    g.rotate(TAU / 22);
    poly(g, C.cream, 0, 0, -90, -1500, 90, -1500);
  }
  g.restore();
  oval(g, 'rgba(255,240,190,.35)', 735, 1010, 265);
  oval(g, '#ffe493', 735, 1010, 205);
  oval(g, '#fff2bf', 752, 994, 160);
  cloud(g, 190, 640, 1.25, 3);
  cloud(g, 930, 520, 1.1, 14);
  cloud(g, 520, 800, 0.75, 25);
  cloud(g, 1010, 890, 0.9, 36);
  cloud(g, 70, 930, 0.8, 47);
  brush(g, 88, 14, 560, 960, 960, 1110, ['#f08aa4'], 0.55, 130);
  g.fillStyle = '#8f7fa8';
  g.beginPath();
  g.moveTo(0, 1160);
  g.quadraticCurveTo(150, 1010, 300, 1100);
  g.quadraticCurveTo(420, 1060, 580, 1162);
  g.fill();
  g.fillStyle = '#5f8b95';
  g.beginPath();
  g.moveTo(1080, 1162);
  g.lineTo(1080, 1080);
  g.quadraticCurveTo(960, 1070, 850, 1162);
  g.fill();
  g.fillStyle = grad(g, 1150, 1500, [0, '#f0a58e'], [0.14, '#5aa7ae'], [0.6, C.sea], [1, '#7ccac4']);
  g.fillRect(0, 1155, W, 800);
  brush(g, 130, 70, 0, W, 1170, 1480, ['#bfe9df', '#1f7f95', '#f7b3a8'], 0.3, 130);
  for (let i = 0; i < 26; i++) oval(g, '#fff0b8', 735 + (noise(i) - 0.5) * (60 + i * 9), 1166 + i * 12, 30 + 70 * noise(i + 60), 4.5);
}
function beach(g) {
  g.fillStyle = '#d5f2e8';
  g.beginPath();
  g.moveTo(-60, 1440);
  g.bezierCurveTo(240, 1410, 560, 1540, 1140, 1452);
  g.lineTo(1140, 2000);
  g.lineTo(-60, 2000);
  g.fill();
  g.fillStyle = grad(g, 1450, 1920, [0, '#ffe2ae'], [0.5, C.sand], [1, C.sandD]);
  g.beginPath();
  g.moveTo(-60, 1458);
  g.bezierCurveTo(240, 1430, 560, 1562, 1140, 1476);
  g.lineTo(1140, 2000);
  g.lineTo(-60, 2000);
  g.fill();
  brush(g, 210, 70, 0, W, 1560, 1920, ['#fff0c9', '#d99a6d', '#f7b99a'], 0.3, 170);
}
const kampung = g => {
  palm(g, 60, 1545, 760, 90, 0.95);
  palm(g, 520, 1500, 620, 110, 0.72);
  oval(g, 'rgba(93,42,48,.28)', 330, 1546, 390, 34);
  house(g, 40, 1540);
  palm(g, 1010, 1600, 980, -110, 1.05);
  blade(g, 10, 1560, 150, -1.2, C.palm, C.leaf);
  blade(g, 24, 1570, 170, -0.6, C.leaf, C.palm);
  blade(g, 640, 1560, 90, -2, C.palm);
  blade(g, 650, 1562, 100, -1.1, C.leaf);
};
/** Hibiscus hedge. top = height of the leaves at the frame edges and in the middle; everything below is solid. */
function hedge(g, seed, side, mid) {
  const top = x => lerp(mid, side, Math.abs((x / W) * 2 - 1) ** 2);
  g.fillStyle = C.deep;
  g.beginPath();
  g.moveTo(-40, 2000);
  for (let x = -40; x <= 1120; x += 40) g.lineTo(x, top(x) + 46);
  g.lineTo(1120, 2000);
  g.fill();
  for (const [n, off, col, rib] of [
    [46, 34, C.deep],
    [44, 56, C.leaf, C.deep],
    [36, 100, C.palm, C.leaf],
    [16, 118, '#57a878', C.palm],
  ])
    for (let i = 0; i < n; i++) {
      const x = -40 + (1160 * (i + noise(seed + i + off))) / n,
        a = -Math.PI / 2 + (noise(seed + i * 3 + off) - 0.5) * 2.3;
      blade(g, x, top(x) + off + 40 * noise(seed + i + 7), 104 + 50 * noise(seed + i + 70), a, col, rib);
    }
  g.fillStyle = grad(g, mid + 60, 1920, [0, 'rgba(13,66,63,0)'], [0.45, C.deep], [1, '#08302f']);
  g.fillRect(-40, mid + 60, 1160, 900);
}
const bush = g => {
  hedge(g, 5, 1420, 1590);
  [
    [70, 1500, 1.15, 0.3],
    [205, 1606, 0.85, -0.6],
    [1010, 1490, 1.2, -0.4],
    [880, 1610, 0.8, 0.7],
    [30, 1680, 0.8, 1.2],
    [1056, 1690, 0.85, 0.2],
  ].forEach(([x, y, s, r], i) => hibiscus(g, x, y, s, r, i % 3 === 1 ? '#f0a63c' : C.hib, i % 3 === 1 ? C.butter : '#f26d9b'));
};
function shop(g) {
  g.fillStyle = grad(g, 300, 1500, [0, '#74b9a4'], [0.55, '#4c9b8a'], [1, '#2f7a70']);
  g.fillRect(0, 0, W, H);
  brush(g, 310, 110, 0, W, 380, 1200, ['#9fd5bd', '#37857a', '#f2d9a0'], 0.15);
  g.fillStyle = C.cream;
  g.fillRect(0, 1196, W, 20);
  g.fillStyle = '#e4849f';
  g.fillRect(0, 1216, W, 500);
  for (let r = 0; r < 5; r++)
    for (let c = 0; c < 12; c++) {
      const x = c * 92 + 34,
        y = 1262 + r * 92;
      g.fillStyle = (r + c) % 2 ? '#f7bcc4' : '#fbe3c6';
      g.fillRect(x - 43, y - 43, 86, 86);
      for (let k = 0; k < 4; k++)
        oval(g, (r + c) % 2 ? C.hib : C.palm, x + Math.cos((k * TAU) / 4) * 17, y + Math.sin((k * TAU) / 4) * 17, 13, 8, (k * TAU) / 4);
      oval(g, C.butter, x, y, 7);
    }
  // shuttered window with the sea behind it
  g.fillStyle = C.cream;
  g.fillRect(56, 590, 268, 480);
  g.fillStyle = grad(g, 600, 1060, [0, '#7fc1d8'], [0.6, '#f6c3bb'], [1, '#ffd88a']);
  g.fillRect(76, 610, 228, 440);
  cloud(g, 200, 800, 0.42, 8);
  g.fillStyle = C.sea;
  g.fillRect(76, 960, 228, 90);
  g.save();
  g.beginPath();
  g.rect(76, 610, 228, 440);
  g.clip();
  palm(g, 130, 1080, 300, 40, 0.42);
  g.restore();
  g.fillStyle = C.cream;
  g.fillRect(182, 610, 14, 440);
  g.fillRect(76, 760, 228, 12);
  for (const x of [18, 300]) {
    g.fillStyle = C.deepHib;
    g.fillRect(x, 580, 70, 500);
    g.fillStyle = C.hib;
    g.fillRect(x + 5, 585, 60, 490);
    for (let k = 0; k < 19; k++) {
      g.fillStyle = k % 1 ? C.hib : C.deepHib;
      g.fillRect(x + 13, 600 + k * 25, 44, 9);
    }
  }
  // clock, calendar and biscuit tins
  g.save();
  g.translate(20, -60);
  oval(g, C.woodD, 905, 640, 98);
  oval(g, '#c98263', 910, 636, 88);
  oval(g, C.cream, 905, 640, 74);
  for (let i = 0; i < 12; i++) oval(g, C.ink, 905 + Math.cos((i * TAU) / 12) * 60, 640 + Math.sin((i * TAU) / 12) * 60, i % 3 ? 3 : 6);
  line(g, C.ink, 8, 905, 640, 920, 625, 938, 612);
  line(g, C.ink, 6, 905, 640, 895, 615, 888, 590);
  g.restore();
  g.fillStyle = C.woodD;
  g.fillRect(790, 1040, 290, 24);
  poly(g, 'rgba(13,66,63,.35)', 790, 1064, 1080, 1064, 1080, 1096, 812, 1096);
  [
    [812, '#e8b04a', C.hib],
    [908, C.hib, C.cream],
    [1004, C.blue, C.butter],
  ].forEach(([x, a, b]) => {
    g.fillStyle = a;
    g.fillRect(x, 910, 82, 130);
    g.fillStyle = 'rgba(255,255,255,.28)';
    g.fillRect(x + 56, 910, 14, 130);
    g.fillStyle = C.cream;
    g.fillRect(x - 4, 896, 90, 20);
    oval(g, C.cream, x + 40, 980, 30, 34);
    hibiscus(g, x + 40, 984, 0.24, x, b === C.cream ? C.palm : b);
  });
  g.fillStyle = grad(g, 300, 760, [0, 'rgba(61,15,47,.4)'], [1, 'rgba(61,15,47,0)']);
  g.fillRect(0, 300, W, 460);
}
const ceiling = g => {
  g.fillStyle = grad(g, 0, 330, [0, '#8cc6d8'], [1, '#f7c3c4']);
  g.fillRect(-60, -60, W + 120, 350);
  [
    [60, 330, 1.2, 1],
    [420, 300, 1.15, 12],
    [780, 330, 1.25, 23],
    [1090, 300, 1, 34],
    [220, 190, 1.2, 45],
    [640, 180, 1.3, 56],
    [1000, 170, 1.1, 67],
    [30, 90, 1.1, 78],
    [430, 70, 1.2, 89],
    [850, 60, 1.2, 91],
  ].forEach(a => cloud(g, ...a));
};
function cup(g, x, y, s) {
  g.save();
  g.translate(x, y);
  g.scale(s, s);
  oval(g, 'rgba(61,15,47,.28)', -14, 34, 150, 30);
  oval(g, '#cfd9d2', 0, 24, 140, 30);
  oval(g, C.cream, 0, 16, 140, 28);
  oval(g, '#e3dcc4', 0, 14, 88, 15);
  g.strokeStyle = C.cream;
  g.lineWidth = 17;
  g.beginPath();
  g.ellipse(-88, -56, 31, 34, 0, 0, TAU);
  g.stroke();
  g.fillStyle = C.cream;
  g.beginPath();
  g.moveTo(-90, -106);
  g.bezierCurveTo(-88, -20, -56, 10, -42, 12);
  g.lineTo(42, 12);
  g.bezierCurveTo(56, 10, 88, -20, 90, -106);
  g.fill();
  g.fillStyle = 'rgba(75,154,194,.28)';
  g.beginPath();
  g.moveTo(-90, -106);
  g.bezierCurveTo(-88, -20, -56, 10, -42, 12);
  g.lineTo(-14, 12);
  g.bezierCurveTo(-44, -20, -56, -60, -54, -106);
  g.fill();
  hibiscus(g, 10, -46, 0.3, 0.2);
  blade(g, 38, -42, 36, 0.1, C.palm);
  blade(g, -18, -42, 36, 3, C.palm);
  oval(g, '#f7ead0', 0, -106, 90, 21);
  oval(g, '#4d2320', 0, -103, 78, 15);
  oval(g, '#8a4a33', 20, -105, 44, 7);
  g.restore();
}
function table(g) {
  g.fillStyle = grad(g, 1640, 1920, [0, '#7d1a45'], [0.4, '#5a1238'], [1, C.ink]);
  g.fillRect(-60, 1640, W + 120, 400);
  oval(g, '#8fa6a6', W / 2, 1650, 790, 122);
  oval(g, '#b98f86', W / 2, 1638, 790, 122);
  oval(g, '#f8eedb', W / 2, 1614, 790, 122);
  g.save();
  g.beginPath();
  g.ellipse(W / 2, 1614, 790, 122, 0, 0, TAU);
  g.clip();
  brush(g, 400, 60, -60, 1140, 1500, 1740, ['#fff', '#d8dcd6', '#f3c9c4'], 0.4, 170);
  for (let i = 0; i < 13; i++) {
    const x = noise(i + 410) * 1100,
      y = 1510 + noise(i + 430) * 210;
    line(g, 'rgba(110,130,138,.45)', 3 + 3 * noise(i), x, y, x + 70, y + 12, x + 130, y - 4, x + 200, y + 30, x + 270, y + 14);
  }
  g.restore();
  cup(g, 190, 1608, 1.02);
  g.save();
  g.translate(888, 1622);
  oval(g, 'rgba(61,15,47,.28)', -12, 16, 172, 32);
  oval(g, '#7fb5a4', 0, 8, 168, 32);
  oval(g, C.cream, 0, 2, 156, 27);
  for (const [x, y] of [
    [-62, -12],
    [54, -8],
    [-4, -46],
  ]) {
    poly(g, '#b5652f', x - 74, y, x + 70, y, x + 62, y + 16, x - 66, y + 16);
    poly(g, '#7fae52', x - 72, y - 9, x + 68, y - 9, x + 70, y + 2, x - 74, y + 2);
    poly(g, '#ffe493', x - 66, y - 15, x + 62, y - 15, x + 66, y - 8, x - 70, y - 8);
    poly(g, '#d98a45', x - 52, y - 40, x + 78, y - 40, x + 70, y - 14, x - 74, y - 14);
    poly(g, '#efb064', x - 36, y - 38, x + 74, y - 38, x + 66, y - 22, x - 46, y - 22);
  }
  g.restore();
}
function lantern(g) {
  line(g, C.woodD, 5, 110, 0, 110, 40, 110, 84);
  g.fillStyle = C.woodD;
  g.fillRect(78, 78, 64, 16);
  for (const [k, c] of [
    [1, C.hib],
    [0.76, '#ef5d86'],
    [0.46, '#ff9f8c'],
    [0.2, '#ffd08a'],
  ])
    oval(g, c, 110 + (1 - k) * 12, 184, 98 * k, 98);
  for (let i = -2; i < 3; i++) line(g, 'rgba(163,26,80,.6)', 3, 110 + i * 14, 88, 110 + i * 70, 184, 110 + i * 14, 280);
  g.fillStyle = C.butter;
  g.fillRect(80, 272, 60, 15);
  for (let i = 0; i < 6; i++) line(g, C.butter, 5, 86 + i * 10, 288, 84 + i * 11, 320, 85 + i * 10, 350 + 14 * noise(i));
}
const hang = (g, S, x, y, z, r) => {
  g.save();
  g.translate(x, y);
  g.rotate(r);
  S.draw(g, 'r.lan', lantern, -110 * z, 0, z, 220, 380);
  g.restore();
};
function storm(g) {
  g.fillStyle = grad(g, 0, 1500, [0, '#3f6d8f'], [0.4, '#7698ae'], [0.72, '#c3a3b6'], [1, '#d9a9a8']);
  g.fillRect(0, 0, W, H);
  brush(g, 510, 120, 0, W, 0, 1200, ['#2f5b7d', '#a9c3cf', '#8d86a8'], 0.17);
  const wet = ['#47667f', '#6f8ea3', '#a7bac3'];
  [
    [120, 210, 1.5, 4],
    [620, 160, 1.7, 15],
    [1040, 280, 1.4, 26],
    [330, 420, 1.1, 37],
    [900, 520, 0.9, 48],
  ].forEach(a => cloud(g, ...a, wet));
  g.fillStyle = '#6d8799';
  g.beginPath();
  g.moveTo(0, 1240);
  g.quadraticCurveTo(240, 900, 520, 1120);
  g.quadraticCurveTo(800, 880, 1080, 1160);
  g.lineTo(1080, 1300);
  g.lineTo(0, 1300);
  g.fill();
  const dim = ['#3b3a55', '#7d6a7c', '#2f6263', '#3f7a70'];
  palm(g, 90, 1340, 640, 60, 0.8, dim);
  palm(g, 1000, 1330, 600, -70, 0.75, dim);
  g.save();
  g.translate(0, 0);
  g.globalAlpha = 0.95;
  house(g, 470, 1350);
  g.restore();
  g.fillStyle = 'rgba(63,93,124,.4)';
  g.fillRect(0, 560, W, 800);
  g.fillStyle = grad(g, 1330, 1800, [0, '#8a7d8c'], [1, '#6a4f63']);
  g.fillRect(0, 1335, W, 700);
  brush(g, 540, 60, 0, W, 1350, 1700, ['#b9c9d2', '#4d5570', '#e2a9a0'], 0.32, 190);
  for (const [x, y, r] of [
    [250, 1420, 190],
    [820, 1470, 240],
    [470, 1540, 260],
  ]) {
    oval(g, '#5f7f99', x, y, r, r * 0.15);
    oval(g, '#b4cbd6', x + 14, y - 3, r * 0.82, r * 0.1);
  }
  const q = g.createRadialGradient(560, 960, 60, 560, 960, 720);
  q.addColorStop(0, 'rgba(255,170,140,.75)');
  q.addColorStop(0.5, 'rgba(240,120,150,.35)');
  q.addColorStop(1, 'rgba(240,120,150,0)');
  g.fillStyle = q;
  g.fillRect(0, 0, W, H);
}
const rain = g => {
  g.lineCap = 'round';
  for (let i = 0; i < 150; i++) {
    const x = noise(i + 600) * W,
      y = noise(i + 800) * H,
      l = 70 + 90 * noise(i + 900);
    g.strokeStyle = `rgba(233,246,250,${0.25 + 0.4 * noise(i + 950)})`;
    g.lineWidth = 3 + 2 * noise(i);
    for (const o of [-H, 0, H]) {
      g.beginPath();
      g.moveTo(x, y + o);
      g.lineTo(x - l * 0.14, y + o + l);
      g.stroke();
    }
  }
};
function banana(g) {
  for (const [x, y, l, a, c] of [
    [-40, 1500, 760, -1.32, C.leaf],
    [-60, 1560, 640, -0.86, C.palm],
    [-30, 1620, 520, -0.42, C.leaf],
    [1130, 1500, 700, -1.86, C.leaf],
    [1150, 1580, 600, -2.35, C.palm],
  ]) {
    g.save();
    g.translate(x, y);
    g.rotate(a);
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(0, 0);
    g.bezierCurveTo(l * 0.25, -l * 0.22, l * 0.8, -l * 0.18, l, 0);
    for (let k = 9; k > 0; k--) {
      const t = k / 10,
        w = l * 0.17 * Math.sin(Math.PI * Math.min(1, t * 1.06));
      g.lineTo(l * t + 12, w);
      g.lineTo(l * t, w * 0.55);
      g.lineTo(l * t - 8, w);
    }
    g.fill();
    for (let k = 1; k < 13; k++)
      line(
        g,
        c === C.palm ? C.leaf : C.palm,
        4,
        (l * k) / 14,
        0,
        (l * k) / 14 + 18,
        -l * 0.06,
        (l * k) / 14 + 40,
        -l * 0.13 * Math.sin((Math.PI * k) / 14),
      );
    line(g, '#9fcf8c', 11, 0, 0, l * 0.5, -6, l * 0.97, 0);
    g.restore();
  }
}
function payung(g) {
  line(g, C.woodD, 20, 500, 40, 500, 600, 500, 1190);
  line(g, '#e0a06a', 7, 505, 40, 505, 600, 505, 1190);
  g.fillStyle = '#8f1c4b';
  g.beginPath();
  g.ellipse(500, 338, 476, 74, 0, 0, TAU);
  g.fill();
  g.fillStyle = '#c94870';
  g.beginPath();
  g.ellipse(520, 346, 400, 52, 0, 0, TAU);
  g.fill();
  for (let i = 0; i < 9; i++) line(g, C.butter, 4, 500, 200, 500 + (i - 4) * 50, 300, 500 + (i - 4) * 112, 392 - Math.abs(i - 4) * 14);
  const n = 8,
    rx = i => 500 - Math.cos((Math.PI * i) / n) * 482,
    ry = i => 330 + Math.sin((Math.PI * i) / n) * 26,
    cols = [C.deepHib, C.hib, '#e4487f', C.hib, '#ee6592', '#f27ba0', '#f79ab0', '#f58aa5'];
  for (let i = 0; i < n; i++) {
    const a = rx(i),
      b = rx(i + 1),
      k = v => 500 + (v - 500) * 0.74;
    g.fillStyle = cols[i];
    g.beginPath();
    g.moveTo(500, 26);
    g.quadraticCurveTo(k(a), 80, a, ry(i));
    g.quadraticCurveTo((a + b) / 2, (ry(i) + ry(i + 1)) / 2 - 34, b, ry(i + 1));
    g.quadraticCurveTo(k(b), 80, 500, 26);
    g.fill();
  }
  for (let i = 0; i <= n; i++) line(g, C.butter, 5, 500, 26, 500 + (rx(i) - 500) * 0.74, 80, rx(i), ry(i));
  g.save();
  g.globalAlpha = 0.9;
  line(g, C.cream, 9, 210, 168, 500, 224, 790, 168);
  g.restore();
  [
    [330, 236, 0.5],
    [500, 262, 0.58],
    [672, 236, 0.5],
  ].forEach(([x, y, s], i) => hibiscus(g, x, y, s, i, C.butter, C.cream));
  poly(g, C.butter, 488, 34, 494, -2, 506, -2, 512, 34);
  oval(g, C.woodD, 500, 32, 24, 11);
}
function dune(g) {
  g.fillStyle = grad(g, 1560, 1920, [0, '#ffe6b4'], [0.35, '#f6cf95'], [1, '#c9835f']);
  g.beginPath();
  g.moveTo(-60, 1590);
  g.bezierCurveTo(180, 1520, 330, 1580, 540, 1588);
  g.bezierCurveTo(760, 1596, 900, 1520, 1140, 1580);
  g.lineTo(1140, 2000);
  g.lineTo(-60, 2000);
  g.fill();
  brush(g, 700, 60, 0, W, 1640, 1910, ['#fff1cc', '#cf8d63', '#f4b196'], 0.3, 180);
  for (const [x, y] of [
    [20, 1700],
    [1064, 1690],
  ])
    for (let i = 0; i < 11; i++) blade(g, x + (i - 5) * 16, y + 40, 150 + 60 * noise(i + x), -Math.PI / 2 + (i - 5) * 0.2, i % 2 ? C.palm : C.leaf);
  hibiscus(g, 96, 1770, 1.05, 0.2);
  hibiscus(g, 986, 1776, 1.1, -0.5);
  hibiscus(g, 196, 1846, 0.7, 0.9, '#f0a63c', C.butter);
  hibiscus(g, 884, 1850, 0.7, 0.4, '#f0a63c', C.butter);
}
function kuih(g) {
  oval(g, 'rgba(93,42,48,.35)', 235, 232, 226, 40);
  oval(g, C.palm, 240, 212, 222, 46);
  oval(g, C.leaf, 240, 206, 206, 38);
  line(g, '#9fcf8c', 7, 34, 206, 240, 196, 446, 206);
  poly(g, '#fff3e4', 130, 62, 296, 44, 372, 74, 206, 96);
  poly(g, '#f26d9b', 142, 62, 294, 47, 358, 73, 206, 91);
  for (let i = 0; i < 6; i++) {
    const y = i * 20;
    poly(g, i % 2 ? '#fff3e4' : C.hib, 130, 62 + y, 206, 96 + y, 206, 117 + y, 130, 83 + y);
    poly(g, i % 2 ? '#fffaf0' : '#f0588c', 206, 96 + y, 372, 74 + y, 372, 95 + y, 206, 117 + y);
  }
  line(g, 'rgba(255,255,255,.7)', 6, 160, 64, 230, 54, 290, 52);
}
/** One small clue on the sand for each quirk; nothing if the caller supplied its own words. */
const clue = {
  hungry(g) {
    oval(g, C.blue, 0, 0, 120, 32);
    oval(g, C.cream, 0, -5, 114, 28);
    oval(g, '#d9e6e0', 4, -3, 78, 17);
    line(g, C.blue, 4, -30, -6, -10, 0, 10, -6);
    for (let i = 0; i < 7; i++) oval(g, i % 2 ? C.hib : C.rose, -50 + 105 * noise(i + 5), -10 + 14 * noise(i + 8), 6, 4);
  },
  zoomies(g) {
    for (let i = 0; i < 9; i++) {
      const u = i / 8,
        x = -190 + 390 * u,
        y = 46 * Math.sin(u * 7) - 10;
      g.save();
      g.translate(x, y);
      g.rotate(1.5 + 0.7 * Math.cos(u * 7));
      g.scale(0.62 + u * 0.1, 0.5);
      for (const [a, b, q, w] of [
        [0, 8, 25, 20],
        [-25, -16, 9, 13],
        [-9, -30, 9, 13],
        [9, -30, 9, 13],
        [25, -16, 9, 13],
      ])
        oval(g, '#a9674f', a, b, q, w);
      g.restore();
    }
  },
  naps(g) {
    g.save();
    g.rotate(-0.06);
    for (const [c, k, d] of [
      [C.deepHib, 1, 8],
      [C.rose, 1, 0],
      ['#ffd0d8', 0.8, -7],
    ]) {
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(-130 * k, -62 * k + d);
      g.quadraticCurveTo(0, -44 * k + d, 130 * k, -62 * k + d);
      g.quadraticCurveTo(108 * k, d, 130 * k, 44 * k + d);
      g.quadraticCurveTo(0, 30 * k + d, -130 * k, 44 * k + d);
      g.quadraticCurveTo(-108 * k, d, -130 * k, -62 * k + d);
      g.fill();
    }
    hibiscus(g, 0, -12, 0.32, 0.4);
    g.restore();
  },
  vacuum(g) {
    line(g, C.ink, 20, -70, -40, -180, -190, -186, -20);
    line(g, C.blue, 12, -70, -40, -180, -190, -186, -20);
    poly(g, C.ink, -240, -22, -146, -22, -136, 10, -250, 10);
    oval(g, C.ink, -40, 6, 24);
    oval(g, C.ink, 78, 6, 24);
    oval(g, C.deepHib, 18, -44, 118, 52);
    oval(g, C.hib, 24, -50, 106, 44);
    oval(g, '#f58aa5', 44, -70, 58, 13, 0.1);
    poly(g, C.cream, -8, -98, 6, -98, 6, -4, -8, -4);
    line(g, C.ink, 11, -20, -92, 24, -136, 70, -88);
    oval(g, C.butter, 84, -48, 11);
  },
  thief(g) {
    g.save();
    g.rotate(-0.28);
    for (const [c, d] of [
      [C.ink, 14],
      [C.butter, 7],
      [C.blue, 0],
    ]) {
      g.fillStyle = c;
      g.beginPath();
      g.moveTo(-135, d);
      g.bezierCurveTo(-135, -46 + d, -30, -34 + d, 40, -46 + d);
      g.bezierCurveTo(165, -58 + d, 165, 50 + d, 40, 42 + d);
      g.bezierCurveTo(-30, 36 + d, -135, 44 + d, -135, d);
      g.fill();
    }
    line(g, C.hib, 15, -20, -34, 60, -58, 92, -2);
    line(g, C.hib, 15, -20, 34, 60, 40, 92, -2);
    g.fillStyle = C.sand;
    g.beginPath();
    g.arc(-134, -30, 26, 0, TAU);
    g.arc(-116, -48, 18, 0, TAU);
    g.fill();
    g.restore();
  },
};
function lobby(g) {
  g.fillStyle = grad(g, 0, 1500, [0, C.blue], [0.6, C.pale], [1, '#fbe0c0']);
  g.fillRect(0, 0, W, H);
  g.save();
  g.translate(W / 2, 830);
  for (let i = 0; i < 28; i++) {
    g.rotate(TAU / 28);
    g.globalAlpha = 0.3;
    poly(g, C.cream, 0, 0, -68, -1500, 68, -1500);
  }
  g.restore();
  brush(g, 810, 90, 0, W, 0, 1300, ['#fff', C.blue, '#ffe6b4'], 0.14);
  oval(g, C.butter, W / 2, 830, 505);
  oval(g, C.deepHib, W / 2, 830, 476);
  oval(g, '#e2557f', W / 2, 830, 464);
  g.save();
  g.beginPath();
  g.arc(W / 2, 830, 464, 0, TAU);
  g.clip();
  brush(g, 850, 60, 60, 1020, 380, 1300, ['#f491ae', '#cf2f66', '#ff9f8c'], 0.3);
  g.restore();
  g.save();
  g.translate(30, 1430);
  g.scale(0.62, 0.62);
  g.translate(0, 0);
  house(g, -40, 0);
  g.restore();
  cloud(g, 860, 1290, 1.2, 120);
  cloud(g, 380, 1370, 1, 131);
  cloud(g, 640, 1400, 1.2, 142);
  palm(g, 30, 1500, 930, 60, 0.9);
  palm(g, 1050, 1500, 1010, -70, 0.95);
  g.fillStyle = C.palm;
  g.beginPath();
  g.moveTo(-60, 1420);
  g.quadraticCurveTo(540, 1330, 1140, 1420);
  g.lineTo(1140, 2000);
  g.lineTo(-60, 2000);
  g.fill();
}
const cardFront = g => {
  hedge(g, 25, 1290, 1420);
  [
    [74, 1370, 1.15, 0.3],
    [1004, 1366, 1.2, -0.4],
    [196, 1444, 0.72, -0.6],
    [888, 1446, 0.72, 0.7],
  ].forEach(([x, y, s, r], i) => hibiscus(g, x, y, s, r, i > 1 ? '#f0a63c' : C.hib, i > 1 ? C.butter : '#f26d9b'));
};
/** Printed-card border, warm vignette and paper specks over every scene. */
function paper(g) {
  const q = g.createRadialGradient(W / 2, 900, 620, W / 2, 940, 1240);
  q.addColorStop(0, 'rgba(93,42,48,0)');
  q.addColorStop(1, 'rgba(93,30,48,.42)');
  g.fillStyle = q;
  g.fillRect(0, 0, W, H);
  for (let i = 0; i < 900; i++) {
    g.fillStyle = i % 3 ? 'rgba(255,243,212,.16)' : 'rgba(61,15,47,.13)';
    g.fillRect(noise(i + 1000) * W, noise(i + 3000) * H, 2 + 4 * noise(i), 2 + 3 * noise(i + 5));
  }
  const m = 26,
    r = 46,
    path = d => {
      const a = m + d,
        b = W - m - d,
        c = H - m - d;
      g.moveTo(a + r, a);
      g.lineTo(b - r, a);
      g.arc(b, a, r, Math.PI, Math.PI / 2, true);
      g.lineTo(b, c - r);
      g.arc(b, c, r, -Math.PI / 2, Math.PI, true);
      g.lineTo(a + r, c);
      g.arc(a, c, r, 0, -Math.PI / 2, true);
      g.lineTo(a, a + r);
      g.arc(a, a, r, Math.PI / 2, 0, true);
    };
  g.fillStyle = '#fbecc9';
  g.beginPath();
  g.rect(-5, -5, W + 10, H + 10);
  path(0);
  g.closePath();
  g.fill('evenodd');
  g.strokeStyle = C.hib;
  g.lineWidth = 4;
  g.beginPath();
  path(-9);
  g.closePath();
  g.stroke();
}

/** Crop stray slivers off a cut-out, once per trailer. */
function cast(S, c) {
  const key = 'r.cast.' + c.id;
  if (S.cache.has(key)) return S.cache.get(key);
  const w = c.cut.width,
    h = c.cut.height,
    d = c.cut.getContext('2d').getImageData(0, 0, w, h).data,
    on = (x, y) => d[(y * w + x) * 4 + 3] > 110;
  const span = (n, m, f) => {
    let lo = n,
      hi = 0,
      run = 0;
    for (let i = 0; i <= n; i++) {
      let k = 0;
      if (i < n) for (let j = 0; j < m; j++) k += f(i, j);
      if (k > m * 0.015) run++;
      else {
        if (run > n * 0.03) {
          lo = Math.min(lo, i - run);
          hi = Math.max(hi, i);
        }
        run = 0;
      }
    }
    return hi > lo ? [lo, hi] : [0, n];
  };
  const [x0, x1] = span(w, h, on),
    [y0, y1] = span(h, w, (y, x) => x >= x0 && x < x1 && on(x, y)),
    cut = document.createElement('canvas');
  cut.width = x1 - x0;
  cut.height = y1 - y0;
  const q = cut.getContext('2d');
  q.drawImage(c.cut, -x0, -y0);
  const out = { ...c, id: c.id + '~r', cut, head: cropHead(c, x0 / w, y0 / h, (x1 - x0) / w, (y1 - y0) / h) };
  S.cache.set(key, out);
  return out;
}
/** Cast member standing behind an edge at y = edge, with an offset print shadow so pale fur reads on pale skies. */
function act(g, S, who, { x, edge, h, w, flip, sink = 0.16, dy = 0, rot = 0, tint = TINT, ...o }) {
  const c = cast(S, who),
    k = Math.min(h / c.cut.height, w / c.cut.width),
    ph = c.cut.height * k,
    y = S.lift(c, { y: edge + ph * sink, h, w }, edge - 20) + dy,
    base = { x, y, h, w, flip, rot, ...o };
  S.pet(g, c, { ...base, x: x - 13, y: y + 9, flat: '#6b1d45', alpha: 0.55 });
  S.pet(g, c, { ...base, tint, rim: ['#ffe39a', flip ? -9 : 9, -6] });
  return { top: y - ph, head: x + (c.head.x - 0.5) * c.cut.width * k * (flip ? -1 : 1), h: ph };
}
/** Both friends together. The shorter one stands in front, so nobody's face is hidden. */
function duo(g, S, a, b) {
  [a, b] = S.pair(cast(S, S.star), cast(S, S.co), a, b);
  const tall = (who, o) => {
      const { cut } = cast(S, who);
      return cut.height * Math.min(o.h / cut.height, o.w / cut.width);
    },
    both = [
      [S.star, a],
      [S.co, b],
    ];
  if (tall(S.star, a) < tall(S.co, b)) both.reverse();
  for (const [who, o] of both) act(g, S, who, { ...o, flip: S.face(who, who === S.star ? -1 : 1) });
}
const TINT = ['#ffd2c4', 0.5],
  COOL = ['#d9c4dc', 0.55];
const at = (g, S, key, fn, x = 0, y = 0, z = 1.06) => S.draw(g, 'r.' + key, fn, (W * (1 - z)) / 2 + x, (H * (1 - z)) / 2 + y, z);
/** Outlined script is costly to stroke, so each caption is painted once and then moved as a picture. Returns the text block height. */
function sign(g, S, key, y, fn, { alpha = 1, k = 1 } = {}) {
  if (alpha <= 0) return 0;
  let th = 0;
  const c = S.layer(
    'r.sign.' + key,
    g => {
      th = fn(g);
    },
    W,
    560,
  );
  if (th) c.th = th;
  g.save();
  g.globalAlpha *= alpha;
  g.drawImage(c, (W / 2) * (1 - k), y - 280 * k, W * k, 560 * k);
  g.restore();
  return c.th;
}
/** Narrowest width that keeps the same size and line count, so no caption ends in a lonely word. */
const even = (g, S, s, p) => {
  const a = S.text(g, s, p);
  let w = p.w;
  for (let k = w - 30; k > 300; k -= 30) {
    const b = S.text(g, s, { ...p, w: k });
    if (b.lines !== a.lines || b.size !== a.size) break;
    w = k;
  }
  g.clearRect(-50, -200, W + 100, 960);
  return { ...p, w };
};
const say = (g, S, s, y, { alpha, ...o } = {}) =>
  sign(
    g,
    S,
    s + y,
    y,
    g => {
      const p = even(g, S, s, { y: 280, w: 900, size: 98, font: 'Lobster', color: C.cream, stroke: C.ink, strokeW: 20, maxLines: 2, lh: 1.1, ...o });
      S.text(g, s, { ...p, x: W / 2 - 5, y: 288, color: C.ink });
      return S.text(g, s, p).h;
    },
    { alpha },
  );
const swash = (g, y, k, w = 330) => {
  if (k <= 0) return;
  g.save();
  g.beginPath();
  g.rect(W / 2 - w - 40, y - 80, (w * 2 + 80) * k, 160);
  g.clip();
  for (const [c, e] of [
    [C.ink, 9],
    [C.butter, 0],
  ]) {
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(W / 2 - w - e, y + 16);
    g.bezierCurveTo(W / 2 - w * 0.3, y - 34 - e, W / 2 + w * 0.3, y + 30 - e, W / 2 + w + e, y - 28 - e * 0.4);
    g.bezierCurveTo(W / 2 + w * 0.3, y + 52 + e, W / 2 - w * 0.3, y - 8 + e, W / 2 - w - e, y + 16);
    g.fill();
  }
  g.restore();
};
function petals(g, T, n, seed = 0) {
  for (let i = 0; i < n; i++) {
    const q = (T * (0.1 + 0.07 * noise(i + seed)) + noise(i + seed + 20)) % 1;
    g.save();
    g.translate(1180 - q * 1300 + 40 * Math.sin(T * 2 + i), 330 + noise(i + seed + 40) * 700 + q * 520 + 26 * Math.sin(T * 3 + i * 2));
    g.rotate(T * (1 + noise(i)) + i);
    g.scale(1, 0.55 + 0.45 * Math.sin(T * 2.4 + i));
    petal(g, 0.42 + 0.4 * noise(i + seed + 60), i % 3 ? C.hib : '#fbb6c6');
    g.restore();
  }
}
function waves(g, T) {
  for (let i = 0; i < 5; i++) {
    const y = 1215 + i * i * 13 + i * 14;
    g.strokeStyle = i % 2 ? 'rgba(255,240,190,.55)' : 'rgba(225,250,243,.6)';
    g.lineWidth = 3 + i;
    g.beginPath();
    for (let x = -20; x <= 1100; x += 56) g.lineTo(x, y + Math.sin(x * 0.013 + T * (1.6 + i * 0.3) + i * 2) * (3 + i * 2));
    g.stroke();
  }
}
function perahu(g, x, y, r) {
  g.save();
  g.translate(x, y);
  g.rotate(r);
  poly(g, C.cream, 4, -14, 4, -150, 92, -34);
  poly(g, C.rose, 4, -60, 4, -96, 48, -92, 70, -62);
  poly(g, C.hib, -4, -20, -4, -130, -62, -30);
  g.fillStyle = C.woodD;
  g.fillRect(-3, -156, 7, 150);
  g.fillStyle = C.ink;
  g.beginPath();
  g.moveTo(-110, -22);
  g.quadraticCurveTo(0, 34, 124, -30);
  g.quadraticCurveTo(80, 28, 0, 28);
  g.quadraticCurveTo(-84, 26, -110, -22);
  g.fill();
  line(g, C.butter, 5, -98, -10, 0, 24, 110, -16);
  g.restore();
}

const L = {
  hungry: (a, b) => [
    `${a} and the Last Kuih`,
    [
      'By the sea, a lonely heart was aching.',
      `Correction: it was ${a}’s stomach.`,
      'Then a stranger came in from the rain.',
      `They shared everything. ${b} shared less.`,
    ],
  ],
  zoomies: (a, b) => [
    `${a} Runs at Midnight`,
    [
      'They said nobody could outrun the monsoon.',
      `${a} tried. Indoors. At 3 a.m.`,
      'Then fate sent a friend with muddy paws.',
      `Now ${a} has a friend. We have no vases.`,
    ],
  ],
  naps: (a, b) => [
    `While ${a} Slept`,
    [
      'The years rolled by like waves.',
      `${a} slept through all of them.`,
      'Until a tired stranger sought shelter.',
      `${b} took the good pillow. ${a} allowed it.`,
    ],
  ],
  vacuum: (a, b) => [
    `${a} and the Howling Wind`,
    [
      'Every Sunday, a terrible roar.',
      `${a} blamed the sea. It was the vacuum.`,
      'One brave soul walked through the storm.',
      `${b} was scared too. Best friends.`,
    ],
  ],
  thief: (a, b) => [
    `${a} and the Lost Selipar`,
    [
      'A house by the sea. One missing selipar.',
      `${a} wept. ${a} was also chewing it.`,
      'But a stranger had seen everything.',
      `${b} never told. ${b} got the left one.`,
    ],
  ],
};

export default {
  id: 'romance',
  name: 'Friendship weepie',
  blurb: 'Best friends, big feelings',
  fonts: ['Lobster'],
  palette: { card: '#fdebc8', onCard: '#6a1038', accent: '#f0829f' },
  music: { style: 'romance', bpm: 132, root: 41 },
  words(q, star, co) {
    const [title, lines] = L[q](star.name, co.name);
    return { title, lines, clue: q, tagline: 'One monsoon. Two friends. No tissues left.' };
  },
  scenes: [
    {
      dur: 2.7,
      draw(g, t, T, S) {
        const p = ease.io(t);
        at(g, S, 'sun', sunset, 14 - 28 * p, 0);
        waves(g, T);
        perahu(g, lerp(930, 690, t), 1262 + 5 * Math.sin(T * 2), 0.04 * Math.sin(T * 1.7));
        at(g, S, 'beach', beach, 24 - 48 * p, 0);
        at(g, S, 'kam', kampung, 40 - 80 * p, 0, 1.1);
        const c = clue[S.words.clue];
        if (c)
          S.draw(
            g,
            'r.clue',
            g => {
              oval(g, 'rgba(93,42,48,.22)', 296, 236, 190, 26);
              g.translate(300, 215);
              c(g);
            },
            530 - 80 * p,
            1440,
            0.92,
            600,
            320,
          );
        petals(g, T + 2, 16);
        at(g, S, 'bush', bush, 60 - 120 * p, 150 - 40 * p, 1.14);
        S.draw(g, 'r.paper', paper);
        say(g, S, S.words.lines[0], 300, { size: 112, alpha: seg(t, 0.06, 0.2) });
      },
    },
    {
      dur: 2.9,
      draw(g, t, T, S) {
        const z = 1 + 0.1 * ease.io(t);
        g.save();
        g.translate(W / 2, 1000);
        g.scale(z, z);
        g.translate(-W / 2, -1000);
        at(g, S, 'shop', shop, 0, 0, 1.04);
        hang(g, S, 420, 270, 0.8, 0.05 * Math.sin(T * 1.6));
        hang(g, S, 690, 250, 0.66, 0.06 * Math.sin(T * 1.9 + 1));
        g.restore();
        at(g, S, 'ceil', ceiling, 20 * Math.sin(T * 0.8), -10 - 60 * ease.io(t), 1.08);
        g.save();
        g.translate(W / 2, 1500);
        g.scale(z, z);
        g.translate(-W / 2, -1500);
        const c = cast(S, S.star),
          wide = Math.min((1130 / c.cut.height) * c.cut.width, 1200);
        act(g, S, S.star, {
          x: W / 2 - (wide > 960 ? clamp((c.head.x - 0.5) * wide * 0.55, (960 - wide) / 2, (wide - 960) / 2) : 0),
          edge: 1512,
          h: 1130,
          w: 1200,
          sy: 1 + 0.01 * Math.sin(T * 3),
          rot: 0.012 * Math.sin(T * 1.5),
        });
        S.draw(g, 'r.table', table);
        for (let i = 0; i < 2; i++) {
          const s = Math.sin(T * 2 + i * 2) * 14;
          line(
            g,
            'rgba(255,250,235,.5)',
            9,
            168 + i * 40,
            1478,
            148 + i * 40 + s,
            1440,
            170 + i * 40,
            1402,
            192 + i * 40 - s,
            1370,
            168 + i * 40 + s,
            1336,
          );
        }
        g.restore();
        S.draw(g, 'r.paper', paper);
        say(g, S, S.words.lines[1], 1754, { size: 92, alpha: seg(t, 0.16, 0.28) });
      },
    },
    {
      dur: 2.9,
      draw(g, t, T, S) {
        const k = ease.out(seg(t, 0, 0.42)),
          step = 1 - seg(t, 0.36, 0.5),
          x = lerp(1650, 550, k),
          hop = -34 * Math.abs(Math.sin(T * 8)) * step;
        at(g, S, 'storm', storm, 24 - 48 * t, 0);
        const o = (T * 2300) % H;
        S.draw(g, 'r.rain', rain, 0, o - H);
        S.draw(g, 'r.rain', rain, 0, o);
        at(g, S, 'ban', banana, -30 + 50 * t, 0, 1.1);
        const c = cast(S, S.co),
          s = Math.min(860 / c.cut.height, 780 / c.cut.width),
          f = S.face(S.co, 1),
          hx = x + (c.head.x - 0.5) * (f ? -1 : 1) * c.cut.width * s,
          top = 1536 + hop - c.cut.height * s * 0.8;
        g.save();
        g.translate(hx + 20, top + 60);
        g.rotate(0.05 + 0.04 * Math.sin(T * 4) * (step + 0.3));
        S.draw(g, 'r.pay', payung, -475, -361, 0.95, 1000, 1200);
        g.restore();
        for (let i = 0; i < 5; i++) {
          const q = (T * 1.5 + i * 0.37) % 1,
            dx = i < 3 ? -455 + i * 14 : 480 - i * 9;
          oval(g, 'rgba(225,244,250,.85)', hx + dx, top + 60 + q * q * 760, 6, 12);
        }
        act(g, S, S.co, { x, edge: 1536, h: 860, w: 780, sink: 0.2, flip: f, dy: hop, tint: COOL, rot: 0.025 * Math.sin(T * 8) * step });
        at(g, S, 'bush', bush, 30 - 60 * t, -36, 1.12);
        S.draw(g, 'r.paper', paper);
        say(g, S, S.words.lines[2], 230, { size: 92, alpha: seg(t, 0.05, 0.18) });
        say(g, S, 'and introducing', 1636, { size: 66, color: C.butter, strokeW: 12, alpha: seg(t, 0.4, 0.48) });
        say(g, S, S.co.name, 1754, { raw: true, size: 170, maxLines: 1, w: 860, alpha: seg(t, 0.43, 0.5) });
      },
    },
    {
      dur: 2.9,
      draw(g, t, T, S) {
        const s = Math.sin(T * 2.6),
          z = ease.io(t);
        at(g, S, 'sun', sunset, -20 + 30 * z, 0);
        waves(g, T);
        at(g, S, 'beach', beach, -20 + 40 * z, 0);
        petals(g, T + 5, 14, 9);
        duo(
          g,
          S,
          { x: 316, edge: 1590, h: 920, w: 600, rot: 0.03 - 0.025 * s, dy: -6 * s },
          { x: 780, edge: 1590, h: 810, w: 570, flip: true, rot: -0.03 - 0.025 * s, dy: 6 * s },
        );
        at(g, S, 'dune', dune, 0, 14, 1.05);
        S.draw(g, 'r.kuih', kuih, 540 - 300 + 95 * s, 1535, 1.25, 480, 280);
        S.draw(g, 'r.paper', paper);
        say(g, S, S.words.lines[3], 300, { size: 104, alpha: seg(t, 0.08, 0.2) });
      },
    },
  ],
  title: {
    dur: 3,
    draw(g, t, T, S) {
      const z = 1 + 0.03 * t,
        a = ease.out(seg(t, 0.02, 0.2));
      g.save();
      g.translate(W / 2, 1000);
      g.scale(z, z);
      g.translate(-W / 2, -1000);
      S.draw(g, 'r.lobby', lobby);
      petals(g, T + 8, 9, 30);
      if (S.star.cut.width > S.star.cut.height * 1.2) {
        S.medal(g, S.co, { x: 540, y: 640, r: 270, fill: C.cream, line: C.hib });
        act(g, S, S.star, { x: 540, edge: 1400, h: 640, w: 900 });
      } // side-on pets need the full width, or one face hides the other
      else duo(g, S, { x: 372, edge: 1400, h: 980, w: 680 }, { x: 780, edge: 1400, h: 700, w: 540, flip: true });
      S.draw(g, 'r.front', cardFront, -11, 4, 1.02);
      g.restore();
      S.draw(g, 'r.paper', paper);
      say(g, S, S.words.tagline, 190, { size: 74, w: 900, maxLines: 1, strokeW: 16 });
      const th = sign(
        g,
        S,
        'title',
        1578,
        g => {
          const o = even(g, S, S.words.title, { y: 280, w: 930, size: 172, font: 'Lobster', maxLines: 2, lh: 0.98, rot: -0.05 });
          S.text(g, S.words.title, { ...o, x: W / 2 + 8, y: 292, color: C.hib, stroke: C.hib, strokeW: 34 });
          return S.text(g, S.words.title, { ...o, y: 280, color: C.cream, stroke: C.ink, strokeW: 26 }).h;
        },
        { alpha: a, k: lerp(1.5, 1, a) },
      );
      swash(g, Math.min(1768, 1578 + th / 2 + 34), ease.io(seg(t, 0.16, 0.36)));
      S.text(g, `Starring ${S.star.name} with ${S.co.name}`, { y: 1834, w: 880, size: 56, weight: 700, color: C.butter, maxLines: 1 });
    },
  },
};
