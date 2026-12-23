// Small helpers every screen uses. Only reading the sim's state, never changing it.
import { portraitImg } from './portrait.js';
import { worth as power } from '../dynasty/kit.js';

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

// The overall Rating (Brian's note 11): the battle's own strength estimate for this person
// (power, the number the bots use), divided by data.ui.rating.per and rounded. Only from what is
// revealed: null with the reason until the class is chosen and every stat is known.
export function rating(data, s, p) {
  if (!p.discipline) return { value: null, why: 'No class yet (chosen at 16)' };
  if (!p.revealed?.all) return { value: null, why: 'Not every stat is known yet' };
  return { value: Math.max(1, Math.round(power(data, p, s) / data.ui.rating.per)), why: '' };
}

// A small framed portrait (lineup, next-up board, options); the name sits beside it.
export function chip(C, p, { hide = false } = {}) {
  const gs = giftsShown(p, hide);
  return `<span class="chip" data-id="${esc(p.id)}">${portraitImg(C, p, giftColors(C, gs), [], { small: true })}</span>`;
}

// The small round button beside a row or an option that opens that person's character card
// (the row or option itself stays the pick). The character sheet listens for data-person.
export const infoBtn = (p) => `<button class="who-info" type="button" data-person="${esc(p.id)}" aria-label="${esc(p.name)}: character card"><span aria-hidden="true">i</span></button>`;
