// Turns an element's children into new HTML by changing only what differs, so a day passing never eats a click, a scroll or an animation.
export function morph(root, html) { const t = document.createElement('template'); t.innerHTML = html; kids(root, t.content); }
const same = (a, b) => a.nodeType === b.nodeType && a.nodeName === b.nodeName && (a.nodeType !== 1 || (a.getAttribute('data-key') === b.getAttribute('data-key')));
function kids(a, b) {
  let x = a.firstChild;
  for (const y of [...b.childNodes]) {
    if (x && !same(x, y)) { const k = y.nodeType === 1 && y.getAttribute('data-key'); let z = null; if (k) for (z = x; z; z = z.nextSibling) if (same(z, y)) break; if (z) a.insertBefore(z, x), (x = z); }
    if (x && same(x, y)) { if (x.nodeType === 1) { attrs(x, y); kids(x, y); } else if (x.nodeValue !== y.nodeValue) x.nodeValue = y.nodeValue; x = x.nextSibling; } else a.insertBefore(y, x);
  }
  while (x) { const n = x.nextSibling; x.remove(); x = n; }
}
function attrs(a, b) { for (const { name, value } of [...b.attributes]) if (a.getAttribute(name) !== value) a.setAttribute(name, value); for (const { name } of [...a.attributes]) if (!b.hasAttribute(name)) a.removeAttribute(name); }
