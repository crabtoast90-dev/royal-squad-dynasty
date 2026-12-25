// The fifteen fighters, two elders and four children a campaign starts with, and anyone who joins later. Pure; its own random stream comes from s.
import { pick, shuffle, rand, randInt } from '../dynasty/rng.js';
import { byId, newPerson, randomGenes, inheritGenes, randomName, pairKey, gifts, bestStat } from '../dynasty/people.js';
import { inheritSigns, freshFor, familySigns, rarityOf } from '../dynasty/library.js';
import { learnForAge } from '../dynasty/kit.js';
import { giveFace } from '../dynasty/family.js';
import { raise } from '../grid/year/rules.js';
import { START } from './data.js';

const other = (x) => (x === 'm' ? 'f' : 'm');
// what the years before the campaign gave someone: the live era's own rules for a fighter who starts grown
function grow(data, s, p, trait) {
  const best = bestStat(data, p), main = p.discipline ? data.content.DISCIPLINES[p.discipline].main : best;
  if (p.age >= 4) p.bonus[best] += 2; if (p.age >= 8) p.bonus[best] += 3; if (p.age >= 12) p.bonus[main] += data.growth.squireStat;
  if (!p.discipline) return;
  learnForAge(data, s, p, { trait }); if (p.age > 32) { p.mastery = 'paragon'; p.bonus[main] += data.growth.paragon; }
}
export function muster(data, s) {
  const C = data.content, houses = shuffle(s, Object.keys(C.HOUSES)), sex = {}, ids = {}, T = START, classes = Object.keys(C.DISCIPLINES);
  for (const e of T) if (!sex[e.key]) { sex[e.key] = pick(s, ['m', 'f']); if (e.wed) sex[e.wed] = other(sex[e.key]); }
  const F = T.filter((e) => !e.role), cls = shuffle(s, [...classes, ...classes, ...shuffle(s, classes).slice(0, F.length - 12)]), traits = shuffle(s, data.real.family.traits);
  for (const e of T) {
    const up = (e.parents ?? []).map((k) => byId(s, ids[k])), home = houses[e.fam], house = e.in ? pick(s, houses.filter((h) => h !== home)) : home, gift = C.HOUSES[house].gift;
    const known = up.length > 0 && !(up.length === 1 && up[0].role === 'elder'), genes = known ? inheritGenes(data, s, up[0].genes, up[1].genes, gift) : randomGenes(data, s, gift);
    const p = newPerson(data, s, { name: randomName(data, s, sex[e.key]), sex: sex[e.key], age: e.age, house: e.in && e.wed ? home : house, genes, role: e.role ?? 'fighter', parents: up.map((x) => x.id) });
    ids[e.key] = p.id; p.born = 1 + randInt(s, 360); p.fights = 0; p.due = 0; p.done = {}; p.gear = [];
    if (known) p.signs = inheritSigns(data, s, up.find((x) => x.sex === 'f'), up.find((x) => x.sex === 'm'), gifts(p), familySigns(s, p)); else freshFor(data, s, p);
    if (!e.role) p.discipline = cls.pop(); else if (e.role === 'elder') p.discipline = pick(s, classes);
    grow(data, s, p, e.age >= 30 && !e.role ? traits.pop() : undefined); giveFace(data, s, p);
    if (p.discipline) p.deeds.battles = Math.round((p.age - 16) * data.startBattlesPerYear);
  }
  for (const e of T) { const p = byId(s, ids[e.key]); if (e.wed) { p.partner = ids[e.wed]; p.married = true; } if (e.sibling) { const o = byId(s, ids[e.sibling]); if (!p.parents.length) p.parents = o.parents.length ? [...o.parents] : [`old-${e.fam}a`, `old-${e.fam}b`]; o.parents = [...p.parents]; } }
  const fs = s.people.filter((p) => p.role === 'fighter');
  fs.forEach((a, i) => fs.slice(i + 1).forEach((b) => { const wed = a.partner === b.id, kin = a.parents.some((x) => b.parents.includes(x)) || a.parents.includes(b.id) || b.parents.includes(a.id); s.bonds[pairKey(a.id, b.id)] = wed ? 6 : kin ? 3 : rand(s) < 0.12 ? 3 : 1; if (wed) s.pairs.push({ a: a.id, b: b.id, status: 'married', birthYear: -99, wedYear: 0 }); }));
  if (!fs.some((p) => p.signs.some((x) => rarityOf(data, x) === 'epic'))) freshFor(data, s, pick(s, fs.filter((p) => p.age < 36)), 'epic'); // somebody to build around, as in the live era
}
// A fighter freed on a mission: grown, a stranger, and a class the roster is short of.
// They are 'held' until a squad has them home.
export function recruit(data, s, lv = 1) {
  const C = data.content, sex = pick(s, ['m', 'f']), house = pick(s, Object.keys(C.HOUSES)), count = (k) => s.people.filter((p) => (p.role === 'fighter' || p.role === 'held') && p.discipline === k).length, l = shuffle(s, Object.keys(C.DISCIPLINES)).sort((a, b) => count(a) - count(b));
  const p = newPerson(data, s, { name: randomName(data, s, sex), sex, age: 20 + randInt(s, 14), house, genes: randomGenes(data, s, C.HOUSES[house].gift), role: 'held' });
  Object.assign(p, { born: 1 + randInt(s, 360), fights: 0, due: 0, done: {}, gear: [] }); p.discipline = l[0]; freshFor(data, s, p, rand(s) < 0.6 ? 'rare' : 'epic'); grow(data, s, p); raise(data, s, p, lv); giveFace(data, s, p);
  p.bonus[C.DISCIPLINES[p.discipline].main] += 3; p.bonus.vigor += 2; // worth the journey
  return p;
}
export function join(s, p) { p.role = 'fighter'; p.joined = s.day; for (const o of s.people) if (o !== p && o.role === 'fighter') s.bonds[pairKey(o.id, p.id)] = 1; }
