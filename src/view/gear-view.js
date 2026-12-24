// Equipment on screen (eight-year era): the icons, a fighter's two places, and moving a piece in as few taps as possible. The same
// block sits on the squad screen and the character card: tap a place, tap a piece. Every move goes through the sim's own give().
import { esc, person, rating } from './shared.js';
import { RARITY } from '../combat/depth.js';
import { give, giveProblem, holder, pieceText, gearText, canCarry, SLOTS } from '../dynasty/gear.js';

// Plain line icons, drawn here: one shape a piece, in the color of its rarity.
const ART = {
  whetstone: 'M3 15l9-9 9 4-9 9zM7 14l5 2M12 6v0M15 3l3 3M18 2l1.500 1.500', plate: 'M6 4l3 1.500h6L18 4l2 5-2 3v8H6v-8L4 9zM12 6v14', boots: 'M7 3h6v10l7 3v4H7zM7 16h6M3 7h2M2 11h3',
  focus: 'M12 2l6 8-6 12-6-12zM6 10h12M12 2v20', vial: 'M9 2h6M10 2v6l-4 9a3 3 0 0 0 3 5h6a3 3 0 0 0 3-5l-4-9V2M7.500 15h9', glove: 'M7 21v-6l-3-5 2-1 3 3V4h2v6-7h2v7-6h2v7-4h2v9l-2 3v2z',
  brand: 'M10 22h4l1-9H9zM12 13c-5-4-1-6 0-11 3 4 5 7 0 11z', scope: 'M12 3a9 9 0 1 0 0 18 9 9 0 0 0 0-18zM12 1v6M12 17v6M1 12h6M17 12h6M12 11.500v1', crest: 'M12 2l8 3v7c0 5-4 8-8 10-4-2-8-5-8-10V5zM12 7v9M8.500 10.500h7',
  fang: 'M5 3c4 2 10 2 14 0-1 8-2 13-4 18-1-6-1-9-3-9s-2 3-3 9C7 16 6 11 5 3z', venom: 'M9 2h6M10 2v5a7 7 0 1 0 4 0V2M12 11c-2 3-2 5 0 5s2-2 0-5z', twinned: 'M4 20L17 4l3-1-1 3L6 20zM20 20L7 4 4 3l1 3 13 14zM3 16l5 5M21 16l-5 5',
  crown: 'M3 19h18l1-12-6 5-4-8-4 8-6-5zM4 22h16', axe: 'M6 22L15 5M13 3c5 0 8 3 8 8-3-1-5-1-8 1l-4-2zM8 8C6 7 4 7 3 8c0-3 2-5 5-5', phoenix: 'M20 3C10 4 6 10 6 16l-3 5M20 3c1 9-4 14-12 14M9 13l6-1M11 9l5-1',
};
export const gearIcon = (id) => `<svg class="g-icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${ART[id]}"/></svg>`;
export const GOLD = '<svg class="g-coin" viewBox="0 0 24 24" aria-hidden="true"><circle cx="12" cy="12" r="9"/><path d="M12 7v10M9.500 9h4a1.500 1.500 0 0 1 0 3h-3a1.500 1.500 0 0 0 0 3h4"/></svg>';
export const goldHtml = (n) => `<span class="v-gold" title="Gold">${GOLD}<b>${n}</b> gold</span>`;
const rare = (data, id) => data.combat.gear[id].rarity;
export const gearChip = (data, g) => `<span class="sign-c ${rare(data, g.id)}" title="${esc(gearText(data, g.id))}">${esc(data.combat.gear[g.id].name)}${g.heirloom ? ' (Heirloom)' : ''}</span>`;
export const gearIcons = (data, p) => (p.gear?.length ? `<span class="g-icons">${p.gear.map((g) => `<span class="g-i ${rare(data, g.id)}" title="${esc(data.combat.gear[g.id].name)}">${gearIcon(g.id)}</span>`).join('')}</span>` : '');
const past = (s, g) => g.past.map((id) => person(s, id)?.name).filter(Boolean).join(', then ');
export const pieceHtml = (data, s, g, extra = '') => `<span class="g-i ${rare(data, g.id)}">${gearIcon(g.id)}</span><span class="g-body"><b class="sign-c ${rare(data, g.id)}">${esc(data.combat.gear[g.id].name)}</b> <i>${RARITY[rare(data, g.id)]}${g.heirloom ? (data.combat.gear[g.id].move ? ', Heirloom' : ', Heirloom: 10% stronger') : ''}</i><span>${esc(pieceText(data, g))}</span>${g.past.length > 1 || g.heirloom ? `<small>Carried by ${esc(past(s, g))}</small>` : ''}${extra}</span>`;

// Which place is open for picking: one at a time, wherever it is shown.
let open = null; // { who, slot }
export const closeGear = () => { open = null; };
// The Rating with a piece in a place, so the choice is seen before it is made.
function after(data, s, p, g, slot) {
  const gear = p.gear.filter((x, i) => x !== g && i !== slot); gear.push(g);
  return rating(data, s, { ...p, gear }).value;
}
export function gearHtml(data, s, p, { locked = false, stores = false } = {}) {
  if (!data.real || !canCarry(p)) return '';
  const now = rating(data, s, p).value, on = open?.who === p.id ? open.slot : null;
  const place = (i) => { const g = p.gear[i]; return `<button class="g-slot${g ? '' : ' free'}${on === i ? ' on' : ''}" type="button" data-gslot="${i}" data-gwho="${p.id}"${locked ? ' disabled' : ''}>${g ? pieceHtml(data, s, g) : `<span class="g-i none">+</span><span class="g-body"><b>Empty place</b><span>${locked ? '' : 'Tap to give them something'}</span></span>`}</button>`; };
  let list = '';
  if (on !== null && !locked) {
    const pick = [...s.stash.map((g) => [g, null]), ...s.people.filter((o) => o !== p && o.gear?.length).flatMap((o) => o.gear.map((g) => [g, o]))].filter(([g]) => !giveProblem(s, g.n, p.id, on) && !(p.gear[on]?.id === g.id && !g.heirloom)); // (not the same piece again)
    list = `<div class="g-list">${p.gear[on] ? `<button class="g-pick off" type="button" data-goff="${p.gear[on].n}">Take it off</button>` : ''}${pick.map(([g, o]) => { const to = after(data, s, p, g, on); return `<button class="g-pick" type="button" data-gpick="${g.n}">${pieceHtml(data, s, g, `<em>${o ? `${esc(o.name)} carries it now. ` : ''}${to === now ? `Rating stays ${now}` : `Rating ${now} → ${to}`}</em>`)}</button>`; }).join('') || '<p class="su-line">Nothing else to give: win fights or visit the shop.</p>'}</div>`;
  }
  return `<div class="g-own" data-gear-of="${p.id}"><div class="reveal-label">Equipment: two pieces each</div><div class="g-slots">${Array.from({ length: SLOTS }, (_, i) => place(i)).join('')}</div>${list || (stores ? storesHtml(data, s, p) : '')}</div>`;
}
// What is in nobody's hands, right under the open fighter's two places (squad screen): one tap gives them the piece.
const FEW = 6; let allStores = false; // by year 32 there can be thirty
function storesHtml(data, s, who) {
  if (!s.stash?.length) return '';
  const free = who.gear.length < SLOTS, now = rating(data, s, who).value;
  const order = ['epic', 'rare', 'common'], all = [...s.stash].sort((a, b) => order.indexOf(data.combat.gear[a.id].rarity) - order.indexOf(data.combat.gear[b.id].rarity) || (b.heirloom ? 1 : 0) - (a.heirloom ? 1 : 0)), list = allStores ? all : all.slice(0, FEW);
  return `<div class="g-stores"><div class="reveal-label">In the stores${free ? `: tap one to give it to ${esc(who.name)}` : ': tap a place above to swap'}</div><div class="g-list">${list.map((g) => { const no = giveProblem(s, g.n, who.id), to = no ? now : after(data, s, who, g, null); return `<button class="g-pick" type="button" data-gstore="${g.n}"${no ? ' disabled' : ''}>${pieceHtml(data, s, g, no ? (free ? `<em>${esc(no.replace(/^they/, who.name).replace('carry', 'carries'))}</em>` : '') : `<em>${to === now ? `Rating stays ${now}` : `Rating ${now} → ${to}`}</em>`)}</button>`; }).join('')}</div>${all.length > FEW ? `<button class="g-more" type="button" data-gmore>${allStores ? 'Show fewer' : `Show all ${all.length} pieces`}</button>` : ''}</div>`;
}
// One line at the top of the squad screen: what nobody is using this year.
export function idleLine(data, s, outs) {
  const n = s.stash?.length ?? 0, held = outs.filter((p) => p.gear?.length).map((p) => `${p.name} holds ${p.gear.map((g) => data.combat.gear[g.id].name).join(' and ')} but cannot fight`);
  return [n ? `${n === 1 ? 'One piece of equipment lies' : `${n} pieces of equipment lie`} unused in the stores` : '', ...held].filter(Boolean).map((x) => `${x}.`).join(' ');
}
// A tap on any of the above. True when it was one of ours.
export function gearTap(b, { s, who, redraw, moved }) {
  const D = b.dataset;
  if (D.gslot !== undefined) { const slot = +D.gslot; open = open?.who === D.gwho && open.slot === slot ? null : { who: D.gwho, slot }; redraw(); return true; }
  if (D.gpick) { give(s, +D.gpick, open.who, person(s, open.who).gear[open.slot] ? open.slot : null); open = null; moved(); return true; }
  if (D.goff) { give(s, +D.goff, null); open = null; moved(); return true; }
  if (D.gmore !== undefined) { allStores = !allStores; redraw(); return true; }
  if (D.gstore) { give(s, +D.gstore, who); moved(); return true; }
  return false;
}
export { holder };
