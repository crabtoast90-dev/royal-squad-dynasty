// A new family for every era (eight-year era only): "have each new time opening the game generate new random characters"
// (Brian, 2026-12-23). The ages and the family tree are the template in era8.js (they put a growth moment in every year);
// names, sexes, classes, gifts, houses, traits and faces are rolled here from the era's seed. Pure, on its own random
// stream, so a face never changes how a fight goes.
import { pick, shuffle } from './rng.js';
import { eraOf, yearIn, isBossYear } from './eras.js';

const stream = (seed, salt) => ({ rng: (Math.imul(seed, 48271) + salt) >>> 0 || 1 });
const other = (sex) => (sex === 'm' ? 'f' : 'm');

export function rollFamily(data, seed) {
  const C = data.content, R = data.real, r = stream(seed, 7001), T = data.start.map((e) => ({ ...e })), by = Object.fromEntries(T.map((e) => [e.key, e]));
  const houseOf = (g) => Object.keys(C.HOUSES).find((h) => C.HOUSES[h].gift === g), gifts = Object.keys(C.DOMAINS), classes = Object.keys(C.DISCIPLINES);
  const F = T.filter((e) => e.role === 'fighter'), elders = T.filter((e) => e.role === 'elder'), kids = T.filter((e) => e.role === 'child');
  // Everyone's sex: a couple is a man and a woman, and the rest are half and half, so there are always pairs to guide.
  const single = shuffle(r, F.filter((e) => !e.partner)); single.forEach((e, i) => { e.sex = i % 2 ? 'm' : 'f'; });
  for (const e of F) if (e.partner && e.key < e.partner) { e.sex = pick(r, ['m', 'f']); by[e.partner].sex = other(e.sex); }
  for (const e of [...elders, ...kids]) e.sex = pick(r, ['m', 'f']);
  // Every class at least once and every gift twice among the eight fighters: what is random is who has which.
  const cls = shuffle(r, [...classes, ...shuffle(r, classes).slice(0, F.length - classes.length)]), gs = shuffle(r, [...gifts, ...gifts]), ts = shuffle(r, R.family.traits);
  F.forEach((e, i) => {
    e.discipline = cls[i]; e.gift = gs[i]; e.house = houseOf(e.gift);
    delete e.trait;
    if (e.age >= 28) e.trait = ts.pop();
  });
  const ec = shuffle(r, classes), eg = shuffle(r, gifts);
  elders.forEach((e, i) => { e.discipline = ec[i]; e.gift = eg[i]; e.house = houseOf(e.gift); });
  for (const e of kids) e.house = by[pick(r, e.parents)].house;
  const names = { m: shuffle(r, C.NAMES.m), f: shuffle(r, C.NAMES.f) };
  for (const e of T) e.name = names[e.sex].pop();
  return T;
}

// How many a side each year's fight has. Rolled at the start, so the screens can say what is coming. Never the same twice running.
export function rollSizes(data, seed) {
  const r = stream(seed, 7013), out = {}; let last = 0;
  for (let y = 1; y <= data.era.years; y++) {
    const F = data.real.foes, k = yearIn(data, y), list = (y > data.era.bossEvery && F.later[k]) || F.sizes[k];
    const l = list.filter((n) => n !== last); last = out[y] = pick(r, l.length ? l : list); }
  return out;
}

// Which of the seven identities each year's enemy has: every one once an era, in a new order; six against two is no fight, so the
// Swarm waits for a year with at least three of yours *(my call)*. Nothing on screen says what comes later.
export function rollIdentities(data, seed, sizes) {
  const r = stream(seed, 7039), ids = Object.keys(data.real.identities), out = {};
  for (let from = 1; from <= data.era.years; from += data.era.bossEvery) {
    const years = Array.from({ length: data.era.bossEvery }, (_, i) => from + i).filter((y) => y <= data.era.years && !isBossYear(data, y));
    for (;;) { const l = shuffle(r, ids); years.forEach((y, i) => { out[y] = l[i % l.length]; }); if (years.every((y) => out[y] !== 'swarm' || (sizes[y] >= 3 && y > 1))) break; }
  }
  return out;
}
// The signature each returning enemy squad shares, from the second era on: a different one every year of an era.
export function rollFoeSigns(data, seed, idents) {
  const r = stream(seed, 7057), F = data.real.foes, out = {}, decks = {};
  for (const y of Object.keys(idents)) {
    out[y] = F.signs[eraOf(data, +y)].map((rare) => { const k = `${eraOf(data, +y)}${rare}`; if (!decks[k]?.length) decks[k] = shuffle(r, F.signPool[rare]); return decks[k].pop(); });
  }
  return out;
}

// A face from the bank: their sex, hair that does not contradict the gift, about their age, and nobody else's this era.
export function giveFace(data, s, p) {
  const P = data.content.PORTRAITS, bank = { ...P.bank, ...P.bank8 }, r = (s.faces ??= { ...stream(s.seed, 7027), used: {} }), g = p.genes.expressed;
  const fits = Object.keys(bank).filter((k) => bank[k].sex === p.sex && !P.twins.includes(k) && (!bank[k].hair || g.includes(bank[k].hair)) && (p.age >= 36 || !bank[k].old));
  const taken = new Set(s.people.filter((o) => o !== p && ['child', 'fighter', 'elder', 'hired'].includes(o.role)).map((o) => o.face)), open = fits.filter((k) => !taken.has(k)), from = open.length ? open : fits; // never the face of someone still here
  const few = Math.min(...from.map((k) => r.used[k] ?? 0)), free = from.filter((k) => (r.used[k] ?? 0) === few);
  const best = free.filter((k) => bank[k].hair), aged = p.age >= 36 ? best.filter((k) => bank[k].old) : [];
  p.face = pick(r, aged.length ? aged : best.length ? best : free);
  r.used[p.face] = (r.used[p.face] ?? 0) + 1;
}
