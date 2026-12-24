// People: stats, classes, aging and the gift genes. Pure helpers shared by the sim, the
// battle and the bots. No randomness here except through the rng helpers given a state.
import { rand, randInt, pick, shuffle, weighted } from './rng.js';
import { eraOf } from './eras.js';

const ROLE_LIVE = new Set(['child', 'fighter', 'elder']);
export const onRoster = (p) => ROLE_LIVE.has(p.role);
export const fighters = (s) => s.people.filter((p) => p.role === 'fighter');
export const children = (s) => s.people.filter((p) => p.role === 'child');
export const elders = (s) => s.people.filter((p) => p.role === 'elder');
export const hired = (s) => s.people.filter((p) => p.role === 'hired');
export const byId = (s, id) => s.people.find((p) => p.id === id);
export const pairKey = (a, b) => (a < b ? `${a}|${b}` : `${b}|${a}`);
export const bond = (s, a, b) => s.bonds[pairKey(a, b)] ?? 0;
export const addBond = (s, a, b, n) => { s.bonds[pairKey(a, b)] = bond(s, a, b) + n; };

// An adult stat: gene base + everything cards and traits added.
export function stat(data, p, k) {
  const { content } = data;
  let v = data.genes.statBase + p.genes.stats[k] * data.genes.statPerGrade + (p.bonus[k] ?? 0);
  for (const t of p.traits) v += content.TRAITS[t]?.flat?.[k] ?? 0;
  for (const x of p.signs ?? []) v += data.combat.signs[x].flat?.[k] ?? 0; // eight-year era: a signature that shapes a stat
  if (k === 'vigor') v += Math.max(0, (data.real ? p.deeds?.downs ?? 0 : p.downs) - 1) * 2; // Scarred: +2 Vigor for each further down (first is the trait's own +2)
  return v;
}
// Eight-year era: a letter for a number (data.ui.letters: the lowest number for each letter, best first). The same scale at every
// age: a child's letter is what they have so far, without the traits still hidden, so it climbs as they grow *(my call)*.
export const letter = (scale, n) => scale.find(([, from]) => n >= from)?.[0] ?? scale.at(-1)[0];
export const statLetter = (data, p, k, all = p.revealed?.all) => letter(data.ui.letters.stat, all ? stat(data, p, k) : geneStat(data, p.genes.stats[k]) + (p.bonus[k] ?? 0) - (p.traitGrowth?.[k] ?? 0) + (p.signs ?? []).reduce((n, x) => n + (data.combat.signs[x].flat?.[k] ?? 0), 0));
export const geneStat = (data, g) => data.genes.statBase + g * data.genes.statPerGrade;
export const stats = (data, p) => Object.fromEntries(data.content.STATS.map((k) => [k, stat(data, p, k)]));
export const bestStat = (data, p, only) => (only ?? data.content.STATS).reduce((b, k) => (stat(data, p, k) > stat(data, p, b) ? k : b));

// The gifts a person expresses (one, or two when dual-domain).
export const gifts = (p) => p.genes.expressed;
export const isDual = (p) => p.genes.expressed.length > 1;
export const className = (data, p) => (p.discipline ? [...new Set(gifts(p).map((g) => data.content.CLASSES[g][p.discipline].name))].join(' / ') : null);
export const mainStat = (data, p) => (p.discipline ? data.content.DISCIPLINES[p.discipline].main : null);

// Battle strength multiplier for age. Peak 25-35 (Late bloomer 30-45), slow decline from 40.
export function ageFactor(data, p) {
  const a = data.aging;
  const late = p.traits.includes('latebloomer');
  const peak = late ? a.lateBloomer.peakStart : a.peakStart;
  const decline = late ? a.lateBloomer.declineFrom : a.declineFrom;
  if (p.signs?.includes('ageless')) return (p.age < peak ? a.youngFactor + (1 - a.youngFactor) * Math.max(0, p.age - 16) / (peak - 16) : 1) * (1 + data.real.signs.ageless * Math.max(0, p.age - 16));
  if (p.age < peak && p.signs?.includes('prodigy')) return 1;
  if (p.age < peak) return a.youngFactor + (1 - a.youngFactor) * Math.max(0, p.age - 16) / (peak - 16);
  if (p.age > decline) return Math.max(0.3, 1 - a.declinePerYear * (p.age - decline));
  return 1;
}

// Gift genes: two per person, one expressed (both, rarely). A child takes one from each parent.
// houseGift: the founding gift of the house the child is raised in. genes.houseDominance is the
// chance that gift shows when the child carries it next to another (0.5 = no preference).
export function childGift(data, s, ga, gb, houseGift) {
  const genes = [pick(s, ga), pick(s, gb)];
  if (genes[0] === genes[1]) return { gift: genes, expressed: [genes[0]] };
  if (rand(s) < data.genes.dualChance) return { gift: genes, expressed: [...genes] };
  const h = genes.indexOf(houseGift);
  const i = h >= 0 ? (rand(s) < data.genes.houseDominance ? h : 1 - h) : randInt(s, 2);
  return { gift: [genes[i], genes[1 - i]], expressed: [genes[i]] }; // gift[0] shown, gift[1] hidden
}

// The child's gift odds a pairing card shows: every gene combination and how it expresses.
export function giftOdds(data, pa, pb, houseGift) {
  const odds = {};
  const add = (k, v) => { odds[k] = (odds[k] ?? 0) + v; };
  for (const a of pa.genes.gift) for (const b of pb.genes.gift) {
    if (a === b) add(a, 0.25);
    else {
      const d = data.genes.dualChance;
      const pa2 = a === houseGift ? data.genes.houseDominance : b === houseGift ? 1 - data.genes.houseDominance : 0.5;
      add([a, b].sort().join('+'), 0.25 * d);
      add(a, 0.25 * (1 - d) * pa2);
      add(b, 0.25 * (1 - d) * (1 - pa2));
    }
  }
  return Object.entries(odds).sort((x, y) => y[1] - x[1]).map(([gift, chance]) => ({ gift, chance }));
}

export function rollGrade(data, s) {
  return weighted(s, data.genes.gradeWeights);
}

// A fresh person with random genes (starting roster, recruits, an unknown parent).
export function randomGenes(data, s, giftDomain) {
  const domains = Object.keys(data.content.DOMAINS);
  const hidden = rand(s) < data.genes.hiddenOtherChance ? pick(s, domains.filter((d) => d !== giftDomain)) : giftDomain;
  const innate = [];
  if (!data.real && rand(s) < data.genes.innateTraitChance) innate.push(pick(s, ['hardy', 'prodigy', 'quick', 'strongboned', 'latebloomer']));
  if (rand(s) < data.genes.temperamentChance) innate.push(rand(s) < 0.5 ? 'devoted' : 'restless');
  return {
    gift: [giftDomain, hidden],
    expressed: [giftDomain],
    stats: Object.fromEntries(data.content.STATS.map((k) => [k, Math.max(1, rollGrade(data, s) - (data.genes.founder ?? 0) + (data.genes.founder ? Math.floor((eraOf(data, s.year) - 1) / 2) : 0))])),
    innate,
  };
}

export function inheritGenes(data, s, ma, mb, houseGift) {
  const g = childGift(data, s, ma.gift, mb.gift, houseGift);
  const grade = (a, b) => data.genes.child ? Math.min(data.genes.cap, Math.max(a, b) + pick(s, data.genes.child)) : Math.min(5, Math.max(1, Math.round((a + b) / 2) + pick(s, data.genes.inheritNoise)));
  const innate = [];
  for (const t of new Set([...ma.innate, ...mb.innate])) {
    if (!data.content.TRAITS[t]?.inherited) continue;
    if (rand(s) < data.genes.traitPassChance) innate.push(t);
  }
  // Devoted and Restless are one temperament gene: keep the first that passed.
  const temps = innate.filter((t) => data.content.TRAITS[t].temperament);
  const kept = innate.filter((t) => !data.content.TRAITS[t].temperament);
  if (temps.length) kept.push(temps[0]);
  return {
    ...g,
    stats: Object.fromEntries(data.content.STATS.map((k) => [k, grade(ma.stats[k], mb.stats[k])])),
    innate: kept,
  };
}

// Which stat shows when. Eight-year era: one at a time (Brian, 2026-12-23): one at 4, the Gift with the gift at 8, one at 12, the last at 16.
export const revealOrder = (data, s) => (data.real ? shuffle(s, data.content.STATS.filter((k) => k !== 'gift')) : shuffle(s, data.content.STATS));
export function newPerson(data, s, { name, sex, age, house, genes, role, parents = [], generation = 0 }) {
  const id = `p${s.nextId++}`;
  const p = {
    id, name, sex, age, house, role, genes, parents, generation,
    bornYear: s.year - age,
    traits: [...genes.innate], // innate traits are held from birth (shown from 16)
    bonus: { might: 0, finesse: 0, vigor: 0, gift: 0 },
    discipline: null,
    ranks: { gift: 0, discipline: 0 },
    unique: 0, // +x to the unique effect (Natural fit, Signature)
    mastery: null,
    revealOrder: revealOrder(data, s), // which two stats show at 4; Gift shows at 8; the rest at 12 (see shownStats)
    revealed: data.real ? { first: age > 4, gift: age > 8, second: age > 12, all: age > 16 } : { first: age >= 4, gift: age >= 8, second: age >= 12, all: age >= 16 }, // (eight-year era) a founder's own card this year does the revealing
    partner: null, married: false, apart: [],
    sitOutYear: 0,
    downs: 0,
    deeds: { battles: 0, kills: 0, downs: 0, bossKills: 0, untouched: 0, saves: 0, avenged: 0, lastStanding: 0 },
    pendingDeeds: [],
    squireUnder: null,
    history: [], // one line per card or event, for the career summary
  };
  s.people.push(p);
  return p;
}

// The stat genes a person's revealed level shows: two at 4 (the first two of revealOrder), Gift
// with the gift at 8 (again, if it was one of the two), every stat from 12. *(my call)*
export function shownStats(data, p, knows = (level) => p.revealed[level]) {
  if (data.real && !knows('all')) { const o = p.revealOrder, on = [knows('first') && o[0], knows('gift') && 'gift', knows('second') && o[1]]; return data.content.STATS.filter((k) => on.includes(k)); }
  if (knows('second') || knows('all')) return [...data.content.STATS];
  const out = knows('first') ? p.revealOrder.slice(0, 2) : [];
  if (knows('gift')) out.push('gift');
  return data.content.STATS.filter((k) => out.includes(k));
}

export function randomName(data, s, sex) {
  const used = new Set(s.people.filter(onRoster).map((p) => p.name)), ever = new Set(data.real ? s.people.map((p) => p.name) : []);
  const all = data.content.NAMES[sex].filter((n) => !used.has(n)), unused = all.filter((n) => !ever.has(n)), pool = unused.length ? unused : all; // over four eras: a name comes back only once every one has been used
  return pick(s, pool.length ? pool : data.content.NAMES[sex]);
}

// Related closely enough that they are never offered as a pair: parent and child, or a shared parent.
// Over four eras the family folds back on itself, so there (s.gold) it reaches to grandparents, aunts, uncles and first cousins *(my call)*.
const kin2 = (s, p) => { const up = p.parents ?? []; return new Set([p.id, ...up, ...up.flatMap((id) => s.people.find((x) => x.id === id)?.parents ?? [])]); };
export function related(s, a, b) {
  if (s.gold !== undefined) { const A = kin2(s, a); return [...kin2(s, b)].some((id) => A.has(id)); }
  if (a.parents.includes(b.id) || b.parents.includes(a.id)) return true;
  return a.parents.some((x) => b.parents.includes(x));
}
