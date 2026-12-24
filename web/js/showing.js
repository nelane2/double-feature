// Now showing: the wall of open bills and the box office.
import { $, el, own } from './dom.js';
import * as DB from './store.js';
import { risk } from './casting.js';
import { all, byId, queue, src } from './shared.js';
import { star, meet } from './studio.js';
const { rm } = DB,
  INKS = [
    ['#a3122f', '#ffd35c'],
    ['#0f5e66', '#ffb3a0'],
    ['#4a2a6b', '#9fe3c8'],
    ['#d98a1f', '#fff3d6'],
    ['#1d4f8a', '#ffd35c'],
  ];
let shown = 8;

const bar = a => el('div', { className: 'bar' }, el('i', { style: `width:${Math.min(100, (DB.raised(a.id) / a.bill) * 100)}%` }));

function card(a, i) {
  const [c, d] = INKS[[...a.id].reduce((s, q) => s + q.charCodeAt(0), 0) % INKS.length],
    left = DB.left(a),
    sp = DB.sponsorOf(a),
    tag = left === 0 ? 'Paid in full' : DB.urgent(a) ? 'Urgent' : i === 0 ? 'First in line' : null;
  return el(
    'article',
    { className: 'card' },
    el(
      'div',
      { className: 'pic', style: `--c:${c};--d:${d}` },
      el('img', { src: src(a), alt: `${a.name}, a rescue ${a.species}`, loading: 'lazy' }),
      tag ? el('span', { className: 'tag', textContent: tag }) : null,
    ),
    el(
      'div',
      { className: 'txt' },
      own(el('h3', { textContent: a.name })),
      a.story ? el('p', { textContent: a.story }) : null,
      bar(a),
      left
        ? el('p', {}, el('b', { textContent: `${rm(left)} to go` }), ` of ${rm(a.bill)} for ${a.need}`)
        : el('p', { textContent: `${rm(a.bill)} for ${a.need} is paid. Thank you.` }),
      el('p', {
        className: 'fine',
        textContent: !left
          ? sp
            ? `Opening gift: ${sp.name}.`
            : ''
          : `Bill open for ${DB.days(a.id)} days. ${Math.round(risk(a) * 100)}% chance of a long wait for a home.${sp ? ` Opening gift: ${sp.name}.` : ''}`,
      }),
      el(
        'div',
        { className: 'row end' },
        left ? el('button', { className: 'btn', textContent: `Star with ${a.name}`, onclick: () => star(a) }) : null,
        el('button', { className: 'btn ghost', textContent: 'Meet', ariaLabel: `Meet ${a.name}`, onclick: () => meet(a) }),
      ),
    ),
  );
}
const ago = t => {
  const m = (Date.now() - t) / 6e4;
  return m < 1 ? 'just now' : m < 60 ? `${m | 0} min ago` : m < 2880 ? `${(m / 60) | 0} h ago` : `${(m / 1440) | 0} days ago`;
};
function entry(e) {
  const a = byId(e.animal),
    from =
      e.type === 'gift'
        ? `Gift from ${DB.state().sponsors.find(s => s.id === e.by)?.name || 'a sponsor'}`
        : `Ticket ${e.id}${e.star ? `, ${e.star}` : ''}`;
  return el(
    'tr',
    {},
    el('td', { textContent: ago(e.t) }),
    el('td', { textContent: from }),
    el('td', { textContent: a ? `${a.name}, ${a.need}` : 'Closed listing' }),
    el('td', { className: 'n', textContent: rm(e.sen) }),
  );
}
/** One row of the visitor's shelf: the films with one co-star, and what happened to the bill since the first. */
function reel(f) {
  const a = byId(f.animal),
    left = DB.left(a),
    mine = DB.mine(a.id),
    more = DB.raised(a.id) - f.raised - (mine - (f.mine || 0)), // from others
    n = f.n || 1;
  return el(
    'li',
    {},
    el('img', { src: src(a), alt: '', width: 84, height: 84, loading: 'lazy' }),
    el(
      'div',
      {},
      own(el('b', { textContent: f.title })),
      el('p', {
        textContent: `With ${a.name}${n > 1 ? `, ${n} films` : ''}. ${left ? `${rm(left)} to go for ${a.need}.` : 'The bill is paid. Thank you for helping.'}`,
      }),
      bar(a),
      el('p', {
        className: 'fine',
        textContent:
          [mine > 0 ? `${rm(mine)} of it came from you.` : '', more > 0 ? `${rm(more)} came in from others since your film.` : '']
            .filter(Boolean)
            .join(' ') || 'Nothing new since your film.',
      }),
    ),
    left
      ? el('button', { className: 'btn small', textContent: 'Film a sequel', ariaLabel: `Film a sequel with ${a.name}`, onclick: () => star(a) })
      : el('b', { className: 'paid', textContent: 'Paid in full' }),
  );
}
export function showing() {
  const mine = DB.films().filter(f => byId(f.animal));
  $('#films').hidden = !mine.length;
  $('#reel').replaceChildren(...mine.map(reel));
  const S = DB.state(),
    L = S.ledger,
    sum = L.reduce((s, e) => s + e.sen, 0),
    gifts = L.filter(e => e.type === 'gift').reduce((s, e) => s + e.sen, 0);
  $('#wall').replaceChildren(...[...queue().map(x => x.a), ...all().filter(a => a.status !== 'review' && DB.left(a) === 0)].map(card));
  $('#totals').replaceChildren(
    ...[
      [rm(sum), 'for vet bills'],
      [rm(sum - gifts), `of it from ${S.n} tickets`],
      [rm(gifts), 'of it from opening gifts'],
      [rm(S.platform), 'to run PetFinder.my'],
      [rm(S.fees), 'payment fees'],
    ].map(([a, b]) => el('div', {}, el('b', { textContent: a }), el('span', { textContent: b }))),
  );
  $('#ledger tbody').replaceChildren(...L.slice(0, shown).map(entry));
  $('#more').hidden = shown >= L.length;
}
$('#more').onclick = () => {
  const n = shown;
  shown += 20;
  showing();
  const row = $('#ledger tbody').children[n];
  if (row) {
    row.tabIndex = -1;
    row.focus();
  }
};
