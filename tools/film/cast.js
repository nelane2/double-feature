// The cast of the film: real photos go through the site's own models, exactly as on the site.
import * as ML from '/js/model.js';
import { Trailer, loadFonts } from '/js/engine.js';
import { words } from '/js/i18n.js';
import { GENRES, hydrate, pet } from '/js/shared.js';
export const HOME = 'https://double-feature-pets.pages.dev/';
const STARS = { miko: ['Bengal_85', 'Miko'], momo: ['shiba_inu_9', 'Momo'], cloud: ['samoyed_2', 'Cloud'], abu: ['British_Shorthair_27', 'Abu'], roti: ['pug_202', 'Roti'] };
export const cast = {}, photos = {};
export async function loadCast() {
  const c = await (await fetch('/cast.json')).json();
  for (const a of [...c.animals, ...c.stars]) cast[a.id] = await hydrate(a);
  for (const [id, [file, name]] of Object.entries(STARS)) {
    const b = await (await fetch(`/photos/${file}.jpg`)).blob(), photo = await ML.readPhoto(b), r = await ML.analyse(photo);
    if (!r.ok) throw Error(id + ': ' + r.reason);
    photos[id] = photo;
    cast[id] = pet(id, r, { name });
  }
  for (const g of GENRES) await loadFonts(g);
}
const BULU = { name: 'Kedai Bulu', line: 'Pet food and grooming', bg: '#cfe8f2', ink: '#12303c', gift: 50 };
/** genre: 0 monster, 1 space, 2 noir, 3 weepie */
export function movie(genre, star, co = 'arang', height = 960, quirk = 'hungry', more = {}) {
  const G = GENRES[genre], a = cast[star], b = { ...cast[co], bill: cast[co].bill / 100, raised: 67.5 };
  const cv = document.createElement('canvas');
  return new Trailer(cv, { genre: G, star: a, co: b, words: words(G, quirk, a, b), link: `${HOME}a/${co}/`, demo: true, credit: true, quirk, sponsor: BULU, open: false, ticket: null, ...more }, height);
}
