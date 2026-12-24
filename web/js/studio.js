// The studio page: photo, movie, co-star, preview, and the buttons under them.
import { $, el, press, calm, say, scaled } from './dom.js';
import { Trailer, poster, loadFonts } from './engine.js';
import * as DB from './store.js';
import { why } from './casting.js';
import { words } from './i18n.js';
import { GENRES, site, st, spec, queue, byId, src, hydrate, pet, analysePhoto } from './shared.js';
import { show, head, line, onClose, isFilming, split, checkout, film, wrap, posterNow } from './tickets.js';
const { rm } = DB;
let audio = null,
  build = 0,
  round = 0,
  thumbTimer = 0,
  passTimer = 0;
const visible = () => !$('#p-studio').hidden && !$('#dlg').open;

// ---------- preview ----------
/** Puts the current movie on the screen. from: second to start at, or 'star' for the first shot of the pet. */
async function screen(o) {
  try {
    await stage(o);
  } catch (e) {
    console.error(e);
    $('.screen').classList.add('open');
    say('Part of this movie did not load. Check your connection, then pick a movie to try again.');
  }
}
async function stage({ from = 'star', curtain = true } = {}) {
  const id = ++build,
    frame = $('.screen');
  if (curtain && !calm) frame.classList.remove('open');
  await Promise.all([hydrate(st.star), hydrate(st.co), loadFonts(st.genre)]);
  if (id !== build) return;
  if (curtain && !calm) await new Promise(r => setTimeout(r, st.trailer ? 650 : 60));
  if (id !== build) return;
  st.trailer?.stop();
  const T = (st.trailer = new Trailer($('#screen'), spec(!DB.pass()), 960));
  T.onframe = clock;
  if (from === 'star') from = T.cues[2] + (st.playing ? 0 : 1); // a shot starts black, so a paused preview shows it one second in
  T.frame(calm ? T.titleAt + 2.4 : from);
  frame.classList.add('open');
  const w = T.spec.words;
  $('#story').textContent = [...w.lines, w.title, w.tagline].join(' ');
  $('#screen').setAttribute('aria-label', `Trailer: ${T.spec.words.title}, starring ${T.spec.star.name} with ${st.co.name}`);
  document.querySelectorAll('.transport .btn, #seek').forEach(b => {
    b.disabled = false;
  });
  ready();
  if (st.playing && visible()) run(from);
  else $('#play').textContent = 'Play';
}
/** Tickets and free films wait until the visitor's photo is on set. */
function ready() {
  for (const b of document.querySelectorAll('.cta .btn')) b.disabled = st.pending || !st.trailer;
}
function clock(t) {
  const T = st.trailer,
    i = $('#seek'),
    s = `${Math.round(t)} of ${Math.round(T.dur)} seconds`;
  i.value = (t / T.dur) * 1000;
  if (i.getAttribute('aria-valuetext') !== s) i.setAttribute('aria-valuetext', s);
}
const sound = () => {
  audio ??= new AudioContext();
  audio.resume();
  return { ctx: audio, out: audio.destination };
};
function run(from) {
  const T = st.trailer,
    stopped = label => {
      st.playing = false;
      $('#play').textContent = label;
    };
  st.playing = true;
  $('#play').textContent = 'Pause';
  T.play({ from, loop: !st.sound, sound: st.sound ? sound() : null })
    .then(done => {
      if (done && st.trailer === T) stopped('Play again');
    })
    .catch(e => {
      console.error(e);
      stopped('Play');
    });
}
export function pause() {
  st.playing = false;
  st.trailer?.stop();
  $('#play').textContent = 'Play';
}

/** Movie tiles show this pet in each movie. */
async function thumbs() {
  const id = ++round,
    { star, co } = st;
  await Promise.all([hydrate(star), hydrate(co), ...GENRES.map(loadFonts)]);
  for (const g of GENRES) {
    if (id !== round || st.star !== star || st.co !== co) return; // the cast changed: another round is on its way
    const s = spec(),
      c = poster({ ...s, genre: g, words: words(g, st.quirk, s.star, s.co) }, 640);
    c.setAttribute('aria-hidden', 'true');
    $('#g-' + g.id)
      .querySelector('canvas')
      .replaceWith(c);
    await new Promise(r => setTimeout(r));
  }
}
const thumbsSoon = () => {
  clearTimeout(thumbTimer);
  thumbTimer = setTimeout(() => thumbs().catch(console.error), 900);
};
const refresh = o => {
  screen(o);
  thumbsSoon();
};

// ---------- co-star ----------
/** The visitor chose for themselves, so the animal named in the address no longer decides. */
const forgetLink = () => {
  if (/^#\/\?/.test(location.hash)) history.replaceState(history.state, '', '#/');
};
const LEAD = {
  you: () => 'Your pick.',
  recast: () => 'Also near the front of the line.',
  link: () => 'From the trailer you just watched.',
  shop: () => `${st.shop} helped with this bill.`,
};
/** Keeps the co-star while its bill is open; otherwise the first in line takes the part. */
export function castRole(recast = false) {
  const r = queue(),
    was = st.co;
  let at = r.findIndex(x => x.a.id === was?.id);
  if (!r.length) {
    st.co ??= site.cast.animals[0];
    st.why = null;
    $('#costar img').src = src(st.co);
    $('#costar b').textContent = 'Every vet bill is paid';
    $('#coneed').textContent = `${st.co.name} says thank you. Free trailers still work.`;
    $('#cowhy').textContent = 'Tickets open again with the next bill.';
    return shop();
  }
  if (recast) {
    at = (at + 1) % Math.min(4, r.length);
    st.why = 'recast';
    forgetLink();
  } else if (at < 0) {
    at = 0;
    st.why = null;
    if (was)
      say(
        byId(was.id)
          ? `${was.name}’s bill is paid. ${r[0].a.name} is next in line.`
          : `That animal is no longer listed. ${r[0].a.name} is next in line.`,
      );
  }
  const co = (st.co = r[at].a),
    sp = DB.sponsorOf(co),
    reasons = why(r[at], r).join(', and ');
  $('#costar img').src = src(co);
  $('#costar b').textContent = `Co-starring ${co.name}`;
  $('#coneed').textContent = `${rm(DB.left(co))} to go for ${co.need}.${sp ? ` ${sp.name} gave the opening ${rm(sp.gift * 100)}.` : ''}`;
  $('#cowhy').textContent = LEAD[st.why]?.() || (reasons ? `Cast because ${reasons}.` : 'Next in line.');
  shop();
}
/** Buy button and small print, with or without a valid ticket. */
function shop() {
  const p = DB.pass(),
    open = queue().length,
    sell = open > 0;
  $('#buy').textContent = p ? 'Film the HD trailer' : 'Get it in HD for RM\u00a09.90';
  $('#buy').hidden = !sell && !p;
  $('#again').hidden = !p || !sell;
  $('#free').hidden = !!p;
  $('#poster').hidden = !p;
  $('#recast').hidden = open < 2;
  clearTimeout(passTimer);
  if (p)
    passTimer = setTimeout(
      () => {
        if (visible()) {
          shop();
          refresh({ curtain: false });
        }
      },
      p.until - Date.now() + 50,
    ); // the label changes the moment the ticket ends
  if (p) {
    const end = new Date(p.until),
      time = end.toLocaleTimeString('en-MY', { hour: 'numeric', minute: '2-digit' });
    $('#split').textContent =
      `Ticket ${p.id} covers HD trailers of all four movies until ${time} ${end.getDate() === new Date().getDate() ? 'today' : 'tomorrow'}.`;
    return;
  }
  if (!sell) {
    $('#split').textContent = 'No open bills, so there is nothing to pay for right now.';
    return;
  }
  const q = split(DB.PRICE.ticket);
  $('#split').textContent =
    `Your ticket: ${rm(q.parts.reduce((s, x) => s + x.sen, 0))} for vet bills, starting with ${st.co.name}’s, ${rm(q.platform)} to run PetFinder.my, ${rm(q.qr)} payment fee.`;
}
/** Casts this animal, from any page. */
export function star(a) {
  st.co = a;
  st.why = 'you';
  forgetLink();
  if (location.hash === '#/') {
    castRole();
    refresh();
  } else location.hash = '#/';
}
export function meet(a) {
  const p = a.profile,
    age = p.Age < 24 ? `${p.Age} months` : `${Math.round(p.Age / 12)} years`;
  show(
    el('div', { className: 'hooray' }, el('img', { src: src(a), alt: '' })),
    head(`Meet ${a.name}`),
    a.story ? el('p', { textContent: a.story }) : null,
    el(
      'div',
      { className: 'receipt' },
      line('Age', age),
      line('Sex', p.Gender),
      line('Adult size', p.MaturitySize),
      line('Vaccinated', p.Vaccinated),
      line('Neutered', p.Sterilized),
      line('Vet bill', DB.left(a) ? `${rm(DB.left(a))} to go for ${a.need}` : `paid, ${a.need}`),
    ),
    el('p', { textContent: `${a.name} is a made-up demo animal. On PetFinder.my this button opens the adoption page.` }),
    DB.left(a)
      ? el('button', {
          className: 'btn',
          textContent: `Star with ${a.name}`,
          onclick: () => {
            $('#dlg').close();
            star(a);
          },
        })
      : null,
  );
}

// ---------- the visitor's pet ----------
function chip(s, label, go) {
  const b = el('button', { type: 'button', ariaLabel: label, ariaPressed: 'false', onclick: go }, el('img', { src: s.thumb || src(s), alt: '' }));
  b.dataset.id = s.id;
  return b;
}
function setStar(s) {
  if (st.mine && st.star.id === st.mine.id) st.mine.last = st.star.name;
  st.star = s;
  st.typed = false;
  $('#petname').value = s.name;
  [...$('#samples').children].forEach(b => b.setAttribute('aria-pressed', b.dataset.id === s.id));
  refresh();
}
/** The visitor's own cut-out joins the samples, to check it and to come back to it. */
function useMine(s) {
  s.thumb = scaled(s.cut, 150 / Math.max(s.cut.width, s.cut.height)).toDataURL();
  $('#samples .mine')?.remove();
  st.mine = s;
  $('#filetext').textContent = 'Choose another photo';
  const b = chip(s, 'Use my pet', () => {
    if (st.star.id === s.id) return;
    setStar({ ...s, name: s.last || '' });
    say('Your own pet is back on set.');
  });
  b.className = 'mine';
  $('#samples').prepend(b);
  setStar(s);
}
async function onPhoto(f) {
  if (!f) return;
  const id = ++st.photo,
    live = () => id === st.photo,
    tell = t => {
      if (live()) say(t);
    };
  st.pending = true;
  ready();
  try {
    const r = await analysePhoto(f, tell, $('#mbar'), live);
    if (!live()) return;
    if (!r.ok) return tell(r.reason);
    const name = st.typed || st.star.id === st.mine?.id ? $('#petname').value.trim() : '';
    useMine(pet('me' + Date.now(), r, { name, last: name }));
    tell(
      r.many
        ? 'This photo may show more than one pet. One pet per photo works best.'
        : `Found a ${r.species}. Your photo stayed on this device.${name ? '' : ' Now give them a name.'}`,
    );
    if (!name) $('#petname').focus({ preventScroll: true });
  } catch (e) {
    tell(e.message);
  } finally {
    $('#file').value = '';
    if (live()) {
      st.pending = false;
      ready();
    }
  }
}

// ---------- a language change reloads the page: carry the set over ----------
const SET = 'double-feature-set';
export function keepSet() {
  if (!st.star) return true;
  const lost = st.pending || (st.film && st.unsaved); // neither can be carried over
  const { cut, thumb, ...me } = st.mine || {};
  if (st.mine && st.star.id === me.id) me.last = st.star.name;
  const set = {
    star: st.star.id,
    name: st.star.name,
    quirk: st.quirk,
    genre: st.genre.id,
    co: st.why ? st.co.id : null,
    why: st.why,
    shop: st.shop,
    me: st.mine ? { ...me, src: scaled(cut, Math.min(1, 900 / Math.max(cut.width, cut.height))).toDataURL('image/webp', 0.9) } : null,
  };
  try {
    sessionStorage.setItem(SET, JSON.stringify(set));
    return !lost;
  } catch {
    return !st.mine && !lost;
  }
}
async function restoreSet() {
  let s;
  try {
    s = JSON.parse(sessionStorage.getItem(SET));
    sessionStorage.removeItem(SET);
  } catch {
    return;
  }
  if (!s) return;
  st.quirk = $('#quirk').value = s.quirk;
  st.genre = GENRES.find(g => g.id === s.genre) || st.genre;
  if (s.co && byId(s.co)) {
    st.co = byId(s.co);
    st.why = s.why;
    st.shop = s.shop;
  }
  if (s.me) {
    await hydrate(s.me);
    useMine({ ...s.me, name: s.me.last });
  }
  if (s.star !== s.me?.id) {
    const a = site.cast.stars.find(x => x.id === s.star);
    if (a) setStar({ ...a, name: s.name });
  }
}

// ---------- opening the page ----------
/** query: ?with=<animal> from a shared trailer, ?by=<shop> from a counter poster. */
export function openStudio(query) {
  const q = new URLSearchParams(query),
    by = q.get('by'),
    shopkeeper = by && DB.state().sponsors.find(x => x.id === by),
    theirs = shopkeeper ? queue().filter(x => DB.sponsorOf(x.a)?.id === by) : [],
    helped = (theirs.find(x => x.a.id === q.get('with')) || theirs[0])?.a; // first the animal printed on the poster
  const id = helped?.id || q.get('with'),
    a = id && listed(id),
    open = a && DB.left(a) > 0;
  if (open) {
    st.co = a;
    st.why = helped ? 'shop' : 'link';
    if (helped) st.shop = shopkeeper.name;
  } else if (id || by) st.why = null;
  castRole();
  refresh();
  const next = queue().length ? `${st.co.name} is next in line.` : 'Every open bill is paid.';
  if (!id && !by) return welcome(next);
  if (helped) say(`${shopkeeper.name} sent you. Add your pet’s photo to star with ${a.name}.`);
  else if (shopkeeper) say(`Every bill ${shopkeeper.name} helped with is paid. ${next}`);
  else if (by) say(`This shop’s gift is saved only on the device that made it (demo). ${open ? `${a.name} is waiting for a co-star.` : next}`);
  else if (id)
    say(
      !a
        ? `That animal is no longer listed. ${next}`
        : !open
          ? `Good news: ${a.name}’s bill is paid. ${next}`
          : `${a.name} is waiting for a co-star. Add your pet’s photo to join.`,
    );
}
/** Someone who starred with an animal before hears first how its bill is doing. */
function welcome(next) {
  const L = DB.news()
      .map(x => ({ ...x, a: byId(x.animal) }))
      .filter(x => x.a),
    x = L.find(x => !DB.left(x.a)) || L[0]; // a paid bill first, then the largest sum
  if (!x) return;
  const left = DB.left(x.a),
    more = L.length - 1;
  say(
    (left
      ? `${x.a.name} got ${rm(x.sen)} since your last visit. ${rm(left)} to go.`
      : `Good news: ${x.a.name}’s bill is paid. ${more ? '' : next}`
    ).trim() + (more ? ` And ${more} more of your co-stars got help: see “Now showing”.` : ''),
  );
}
const listed = id => {
  const a = byId(id);
  return a && a.status !== 'review' ? a : null;
};
/** Another tab changed the ledger. */
export function ledgerChanged() {
  if ($('#dlg').open) return;
  const was = st.co;
  castRole();
  if (st.co !== was) refresh({ curtain: st.co.id !== was.id });
}
onClose(() => {
  $('#last').hidden = !st.film;
  if ($('#p-studio').hidden) return;
  if (document.activeElement === document.body) ($('#buy').hidden ? $('#main') : $('#buy')).focus();
  const T = st.trailer,
    was = T ? T.spec.co.id : st.co.id;
  castRole();
  st.playing = st.resume;
  const same = st.co.id === was;
  screen({ curtain: !same, from: same && T ? T.T : 0 });
  if (!same) thumbsSoon();
});

export async function initStudio() {
  st.playing = !calm;
  st.star = site.cast.stars[0];
  $('#samples').append(
    ...site.cast.stars.map(s =>
      chip(s, `Use sample pet ${s.name}`, () => {
        st.photo++;
        st.pending = false;
        ready();
        $('#mbar').hidden = true;
        setStar(s);
        say(`${s.name} is a sample ${s.species}. Your own photo will stay on this device.`);
      }),
    ),
  );
  $('#genres').append(
    ...GENRES.map((g, i) =>
      el(
        'button',
        {
          type: 'button',
          id: 'g-' + g.id,
          ariaPressed: 'false',
          onclick: () => {
            st.genre = g;
            press('#genres', i);
            screen();
          },
        },
        el('canvas'),
        el('span', { textContent: g.name }),
      ),
    ),
  );
  $('#petname').value = st.star.name;
  $('#samples').firstChild.setAttribute('aria-pressed', 'true');
  st.co = null;
  castRole();
  await restoreSet().catch(console.error);
  press('#genres', GENRES.indexOf(st.genre));
  new IntersectionObserver(([e]) => $('.cta').classList.toggle('early', !e.isIntersecting && e.boundingClientRect.top > 0), {
    rootMargin: '0px 0px -45% 0px',
  }).observe($('.arch'));
  let typing;
  $('#petname').oninput = e => {
    st.typed = true;
    st.star = { ...st.star, name: e.target.value.trim() };
    clearTimeout(typing);
    typing = setTimeout(() => {
      const T = st.trailer;
      screen({ from: T ? T.titleAt + (st.playing ? 0 : 2.4) : 0, curtain: false });
      thumbsSoon();
    }, 350);
  };
  $('#quirk').onchange = e => {
    st.quirk = e.target.value;
    refresh();
  };
  $('#file').onchange = e => onPhoto(e.target.files[0]);
  const page = $('#p-studio'),
    over = on => $('#drop').classList.toggle('over', on);
  page.ondragover = e => {
    e.preventDefault();
    over(true);
  };
  page.ondragleave = () => over(false);
  page.ondrop = e => {
    e.preventDefault();
    over(false);
    onPhoto(e.dataTransfer.files[0]);
  };
  $('#play').onclick = () => {
    const T = st.trailer;
    if (T.playing) pause();
    else run(T.T >= T.dur - 0.1 ? 0 : T.T);
  };
  $('#sound').onclick = e => {
    st.sound = !st.sound;
    e.target.textContent = st.sound ? 'Turn sound off' : 'Turn sound on';
    if (st.sound) run(0);
    else if (st.trailer.playing) run(st.trailer.T);
  };
  $('#seek').onkeydown = e => {
    const d = { ArrowLeft: -1, ArrowDown: -1, ArrowRight: 1, ArrowUp: 1, PageDown: -5, PageUp: 5 }[e.key],
      T = st.trailer;
    if (!d) return;
    e.preventDefault();
    pause();
    T.frame(Math.min(T.dur, Math.max(0, T.T + d)));
  };
  $('#last').onclick = () => wrap(...st.film);
  $('#poster').onclick = posterNow;
  $('#seek').oninput = e => {
    const v = e.target.value;
    pause();
    st.trailer.frame((v / 1000) * st.trailer.dur);
  };
  $('#buy').onclick = () => {
    if (DB.pass()) film(false);
    else if ((DB.refresh(), DB.left(st.co))) checkout();
    else ledgerChanged();
  };
  $('#again').onclick = checkout;
  $('#free').onclick = () => film(true);
  $('#recast').onclick = () => {
    castRole(true);
    refresh();
    say(`${st.co.name} takes the part.`);
  };
  $('#meet').onclick = () => meet(st.co);
  document.addEventListener('visibilitychange', () => {
    if (document.hidden && st.sound && !isFilming()) pause();
  });
}
