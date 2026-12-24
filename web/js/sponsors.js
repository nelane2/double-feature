// For sponsors: the opening gift, the card at the end of free trailers, and the counter poster.
import { $, el, press, toFile } from './dom.js';
import { SOURCE, Trailer, loadFonts, qr, text } from './engine.js';
import * as DB from './store.js';
import { fromDemo, site, queue, hydrate, role, link } from './shared.js';
import kaiju from './genres/kaiju.js';
const { rm, GIFT } = DB,
  PACKS = [1, 5, 10],
  COLORS = [
    ['#cfe8f2', '#12303c', 'Powder blue'],
    ['#ffe08a', '#3a1420', 'Butter'],
    ['#0f5e66', '#ffffff', 'Teal'],
    ['#4a2a6b', '#ffffff', 'Plum'],
  ];
let count = 5,
  color = 1,
  done = false;
/** Bills a gift can open: no sponsor yet, and still open afterwards, or nobody would see the card. */
const waiting = () =>
  queue()
    .map(x => x.a)
    .filter(a => !DB.sponsorOf(a) && DB.left(a) > GIFT);

function button() {
  const n = Math.min(count, waiting().length),
    go = $('#sgo');
  go.textContent = done ? 'Give another gift' : n ? `Simulate giving ${rm(n * GIFT)}` : 'Simulate the gift';
  $('#snote').textContent =
    done || n === count || !n
      ? ''
      : `Only ${n} open bill${n === 1 ? '' : 's'} still need${n === 1 ? 's' : ''} a gift, so you would pay ${rm(n * GIFT)}.`;
}
async function preview() {
  const a = await hydrate(waiting()[0] || site.cast.animals[0]),
    [bg, ink] = COLORS[color];
  await loadFonts(kaiju);
  const sponsor = { name: $('#sname').value.trim() || 'Your business', line: $('#sline').value.trim(), bg, ink, gift: GIFT / 100 },
    T = new Trailer($('#sposter'), { genre: kaiju, star: a, co: role(a), words: kaiju.words('naps', a, a), link: link(a), demo: true, sponsor }, 960);
  T.frame(T.dur - 0.2);
}
/** Poster for the shop counter: customers scan it and star with an animal this shop has helped. */
async function counter(shop, a, url) {
  await loadFonts(kaiju);
  await hydrate(a);
  const W = 1240,
    H = 1754,
    cv = el('canvas', { width: W, height: H }),
    g = cv.getContext('2d'),
    k = Math.min(620 / a.cut.height, 640 / a.cut.width);
  const t = (s, o) => text(g, s, { x: W / 2, color: shop.ink, w: 1080, ...o }),
    side = { x: 560, w: 580, align: 'left' };
  g.fillStyle = shop.bg;
  g.fillRect(0, 0, W, H);
  g.fillStyle = '#a3122f';
  g.beginPath();
  g.arc(W / 2, 700, 330, 0, 7);
  g.fill();
  g.save();
  g.beginPath();
  g.rect(0, 0, W, 1030);
  g.clip();
  g.drawImage(a.cut, W / 2 - (a.cut.width * k) / 2, 1030 - a.cut.height * k, a.cut.width * k, a.cut.height * k);
  g.restore();
  t('Put your pet in a movie', { y: 190, size: 120, font: 'Limelight', maxLines: 2 });
  t(`${shop.name} helped ${a.name} with a vet bill. Your ticket helps too.`, { y: 1130, size: 58, weight: 600, maxLines: 2 });
  qr(g, url, 120, 1240, 380);
  t('Scan, add a photo, and get a movie trailer in about a minute.', { ...side, y: 1400, size: 54, weight: 600, maxLines: 4 });
  t('Double Feature', { ...side, y: 1580, size: 60, font: 'Limelight', maxLines: 1 });
  t('Demo: this animal, bill and shop are made up', { y: 1685, size: 34, weight: 600, maxLines: 1 });
  if (fromDemo(a)) t(SOURCE, { y: 1728, size: 28, weight: 400, maxLines: 1 });
  return cv;
}
function give(ev) {
  ev.preventDefault();
  const go = $('#sgo'),
    tell = t => {
      $('#sdone').textContent = t;
    };
  if (done) {
    done = false;
    tell('');
    $('#scounter').replaceChildren();
    button();
    return preview();
  }
  const name = $('#sname').value.trim(),
    to = waiting().slice(0, count),
    [bg, ink] = COLORS[color],
    monthly = $('#smonthly').checked;
  if (!name) {
    tell('Please add a business name.');
    return $('#sname').focus();
  }
  if (!to.length) return tell('Every open bill already has a gift or needs less than RM 50. New listings appear here first.');
  const shop = { name, line: $('#sline').value.trim(), bg, ink, monthly },
    given = DB.sponsor(shop, to),
    a = given[0].animal,
    path = `#/?by=${DB.state().sponsors.at(-1).id}&with=${a.id}`;
  done = true;
  go.disabled = true;
  setTimeout(() => {
    go.disabled = false;
    button();
    go.focus();
  }, 900); // a double click gives once
  tell(
    `Simulated, ${rm(given.reduce((s, x) => s + x.sen, 0))} in total: ${given.map(x => `${x.animal.name} ${rm(x.sen)}`).join(', ')}.${to.length < count ? ' Only these still need a gift, so you pay for these only.' : ''} Their free trailers now end with your card.${monthly ? ' Next month the same amount goes to the next bills in line.' : ''}`,
  );
  const save = async () =>
    (await counter(shop, a, location.origin + location.pathname + path)).toBlob(b => toFile(b, 'counter-poster.png'), 'image/png');
  $('#scounter').replaceChildren(
    el('button', { type: 'button', className: 'btn ghost', textContent: 'Save your counter poster', onclick: save }),
    el('a', { className: 'btn ghost', href: path, textContent: 'See what your customers see' }),
  );
}

$('#packs').append(
  ...PACKS.map((n, i) =>
    el(
      'button',
      {
        type: 'button',
        ariaPressed: String(n === count),
        onclick: () => {
          count = n;
          press('#packs', i);
          button();
        },
      },
      el('b', { textContent: rm(n * GIFT) }),
      n === 1 ? 'one animal' : `up to ${n} animals`,
    ),
  ),
);
$('#scolors').append(
  ...COLORS.map(([bg, , name], i) =>
    el('button', {
      type: 'button',
      ariaLabel: name,
      ariaPressed: String(i === color),
      style: `background:${bg}`,
      onclick: () => {
        color = i;
        press('#scolors', i);
        preview();
      },
    }),
  ),
);
$('#sform').onsubmit = give;
$('#sname').oninput = $('#sline').oninput = () => {
  if (!done) $('#sdone').textContent = '';
  preview();
};
/** Amount and colour survive a language change (app.js keeps the text fields). */
export const gift = () => [count, color];
export function setGift([n, c]) {
  count = n;
  color = c;
  press('#packs', PACKS.indexOf(n));
  press('#scolors', c);
}
export const sponsors = () => {
  button();
  preview();
};
