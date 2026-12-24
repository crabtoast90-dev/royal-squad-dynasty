// What a signature is worth: the same squad, enemy and dice with and without it on one fielded adult, played by the sensible player,
// against enemies made hard enough that wins are a coin flip. Then the builds: a signature alone, the actions (and equipment) that go
// with it alone, and both together. node scripts/signs.mjs [fights] [which,...]
import { ERA8 as BASE } from '../src/dynasty/era8.js';
import { newEra } from '../src/dynasty/sim.js';
import { fighters, gifts } from '../src/dynasty/people.js';
import { identityFoes, realBattle, worth } from '../src/dynasty/kit.js';
import { sensiblePlan } from '../src/dynasty/bots.js';
import { pick, shuffle } from '../src/dynasty/rng.js';

const D = structuredClone({ ...BASE, real: { ...BASE.real, identities: null } }); D.real.identities = BASE.real.identities; D.real.foes.ease *= +(process.env.EASE ?? 0.97);
export const BUILDS = {
  echo: { cls: 'mage', order: ['fireball', 'missile', 'pyroblast'], gear: ['twinned', 'crown'] },
  executioner: { cls: 'rogue', order: ['eviscerate', 'stab', 'twinstrike'], react: ['executor'], gear: ['axe', 'whetstone'] },
  unshakable: { cls: 'warrior', react: ['parry', 'retaliate', 'enrage'], gear: ['glove', 'crown'] },
  livingflame: { gift: 'fire', order: ['inferno', 'combust'], react: ['fanflames'], gear: ['focus', 'brand'] },
  winter: { gift: 'frost', order: ['icebreaker', 'blizzard'], react: ['coldsnap'], gear: ['focus', 'crest'] },
  stormeye: { gift: 'storm', order: ['tempest', 'stormspear'], react: ['firstbolt'], gear: ['focus', 'boots'] },
  dawn: { gift: 'light', order: ['sunburst', 'truelight'], react: ['soothing'], gear: ['focus', 'plate'] },
  bastion: { cls: 'warrior', order: ['slash', 'brace', 'momentous'], react: ['parry', 'retaliate'], gear: ['plate', 'crest'] },
  whirlwind: { cls: 'hunter', order: ['shoot', 'piercing', 'deadly'], react: ['mark'], gear: ['whetstone', 'twinned'] },
  ascendant: { cls: 'paladin', order: ['crusader', 'faith', 'judgment'], react: ['retribution'], gear: ['plate', 'vial'] },
  titan: { cls: 'warrior', order: ['slash', 'reckless', 'momentous'], gear: ['plate', 'twinned'] },
};
export function measure(id, n, { build = false, gear = false } = {}) {
  const X = D.combat.signs[id], B = BUILDS[id], r = { rng: 4242 }, out = { none: 0, sign: 0, kit: 0, both: 0 }; let s, done = 0;
  for (let i = 0; done < n && i < n * 6; i++) {
    if (i % 25 === 0) s = newEra(D, 9000 + i);
    s.year = 3 + (i % 5); const size = 2 + (i % 5), ids = Object.keys(D.real.identities).filter((k) => k !== 'swarm' || size > 2);
    const fs = shuffle(r, fighters(s)), may = fs.filter((p) => (!X.gift || gifts(p).includes(X.gift)) && (!build || !B.cls || p.discipline === B.cls) && (id !== 'ageless' || p.age > 20)); if (!may.length) continue;
    const star = may[0], rest = fs.filter((p) => p !== star).sort((a, b) => worth(D, b, s) - worth(D, a, s)).slice(0, size - 1), old = structuredClone(star), age = star.age; done++;
    s.sizes[s.year] = size; s.foes = identityFoes(D, s, pick(r, ids), size);
    const go = (sign, kit) => {
      Object.assign(star, structuredClone(old)); star.signs = sign ? [id] : []; if (id === 'prodigy') star.age = 18;
      if (kit) {
        const own = [...(B.order ?? []), ...star.order.filter((k) => !B.order?.includes(k))], slot = (k) => D.combat.abilities[k].slot, o = [];
        for (const k of own) if (o.length < 3 && !(slot(k) && o.some(slot))) o.push(k);
        star.known = [...new Set([...star.known, ...own, ...(B.react ?? [])])]; star.order = o.filter((k) => !slot(k)).concat(o.filter(slot)); star.react = [...new Set([...(B.react ?? []), ...star.react])].slice(0, 3);
        if (gear) star.gear = B.gear.map((g, n) => ({ n, id: g, past: [] }));
      } else if (sign && id === 'prodigy') star.react = star.react.slice(0, 3);
      star.at = null; const plan = sensiblePlan(D, s, [star, ...rest].map((p) => p.id)); if (kit) { const u = plan.find((x) => x.id === star.id); u.order = star.order; u.react = star.react; }
      return realBattle(D, s, plan, { log: false }).win;
    };
    out.none += go(0, 0); out.sign += go(1, 0); if (build) { out.kit += go(0, 1); out.both += go(1, 1); }
    Object.assign(star, old); star.age = age;
  }
  for (const k in out) out[k] = (100 * out[k]) / done; return { ...out, n: done };
}
if (process.argv[1].endsWith('signs.mjs')) {
  const n = +(process.argv[2] ?? 600), list = process.argv[3] ? process.argv[3].split(',') : Object.keys(D.combat.signs);
  for (const id of list) { const m = measure(id, n), b = BUILDS[id] ? measure(id, n, { build: true, gear: !!D.combat.gear }) : null, f = (x) => `${x >= 0 ? '+' : ''}${x.toFixed(1)}`; console.log(`${id} (${D.combat.signs[id].rarity}) from ${m.none.toFixed(0)}%: ${f(m.sign - m.none)}${b ? ` | build: sign ${f(b.sign - b.none)}, kit ${f(b.kit - b.none)}, both ${f(b.both - b.none)}` : ''}`); }
}
