// PLACEHOLDER auto-battle (Lane B owns this file). Not tactical combat: abstract rounds, no
// grid. Each round every fighter still up takes one turn (lineup order), then every foe still
// standing attacks one fighter. A fighter's turn is the class active when it is ready, else
// the gift ability every second round, else the discipline ability. Unique class effects are
// read from content.js (`battle` blocks); every rule number is in data.js (`battle`).
// The fight ends when every foe falls (won), every fighter is down, or the round limit passes
// with foes still standing (lost). See DECISIONS.md, "The auto-battle".
//
// The report is data: ordered events (downs, kills, saves, last stands) plus per-fighter
// totals, so cards can quote it; battleWords() turns it into plain sentences.
import { rand } from './rng.js';
import { stat, ageFactor, gifts, bond, isDual, className } from './people.js';

const val = (spec, st, mult = 1) => {
  let v = spec.base ?? 0;
  for (const [k, c] of Object.entries(spec.scale ?? {})) v += c * st[k];
  return v * mult;
};

// One fighter's numbers for a fight (also used by the bots to judge strength).
export function combatant(data, p, s, squad = []) {
  const { content, battle: B, growth: G, pairing: P } = data;
  const f = ageFactor(data, p);
  const st = Object.fromEntries(content.STATS.map((k) => [k, stat(data, p, k) * f]));
  const disc = content.DISCIPLINES[p.discipline];
  const strength = data.genes.giftStrengthMult[p.genes.giftStrength];
  const u = 1 + p.unique; // Natural fit, Signature
  const fx = gifts(p).map((g) => content.CLASSES[g][p.discipline].battle);
  const has = (k) => fx.find((x) => x[k] !== undefined)?.[k];
  const tb = {}; // general traits' battle effects
  for (const t of p.traits) for (const [k, v] of Object.entries(content.TRAITS[t]?.battle ?? {})) tb[k] = (tb[k] ?? 0) + v;
  let dmgMult = 1;
  if (s && squad.length) {
    let bonds = 0;
    for (const o of squad) if (o.id !== p.id) bonds += bond(s, p.id, o.id);
    dmgMult += Math.min(P.bondBonusCap, bonds * P.bondBonusPerPoint);
    if (p.married && squad.some((o) => o.id === p.partner)) dmgMult += P.marriedTogether;
    if (tb.bondedDmg && squad.some((o) => o.id !== p.id && bond(s, p.id, o.id) >= P.bondThreshold)) dmgMult += tb.bondedDmg;
  }
  const discVal = val(disc.ability, st) * (1 + p.ranks.discipline * G.rankUp);
  const giftMult = strength * (1 + p.ranks.gift * G.rankUp + (tb.gift ?? 0));
  return {
    id: p.id,
    name: p.name,
    cls: className(data, p),
    st,
    u,
    hp: Math.round((B.hpBase + B.hpPerVigor * stat(data, p, 'vigor')) * f),
    disc: discVal,
    hits: disc.ability.hits,
    physical: disc.leansOn === 'Body', // Warrior, Duelist, Archer hits are physical
    archer: p.discipline === 'archer',
    discShield: disc.ability.shield ? val(disc.ability.shield, st) : 0,
    giftAbilities: gifts(p).map((g) => content.DOMAINS[g].ability).map((a) => ({ ...a, value: val(a, st) * giftMult })),
    activeList: fx.filter((x) => x.active).map((x) => x.active),
    physCrit: (has('physCrit') ?? 0) * u,
    refundOnKill: !!has('refundOnKill'),
    onHit: fx.filter((x) => x.onHit).map((x) => x.onHit),
    slowOnHit: !!has('slowOnHit'),
    slowFreezes: !!has('slowFreezes'),
    freezeOnHit: Math.min(1, (has('freezeOnHit') ?? 0) * u),
    freezeWhenHit: Math.min(1, (has('freezeWhenHit') ?? 0) * u),
    slowAttackers: !!has('slowAttackers'),
    shatterSplash: has('shatterSplash') ?? 0,
    endTurn: fx.filter((x) => x.endTurn).map((x) => x.endTurn),
    whenHit: fx.filter((x) => x.whenHit).map((x) => x.whenHit),
    counterOnDodge: !!has('counterOnDodge'),
    extraShot: (has('extraShot') ?? 0) * u,
    heals: fx.filter((x) => x.heal).map((x) => x.heal),
    guard: tb.guard ?? 0,
    dmgMult,
    crit: B.baseCrit + (tb.crit ?? 0),
    dodge: Math.min(B.maxDodge, (has('dodge') ?? 0) * u + (tb.dodge ?? 0) + (p.traits.includes('untouched') ? B.untouchedDodge : 0)),
    healMult: p.traits.includes('savior') ? 1 + B.savior : 1,
    weight: disc.tanky ? B.tankWeight : disc.frail ? B.frailWeight : disc.ranged ? B.rangedWeight : 1,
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
  const B = data.battle;
  const c = combatant(data, p, s);
  const crit = 1 + (c.crit + c.physCrit) * (B.critMult - 1);
  const discRound = c.disc * c.hits * (1 + c.extraShot) + c.onHit.reduce((a, o) => a + val(o, c.st, c.u) * (o.jump ? 2 : 1), 0) * c.hits;
  const giftRound = c.giftAbilities.reduce((a, g) => a + (g.kind === 'heal' ? g.value * 0.8 : g.value * (1 + (g.targets - 1) * B.areaReach)), 0) / c.giftAbilities.length;
  let activeRound = 0;
  for (const a of c.activeList) {
    if (a.immune) activeRound += c.disc * c.hits + c.hp * 0.15;
    else if (a.heal) activeRound += val(a.heal, c.st, c.u) * 3;
    else if (a.use === 'disc') activeRound += c.disc * (1 + ((a.targets ?? 1) - 1) * B.areaReach) * (a.crit ? B.critMult : 1) + (a.splash ? c.disc * a.splash * 2 : 0);
    else activeRound += val(a, c.st, c.u) * (1 + ((a.strikes ?? a.targets ?? 1) - 1) * B.areaReach);
  }
  if (c.activeList.length) activeRound /= c.activeList.length;
  const cycle = c.activeList.length ? (discRound + giftRound + activeRound) / 3 : (discRound * 2 + giftRound) / 3;
  const passive = c.endTurn.reduce((a, e) => a + val(e, c.st, c.u) * (1 + (e.targets - 1) * B.areaReach), 0)
    + c.whenHit.reduce((a, e) => a + val(e, c.st, c.u) * c.weight, 0)
    + c.heals.reduce((a, h) => a + val(h, c.st, c.u) * (h.adjacent ? 2 : 1), 0)
    + (c.freezeOnHit + c.freezeWhenHit + (c.slowOnHit ? 0.5 : 0) + (c.slowAttackers ? 0.3 : 0)) * 8
    + (c.counterOnDodge ? c.dodge * c.disc * c.weight : 0);
  const perRound = cycle * c.dmgMult * crit + passive + c.discShield * 0.3;
  return perRound * Math.sqrt(c.hp / 60 / (1 - c.guard)) * (1 + c.dodge);
}

export function enemiesFor(data, year) {
  const E = data.battle.enemies;
  const era = Math.floor((year - 1) / data.era.bossEvery); // later eras: enemies return in stronger forms
  const scale = (1 + E.growth) ** ((year - 1) % data.era.bossEvery) * (1 + data.era.eraStep) ** era;
  const isBoss = year % data.era.bossEvery === 0;
  const list = [];
  const count = isBoss ? data.battle.boss.adds : E.count + Math.floor((year - 1) / E.countEvery);
  for (let i = 0; i < count; i++) list.push({ id: `e${i + 1}`, kind: 'foe', hp: Math.round(E.hp * scale), atk: E.atk * scale, attacks: 1 });
  if (isBoss) list.splice(Math.floor(count / 2), 0, { id: 'boss', kind: 'boss', hp: Math.round(data.battle.boss.hp * scale), atk: data.battle.boss.atk * scale, attacks: data.battle.boss.attacks });
  return { isBoss, list };
}

// What the report calls a foe: "the third foe", or "the boss".
export function foeName(data, foe) {
  const F = data.content.FOES;
  if (foe.kind === 'boss') return F.boss;
  const n = Number(foe.id.slice(1));
  return `the ${F.ordinals[n - 1] ?? `${n}th`} ${F.foe}`;
}

// Resolve a fight. Returns the report; changes nothing in s except the rng.
export function resolveBattle(data, s, squadPeople, year, supplies = {}) {
  const B = data.battle;
  const T = data.pairing.bondThreshold;
  const { isBoss, list } = enemiesFor(data, year);
  // This year's foes are stronger or weaker than the trend by up to threatSpread (not the boss fight).
  const threat = isBoss ? 1 : 1 + (rand(s) * 2 - 1) * B.enemies.threatSpread;
  const foes = list.map((e, i) => {
    const hp = Math.round(e.hp * threat * (1 + (supplies.foeHp ?? 0)));
    return { ...e, at: i, hp, maxHp: hp, atk: e.atk * threat, slowed: false, frozen: false, downed: [] };
  });
  const team = squadPeople.map((p, i) => {
    const c = combatant(data, p, s, squadPeople);
    return {
      ...c, at: i, maxHp: c.hp, shield: supplies.shield ?? 0, up: true, taken: 0, dealt: 0, healed: 0, kills: 0, saves: 0, actives: 0,
      bossKill: false, avenged: [], immune: false, lastStandUsed: false, secondWindUsed: false, dmgMult: c.dmgMult + (supplies.dmg ?? 0),
    };
  });
  const events = [];
  let round = 0;
  const liveFoes = () => foes.filter((e) => e.hp > 0);
  const liveTeam = () => team.filter((t) => t.up);
  const bonded = (a, b) => a.id !== b.id && bond(s, a.id, b.id) >= T;
  // The foes next to e in the line (e first), n in all.
  const around = (e, n) => liveFoes().sort((a, b) => Math.abs(a.at - e.at) - Math.abs(b.at - e.at) || a.at - b.at).slice(0, n);
  // No grid: an area reaches only part of the foes it lists beyond the first (battle.areaReach).
  const reach = (n) => 1 + Math.round((n - 1) * B.areaReach);
  const target = () => liveFoes().sort((a, b) => a.hp - b.hp || a.at - b.at)[0]; // finish the weakest first
  const neighbours = (t) => liveTeam().filter((o) => o !== t).sort((a, b) => Math.abs(a.at - t.at) - Math.abs(b.at - t.at)).slice(0, B.adjacentAllies);

  // Slow. freezes: "a Slowed target is Frozen instead" (only effects whose text says so).
  function slow(e, freezes) { if (e.slowed && freezes) { e.frozen = true; e.slowed = false; } else e.slowed = true; }

  // One hit from t on e. opts: physical, crit (guaranteed), vsFrozen (Shatter multiplier), disc (a discipline hit), noFx.
  function hit(t, e, amount, opts = {}) {
    if (e.hp <= 0) return false;
    const phys = !!opts.physical; // passed to killed(), so nested jump and splash hits cannot change it
    let dmg = amount * t.dmgMult;
    if (e.kind === 'boss' && t.giantslayer) dmg *= 1 + B.giantslayer;
    if (t.avenger && team.some((o) => bonded(t, o) && (!o.up || o.hp < o.maxHp))) dmg *= 1 + B.avenger;
    const critChance = t.crit + (opts.physical ? t.physCrit : 0);
    if (opts.crit || rand(s) < critChance) dmg *= B.critMult;
    const shattered = e.frozen;
    if (shattered) { dmg *= opts.vsFrozen ?? B.shatterMult; e.frozen = false; }
    dmg *= 1 + (rand(s) * 2 - 1) * B.hitSpread;
    dmg = Math.max(1, Math.round(dmg));
    t.dealt += Math.min(dmg, e.hp); // damage that landed (no overkill)
    e.hp -= dmg;
    if (opts.disc && !opts.noFx) {
      for (const o of t.onHit) {
        const bonus = Math.round(val(o, t.st, t.u) * t.dmgMult);
        if (e.hp > 0) { t.dealt += Math.min(bonus, e.hp); e.hp -= bonus; if (e.hp <= 0) killed(t, e, phys); }
        if (o.jump) for (const x of around(e, 1 + o.jump).filter((x) => x !== e)) hit(t, x, val(o, t.st, t.u), { noFx: true });
        if (o.shield) t.shield += bonus * t.healMult;
      }
      if (t.slowOnHit && e.hp > 0 && !shattered) slow(e, t.slowFreezes);
      if (t.freezeOnHit && e.hp > 0 && rand(s) < t.freezeOnHit) e.frozen = true;
      if (t.archer) for (const h of t.heals) if (h.when === 'arrow') heal(t, mostHurt(), val(h, t.st, t.u));
    }
    if (shattered && t.shatterSplash && !opts.noFx) for (const x of around(e, reach(1 + t.shatterSplash)).filter((x) => x !== e)) hit(t, x, amount, { noFx: true });
    if (e.hp <= 0 && !e.dead) killed(t, e, phys);
    return e.hp <= 0;
  }
  function killed(t, e, physical) {
    if (e.dead) return;
    e.dead = true;
    t.kills++;
    if (e.kind === 'boss') t.bossKill = true;
    const avenges = e.downed.filter((id) => id !== t.id && bond(s, t.id, id) >= T);
    t.avenged.push(...avenges);
    events.push({ round, type: 'kill', by: t.id, foe: e.id, ...(avenges.length ? { avenges } : {}) });
    t.killedThisTurn = true;
    if (physical) t.physKillThisTurn = true;
  }
  const mostHurt = () => liveTeam().sort((a, b) => a.hp / a.maxHp - b.hp / b.maxHp)[0];
  // overShield: excess healing becomes Shield (Holy Light's text); other heals stop at full health.
  function heal(t, who, amount, overShield = false) {
    if (!who) return;
    if (who.hp / who.maxHp < B.saveBelow && who !== t) {
      t.saves++;
      events.push({ round, type: 'save', by: t.id, who: who.id });
    }
    const v = amount * t.healMult;
    const room = who.maxHp - who.hp;
    who.hp += Math.min(room, v);
    if (overShield) who.shield = Math.min(who.maxHp * B.shieldCap, who.shield + Math.max(0, v - room));
    t.healed += overShield ? v : Math.min(room, v);
  }
  function discAttack(t) {
    let first = true;
    for (let h = 0; h < t.hits; h++) {
      const e = target();
      if (!e) break;
      hit(t, e, t.disc, { physical: t.physical, disc: true });
      if (t.extraShot) { const x = target(); if (x) hit(t, x, t.disc * t.extraShot, { physical: t.physical, disc: true }); }
      if (first) for (const hl of t.heals) if (hl.when === 'firstAttack') for (const who of [t, ...neighbours(t)]) heal(t, who, val(hl, t.st, t.u));
      first = false;
    }
    if (t.discShield) t.shield += t.discShield * t.healMult;
  }
  function useActive(t, a) {
    t.actives++;
    if (a.immune) { t.immune = true; discAttack(t); return; }
    if (a.heal) { for (const o of liveTeam()) heal(t, o, val(a.heal, t.st, t.u)); return; }
    // Strikes "in range" (Stormcaller): the area rule applies to how many land.
    if (a.strikes) { for (let i = 0; i < reach(a.strikes); i++) { const l = liveFoes(); if (!l.length) break; hit(t, l[Math.floor(rand(s) * l.length)], val(a, t.st, t.u)); } return; }
    const e = target();
    if (!e) return;
    const amount = a.use === 'disc' ? t.disc * t.u : val(a, t.st, t.u);
    const n = reach(a.vsFrozen && e.frozen ? a.frozenTargets : a.targets ?? 1);
    const hitList = around(e, n);
    for (const x of hitList) {
      hit(t, x, amount, { physical: a.physical || a.use === 'disc', crit: a.crit, vsFrozen: a.vsFrozen });
      if (a.slows && x.hp > 0) slow(x, a.slowFreezes);
    }
    if (a.splash) for (const x of around(e, reach(1 + a.splashTargets)).filter((x) => x !== e)) hit(t, x, amount * a.splash, {});
  }

  function fighterTurn(t) {
    t.immune = false;
    t.killedThisTurn = false;
    t.physKillThisTurn = false;
    const every = t.activeList[0]?.every;
    const ready = every && round % every === 0;
    const gift = t.giftAbilities[Math.floor(round / 2) % t.giftAbilities.length];
    if (ready) useActive(t, t.activeList[(round / every - 1) % t.activeList.length]);
    else if (round % 2 === 0 && gift.kind === 'heal') {
      const who = mostHurt();
      if (who && who.hp / who.maxHp < B.healBelow) heal(t, who, gift.value, true);
      else discAttack(t);
    } else if (round % 2 === 0) {
      const e = target();
      for (const x of around(e, reach(gift.targets))) {
        hit(t, x, gift.value, {});
        if (gift.slows && x.hp > 0) slow(x, gift.slowFreezes);
      }
    } else discAttack(t);
    if (t.physKillThisTurn && t.refundOnKill && (t.refunds ?? 0) < B.refundsPerBattle && liveFoes().length) { t.refunds = (t.refunds ?? 0) + 1; discAttack(t); } // Berserker: a physical kill refunds the attack: strike again
    if (t.killedThisTurn && t.secondWind && !t.secondWindUsed && liveFoes().length) { t.secondWindUsed = true; discAttack(t); }
    for (const e of t.endTurn) { const first = target(); if (first) for (const x of around(first, reach(e.targets))) hit(t, x, val(e, t.st, t.u), {}); }
    for (const h of t.heals) if (h.when === 'endTurn') for (const who of [t, ...neighbours(t)]) heal(t, who, val(h, t.st, t.u));
  }

  // The squad falls back (the battle is lost) once more fighters are down than standing, unless
  // the foes left are no more than the fighters left: then they press on.
  let fellBack = false;
  function broken() {
    const up = liveTeam().length;
    if (B.fallBack && up && team.length - up > up && liveFoes().length > up) fellBack = true;
    return fellBack;
  }

  function foeTurn(e) {
    for (let n = 0; n < e.attacks; n++) {
      const targets = liveTeam();
      if (!targets.length || e.hp <= 0) return;
      let r = rand(s) * targets.reduce((a, t) => a + t.weight, 0);
      const t = targets.find((x) => (r -= x.weight) < 0) ?? targets[0];
      if (t.immune) continue;
      if (rand(s) < t.dodge) {
        if (t.counterOnDodge) hit(t, e, t.disc, { physical: t.physical, disc: true });
        continue;
      }
      let dmg = Math.round(e.atk * (1 + (rand(s) * 2 - 1) * B.hitSpread) * (1 - t.guard));
      const absorbed = Math.min(t.shield, dmg);
      t.shield -= absorbed;
      dmg -= absorbed;
      t.hp -= dmg;
      t.taken += dmg;
      if (t.slowAttackers) slow(e, false);
      if (t.freezeWhenHit && rand(s) < t.freezeWhenHit) e.frozen = true;
      for (const w of t.whenHit) hit(t, e, val(w, t.st, t.u), {});
      if (t.hp <= 0) {
        if (t.lastStand && !t.lastStandUsed) {
          t.lastStandUsed = true;
          t.hp = 1;
          events.push({ round, type: 'laststand', who: t.id, by: e.id });
          continue;
        }
        t.up = false;
        e.downed.push(t.id);
        events.push({ round, type: 'down', who: t.id, by: e.id });
        if (broken()) return;
      }
      if (e.hp <= 0) return;
    }
  }

  while (liveFoes().length && liveTeam().length && !fellBack && round < B.rounds) {
    round++;
    for (const t of team) {
      if (!t.up || !liveFoes().length) continue;
      fighterTurn(t);
    }
    for (const e of foes) {
      if (e.hp <= 0 || fellBack) continue;
      if (e.frozen) { e.frozen = false; continue; } // Frozen: skips its next turn
      foeTurn(e);
    }
  }
  const win = !liveFoes().length;
  const up = liveTeam();
  const reason = win ? 'cleared' : fellBack ? 'fellback' : up.length ? 'time' : 'fallen';
  const lastOne = win && up.length === 1 && team.length > 1 ? up[0] : null;
  if (lastOne) events.push({ round, type: 'lastone', who: lastOne.id });
  events.push({ round, type: 'end', win, reason });
  const total = team.reduce((a, t) => a + t.dealt, 0) || 1;
  return {
    year, win, boss: isBoss, rounds: round, reason, threat: Math.round(threat * 100) / 100,
    foes: foes.map((e) => ({ id: e.id, kind: e.kind, name: foeName(data, e), fell: e.hp <= 0 })),
    fighters: team.map((t) => ({
      id: t.id, name: t.name, cls: t.cls, kills: t.kills, dealt: t.dealt, share: t.dealt / total, healed: Math.round(t.healed), taken: t.taken,
      downed: !t.up, saves: t.saves, actives: t.actives, activeName: t.activeList[0]?.name ?? null,
      bossKill: t.bossKill, avenged: t.avenged.length, untouched: t.taken === 0, lastStanding: lastOne === t,
    })),
    events,
  };
}

// The report in plain words, one sentence per line (for the cards, BALANCE.md and the check).
export function battleWords(data, rep) {
  const who = (id) => rep.fighters.find((f) => f.id === id)?.name ?? id;
  const foe = (id) => rep.foes.find((f) => f.id === id)?.name ?? id;
  const cap = (x) => x[0].toUpperCase() + x.slice(1);
  const list = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);
  const lines = [];
  const how = rep.boss ? ', the boss fight' : rep.threat >= 1.1 ? ', stronger than usual' : rep.threat <= 0.9 ? ', weaker than usual' : '';
  lines.push(`Year ${rep.year}: ${rep.foes.length} foes${how}.`);
  for (const e of rep.events) {
    const r = `Round ${e.round}: `;
    if (e.type === 'down') lines.push(`${r}${who(e.who)} was downed by ${foe(e.by)}.`);
    else if (e.type === 'laststand') lines.push(`${r}${who(e.who)} took a killing blow from ${foe(e.by)} and stayed on their feet.`);
    else if (e.type === 'save') lines.push(`${r}${who(e.by)} kept ${who(e.who)} from falling.`);
    else if (e.type === 'kill' && e.avenges) lines.push(`${r}${who(e.by)} killed ${foe(e.foe)}, avenging ${list(e.avenges.map(who))}.`);
    else if (e.type === 'kill' && e.foe === 'boss') lines.push(`${r}${who(e.by)} landed the killing blow on the boss.`);
    else if (e.type === 'lastone') lines.push(`${who(e.who)} was the last one standing.`);
    else if (e.type === 'end') {
      if (e.win) lines.push(`Won in ${rep.rounds} rounds.`);
      else if (e.reason === 'fallen') lines.push(`Lost: every fighter was downed in round ${rep.rounds}.`);
      else if (e.reason === 'fellback') lines.push(`Lost: in round ${rep.rounds} the squad fell back with ${list(rep.fighters.filter((f) => !f.downed).map((f) => f.name))} still standing and ${rep.foes.filter((f) => !f.fell).length} foes left.`);
      else lines.push(`Lost: after ${rep.rounds} rounds ${rep.foes.filter((f) => !f.fell).length} foes still held the field.`);
    }
  }
  const killers = rep.fighters.filter((f) => f.kills).sort((a, b) => b.kills - a.kills);
  if (killers.length) lines.push(`Kills: ${killers.map((f) => `${f.name} ${f.kills}`).join(', ')}.`);
  const downed = rep.fighters.filter((f) => f.downed).map((f) => f.name);
  lines.push(downed.length ? `Downed: ${list(downed)}.` : 'Nobody was downed.');
  return lines.map(cap);
}
