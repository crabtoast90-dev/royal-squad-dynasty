// Small helpers every screen uses. Only reading the sim's state, never changing it.
import { portraitImg } from './portrait.js';
import { worth as power } from '../dynasty/kit.js';
import { RARITY } from '../combat/depth.js';
import { statLetter, letter } from '../dynasty/people.js';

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
  const value = Math.max(1, Math.round(power(data, p, s) / data.ui.rating.per));
  return { value: data.real ? letter(data.ui.letters.rating, value) : value, why: '' };
}
// The Rating as a big letter, for a growth card (eight-year era). A child has none until a class at 16.
export function ratingBadge(data, s, p) {
  const r = rating(data, s, p);
  return `<div class="v-rating"><b>${r.value ?? '?'}</b><span>Rating${r.value ? '' : `<i>${p.discipline ? 'Not every stat is known yet' : p.age < 16 ? 'Set by their class at 16' : 'Set by the class you pick'}</i>`}</span></div>`;
}
// A stat in this version's words: a letter in the eight-year era, a word (Poor to Exceptional) in the 20-year one.
export const statGrade = (data, p, k, all) => (data.real ? statLetter(data, p, k, all) : grade(data.content, p.genes.stats[k]));
// A signature (eight-year era): what they were born with. Its rarity is a word and a look, so a high roll is known at a glance.
export const signsOf = (data, p) => (p.signs ?? []).map((id) => ({ id, ...data.combat.signs[id], rare: data.combat.signs[id].rarity }));
export const signHtml = (data, p) => signsOf(data, p).map((g) => `<div class="sign ${g.rare}" data-sign="${g.id}"><i>${esc(RARITY[g.rare])}${g.kind === 'stat' ? '' : g.kind === 'gift' ? ` · ${esc(data.content.DOMAINS[g.gift].name)}` : ''} signature</i><b>${esc(g.name)}</b><span>${esc(g.text)}</span></div>`).join('');
export const signChip = (data, id) => `<span class="sign-c ${data.combat.signs[id].rarity}" title="${esc(data.combat.signs[id].text)}">${esc(data.combat.signs[id].name)}</span>`;
export const signChips = (data, p) => (p.signs ?? []).map((id) => signChip(data, id)).join(' ');
// How likely their Reactions are to fire: the plain chance, their signature and what they carry. k: one they may have mastered.
export const reactChance = (data, p, k = null) => Math.min(100, Math.round([...signsOf(data, p), ...(p.gear ?? []).map((g) => ({ fight: { react: (data.combat.gear[g.id].fight?.react ?? 0) * (g.heirloom ? 1.1 : 1) } }))].reduce((a, g) => a + (g.fight?.react ?? 0), data.combat.reactions.chance) + (k && p.honed?.includes(k) ? data.combat.rules.honedReact : 0)));
// The enemy squad as one letter: the average Rating your squad needs for an even fight that year (measured, real.foes.grade), and yours.
export const foeGrade = (data, year) => letter(data.ui.letters.rating, data.real.foes.grade[year]);
export const squadGrade = (data, s, people, size) => (people.length ? letter(data.ui.letters.rating, people.reduce((a, p) => a + power(data, p, s), 0) / size) : '-');
export const odds = (data, s, people, size) => { const d = people.reduce((a, p) => a + power(data, p, s), 0) / size - data.real.foes.grade[s.year]; return data.ui.odds.find(([from]) => d >= from)[1]; };
// Why someone cannot fight this year: { hurt, text }, or null (eight-year era).
export function outWhy(s, p) {
  if (p.sitOutYear < s.year || p.sitOutYear > s.year) return null; // hurt in the fight just over: that is next year
  if (p.hurtUntil >= s.year) return { hurt: true, text: 'injured' };
  const kid = s.people.find((x) => x.parents.includes(p.id) && (x.bornYear === s.year || (s.foes?.board && x.bornYear === s.year - 1))); // the grid era fights every second year
  return { hurt: false, text: kid ? `raising ${kid.name}` : 'taking the year off' };
}
// The age at which a fighter next learns something in this era, or 0 (eight-year era). A card still waiting this year counts,
// and one put off to next year. traits: only Seasoned cards, which offer earned traits (the Mastery card at 32 has its own list).
export function nextGrowth(s, p, traits) {
  if (s.over || p.role !== 'fighter') return 0;
  const ok = (type) => type === 'seasoned' || (!traits && type === 'mastery');
  if ((s.pending?.subject === p.id && ok(s.pending.type)) || (s.queue ?? []).some((q) => q.who === p.id && ok(q.type))) return p.age;
  if ((s.deferred ?? []).some((q) => q.who === p.id && ok(q.type)) && s.year < s.years) return p.age + 1;
  let age = p.age + 4 - (p.age % 4);
  if (traits && age === 32) age += 4;
  return s.year + age - p.age <= s.years ? age : 0;
}
// How near death someone is, once they have been Downed.
export function downsNote(data, p) {
  if (data.grid) return ''; // nobody dies there
  const left = data.roster.deathOnDown - p.downs;
  return !p.downs ? '' : left <= 0 ? 'Downed for the third time' : left <= 1 ? `Downed ${p.downs === 1 ? 'once' : 'twice'}: one more and they die` : 'Downed once: the third time is death';
}

// A small framed portrait (lineup, next-up board, options); the name sits beside it.
export function chip(C, p, { hide = false } = {}) {
  const gs = giftsShown(p, hide);
  return `<span class="chip" data-id="${esc(p.id)}">${portraitImg(C, p, giftColors(C, gs), [], { small: true })}</span>`;
}

// The small round button beside a row or an option that opens that person's character card
// (the row or option itself stays the pick). The character sheet listens for data-person.
export const infoBtn = (p) => `<button class="who-info" type="button" data-person="${esc(p.id)}" aria-label="${esc(p.name)}: character card"><span aria-hidden="true">i</span></button>`;
