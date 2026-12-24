// Start-up and routing. Each page lives in its own module.
import { $, say } from './dom.js';
import * as DB from './store.js';
import { loadWait } from './casting.js';
import { start as language } from './i18n.js';
import { site, st } from './shared.js';
import { initStudio, openStudio, keepSet, ledgerChanged } from './studio.js';
import { showing } from './showing.js';
import { rescuers, review, keepListing, restoreListing } from './rescuers.js';
import { sponsors, gift, setGift } from './sponsors.js';
import { how } from './how.js';

const PAGES = {
  '': ['studio', openStudio],
  showing: ['showing', showing],
  rescuers: ['rescuers', rescuers],
  sponsors: ['sponsors', sponsors],
  how: ['how', how],
};
/** Back and Forward return to where the visitor was on that page; a link starts at the top. */
const spots = {};
let here = history.state?.at ?? 0;
function scrollSpot() {
  spots[here] = scrollY;
  const seen = history.state?.at;
  here = seen ?? Date.now();
  if (seen === undefined) history.replaceState({ at: here }, '');
  return () => scrollTo(0, spots[here] || 0);
}
/** #/page?query. first: the page is loading, so focus and scroll stay where the browser put them. */
function route(first) {
  if (!first && !/^#\/|^$/.test(location.hash)) return;
  const [, path = '', query = ''] = location.hash.match(/^#\/([^?]*)\??(.*)$/) || [],
    key = Object.hasOwn(PAGES, path) ? path : '',
    [page, open] = PAGES[key],
    settle = first ? null : scrollSpot();
  for (const [name] of Object.values(PAGES)) $('#p-' + name).hidden = name !== page;
  document.querySelectorAll('nav a').forEach(a => {
    const on = a.getAttribute('href') === '#/' + key;
    if (!on) return a.removeAttribute('aria-current');
    a.setAttribute('aria-current', 'page');
    a.scrollIntoView({ block: 'nearest', inline: 'center' });
    document.title = key ? `${a.textContent} | Double Feature` : 'Double Feature: your pet’s movie trailer helps a rescue';
  });
  if ($('#dlg').open) $('#dlg').close();
  if (key) st.trailer?.stop();
  open(query);
  if (!first) {
    settle();
    $('#main').focus({ preventScroll: true });
  }
}
function resetButton() {
  const b = $('#reset');
  let sure = false,
    asked = 0;
  b.onclick = () => {
    if (sure && Date.now() - asked < 600) return; // the second half of a double click is not a yes
    if (!sure) {
      sure = true;
      asked = Date.now();
      b.textContent = 'Delete my demo tickets and listings?';
      setTimeout(() => {
        if (sure) b.textContent = 'Reset the demo';
        sure = false;
      }, 5000);
      return;
    }
    sure = false;
    DB.reset(site.cast);
    st.why = null;
    b.textContent = 'Demo reset';
  };
}
// ---------- a language change reloads the page: carry the two forms over ----------
const FORMS = 'double-feature-forms',
  fields = () => [...document.querySelectorAll('#rform :is(input, select):not([type=file]), #sform :is(input, select)')],
  get = f => (f.type === 'checkbox' ? f.checked : f.value);
function keepAll() {
  let ok = true;
  try {
    sessionStorage.setItem(FORMS, JSON.stringify({ ...Object.fromEntries(fields().map(f => [f.id, get(f)])), gift: gift() }));
  } catch {
    ok = fields().every(f => !f.matches('input:not([type=checkbox])') || f.value === f.defaultValue);
  }
  return [ok, keepSet(), keepListing()].every(Boolean);
}
async function restoreForms() {
  let v;
  try {
    v = JSON.parse(sessionStorage.getItem(FORMS));
    sessionStorage.removeItem(FORMS);
  } catch {
    return;
  }
  if (!v) return;
  if (v.gift) setGift(v.gift);
  for (const f of fields())
    if (f.id in v) {
      if (f.type === 'checkbox') f.checked = v[f.id];
      else f.value = v[f.id];
    }
  await restoreListing();
}
async function main() {
  await language(keepAll, () => {
    st.unsaved = false; // already asked
  });
  $('.skip').onclick = e => {
    e.preventDefault();
    $('#main').focus();
    $('#main').scrollIntoView();
  };
  const json = u => fetch(u).then(r => r.json());
  [site.cast, site.metrics] = await Promise.all([json('cast.json'), json('models/metrics.json'), loadWait()]);
  DB.init(site.cast);
  DB.onSave(ok => {
    $('#nosave').hidden = ok;
  });
  resetButton();
  await initStudio();
  await restoreForms().catch(console.error);
  DB.onOtherTab(() => {
    if (!$('#p-studio').hidden) ledgerChanged();
    else if (!$('#p-showing').hidden) showing();
    else if (!$('#p-rescuers').hidden) review();
  });
  addEventListener('hashchange', () => route());
  history.scrollRestoration = 'manual';
  if (!history.state?.at) history.replaceState({ at: (here = Date.now()) }, '');
  addEventListener('pagehide', () => {
    history.scrollRestoration = 'auto'; // a reload is the browser's business
    keepAll(); // and it keeps the pet, the movie and the forms
  });
  addEventListener('pageshow', e => {
    if (e.persisted) history.scrollRestoration = 'manual';
  });
  addEventListener('beforeunload', e => {
    if (st.film && st.unsaved) e.preventDefault(); // the browser asks before a trailer nobody saved is lost
  });
  route(true);
  if ($('#file').files[0]) $('#file').dispatchEvent(new Event('change')); // chosen while the page was still loading
}
main()
  .then(() => {
    document.documentElement.dataset.ready = '1';
  })
  .catch(e => {
    console.error(e);
    say('The studio could not start. Please reload the page.');
  });
