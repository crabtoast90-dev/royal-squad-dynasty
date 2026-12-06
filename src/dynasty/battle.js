// PLACEHOLDER auto-battle (Lane B owns this file). Resolves one fight in rounds so the year
// can report kills, downs and deeds. It reads the real abilities from content.js and turns
// each class's unique effect into rough numbers (`battle` blocks). It is not combat design.
import { rand } from './rng.js';
import { stat, ageFactor, gifts, bond, isDual } from './people.js';

const scaled = (data, p, ability, f) => {
  let v = ability.base;
  for (const [k, c] of Object.entries(ability.scale)) v += c * stat(data, p, k) * f;
  return v;
};

// One fighter's numbers for a fight (also used by the bots to judge strength).
export function combatant(data, p, s, squad = []) {
  const { content, battle: B, growth: G, pairing: P } = data;
  const f = ageFactor(data, p);
  const disc = content.DISCIPLINES[p.discipline];
  const doms = gifts(p).map((g) => content.DOMAINS[g]);
  const strength = data.genes.giftStrengthMult[p.genes.giftStrength];
  const uniq = {};
  const uniqMult = 1 + p.unique;
  for (const g of gifts(p)) for (const [k, v] of Object.entries(content.CLASSES[g][p.discipline].battle)) {
    uniq[k] = typeof v === 'number' && !['every', 'aoe'].includes(k) ? (uniq[k] ?? 0) + v * uniqMult : v;
  }
  const tb = {}; // general traits' placeholder battle effects
  for (const t of p.traits) for (const [k, v] of Object.entries(content.TRAITS[t]?.battle ?? {})) tb[k] = (tb[k] ?? 0) + v;
  let dmgMult = 1 + (uniq.dmg ?? 0);
  if (s && squad.length) {
    let bonds = 0;
    for (const o of squad) if (o.id !== p.id) bonds += bond(s, p.id, o.id);
    dmgMult += Math.min(P.bondBonusCap, bonds * P.bondBonusPerPoint);
    if (p.married && squad.some((o) => o.id === p.partner)) dmgMult += P.marriedTogether;
    if (tb.bondedDmg && squad.some((o) => o.id !== p.id && bond(s, p.id, o.id) >= P.bondThreshold)) dmgMult += tb.bondedDmg;
  }
  const gStat = stat(data, p, 'gift') * f;
  return {
    id: p.id,
    hp: Math.round((B.hpBase + B.hpPerVigor * stat(data, p, 'vigor')) * f),
    disc: scaled(data, p, disc.ability, f) * (1 + p.ranks.discipline * G.rankUp),
    hits: disc.ability.hits,
    discShield: disc.ability.shield ? disc.ability.shield.base + disc.ability.shield.scale.vigor * stat(data, p, 'vigor') * f : 0,
    giftAbilities: doms.map((d) => ({ ...d.ability, value: scaled(data, p, d.ability, f) * strength * (1 + p.ranks.gift * G.rankUp + (tb.gift ?? 0)) })),
    guard: tb.guard ?? 0,
    gStat,
    uniq,
    dmgMult,
    crit: B.baseCrit + (uniq.crit ?? 0) + (tb.crit ?? 0),
    dodge: (uniq.dodge ?? 0) + (tb.dodge ?? 0) + (p.traits.includes('untouched') ? B.untouchedDodge : 0),
    healMult: p.traits.includes('savior') ? 1 + B.savior : 1,
    weight: disc.tanky ? B.tankWeight : disc.frail ? B.frailWeight : 1,
    secondWind: p.mastery === 'secondwind',
    giantslayer: p.traits.includes('giantslayer'),
    avenger: p.traits.includes('avenger'),
    lastStand: p.traits.includes('laststanding'),
    dual: isDual(p),
  };
}

// Rough strength of one fighter, for the bots: damage per round times staying power.
export function power(data, p, s) {
  if (!p.discipline) return 0;
  const c = combatant(data, p, s);
  const gift = c.giftAbilities.reduce((a, g) => a + (g.kind === 'heal' ? g.value * 0.8 : g.value * Math.min(g.targets, 2)), 0) / c.giftAbilities.length;
  const active = c.uniq.every ? (c.disc * c.hits * (c.uniq.mult ?? 1) * (1 + (c.uniq.aoe ?? 0) * 0.6)) / c.uniq.every : 0;
  const perRound = (c.disc * c.hits + gift) / 2 * c.dmgMult * (1 + c.crit * 0.5) + active + (c.uniq.heal ?? 0) * c.gStat + (c.uniq.counter ?? 0) * c.gStat;
  return perRound * Math.sqrt(c.hp / 60 / (1 - c.guard)) * (1 + c.dodge);
}

export function enemiesFor(data, year) {
  const E = data.battle.enemies;
  const era = Math.floor((year - 1) / data.era.bossEvery); // later eras: enemies return in stronger forms
  const scale = (1 + E.growth) ** ((year - 1) % data.era.bossEvery) * (1 + data.era.eraStep) ** era;
  const isBoss = year % data.era.bossEvery === 0;
  const list = [];
  const count = isBoss ? data.battle.boss.adds : E.count + Math.floor((year - 1) / E.countEvery);
  for (let i = 0; i < count; i++) list.push({ id: `e${i}`, kind: 'foe', hp: Math.round(E.hp * scale), atk: E.atk * scale });
  if (isBoss) list.unshift({ id: 'boss', kind: 'boss', hp: Math.round(data.battle.boss.hp * scale), atk: data.battle.boss.atk * scale });
  return { isBoss, list };
}

// Resolve a fight. Returns the report; changes nothing in s except the rng.
export function resolveBattle(data, s, squadPeople, year, supplies = {}) {
  const B = data.battle;
  const { isBoss, list } = enemiesFor(data, year);
  const foes = list.map((e) => ({ ...e, hp: Math.round(e.hp * (1 + (supplies.foeHp ?? 0))), maxHp: e.hp, slowed: false, frozen: false, downed: [] }));
  const team = squadPeople.map((p) => {
    const c = combatant(data, p, s, squadPeople);
    return { ...c, person: p, maxHp: c.hp, shield: supplies.shield ?? 0, up: true, taken: 0, dealt: 0, kills: 0, saves: 0, bossKill: false, avenged: 0, immune: false, lastStandUsed: false, dmgMult: c.dmgMult + (supplies.dmg ?? 0) };
  });
  const log = [];
  const liveFoes = () => foes.filter((e) => e.hp > 0);
  const liveTeam = () => team.filter((t) => t.up);

  function hit(t, e, amount, tag) {
    let dmg = amount * t.dmgMult;
    if (e.kind === 'boss' && t.giantslayer) dmg *= 1 + B.giantslayer;
    if (t.avenger && team.some((o) => !o.up && bond(s, t.id, o.id) >= data.pairing.bondThreshold)) dmg *= 1 + B.avenger;
    if (rand(s) < t.crit) dmg *= B.critMult;
    if (e.frozen) { dmg *= 2; e.frozen = false; } // Shatter
    dmg *= 1 + (rand(s) * 2 - 1) * B.hitSpread;
    dmg = Math.max(1, Math.round(dmg));
    e.hp -= dmg;
    t.dealt += dmg;
    if (t.uniq.freeze && e.hp > 0 && rand(s) < t.uniq.freeze) e.frozen = true;
    if (e.hp <= 0) {
      t.kills++;
      if (e.kind === 'boss') t.bossKill = true;
      if (e.downed.some((id) => bond(s, t.id, id) >= data.pairing.bondThreshold)) t.avenged++;
      log.push({ type: 'kill', by: t.id, foe: e.id, tag });
      return true;
    }
    return false;
  }
  function strike(t, amount, targets, tag) {
    let killed = false;
    const order = liveFoes().sort((a, b) => a.hp - b.hp); // finish the weakest first
    for (const e of order.slice(0, targets)) killed = hit(t, e, amount, tag) || killed;
    return killed;
  }
  function heal(t, amount) {
    const hurt = liveTeam().sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
    if (!hurt) return;
    if (hurt.hp / hurt.maxHp < B.saveBelow) t.saves++;
    const v = amount * t.healMult;
    const room = hurt.maxHp - hurt.hp;
    hurt.hp += Math.min(room, v);
    hurt.shield += Math.max(0, v - room); // excess healing becomes Shield
  }

  let round = 0;
  while (liveFoes().length && liveTeam().length && round < B.rounds) {
    round++;
    for (const t of liveTeam().sort((a, b) => b.gStat - a.gStat)) {
      if (!liveFoes().length) break;
      t.immune = false;
      const u = t.uniq;
      let killed;
      if (u.every && round % u.every === 0) {
        if (u.immune) { t.immune = true; killed = strike(t, t.disc, 1, 'active'); }
        else if (u.groupHeal) { for (const o of liveTeam()) { o.hp = Math.min(o.maxHp, o.hp + u.groupHeal * t.gStat * t.healMult); } killed = strike(t, t.disc, 1, 'disc'); }
        else killed = strike(t, t.disc * (u.mult ?? 1), 1 + (u.aoe ?? 0), 'active');
      } else if (round % 2 === 0) {
        const g = t.giftAbilities[(round / 2) % t.giftAbilities.length];
        if (g.kind === 'heal') { heal(t, g.value); killed = false; }
        else {
          killed = strike(t, g.value, g.targets, g.name);
          if (g.slows) for (const e of liveFoes().slice(0, 1)) { if (e.slowed) e.frozen = true; else e.slowed = true; }
        }
      } else {
        killed = false;
        for (let h = 0; h < t.hits; h++) killed = strike(t, t.disc, 1 + (u.aoe && !u.every ? u.aoe : 0), 'disc') || killed;
        t.shield += t.discShield * t.healMult;
      }
      if (killed && t.secondWind && !t.secondWindUsed) { t.secondWindUsed = true; strike(t, t.disc, 1, 'secondwind'); }
      if (u.heal) heal(t, u.heal * t.gStat);
      if (u.shield) t.shield += u.shield * t.gStat * t.healMult;
      if (u.pulse) strike(t, u.pulse * (t.gStat + 5), u.aoe ?? 1, 'pulse');
    }
    for (const e of liveFoes()) {
      if (e.frozen) { e.frozen = false; continue; }
      const targets = liveTeam();
      if (!targets.length) break;
      let r = rand(s) * targets.reduce((a, t) => a + t.weight, 0);
      const t = targets.find((x) => (r -= x.weight) < 0) ?? targets[0];
      if (t.immune || rand(s) < t.dodge) {
        if (t.uniq.counter) hit(t, e, t.uniq.counter * t.gStat, 'counter');
        continue;
      }
      let dmg = Math.round(e.atk * (1 + (rand(s) * 2 - 1) * B.hitSpread) * (1 - t.guard));
      const absorbed = Math.min(t.shield, dmg);
      t.shield -= absorbed;
      dmg -= absorbed;
      t.hp -= dmg;
      t.taken += dmg + absorbed;
      if (t.uniq.counterFreeze && rand(s) < t.uniq.counterFreeze) e.frozen = true;
      if (t.uniq.counter && e.hp > 0) hit(t, e, t.uniq.counter * t.gStat, 'counter');
      if (t.hp <= 0) {
        if (t.lastStand && !t.lastStandUsed) { t.lastStandUsed = true; t.hp = 1; continue; }
        t.up = false;
        e.downed.push(t.id);
        log.push({ type: 'down', who: t.id, by: e.id, round });
      }
    }
  }
  const win = !liveFoes().length;
  const up = liveTeam();
  return {
    year, win, boss: isBoss, rounds: round,
    foes: foes.length,
    fighters: team.map((t) => ({
      id: t.id, kills: t.kills, dealt: t.dealt, taken: t.taken, downed: !t.up, saves: t.saves,
      bossKill: t.bossKill, avenged: t.avenged, untouched: win && t.taken === 0,
      lastStanding: win && up.length === 1 && up[0] === t && team.length > 1,
    })),
    log,
  };
}
