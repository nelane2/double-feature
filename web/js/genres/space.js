// Space opera: pets in bubble pods chase a red dot past a ringed planet, airbrushed like a 1970s paperback cover.
// One light: a mint star, upper left. The planet returns warm coral from the right.
import { W, H, noise, seg, ease, lerp, headOf, cropHead } from '../engine.js';
const C = {
  ink: '#170a2b',
  deep: '#22103f',
  plum: '#43205f',
  violet: '#6b2f78',
  rose: '#b8476f',
  coral: '#ff7a5c',
  peach: '#ffb48a',
  cream: '#ffedcf',
  mint: '#9ff5d0',
  teal: '#2c8c8a',
  gold: '#f6b73e',
  dot: '#ff2438',
};
const BANDS = [C.gold, C.coral, C.rose, C.teal],
  TAU = Math.PI * 2;

// ---------- painting helpers (all used inside cached layers) ----------
const grad = (q, ...st) => {
  st.forEach(([o, c]) => q.addColorStop(o, c));
  return q;
};
const disc = (g, x, y, rx, ry = rx, r = 0) => {
  g.beginPath();
  g.ellipse(x, y, rx, ry, r, 0, TAU);
};
const rr = (g, x, y, w, h, r) => {
  g.beginPath();
  g.roundRect(x, y, w, h, r);
};
const grain = (g, n, x, y, w, h, seed, a = 0.16) => {
  for (let i = 0; i < n; i++) {
    g.fillStyle = i % 2 ? C.cream : C.ink;
    g.globalAlpha = a * noise(seed + i * 3);
    g.fillRect(x + noise(seed + i) * w, y + noise(seed + i * 7.3) * h, 3, 3);
  }
  g.globalAlpha = 1;
};
const spark = (g, x, y, r, c) => {
  g.fillStyle = c;
  g.beginPath();
  for (let i = 0; i < 8; i++) {
    const a = (i * Math.PI) / 4,
      q = i % 2 ? r * 0.13 : r;
    g.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q);
  }
  g.fill();
};
const spr = (g, S, key, fn, w, h, x, y, z = 1, r = 0) => {
  g.save();
  g.translate(x, y);
  g.rotate(r);
  S.draw(g, key, fn, (-w * z) / 2, (-h * z) / 2, z, w, h);
  g.restore();
};

function sky(g) {
  g.fillStyle = grad(g.createLinearGradient(0, 0, 260, H), [0, '#1b0c36'], [0.35, '#38195a'], [0.68, '#6a2c72'], [1, '#a8416d']);
  g.fillRect(0, 0, W, H);
  g.globalCompositeOperation = 'screen';
  for (let i = 0; i < 46; i++) {
    const u = i / 45,
      x = lerp(-120, 1200, u) + (noise(i) - 0.5) * 260,
      y = lerp(1500, 520, u) + (noise(i + 60) - 0.5) * 460,
      r = 120 + 230 * noise(i + 90),
      c = ['#7a2f78', '#a83c62', '#c9583f', '#2a6b78'][Math.floor(noise(i + 33) * 3.4)];
    g.globalAlpha = 0.3;
    g.fillStyle = grad(g.createRadialGradient(x, y, 0, x, y, r), [0, c], [1, 'transparent']);
    g.fillRect(x - r, y - r, r * 2, r * 2);
  }
  g.globalCompositeOperation = 'source-over';
  g.globalAlpha = 1;
  grain(g, 7000, 0, 0, W, H, 5);
  for (let i = 0; i < 190; i++) {
    g.globalAlpha = 0.35 + 0.65 * noise(i + 400);
    g.fillStyle = i % 5 ? C.cream : C.mint;
    disc(g, noise(i + 200) * W, noise(i + 300) * H, 1.2 + 3.4 * noise(i + 500) ** 4);
    g.fill();
  }
  g.globalAlpha = 1;
  for (let i = 0; i < 11; i++)
    spark(g, 40 + noise(i + 610) * 1000, 60 + noise(i + 640) * 1500, 16 + 34 * noise(i + 670) ** 2, i % 3 ? C.cream : C.mint);
}
const PW = 1760,
  PH = 1180; // ringed planet sprite, radius 400
function planet(g) {
  const R = 400;
  g.translate(PW / 2, PH / 2);
  g.rotate(-0.3);
  const ring = (a, b) => {
    for (let r = 520; r < 850; r += 5) {
      if (r > 668 && r < 696) continue;
      const n = noise(Math.floor(r / 15));
      g.strokeStyle = [C.cream, C.peach, C.coral, '#d9687a', C.cream][Math.floor(n * 5)];
      g.globalAlpha = (0.55 + 0.45 * noise(r)) * (r > 800 ? 0.55 : 1);
      g.lineWidth = 5.6;
      g.beginPath();
      g.ellipse(0, 0, r, r * 0.23, 0, a, b);
      g.stroke();
    }
    g.globalAlpha = 1;
  };
  ring(Math.PI, TAU);
  g.fillStyle = grad(g.createRadialGradient(-60, -60, R * 0.9, -60, -60, R * 1.3), [0, 'rgba(159,245,208,.4)'], [1, 'rgba(159,245,208,0)']);
  disc(g, -60, -60, R * 1.3);
  g.fill();
  g.save();
  disc(g, 0, 0, R);
  g.clip();
  g.fillStyle = C.coral;
  g.fillRect(-R, -R, R * 2, R * 2);
  for (let i = 0; i < 26; i++) {
    const y = lerp(-R, R, i / 25),
      h = 9 + 34 * noise(i + 7);
    g.fillStyle = [C.cream, C.peach, '#ff9a72', '#e55a5a', C.cream, '#ffcfa3'][i % 6];
    g.globalAlpha = 0.5 + 0.5 * noise(i + 70);
    g.beginPath();
    g.moveTo(-R, y - 14);
    for (let x = -R; x <= R; x += 40) g.lineTo(x, y + 30 * Math.sqrt(1 - (x / R) ** 2) - 12 + 7 * Math.sin(x * 0.013 * (1 + noise(i)) + i * 2));
    for (let x = R; x >= -R; x -= 40) g.lineTo(x, y + h + 30 * Math.sqrt(1 - (x / R) ** 2) - 12 + 9 * Math.sin(x * 0.017 + i * 3));
    g.fill();
  }
  g.globalAlpha = 1;
  g.fillStyle = '#e04f58';
  disc(g, 130, 150, 92, 42, -0.05);
  g.fill();
  g.fillStyle = C.peach;
  disc(g, 122, 144, 58, 24, -0.05);
  g.fill();
  g.strokeStyle = 'rgba(67,20,80,.42)';
  g.lineWidth = 60;
  g.beginPath();
  g.ellipse(0, -40, 640, 150, 0, 0, Math.PI);
  g.stroke();
  grain(g, 5000, -R, -R, R * 2, R * 2, 81, 0.3);
  g.fillStyle = grad(
    g.createRadialGradient(-150, -190, 120, -110, -130, R * 1.55),
    [0, 'rgba(255,246,220,.45)'],
    [0.35, 'rgba(255,190,140,0)'],
    [0.62, 'rgba(110,34,96,.55)'],
    [1, 'rgba(26,10,48,.98)'],
  );
  g.fillRect(-R, -R, R * 2, R * 2);
  g.restore();
  g.strokeStyle = C.mint;
  g.lineWidth = 9;
  g.lineCap = 'round';
  g.beginPath();
  g.arc(0, 0, R - 4, 2.75, 5.0);
  g.stroke();
  ring(0, Math.PI);
}
function ball(g, x, y, R, rot = 0, sd = 900) {
  // tennis-ball moon
  g.save();
  g.translate(x, y);
  g.lineCap = 'round';
  for (let i = 0; i < 260; i++) {
    const a = (i / 260) * TAU,
      l = 8 + 16 * noise(i + 3);
    g.strokeStyle = i % 2 ? '#c8dc4a' : '#e6f27a';
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(Math.cos(a) * (R - 8), Math.sin(a) * (R - 8));
    g.lineTo(Math.cos(a + 0.012) * (R + (l * R) / (R + 300)), Math.sin(a + 0.012) * (R + (l * R) / (R + 300)));
    g.stroke();
  }
  disc(g, 0, 0, R);
  g.clip();
  g.fillStyle = '#cfe04c';
  g.fillRect(-R, -R, R * 2, R * 2);
  for (let i = 0; i < 26; i++) {
    const a = noise(i + sd) * TAU,
      d = Math.sqrt(noise(i + sd + 30)) * R * 0.95,
      r = R * (0.02 + 0.07 * noise(i + sd + 60)),
      cx = Math.cos(a) * d,
      cy = Math.sin(a) * d;
    g.fillStyle = 'rgba(84,104,40,.5)';
    disc(g, cx, cy, r, r * 0.8, a);
    g.fill();
    g.fillStyle = '#e4f07c';
    disc(g, cx + r * 0.22, cy + r * 0.24, r * 0.82, r * 0.62, a);
    g.fill();
  }
  for (const s of [0, Math.PI]) {
    const a = rot + s;
    for (const [w, c] of [
      [0.1, 'rgba(84,104,40,.55)'],
      [0.068, C.cream],
    ]) {
      g.strokeStyle = c;
      g.lineWidth = R * w;
      g.beginPath();
      g.arc(Math.cos(a) * R * 1.3, Math.sin(a) * R * 1.3, R * 0.95, 0, TAU);
      g.stroke();
    }
  }
  grain(g, 3000, -R, -R, R * 2, R * 2, 41, 0.28);
  g.fillStyle = grad(
    g.createRadialGradient(-R * 0.35, -R * 0.45, R * 0.2, -R * 0.25, -R * 0.3, R * 1.5),
    [0, 'rgba(255,255,220,.35)'],
    [0.35, 'rgba(255,255,220,0)'],
    [0.7, 'rgba(90,40,96,.6)'],
    [1, 'rgba(26,10,48,.95)'],
  );
  g.fillRect(-R, -R, R * 2, R * 2);
  g.restore();
}
function rock(g, x, y, r, n) {
  // asteroids, some of which are clearly kibble
  g.save();
  g.translate(x, y);
  g.rotate(noise(n) * 6);
  const kib = noise(n + 5) > 0.52,
    p = [];
  if (kib) {
    g.beginPath();
    const m = 4 + Math.floor(noise(n + 8) * 2);
    for (let i = 0; i <= 60; i++) {
      const a = (i / 60) * TAU,
        q = r * (0.82 + 0.2 * Math.cos(a * m));
      g.lineTo(Math.cos(a) * q, Math.sin(a) * q);
    }
    g.closePath();
  } else {
    for (let i = 0; i < 10; i++) {
      const a = (i / 10) * TAU,
        q = r * (0.72 + 0.36 * noise(n + i * 11));
      p.push([Math.cos(a) * q, Math.sin(a) * q * 0.84]);
    }
    g.beginPath();
    for (let i = 0; i <= 10; i++) {
      const a = p[i % 10],
        b = p[(i + 1) % 10];
      i ? g.quadraticCurveTo(a[0], a[1], (a[0] + b[0]) / 2, (a[1] + b[1]) / 2) : g.moveTo((a[0] + b[0]) / 2, (a[1] + b[1]) / 2);
    }
    g.closePath();
  }
  g.save();
  g.clip();
  g.rotate(-noise(n) * 6);
  g.fillStyle = grad(
    g.createLinearGradient(-r * 0.7, -r * 0.8, r * 0.7, r * 0.8),
    ...(kib
      ? [
          [0, '#ffc07a'],
          [0.35, '#c9683f'],
          [1, '#4a1a3f'],
        ]
      : [
          [0, '#b98aa8'],
          [0.3, '#7a4377'],
          [1, '#26103c'],
        ]),
  );
  g.fillRect(-r * 1.2, -r * 1.2, r * 2.4, r * 2.4);
  for (let i = 0; i < 6; i++) {
    const cx = (noise(n + i + 20) - 0.5) * r * 1.5,
      cy = (noise(n + i + 40) - 0.5) * r * 1.4,
      q = r * (0.07 + 0.15 * noise(n + i + 60));
    g.fillStyle = 'rgba(30,10,46,.45)';
    disc(g, cx, cy, q, q * 0.8);
    g.fill();
    g.strokeStyle = 'rgba(255,220,180,.35)';
    g.lineWidth = r * 0.03;
    g.beginPath();
    g.ellipse(cx, cy, q, q * 0.8, 0, 0.2, 2.4);
    g.stroke();
  }
  g.restore();
  g.globalAlpha = 0.9;
  g.strokeStyle = grad(
    ((c, s) => g.createLinearGradient(-r * c, -r * s, 0, 0))(Math.cos(noise(n) * 6 - 0.8), -Math.sin(noise(n) * 6 - 0.8)),
    [0, C.mint],
    [0.8, 'rgba(159,245,208,0)'],
  );
  g.lineWidth = Math.max(4, r * 0.05);
  g.stroke();
  g.restore();
}
function belt(g) {
  // foreground asteroid field: solid along the bottom edge
  g.fillStyle = grad(g.createLinearGradient(0, 1480, 0, 1860), [0, 'rgba(23,10,43,0)'], [1, C.ink]);
  g.fillRect(0, 1480, W, 440);
  for (let i = 0; i < 15; i++) rock(g, -20 + i * 80, 1690 + 90 * noise(i + 5), 34 + 34 * noise(i + 9), i * 13 + 2);
  for (let i = 0; i < 8; i++) rock(g, -10 + i * 157, 1870 + 50 * noise(i + 15), 120 + 60 * noise(i + 19), i * 17 + 5);
}
const SW = 860,
  SH = 1360;
function station(g) {
  // the cat-tree space station
  const cx = 430,
    lit = (x, y, w, h, a, b) => grad(g.createLinearGradient(x, 0, x + w, 0), [0, C.mint], [0.05, a], [0.45, a], [1, b]);
  const post = (x, y, h, w) => {
    g.save();
    g.beginPath();
    g.rect(x - w / 2, y, w, h);
    g.clip();
    g.fillStyle = '#e0a768';
    g.fillRect(x - w, y, w * 2, h);
    g.strokeStyle = '#a5623c';
    g.lineWidth = 5;
    for (let q = y - w; q < y + h + w; q += 15) {
      g.beginPath();
      g.moveTo(x - w / 2, q + 9);
      g.quadraticCurveTo(x, q + 14, x + w / 2, q);
      g.stroke();
    }
    g.fillStyle = grad(
      g.createLinearGradient(x - w / 2, 0, x + w / 2, 0),
      [0, 'rgba(159,245,208,.9)'],
      [0.14, 'rgba(255,240,210,.15)'],
      [0.5, 'rgba(60,20,70,.12)'],
      [1, 'rgba(40,12,60,.85)'],
    );
    g.fillRect(x - w, y, w * 2, h);
    g.restore();
  };
  const plat = (x, y, rx, a, b, th = 46) => {
    const ry = rx * 0.2;
    g.fillStyle = lit(x - rx, y, rx * 2, th, a, b);
    g.beginPath();
    g.ellipse(x, y + th, rx, ry, 0, 0, Math.PI);
    g.ellipse(x, y, rx, ry, 0, Math.PI, 0, true);
    g.fill();
    g.beginPath();
    g.ellipse(x, y, rx, ry, 0, 0, TAU);
    g.fillStyle = grad(g.createLinearGradient(x - rx, 0, x + rx, 0), [0, C.cream], [0.5, C.peach], [1, '#8a3b6c']);
    g.fill();
    g.fillStyle = C.gold;
    for (let i = 1; i < 12; i++) {
      const q = (i / 12) * Math.PI;
      disc(g, x + Math.cos(q) * rx * 0.97, y + th * 0.55 + Math.sin(q) * ry, 6, 7);
      g.fill();
    }
  };
  const pom = (x, y, l, c) => {
    g.strokeStyle = C.cream;
    g.lineWidth = 4;
    g.beginPath();
    g.moveTo(x, y);
    g.lineTo(x, y + l);
    g.stroke();
    g.strokeStyle = c;
    g.lineWidth = 6;
    for (let i = 0; i < 40; i++) {
      const a = i * 2.4,
        r = 20 + 16 * noise(i);
      g.beginPath();
      g.moveTo(x, y + l + 24);
      g.lineTo(x + Math.cos(a) * r, y + l + 24 + Math.sin(a) * r);
      g.stroke();
    }
  };
  for (const s of [-1, 1]) {
    g.fillStyle = C.cream;
    g.fillRect(s > 0 ? cx : cx - 250, 948, 250, 14);
    for (let i = 0; i < 2; i++) {
      const x = cx + s * (232 + i * 98) - 44;
      g.fillStyle = grad(g.createLinearGradient(x, 860, x + 90, 1050), [0, '#79d8c4'], [0.5, C.teal], [1, '#1c3f66']);
      rr(g, x, 850, 88, 210, 8);
      g.fill();
      g.strokeStyle = C.cream;
      g.lineWidth = 5;
      g.stroke();
      g.lineWidth = 2.5;
      g.globalAlpha = 0.6;
      for (let k = 1; k < 6; k++) {
        g.beginPath();
        g.moveTo(x, 850 + k * 35);
        g.lineTo(x + 88, 850 + k * 35);
        g.stroke();
      }
      g.beginPath();
      g.moveTo(x + 44, 850);
      g.lineTo(x + 44, 1060);
      g.stroke();
      g.globalAlpha = 1;
    }
  }
  post(cx, 210, 990, 76);
  post(cx + 178, 560, 620, 46);
  post(cx - 168, 740, 440, 46);
  for (const x of [cx - 130, cx, cx + 130]) {
    g.fillStyle = C.plum;
    g.beginPath();
    g.moveTo(x - 30, 1230);
    g.lineTo(x + 30, 1230);
    g.lineTo(x + 46, 1300);
    g.lineTo(x - 46, 1300);
    g.fill();
    g.fillStyle = grad(g.createLinearGradient(0, 1300, 0, 1358), [0, C.mint], [1, 'rgba(159,245,208,0)']);
    g.beginPath();
    g.moveTo(x - 38, 1300);
    g.lineTo(x + 38, 1300);
    g.lineTo(x, 1360);
    g.fill();
  }
  plat(cx, 1170, 290, C.coral, '#5d2358', 66);
  plat(cx - 168, 740, 150, C.teal, '#1f3560');
  pom(cx - 268, 790, 70, C.gold);
  // cubby with a sleepy crew member
  g.fillStyle = lit(cx - 170, 0, 340, 0, '#f4c795', '#6b2a60');
  rr(g, cx - 170, 590, 340, 250, 60);
  g.fill();
  g.fillStyle = C.coral;
  rr(g, cx - 170, 800, 340, 40, 20);
  g.fill();
  g.fillStyle = C.plum;
  disc(g, cx, 712, 92);
  g.fill();
  g.fillStyle = C.gold;
  disc(g, cx, 712, 78);
  g.fill();
  g.save();
  disc(g, cx, 712, 78);
  g.clip();
  g.fillStyle = C.ink;
  disc(g, cx + 6, 768, 46, 50);
  g.fill();
  g.beginPath();
  g.moveTo(cx - 36, 742);
  g.lineTo(cx - 34, 688);
  g.lineTo(cx - 4, 722);
  g.lineTo(cx + 18, 722);
  g.lineTo(cx + 46, 688);
  g.lineTo(cx + 48, 742);
  g.fill();
  g.fillStyle = C.mint;
  disc(g, cx - 12, 748, 6);
  g.fill();
  disc(g, cx + 24, 748, 6);
  g.fill();
  g.restore();
  plat(cx + 178, 540, 140, C.rose, '#45194f');
  pom(cx + 268, 584, 110, C.mint);
  plat(cx - 20, 400, 180, C.gold, '#8a3b4c');
  // bowl-bed radar dish
  g.fillStyle = C.ink;
  g.fillRect(cx - 4, 30, 8, 180);
  g.fillStyle = lit(cx - 150, 0, 300, 0, C.cream, '#7a3568');
  g.beginPath();
  g.ellipse(cx, 170, 150, 110, 0, 0, Math.PI);
  g.fill();
  g.fillStyle = '#8a3b6c';
  disc(g, cx, 170, 150, 34);
  g.fill();
  g.fillStyle = C.coral;
  disc(g, cx, 178, 122, 22);
  g.fill();
  g.strokeStyle = C.cream;
  g.lineWidth = 7;
  g.beginPath();
  g.moveTo(cx, 180);
  g.lineTo(cx, 50);
  g.stroke();
  g.fillStyle = C.mint;
  disc(g, cx, 42, 18);
  g.fill();
}
const BW = 640,
  BH = 380;
function bowl(g) {
  // food-bowl satellite
  const x = 320;
  for (const s of [-1, 1]) {
    g.fillStyle = C.cream;
    g.fillRect(x + (s > 0 ? 100 : -200), 212, 100, 12);
    const px = x + s * 235 - 70;
    g.fillStyle = grad(g.createLinearGradient(px, 130, px + 140, 310), [0, '#8fe6cf'], [0.5, C.teal], [1, '#1c3f66']);
    rr(g, px, 140, 140, 156, 8);
    g.fill();
    g.strokeStyle = C.cream;
    g.lineWidth = 6;
    g.stroke();
    g.lineWidth = 3;
    g.beginPath();
    for (let k = 1; k < 4; k++) {
      g.moveTo(px + k * 35, 140);
      g.lineTo(px + k * 35, 296);
    }
    g.moveTo(px, 218);
    g.lineTo(px + 140, 218);
    g.stroke();
  }
  g.strokeStyle = C.cream;
  g.lineWidth = 7;
  g.beginPath();
  g.moveTo(x + 60, 130);
  g.lineTo(x + 100, 34);
  g.stroke();
  g.fillStyle = C.dot;
  disc(g, x + 100, 30, 14);
  g.fill();
  g.fillStyle = '#5d2358';
  disc(g, x, 160, 130, 34);
  g.fill();
  for (let i = 0; i < 34; i++) {
    const a = noise(i + 2) * Math.PI,
      d = noise(i + 40) * 104;
    g.fillStyle = ['#c9683f', '#e58a4c', '#9a4638'][i % 3];
    disc(g, x + Math.cos(a) * d, 156 - Math.sin(a) * 52 * (1 - d / 170), 17, 14);
    g.fill();
  }
  g.fillStyle = grad(g.createLinearGradient(x - 170, 0, x + 170, 0), [0, C.mint], [0.05, '#ff9a72'], [0.45, C.coral], [1, '#6b2456']);
  g.beginPath();
  g.ellipse(x, 160, 130, 34, 0, Math.PI, 0, true);
  g.lineTo(x + 172, 318);
  g.quadraticCurveTo(x, 376, x - 172, 318);
  g.closePath();
  g.fill();
  g.fillStyle = C.cream;
  disc(g, x, 278, 24, 20);
  g.fill();
  for (const [a, b] of [
    [-32, -26],
    [-12, -40],
    [12, -40],
    [32, -26],
  ]) {
    disc(g, x + a, 278 + b, 9, 12);
    g.fill();
  }
}
const dotSprite = g => {
  g.fillStyle = grad(
    g.createRadialGradient(150, 150, 0, 150, 150, 150),
    [0, 'rgba(255,60,70,.95)'],
    [0.2, 'rgba(255,36,56,.5)'],
    [0.5, 'rgba(255,36,56,.16)'],
    [1, 'rgba(255,36,56,0)'],
  );
  g.fillRect(0, 0, 300, 300);
  g.fillStyle = C.dot;
  disc(g, 150, 150, 30);
  g.fill();
  g.fillStyle = '#ffd9d2';
  disc(g, 146, 146, 14);
  g.fill();
};

// ---------- bubble pod: glass dome above, collar ring and hull below. Works for any cut-out shape ----------
const seen = new WeakMap();
/** Crops a cut-out to its largest solid blob, so stray specks and empty margins never push the pet off-centre. edge: side where the photo itself ended (-1, 0, 1). */
function solid(cast) {
  if (!seen.has(cast.cut)) {
    let out = { ...cast, edge: 0 };
    try {
      const n = 64,
        s = cast.cut,
        c = document.createElement('canvas');
      c.width = c.height = n;
      const q = c.getContext('2d', { willReadFrequently: true });
      q.drawImage(s, 0, 0, n, n);
      const d = q.getImageData(0, 0, n, n).data,
        on = Array.from({ length: n * n }, (_, i) => d[i * 4 + 3] > 110);
      let best = [];
      for (let i = 0; i < n * n; i++)
        if (on[i]) {
          const blob = [i];
          on[i] = false;
          for (let k = 0; k < blob.length; k++) {
            const v = blob[k],
              x = v % n;
            for (const w of [x ? v - 1 : -1, x < n - 1 ? v + 1 : -1, v - n, v + n])
              if (on[w]) {
                on[w] = false;
                blob.push(w);
              }
          }
          if (blob.length > best.length) best = blob;
        }
      if (best.length > 60) {
        const X = best.map(v => v % n),
          Y = best.map(v => Math.floor(v / n)),
          lo = A => Math.max(0, Math.min(...A) - 1.2) / n,
          hi = A => Math.min(n, Math.max(...A) + 2.2) / n,
          [x0, x1, y0, y1] = [lo(X), hi(X), lo(Y), hi(Y)],
          tall = v => X.filter(x => x === v).length > 0.22 * n * (y1 - y0),
          l = tall(0),
          rt = tall(n - 1);
        const k = document.createElement('canvas');
        k.width = Math.round((x1 - x0) * s.width);
        k.height = Math.round((y1 - y0) * s.height);
        k.getContext('2d').drawImage(s, -Math.round(x0 * s.width), -Math.round(y0 * s.height));
        out = { ...cast, id: cast.id + '~', cut: k, head: cropHead(cast, x0, y0, x1 - x0, y1 - y0), edge: rt && !l ? 1 : l && !rt ? -1 : 0 };
      }
    } catch {}
    seen.set(cast.cut, out);
  }
  return seen.get(cast.cut);
}
const LIT = f => ({ tint: ['#f2b6d0', 0.42], rim: [C.mint, f ? 12 : -12, -9], glow: [C.coral, 0.32, f ? -1 : 1], flip: f });
const side = (cast, flip) => solid(cast).edge * (flip ? -1 : 1);
const size = (cast, h, w) => {
  const c = solid(cast).cut,
    k = Math.min(h / c.height, w / c.width);
  return [c.width * k, c.height * k];
};
const place = (g, S, cast, x, y, h, w, flip, o = {}) => S.pet(g, solid(cast), { x, y, h, w, ...LIT(flip), ...o });
const dome = (g, a, h) => {
  g.beginPath();
  g.moveTo(-0.9 * a, 0);
  g.bezierCurveTo(-1.1 * a, -0.38 * h, -1.02 * a, -h, 0, -h);
  g.bezierCurveTo(1.02 * a, -h, 1.1 * a, -0.38 * h, 0.9 * a, 0);
  g.ellipse(0, 0, 0.9 * a, 0.15 * a, 0, 0, Math.PI);
  g.closePath();
};
function pod(g, S, cast, { x, y, h, w, flip = false, rot = 0, T = 0, hull = C.coral }) {
  // x, y = centre of the collar
  const q = headOf(solid(cast)),
    [pw, ph] = size(cast, h, w),
    a = Math.round(Math.max(pw * 0.62, ph * 0.42)),
    dh = Math.round(Math.max(ph * 0.84 * 1.17, a)),
    k = `${a}|${dh}`,
    gw = a * 2.4,
    gh = dh + a * 0.4,
    hw = a * 2.6,
    hh = a * 1.3;
  g.save();
  g.translate(x, y);
  g.rotate(rot);
  const f = 1 + 0.16 * Math.sin(T * 31) + 0.1 * Math.sin(T * 47);
  for (const [c, q] of [
    [C.coral, 1],
    [C.gold, 0.72],
    [C.cream, 0.42],
  ]) {
    g.fillStyle = c;
    g.beginPath();
    g.moveTo(-0.24 * a * q, 0.8 * a);
    g.quadraticCurveTo(-0.2 * a * q, 0.95 * a * f, 0, (0.85 + 0.45 * q * f) * a);
    g.quadraticCurveTo(0.2 * a * q, 0.95 * a * f, 0.24 * a * q, 0.8 * a);
    g.fill();
  }
  S.draw(
    g,
    's.back' + k,
    g => {
      g.translate(gw / 2, dh + a * 0.1);
      g.fillStyle = '#2a1244';
      disc(g, 0, 0, a * 1.02, a * 0.17);
      g.fill();
      dome(g, a, dh);
      g.fillStyle = grad(
        g.createLinearGradient(-a, -dh, a, 0),
        [0, 'rgba(159,245,208,.34)'],
        [0.5, 'rgba(255,214,190,.16)'],
        [1, 'rgba(255,122,92,.3)'],
      );
      g.fill();
    },
    -gw / 2,
    -dh - a * 0.1,
    1,
    gw,
    gh,
  );
  const cut = side(cast, flip); // a body that runs out of the photo leans on the glass, so its straight edge follows the curve
  g.save();
  g.beginPath();
  if (cut) {
    g.moveTo(cut * -2 * a, 0.1 * a);
    g.lineTo(cut * -2 * a, -3 * dh);
    g.lineTo(0, -3 * dh);
    g.lineTo(0, -dh);
    g.bezierCurveTo(cut * 1.02 * a, -dh, cut * 1.1 * a, -0.38 * dh, cut * 0.9 * a, 0);
    g.bezierCurveTo(cut * 0.85 * a, 0.85 * a, cut * -0.85 * a, 0.85 * a, cut * -0.95 * a, 0.1 * a);
    g.closePath();
  } else {
    g.rect(-2 * a, -3 * dh, 4 * a, 3 * dh);
    g.ellipse(0, 0, a * 0.9, a * 0.66, 0, 0, Math.PI);
  }
  g.clip();
  place(g, S, cast, cut * Math.max(0, 0.99 * a - pw / 2), Math.min(ph * 0.15 + a * 0.08, ph * (1 - q.y - q.h / 2) + a * 0.04), h, w, flip);
  g.restore(); // the chin never sinks into the hull
  S.draw(
    g,
    's.glass' + k,
    g => {
      g.translate(gw / 2, dh + a * 0.1);
      dome(g, a, dh);
      g.save();
      g.clip();
      g.fillStyle = grad(
        g.createRadialGradient(0, -dh * 0.45, a * 0.72, 0, -dh * 0.45, Math.max(a, dh * 0.62) * 1.08),
        [0, 'rgba(159,245,208,0)'],
        [1, 'rgba(159,245,208,.42)'],
      );
      g.fillRect(-a * 1.2, -dh, a * 2.4, dh * 1.3);
      // window reflections hug the edge of the glass, away from the face
      g.lineCap = 'round';
      g.strokeStyle = 'rgba(255,255,255,.62)';
      g.lineWidth = a * 0.075;
      g.beginPath();
      g.moveTo(-0.9 * a, -0.42 * dh);
      g.bezierCurveTo(-0.88 * a, -0.7 * dh, -0.66 * a, -0.86 * dh, -0.4 * a, -0.925 * dh);
      g.stroke();
      g.lineWidth = a * 0.06;
      g.beginPath();
      g.moveTo(-0.87 * a, -0.24 * dh);
      g.lineTo(-0.885 * a, -0.3 * dh);
      g.stroke();
      g.strokeStyle = 'rgba(255,180,138,.6)';
      g.lineWidth = a * 0.04;
      g.beginPath();
      g.moveTo(0.9 * a, -0.2 * dh);
      g.bezierCurveTo(0.94 * a, -0.4 * dh, 0.9 * a, -0.55 * dh, 0.8 * a, -0.68 * dh);
      g.stroke();
      g.restore();
      dome(g, a, dh);
      g.strokeStyle = grad(g.createLinearGradient(-a, -dh, a, 0), [0, '#e6fff4'], [0.4, C.mint], [1, C.peach]);
      g.lineWidth = Math.max(5, a * 0.02);
      g.stroke();
      g.fillStyle = C.gold;
      rr(g, -a * 0.1, -dh - a * 0.045, a * 0.2, a * 0.08, a * 0.03);
      g.fill();
    },
    -gw / 2,
    -dh - a * 0.1,
    1,
    gw,
    gh,
  );
  S.draw(
    g,
    's.hull' + hull + a,
    g => {
      g.translate(hw / 2, a * 0.1);
      const rx = 1.06 * a,
        ry = 0.17 * a,
        shade = (l, m, d) => grad(g.createLinearGradient(-rx, 0, rx, 0), [0, C.mint], [0.045, l], [0.4, m], [1, d]);
      g.fillStyle = shade('#8a6a9c', C.plum, C.ink);
      g.beginPath();
      g.moveTo(-0.3 * a, 0.7 * a);
      g.lineTo(0.3 * a, 0.7 * a);
      g.lineTo(0.36 * a, 0.92 * a);
      g.quadraticCurveTo(0, 1.02 * a, -0.36 * a, 0.92 * a);
      g.fill();
      g.save();
      g.beginPath();
      g.moveTo(-rx, 0.02 * a);
      g.bezierCurveTo(-1.02 * a, 0.62 * a, -0.6 * a, 0.84 * a, 0, 0.84 * a);
      g.bezierCurveTo(0.6 * a, 0.84 * a, 1.02 * a, 0.62 * a, rx, 0.02 * a);
      g.ellipse(0, 0, rx, ry, 0, 0, Math.PI);
      g.fillStyle = shade('#fff0d8', hull, '#4b1a4c');
      g.fill();
      g.clip();
      g.lineWidth = 0.07 * a;
      g.strokeStyle = shade(C.cream, C.cream, '#8a4a6a');
      g.beginPath();
      g.ellipse(0, 0.3 * a, rx, 0.3 * a, 0, 0, Math.PI);
      g.stroke();
      g.strokeStyle = shade(C.gold, C.gold, '#8a3b4c');
      g.beginPath();
      g.ellipse(0, 0.385 * a, rx, 0.3 * a, 0, 0, Math.PI);
      g.stroke();
      g.fillStyle = grad(g.createLinearGradient(0, 0.4 * a, 0, 0.86 * a), [0, 'rgba(23,10,43,0)'], [1, 'rgba(23,10,43,.6)']);
      g.fillRect(-rx, 0, rx * 2, a);
      g.restore();
      g.beginPath();
      g.ellipse(0, 0, rx, ry, 0, 0, Math.PI);
      g.ellipse(0, 0.13 * a, rx * 1.015, ry * 1.1, 0, Math.PI, 0, true);
      g.closePath();
      g.fillStyle = shade('#fffaf0', C.cream, '#a35a72');
      g.fill();
      for (let i = 1; i < 14; i++) {
        const q = (i / 14) * Math.PI;
        g.fillStyle = i % 2 ? C.coral : C.teal;
        disc(g, Math.cos(q) * rx, 0.07 * a + Math.sin(q) * ry * 1.05, 0.028 * a, 0.034 * a);
        g.fill();
      }
    },
    -hw / 2,
    -a * 0.1,
    1,
    hw,
    hh,
  );
  g.restore();
  return { a, dh };
}
function trail(g, x, y, n) {
  g.lineWidth = n;
  BANDS.forEach((c, i) => {
    const o = (i - 1.5) * n * 0.96;
    g.strokeStyle = c;
    g.beginPath();
    g.moveTo(x + o * 0.8, y + o * 0.5);
    g.quadraticCurveTo(x - 150 + o * 0.7, y + 330 + o * 0.7, x - 900 + o * 0.3, y + 620 + o);
    g.stroke();
  });
}
const hop = (T, i) => {
  const p = n => [noise(n * 3 + i), noise(n * 5 + i + 40)],
    n = Math.floor(T / 0.5),
    a = p(n),
    b = p(n + 1),
    u = ease.io(seg(T / 0.5 - n, 0.35, 0.8));
  return [lerp(a[0], b[0], u), lerp(a[1], b[1], u)];
}; // darts and stops, like a hand with a laser pointer
function redDot(g, S, T, x, y, w, h, z = 1) {
  for (let i = 5; i >= 0; i--) {
    const p = hop(Math.max(0, T - i * 0.03), 7);
    g.globalAlpha = i ? 0.22 : 1;
    spr(g, S, 's.dot', dotSprite, 300, 300, x + p[0] * w, y + p[1] * h, z * (i ? 0.8 : 1 + 0.08 * Math.sin(T * 20)));
  }
  g.globalAlpha = 1;
}

// ---------- cockpit ----------
const PX = 540,
  PY = 925,
  PR = 470;
function wall(g) {
  g.fillStyle = grad(g.createLinearGradient(0, 0, W, H), [0, '#4a2468'], [1, '#2a1244']);
  g.fillRect(0, 0, W, H);
  for (let r = 0; r < 9; r++)
    for (let c = 0; c < 5; c++) {
      const x = -60 + c * 246,
        y = 470 + r * 170 - (c % 2) * 85;
      g.fillStyle = grad(g.createLinearGradient(x, y, x + 230, y + 160), [0, '#e0705e'], [0.5, '#a83f62'], [1, '#5d2458']);
      rr(g, x, y, 232, 156, 40);
      g.fill();
      g.strokeStyle = 'rgba(255,222,180,.35)';
      g.lineWidth = 4;
      g.beginPath();
      g.moveTo(x + 40, y + 6);
      g.lineTo(x + 180, y + 6);
      g.stroke();
      g.fillStyle = 'rgba(40,12,60,.6)';
      disc(g, x + 116, y + 78, 8);
      g.fill();
    }
  g.fillStyle = grad(g.createLinearGradient(0, 0, 0, 470), [0, C.ink], [1, '#2f1650']);
  g.fillRect(0, 0, W, 440);
  g.fillStyle = C.gold;
  g.fillRect(0, 440, W, 10);
  g.fillStyle = C.coral;
  g.fillRect(0, 450, W, 10);
  g.fillStyle = C.teal;
  g.fillRect(0, 460, W, 10);
  g.fillStyle = 'rgba(23,10,43,.5)';
  disc(g, PX + 14, PY + 20, PR + 66);
  g.fill();
  g.fillStyle = grad(g.createLinearGradient(PX - PR, PY - PR, PX + PR, PY + PR), [0, '#fffaf0'], [0.5, '#f1cba4'], [1, '#8a4a6c']);
  disc(g, PX, PY, PR + 58);
  g.fill();
  g.fillStyle = '#5d2458';
  disc(g, PX, PY, PR + 14);
  g.fill();
  for (let i = 0; i < 20; i++) {
    const a = (i / 20) * TAU;
    g.fillStyle = '#7a4068';
    disc(g, PX + Math.cos(a) * (PR + 36), PY + Math.sin(a) * (PR + 36), 10);
    g.fill();
    g.fillStyle = C.cream;
    disc(g, PX - 2 + Math.cos(a) * (PR + 36), PY - 3 + Math.sin(a) * (PR + 36), 5);
    g.fill();
  }
  g.globalCompositeOperation = 'destination-out';
  disc(g, PX, PY, PR);
  g.fill();
  g.globalCompositeOperation = 'source-over';
  g.strokeStyle = C.mint;
  g.lineWidth = 8;
  g.beginPath();
  g.arc(PX, PY, PR + 2, 2.9, 4.9);
  g.stroke();
}
function console_(g) {
  const top = d => {
    g.beginPath();
    g.moveTo(-10, 1420 + d);
    g.quadraticCurveTo(540, 1300 + d, 1090, 1420 + d);
    g.lineTo(1090, 2000);
    g.lineTo(-10, 2000);
    g.closePath();
  };
  top(0);
  g.fillStyle = grad(g.createLinearGradient(0, 0, W, 0), [0, '#fffaf0'], [0.6, '#f3cfa8'], [1, '#a35a72']);
  g.fill();
  top(34);
  g.fillStyle = grad(g.createLinearGradient(0, 1380, W * 0.5, H), [0, '#3fa79f'], [0.45, '#24687a'], [1, '#2a1c50']);
  g.fill();
  grain(g, 2600, 0, 1450, W, 470, 23, 0.16);
  for (const [x, y, r] of [
    [160, 1520, 78],
    [930, 1520, 66],
  ]) {
    g.fillStyle = C.cream;
    disc(g, x, y, r + 14);
    g.fill();
    g.fillStyle = C.ink;
    disc(g, x, y, r);
    g.fill();
    g.strokeStyle = C.mint;
    g.globalAlpha = 0.55;
    g.lineWidth = 3;
    for (const q of [0.35, 0.68]) {
      disc(g, x, y, r * q);
      g.stroke();
    }
    g.beginPath();
    g.moveTo(x - r, y);
    g.lineTo(x + r, y);
    g.moveTo(x, y - r);
    g.lineTo(x, y + r);
    g.stroke();
    g.globalAlpha = 1;
  }
  for (let i = 0; i < 14; i++) {
    const x = 306 + (i % 7) * 82,
      y = 1480 + Math.floor(i / 7) * 72;
    g.fillStyle = 'rgba(23,10,43,.55)';
    rr(g, x - 28, y - 20, 60, 48, 12);
    g.fill();
    g.fillStyle = [C.coral, C.cream, C.gold, '#6fd6bd'][Math.floor(noise(i + 4) * 4)];
    rr(g, x - 30, y - 26, 60, 46, 12);
    g.fill();
    g.fillStyle = 'rgba(255,255,255,.4)';
    g.fillRect(x - 20, y - 20, 34, 6);
  }
  g.fillStyle = grad(g.createLinearGradient(0, 1620, 0, 1890), [0, '#fffaf0'], [1, '#c98a80']);
  rr(g, 60, 1622, 960, 246, 44);
  g.fill();
  g.fillStyle = C.ink;
  rr(g, 80, 1640, 920, 210, 30);
  g.fill();
  g.fillStyle = 'rgba(159,245,208,.07)';
  for (let y = 1646; y < 1848; y += 10) g.fillRect(84, y, 912, 4);
}
function arcs(g) {
  // seventies stripes sweeping up behind the planet
  BANDS.forEach((c, i) => {
    g.strokeStyle = c;
    g.lineWidth = 47;
    g.beginPath();
    g.arc(1190, 1560, 1260 - i * 46, Math.PI * 0.98, Math.PI * 1.6);
    g.stroke();
  });
  g.globalCompositeOperation = 'source-atop';
  g.fillStyle = grad(g.createLinearGradient(0, 300, 0, 1600), [0, 'rgba(34,16,63,.75)'], [0.4, 'rgba(34,16,63,.1)'], [1, 'rgba(34,16,63,.5)']);
  g.fillRect(0, 0, W, H);
  grain(g, 5000, 0, 0, W, H, 12, 0.3);
}

const wraps = (g, words, w) => {
  let n = 1,
    line = '';
  for (const q of words) {
    const t = line ? line + ' ' + q : q;
    if (line && g.measureText(t).width > w) {
      n++;
      line = q;
    } else line = t;
  }
  return n;
};
function say(g, S, s, y, o = {}) {
  // caption with even lines: narrows the column for as long as the line count holds
  const size = o.size || 74,
    W0 = o.w || 940,
    words = s.split(' '),
    key = 's.say' + size + s;
  let w = S.cache.get(key) || W0;
  if (!S.cache.has(key)) {
    g.save();
    g.font = `400 ${size}px "Michroma"`;
    const n = wraps(g, words, W0),
      min = Math.max(...words.map(q => g.measureText(q).width)) + 4;
    if (n <= (o.maxLines || 3)) while (w - 20 > min && wraps(g, words, w - 20) === n) w -= 20;
    g.restore();
    S.cache.set(key, w);
  }
  return S.text(g, s, { y, font: 'Michroma', color: C.cream, stroke: C.ink, strokeW: 16, maxLines: 3, lh: 1.24, ...o, size, w });
}
const L = {
  hungry: (a, b) => [
    'The Second Dinner of ' + a,
    ['In space, no one hears a treat bag open.', `${a} heard it.`, 'Two galaxies away, so did somebody else.', 'Estimated leftovers: zero.'],
  ],
  zoomies: (a, b, s) => [
    a + ' Breaks Light Speed',
    [
      'Light speed was only a theory.',
      s === 'cat' ? `Then ${a} used the litter box.` : `Then ${a} got out of the bath.`,
      'Only one pilot could keep up.',
      'Neither of them knows why.',
    ],
  ],
  naps: (a, b) => [
    'The Long Nap of ' + a,
    ['The trip home to Ipoh would take 900 years.', `${a} packed for a nap.`, 'Somebody had to stay awake and steer.', `Then ${b} saw a red dot.`],
  ],
  vacuum: (a, b, s) => [
    a + ' vs. the Vacuum of Space',
    [
      'Space is the biggest vacuum there is.',
      `${a} took that personally.`,
      'It was time to call for backup.',
      `The plan: ${s === 'cat' ? 'hiss' : 'bark'} at all of it.`,
    ],
  ],
  thief: (a, b) => [
    a + ' Stole the Moon',
    [
      'A moon is missing. It was very bouncy.',
      `${a} says it rolled under the sofa.`,
      'Mission control in Klang sent a detective.',
      'Now two moons are missing.',
    ],
  ],
};

export default {
  id: 'space',
  name: 'Space opera',
  blurb: 'Two pilots, one red dot',
  fonts: ['Michroma'],
  palette: { card: '#2a1248', onCard: '#ffedcf', accent: '#ff7a5c' },
  music: { style: 'space', bpm: 104, root: 36 },
  words(q, star, co) {
    const [title, lines] = L[q](star.name, co.name, star.species);
    return { title, lines, tagline: 'Two pilots. One red dot. No brakes.' };
  },
  scenes: [
    {
      dur: 2.6,
      draw(g, t, T, S) {
        // drift past the planet and the cat-tree station
        const p = ease.io(t);
        S.draw(g, 's.sky', sky, -20 - 30 * p, -20, 1.06);
        spr(g, S, 's.moon', g => ball(g, 200, 200, 170, 0.6), 400, 400, 900 - 30 * p, 600 + 10 * p, 0.62, 0.1 * t);
        spr(g, S, 's.planet', planet, PW, PH, 760 - 60 * p, 1090, 1.12);
        redDot(g, S, T, 640 - 60 * p, 940, 330, 260, 0.62 * ease.out(seg(t, 0.3, 0.4)));
        spr(g, S, 's.bowl', bowl, BW, BH, lerp(1240, 800, t), 1440 - 40 * t, 0.56, -0.16 + 0.12 * t);
        spr(g, S, 's.station', station, SW, SH, 300 + 40 * p, 1130 - 30 * p, lerp(0.86, 0.96, p), -0.05 + 0.02 * t);
        S.draw(g, 's.belt', belt, -70 + 60 * p, -130 + 10 * p, 1.08);
        say(g, S, S.words.lines[0], 290, { alpha: seg(t, 0.06, 0.18) });
      },
    },
    {
      dur: 2.9,
      draw(g, t, T, S) {
        // lift-off from the tennis-ball moon
        const up = ease.out(seg(t, 0.02, 0.5)),
          b = Math.sin(T * 1.9);
        S.draw(g, 's.sky', sky, -30, -60 + 40 * t, 1.08);
        spr(g, S, 's.planet', planet, PW, PH, 560 - 30 * t, 800 + 30 * t, 1.3);
        spr(g, S, 's.bowl', bowl, BW, BH, 930 - 50 * t, 330 + 20 * b, 0.4, 0.25 + 0.1 * t);
        for (let i = 0; i < 7; i++)
          spr(
            g,
            S,
            's.kib' + i,
            g => rock(g, 70, 70, 52, 40 + i * 7),
            140,
            140,
            60 + noise(i + 70) * 960,
            1500 - 1250 * noise(i + 80) - 90 * t * (1 + (i % 3)),
            0.5 + 0.5 * noise(i + 90),
            T * (i % 2 ? 0.5 : -0.6) + i,
          );
        pod(g, S, S.star, {
          x: W / 2 + 10 * Math.sin(T * 1.3),
          y: lerp(3100, 1375, up) + 12 * b,
          h: 1080,
          w: 830,
          rot: lerp(-0.22, 0.02, up) + 0.022 * Math.sin(T * 1.5),
          T,
        });
        S.draw(g, 's.ground', g => ball(g, 560, 2790, 1190, -0.46, 1500), -40, 0 + 40 * t, 1.08);
        say(g, S, S.words.lines[1], 1768, { size: 78, maxLines: 2, alpha: seg(t, 0.22, 0.32) });
      },
    },
    {
      dur: 2.8,
      draw(g, t, T, S) {
        // cockpit: the co-pilot drifts in
        const u = ease.out(seg(t, 0.02, 0.42));
        g.save();
        disc(g, PX * 1.05 - 27, PY * 1.05 - 12 * t, PR * 1.05 + 6);
        g.clip();
        S.draw(g, 's.sky', sky, -20, -60, 1.06);
        spr(g, S, 's.planet', planet, PW, PH, 760 - 130 * t, 760 + 20 * t, 0.74);
        g.restore();
        S.draw(g, 's.wall', wall, -27, -12 * t, 1.05, W, H);
        const cs = side(S.co, true),
          cw = size(S.co, 1000, 900)[0],
          rest = cs ? (cs < 0 ? cw / 2 - 24 : W + 24 - cw / 2) : 540; // a photo that was cropped at the side leaves the frame there
        place(g, S, S.co, lerp(-800, rest, u), S.lift(solid(S.co), { y: 1540, h: 1000, w: 900 }, 1330) + 8 * Math.sin(T * 2), 1000, 900, true, {
          rot: lerp(-0.5, 0, u) + (cs ? 0.004 : 0.012) * Math.sin(T * 1.7),
        });
        S.draw(g, 's.console', console_, -27, -30 * (1 - t) - 20, 1.05);
        const d = -30 * (1 - t) - 20,
          sx = x => x * 1.05 - 27,
          sy = y => y * 1.05 + d; // console coordinates
        g.strokeStyle = C.mint;
        g.lineWidth = 6;
        g.beginPath();
        g.moveTo(sx(160), sy(1520));
        g.lineTo(sx(160) + 78 * Math.cos(T * 4), sy(1520) + 78 * Math.sin(T * 4));
        g.stroke();
        if (T % 0.5 < 0.32) spr(g, S, 's.dot', dotSprite, 300, 300, sx(958), sy(1500), 0.4);
        g.fillStyle = 'rgba(255,255,255,.75)';
        for (let i = 0; i < 14; i++)
          if (noise(i + Math.floor(T * 5) * 17) > 0.72) {
            rr(g, sx(276 + (i % 7) * 82), sy(1454 + Math.floor(i / 7) * 72), 63, 48, 12);
            g.fill();
          }
        say(g, S, S.words.lines[2], 238, { size: 68, alpha: seg(t, 0.05, 0.17) });
        const on = seg(t, 0.36, 0.42) * (t < 0.5 && T % 0.16 < 0.05 ? 0.5 : 1);
        S.text(g, 'and introducing', { y: sy(1682), w: 800, size: 56, weight: 600, color: C.mint, maxLines: 1, alpha: on });
        S.text(g, S.co.name, { raw: true, y: sy(1776), w: 860, size: 118, font: 'Michroma', color: C.cream, maxLines: 1, alpha: on });
      },
    },
    {
      dur: 2.8,
      draw(g, t, T, S) {
        // the chase
        S.draw(g, 's.sky', sky, -60 * t, -100 + 90 * t, 1.12);
        spr(g, S, 's.planet', planet, PW, PH, 250 - 120 * t, 760 + 60 * t, 0.66);
        spr(g, S, 's.moon', g => ball(g, 200, 200, 170, 0.6), 400, 400, 960 - 90 * t, 1560 + 90 * t, 0.8, 0.4);
        g.lineCap = 'round';
        g.strokeStyle = C.cream;
        for (let i = 0; i < 26; i++) {
          const q = (T * (1 + noise(i)) + noise(i + 9)) % 1,
            l = 60 + 170 * noise(i + 50),
            x = lerp(1300, -500, q) + (noise(i + 20) - 0.5) * 900,
            y = lerp(-200, 1500, q) + (noise(i + 30) - 0.5) * 1500;
          g.globalAlpha = (0.2 + 0.5 * noise(i + 60)) * seg(y, 380, 560);
          g.lineWidth = 3 + 5 * noise(i + 70);
          g.beginPath();
          g.moveTo(x, y);
          g.lineTo(x - l * 0.75, y + l * 0.7);
          g.stroke();
        }
        g.globalAlpha = 1;
        g.lineCap = 'butt';
        const e = ease.out(seg(t, -0.08, 0.24)),
          p = hop(T, 7),
          ax = lerp(-300, 310, e) + 40 * (p[0] - 0.5),
          ay = lerp(2300, 1500, e) + 22 * Math.sin(T * 5),
          bx = lerp(300, 775, e) + 50 * (p[0] - 0.5),
          by = lerp(2100, 1180, e) + 22 * Math.sin(T * 5 + 1.6);
        redDot(g, S, T, 330, 520, 520, 60, 0.95);
        trail(g, bx - 60, by + 190, 24);
        const [A, B] = S.pair(solid(S.star), solid(S.co), { h: 700, w: 470 }, { h: 560, w: 400 }, 1.2);
        pod(g, S, S.co, { ...B, x: bx, y: by, flip: S.face(S.co, 1), rot: 0.13 + 0.05 * Math.sin(T * 4), T: T + 1, hull: C.teal });
        trail(g, ax - 60, ay + 210, 30);
        pod(g, S, S.star, { ...A, x: ax, y: ay, flip: S.face(S.star, -1), rot: 0.13 + 0.05 * Math.sin(T * 4 + 1), T });
        S.draw(g, 's.belt', belt, -80 * t, -60 + 20 * t, 1.1);
        say(g, S, S.words.lines[3], 260, { size: 78, alpha: seg(t, 0.06, 0.18) });
      },
    },
  ],
  title: {
    dur: 3,
    draw(g, t, T, S) {
      const z = 1.01 + 0.03 * t,
        a = ease.out(seg(t, 0, 0.18));
      g.translate(W / 2, H / 2);
      g.scale(z, z);
      g.translate(-W / 2, -H / 2);
      S.draw(
        g,
        's.cover',
        g => {
          sky(g);
          S.draw(g, 's.arcs', arcs);
          spr(g, S, 's.planet', planet, PW, PH, 600, 690, 1.12);
          spr(g, S, 's.station', station, SW, SH, 130, 560, 0.34, -0.12);
        },
        -16 * t,
        -10 - 14 * t,
        1.03,
      );
      spr(g, S, 's.bowl', bowl, BW, BH, 930 - 20 * t, 400 + 8 * Math.sin(T), 0.38, 0.2);
      if (S.star.cut.width > S.star.cut.height * 1.2) {
        pod(g, S, S.co, { x: 800, y: 800 + 6 * Math.sin(T * 2 + 1), h: 390, w: 300, flip: S.face(S.co, 1), rot: 0.06, T: T + 1, hull: C.teal });
        pod(g, S, S.star, { x: 500, y: 1290 + 6 * Math.sin(T * 2), h: 640, w: 760, rot: -0.03, T });
      } // a side-on star needs the width
      else {
        pod(g, S, S.star, { x: 420, y: 1130 + 6 * Math.sin(T * 2), h: 830, w: 600, flip: S.face(S.star, -1), rot: -0.04, T });
        pod(g, S, S.co, { x: 800, y: 1270 + 6 * Math.sin(T * 2 + 1), h: 560, w: 400, flip: S.face(S.co, 1), rot: 0.06, T: T + 1, hull: C.teal });
      }
      S.draw(g, 's.belt', belt, -10, -90, 1.06);
      g.fillStyle = C.ink;
      g.fillRect(-20, 1900, W + 40, 60);
      if (S.star.cut.width > S.star.cut.height * 1.2) redDot(g, S, T, 470, 560, 90, 50, 0.7);
      else redDot(g, S, T, 740, 560, 120, 90, 0.7);
      S.text(g, S.words.tagline, { y: 175, w: 900, size: 60, font: 'Michroma', color: C.cream, stroke: C.ink, strokeW: 14, maxLines: 2, lh: 1.25 });
      g.globalAlpha = a;
      spr(
        g,
        S,
        's.title',
        g => {
          const o = { y: 300, w: 950, size: 126, font: 'Michroma', color: C.gold, maxLines: 3, lh: 1.08 };
          S.text(g, S.words.title, { ...o, stroke: C.ink, strokeW: 38 });
          S.text(g, S.words.title, { ...o, stroke: C.gold, strokeW: 6 });
        },
        W,
        600,
        W / 2,
        1560,
        lerp(1.7, 1, a),
      );
      g.globalAlpha = 1;
      S.text(g, `Starring ${S.star.name} with ${S.co.name}`, {
        y: 1818,
        w: 900,
        size: 50,
        weight: 700,
        color: C.cream,
        stroke: C.ink,
        strokeW: 12,
        maxLines: 1,
      });
    },
  },
};
