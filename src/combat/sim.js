// The fight: pure and seeded (no screen, no clock, no Math.random). Same squads + same seed = same fight, event for event.
// Reactions work like a stack: each trigger is answered at once, and a reaction can itself be answered first.
// Copied from royal-squad-combat. Added for the eight-year era: a unit can carry its own name, stats, reactions and traits
// (see makeUnits), the four gift actions, Shield, Slowed and Frozen, and a deeds tally. A plain { cls, at, order } unit fights
// exactly as it did there (npm run check compares 200 such fights with fingerprints taken from that repository).
import { COMBAT, SLOTS } from './data.js';

export function makeRng(seed) {
  let s = (Math.imul(seed, 2654435761) ^ 0x5bd1e995) >>> 0;
  return () => {
    s = (s + 0x6d2b79f5) >>> 0;
    let t = s;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const LISTS = new WeakMap();
export function classAbilities(data, cls, type) {
  let m = LISTS.get(data);
  if (!m) {
    m = {};
    for (const [k, a] of Object.entries(data.abilities)) ((m[a.cls] ??= { regular: [], reaction: [] })[a.type]).push(k);
    LISTS.set(data, m);
  }
  return m[cls][type];
}

// What is wrong with a squad (empty list = fine). Used by the setup screen and the tests.
export function squadProblems(data, squad) {
  const out = [];
  if (!squad.length || squad.length > 6) out.push('a squad has 1 to 6 units');
  if (new Set(squad.map((u) => u.at)).size !== squad.length) out.push('two units share a place');
  for (const u of squad) {
    if (!SLOTS.includes(u.at)) out.push(`no such place: ${u.at}`);
    const own = classAbilities(data, u.cls, 'regular');
    if (u.order.length !== 3 || new Set(u.order).size !== 3 || u.order.some((k) => !own.includes(k))) out.push(`${u.cls}: the order must hold its three Regular Actions`);
    u.order.forEach((k, i) => { const s = data.abilities[k]?.slot; if (s && s !== i + 1) out.push(`${data.abilities[k].name} must be in slot ${s}`); });
  }
  return out;
}

function makeUnits(data, squad, side) {
  const total = {}, seen = {};
  for (const u of squad) if (!u.name) total[u.cls] = (total[u.cls] ?? 0) + 1;
  return [...squad].sort((a, b) => SLOTS.indexOf(a.at) - SLOTS.indexOf(b.at)).map((u) => {
    const c = data.classes[u.cls], slot = SLOTS.indexOf(u.at);
    seen[u.cls] = (seen[u.cls] ?? 0) + 1;
    const base = { giftPower: 100, ...c, ...u.stats }; // (era) stats: this unit's own numbers over its class's
    return {
      id: `${side ? 'r' : 'b'}${slot}`, side, cls: u.cls, slot, front: slot < 3, base,
      ref: u.ref, gift: u.gift, boss: u.boss, fresh: u.fresh, reactions: u.reactions,   // (era) who this is in the dynasty; which reactions they know (none given: all of the class's)
      tr: Object.fromEntries((u.traits ?? []).map((t) => [t, true])), bonded: u.bonded ?? [], shield: u.shield ?? 0, slowed: false, iced: false, lastUsed: false, windUsed: false,
      deeds: { saves: 0, turned: [], avenged: 0, bossKill: false, took: 0 },
      name: u.name ?? `${side ? 'Red' : 'Blue'} ${c.name}${total[u.cls] > 1 ? ' ' + seen[u.cls] : ''}`,
      order: [...u.order], next: 0, max: base.health, hp: base.health, alive: true,
      rp: 0, xp: 0, used: {},                       // rp: Regular points, xp: Reaction points, used: reactions used this round
      plus: { dodge: 0, armor: 0 }, rage: 0, vengeance: false, bless: 0,
      burn: 0, marked: false, stealth: false, frozen: 0, immune: 0, channel: null,
      tally: { damage: 0, healing: 0, kills: 0, uses: {}, denied: {}, missed: {}, dealt: {}, healed: {}, stopped: {}, fellAt: null }, // dealt, healed, stopped: by ability; fellAt: [round, turn]
    };
  });
}

// squads: [blue, red], each a list of { cls, at, order }. log: keep the event list. off: abilities that do nothing (the report uses it).
export function runFight(data, squads, seed = 1, { log = true, off = null } = {}) {
  const R = data.rules, X = data.reactions, AB = data.abilities;
  const rand = makeRng(seed);
  const units = [...makeUnits(data, squads[0], 0), ...makeUnits(data, squads[1], 1)];
  const byId = Object.fromEntries(units.map((u) => [u.id, u]));
  const S = { round: 0, turn: 0, over: false, winner: null, turns: 0, chain: 0, longest: 0, revives: [], fallen: [] };
  const events = [];
  const emit = (t, e) => { if (log) events.push({ t, ...e }); };
  const add = (t, k, n) => { t[k] = (t[k] ?? 0) + n; };
  const count = (u, k) => { u.tally.uses[k] = (u.tally.uses[k] ?? 0) + 1; };
  const first = rand() < 0.5 ? 0 : 1;               // which side goes first when Agility is tied

  // ---- reading a unit
  const blessed = (u, v) => v * (1 + (u.bless * X.blessStats) / 100);
  const stat = (u, k) => blessed(u, u.base[k] + (u.plus[k] ?? 0));
  const knows = (u, k) => (u.reactions ? u.reactions.includes(k) : classAbilities(data, u.cls, 'reaction').includes(k));
  const wounded = (u) => u.bonded.length && units.some((f) => u.bonded.includes(f.ref) && f.hp < f.max);
  const armor = (u) => Math.min(R.maxArmor, stat(u, 'armor'));
  const dodge = (u) => Math.min(R.maxDodge, stat(u, 'dodge'));
  const damageMult = (u, a, f) => (stat(u, a.gift ? 'giftPower' : 'power') / 100) * (f.boss && u.tr.giantslayer ? 1 + X.giantslayer / 100 : 1) * (u.tr.avenger && wounded(u) ? 1 + X.avenger / 100 : 1) * (1 + (u.rage * X.enrageDamage) / 100) * (u.vengeance ? 1 + X.vengeanceDamage / 100 : 1);
  const living = (side) => units.filter((u) => u.side === side && u.alive);
  const share = (u) => u.hp / u.max;
  const lowest = (list) => list.reduce((a, b) => (!a || share(b) < share(a) - 1e-9 ? b : a), null);
  const canAct = (u) => u.alive && !u.frozen && !u.channel;

  // ---- choosing targets
  function weighted(list) {
    const w = list.map((u) => stat(u, 'presence') * (u.front ? R.frontRowPresence : 1));
    let r = rand() * w.reduce((a, b) => a + b, 0);
    for (let i = 0; i < list.length; i++) { r -= w[i]; if (r < 0) return list[i]; }
    return list[list.length - 1];
  }
  function pickOne(u, a) {
    let list = living(1 - u.side).filter((f) => !f.stealth);
    if (!list.length) return null;
    if (a.target === 'random') return list[Math.floor(rand() * list.length)];
    if (a.target === 'back') { const back = list.filter((f) => !f.front); if (back.length) list = back; }
    return weighted(list);
  }
  const beside = (u, f) => (f.front === u.front && Math.abs(f.slot - u.slot) === 1) || Math.abs(f.slot - u.slot) === 3;
  function pickArea(u, a) {
    const foes = living(1 - u.side);
    if (a.hits === 'all') return foes;
    if (a.hits === 'near' || a.hits === 'chain') {
      if (!foes.length) return foes;
      const seen = foes.filter((f) => !f.stealth), first = weighted(seen.length ? seen : foes), rest = foes.filter((f) => f !== first);
      if (a.hits === 'near') return [first, ...rest.filter((f) => beside(first, f))];
      const jumps = []; while (jumps.length < 2 && rest.length) jumps.push(...rest.splice(Math.floor(rand() * rest.length), 1));
      return [first, ...jumps];
    }
    const front = foes.filter((f) => f.front);
    return front.length ? front : foes;
  }

  // ---- reactions
  // Everyone who answers one trigger: defending side first, then by place on the grid, then by the sheet's order.
  function window(defending, cause, test) {
    if (S.over) return;
    const waiting = [];
    for (const side of [defending, 1 - defending]) for (const u of units) {
      if (u.side !== side || !u.alive) continue;
      for (const k of u.reactions ?? classAbilities(data, u.cls, 'reaction')) if (test[k]?.(u)) waiting.push([u, k]);
    }
    for (const [u, k] of waiting) {
      if (S.over) return;
      const hit = u.alive && !off?.has(k) && test[k](u);            // still true? an earlier reaction may have changed things
      if (!hit || !canAct(u)) continue;
      if ((u.used[k] ?? 0) >= (k === 'mending' ? X.mendingCharges : 1)) { if (TOLD.has(k)) emit('spent', { u: u.id, k, cause }); continue; }
      if (u.xp <= 0) { u.tally.denied[k] = (u.tally.denied[k] ?? 0) + 1; emit('denied', { u: u.id, k, cause }); continue; }
      if (rand() * 100 >= X.chance) { u.tally.missed[k] = (u.tally.missed[k] ?? 0) + 1; emit('unlucky', { u: u.id, k, cause, told: TOLD.has(k) }); continue; }   // costs no point and no use: it may still trigger next time
      react(u, k, hit, cause);
    }
  }
  const TOLD = new Set(['parry', 'iceblock', 'counterspell', 'protector', 'retribution', 'mending', 'executor']);   // the ones a player waits for: say so when they are used up
  const DO = {};
  function react(u, k, hit, cause) {
    u.xp--; u.used[k] = (u.used[k] ?? 0) + 1; count(u, k);
    S.chain++; S.longest = Math.max(S.longest, S.chain);
    const target = hit?.id ?? (hit?.u ? hit.u.id : null);
    emit('react', { u: u.id, k, target, cause, depth: S.chain, xp: u.xp });
    // an ally's Bless answers the reaction before it resolves
    window(u.side, { why: 'reaction', by: u.id, k }, { bless: (p) => p.side === u.side && p !== u && u });
    if (!S.over && u.alive) DO[k](u, hit, cause);
    emit('done', { u: u.id, k, depth: S.chain });
    S.chain--;
  }

  // ---- hurting, healing, dying
  function roll(u, f, a) {
    if (rand() * 100 < dodge(f)) return { to: f, kind: 'dodge', amount: 0 };
    const crit = a.alwaysCrit || rand() * 100 < (a.highCrit ? Math.max(blessed(u, R.highCrit), stat(u, 'crit')) : stat(u, 'crit'));
    const amount = Math.max(1, Math.round(data.damage[a.damage] * damageMult(u, a, f) * (crit ? R.critDamage : 1) * (1 - armor(f) / 100) * (f.marked ? 1 + X.markDamage / 100 : 1)));
    return { to: f, kind: 'hit', amount, crit };
  }
  // One attack on one or more enemies: the "before" reactions, then all the damage at once, then the "after" reactions.
  function strike(u, k, targets, { regular, single }) {
    const a = AB[k], shot = regular && a.shots ? S.shot : undefined;
    if (single && regular) {
      const cause = { why: 'targeted', by: u.id, k, target: targets[0].id, shot };
      window(targets[0].side, cause, { protector: (w) => w.side === targets[0].side && w !== targets[0] && !targets[0].front && !S.redirect && targets[0] });
    }
    if (S.over || !u.alive) return;
    const spared = single && S.redirect ? targets[0] : null;   // whoever a Protector stepped in front of
    if (single && S.redirect) { targets = [S.redirect]; S.redirect = null; }
    const hits = targets.map((f) => (k === 'executor' ? { to: f, kind: 'hit', amount: f.hp, execute: true } : roll(u, f, a)));
    if (spared && hits[0].kind === 'hit' && hits[0].amount >= spared.hp + spared.shield) saved(targets[0], spared, 'protector');
    for (const h of hits) {
      const f = h.to;
      if (f.immune || f.frozen) { h.kind = 'immune'; h.amount = 0; continue; }
      window(f.side, { why: 'attacked', by: u.id, k, target: f.id, shot, amount: h.amount, hp: f.hp }, {
        parry: (w) => w === f && h.kind !== 'parry' && h,
        iceblock: (m) => single && m === f && h.kind === 'hit' && h.amount >= f.hp + f.shield && (m.tally.uses.iceblock ?? 0) < X.iceblockPerFight && h,
      });
      if (S.over) return;
    }
    const down = [], dealt = [], crossed = [];
    for (const h of hits) {
      const f = h.to;
      if (h.kind !== 'hit' || !f.alive) { h.amount = 0; h.left = f.hp; continue; }
      const soak = h.execute ? 0 : Math.min(f.shield, h.amount); f.shield -= soak; if (soak) h.soak = soak;
      if (soak && soak >= h.amount) { h.left = f.hp; h.took = 0; continue; }          // the Shield took all of it: not damaged
      const before = share(f); let took = Math.min(f.hp, h.amount - soak);
      if (took >= f.hp && f.tr.laststanding && !f.lastUsed) { f.lastUsed = true; h.survived = true; took = f.hp - 1; }
      f.hp -= took; h.left = f.hp; h.took = took; u.tally.damage += took; add(u.tally.dealt, k, took); f.deeds.took += took; dealt.push(f);
      if (f.hp <= 0) down.push(f);
      else if (before * 100 >= X.executorBelow && share(f) * 100 < X.executorBelow) crossed.push(f);
    }
    emit('hits', { by: u.id, k, hits: hits.map((h) => ({ to: h.to.id, kind: h.kind, amount: h.amount, crit: !!h.crit, left: h.left, execute: !!h.execute, soak: h.soak, survived: h.survived })) });
    for (const h of hits) if (h.kind === 'hit' && h.to.hp > 0) {
      if (a.burns) { h.to.burnFor = Math.max(h.to.burn ? h.to.burnFor : 0, a.hits === 'one' ? R.burnDamage : R.areaBurn); h.to.burn = R.burnTurns; h.to.burnBy = u; emit('burning', { u: h.to.id }); }
      if (a.steals) losePoint(u, h.to, a.steals);
      if (a.chills) {
        if (h.to.slowed) { h.to.slowed = false; h.to.iced = true; emit('iced', { u: h.to.id }); } else if (!h.to.iced) { h.to.slowed = true; emit('slowed', { u: h.to.id }); }
      }
    }
    if (a.drains && dealt.length) restore(u, u, hits[0].took, k);
    for (const f of down) {
      if (!single && f.cls === 'mage' && knows(f, 'iceblock') && !f.used.iceblock && f.xp > 0) emit('note', { u: f.id, k, why: 'area' });
      die(f, u, regular ? null : k);
    }
    if (S.over) return;
    after(u, k, { dealt, down, crossed, regular, single, shot });
  }
  function after(u, k, { dealt, down, crossed, regular, single, shot }) {
    if (!dealt.length) return;
    const alive = (list) => lowest(list.filter((f) => f.alive && f.hp > 0));     // several to choose from: the lowest % health
    const side = dealt[0].side, foeOf = (r) => r.side !== side;
    window(side, { why: 'damaged', by: u.id, k, shot, targets: dealt.map((f) => f.id), down: down.map((f) => f.id) }, {
      ...deathTests(down),
      followup: (r) => r === u && regular && alive(dealt),
      executor: (r) => foeOf(r) && alive(crossed.filter((f) => !f.immune && !f.frozen && share(f) * 100 < X.executorBelow)),
      mark: (r) => r === u && alive(dealt.filter((f) => !f.marked)),
      teamup: (r) => foeOf(r) && r !== u && alive(dealt.filter((f) => f.marked)),
      mending: (r) => single && !foeOf(r) && r !== dealt[0] && alive(dealt),
      retribution: (r) => dealt.includes(r) && r.alive && u.alive && u,
    });
  }
  const deathTests = (down) => (!down.length ? {} : {
    enrage: (r) => r.side === down[0].side && down.some((f) => f !== r && !f.alive) && r,
    resurrection: (r) => r.side === down[0].side && down.find((f) => !f.alive && f !== r && !S.revives.some((v) => v.who === f)),
    vengeance: (r) => r.side === down[0].side && !r.vengeance && living(r.side).length === 1 && r,
  });
  // (era) deeds: a killing blow kept from an ally (or from oneself, by a reaction); k: the reaction that did it, or null
  function saved(u, f, k) { if (u !== f) u.deeds.saves++; if (k) u.deeds.turned.push({ k, who: f.ref ?? f.id, name: f.name, did: u === f ? 'survived' : 'saved' }); }
  function die(f, by, k = null) {
    f.shield = 0; f.slowed = false; f.iced = false; S.fallen.push({ who: f, by });
    if (by && by.side !== f.side) {
      if (f.boss) by.deeds.bossKill = true;
      if (S.fallen.some((x) => x.by === f && by.bonded.includes(x.who.ref))) by.deeds.avenged++;
      if (k) by.deeds.turned.push({ k, who: f.ref ?? f.id, name: f.name, did: 'killed' });
    }
    f.alive = false; f.hp = 0; f.burn = 0; f.marked = false; f.stealth = false; f.immune = 0; f.frozen = 0; f.bless = 0;
    f.tally.fellAt = [S.round, S.turn];
    if (by) by.tally.kills++;
    emit('death', { u: f.id, by: by?.id ?? null });
    if (f.channel) { const lost = S.revives.filter((v) => v.by === f); S.revives = S.revives.filter((v) => v.by !== f); f.channel = null; for (const v of lost) emit('revivelost', { u: f.id, target: v.who.id }); }
    if (!living(f.side).length) end(1 - f.side);
  }
  function restore(u, f, amount, k) {
    if (u.tr.savior) amount *= 1 + X.savior / 100;
    const got = Math.min(f.max - f.hp, Math.round(amount));
    if (got > 0 && u !== f && share(f) * 100 < X.saveBelow) saved(u, f, AB[k].type === 'reaction' ? k : null);
    f.hp += got; u.tally.healing += got; add(u.tally.healed, k, got);
    emit('heal', { by: u.id, to: f.id, k, amount: got, left: f.hp });
    if (AB[k].shields) {
      const add = Math.max(0, Math.min(Math.round(amount) - got, Math.round(f.max * R.shieldCap) - f.shield));
      if (add) { f.shield += add; emit('shield', { by: u.id, u: f.id, k, amount: add, total: f.shield }); }
    }
  }
  function losePoint(u, f, type) {
    const key = type === 'regular' ? 'rp' : 'xp', had = f[key] > 0;
    if (had) f[key]--;
    count(u, had ? `${type}PointTaken` : `${type}PointMissed`);
    emit('point', { u: f.id, type, had, left: f[key] });
  }
  function end(winner) { S.over = true; S.winner = winner; S.endTurn = S.turn; }

  // ---- what each reaction does
  Object.assign(DO, {
    protector: (u, f) => { S.redirect = u; emit('redirect', { u: u.id, from: f.id }); },
    parry: (u, h) => { if (h.kind === 'hit' && h.amount >= u.hp + u.shield) saved(u, u, 'parry'); if (h.kind === 'hit') add(u.tally.stopped, 'parry', h.amount); h.kind = 'parry'; h.amount = 0; },
    enrage: (u) => { u.rage++; emit('buff', { u: u.id, k: 'enrage', n: u.rage }); },
    followup: (u, f) => strike(u, 'followup', [f], { single: true }),
    stealth: (u) => { u.stealth = true; emit('buff', { u: u.id, k: 'stealth' }); },
    executor: (u, f) => strike(u, 'executor', [f], { single: true }),
    counterspell: (u, act) => { act.cancelled = true; },
    iceblock: (u, h) => { saved(u, u, 'iceblock'); add(u.tally.stopped, 'iceblock', h.amount); u.frozen = X.iceblockTurns; h.kind = 'immune'; h.amount = 0; emit('buff', { u: u.id, k: 'iceblock' }); },
    resonance: (u) => perform(u, u.order[1], true),
    pack: (u) => { for (const f of living(u.side)) f.plus.dodge += X.packDodge; emit('buff', { u: u.id, k: 'pack', all: true }); },
    teamup: (u, f) => strike(u, 'teamup', [f], { single: true }),
    mark: (u, f) => { f.marked = true; emit('marked', { u: f.id, by: u.id }); },
    resurrection: (u, f) => { u.channel = f; S.revives.push({ who: f, by: u }); emit('channel', { u: u.id, target: f.id }); },
    mending: (u, f) => restore(u, f, data.healing.low * (stat(u, 'power') / 100), 'mending'),
    bless: (u, f) => { f.bless++; emit('buff', { u: f.id, k: 'bless', n: f.bless }); },
    aura: (u) => { for (const f of living(u.side)) f.plus.armor += X.auraArmor; emit('buff', { u: u.id, k: 'aura', all: true }); },
    vengeance: (u) => { u.vengeance = true; u.immune = X.vengeanceTurns + (S.ending && X.vengeanceTurns === 1 ? 1 : 0); emit('buff', { u: u.id, k: 'vengeance' }); },
    retribution: (u, f) => strike(u, 'retribution', [f], { single: true }),
  });

  // ---- one Regular Action
  function perform(u, k, replay = false) {
    const a = AB[k], act = { cancelled: false };
    let targets = [], fizzle = null;
    if (a.healing && !a.damage) targets = [lowest(living(u.side))];
    else if (k === 'layhands') {
      const near = living(u.side).filter((f) => f !== u && beside(u, f));
      if (near.length && !off?.has(k)) targets = [lowest(near)]; else fizzle = 'no ally stands next to them';
    } else if (a.hits === 'one') {
      const f = pickOne(u, a);
      if (f) targets = [f]; else fizzle = 'every enemy is hidden';
    } else targets = pickArea(u, a);
    emit('act', { u: u.id, k, targets: targets.map((f) => f.id), replay, rp: u.rp, next: u.next, area: !!a.hits && a.hits !== 'one' });
    if (u.cls === 'mage' || u.cls === 'priest') window(1 - u.side, { why: 'casts', by: u.id, k }, { counterspell: (m) => m.side !== u.side && !act.cancelled && Object.assign(act, { id: u.id }) });
    if (S.over || !u.alive) return;
    if (act.cancelled) { emit('cancelled', { u: u.id, k }); return; }
    if (fizzle) { emit('fizzle', { u: u.id, k, why: fizzle }); return; }
    if (k === 'layhands') return restore(u, targets[0], targets[0].max, k);
    if (a.healing) {
      const amount = data.healing[a.healing] * (stat(u, a.gift ? 'giftPower' : 'power') / 100);
      for (const f of (a.heals ?? a.hits) === 'all' ? living(u.side) : targets) restore(u, f, amount, k);
      if (!a.damage) return;
    }
    if (a.hits !== 'one') return strike(u, k, targets, { regular: true, single: false });
    for (let i = 0; i < (a.shots ?? 1) && !S.over && canAct(u); i++) {
      const f = i ? pickOne(u, a) : targets[0];
      if (!f) break;
      S.shot = i + 1; if (a.shots) emit('shot', { u: u.id, k, n: i + 1, of: a.shots, target: f.id });
      strike(u, k, [f], { regular: true, single: true });
    }
  }
  function takeTurn(u) {
    if (!u.alive) return;
    if (u.frozen) return emit('skip', { u: u.id, why: 'iceblock' });
    if (u.channel) return emit('skip', { u: u.id, why: 'channel' });
    if (u.iced) { u.iced = false; if (u.rp > 0) u.rp--; return emit('skip', { u: u.id, why: 'iced', rp: u.rp }); }
    if (u.rp <= 0) return emit('skip', { u: u.id, why: 'points' });
    const k = u.order[u.next], kills = u.tally.kills;
    u.rp--; u.next = (u.next + 1) % 3; count(u, k);
    if (u.stealth) { u.stealth = false; emit('unstealth', { u: u.id }); }
    perform(u, k);
    // (era) Second wind: once per battle, act again after a kill. The extra action costs no point.
    if (u.tr.secondwind && !u.windUsed && !S.over && canAct(u) && u.tally.kills > kills) { u.windUsed = true; u.rp++; emit('again', { u: u.id }); takeTurn(u); }
  }
  // Highest Agility first; tied units alternate sides, starting with the side that won the coin toss.
  function turnOrder() {
    const groups = {};
    for (const u of units) if (u.alive) (groups[Math.round((stat(u, 'agility') - (u.slowed ? R.slowAgility : 0)) * 100)] ??= [[], []])[u.side].push(u);
    const out = [];
    for (const g of Object.keys(groups).map(Number).sort((a, b) => b - a)) {
      const [a, b] = [groups[g][first], groups[g][1 - first]];
      for (let i = 0; i < Math.max(a.length, b.length); i++) { if (a[i]) out.push(a[i]); if (b[i]) out.push(b[i]); }
    }
    return out;
  }

  // ---- the fight
  emit('start', { first, units: units.map((u) => ({ id: u.id, side: u.side, cls: u.cls, slot: u.slot, name: u.name, max: u.max, order: u.order, ref: u.ref, gift: u.gift, boss: u.boss, reactions: u.reactions, fresh: u.fresh, shield: u.shield || undefined })) });
  while (!S.over && S.round < R.maxRounds) {
    S.round++;
    for (const u of units) { u.rp = R.regularPoints; u.xp = R.reactionPoints; u.used = {}; u.bless = 0; u.frozen = 0; }
    for (const u of units) if (u.channel && !S.revives.some((v) => v.by === u)) u.channel = null;
    emit('round', { n: S.round });
    if (S.round === 1) window(first, { why: 'start' }, { stealth: (r) => r, pack: (r) => r, aura: (r) => r });
    for (S.turn = 1; S.turn <= R.turnsPerRound && !S.over; S.turn++) {
      S.turns++;
      const due = S.revives; S.revives = [];
      for (const { who, by } of due) {
        who.alive = true; who.hp = Math.round((who.max * X.reviveHealth) / 100);
        if (S.turn === 1) by.channel = null;        // a new round frees the Priest; otherwise busy until the round ends
        saved(by, who, 'resurrection');
        emit('revive', { u: who.id, by: by.id, left: who.hp });
      }
      const order = turnOrder();
      emit('turn', { n: S.turn, round: S.round, order: order.map((u) => u.id) });
      for (const u of order) { if (S.over) break; emit('next', { u: u.id }); takeTurn(u); }
      if (S.over) break;
      emit('turnend', { n: S.turn });
      S.ending = true; // a one-turn immunity won in this step is for the next turn, not for the end of this one
      for (const u of order) if (u.alive && u.burn > 0 && !S.over) {
        u.burn--;
        if (u.immune || u.frozen) continue;
        const before = share(u); let took = Math.min(u.hp, u.burnFor);
        if (took >= u.hp && u.tr.laststanding && !u.lastUsed) { u.lastUsed = true; took = u.hp - 1; } // "survive a killing blow" counts burning too
        u.hp -= took; u.deeds.took += took; u.burnBy.tally.damage += took; emit('burn', { u: u.id, amount: took, left: u.hp, turns: u.burn });
        const down = u.hp <= 0 ? [u] : [];
        if (down.length) die(u, u.burnBy);
        const crossed = u.alive && before * 100 >= X.executorBelow && share(u) * 100 < X.executorBelow;
        window(u.side, { why: 'burn', target: u.id, down: down.map((f) => f.id) }, { ...deathTests(down), executor: (r) => r.side !== u.side && crossed && u.alive && u });
      }
      if (S.turn === R.turnsPerRound) window(first, { why: 'roundend' }, { resonance: (r) => r });
      for (const u of units) if (u.frozen) { u.frozen--; if (!u.frozen) emit('fade', { u: u.id, k: 'iceblock' }); }
      for (const u of units) if (u.immune) { u.immune--; if (!u.immune) emit('fade', { u: u.id, k: 'vengeance' }); }
      S.ending = false;
    }
  }
  S.turn = S.endTurn ?? R.turnsPerRound;
  emit('end', { winner: S.winner, round: S.round, turn: S.turn });
  return { events, winner: S.winner, rounds: S.round, turn: S.turn, turns: S.turns, first, longest: S.longest, seed, fallen: [...new Set(S.fallen.map((x) => x.who))].filter((u) => !u.alive).map((u) => u.id),
    units: units.map((u) => ({ id: u.id, side: u.side, cls: u.cls, name: u.name, hp: u.hp, max: u.max, alive: u.alive, tally: u.tally, ref: u.ref, gift: u.gift, boss: !!u.boss, deeds: u.deeds, base: u.base })) }; // (era) base: their own numbers, for the action texts
}

// A short fingerprint of a fight, so the check can compare browser and Node in one line.
export function fightDigest(events) {
  let h = 2166136261;
  for (const ch of JSON.stringify(events)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return `${events.length} events #${(h >>> 0).toString(16)}`;
}
