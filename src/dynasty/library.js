// What a character is born with and what they can learn (eight-year era, the depth pass). Pure.
//   Signatures: rolled fresh, or passed on at birth by the sheet's rules, with the odds a pairing card shows.
//   The library: every action a class can learn (its own and the generic ones), and who is dealt which.
import { rand, pick, shuffle, weighted } from './rng.js';
import { gifts, giftOdds } from './people.js';

// ---------------------------------------------------------------- signatures
const fits = (data, id, gs) => { const g = data.combat.signs[id].gift; return !g || gs.includes(g); };
const pool = (data, rarity, gs) => Object.keys(data.combat.signs).filter((id) => data.combat.signs[id].rarity === rarity && fits(data, id, gs));
export const RANK = ['common', 'rare', 'epic'];
export const rarityOf = (data, id) => data.combat.signs[id].rarity;
export const topRarity = (data, p) => RANK[Math.max(0, ...(p.signs ?? []).map((id) => RANK.indexOf(rarityOf(data, id))))];

export function freshSign(data, s, gs, not = [], rarity = null) {
  const R = data.real.signs.fresh, r = rarity ?? RANK[weighted(s, RANK.map((k) => R[k]))];
  const all = pool(data, r, gs), list = all.filter((id) => !not.includes(id));
  return pick(s, list.length ? list : all.filter((id) => id !== not[0]));
}
// A founder's or a recruit's: fresh, and sometimes two.
// taken: what the family already has. A fresh one is something new while there is something new (Brian, 2026-12-24: "I had a bunch of people with Sturdy").
export function rollSigns(data, s, gs, rarity = null, taken = []) {
  const a = freshSign(data, s, gs, taken, rarity);
  return rand(s) < data.real.signs.double ? [a, freshSign(data, s, gs, [a, ...taken])] : [a];
}
// The draw for one signature: each source and its weight. One a child of this gift cannot have is out, and the rest are drawn again.
function sources(data, ma, pa, gs) {
  const S = data.real.signs, out = [{ from: 'fresh', w: S.weights.fresh }];
  for (const [from, p] of [['mother', ma], ['father', pa]]) {
    const own = (p?.signs ?? []).filter((id) => fits(data, id, gs));
    for (const id of own) out.push({ from, id, w: (S.weights[from] / p.signs.length) * (data.combat.signs[id].kind === 'stat' ? S.genetic : 1) });
    if (!p) out[0].w += S.weights[from]; // a parent nobody knows: rolled fresh
  }
  return out;
}
export function inheritSigns(data, s, ma, pa, gs, taken = []) {
  const one = (not = []) => { const src = sources(data, ma, pa, gs).filter((x) => !not.includes(x.id)), got = src[weighted(s, src.map((x) => x.w))]; return got.id ?? freshSign(data, s, gs, [...not, ...taken]); };
  if (rand(s) >= data.real.signs.double) return [one()];
  // Two: half the time both parents', half the time one parent's and a different one.
  const of = (p, not = []) => { const l = (p?.signs ?? []).filter((id) => fits(data, id, gs) && !not.includes(id)); return l.length ? pick(s, l) : null; };
  const [x, y] = rand(s) < 0.5 ? [ma, pa] : [pa, ma], first = of(x) ?? of(y) ?? freshSign(data, s, gs, taken);
  const second = rand(s) < 0.5 ? of(y, [first]) ?? of(x, [first]) : null;
  return [first, second ?? freshSign(data, s, gs, [first, ...taken])];
}
// What a pairing card says: the chance of each parent's signature, of a fresh one by rarity, and of two. Over the child's gift odds.
export function signOdds(data, ma, pa, house) {
  const S = data.real.signs, out = { parents: {}, fresh: { common: 0, rare: 0, epic: 0 }, double: S.double };
  for (const { gift, chance } of giftOdds(data, ma, pa, house)) {
    const src = sources(data, ma, pa, gift.split('+')), all = src.reduce((a, x) => a + x.w, 0);
    for (const x of src) {
      const c = (chance * x.w) / all;
      if (x.id) out.parents[x.id] = (out.parents[x.id] ?? 0) + c; else for (const r of RANK) out.fresh[r] += (c * S.fresh[r]) / 100;
    }
  }
  return out;
}

// ---------------------------------------------------------------- the action library
const LIB = new WeakMap();
export function library(data, cls) {
  let m = LIB.get(data.combat); if (!m) LIB.set(data.combat, (m = {}));
  return (m[cls] ??= Object.entries(data.combat.abilities).filter(([, a]) => (a.cls === cls || a.cls === 'any') && (a.type === 'regular' || a.type === 'reaction')).map(([k]) => k));
}
// Gift actions: three a gift is dealt from at 16 (one each), and six more, three of them Reactions, that growth moments offer.
export const giftPool = (data, g, deal) => Object.entries(data.combat.abilities).filter(([, a]) => a.cls === g && a.deal === deal).map(([k]) => k);
export const dealGift = (data, s, p) => (p.gifted ??= data.grid ? [] : gifts(p).map((g) => pick(s, giftPool(data, g, 'start'))));
export const learnable = (data, p) => [...library(data, p.discipline), ...gifts(p).flatMap((g) => giftPool(data, g, 'later'))];
const type = (data, k) => data.combat.abilities[k].type, generic = (data, k) => data.combat.abilities[k].cls === 'any';
const harms = (data, k) => !!data.combat.abilities[k].damage || !!data.combat.abilities[k].healing;
// What someone starts their class with at 16: two Regular Actions and one Reaction. The first Regular Action is the class's own and
// does harm or heals, so nobody is dealt only stances *(my call)*. extra: one more of either kind (Prodigy).
export function dealKit(data, s, cls, extra = 0) {
  if (data.grid) return library(data, cls); // the grid era: one ability a class
  const all = library(data, cls), reg = all.filter((k) => type(data, k) === 'regular'), first = pick(s, reg.filter((k) => !generic(data, k) && harms(data, k)));
  const slot = (k) => data.combat.abilities[k].slot; // never two that must be 3rd, which would leave them short of an order
  const known = [first, pick(s, reg.filter((k) => k !== first && !(slot(first) && slot(k)))), pick(s, all.filter((k) => type(data, k) === 'reaction'))];
  for (let i = 0; i < extra; i++) known.push(pick(s, all.filter((k) => !known.includes(k))));
  return known;
}
// A growth moment: three they do not know, always at least one of each kind while there is one.
export function dealGrowth(data, s, p, n = 3) {
  if (data.grid) return [];
  const left = shuffle(s, learnable(data, p).filter((k) => !p.known.includes(k)));
  const a = left.find((k) => type(data, k) === 'regular'), b = left.find((k) => type(data, k) === 'reaction');
  const out = [a, b].filter(Boolean).slice(0, n);
  for (const k of left) if (out.length < n && !out.includes(k)) out.push(k);
  return out;
}
const live = new Set(['child', 'fighter', 'elder']);
export const familySigns = (s, not) => [...new Set((s.people ?? []).filter((o) => o !== not && live.has(o.role)).flatMap((o) => o.signs ?? []))];
export const freshFor = (data, s, p, rarity) => { p.signs = rollSigns(data, s, gifts(p), rarity, familySigns(s, p)); };
