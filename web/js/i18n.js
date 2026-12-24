// Language layer. The page is written in English; in Malay every visible string is looked up in ms.js as it appears.
// A string without a translation stays English, so a missing line can never break the page. tests/malay.mjs walks the whole site and fails on any miss.
const KEY = 'double-feature-lang';
let D = null;
export const misses = new Set();
const stored = () => {
  try {
    return localStorage.getItem(KEY);
  } catch {
    return null;
  }
};
const asked = new URLSearchParams(location.search).get('lang'); // works even where the browser blocks storage
export const lang = (asked || stored() || (navigator.language || '').toLowerCase().slice(0, 2)) === 'ms' ? 'ms' : 'en';
/** Translates one whole string: exact match first, then patterns whose captured parts may be translated too. */
export function tr(s) {
  if (!D || !s) return s;
  const k = s.trim().replace(/\s+/g, ' '),
    put = t => s.replace(s.trim(), () => t.replace(/RM (?=\d)/g, 'RM\u00a0'));
  if (!k) return s;
  if (Object.hasOwn(D.exact, k)) return put(D.exact[k]);
  for (const [re, f] of D.patterns) {
    const m = k.match(re);
    if (m) return put(f(...m.slice(1)));
  }
  return s;
}
/** Title, tagline and lines of a movie in the current language. */
export const words = (genre, quirk, star, co) => {
  const w = genre.words(quirk, star, co),
    t = D?.movies[genre.id]?.[quirk]?.(star.name, co.name, star.species);
  return t ? { ...w, title: t[0], tagline: t[1], lines: t[2] } : w;
};
const ATTR = ['aria-label', 'placeholder', 'alt', 'aria-valuetext', 'title'],
  skip = n => n.closest?.('[data-en],script,style,noscript');
function node(n) {
  if (n.nodeType === 3) {
    if (!n.parentElement || skip(n.parentElement)) return;
    const t = tr(n.data);
    if (t !== n.data) {
      made.add(t.trim());
      n.data = t;
    } else if (/[a-z]{4}/i.test(t) && !made.has(t.trim())) misses.add(t.trim());
    return;
  }
  if (n.nodeType !== 1 || skip(n)) return;
  if (n.tagName === 'OPTION' && !n.hasAttribute('value')) n.value = n.text; // the model needs the English value
  for (const a of ATTR)
    if (n.hasAttribute(a)) {
      const v = n.getAttribute(a),
        t = tr(v);
      if (t !== v) n.setAttribute(a, t);
    }
  for (const c of n.childNodes) node(c);
}
const made = new Set();
/** keep() runs before the reload and returns false if the visitor's set cannot be carried over. */
export async function start(keep = () => true, leave = () => {}) {
  const b = document.getElementById('lang');
  const [name, short] = lang === 'ms' ? ['English', 'EN'] : ['Bahasa Melayu', 'BM'];
  b.setAttribute('aria-label', name);
  b.innerHTML = `<span class="long">${name}</span><span class="short">${short}</span>`;
  b.lang = lang === 'ms' ? 'en' : 'ms';
  b.dataset.en = '';
  b.onclick = () => {
    const to = lang === 'ms' ? 'en' : 'ms';
    if (
      !keep() &&
      !confirm(
        tr('The page reloads in the other language. A photo that is still being checked and a trailer you have not saved will be lost. Go on?'),
      )
    )
      return;
    leave();
    try {
      localStorage.setItem(KEY, to);
    } catch {
      location.search = '?lang=' + to;
      return;
    }
    if (location.search) location.href = location.pathname + location.hash;
    else location.reload();
  };
  if (lang !== 'ms') return;
  D = (await import('./ms.js')).default;
  document.documentElement.lang = 'ms';
  const all = [document.body, document.querySelector('title')].filter(Boolean);
  all.forEach(node);
  new MutationObserver(L => {
    for (const m of L)
      if (m.type === 'childList') m.addedNodes.forEach(node);
      else node(m.target);
  }).observe(document.documentElement, { subtree: true, childList: true, characterData: true, attributes: true, attributeFilter: ATTR });
}
