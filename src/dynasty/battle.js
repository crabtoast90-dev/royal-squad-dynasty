// The party battle (M1: the pitch's "Manual combat test"). A pure, seeded, step-by-step engine:
// no DOM, no Math.random, no clock. See DECISIONS.md, "The party battle". Rule numbers in
// data.js (`battle`); each class's effect is read from content.js (`battle` blocks).
//
// ---------------------------------------------------------------------------------------------
// ENGINE API (the battle screen, lane M2, builds on this)
//
// After the lineup, the year's battle is a pending decision in the sim, like a card:
//   s.pending = { type: 'battle', title, year, battle: b }
// `b` is plain data (JSON-safe, structuredClone-safe), updated in place after every action:
//   b.round            the round number (every living fighter and foe acts once a round)
//   b.points, b.cap    the shared point pool (starts 3, caps 5)
//   b.turn             id of the fighter whose turn it is (the player is asked about them)
//   b.strip            the turn strip: [{ id, side: 'squad'|'foe', name, round, slowed, frozen }]
//                      the rest of this round, then the next round, in Finesse order
//   b.squad            fighters: { id, name, cls, hp, maxHp, shield, up, immune, finesse, ... }
//   b.foes             foes in their fixed line order: { id, name, kind, hp, maxHp, atk,
//                      finesse, slowed, frozen, intent: { target, heavy } }  (intent = who it
//                      will attack on its next turn; heavy = the boss's heavy attack)
//   b.announced        the boss's heavy attack announced for its next turn: { by, target } or null
//   b.legal            what the fighter on turn may do now: [{ action, kind, name, text,
//                      points (+1 or -1), targetKind: 'foe'|'ally'|'none', targets: [ids] }]
//   b.menu             every menu entry (basic, discipline, gift, active: 4, or 3 when the class has
//                      no active; a dual-domain fighter has a gift and active per domain, 5-6), with
//                      ok:false and why when not legal (0 points)
//   b.log              the fight so far in words, one line per action ("Round 2: ...")
//   b.over, b.win      when the fight has ended (then the sim moves on and s.pending changes)
// Input:  choose(data, s, { action, target })   (target omitted when targetKind is 'none')
// The engine resolves the action, then every foe turn up to the next fighter decision, appending
// to b.log. When one side is gone the fight ends and the sim writes s.lastBattle: the same
// per-battle report the cards and the report screen read today (battleReport, battleWords).
// previewAction(data, b, action, target) gives the expected result of an action without
// rolling (the sensible bot scores with it; the screen can show it).
// Same seed + same actions = same fight (the only randomness is s.rng, in a fixed order).
// ---------------------------------------------------------------------------------------------
import { rand, randInt } from './rng.js';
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
  const u = 1 + p.unique; // Natural fit, Signature
  const fx = gifts(p).map((g) => ({ ...content.CLASSES[g][p.discipline].battle, domain: g }));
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
  const giftMult = 1 + p.ranks.gift * G.rankUp + (tb.gift ?? 0);
  return {
    id: p.id,
    name: p.name,
    cls: className(data, p),
    st,
    finesse: Math.round(st.finesse * 10) / 10,
    u,
    hp: Math.round((B.hpBase + B.hpPerVigor * stat(data, p, 'vigor')) * f),
    basic: B.basic.base + B.basic.scale * st[disc.main],
    disc: val(disc.ability, st) * (1 + p.ranks.discipline * G.rankUp),
    discName: disc.ability.name,
    discText: disc.ability.text,
    hits: disc.ability.hits,
    physical: disc.leansOn === 'Body', // Warrior, Duelist and Archer attacks are physical
    archer: p.discipline === 'archer',
    discShield: disc.ability.shield ? val(disc.ability.shield, st) : 0,
    giftAbilities: gifts(p).map((g) => ({ ...content.DOMAINS[g].ability, domain: g, value: val(content.DOMAINS[g].ability, st) * giftMult })),
    actives: fx.filter((x) => x.active).map((x) => ({ ...x.active, domain: x.domain, text: content.CLASSES[x.domain][p.discipline].text })),
    physCrit: (has('physCrit') ?? 0) * u,
    refundOnKill: !!has('refundOnKill'),
    onHit: fx.filter((x) => x.onHit).map((x) => x.onHit),
    slowOnHit: !!has('slowOnHit'),
    slowFreezes: !!has('slowFreezes'),
    freezeOnHit: Math.min(1, (has('freezeOnHit') ?? 0) * u),
    freezeWhenHit: Math.min(1, (has('freezeWhenHit') ?? 0) * u),
    slowAttackers: !!has('slowAttackers'),
    shatterSplash: !!has('shatterSplash'),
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

// Rough strength of one fighter, for the bots' lineup and growth picks: damage per turn (a basic
// attack and an ability taken in turn, as the point pool makes a squad do) times staying power.
export function power(data, p, s) {
  if (!p.discipline) return 0;
  const B = data.battle;
  const c = combatant(data, p, s);
  const crit = 1 + (c.crit + c.physCrit) * (B.critMult - 1);
  const reach = { single: 1, sides: 2.2, all: 3.5, strikes: 1, self: 0, allies: 3, ally: 1 };
  const onHit = c.onHit.reduce((a, o) => a + val(o, c.st, c.u) * (o.jump ? 2 : 1), 0);
  const basic = (c.basic + onHit) * (1 + c.extraShot);
  const abilities = [(c.disc + onHit) * c.hits * (1 + c.extraShot) + c.discShield * 0.4];
  for (const g of c.giftAbilities) abilities.push(g.value * (g.kind === 'heal' ? 0.8 : reach[g.area]));
  for (const a of c.actives) {
    if (a.immune) abilities.push(c.hp * 0.3);
    else if (a.heal) abilities.push(val(a.heal, c.st, c.u) * reach.allies);
    else if (a.area === 'strikes') abilities.push(val(a, c.st, c.u) * a.strikes);
    else abilities.push((a.use === 'disc' ? c.disc * c.u : val(a, c.st, c.u)) * reach[a.area] * (a.crit ? B.critMult : 1));
  }
  const perTurn = ((basic + Math.max(...abilities)) / 2) * c.dmgMult * crit;
  const passive = c.endTurn.reduce((a, e) => a + val(e, c.st, c.u) * 1.5, 0)
    + c.whenHit.reduce((a, e) => a + val(e, c.st, c.u) * c.weight, 0)
    + c.heals.reduce((a, h) => a + val(h, c.st, c.u) * (h.when === 'arrow' ? 1 : 2), 0)
    + (c.freezeOnHit + c.freezeWhenHit + (c.slowOnHit ? 0.5 : 0) + (c.slowAttackers ? 0.3 : 0)) * 8
    + (c.counterOnDodge ? c.dodge * c.basic * c.weight : 0);
  return (perTurn + passive) * Math.sqrt(c.hp / 60 / (1 - c.guard)) * (1 + c.dodge);
}

// The foes of a year (before the year's rolls): ordinary years 3-5 lesser foes, the boss year the
// boss between two lesser foes. Later eras (80-year report only) start stronger.
export function enemiesFor(data, year) {
  const E = data.battle.enemies;
  const era = Math.floor((year - 1) / data.era.bossEvery);
  const scale = (1 + E.growth) ** ((year - 1) % data.era.bossEvery) * (1 + data.era.eraStep) ** era;
  const isBoss = year % data.era.bossEvery === 0;
  return { isBoss, scale };
}

// What the log and the report call a foe: "the third foe", or "the boss".
export function foeName(data, foe) {
  const F = data.content.FOES;
  if (foe.kind === 'boss') return F.boss;
  const n = Number(foe.id.slice(1));
  return `the ${F.ordinals[n - 1] ?? `${n}th`} ${F.foe}`;
}

// ---------- the fight ----------

// Start a fight: lays out the squad and the foes, picks every foe's first intent, and runs up to
// the first fighter decision. Returns the battle state b (see the API above).
export function startBattle(data, s, squadPeople, year, supplies = {}) {
  const B = data.battle;
  const E = B.enemies;
  const { isBoss, scale } = enemiesFor(data, year);
  const threat = isBoss ? 1 : 1 + (rand(s) * 2 - 1) * E.threatSpread;
  const count = isBoss ? B.boss.adds : E.countMin + randInt(s, E.countMax - E.countMin + 1);
  const foes = [];
  const foeHp = (hp) => Math.round(hp * (1 + (supplies.foeHp ?? 0)));
  for (let i = 0; i < count; i++) {
    const hp = foeHp(E.hp * scale * threat);
    foes.push({ id: `e${i + 1}`, kind: 'foe', hp, maxHp: hp, atk: Math.round(E.atk * scale * threat * 10) / 10, finesse: E.finMin + randInt(s, E.finMax - E.finMin + 1) });
  }
  if (isBoss) {
    const hp = foeHp(B.boss.hp * scale);
    foes.splice(Math.floor(count / 2), 0, { id: 'boss', kind: 'boss', hp, maxHp: hp, atk: Math.round(B.boss.atk * scale * 10) / 10, finesse: B.boss.finesse });
  }
  for (const [i, e] of foes.entries()) Object.assign(e, { name: foeName(data, e), at: i, side: 'foe', slowed: false, frozen: false, downed: [], intent: null, acts: 0 });
  const squad = squadPeople.map((p, i) => {
    const c = combatant(data, p, s, squadPeople);
    return {
      ...c, side: 'squad', at: i, maxHp: c.hp, shield: supplies.shield ?? 0, up: true, immune: false, attackedBy: [],
      taken: 0, dealt: 0, healed: 0, kills: 0, saves: 0, activeUses: 0, uses: { basic: 0, discipline: 0, gift: 0, active: 0 },
      bossKill: false, avenged: [], lastStandUsed: false, secondWindUsed: false, dmgMult: c.dmgMult + (supplies.dmg ?? 0),
    };
  });
  const b = {
    year, boss: isBoss, threat: Math.round(threat * 100) / 100, round: 1, points: B.points.start, cap: B.points.cap,
    squad, foes, acted: [], turn: null, again: false, firstAttackDone: false, announced: null,
    strip: [], legal: [], menu: [], log: [], events: [], turns: { fighter: 0, foe: 0 },
    over: false, win: null, reason: null,
  };
  const how = isBoss ? `the boss and ${count} lesser foes` : `${count} foes${threat >= 1.1 ? ', stronger than usual' : threat <= 0.9 ? ', weaker than usual' : ''}`;
  b.log.push(`Year ${year}: ${how}. The squad has ${b.points} points.`);
  for (const e of foes) pickIntent(data, s, b, e);
  run(data, s, b);
  return b;
}

// The player's (or a bot's) action for the fighter on turn: { action, target }.
export function battleAct(data, s, b, choice) {
  if (b.over || !b.turn) throw new Error('no fighter is waiting for an action');
  const a = b.legal.find((x) => x.action === choice?.action);
  if (!a) throw new Error(`not a legal action: ${JSON.stringify(choice)} (legal: ${b.legal.map((x) => x.action).join(', ')})`);
  if (a.targetKind !== 'none' && !a.targets.includes(choice.target)) throw new Error(`not a legal target for ${a.action}: ${choice.target}`);
  const B = data.battle;
  const t = fighter(b, b.turn);
  const target = a.targetKind === 'none' ? null : choice.target;
  b.points = Math.max(0, Math.min(b.cap, b.points + a.points));
  b.turns.fighter++;
  t.uses[a.kind]++;
  t.killedNow = false;
  t.physKill = false;
  const ctx = { data, s, b, t, hits: [], extra: [] };
  perform(ctx, a, target);
  writeAction(ctx, a, target);
  b.again = false;
  // Berserker: "On kill, refund the AP cost of the killing attack." In the shared pool: a physical
  // kill gives back the point the attack cost (if it cost one) and the fighter acts again, as long
  // as it keeps killing (not capped, Brian 2026-12-06).
  if (t.up && t.refundOnKill && t.physKill && liveFoes(b).length) {
    if (a.points < 0) b.points = Math.min(b.cap, b.points + B.points.abilityCost);
    b.again = true;
    b.log.push(`Round ${b.round}: ${t.name}'s kill refunds the attack: ${t.name} acts again${a.points < 0 ? ' and the point comes back' : ''}.`);
  } else if (t.up && t.secondWind && !t.secondWindUsed && t.killedNow && liveFoes(b).length) {
    t.secondWindUsed = true;
    b.again = true;
    b.log.push(`Round ${b.round}: Second wind: ${t.name} acts again after the kill.`);
  }
  if (!b.again) endFighterTurn(data, s, b, t);
  run(data, s, b);
}

const fighter = (b, id) => b.squad.find((f) => f.id === id);
const foe = (b, id) => b.foes.find((e) => e.id === id);
const liveFoes = (b) => b.foes.filter((e) => e.hp > 0);
const liveSquad = (b) => b.squad.filter((f) => f.up);
const alive = (u) => (u.side === 'squad' ? u.up : u.hp > 0);
// Turn order: Finesse, highest first; a Slowed unit acts after everyone who is not; ties: the
// squad before foes, then lineup or line order.
const order = (a, b) => (a.slowed ? 1 : 0) - (b.slowed ? 1 : 0) || b.finesse - a.finesse || (a.side === 'squad' ? 0 : 1) - (b.side === 'squad' ? 0 : 1) || a.at - b.at;

// The foe on each side of a target, in the fixed line (living foes only).
function sides(b, e) {
  const l = liveFoes(b);
  const i = l.indexOf(e);
  return [l[i - 1], l[i + 1]].filter(Boolean);
}
function areaFoes(b, area, e) {
  if (area === 'all') return liveFoes(b);
  if (area === 'sides') { const l = liveFoes(b); return l.filter((x) => x === e || sides(b, e).includes(x)); }
  return e ? [e] : [];
}
const neighbours = (b, t) => liveSquad(b).filter((o) => o !== t).sort((x, y) => Math.abs(x.at - t.at) - Math.abs(y.at - t.at) || x.at - y.at).slice(0, 2);

// Run the fight until a fighter must decide, or it ends.
function run(data, s, b) {
  const B = data.battle;
  for (let guard = 0; guard < 5000; guard++) {
    if (!b.over && !liveFoes(b).length) end(data, b, true, 'cleared');
    else if (!b.over && !liveSquad(b).length) end(data, b, false, 'fallen');
    if (b.over) { b.turn = null; b.legal = []; b.menu = []; b.strip = []; return; }
    if (b.turn) { refresh(data, b); return; }
    const next = [...liveSquad(b), ...liveFoes(b)].filter((u) => !b.acted.includes(u.id)).sort(order)[0];
    if (!next) {
      if (b.round >= B.roundGuard) throw new Error(`battle passed ${B.roundGuard} rounds: a bug (fights always end: the basic attack is always legal and foes never heal)`);
      b.round++;
      b.acted = [];
      continue;
    }
    if (next.side === 'squad') {
      next.immune = false; // Divine Shield lasts until the Paladin's next turn
      b.firstAttackDone = false;
      b.turn = next.id;
      continue;
    }
    foeTurn(data, s, b, next);
    b.acted.push(next.id);
  }
  throw new Error('battle did not settle');
}

function end(data, b, win, reason) {
  b.over = true;
  b.win = win;
  b.reason = reason;
  const up = liveSquad(b);
  if (win && up.length === 1 && b.squad.length > 1) { b.lastOne = up[0].id; b.events.push({ round: b.round, type: 'lastone', who: up[0].id }); }
  b.events.push({ round: b.round, type: 'end', win, reason });
  b.log.push(win ? `Won in round ${b.round}.` : `Lost: every fighter was downed in round ${b.round}.`);
}

function endFighterTurn(data, s, b, t) {
  // "At end of turn" effects. Immolator: fire damage to each adjacent enemy (every foe that
  // attacked this fighter since their last turn). Crusader: heals you and each adjacent ally.
  if (t.up) {
    const ctx = { data, s, b, t, hits: [], extra: [] };
    for (const e of t.endTurn) for (const x of t.attackedBy.map((id) => foe(b, id)).filter((x) => x && x.hp > 0)) hit(ctx, x, val(e, t.st, t.u), {});
    if (ctx.hits.length) b.log.push(`Round ${b.round}: ${t.name} burns the foes around them: ${hitWords(ctx.hits)}.`);
    for (const h of t.heals) if (h.when === 'endTurn') for (const who of [t, ...neighbours(b, t)]) heal(ctx, who, val(h, t.st, t.u));
    if (ctx.extra.length) b.log.push(`Round ${b.round}: ${t.name}: ${ctx.extra.join('; ')}.`);
  }
  t.attackedBy = [];
  b.acted.push(t.id);
  b.turn = null;
}

// ---------- what the fighter on turn may do ----------

function refresh(data, b) {
  const C = data.content;
  const t = fighter(b, b.turn);
  const foes = liveFoes(b).map((e) => e.id);
  const allies = liveSquad(b).map((f) => f.id);
  const can = b.points >= data.battle.points.abilityCost;
  const why = can ? null : 'No points left: a basic attack adds one';
  const menu = [{ action: 'basic', kind: 'basic', name: C.BASIC.name, text: C.BASIC.text, points: data.battle.points.basicGain, targetKind: 'foe', targets: foes }];
  menu.push({ action: 'discipline', kind: 'discipline', name: t.discName, text: t.discText, points: -1, targetKind: 'foe', targets: foes });
  for (const g of t.giftAbilities) menu.push({ action: `gift:${g.domain}`, kind: 'gift', name: g.name, text: g.text, points: -1, targetKind: g.kind === 'heal' ? 'ally' : 'foe', targets: g.kind === 'heal' ? allies : foes });
  for (const a of t.actives) {
    const none = ['all', 'strikes', 'self', 'allies'].includes(a.area);
    menu.push({ action: `active:${a.domain}`, kind: 'active', name: a.name, text: a.text, points: -1, targetKind: none ? 'none' : 'foe', targets: none ? [] : foes });
  }
  for (const m of menu) { m.points = m.kind === 'basic' ? data.battle.points.basicGain : -data.battle.points.abilityCost; m.ok = m.kind === 'basic' || can; if (!m.ok) m.why = why; }
  b.menu = menu;
  b.legal = menu.filter((m) => m.ok).map(({ ok, why: _w, ...m }) => m);
  b.strip = strip(b);
}

// The turn strip: who acts next, the rest of this round and then the next round. For the next
// round, a foe that has not acted yet this round will have spent its Slowed or Frozen by then
// (both wear off at its turn), so it is shown as it will be; one that already acted keeps them.
function strip(b) {
  const live = [...liveSquad(b), ...liveFoes(b)];
  const now = live.filter((u) => !b.acted.includes(u.id) && u.id !== b.turn).sort(order);
  const cur = b.turn ? [b.squad.find((f) => f.id === b.turn)] : [];
  const entry = (u, round) => ({ id: u.id, side: u.side, name: u.name, round, slowed: !!u.slowed, frozen: !!u.frozen });
  const spent = (u) => u.side === 'squad' || b.acted.includes(u.id) ? u : { ...u, slowed: false, frozen: false };
  const next = live.map(spent).sort(order);
  return [...cur.map((u) => entry(u, b.round)), ...now.map((u) => entry(u, b.round)), ...next.map((u) => entry(u, b.round + 1))];
}

// ---------- resolving an action ----------

// The pieces of an action for a fighter: what kind, what it does, its numbers.
function actionSpec(b, t, action) {
  if (action === 'basic') return { kind: 'basic', area: 'single', amount: t.basic, attack: true, strikes: 1, physical: t.physical };
  if (action === 'discipline') return { kind: 'discipline', area: 'single', amount: t.disc, attack: true, strikes: t.hits, physical: t.physical, shield: t.discShield };
  const [kind, domain] = action.split(':');
  if (kind === 'gift') { const g = t.giftAbilities.find((x) => x.domain === domain); return { kind: 'gift', g, area: g.area, amount: g.value, heal: g.kind === 'heal', overShield: g.overShield, slows: g.slows, slowFreezes: g.slowFreezes }; }
  const a = t.actives.find((x) => x.domain === domain);
  const amount = a.use === 'disc' ? t.disc * t.u : a.immune || a.heal ? 0 : val(a, t.st, t.u);
  return { kind: 'active', a, area: a.area, amount, heal: !!a.heal, healAmount: a.heal ? val(a.heal, t.st, t.u) : 0, immune: !!a.immune, physical: !!a.physical || (a.use === 'disc' && t.physical), crit: a.crit, splash: a.splash, vsFrozen: a.vsFrozen, frozenSides: a.frozenSides, slows: a.slows, slowFreezes: a.slowFreezes, strikes: a.strikes };
}

function perform(ctx, a, targetId) {
  const { b, t, s } = ctx;
  const sp = actionSpec(b, t, a.action);
  if (sp.kind === 'active') t.activeUses++;
  if (sp.immune) { t.immune = true; ctx.extra.push(`immune to damage until their next turn`); return; }
  if (sp.kind === 'active' && sp.heal) { for (const o of liveSquad(b)) heal(ctx, o, sp.healAmount); return; }
  if (sp.heal) { heal(ctx, fighter(b, targetId), sp.amount, sp.overShield); return; }
  if (sp.attack) {
    for (let h = 0; h < sp.strikes; h++) {
      const e = foe(b, targetId);
      if (!e || e.hp <= 0) break;
      attackHit(ctx, e, sp.amount, sp.physical);
    }
    if (sp.shield) { const v = sp.shield * t.healMult; t.shield += v; ctx.extra.push(`gains ${Math.round(v)} Shield`); }
    return;
  }
  if (sp.area === 'strikes') { // Thunderstorm: strikes hit random foes
    for (let i = 0; i < sp.strikes; i++) { const l = liveFoes(b); if (!l.length) break; hit(ctx, l[randInt(s, l.length)], sp.amount, {}); }
    return;
  }
  const e = foe(b, targetId);
  const frozenHit = sp.vsFrozen && e?.frozen;
  const list = frozenHit && sp.frozenSides ? areaFoes(b, 'sides', e) : areaFoes(b, sp.area, e);
  const around = sp.splash ? sides(b, e) : [];
  for (const x of list) {
    const wasSlowed = x.slowed;
    hit(ctx, x, sp.amount, { physical: sp.physical, crit: sp.crit, vsFrozen: sp.vsFrozen });
    if (sp.slows && x.hp > 0) slow(ctx, x, sp.slowFreezes, wasSlowed);
  }
  for (const x of around) if (x.hp > 0) hit(ctx, x, sp.amount * sp.splash, {}); // Flame Shot "explodes around the target"
}

// One attack hit (basic attack or a discipline strike) and everything "on hit" or "each arrow".
function attackHit(ctx, e, amount, physical) {
  const { b, t } = ctx;
  const wasSlowed = e.slowed;
  const shattered = hit(ctx, e, amount, { physical, attack: true });
  if (t.extraShot && liveFoes(b).length) { const x = e.hp > 0 ? e : liveFoes(b)[0]; hit(ctx, x, amount * t.extraShot, { physical, attack: true, second: true }); } // Galeshot: "a second arrow at 50% damage"
  if (!b.firstAttackDone) { // Templar: "Your first attack each turn also heals you and adjacent allies"
    b.firstAttackDone = true;
    for (const h of t.heals) if (h.when === 'firstAttack') for (const who of [t, ...neighbours(b, t)]) heal(ctx, who, val(h, t.st, t.u));
  }
  if (t.slowOnHit && e.hp > 0 && !shattered) slow(ctx, e, t.slowFreezes, wasSlowed);
}

function slow(ctx, e, freezes, wasSlowed) {
  if (wasSlowed && freezes) { e.frozen = true; e.slowed = false; ctx.extra.push(`${e.name} is Frozen`); } else if (!e.frozen) { if (!e.slowed) ctx.extra.push(`${e.name} is Slowed`); e.slowed = true; }
}
function freeze(ctx, e) { if (!e.frozen && e.hp > 0) { e.frozen = true; e.slowed = false; ctx.extra.push(`${e.name} is Frozen`); } }

// One hit from t on e. opts: physical, attack (a basic attack or discipline strike: on-hit effects),
// crit (guaranteed), vsFrozen (Shatter multiplier), noFx. Returns whether it shattered a freeze.
function hit(ctx, e, amount, opts = {}) {
  const { data, s, b, t } = ctx;
  const B = data.battle;
  if (e.hp <= 0) return false;
  let dmg = amount * t.dmgMult;
  if (e.kind === 'boss' && t.giantslayer) dmg *= 1 + B.giantslayer;
  if (t.avenger && b.squad.some((o) => o !== t && bonded(s, data, t, o) && (!o.up || o.hp < o.maxHp))) dmg *= 1 + B.avenger;
  const critChance = t.crit + (opts.physical ? t.physCrit : 0);
  const crit = opts.crit || rand(s) < critChance;
  if (crit) dmg *= B.critMult;
  const shattered = e.frozen;
  if (shattered) { dmg *= opts.vsFrozen ?? B.shatterMult; e.frozen = false; }
  dmg *= 1 + (rand(s) * 2 - 1) * B.hitSpread;
  dmg = Math.max(1, Math.round(dmg));
  const landed = Math.min(dmg, e.hp);
  t.dealt += landed;
  e.hp -= dmg;
  const rec = { foe: e.id, name: e.name, dmg, crit, shattered, kill: false };
  ctx.hits.push(rec);
  if (opts.attack && !opts.noFx) {
    for (const o of t.onHit) {
      const bonus = Math.round(val(o, t.st, t.u) * t.dmgMult);
      if (e.hp > 0) { t.dealt += Math.min(bonus, e.hp); e.hp -= bonus; rec.dmg += bonus; }
      if (o.jump) { const x = sides(b, e)[0] ?? liveFoes(b).find((y) => y !== e); if (x) hit(ctx, x, val(o, t.st, t.u), { noFx: true }); }
      if (o.shield) { const v = bonus * t.healMult; t.shield += v; }
    }
    if (t.freezeOnHit && e.hp > 0 && !shattered && rand(s) < t.freezeOnHit) freeze(ctx, e);
    if (t.archer) for (const h of t.heals) if (h.when === 'arrow') heal(ctx, mostHurt(b), val(h, t.st, t.u));
  }
  // Avalanche: "Your Shatter hits also damage every enemy adjacent to you."
  if (shattered && t.shatterSplash && !opts.noFx) for (const x of t.attackedBy.map((id) => foe(b, id)).filter((x) => x && x !== e && x.hp > 0)) hit(ctx, x, amount, { noFx: true });
  if (e.hp <= 0 && !e.dead) { rec.kill = true; killed(ctx, e, !!opts.physical); }
  return shattered;
}
const bonded = (s, data, a, o) => bond(s, a.id, o.id) >= data.pairing.bondThreshold;

function killed(ctx, e, physical) {
  const { data, s, b, t } = ctx;
  e.dead = true;
  e.hp = 0;
  e.intent = null;
  if (b.announced?.by === e.id) b.announced = null;
  t.kills++;
  t.killedNow = true;
  if (physical) t.physKill = true;
  if (e.kind === 'boss') t.bossKill = true;
  const avenges = e.downed.filter((id) => id !== t.id && bond(s, t.id, id) >= data.pairing.bondThreshold);
  t.avenged.push(...avenges);
  b.events.push({ round: b.round, type: 'kill', by: t.id, foe: e.id, ...(avenges.length ? { avenges } : {}) });
}

const mostHurt = (b) => liveSquad(b).sort((x, y) => x.hp / x.maxHp - y.hp / y.maxHp || x.at - y.at)[0];

// overShield: excess healing becomes Shield (Holy Light's text); other heals stop at full health.
function heal(ctx, who, amount, overShield = false) {
  const { data, b, t } = ctx;
  if (!who || !who.up) return;
  if (who.hp / who.maxHp < data.battle.saveBelow && who !== t) { t.saves++; b.events.push({ round: b.round, type: 'save', by: t.id, who: who.id }); }
  const v = amount * t.healMult;
  const room = who.maxHp - who.hp;
  const healed = Math.min(room, v);
  who.hp = Math.round(who.hp + healed);
  let sh = 0;
  if (overShield) { const before = who.shield; who.shield = Math.min(who.maxHp * data.battle.shieldCap, who.shield + Math.max(0, v - room)); sh = who.shield - before; }
  t.healed += healed + sh;
  if (healed >= 1 || sh >= 1) ctx.extra.push(`${who === t ? 'heals themself' : `heals ${who.name}`} ${Math.round(healed)}${sh >= 1 ? ` and Shields ${Math.round(sh)}` : ''}`);
}

// ---------- foes ----------

// Who a foe attacks next (its intent): picked at random, weighted by role. The boss's every third
// turn is its heavy attack, announced (shown) from the turn before.
function pickIntent(data, s, b, e) {
  const targets = liveSquad(b);
  if (!targets.length || e.hp <= 0) { e.intent = null; return; }
  let r = rand(s) * targets.reduce((a, t) => a + t.weight, 0);
  const t = targets.find((x) => (r -= x.weight) < 0) ?? targets[0];
  const heavy = e.kind === 'boss' && (e.acts + 1) % data.battle.boss.heavyEvery === 0;
  e.intent = { target: t.id, heavy };
  if (heavy) {
    b.announced = { by: e.id, target: t.id };
    b.events.push({ round: b.round, type: 'announce', by: e.id, target: t.id, onAct: e.acts + 1 });
    b.log.push(`Round ${b.round}: ${cap(e.name)} readies a ${data.content.FOES.heavy.toLowerCase()} on ${t.name}.`);
  }
}

function foeTurn(data, s, b, e) {
  const B = data.battle;
  b.turns.foe++;
  if (e.frozen) { e.frozen = false; b.log.push(`Round ${b.round}: ${cap(e.name)} is Frozen and skips its turn.`); return; } // "Frozen: skips its next turn"
  e.slowed = false; // Slowed lasts until the foe's next turn (it acts after everyone who is not Slowed)
  if (!e.intent || !fighter(b, e.intent.target)?.up) pickIntent(data, s, b, e);
  const heavy = !!e.intent?.heavy;
  const t = fighter(b, e.intent.target);
  e.acts++;
  if (heavy) { b.announced = null; b.events.push({ round: b.round, type: 'heavy', by: e.id, target: t.id, act: e.acts }); }
  else b.events.push({ round: b.round, type: 'attack', by: e.id, target: t.id, act: e.acts });
  const what = heavy ? `${cap(e.name)}'s ${data.content.FOES.heavy.toLowerCase()}` : cap(e.name);
  if (!t.attackedBy.includes(e.id)) t.attackedBy.push(e.id);
  const ctx = { data, s, b, t, hits: [], extra: [] };
  if (t.immune) b.log.push(`Round ${b.round}: ${what} strikes ${t.name}, who takes no damage (Divine Shield).`);
  else if (rand(s) < t.dodge) {
    b.log.push(`Round ${b.round}: ${t.name} dodges ${heavy ? what : e.name}.`);
    if (t.counterOnDodge) { hit(ctx, e, t.basic, { physical: t.physical }); b.log.push(`Round ${b.round}: ${t.name} strikes back for free: ${hitWords(ctx.hits)}.`); ctx.hits = []; } // Tempest
  } else {
    let dmg = Math.round(e.atk * (heavy ? B.boss.heavyMult : 1) * (1 + (rand(s) * 2 - 1) * B.hitSpread) * (1 - t.guard));
    const absorbed = Math.min(Math.round(t.shield), dmg); // whole points of damage
    t.shield = Math.max(0, t.shield - absorbed);
    dmg -= absorbed;
    t.hp -= dmg;
    t.taken += dmg;
    b.log.push(`Round ${b.round}: ${what} hits ${t.name} for ${dmg}${absorbed ? ` (${Math.round(absorbed)} on the Shield)` : ''}.`);
    if (t.hp <= 0) {
      if (t.lastStand && !t.lastStandUsed) {
        t.lastStandUsed = true;
        t.hp = 1;
        b.events.push({ round: b.round, type: 'laststand', who: t.id, by: e.id });
        b.log.push(`Round ${b.round}: ${t.name} takes the killing blow and stays on their feet (Last standing).`);
      } else {
        t.hp = 0;
        t.up = false;
        t.shield = 0;
        e.downed.push(t.id);
        b.events.push({ round: b.round, type: 'down', who: t.id, by: e.id });
        b.log.push(`Round ${b.round}: ${t.name} is downed.`);
        for (const o of liveFoes(b)) if (o !== e && o.intent?.target === t.id) pickIntent(data, s, b, o); // foes aiming at them pick someone else
      }
    }
  }
  // Being attacked: Avalanche slows the attacker, Warden may freeze it, Thunderlord strikes back.
  if (t.up) {
    if (t.slowAttackers && e.hp > 0) slow(ctx, e, false, false);
    if (t.freezeWhenHit && e.hp > 0 && rand(s) < t.freezeWhenHit) freeze(ctx, e);
    for (const w of t.whenHit) if (e.hp > 0) hit(ctx, e, val(w, t.st, t.u), {});
    if (ctx.hits.length) b.log.push(`Round ${b.round}: Lightning strikes back from ${t.name}: ${hitWords(ctx.hits)}.`);
    if (ctx.extra.length) b.log.push(`Round ${b.round}: ${ctx.extra.map(cap).join('; ')}.`);
  }
  if (e.hp > 0) pickIntent(data, s, b, e);
}

// ---------- words ----------

const cap = (x) => x[0].toUpperCase() + x.slice(1);
function hitWords(hits) {
  return hits.map((h) => `${h.name} ${h.dmg}${h.crit ? ' crit' : ''}${h.shattered ? ' shatter' : ''}${h.kill ? ', killed' : ''}`).join(', ');
}
function writeAction(ctx, a, target) {
  const { b, t } = ctx;
  const on = a.targetKind === 'foe' ? ` on ${foe(b, target).name}` : a.targetKind === 'ally' ? ` on ${target === t.id ? 'themself' : fighter(b, target).name}` : '';
  const parts = [];
  if (ctx.hits.length) parts.push(hitWords(ctx.hits));
  parts.push(...ctx.extra);
  b.log.push(`Round ${b.round}: ${t.name}: ${a.name}${on}${parts.length ? ` (${parts.join('; ')})` : ''}. Points ${b.points}.`);
}

// ---------- preview: the expected result of an action, without rolling ----------

// { dmg: { foeId: n }, kills: [ids], heal: { allyId: n }, shield: { allyId: n }, immune, freezes: [ids], slows: [ids], freezeChance: { foeId: p } }
export function previewAction(data, b, action, targetId) {
  const B = data.battle;
  const t = fighter(b, b.turn);
  const sp = actionSpec(b, t, action);
  const out = { dmg: {}, kills: [], heal: {}, shield: {}, immune: false, freezes: [], slows: [], freezeChance: {} };
  const hp = Object.fromEntries(liveFoes(b).map((e) => [e.id, e.hp]));
  const frozen = Object.fromEntries(liveFoes(b).map((e) => [e.id, e.frozen]));
  const slowed = Object.fromEntries(liveFoes(b).map((e) => [e.id, e.slowed]));
  const healTo = (who, v, over) => {
    const room = who.maxHp - who.hp - (out.heal[who.id] ?? 0);
    const x = v * t.healMult;
    out.heal[who.id] = (out.heal[who.id] ?? 0) + Math.max(0, Math.min(room, x));
    if (over) out.shield[who.id] = (out.shield[who.id] ?? 0) + Math.max(0, Math.min(who.maxHp * B.shieldCap - who.shield, x - Math.max(0, room)));
  };
  const exp = (e, amount, o = {}) => {
    if (!(hp[e.id] > 0)) return 0;
    let d = amount * t.dmgMult;
    if (e.kind === 'boss' && t.giantslayer) d *= 1 + B.giantslayer;
    d *= o.crit ? B.critMult : 1 + (t.crit + (o.physical ? t.physCrit : 0)) * (B.critMult - 1);
    if (frozen[e.id]) { d *= o.vsFrozen ?? B.shatterMult; frozen[e.id] = false; }
    if (o.attack) for (const h of t.onHit) d += val(h, t.st, t.u) * t.dmgMult;
    out.dmg[e.id] = (out.dmg[e.id] ?? 0) + d;
    hp[e.id] -= d;
    if (hp[e.id] <= 0 && !out.kills.includes(e.id)) out.kills.push(e.id);
    return d;
  };
  const slowIt = (e, freezes) => { if (!(hp[e.id] > 0)) return; if (slowed[e.id] && freezes) { out.freezes.push(e.id); slowed[e.id] = false; frozen[e.id] = true; } else { out.slows.push(e.id); slowed[e.id] = true; } };
  if (sp.immune) { out.immune = true; return out; }
  if (sp.kind === 'active' && sp.heal) { for (const o of liveSquad(b)) healTo(o, sp.healAmount); return out; }
  if (sp.heal) { healTo(fighter(b, targetId), sp.amount, sp.overShield); return out; }
  if (sp.attack) {
    const e = foe(b, targetId);
    for (let h = 0; h < sp.strikes; h++) {
      if (!(hp[e.id] > 0)) break;
      const wasFrozen = frozen[e.id];
      exp(e, sp.amount, { physical: sp.physical, attack: true });
      if (t.extraShot) exp(e, sp.amount * t.extraShot, { physical: sp.physical });
      if (t.slowOnHit && !wasFrozen) slowIt(e, t.slowFreezes);
      if (t.freezeOnHit && hp[e.id] > 0 && !frozen[e.id]) out.freezeChance[e.id] = Math.min(1, (out.freezeChance[e.id] ?? 0) + t.freezeOnHit); // Warden: a chance
    }
    if (sp.shield) out.shield[t.id] = (out.shield[t.id] ?? 0) + sp.shield * t.healMult;
    if (!b.firstAttackDone) for (const h of t.heals) if (h.when === 'firstAttack') for (const who of [t, ...neighbours(b, t)]) healTo(who, val(h, t.st, t.u));
    if (t.archer) for (const h of t.heals) if (h.when === 'arrow') { const m = mostHurt(b); if (m) healTo(m, val(h, t.st, t.u) * sp.strikes); }
    return out;
  }
  if (sp.area === 'strikes') { const l = liveFoes(b); for (const e of l) exp(e, (sp.amount * sp.strikes) / l.length); return out; }
  const e = foe(b, targetId);
  const list = sp.vsFrozen && e.frozen && sp.frozenSides ? areaFoes(b, 'sides', e) : areaFoes(b, sp.area, e);
  for (const x of list) { const was = slowed[x.id]; exp(x, sp.amount, { physical: sp.physical, crit: sp.crit, vsFrozen: sp.vsFrozen }); if (sp.slows) { slowed[x.id] = was; slowIt(x, sp.slowFreezes); } }
  if (sp.splash) for (const x of sides(b, e)) exp(x, sp.amount * sp.splash);
  return out;
}

// ---------- the report ----------

// The per-battle report the cards and the report screen read (same shape as the auto-battle's),
// plus turns, the minutes estimate and the full log.
export function battleReport(data, b) {
  const total = b.squad.reduce((a, t) => a + t.dealt, 0) || 1;
  const T = data.ui.time;
  return {
    year: b.year, win: b.win, boss: b.boss, rounds: b.round, reason: b.reason, threat: b.threat,
    turns: { ...b.turns }, minutes: Math.round(((b.turns.fighter * T.fighterTurn + b.turns.foe * T.foeTurn) / 60) * 100) / 100,
    foes: b.foes.map((e) => ({ id: e.id, kind: e.kind, name: e.name, fell: e.hp <= 0 })),
    fighters: b.squad.map((t) => ({
      id: t.id, name: t.name, cls: t.cls, kills: t.kills, dealt: t.dealt, share: t.dealt / total, healed: Math.round(t.healed), taken: t.taken,
      downed: !t.up, saves: t.saves, actives: t.activeUses, activeName: t.actives[0]?.name ?? null, uses: { ...t.uses },
      bossKill: t.bossKill, avenged: t.avenged.length, untouched: t.taken === 0, lastStanding: b.lastOne === t.id,
    })),
    events: b.events,
    log: [...b.log],
  };
}

// The report in plain words, one sentence per line (for the cards, BALANCE.md and the check).
export function battleWords(data, rep) {
  const who = (id) => rep.fighters.find((f) => f.id === id)?.name ?? id;
  const foeN = (id) => rep.foes.find((f) => f.id === id)?.name ?? id;
  const list = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);
  const lines = [];
  const how = rep.boss ? ', the boss fight' : rep.threat >= 1.1 ? ', stronger than usual' : rep.threat <= 0.9 ? ', weaker than usual' : '';
  lines.push(`Year ${rep.year}: ${rep.foes.length} foes${how}.`);
  for (const e of rep.events) {
    const r = `Round ${e.round}: `;
    if (e.type === 'down') lines.push(`${r}${who(e.who)} was downed by ${foeN(e.by)}.`);
    else if (e.type === 'laststand') lines.push(`${r}${who(e.who)} took a killing blow from ${foeN(e.by)} and stayed on their feet.`);
    else if (e.type === 'save') lines.push(`${r}${who(e.by)} kept ${who(e.who)} from falling.`);
    else if (e.type === 'kill' && e.avenges) lines.push(`${r}${who(e.by)} killed ${foeN(e.foe)}, avenging ${list(e.avenges.map(who))}.`);
    else if (e.type === 'kill' && e.foe === 'boss') lines.push(`${r}${who(e.by)} landed the killing blow on the boss.`);
    else if (e.type === 'lastone') lines.push(`${who(e.who)} was the last one standing.`);
    else if (e.type === 'end') {
      if (e.win) lines.push(`Won in ${rep.rounds} rounds.`);
      else if (e.reason === 'fallen') lines.push(`Lost: every fighter was downed in round ${rep.rounds}.`);
      else lines.push(`Lost: after ${rep.rounds} rounds ${rep.foes.filter((f) => !f.fell).length} foes still held the field.`);
    }
  }
  const killers = rep.fighters.filter((f) => f.kills).sort((a, b) => b.kills - a.kills);
  if (killers.length) lines.push(`Kills: ${killers.map((f) => `${f.name} ${f.kills}`).join(', ')}.`);
  const downed = rep.fighters.filter((f) => f.downed).map((f) => f.name);
  lines.push(downed.length ? `Downed: ${list(downed)}.` : 'Nobody was downed.');
  return lines.map(cap);
}
