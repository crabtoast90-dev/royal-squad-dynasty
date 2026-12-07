// Two players for npm run sim and the check: a sensible picker and a random picker.
// A bot gets (data, s) with s.pending set and returns the choice choose() expects.
import { rand, randInt, shuffle } from './rng.js';
import { byId, fighters, children, pairKey, bond, stat, bestStat, gifts, related } from './people.js';
import { power } from './battle.js';
import { lineupBlockers } from './sim.js';

// The random bot uses its own rng stream so its picks never shift the game's own rolls.
export function randomBot(data, s) {
  const q = s.pending;
  const r = (s.botRng ??= { rng: (s.seed * 7919 + 13) >>> 0 || 1 });
  if (q.type === 'lineup') return validLineup(s, shuffle(r, q.available), q.size);
  return randInt(r, q.options.length);
}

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
      const strong = [...q.available].sort((a, b) => power(data, byId(s, b), s) - power(data, byId(s, a), s));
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
      return squad;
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
      return best(q.options.map((o) => gain(data, s, p, (c) => {
        c.discipline = o.kind;
        if (o.tags.includes('parent')) c.bonus[C.DISCIPLINES[o.kind].main] += G.parentClassStat;
        if (o.tags.includes('mentor')) c.ranks.discipline += G.mentorRank;
        if (o.tags.includes('fit')) c.unique += G.fitUnique;
      })));
    case 'seasoned':
      return best(q.options.map((o) => {
        if (o.kind === 'deed' || o.kind === 'general') return gain(data, s, p, (c) => c.traits.push(o.trait)) + (o.trait === 'giantslayer' ? 5 : 0) + 0.5;
        if (o.kind === 'training') return gain(data, s, p, (c) => { c.bonus[o.stat] += G.training; });
        return gain(data, s, p, (c) => { c.ranks[o.which]++; });
      }));
    case 'mastery':
      return best(q.options.map((o) => {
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
    case 'recruiting': return best(q.options.map((o) => power(data, o.recruit, s) * (missingDomain(data, s, o.recruit) ? 1.5 : 1)));
    case 'spoils': {
      const pref = s.year + 1 === data.era.bossEvery ? ['whetstones', 'scouts', 'bandages', 'banners'] : ['banners', 'whetstones', 'scouts', 'bandages'];
      return best(q.options.map((o) => -pref.indexOf(o.kind)));
    }
    default: return 0; // no-pick cards: Continue
  }
}

export const BOTS = { sensible: sensibleBot, random: randomBot };
