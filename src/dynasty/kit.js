// The join between people and the fight (eight-year era only): what a character knows, what their
// stats, age, bonds and traits make of them in combat, the enemy of the year, and what the fight did
// to them. Pure; the fight itself is src/combat/sim.js.
import { strength as strengthOf, gearWorth, gearStats, gearGuard, forFight } from './gear.js';
import { pick, shuffle, randInt } from './rng.js';
import { byId, bond, stat, ageFactor, gifts } from './people.js';
import { power } from './battle.js';
import { learnable, dealKit, dealGrowth, dealGift } from './library.js';
import { runFight, fightDigest } from '../combat/sim.js';
import { SLOTS } from '../combat/data.js';
import { eraOf, yearIn, isBossYear } from './eras.js';

export const PLACES = SLOTS;
const AB = (data) => data.combat.abilities;
export const isReaction = (data, k) => AB(data)[k].type === 'reaction';
export const giftActions = (p) => p.gifted ?? []; // one for each gift, dealt at 16 (library.js)

// ---------- what a character knows ----------
export const allActions = (data, p) => (p.discipline ? learnable(data, p) : []);
export const lockedActions = (data, p) => allActions(data, p).filter((k) => !p.known.includes(k));
// Regular Actions a fighter can put in their order: the class's they know, and their gift's.
export const regulars = (data, p) => [...p.known.filter((k) => !isReaction(data, k)), ...giftActions(p)];
export const reactions = (data, p) => allActions(data, p).filter((k) => p.known.includes(k) && isReaction(data, k));

// ---------- bond reactions ----------
// The bond reactions someone has with these people: { which: [with whom] }. The rules are the sheet's; they always fire, once a round.
export function kinIn(s, p, mates) {
  const out = {}, tie = (k, o) => (out[k] ??= []).push(o.id);
  for (const o of mates) {
    if (o === p || o.id === p.id) continue;
    if (o.parents.includes(p.id)) tie('kinshield', o);
    if (p.married && p.partner === o.id) tie('vow', o);
    if (p.parents.some((x) => o.parents.includes(x))) tie('sibling', o);
    if (p.squireUnder === o.id) tie('student', o);
    if (s.pairs.some((x) => x.status === 'separated' && [x.a, x.b].includes(p.id) && [x.a, x.b].includes(o.id))) tie('rival', o);
  }
  return out;
}
// The same for a whole squad, as the squad screen lists it: [{ k, a, b }], each pair once. a has it with b (both, for the even ones).
export function bondsIn(s, people) {
  const out = [];
  for (const p of people) for (const [k, l] of Object.entries(kinIn(s, p, people))) for (const id of l) if (['kinshield', 'student'].includes(k) || !out.some((x) => x.k === k && x.a === id && x.b === p.id)) out.push({ k, a: p.id, b: id });
  return out;
}

// known: what they were dealt (library.js): two Regular Actions and one Reaction, a Prodigy one more. The gift's action takes the
// first place in the order, unless a third Regular Action is there to fill it.
export function learnClass(data, p, known) {
  if (data.grid) { Object.assign(p, { known: [...known], fresh: [], order: [...known], react: [], at: null }); return; }
  p.known = [...known];
  p.fresh = [...p.known, ...giftActions(p)];
  const own = p.known.filter((k) => !isReaction(data, k)), locked = own.find((k) => AB(data)[k].slot), rest = own.filter((k) => k !== locked);
  p.order = [giftActions(p)[0], ...rest, ...(locked ? [locked] : [])].slice(0, 3);
  if (locked) p.order[2] = locked;
  p.react = p.known.filter((k) => isReaction(data, k)).slice(0, data.real.reactSlots);
  p.at = null;
}
export const extraAt16 = (p) => (p.signs?.includes('prodigy') ? 1 : 0);
// Learn one more. A new Regular Action goes straight into the order, and first, so it is seen in the next fight unless the
// player moves it (the two that must be 3rd go 3rd): swapped = what it pushed out *(my call)*.
// What a new Regular Action would push out of the order. null: nothing. A reaction takes a free slot, or the oldest one's.
export function pushedOut(data, p, k) {
  if (waits(k)) return null;
  if (isReaction(data, k)) return p.react.length >= data.real.reactSlots ? p.react[0] : null;
  const lock = (x) => !!AB(data)[x].slot;
  return lock(k) || !lock(p.order[2]) ? p.order[2] : p.order[1];
}
// Defend and Focus only help beside the right action, so they wait in reserve until the player puts them in *(my call)*.
export const waits = (k) => k === 'defend' || k === 'focus';
export function learn(data, p, k) {
  p.known.push(k);
  if (waits(k)) return;
  (p.fresh ??= []).push(k);
  if (isReaction(data, k)) { const out = pushedOut(data, p, k); p.react = [...p.react.filter((x) => x !== out), k]; return; }
  const lock = (x) => !!AB(data)[x].slot, out = pushedOut(data, p, k), rest = p.order.filter((x) => x !== out);
  p.swapped = { in: k, out };
  p.order = lock(k) ? [...rest, k] : [k, ...rest];
}
// What a person of this age already knows: one unlock for each growth moment passed.
export function learnForAge(data, s, p, { trait } = {}) {
  dealGift(data, s, p);
  learnClass(data, p, dealKit(data, s, p.discipline, extraAt16(p)));
  const n = data.real.unlockAges.filter((a) => a < p.age || (a === p.age && !p.dueNow)).length;
  if (data.grid) data.grid.grown(data, s, p, n - (trait ? 1 : 0));
  else for (let i = 0; i < n - (trait ? 1 : 0); i++) learn(data, p, dealGrowth(data, s, p)[i % 2]); // whoever took a trait has learned one action fewer
  if (trait && !p.traits.includes(trait)) p.traits.push(trait);
  p.fresh = [];
  delete p.swapped;
}

export function orderProblem(data, p, order) {
  const own = regulars(data, p);
  if (!Array.isArray(order) || order.length !== 3 || new Set(order).size !== 3) return `${p.name} needs three different Regular Actions`;
  if (order.some((k) => !own.includes(k))) return `${p.name} does not know one of those actions`;
  const locked = order.findIndex((k, i) => AB(data)[k].slot && AB(data)[k].slot !== i + 1);
  return locked >= 0 ? `${AB(data)[order[locked]].name} must be 3rd` : null;
}
export function reactProblem(data, p, react) {
  if (!Array.isArray(react) || react.length > data.real.reactSlots || new Set(react).size !== react.length) return `${p.name} can have up to ${data.real.reactSlots} different Reactions ready`;
  return react.some((k) => !p.known.includes(k) || !isReaction(data, k)) ? `${p.name} does not know one of those Reactions` : null;
}

// ---------- from a person to a fighter ----------
// What someone gains in damage from who fights beside them, part by part (the squad screen shows the same numbers).
export function fromCompany(data, p, s, allies) {
  const P = data.pairing, mates = allies.filter((o) => o.id !== p.id), all = mates.reduce((a, o) => a + bond(s, p.id, o.id), 0) * P.bondBonusPerPoint;
  const bonds = Math.min(P.bondBonusCap, all), spouse = p.married && mates.some((o) => o.id === p.partner) ? P.marriedTogether : 0;
  const tactician = p.traits.includes('tactician') && mates.some((o) => bond(s, p.id, o.id) >= P.bondThreshold) ? data.real.traits.tactician : 0;
  return { bonds, most: all >= P.bondBonusCap, spouse, tactician, all: bonds + spouse + tactician };
}
// For the action texts (the fight reads the signature, the piece and the mastered action itself).
const fromSigns = (data, p) => { const o = {}; for (const f of [...(p.signs ?? []).map((x) => [data.combat.signs[x].fight, 1]), ...(p.gear ?? []).map((g) => [data.combat.gear[g.id].fight, strengthOf(data, g)])]) for (const k of ['critDamage', 'reactDamage', 'price', 'opener', 'bulk', 'gives']) if (f[0]?.[k]) o[k] = (o[k] ?? 0) + f[0][k] * f[1]; if (p.honed?.length) o.honed = p.honed; return o; };
// allies: who else is in the squad (bond bonuses). Every number the fight reads for them, already rounded.
export function fighterStats(data, p, s, allies = []) {
  const K = data.real.stats, c = data.combat.classes[p.discipline];
  const over = (k) => stat(data, p, k) - K.par;
  const age = ageFactor(data, p);
  const has = (t) => p.traits.includes(t);
  let together = allies.length ? fromCompany(data, p, s, allies).all : 0;
  if (s?.supplies?.dmg) together = (1 + together) * (1 + s.supplies.dmg) - 1; // Vengeance: a full fifth more, whatever their bonds add
  const main = data.content.DISCIPLINES[p.discipline].main;
  const sg = [...(p.signs ?? []).map((x) => data.combat.signs[x].stats ?? {}), ...gearStats(data, p)], sum = (k) => sg.reduce((a, x) => a + (x[k] ?? 0), 0); // signatures
  return {
    health: Math.round(data.real.healthUp * (1 + sum('health')) * c.health * Math.max(0.5, K.base.health + K.health * over('vigor')) * age),
    power: Math.round(c.power * Math.max(0.5, K.base.power + K.power * over(main)) * age * (1 + sum('power')) * (1 + p.ranks.discipline * data.real.rankPower) * (1 + together)),
    giftPower: Math.round(100 * Math.max(0.5, K.base.gift + K.gift * over('gift')) * age * (1 + p.unique) * (1 + sum('gift')) * (has('gifttouched') ? 1 + data.real.traits.gifttouched : 1) * (1 + together)),
    crit: Math.max(0, Math.round(c.crit + K.base.crit + K.crit * over('finesse') + (has('keeneye') ? 10 : 0) + sum('crit'))),
    dodge: Math.max(0, Math.round(c.dodge + K.dodge * over('finesse') + (has('swift') ? 10 : 0) + (has('untouched') ? 15 : 0) + sum('dodge'))),
    armor: c.armor + (has('battlehardened') ? 10 : 0) + Math.round(sum('armor')),
    agility: Math.round(c.agility + K.agility * over('finesse') + sum('agility')),
    presence: c.presence, ...fromSigns(data, p), ...(data.grid ? { ap: data.grid.aid(data, p), mastered: !!p.honed?.length } : {}),
    ...(has('savior') ? { heals: 1 + data.combat.reactions.savior / 100 } : {}), // for the action texts; the fight reads the trait itself
  };
}

// The Rating: how much this fighter is worth in a fight, roughly (the number on the character card, and what the bots go by).
export function strength(data, p, s) {
  if (!p.discipline) return 0;
  if (data.grid) return data.grid.strength(data, p, s);
  const f = fighterStats(data, p, null), lasts = f.health / (1 - f.armor / 100) / (1 - f.dodge / 100) / 110 / data.real.healthUp;
  const hits = (f.power / 100) * data.real.rating.offence[p.discipline] * (1 + f.crit * 0.0075) * 0.7 + (f.giftPower / 100) * 0.3;
  // Only what they have ready counts: the three Regular Actions of their order and their three Reactions.
  const W = data.real.rating.actions, extra = [...p.order, ...p.react].reduce((a, k) => a + (W[k] ?? 0), 0) + (p.signs ?? []).reduce((a, x) => a + data.combat.signs[x].worth, 0) + gearWorth(data, p) + data.real.rating.honed * (p.honed ?? []).filter((k) => p.order.includes(k) || p.react.includes(k)).length, perks = p.traits.filter((t) => ['giantslayer', 'savior', 'avenger', 'laststanding'].includes(t)).length + (p.mastery === 'secondwind' ? 1 : 0);
  return 50 * Math.sqrt(hits * lasts) * (1 + extra + 0.04 * perks);
}

// ---------- the enemy ----------
const parse = (text) => text.split(', ').map((x) => { const [at, cls] = x.split(' '); return { at, cls }; });
export function makeFoes(data, s) {
  if (data.grid) return data.grid.makeFoes(data, s);
  const R = data.real, y = s.year, F = R.foes, final = isBossYear(data, y), era = eraOf(data, y);
  const n = s.sizes[y];
  if (!final) return identityFoes(data, s, s.idents[y], n);
  const B = R.bosses[era], text = R.boss[n], idea = B.idea.replace('{n}', ['no', 'one', 'two', 'three', 'four', 'five'][n - 1]);
  // How many Reactions the squad knows between them, dealt one at a time to units in random order (a boss's own are extra).
  const places = parse(text), deal = shuffle(s, places.filter((u) => u.cls !== 'boss').map((u) => u.at)), knows = (at) => { let n = 0; for (let i = 0; i < Math.round(F.reactions[yearIn(data, y)] * deal.length); i++) if (deal[i % deal.length] === at) n++; return n; };
  const by = F.ease, own = (k) => Math.round((k * by)); // easier for everyone, and by how many a side
  const units = places.map(({ at, cls }) => {
    if (cls === 'boss') {
      return { cls: B.cls, at, name: B.name, boss: true, order: [...B.order], reactions: [...B.reactions], ...(B.signs ? { signs: [...B.signs] } : {}), stats: { ...B.stats, health: own(F.boss[era].health * R.healthUp * F.healthBy * (R.bossBy[n] ?? 1)), power: own(F.boss[era].power * F.powerBy * Math.sqrt(R.bossBy[n] ?? 1)) } };
    }
    const c = data.combat.classes[cls], all = R.guards[cls];
    const acts = all.filter((k) => !isReaction(data, k)), locked = acts.find((k) => AB(data)[k].slot);
    const free = shuffle(s, acts.filter((k) => k !== locked));
    return {
      cls, at, order: locked ? [...free, locked] : free, reactions: all.filter((k) => isReaction(data, k)).slice(0, knows(at)),
      stats: { health: own((R.healthUp * c.health * F.health[y] * F.healthBy) / 100), power: own((c.power * F.power[y] * F.powerBy) / 100) },
    };
  });
  return { name: B.name, idea, units, boss: final, seed: 1 + randInt(s, 999999) };
}
// A normal year's enemy: one of the seven identities (identities.js), at the year's strength.
export function identityFoes(data, s, id, n) {
  const I = data.real.identities[id], F = data.real.foes, y = s.year, count = I.count?.(n) ?? n;
  const by = F.ease * I.sizes[n], knows = y <= 2 ? 1 : 9, signs = (s.foeSigns?.[y] ?? []).map((x) => F.signSwap[id]?.[x] ?? x), more = (k) => signs.reduce((a, x) => a + (data.combat.signs[x].stats?.[k] ?? 0), 0); // in the first two years each has only its first Reaction *(my call)*
  const list = parse(I.squads[count]), alike = (n) => list.filter((x) => data.real.units[x.cls].name === n).length, units = list.map(({ at, cls: key }, i) => {
    const U = data.real.units[key], c = data.combat.classes[U.cls], S = U.stats ?? {}, whole = U.huge ? (n / count) * F.huge : 1; // a Champion stands for several: health by how many you field
    return {
      cls: U.cls, at, order: [...U.order], reactions: U.reactions.slice(0, knows), ...(U.name ? { name: alike(U.name) > 1 ? `${U.name} ${i + 1}` : U.name } : {}), ...(U.huge ? { huge: true } : {}), ...(U.perk ? { perk: { ...U.perk } } : {}),
      ...(signs.length ? { signs: [...signs] } : {}),
      stats: { health: Math.round(((data.real.healthUp * c.health * F.health[y]) / 100) * by * U.h * whole * F.healthBy), power: Math.round(((c.power * F.power[y]) / 100) * by * U.p * F.powerBy * (U.huge ? F.hugePower[n] : 1)), ...Object.fromEntries(Object.entries(S).map(([k, v]) => [k, c[k] + v])), ...Object.fromEntries(['crit', 'agility', 'dodge'].filter(more).map((k) => [k, c[k] + (S[k] ?? 0) + more(k)])), ...fromSigns(data, { signs }) }, // (what the signatures do to the numbers shown)
    };
  });
  return { name: I.name, idea: I.hint, id, signs, units, boss: false, seed: 1 + randInt(s, 999999) };
}

// Does this fighter, as they stand, bring something this enemy is weak to? (what the hint points at)
export function answersIt(data, id, p) {
  const A = data.real.identities[id].answers, ready = [...p.order, ...p.react];
  return A.classes.includes(p.discipline) || ready.some((k) => A.actions.includes(k) || (A.magic && AB(data)[k].magic && AB(data)[k].type === 'regular'));
}

// ---------- the squad ----------
// A plan is what the player hands in: [{ id, at, order }]. Why it is not allowed (a sentence), or null.
export function planProblem(data, s, q, plan) {
  if (data.grid) return data.grid.planProblem(data, s, q, plan);
  if (!Array.isArray(plan) || plan.some((u) => !u || typeof u !== 'object')) return 'not a squad';
  if (!plan.length) return 'pick at least one fighter';
  if (plan.length > q.size) return `more than ${q.size} fighters`;
  if (new Set(plan.map((u) => u.id)).size !== plan.length) return 'the same fighter twice';
  if (new Set(plan.map((u) => u.at)).size !== plan.length || plan.some((u) => !PLACES.includes(u.at))) return 'two fighters share a place';
  for (const u of plan) {
    if (!q.available.includes(u.id)) return 'someone who cannot fight this year';
    if (u.gear && (u.gear.length > 2 || plan.some((o) => o !== u && o.gear?.some((n) => u.gear.includes(n))))) return 'equipment that cannot be carried';
    const bad = orderProblem(data, byId(s, u.id), u.order) ?? (u.react ? reactProblem(data, byId(s, u.id), u.react) : null);
    if (bad) return bad;
  }
  return null;
}
// Where a new face stands: their class's row, first free place.
export function freePlace(data, p, taken) {
  const row = data.content.DISCIPLINES[p.discipline].row, order = row === 'F' ? ['F2', 'F1', 'F3', 'B2', 'B1', 'B3'] : ['B2', 'B1', 'B3', 'F2', 'F1', 'F3'];
  return order.find((at) => !taken.includes(at)) ?? null;
}
export function planFor(data, s, ids) {
  const plan = [];
  const ps = ids.map((id) => byId(s, id));
  // remembered places first, then the rest around them
  for (const p of ps) if (p.at && !plan.some((u) => u.at === p.at)) plan.push({ id: p.id, at: p.at, order: [...p.order], react: [...p.react] });
  for (const p of ps) if (!plan.some((u) => u.id === p.id)) plan.push({ id: p.id, at: freePlace(data, p, plan.map((u) => u.at)), order: [...p.order], react: [...p.react] });
  return plan;
}
// What the setup screen opens with: last year's squad, less anyone who cannot fight. In year 1, a sensible squad.
export function openingPlan(data, s, q, suggest) {
  const ids = (s.lastSquad ?? suggest()).filter((id) => q.available.includes(id)).sort((a, b) => worth(data, byId(s, b), s) - worth(data, byId(s, a), s)).slice(0, q.size); // a smaller fight than last year's: the strongest of them
  return planFor(data, s, ids);
}

// ---------- the fight ----------
export function squadUnits(data, s, plan) {
  const people = plan.map((u) => byId(s, u.id));
  return plan.map((u, i) => {
    const p = people[i];
    const marks = ['giantslayer', 'savior', 'avenger', 'laststanding'].filter((t) => p.traits.includes(t));
    if (p.mastery === 'secondwind') marks.push('secondwind');
    return {
      cls: p.discipline, at: u.at, order: [...u.order], name: p.name, ref: p.id, gift: gifts(p)[0], reactions: [...(u.react ?? p.react)], signs: [...(p.signs ?? [])], gear: forFight(data, p), honed: [...(p.honed ?? [])], kin: kinIn(s, p, people), fresh: [...(p.fresh ?? [])], traits: marks,
      bonded: people.filter((o) => o !== p && bond(s, o.id, p.id) >= data.pairing.bondThreshold).map((o) => o.id),
      stats: fighterStats(data, p, s, people), shield: Math.round(gearGuard(data, p)),
    };
  });
}
const people = (data, s, plan, id) => plan.some((x) => x.id !== id && bond(s, x.id, id) >= data.pairing.bondThreshold); // fights beside someone they are bonded to
export function realBattle(data, s, plan, { log = true } = {}) {
  if (data.grid) return data.grid.battle(data, s, plan);
  const foes = structuredClone(s.foes);
  const fight = runFight(data.combat, [squadUnits(data, s, plan), foes.units], foes.seed, { log });
  const win = fight.winner === 0;
  const mine = fight.units.filter((u) => u.side === 0), fell = fight.fallen.filter((id) => mine.some((u) => u.id === id));
  const react = (u) => Object.entries(u.tally.uses).filter(([k]) => AB(data)[k]?.type === 'reaction');
  return {
    real: true, win, boss: foes.boss, foes, fight, digest: log ? fightDigest(fight.events) : null, rounds: fight.rounds, turn: fight.turn,
    reactions: fight.units.reduce((a, u) => a + react(u).reduce((b, [, n]) => b + n, 0), 0), bySide: [0, 1].map((d) => fight.units.filter((u) => u.side === d).reduce((a, u) => a + react(u).reduce((b, [, n]) => b + n, 0), 0)),
    acts: fight.units.reduce((a, u) => a + Object.entries(u.tally.uses).reduce((b, [k, n]) => b + (AB(data)[k]?.type === 'regular' ? n : 0), 0), 0),
    fighters: mine.map((u) => ({
      id: u.ref, unit: u.id, name: u.name, cls: data.combat.classes[u.cls].name, kills: u.tally.kills, damage: u.tally.damage, healing: u.tally.healing, uses: { ...u.tally.uses }, dealt: u.tally.dealt, healed: u.tally.healed, stopped: u.tally.stopped, denied: u.tally.denied, missed: u.tally.missed, fellAt: u.alive ? null : u.tally.fellAt, order: plan.find((x) => x.id === u.ref).order,
      reactions: react(u), perks: u.tally.perks, turned: u.deeds.turned, saves: u.deeds.saves, avenged: u.deeds.avenged, bossKill: u.deeds.bossKill,
      untouched: u.deeds.took === 0, fell: !u.alive, downed: !u.alive, lastStanding: win && u.alive && mine.length > 1 && mine.filter((x) => x.alive).length === 1,
      bonded: people(data, s, plan, u.ref), share: 0, actives: 0,
    })),
  };
}

// What someone did for the squad in a fight, in points: harm done, healing given, harm stopped. Both result screens name the same best fighter by it.
export const impact = (t) => t.damage + t.healing + Object.values(t.stopped ?? {}).reduce((a, n) => a + n, 0);

// Who of yours fell first, when, and to what (an ability, or 'burn'): read from the fight's own events. Null if nobody fell.
export function firstFall(rep) {
  const E = rep.fight.events, mine = new Set(rep.fighters.map((f) => f.unit)), i = E.findIndex((e) => e.t === 'death' && mine.has(e.u));
  if (i < 0) return null;
  const before = E.slice(0, i).reverse(), when = before.find((e) => e.t === 'turn'), hurt = before.find((e) => (e.t === 'burn' && e.u === E[i].u) || (e.t === 'hits' && e.hits.some((h) => h.to === E[i].u && h.kind === 'hit')));
  return { unit: E[i].u, round: when?.round ?? 1, turn: when?.n ?? 1, by: hurt?.t === 'hits' ? hurt.by : null, k: hurt?.t === 'hits' ? hurt.k : hurt?.poison ? 'poison' : 'burn' };
}

// How strong someone is, in either era: the Rating on the character card, and what the bots go by.
export const worth = (data, p, s) => (data.real ? strength(data, p, s) : power(data, p, s));
