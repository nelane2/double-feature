// Small helpers for building the page.
export const $ = s => document.querySelector(s);
export const calm = matchMedia('(prefers-reduced-motion: reduce)').matches;
/** An amount never breaks across two lines. */
export const solid = t => (typeof t === 'string' ? t.replace(/RM (?=\d)/g, 'RM\u00a0') : t);
/** el('p', { textContent: 'Hi', ariaLabel: '…' }, child, …). Empty children are skipped. */
export const el = (tag, props = {}, ...kids) => {
  if (props.textContent) props = { ...props, textContent: solid(props.textContent) };
  const n = Object.assign(document.createElement(tag), props);
  for (const [k, v] of Object.entries(props))
    if (k.startsWith('aria') || k === 'style') {
      n.removeAttribute(k);
      n.setAttribute(
        k.replace(/^aria([A-Z])/, (_, c) => 'aria-' + c.toLowerCase()),
        v,
      );
    }
  n.append(...kids.filter(k => k != null).map(solid));
  return n;
};
/** Text a person typed or a name: the Malay layer must leave it alone ("Brown" is a dog here, not a colour). */
export const own = n => {
  n.dataset.en = '';
  return n;
};
export const press = (box, i) => [...$(box).children].forEach((b, k) => b.setAttribute('aria-pressed', k === i));
export const say = t => {
  $('#status').textContent = solid(t);
};
export const scaled = (cut, k) => {
  const c = el('canvas', { width: Math.round(cut.width * k), height: Math.round(cut.height * k) });
  c.getContext('2d').drawImage(cut, 0, 0, c.width, c.height);
  return c;
};
export const toFile = (blob, name) => {
  const a = el('a', { href: URL.createObjectURL(blob), download: name });
  document.body.append(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(a.href), 6e4);
};
