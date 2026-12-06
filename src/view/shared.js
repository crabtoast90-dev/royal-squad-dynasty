// Small helpers every screen uses. Only reading the sim's state, never changing it.
import { portraitImg } from './portrait.js';

export const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
export const person = (s, id) => s.people.find((x) => x.id === id);
export const pct = (x) => `${Math.round(x * 100)}%`;

// The gift colors to show for someone: none until the sim has revealed the gift.
// hide: the gift wakes card on screen is about this person and its reveal has not played yet.
export function giftsShown(p, hide = false) {
  if (!p || hide || !p.revealed?.gift) return [];
  return p.genes.expressed;
}
export const giftColors = (C, gifts) => gifts.map((g) => C.DOMAINS[g].hairColor);
export const giftNames = (C, gifts) => gifts.map((g) => esc(C.DOMAINS[g].name));
export const grade = (C, n) => C.GRADES[n] ?? '?';

// A small framed portrait (lineup, next-up board, options); the name sits beside it.
export function chip(C, p, { hide = false } = {}) {
  const gs = giftsShown(p, hide);
  return `<span class="chip" data-id="${esc(p.id)}">${portraitImg(C, p, giftColors(C, gs), [], { small: true })}</span>`;
}
