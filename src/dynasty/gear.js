// Gold, equipment, the shop, rally boons and training (eight-year era, depth pass stage 2). Pure; numbers in era8.js (real.economy).
// A piece is { n, id, past: [who carried it in a fight], heirloom }. It is in someone's p.gear (two at most) or in the stores (s.stash).
import { gearText as textOf } from '../combat/gear.js';
import { rand, pick, shuffle } from './rng.js';
import { byId, onRoster, fighters, children, stat } from './people.js';
import { learnable } from './library.js';
import { eraOf } from './eras.js';
import { learn, pushedOut, isReaction } from './kit.js';

export const SLOTS = 2;
export const strength = (data, g) => (g.heirloom ? 1 + data.real.economy.heirloom : 1);
export const gearText = (data, id, by = 1) => textOf(id, by, data.combat.gear);
export const pieceText = (data, g) => gearText(data, g.id, strength(data, g));
// What it adds to the numbers the fight reads, each piece at its own strength.
export const gearStats = (data, p) => (p.gear ?? []).map((g) => Object.fromEntries(Object.entries(data.combat.gear[g.id].stats ?? {}).map(([k, v]) => [k, v * strength(data, g)])));
export const gearGuard = (data, p) => (p.gear ?? []).reduce((a, g) => a + (data.combat.gear[g.id].guard ?? 0) * strength(data, g), 0);
export const gearWorth = (data, p) => (p.gear ?? []).reduce((a, g) => { const G = data.combat.gear[g.id]; if (g.id === 'crown' && (p.signs ?? []).some((x) => data.combat.signs[x].fight?.react >= 50)) return a; return a + G.worth * strength(data, g) * (G.per ? p.react.filter((k) => G.per === 'reactions' || data.combat.abilities[k].damage).length : 1); }, 0);
export const forFight = (data, p) => (p.gear ?? []).map((g) => ({ id: g.id, by: strength(data, g) }));

export const newPiece = (s, id) => ({ n: (s.nextGear = (s.nextGear ?? 0) + 1), id, past: [] });
export const holder = (s, n) => s.people.find((p) => p.gear?.some((g) => g.n === n)) ?? null;
export const allPieces = (s) => [...s.stash, ...s.people.flatMap((p) => p.gear ?? [])];
export const canCarry = (p) => p.role === 'fighter' || p.role === 'hired';
// Why a piece cannot go to this person in this place, or null. A person cannot carry two of the same.
export function giveProblem(s, n, who, slot = null) {
  if (!allPieces(s).some((g) => g.n === n)) return 'no such piece';
  if (who === null) return null;
  const p = byId(s, who), id = allPieces(s).find((g) => g.n === n).id;
  if (!p || !canCarry(p)) return 'they cannot carry equipment';
  const kept = p.gear.filter((g, i) => g.n !== n && i !== slot);
  if (kept.some((g) => g.id === id)) return 'they already carry one';
  return kept.length >= SLOTS ? 'both places are taken' : null;
}
// Move one piece: to someone (into a place, putting what was there back in the stores), or to the stores (who: null).
export function give(s, n, who, slot = null) {
  const bad = giveProblem(s, n, who, slot); if (bad) throw new Error(`cannot give it: ${bad}`);
  const g = allPieces(s).find((x) => x.n === n), p = who === null ? null : byId(s, who), was = p && slot !== null ? p.gear[slot] : null;
  for (const o of s.people) if (o.gear) o.gear = o.gear.filter((x) => x !== g);
  s.stash = s.stash.filter((x) => x !== g);
  if (!p) { s.stash.push(g); return; }
  if (was && was !== g) { p.gear = p.gear.filter((x) => x !== was); s.stash.push(was); }
  p.gear.splice(slot ?? p.gear.length, 0, g);
}
// Whoever steps down, leaves or dies puts theirs back in the stores.
export function dropGear(s, p) { if (p.gear?.length) { s.stash.push(...p.gear); p.gear = []; } }

// After a fight: a piece remembers who carried it. A second generation of the same family makes it an Heirloom.
const forebears = (s, p, deep = 3) => (deep ? (p.parents ?? []).flatMap((id) => { const o = byId(s, id); return o ? [id, ...forebears(s, o, deep - 1)] : []; }) : []);
export function carried(s, p, used) {
  const made = [], up = forebears(s, p);
  for (const g of p.gear ?? []) {
    if (!g.heirloom && g.past.some((id) => up.includes(id))) { g.heirloom = true; made.push(g.n); }
    if (!g.past.includes(p.id)) g.past.push(p.id);
  }
  if (used?.phoenix) p.gear = p.gear.filter((g) => g.id !== 'phoenix'); // once an era: it has burned up
  return made;
}

// ---------- where it comes from
const ofRarity = (data, r) => Object.keys(data.combat.gear).filter((id) => data.combat.gear[id].rarity === r);
// boss: what a beaten boss leaves behind
export function dealPieces(data, s, n, boss = false) {
  const odds = data.real.economy.rarity[boss ? 'boss' : eraOf(data, s.year)], out = [], have = (id) => allPieces(s).filter((g) => g.id === id).length;
  while (out.length < n) {
    let x = rand(s) * 100, r = 'common'; for (const k of ['common', 'rare', 'epic']) { if (x < odds[k]) { r = k; break; } x -= odds[k]; }
    const list = ofRarity(data, r).filter((id) => !out.includes(id) && !(id === 'phoenix' && s.burned)), fresh = list.filter((id) => have(id) < 2); if (list.length) out.push(pick(s, fresh.length ? fresh : list)); // over 32 years: no third copy while there is something else
  }
  return out.sort((a, b) => data.real.economy.price[data.combat.gear[a].rarity] - data.real.economy.price[data.combat.gear[b].rarity]);
}
export const priceOf = (data, id) => data.real.economy.price[data.combat.gear[id].rarity];

// ---------- rally boons (after a loss)
export const dealBoons = (data, s) => shuffle(s, Object.keys(data.real.boons)).slice(0, 3);
export const boonOn = (s, id) => s.boons?.some((b) => b.id === id && b.left > 0) ?? false;
// What is in force for the coming fight, as numbers the fight reads.
export const boonSupplies = (data, s) => (boonOn(s, 'vengeance') ? { dmg: data.real.boons.vengeance.dmg } : {});

// ---------- intensive training
const forget = (data, p, k) => {
  const same = p.known.filter((x) => isReaction(data, x) === isReaction(data, k)), used = isReaction(data, k) ? p.react : p.order, rest = same.filter((x) => !used.includes(x));
  const use = (x) => { const a = data.combat.abilities[x]; return data.combat.damage[a.damage] ?? data.combat.damage[a.healing] ?? (a.type === 'reaction' ? 40 : 0); };
  const out = rest.length ? rest.reduce((m, x) => (use(x) < use(m) ? x : m)) : pushedOut(data, p, k); return p.known.includes(out) ? out : null; // something they know but are not using, if there is one
};
// Their own gift action is theirs for good: it can lose its place in the order, but is never forgotten.
export const canLearn = (data, p) => learnable(data, p).filter((k) => !p.known.includes(k)).sort((a, b) => isReaction(data, a) - isReaction(data, b)).map((k) => ({ k, out: forget(data, p, k), place: pushedOut(data, p, k) }));
export function trainAction(data, p, k) {
  const out = forget(data, p, k); learn(data, p, k);
  if (out) { p.known = p.known.filter((x) => x !== out); p.react = p.react.filter((x) => x !== out); p.fresh = (p.fresh ?? []).filter((x) => x !== out); p.honed = (p.honed ?? []).filter((x) => x !== out); }
}
const counts = (a) => a.type === 'reaction' || a.damage || a.healing || a.shield || a.alwaysCrit;
export const canMaster = (data, p) => [...p.known, ...(p.gifted ?? [])].filter((k) => !(p.honed ?? []).includes(k) && counts(data.combat.abilities[k]) && !data.combat.abilities[k].sureFire);
export const trainees = (s) => fighters(s).filter((p) => p.known);
