// What every page needs: the cast, the open listings and the state of the studio.
import * as DB from './store.js';
import * as ML from './model.js';
import { rank } from './casting.js';
import { words, tr } from './i18n.js';
import kaiju from './genres/kaiju.js';
import space from './genres/space.js';
import noir from './genres/noir.js';
import romance from './genres/romance.js';

export const GENRES = [kaiju, space, noir, romance];
export const site = { cast: null, metrics: null }; // cast.json and models/metrics.json, loaded once by app.js
export const all = () => [...site.cast.animals, ...DB.state().extra];
export const queue = () => rank(all()); // open bills, first in line first
export const byId = id => all().find(a => a.id === id);
export const src = a => a.src || `img/${a.id}.webp`;
/** Address for sharing. Demo animals have a small page of their own (tools/share_pages.mjs), so chat apps can show a picture; other listings open the studio directly. */
export const link = co =>
  new URL(site.cast.animals.some(a => a.id === co.id) ? `a/${co.id}/` : `#/?with=${co.id}`, location.origin + location.pathname).href;

/** Loads the cut-out canvas once. */
export async function hydrate(a) {
  if (a.cut) return a;
  const r = await fetch(src(a));
  if (!r.ok) throw Error('A picture could not be loaded. Please reload the page.');
  const i = await createImageBitmap(await r.blob()),
    c = document.createElement('canvas');
  c.width = i.width;
  c.height = i.height;
  c.getContext('2d').drawImage(i, 0, 0);
  a.cut = c;
  return a;
}
const shape = ({ cutBottom, cutL, cutR, head }) => ({ cutBottom, cutL, cutR, head });
/** What the movie engine needs to know about a rescue. */
export const role = a => ({
  id: a.id,
  name: a.name,
  species: a.species,
  cut: a.cut,
  ...shape(a),
  bill: a.bill / 100,
  raised: DB.raised(a.id) / 100,
  need: a.need,
});

// ---------- the studio's state ----------
// pending: a photo is being analysed, so nothing can be filmed yet. film: the last finished trailer; unsaved: it was neither saved nor shared.
// why: how the co-star got the part (null = our rule, 'you', 'recast', 'link', 'shop'). Any choice stays until that bill is paid.
export const st = {
  star: null,
  genre: kaiju,
  quirk: 'hungry',
  co: null,
  why: null,
  shop: '',
  trailer: null,
  sound: false,
  playing: false,
  photo: 0,
  pending: false,
  mine: null,
  film: null,
  unsaved: false,
};
/** Is this one of our demo pictures? Those must name their source wherever they leave the site. */
export const fromDemo = a => !!a.demo || [...site.cast.animals, ...site.cast.stars].some(x => x.id === a.id);
export const spec = (free = true) => {
  const co = role(st.co),
    star = { ...st.star, name: st.star.name || tr('Your pet') };
  const p = DB.pass(),
    sponsor = free ? DB.sponsorOf(st.co) : null;
  return {
    genre: st.genre,
    star,
    co,
    words: words(st.genre, st.quirk, star, co),
    link: link(st.co),
    demo: true,
    credit: [st.co, st.star].some(fromDemo),
    quirk: st.quirk,
    sponsor,
    open: free && !sponsor,
    ticket: !free && p ? { paid: DB.rm(p.sen), name: p.name } : null,
  };
};
/** A result of ML.analyse, ready to be stored as a pet. */
export const pet = (id, r, more) => ({ id, species: r.species, cut: r.cut, ...shape(r), ...more });

/** Loads the model if needed (visible bar, few announcements), then analyses the photo. */
export async function analysePhoto(file, tell, bar, live) {
  tell('Opening the photo…');
  const photo = await ML.readPhoto(file);
  let told = false;
  try {
    await ML.load((mb, total) => {
      if (!live()) return; // another photo or a sample pet was chosen meanwhile
      if (!told) {
        told = true;
        tell('Loading the photo model. This happens once.');
      }
      bar.hidden = false;
      bar.firstChild.value = mb / total;
      bar.lastChild.textContent = `${Math.min(mb, total).toFixed(0)} of ${total.toFixed(0)} MB`;
    });
  } finally {
    if (live()) bar.hidden = true;
  }
  tell('Finding your pet…');
  await new Promise(r => setTimeout(r, 30));
  return ML.analyse(photo);
}
