// Two players for npm run sim and the check: a sensible picker and a random picker.
// A bot gets (data, s) with s.pending set and returns the choice choose() expects.
import { rand, randInt, shuffle } from './rng.js';
import { byId, fighters, children, pairKey, bond, stat, bestStat, gifts, related } from './people.js';
import { worth as power, planFor, regulars, reactions, answersIt } from './kit.js';
import { lineupBlockers } from './sim.js';
import { allPieces, trainAction, canLearn, canMaster } from './gear.js';
import { COMBAT } from '../combat/data.js';
import { ACTION_WORTH as ERA_WORTH } from './era8.js';

// The random bot uses its own rng stream so its picks never shift the game's own rolls.
export function randomBot(data, s) {
  const q = s.pending;
  const r = (s.botRng ??= { rng: (s.seed * 7919 + 13) >>> 0 || 1 });
  if (q.type === 'lineup') return data.real ? randomPlan(data, s, r, q) : validLineup(s, shuffle(r, q.available), q.size);
  for (;;) { const i = randInt(r, q.options.length); if (!q.options[i].dear && q.options[i].kind !== 'back') return i; }
}

// The first three of a list that make an order: only one of them may be an action that must be 3rd.
function topThree(data, list) { const out = [], slot = (k) => data.combat.abilities[k].slot; for (const k of list) if (out.length < 3 && !(slot(k) && out.some(slot))) out.push(k); return out; }
// Anyone, anywhere, in any order the rules allow.
function randomPlan(data, s, r, q) {
  const at = shuffle(r, ['F1', 'F2', 'F3', 'B1', 'B2', 'B3']);
  const ids = validLineup(s, shuffle(r, q.available), q.size), gear = Object.fromEntries(ids.map((id) => [id, []]));
  for (const g of allPieces(s)) { const l = ids.filter((id) => gear[id].length < 2 && !gear[id].some((x) => x.id === g.id)); if (l.length) gear[l[randInt(r, l.length)]].push(g); }
  return ids.map((id, i) => {
    const own = topThree(data, shuffle(r, regulars(data, byId(s, id)))), locked = own.find((k) => data.combat.abilities[k].slot);
    return { id, at: at[i], gear: gear[id].map((g) => g.n), order: locked ? [...own.filter((k) => k !== locked), locked] : own };
  });
}
// Sensible: uses what was just learned, stands in the class's own row, and an order that opens with damage to many and keeps finishing blows for last.
// What an action is worth to someone who knows nothing about the enemy, and which come early in the order: both read off what it does.
const TIER = { high: 9, medium: 7, low: 5 };
export const WORTH = {}, EARLY = {};
for (const [k, a] of Object.entries(COMBAT.abilities)) if (a.type === 'regular') {
  WORTH[k] = 5 + 40 * (ERA_WORTH[k] ?? 0); EARLY[k] = a.slot ? 9 : a.hits && a.hits !== 'one' ? 1 : a.steals || a.chills ? 2 : a.shield || a.self ? 3 : a.healing ? 6 : 10 - (TIER[a.damage] ?? 5);
}
// Reads the hint: an action this year's enemy is weak to is worth more.
export function sensiblePlan(data, s, ids) {
  const I = data.real.identities[s.foes?.id]?.answers, hint = (k) => (I && (I.actions.includes(k) || (I.magic && data.combat.abilities[k].magic)) ? 4 : 0), W = data.real.rating.actions;
  return planFor(data, s, ids).map((u) => {
    const p = byId(s, u.id);
    const fresh = (k) => (p.fresh?.includes(k) ? 5 : 0), three = topThree(data, [...regulars(data, p)].sort((a, b) => WORTH[b] + fresh(b) + hint(b) - WORTH[a] - fresh(a) - hint(a) || (a < b ? -1 : 1)));
    const react = [...reactions(data, p)].sort((a, b) => (W[b] ?? 0) * 40 + fresh(b) + hint(b) - (W[a] ?? 0) * 40 - fresh(a) - hint(a) || (a < b ? -1 : 1)).slice(0, data.real.reactSlots);
    return { ...u, react, order: three.sort((a, b) => EARLY[a] - EARLY[b] - (data.combat.abilities[a].slot ? 0 : fresh(a)) + (data.combat.abilities[b].slot ? 0 : fresh(b)) || (a < b ? -1 : 1)) };
  });
}

// Who carries what: each piece, the most useful first, to whoever in the squad it adds the most to.
export function shareOut(data, s, ids) {
  const got = Object.fromEntries(ids.map((id) => [id, []])), base = ids.map((id) => ({ ...byId(s, id), gear: [] }));
  const adds = (p, g) => power(data, { ...p, gear: [...p.gear, g] }, s) - power(data, p, s), left = [...allPieces(s)];
  while (left.length) {
    let best = null;
    for (const g of left) for (const p of base) if (p.gear.length < 2 && !p.gear.some((x) => x.id === g.id)) { const v = adds(p, g); if (!best || v > best.v + 1e-9) best = { v, g, p }; }
    if (!best) break;
    best.p.gear.push(best.g); got[best.p.id].push(best.g.n); left.splice(left.indexOf(best.g), 1);
  }
  return got;
}
const pieceValue = (data, s, id) => { const f = fighters(s).sort((a, b) => power(data, b, s) - power(data, a, s)).slice(0, 4); return Math.max(...f.map((p) => { const bare = { ...p, gear: [] }; return (power(data, { ...bare, gear: [{ id, n: 0, past: [] }] }, s) - power(data, bare, s)) * (allPieces(s).filter((g) => g.id === id).length ? 0.6 : 1); })); };

// Take people in order, skipping anyone kept apart from someone already in.
function validLineup(s, order, size) {
  const out = [];
  for (const id of order) {
    if (out.length >= size) break;
    if (out.includes(id)) continue;
    if (lineupBlockers(s, out, id).length) continue;
    out.push(id);
  }
  return out;
}

// How much stronger the subject gets from a growth option: apply it to a copy and compare.
function gain(data, s, p, mutate) {
  const before = power(data, p, s);
  const copy = structuredClone(p);
  mutate(copy);
  return power(data, copy, s) - before;
}

// Worth keeping: strength now, plus the good years still ahead, plus being the last of a domain.
function keepValue(data, s, p) {
  if (data.real) return power(data, p, s); // eight years are too short to wait for the young: the weakest goes
  const yearsLeft = Math.max(0, data.aging.declineFrom + 5 - p.age);
  return power(data, p, s) * (1 + yearsLeft / 15) * (lastOfDomain(data, s, p) ? 1.5 : 1);
}
const lastOfDomain = (data, s, p) => gifts(p).some((g) => fighters(s).filter((f) => gifts(f).includes(g)).length === 1);
const missingDomain = (data, s, p) => gifts(p).some((g) => !fighters(s).some((f) => gifts(f).includes(g)));

export function sensibleBot(data, s) {
  const q = s.pending;
  const C = data.content;
  const G = data.growth;
  const p = q.subject ? byId(s, q.subject) : null;
  const best = (scores) => scores.indexOf(Math.max(...scores));
  switch (q.type) {
    case 'lineup': {
      if (data.grid) return data.grid.botPlan(data, s);
      const fit = (id) => power(data, byId(s, id), s) * (data.real && s.foes.id && answersIt(data, s.foes.id, byId(s, id)) ? 1.12 : 1);
      const strong = [...q.available].sort((a, b) => fit(b) - fit(a));
      let squad = validLineup(s, strong, q.size);
      // Breeding nudge: field a free, unrelated man and woman together if both are among the strongest few.
      const top = strong.slice(0, q.size + 2).map((id) => byId(s, id)).filter((x) => !x.partner && x.age >= data.pairing.minAge);
      let pair = null;
      for (const a of top) for (const b of top) if (a.sex === 'm' && b.sex === 'f' && !a.apart.includes(b.id) && !related(s, a, b) && (!pair || bond(s, a.id, b.id) > bond(s, pair[0].id, pair[1].id))) pair = [a, b];
      if (pair && children(s).length < 6) {
        const want = pair.map((x) => x.id);
        const rest = squad.filter((id) => !want.includes(id));
        squad = validLineup(s, [...want, ...rest.slice(0, q.size - 2), ...strong], q.size);
      }
      if (!data.real) return squad;
      const gear = shareOut(data, s, squad);
      return sensiblePlan(data, s, squad).map((u) => ({ ...u, gear: gear[u.id] }));
    }
    case 'firststeps': case 'giftwakes': {
      const table = q.type === 'firststeps' ? C.UPBRINGINGS : C.TUTORS;
      const known = q.type === 'firststeps' ? q.reveal.stats : C.STATS;
      const top = bestStat(data, p, known);
      return best(q.options.map((o) => {
        const t = table[o.kind];
        let v = (t.add?.[top] ?? 0) * 2 + Object.values(t.add ?? {}).reduce((a, x) => a + x, 0);
        if (t.randomStats) v += t.randomStats * t.each + (t.innateTrait ? 1.5 : 0);
        if (t.learnTrait) v += 1;
        return v + rand(s.botNoise ??= { rng: s.seed + 99 }) * 0.5;
      }));
    }
    case 'squire': {
      const top = bestStat(data, p);
      return best(q.options.map((o) => (o.kind === top ? 3 : 0) + (byId(s, o.fighter).mastery === 'teacher' ? 2 : 0) + power(data, byId(s, o.fighter), s) / 100));
    }
    case 'comingofage':
      return best(q.options.map((o) => (data.real ? classNeed(data, s, o.kind) : 0) + gain(data, s, p, (c) => {
        c.discipline = o.kind;
        if (data.real) { c.known = o.learns; c.order = o.learns.filter((k) => data.combat.abilities[k].type === 'regular'); c.react = o.learns.filter((k) => data.combat.abilities[k].type === 'reaction'); }
        if (o.tags.includes('parent')) c.bonus[C.DISCIPLINES[o.kind].main] += G.parentClassStat;
        if (o.tags.includes('mentor')) c.ranks.discipline += G.mentorRank;
        if (o.tags.includes('fit')) c.unique += G.fitUnique;
      })));
    case 'seasoned':
      return best(q.options.map((o, i) => {
        if (o.kind === 'unlock') return gain(data, s, p, (c) => c.known.push(o.action)) + 2 - i * 0.1; // the kits list the most useful first
        if (o.kind === 'deed' || o.kind === 'general') return gain(data, s, p, (c) => c.traits.push(o.trait)) + (o.trait === 'giantslayer' ? 5 : 0) + 0.5;
        if (o.kind === 'training') return gain(data, s, p, (c) => { c.bonus[o.stat] += G.training; });
        return gain(data, s, p, (c) => { c.ranks[o.which]++; });
      }));
    case 'mastery':
      return best(q.options.map((o) => {
        if (o.kind === 'unlock') return gain(data, s, p, (c) => c.known.push(o.action)) + 2;
        if (o.kind === 'signature') return gain(data, s, p, (c) => { c.unique += G.signature; });
        if (o.kind === 'paragon') return gain(data, s, p, (c) => { c.bonus[data.content.DISCIPLINES[c.discipline].main] += G.paragon; });
        if (o.kind === 'secondwind') return power(data, p, s) * 0.08;
        return children(s).length >= 3 ? power(data, p, s) * 0.06 : 0;
      }));
    case 'stepsdown': return best(q.options.map((o) => -keepValue(data, s, byId(s, o.fighter))));
    case 'growingclose': {
      const [a, b] = [byId(s, q.subject), byId(s, q.subject2)];
      return children(s).length < 6 && Math.max(a.age, b.age) < 50 ? 0 : 1;
    }
    case 'childborn': return best(q.options.map((o) => -power(data, byId(s, o.parent), s)));
    case 'anotherchild': {
      if (children(s).length >= 5 || fighters(s).length <= 6) return q.options.length - 1;
      return best(q.options.map((o) => (o.kind === 'notnow' ? -1e9 : -power(data, byId(s, o.parent), s))));
    }
    case 'recruiting': return best(q.options.map((o) => (!o.recruit ? 0 : power(data, o.recruit, s)) * (o.recruit && missingDomain(data, s, o.recruit) ? 1.5 : 1)));
    case 'spoils': if (data.real) return best(q.options.map((o) => pieceValue(data, s, o.gear)));
    // falls through (the 20-year version)
    case 'supplies': {
      const pref = s.year + 1 === data.era.bossEvery ? ['whetstones', 'scouts', 'bandages', 'banners'] : ['banners', 'whetstones', 'scouts', 'bandages'];
      return best(q.options.map((o) => -pref.indexOf(o.kind)));
    }
    case 'rally': { const hurt = s.people.filter((p) => p.role === 'fighter' && p.hurtUntil > s.year).length; return best(q.options.map((o) => ({ vengeance: 3, medics: hurt * 1.6, sword: 2.5, secondchance: 1 })[o.kind])); }
    case 'shop': return best(q.options.map((o) => (o.kind === 'leave' ? 0 : o.dear ? -1 : pieceValue(data, s, o.gear))));
    case 'training': case 'secondchance': return 0; // the strongest: the list starts with them
    case 'drill': {
      const v = (kind) => { const l = drillGains(data, s, p, kind); return l.length ? Math.max(...l) : -1; };
      return best(q.options.map((o) => (o.kind === 'back' ? -99 : v(o.kind))));
    }
    case 'drillpick': { const l = drillGains(data, s, p, q.how, q.options.filter((o) => o.action).map((o) => o.action)); return l.indexOf(Math.max(...l)); }
    default: return 0; // no-pick cards: Continue
  }
}

// What each pick of a training session adds to a fighter, in the card's own order.
function drillGains(data, s, p, how, dealt = null) { // dealt: the three on the card; before it is dealt, a guess at the middle of what may come
  if (how === 'learn' && !dealt) { const l = drillGains(data, s, p, how, canLearn(data, p).map((x) => x.k)).sort((a, b) => b - a); return l.length ? [l[Math.floor(l.length / 4)]] : []; }
  if (how === 'learn') return dealt.map((k) => gain(data, s, p, (c) => trainAction(data, c, k)));
  if (how === 'master') return canMaster(data, p).map((k) => gain(data, s, p, (c) => { (c.honed ??= []).push(k); }) * (1 + 3 * (data.real.rating.actions[k] ?? 0)));
  return data.content.STATS.map((k) => gain(data, s, p, (c) => { c.bonus[k] += data.real.economy.trainStat; }));
}

// Eight-year era: a squad wants a front row and one healer, so a class nobody has is worth a little more.
function classNeed(data, s, d) {
  const row = data.content.DISCIPLINES[d].row, fs = fighters(s);
  return (fs.some((f) => f.discipline === d) ? 0 : 6) + (fs.filter((f) => data.content.DISCIPLINES[f.discipline].row === row).length < 3 ? 6 : 0);
}

export const BOTS = { sensible: sensibleBot, random: randomBot };
