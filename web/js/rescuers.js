// For rescuers: the listing form, its live poster, and the reviewer's desk.
import { $, el, scaled } from './dom.js';
import { Trailer, loadFonts } from './engine.js';
import * as DB from './store.js';
import { GATE } from './model.js';
import { risk, duplicate } from './casting.js';
import { site, all, hydrate, analysePhoto, pet, role } from './shared.js';
import kaiju from './genres/kaiju.js';
const { rm } = DB;
const MOST = 6, // photos compared at once
  CLOSE = 6; // points of appeal below which two photos count as equal; also in ml/train_appeal.py
let shot = null,
  round = 0,
  busy = false,
  timer = 0;

/** What bills like this usually cost in RM. A rough guide for the reviewer, set by us for the demo; PetFinder.my would keep its own list. */
const USUAL = [
  [/neuter|spay|mandul/i, 50, 500, 'neutering'],
  [/vaccin|vaksin/i, 40, 300, 'vaccination'],
  [/dental|tooth|teeth|gigi/i, 150, 1500, 'dental surgery'],
  [/tick|flea|worm|skin|kulit|kutu/i, 50, 600, 'parasite and skin treatment'],
  [/eye|mata/i, 80, 800, 'eye treatment'],
  [/surgery|fracture|broken|bedah|patah/i, 300, 4000, 'surgery'],
];
/** A sentence about the size of the bill, and whether the reviewer should ask. */
export function usual(need, sen) {
  const u = USUAL.find(([re]) => re.test(need)),
    bill = sen / 100;
  if (!u)
    return bill > 1000
      ? ['We have no usual price for this. It is a large bill, so ask the clinic what it covers.', true]
      : ['We have no usual price for this, so ask the clinic what it covers.', false];
  const [, lo, hi, name] = u,
    range = `(${rm(lo * 100)} to ${rm(hi * 100)})`;
  return bill > hi
    ? [`This bill is higher than usual for ${name} ${range}. Ask the clinic why.`, true]
    : [`This bill is ${bill < lo ? 'below' : 'within'} the usual range for ${name} ${range}.`, false];
}

const value = q => $(q).value.trim(),
  missing = (q, t) => (value(q) ? '' : t);
const range = (q, a, b, t, whole) => {
  const v = value(q);
  return v === '' || !(+v >= a && +v <= b) || (whole && +v % 1) ? t : '';
};
const CHECKS = {
  '#rname': () => missing('#rname', 'Add a name.'),
  '#rage': () => range('#rage', 0, 240, 'Use a whole number from 0 to 240.', true),
  '#rneed': () => missing('#rneed', 'Say what the bill is for.'),
  '#rbill': () => range('#rbill', 20, 5000, 'Use an amount from 20 to 5,000.'),
  '#rclinic': () => missing('#rclinic', 'Add the clinic.'),
  '#rinv': () => missing('#rinv', 'Add the invoice number.'),
};
const profile = () => ({
  Type: $('#rtype').value,
  Gender: $('#rsex').value,
  Color1: $('#rcolor').value,
  MaturitySize: $('#rsize').value,
  FurLength: $('#rfur').value,
  Vaccinated: $('#rvac').value,
  Sterilized: $('#rster').value,
  Health: $('#rhealth').value,
  Mixed: +$('#rbreed').value,
  Age: +$('#rage').value,
});
/** Shows or clears the message under one field. Returns true if it is wrong. */
function flag(q, msg) {
  const i = $(q),
    l = i.closest('label');
  l.querySelector('.err')?.remove();
  if (!msg) {
    i.removeAttribute('aria-invalid');
    return false;
  }
  i.setAttribute('aria-invalid', 'true');
  l.append(el('span', { className: 'err', textContent: msg }));
  return true;
}
async function preview() {
  const a = shot || (await hydrate(site.cast.animals[2]));
  await loadFonts(kaiju);
  if (shot && a !== shot) return;
  const co = {
    ...role({
      ...a,
      name: value('#rname') || a.name || 'Your rescue',
      need: value('#rneed') || (shot ? 'neutering' : a.need),
      bill: +$('#rbill').value * 100 || (shot ? 18000 : a.bill),
    }),
    raised: 0,
  };
  $('#rwho').textContent = shot ? 'The end of every trailer with your animal' : `Example with ${a.name}. Add a photo to see your own animal.`;
  const T = new Trailer(
    $('#rposter'),
    { genre: kaiju, star: co, co, words: kaiju.words('naps', co, co), link: location.origin + location.pathname, demo: true, sponsor: null },
    960,
  );
  T.frame(T.titleAt + 3 + 1.8);
}
/** Takes the photo that will be on the poster: checks it against other listings and fills in the species. */
function use(r, tell) {
  const dup = duplicate(r.emb, all(), GATE.dup);
  shot = pet('r' + Date.now(), r, { emb: r.emb, dup, many: r.many, seen: r.species });
  $('#rtype').value = r.species === 'cat' ? 'Cat' : 'Dog';
  tell(
    r.many
      ? 'This photo may show more than one animal. Please use a photo of this one only, or a reviewer may reject it.'
      : dup
        ? `This photo looks the same as ${dup.name}’s listing. You can still send it; a reviewer will compare them.`
        : `Found a ${r.species}. We found no match with other open bills.`,
  );
  preview();
}
/** One photo: where it stands among real listing photos. */
function standing(v) {
  const n = site.metrics.appeal.tenths.filter(t => v > t).length;
  return n >= 5
    ? `This photo will probably get more looks than about ${n} in 10 photos on PetFinder.my.`
    : 'Photos like this usually get fewer looks than most. If you have others, choose several at once and we compare them.';
}
/** Several photos: small pictures to choose from, the most promising one already chosen. Returns that one. */
function choices(good, tell) {
  const order = [...good].sort((a, b) => b.appeal - a.appeal),
    best = order[0],
    tie = best.appeal - order[1].appeal < CLOSE;
  $('#rpick').replaceChildren(
    el('legend', { textContent: 'Which photo should be on the poster?' }),
    ...good.map((r, i) => {
      const c = scaled(r.cut, 150 / Math.max(r.cut.width, r.cut.height));
      c.setAttribute('aria-hidden', 'true');
      return el(
        'label',
        {},
        el('input', { type: 'radio', name: 'rpick', checked: r === best, onchange: () => use(r, tell) }),
        c,
        el('span', { textContent: `Photo ${r.no}` }),
        r === best && !tie ? el('b', { textContent: 'Most looks' }) : null,
      );
    }),
  );
  $('#rpick').hidden = false;
  $('#rlooks').textContent = tie
    ? 'Our model rates the best two about the same, so pick the one you like.'
    : `Photo ${best.no} will probably get the most looks. The model is often wrong, so pick another if you know better.`;
  return best;
}
async function onPhotos(list) {
  const files = [...list].slice(0, MOST),
    id = ++round,
    live = () => id === round,
    tell = t => {
      if (live()) $('#rstatus').textContent = t;
    };
  $('#rerr').textContent = $('#rlooks').textContent = '';
  $('#rpick').hidden = true;
  $('#rpick').replaceChildren();
  $('#rfile').removeAttribute('aria-invalid');
  busy = true;
  if (shot) {
    shot = null;
    preview();
  } // never send an earlier photo by mistake
  try {
    const good = [],
      bad = [];
    for (const [i, f] of files.entries()) {
      const many = files.length > 1;
      if (many) tell(`Checking photo ${i + 1} of ${files.length}…`);
      const r = await analysePhoto(f, many ? () => {} : tell, $('#rbar'), live).catch(e => {
        if (!many) throw e;
        return { ok: false, reason: e.message };
      });
      if (!live()) return;
      if (r.ok) good.push({ ...r, no: i + 1 });
      else bad.push([i + 1, r.reason]);
    }
    if (!good.length) return tell(bad[0][1]);
    if (good.length > 1) use(choices(good, tell), tell);
    else {
      use(good[0], tell);
      $('#rlooks').textContent = standing(good[0].appeal);
    }
    if (bad.length) $('#rlooks').append(' ', el('span', { textContent: `We could not use photo ${bad.map(b => b[0]).join(', ')}.` }));
    if (list.length > MOST) $('#rlooks').append(' ', el('span', { textContent: `We compare ${MOST} photos at a time and left the rest out.` }));
  } catch (e) {
    tell(e.message);
  } finally {
    if (live()) busy = false;
    $('#rfile').value = '';
  }
}
function submit(ev) {
  ev.preventDefault();
  const e = $('#rerr'),
    wrong = Object.entries(CHECKS)
      .filter(([q, f]) => flag(q, f()))
      .map(([q]) => q);
  e.textContent = '';
  if (!shot) {
    e.textContent = busy ? 'The photo is still being checked. Please wait a moment.' : 'Please add a photo first.';
    $('#rfile').setAttribute('aria-invalid', 'true');
    $('#rfile').focus();
    return;
  }
  if (wrong.length) {
    $(wrong[0]).focus();
    return;
  }
  const { cut, dup, ...s } = shot,
    small = scaled(cut, Math.min(1, 640 / Math.max(cut.width, cut.height)));
  DB.addAnimal({
    ...s,
    src: small.toDataURL('image/webp', 0.85),
    name: value('#rname'),
    species: $('#rtype').value.toLowerCase(),
    need: value('#rneed'),
    bill: Math.round(+$('#rbill').value * 100),
    clinic: `${value('#rclinic')}, invoice ${value('#rinv')}`,
    story: value('#rstory'),
    profile: profile(),
    dup: dup?.name || null,
    many: !!s.many,
    seen: s.seen,
    status: 'review',
  });
  shot = null;
  $('#rform').reset();
  $('#rpick').hidden = true;
  $('#rstatus').textContent = $('#rlooks').textContent = '';
  review('Sent. The listing waits for a reviewer. In this demo, that is you.');
  $('#review').scrollIntoView({ block: 'center' });
  $('#rmsg').focus({ preventScroll: true });
  preview();
}

export function review(msg = '', link) {
  const waiting = DB.state().extra.filter(a => a.status === 'review');
  $('#rtitle').hidden = !waiting.length;
  $('#rmsg').replaceChildren(msg, ...(link ? [' ', el('a', { href: '#/showing', textContent: 'See it in Now showing' })] : []));
  $('#rlist').replaceChildren(...waiting.map(reviewCard));
}
function reviewCard(a) {
  const p = a.profile,
    low = s => s.toLowerCase(),
    [price, high] = usual(a.need, a.bill),
    done = (f, msg, link) => () => {
      if (f(a.id) === false) review(`${a.name} is no longer waiting. Another tab rejected the listing.`);
      else review(msg, link);
      $('#rmsg').focus();
    };
  const button = (t, cls, onclick) => el('button', { className: 'btn ' + cls, textContent: t, onclick }),
    text = (t, bad) => el('p', { className: bad ? 'err' : '', textContent: t });
  return el(
    'article',
    { className: 'case' },
    el('img', { src: a.src, alt: `Photo of ${a.name}` }),
    el(
      'div',
      {},
      el('b', { textContent: `${a.name}: ${rm(a.bill)} for ${a.need}` }),
      text(a.clinic),
      text(price, high),
      a.dup ? text(`This photo looks the same as ${a.dup}’s listing.`, true) : text('We found no match with other open bills.'),
      a.many ? text('This photo may show more than one animal.', true) : null,
      a.seen && a.seen !== a.species ? text(`The photo looks like a ${a.seen}, but the form says ${p.Type}.`, true) : null,
      a.story ? text(`“${a.story}”`) : null,
      text(
        `${p.Type}, ${p.Mixed ? 'mixed or village breed' : 'pedigree'}, ${low(p.Gender)}, ${p.Age} months, adult size ${low(p.MaturitySize)}, ${low(p.FurLength)} fur, ${low(p.Color1)}. Health: ${low(p.Health)}. Vaccinated: ${low(p.Vaccinated)}. Neutered: ${low(p.Sterilized)}. Check these: they set the place in line.`,
      ),
      text(
        `Chance of still waiting for a home after 100 days: ${Math.round(risk(a) * 100)}%. The average listing: ${Math.round(site.metrics.wait.base_rate * 100)}%. Photo count and text length do not change it.`,
      ),
      text('Choose urgent only if the clinic says the treatment cannot wait. The animal then goes first in line for 14 days.'),
      el(
        'div',
        { className: 'row' },
        button(a.dup ? 'Different animal, approve' : 'Approve', a.dup ? 'ghost' : '', done(DB.approve, `${a.name} is approved.`, true)),
        button(
          'Approve as urgent',
          'ghost',
          done(id => DB.approve(id, true), `${a.name} is approved.`, true),
        ),
        button(a.dup ? 'Same animal, reject' : 'Reject', a.dup ? '' : 'ghost', done(DB.removeAnimal, `${a.name} was rejected and removed.`)),
      ),
    ),
  );
}
const EXAMPLE = {
  rname: 'Lobak',
  rage: 30,
  rsex: 'Male',
  rbreed: 1,
  rsize: 'Medium',
  rfur: 'Short',
  rcolor: 'Brown',
  rhealth: 'Healthy',
  rvac: 'Yes',
  rster: 'No',
  rneed: 'neutering',
  rbill: 180,
  rclinic: 'Klinik Haiwan Seri',
  rinv: 'INV-2041',
  rstory: 'Thinks every shoe is a gift.',
};
async function example() {
  $('#rstatus').textContent = 'Loading an example…';
  const b = await (await fetch('img/example-listing.jpg')).blob();
  for (const [k, v] of Object.entries(EXAMPLE)) $('#' + k).value = v;
  Object.keys(CHECKS).forEach(q => flag(q, ''));
  await onPhotos([new File([b], 'example.jpg', { type: b.type })]);
  if (shot) shot.demo = true;
}

$('#rfile').onchange = e => e.target.files[0] && onPhotos(e.target.files);
const page = $('#p-rescuers');
page.ondragover = e => e.preventDefault(); // or the browser would open the file and leave the site
page.ondrop = e => {
  e.preventDefault();
  if (e.dataTransfer.files[0]) onPhotos(e.dataTransfer.files);
};
$('#rform').onsubmit = submit;
$('#rsample').onclick = example;
$('#rform').oninput = e => {
  const q = '#' + e.target.id;
  if (CHECKS[q] && e.target.hasAttribute('aria-invalid')) flag(q, CHECKS[q]());
  clearTimeout(timer);
  timer = setTimeout(preview, 250);
};
export const rescuers = () => {
  preview();
  review();
};

// ---------- a language change reloads the page: carry the checked photo over ----------
const KEEP = 'double-feature-listing';
export function keepListing() {
  if (!shot) return !busy;
  const { cut, dup, ...s } = shot,
    small = scaled(cut, Math.min(1, 900 / Math.max(cut.width, cut.height)));
  try {
    sessionStorage.setItem(KEEP, JSON.stringify({ ...s, dup: dup?.id, src: small.toDataURL('image/webp', 0.9) }));
    return true;
  } catch {
    return false;
  }
}
export async function restoreListing() {
  let s;
  try {
    s = JSON.parse(sessionStorage.getItem(KEEP));
    sessionStorage.removeItem(KEEP);
  } catch {
    return;
  }
  if (!s) return;
  const { src: _, ...a } = await hydrate(s);
  shot = { ...a, dup: all().find(x => x.id === s.dup) || null };
  $('#rstatus').textContent = 'Your photo is still here.';
}
