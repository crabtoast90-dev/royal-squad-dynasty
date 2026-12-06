// Shared helpers for the C0 look mockups (look-table.js, look-frame.js, look-glass.js).
import { portraitFile, shieldSvg } from './portrait.js';

export const BASE = import.meta.env?.BASE_URL ?? '/';
// A full URL for a file in public/: a relative url() inside a CSS variable would resolve against
// the stylesheet's folder, not the page.
export const asset = (path) => new URL(`${BASE}${path}`, document.baseURI).href;

export const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];

// Everything a mockup shows, read from the sim state and content (no wording of our own).
export function lookData(data, s, card) {
  const C = data.content;
  const p = card.subject ? s.people.find((x) => x.id === card.subject) : null;
  const house = p ? C.HOUSES[p.house] : null;
  const giftShown = p && (p.revealed.gift || card.type === 'giftwakes');
  const gifts = giftShown ? p.genes.expressed.map((g) => ({ key: g, ...C.DOMAINS[g] })) : [];
  const parents = p ? p.parents.map((id) => s.people.find((x) => x.id === id)).filter(Boolean) : [];
  return {
    C, p, card,
    title: card.title,
    name: p?.name ?? '',
    age: p?.age ?? '',
    house: house?.name ?? '',
    houseColor: house?.color ?? 'var(--color-line)',
    parents: parents.map((x) => ({ name: x.name, gift: C.DOMAINS[x.genes.expressed[0]].name })),
    gifts,
    giftColors: gifts.map((g) => g.hairColor),
    revealLabel: C.MILESTONES[card.type]?.reveal ?? '',
    pickLabel: C.MILESTONES[card.type]?.pick ?? 'Choose',
    options: card.options.map((o) => ({ label: o.label, text: o.text, tags: (o.tags ?? []).map((t) => C.CLASS_TAGS[t]?.name ?? t) })),
    year: s.year,
    years: s.years,
  };
}

// The gift's color(s) as CSS variables on the mockup's root, so frames, glows and seals follow it.
export function giftVars(d) {
  const [a, b] = d.giftColors;
  return a ? `--gift:${a};--gift2:${b ?? a};` : '--gift:var(--color-line);--gift2:var(--color-line);';
}

export function parentsLine(d) {
  return d.parents.length ? `Child of ${d.parents.map((x) => `${esc(x.name)} (${esc(x.gift)})`).join(' and ')}` : '';
}

export const shield = (d) => shieldSvg(d.houseColor);

// The real portrait, at the larger size made for these mockups (public/look/portraits).
// data-frame carries the gift color(s), the same contract as the sample card's frame.
export function lookPortrait(d, cls = '') {
  if (!d.p) return '';
  const file = portraitFile(d.C, d.p);
  return `<div class="look-portrait ${cls}" data-frame="${d.giftColors.join(' ') || 'none'}"><img class="look-portrait-img" src="${BASE}look/portraits/${file}.webp" alt="Portrait of ${esc(d.name)}" width="560" height="818"></div>`;
}

export const STAND_IN = '<span class="look-flag">Stand-in portrait</span>';

export function pickedText(d, i) {
  return `Picked: <b>${esc(d.options[i].label)}</b>. The sample ends here; the full year comes in the next build.`;
}

