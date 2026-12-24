// The dialog: checkout, thank-you, filming.
import { $, el, say, toFile } from './dom.js';
import { Trailer, poster, savedPoster, curtainStill, loadFonts, qr } from './engine.js';
import * as DB from './store.js';
import { tr } from './i18n.js';
import { st, spec, hydrate, queue, src, byId } from './shared.js';
const { rm } = DB,
  dlg = $('#dlg'),
  body = $('#dlgb'),
  foot = $('#dlgf');
let take = 0,
  filming = null,
  closed = () => {}; // take: number of the current filming, so a cancelled one can never come back

export const head = t => el('h2', { id: 'dlgh', tabIndex: -1, textContent: t });
export const line = (a, b) => el('div', {}, el('span', { textContent: a }), el('span', { textContent: b }));
export const isFilming = () => !!filming;
/** The last node goes below the scrolling part if it carries the class `foot`. */
export function show(...n) {
  const nodes = n.filter(Boolean),
    pinned = nodes.at(-1)?.classList.contains('foot') ? [nodes.pop()] : [];
  body.replaceChildren(...nodes);
  foot.replaceChildren(...pinned);
  if (!dlg.open) {
    st.resume = st.playing;
    st.trailer?.stop();
    dlg.showModal();
  }
  body.scrollTop = 0;
  $('#dlgh').focus();
}
/** f runs each time the dialog has closed. */
export const onClose = f => {
  closed = f;
};
$('#dlgx').onclick = () => dlg.close();
dlg.addEventListener('close', () => {
  take++;
  if (filming) {
    filming.stop();
    filming = null;
    say(DB.pass() ? 'Filming stopped. Your ticket still works.' : 'Filming stopped.');
  }
  body.replaceChildren();
  foot.replaceChildren();
  closed();
});

const others = () =>
  queue()
    .map(x => x.a)
    .filter(a => a.id !== st.co.id);
export const split = total => DB.quote(total, st.co, others());
const receipt = q => [
  ...q.parts.map(p => line(`${p.animal.name}: ${p.animal.need}`, rm(p.sen))),
  line('Running PetFinder.my', rm(q.platform)),
  line('QR payment fee', rm(q.qr)),
];

export async function checkout() {
  const { co, star } = st;
  try {
    await Promise.all([hydrate(star), hydrate(co)]); // a recast a moment ago may still be loading its picture
  } catch (e) {
    return say(e.message);
  }
  if (st.co !== co || st.star !== star) return;
  const sp = DB.sponsorOf(co),
    code = el('canvas', { width: 300, height: 300, role: 'img', ariaLabel: 'Demo QR code' });
  qr(code.getContext('2d'), 'DEMO ONLY. This is not a payment code.', 0, 0, 300);
  const finish = DB.finishTotal(co),
    tiers = [
      [990, 'one ticket'],
      [2500, 'more for vet bills'],
    ].filter(([t]) => t < finish || t === 990);
  if (finish > 990) tiers.push([finish, `pays the rest of ${co.name}’s bill`]);
  let total = 990;
  const box = el('div', { className: 'receipt' });
  const pay = () => {
      DB.refresh();
      if (!DB.left(co)) return dlg.close(); // paid or removed in another tab meanwhile: the studio recasts and says so
      paid(DB.buyTicket(total, co, others(), st.star.name || 'A pet'), co);
    },
    go = el('button', { className: 'btn big foot', onclick: pay });
  const extra = curtainStill(spec(false), 400);
  extra.setAttribute('role', 'img');
  extra.setAttribute('aria-label', 'Both pets bow on a stage');
  const draw = () => {
    box.replaceChildren(...receipt(split(total)), line('Total', rm(total)));
    go.textContent = `Simulate paying ${rm(total)}`;
  };
  draw();
  show(
    head('Your ticket'),
    el(
      'div',
      { className: 'extra' },
      extra,
      el(
        'div',
        {},
        el(
          'p',
          {},
          el('b', { textContent: 'Only with a ticket: the curtain call.' }),
          ' ',
          el('span', { textContent: `An extra scene where ${st.star.name || 'your pet'} and ${co.name} take a bow.` }),
        ),
        el('p', { textContent: 'Plus HD video of all four movies for 24 hours, no advert at the end, and every poster.' }),
      ),
    ),
    sp ? el('p', {}, el('b', { textContent: `${sp.name} already gave ${rm(sp.gift * 100)}. ` }), `${rm(DB.left(co))} to go for ${co.name}.`) : null,
    el(
      'fieldset',
      { className: 'tiers' },
      el('legend', { textContent: 'Choose an amount' }),
      ...tiers.map(([t, d], i) =>
        el(
          'label',
          {},
          el('input', {
            type: 'radio',
            name: 'tier',
            checked: !i,
            onchange: () => {
              total = t;
              draw();
            },
          }),
          el('span', {}, el('b', { textContent: rm(t) }), ' ' + d),
        ),
      ),
    ),
    box,
    el(
      'div',
      { className: 'pay' },
      code,
      el('p', { textContent: 'A real launch shows a DuitNow QR here. This one only contains the words “demo only”.' }),
    ),
    go,
  );
}

function paid(q, co) {
  const s = spec(false),
    done = q.parts.map(p => p.animal).find(a => DB.left(a) === 0),
    seconds = Math.round(new Trailer(document.createElement('canvas'), s, 96).dur);
  show(
    done ? el('div', { className: 'hooray' }, el('img', { src: src(done), alt: '' }), el('span', { textContent: 'Paid in full' })) : null,
    head(done ? `You finished ${done.name}’s vet bill` : `${s.star.name} just helped ${co.name}`),
    el('div', { className: 'receipt' }, line('Ticket', q.id), ...receipt(q), line('Simulated, no money moved', rm(q.total))),
    el('p', {
      textContent: `Filming takes ${seconds} seconds because it happens live on your device. Your ticket works until tomorrow, for all four movies.`,
    }),
    el(
      'div',
      { className: 'row' },
      el('button', { className: 'btn big', textContent: 'Film the HD trailer', onclick: () => film(false) }),
      el('button', { className: 'btn ghost', textContent: 'Save the poster', onclick: () => savePoster(s) }),
    ),
  );
}

const slug = s =>
  s.words.title
    .toLowerCase()
    .replace(/[^\p{L}\p{N}\p{M}]+/gu, '-')
    .replace(/^-|-$/g, '') || 'trailer';
/** The poster of the chosen movie, for ticket holders. */
export async function posterNow() {
  try {
    await Promise.all([hydrate(st.star), hydrate(st.co)]);
    await savePoster(spec(false));
  } catch (e) {
    say(e.message);
  }
}
async function savePoster(s) {
  await loadFonts(s.genre);
  savedPoster(s).toBlob(b => toFile(b, slug(s) + '-poster.png'), 'image/png');
}
const startSound = ctx =>
  Promise.race([
    ctx.resume(),
    new Promise((_, no) => setTimeout(() => no(new Error('This browser did not start the sound. Please press “Film again”.')), 4000)),
  ]);

/** Films in real time. free: 720p with the sponsor card; otherwise 1080p for ticket holders. */
export async function film(free) {
  const id = ++take,
    live = () => id === take,
    ctx = new AudioContext(),
    screen = el('canvas', { role: 'img', ariaLabel: 'The trailer being filmed' }),
    bar = el('progress', { max: 1, value: 0, ariaLabel: 'Filming' });
  show(
    head('Filming'),
    el('div', { className: 'film' }, screen, bar),
    el('p', { role: 'status', textContent: 'Rolling. Keep this tab open until the end.' }),
  );
  let s = null;
  try {
    await Promise.all([hydrate(st.star), hydrate(st.co)]);
    s = spec(free);
    if (!live()) return;
    await startSound(ctx);
    await loadFonts(s.genre);
    if (!live()) return;
    const T = (filming = new Trailer(screen, s, free ? 1280 : 1920)),
      video = await T.record(ctx, v => {
        bar.value = v;
      });
    if (!live()) return;
    filming = null;
    DB.filmed(s.co.id, { free, title: s.words.title });
    st.film = [s, video, free];
    st.unsaved = true;
    wrap(...st.film);
  } catch (e) {
    if (!live()) return;
    filming = null;
    show(
      head('The camera stopped'),
      el('p', { textContent: e.message }),
      el(
        'div',
        { className: 'row' },
        el('button', { className: 'btn', textContent: 'Film again', onclick: () => film(free) }),
        !free && s ? el('button', { className: 'btn ghost', textContent: 'Save the poster instead', onclick: () => savePoster(s) }) : null,
      ),
    );
  } finally {
    ctx.close();
  }
}
/** Shows a finished trailer. It stays in st.film, so closing this window does not lose it. */
export function wrap(s, { blob, ext }, free) {
  const name = `${slug(s)}.${ext}`,
    f = new File([blob], name, { type: blob.type }),
    url = URL.createObjectURL(blob),
    co = byId(s.co.id), // the animal in this film, not whoever is cast now
    need = co && !DB.pass() ? DB.left(co) : 0;
  const text = tr(`${s.words.title}. Co-starring ${s.co.name}, who needs help with a vet bill (demo): ${s.link}`);
  dlg.addEventListener('close', () => URL.revokeObjectURL(url), { once: true });
  const kept = () => {
    st.unsaved = false;
  };
  const share = navigator.canShare?.({ files: [f] })
    ? el('button', {
        className: 'btn',
        textContent: 'Share',
        onclick: () => navigator.share({ files: [f], title: s.words.title, text }).then(kept, () => {}),
      })
    : null;
  const copy = el('button', {
    className: 'btn ghost',
    textContent: 'Copy the link',
    onclick: () =>
      navigator.clipboard.writeText(text).then(
        () => {
          copy.textContent = 'Copied';
        },
        () => {
          copy.textContent = s.link;
        },
      ),
  });
  const buy = () => {
    if (st.co.id !== co.id) {
      st.co = co;
      st.why = 'you';
    }
    checkout();
  };
  show(
    head('That’s a wrap'),
    el(
      'div',
      { className: 'film' },
      el('video', {
        src: url,
        controls: true,
        playsInline: true,
        poster: poster(s, 960).toDataURL('image/jpeg', 0.85),
        ariaLabel: `Your trailer: ${s.words.title}`,
      }),
    ),
    el(
      'div',
      { className: 'row' },
      el('button', {
        className: 'btn big',
        textContent: `Save video (${(blob.size / 1e6).toFixed(1)} MB)`,
        onclick: () => (kept(), toFile(blob, name)),
      }),
      share,
      copy,
      free ? null : el('button', { className: 'btn ghost', textContent: 'Save the poster', onclick: () => savePoster(s) }),
    ),
    ext === 'webm'
      ? el('p', { className: 'fine', textContent: 'This browser records WebM. Some apps only accept MP4: Chrome, Edge and Safari record that.' })
      : null,
    free && need
      ? el(
          'div',
          { className: 'offer' },
          el(
            'p',
            {},
            el('b', { textContent: `Like it? ${s.co.name} still needs ${rm(need)}. ` }),
            'A ticket adds the curtain call scene, HD, all posters, and no advert at the end.',
          ),
          el('button', { className: 'btn gold', textContent: 'Get it in HD for RM 9.90', onclick: buy }),
        )
      : null,
  );
}
