// The fight: pure and seeded (no screen, no clock, no Math.random). Same squads + same seed = same fight, event for event.
// Reactions work like a stack: each trigger is answered at once, and a reaction can itself be answered first.
// Copied from royal-squad-combat. Added for the eight-year era: a unit can carry its own name, stats, reactions and traits
// (see makeUnits), the four gift actions, Shield, Slowed and Frozen, and a deeds tally. A plain { cls, at, order } unit fights
// exactly as it did there. The depth pass (depth.js) added signatures, bond reactions, equipment and a larger action library (npm run check compares 200 such fights with fingerprints taken from that repository).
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
    for (const [k, a] of Object.entries(data.abilities)) if (!a.add) ((m[a.cls] ??= { regular: [], reaction: [] })[a.type]).push(k);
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

// Perks: what a unit's signatures and equipment do in the fight, added up. pk: how much of each; src: which signature or piece it is
// (so the screen can name it). by: an Heirloom's effect is a tenth stronger. An enemy's identity gives perks too (perk).
function perks(data, u) {
  const pk = {}, src = {};
  const add = (id, fight, by = 1) => { for (const [k, v] of Object.entries(fight ?? {})) { pk[k] = (pk[k] ?? 0) + v * by; src[k] ??= id; } };
  for (const id of u.signs ?? []) add(id, data.signs[id].fight);
  for (const g of u.gear ?? []) add(g.id, data.gear[g.id].fight, g.by);
  add('identity', u.perk);
  return { pk, src };
}
function makeUnits(data, squad, side) {
  const total = {}, seen = {};
  for (const u of squad) if (!u.name) total[u.cls] = (total[u.cls] ?? 0) + 1;
  return [...squad].sort((a, b) => SLOTS.indexOf(a.at) - SLOTS.indexOf(b.at)).map((u) => {
    const c = data.classes[u.cls], slot = SLOTS.indexOf(u.at);
    seen[u.cls] = (seen[u.cls] ?? 0) + 1;
    const base = { giftPower: 100, ...c, ...u.stats }, { pk, src } = perks(data, u), kin = u.kin ?? {}; // (era) stats: this unit's own numbers over its class's
    return {
      id: `${side ? 'r' : 'b'}${slot}`, side, cls: u.cls, slot, front: slot < 3, base,
      ref: u.ref, gift: u.gift, boss: u.boss, huge: u.huge, fresh: u.fresh, reactions: u.reactions,   // (era) who this is in the dynasty; which reactions they know (none given: all of the class's)
      tr: Object.fromEntries((u.traits ?? []).map((t) => [t, true])), bonded: u.bonded ?? [], shield: u.shield ?? 0, slowed: false, iced: false, lastUsed: false, windUsed: false,
      pk, src, kin, signs: u.signs, gear: u.gear, honed: u.honed ?? [], knows: [...(u.reactions ?? classAbilities(data, u.cls, 'reaction')), ...Object.keys(kin)], // kin: { bond reaction: who with }
      scale: 1, acted: false, struck: false, focus: false, grown: 0, grudge: 0, spite: 0, boosted: false, exposed: false, guard: false, prey: null, rime: 0, poison: 0, poisonFor: 0, poisonBy: null, renew: [], vialed: false, risen: false, turnKill: 0,
      deeds: { saves: 0, turned: [], avenged: 0, bossKill: false, took: 0 },
      name: u.name ?? `${side ? 'Red' : 'Blue'} ${c.name}${total[u.cls] > 1 ? ' ' + seen[u.cls] : ''}`,
      order: [...u.order], next: 0, max: base.health, hp: base.health, alive: true,
      rp: 0, xp: 0, used: {},                       // rp: Regular points, xp: Reaction points, used: reactions used this round
      plus: { dodge: 0, armor: 0 }, rage: 0, vengeance: false, bless: 0,
      burn: 0, marked: false, stealth: false, frozen: 0, immune: 0, channel: null,
      tally: { damage: 0, healing: 0, kills: 0, uses: {}, denied: {}, missed: {}, dealt: {}, healed: {}, stopped: {}, perks: {}, fellAt: null }, // perks: what each signature or piece of equipment added, by its id. dealt, healed, stopped: by ability; fellAt: [round, turn]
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
  // Everything a signature, a piece of equipment or a stance multiplies a hit by: [factor, whose, which]. The part each one added is counted.
  function extras(u, a, f, regular, tier, single) {
    const p = u.pk, q = f.pk, many = (a.hits && a.hits !== 'one') || a.sweeps, out = [], on = (x, who, id) => out.push([1 + x / 100, who, id]);
    if (u.scale !== 1) out.push([u.scale]);
    if (u.boosted) on(R.focus);
    if (f.exposed) on(R.exposed);
    if (f.guard) out.push([1 - R.guard / 100]);
    if (u.grown) on(u.grown);
    if (p.warded && u.shield > 0) on(p.warded, u, u.src.warded);
    for (const o of leaders) if (o !== u && o.alive && o.side === u.side) on(o.pk.command, o, o.src.command);
    if (u.spite && regular) on(u.spite, u, u.src.grudge);
    if (p.preys && ailing(f)) on(p.preys, u, u.src.preys);
    if (p.price && regular) on(p.price, u, u.src.price);
    if (p.swift) { const lead = agilityOf(u) - agilityOf(f); if (lead > 0) on(lead * p.swift, u, u.src.swift); }
    if (p.bulk && single && a.type !== 'sign') on((100 * u.max * p.bulk) / 100 / Math.max(1, data.damage[tier] * damageMult(u, a, f) * u.scale), u, u.src.bulk);
    if (p.scorch && f.burn > 0) on(p.scorch, u, u.src.scorch);
    if (p.shatter && (f.slowed || f.iced || f.rime)) on(p.shatter, u, u.src.shatter);
    if (p.backRow && !f.front) on(p.backRow, u, u.src.backRow);
    if (p.finish && share(f) < 0.5) on(p.finish, u, u.src.finish);
    if (p.reactDamage && a.type === 'reaction') on(p.reactDamage, u, u.src.reactDamage);
    if (q.hardy) on(-q.hardy, f, f.src.hardy);
    if (q.plate && !a.magic && !a.pierce) out.push([1 - q.plate / 100]);
    if (q.crowd && many) out.push([1 + q.crowd / 100, f, 'identity']);
    if (q.thick && many) out.push([1 - q.thick / 100]);
    if (q.brittle && tier === 'high') out.push([1 + q.brittle / 100, f, 'identity']);
    return out;
  }
  // (R9) stronger for the rest of the fight: crits, kills, Reactions, turns. In %, and which signature it came from.
  function grow(u, key) { const n = u.pk[key]; if (!n || !u.alive || S.over) return; u.grown += n; (u.grew ??= {})[key] = (u.grew[key] ?? 0) + n; helped(u, u.src[key], n); emit('grow', { u: u.id, id: u.src[key], n, all: u.grown }); }
  const uplift = (u) => (1 + u.grown / 100) * (u.pk.warded && u.shield > 0 ? 1 + u.pk.warded / 100 : 1) * leaders.reduce((a, o) => (o !== u && o.alive && o.side === u.side ? a * (1 + o.pk.command / 100) : a), 1);
  const leaders = units.filter((u) => u.pk.command);
  // Whom a Hunter marks: the boss, or else whoever's hardest single hit is the biggest.
  const might = (f) => (f.boss ? 1e6 : 0) + Math.max(0, ...f.order.map((k) => (AB[k].damage ? data.damage[AB[k].damage] * stat(f, AB[k].gift ? 'giftPower' : 'power') * (AB[k].alwaysCrit ? R.critDamage : 1) : 0)));
  const agilityOf = (u) => stat(u, 'agility') - (u.slowed ? R.slowAgility : u.rime), ailing = (f) => f.burn > 0 || f.poison > 0 || f.slowed || f.iced || f.rime > 0 || f.marked;
  const helped = (u, id, n) => { if (n > 0) add(u.tally.perks, id, n); };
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
    const wall = list.filter((f) => f.pk.taunt); if (wall.length) return weighted(wall);
    if (u.prey && list.includes(u.prey) && !(a.target === 'back' && u.prey.front && list.some((f) => !f.front))) return u.prey; // Marked: every action goes to them, if it can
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
      const seen = foes.filter((f) => !f.stealth), walls = seen.filter((f) => f.pk.taunt), first = !walls.length && seen.includes(u.prey) ? u.prey : weighted(walls.length ? walls : seen.length ? seen : foes), rest = foes.filter((f) => f !== first);
      if (a.hits === 'near') return [first, ...rest.filter((f) => beside(first, f))];
      const jumps = []; while (jumps.length < 2 && rest.length) jumps.push(...rest.splice(Math.floor(rand() * rest.length), 1));
      return [first, ...jumps];
    }
    const row = foes.filter((f) => f.front === (a.hits !== 'back'));
    return row.length ? row : foes;
  }

  // ---- reactions
  // Everyone who answers one trigger: defending side first, then by place on the grid, then by the sheet's order.
  function window(defending, cause, test) {
    if (S.over) return;
    const waiting = [];
    for (const side of [defending, 1 - defending]) for (const u of units) {
      if (u.side !== side || !u.alive) continue;
      for (const k of u.knows) if (test[k]?.(u)) waiting.push([u, k]);
    }
    if (X.markPrey && cause.why === 'start') waiting.sort((a, b) => (b[1] === 'mark') - (a[1] === 'mark')); // the mark comes first, so Quick Draw already follows it
    for (const [u, k] of waiting) {
      if (S.over) return;
      const hit = u.alive && !off?.has(k) && test[k](u);            // still true? an earlier reaction may have changed things
      if (!hit || !canAct(u)) continue;
      if (AB[k].once && u.tally.uses[k]) continue;
      if (AB[k].bond && !u.used[k]) { react(u, k, hit, cause); continue; }   // a bond never rolls and costs no point
      if ((u.used[k] ?? 0) >= (k === 'mending' ? X.mendingCharges : 1)) { if (TOLD.has(k)) emit('spent', { u: u.id, k, cause }); continue; }
      if (u.xp <= 0) { u.tally.denied[k] = (u.tally.denied[k] ?? 0) + 1; emit('denied', { u: u.id, k, cause }); continue; }
      const roll = rand() * 100, base = X.chance + (u.honed.includes(k) ? R.honedReact : 0);
      if (roll < base + (u.pk.react ?? 0) && roll >= base) helped(u, u.src.react, 1); // it fired only because of a signature or a piece of equipment
      if (roll >= base + (u.pk.react ?? 0)) { u.tally.missed[k] = (u.tally.missed[k] ?? 0) + 1; emit('unlucky', { u: u.id, k, cause, told: TOLD.has(k) }); continue; }   // costs no point and no use: it may still trigger next time
      react(u, k, hit, cause);
    }
  }
  const TOLD = new Set(['parry', 'iceblock', 'counterspell', 'protector', 'retribution', 'mending', 'executor', 'evasion', 'guardian', 'manashield', 'devotion', 'halo']);   // the ones a player waits for: say so when they are used up
  const DO = {};
  function react(u, k, hit, cause) {
    if (!AB[k].bond) u.xp--; u.used[k] = (u.used[k] ?? 0) + 1; count(u, k);
    S.chain++; S.longest = Math.max(S.longest, S.chain);
    const target = hit?.id ?? (hit?.u ? hit.u.id : null);
    emit('react', { u: u.id, k, target, cause, depth: S.chain, xp: u.xp });
    // an ally's Bless answers the reaction before it resolves
    window(u.side, { why: 'reaction', by: u.id, k }, { bless: (p) => p.side === u.side && p !== u && u });
    if (!S.over && u.alive) { const was = u.scale; u.scale = 1; DO[k](u, hit, cause); u.scale = was; } // (its own strength, even in the middle of a stronger or weaker action)
    if (!AB[k].bond) grow(u, 'onReact');
    emit('done', { u: u.id, k, depth: S.chain });
    if (!S.over && !AB[k].bond) { const keep = S.redirect; S.redirect = null; window(1 - u.side, { why: 'reaction', by: u.id, k }, { backlash: (p) => p.side !== u.side && u.alive && !u.immune && !u.frozen && u }); S.redirect = keep; }
    S.chain--;
  }

  // ---- hurting, healing, dying
  function roll(u, f, a, regular, single) {
    if (!a.sure && !(f.pk.flier && u.cls === 'hunter' && !a.magic) && rand() * 100 < dodge(f)) return { to: f, kind: 'dodge', amount: 0 };
    const plain = stat(u, 'crit') + 0, sway = u.pk.dodgeCrit ? dodge(u) * u.pk.dodgeCrit : 0, at = (c) => (a.highCrit ? Math.max(blessed(u, R.highCrit), c) : c);
    const die20 = a.type === 'sign' || a.alwaysCrit ? null : rand() * 100, crit = a.type === 'sign' ? false : a.alwaysCrit || die20 < at(plain + sway);
    const tier = a.finish && (a.finishIf === 'burn' ? f.burn > 0 : a.finishIf === 'slow' ? f.slowed || f.iced || f.rime > 0 : share(f) < 0.5) ? a.finish : a.damage, more = extras(u, a, f, regular, tier, single), by = more.reduce((n, x) => n * x[0], 1), extra = u.pk.critDamage ?? 0;
    const amount = Math.max(1, Math.round(data.damage[tier] * damageMult(u, a, f) * (crit ? R.critDamage + extra : 1) * (1 - (a.pierce ? 0 : armor(f)) / 100) * ((X.markPrey ? u.prey === f : f.marked) ? 1 + X.markDamage / 100 : 1) * by));
    const parts = more.filter((x) => x[1]).map(([m, who, id]) => [id, who, m > 1 ? amount * (1 - 1 / m) : amount * (1 / m - 1)]);
    if (crit && die20 !== null && die20 >= at(plain)) parts.push([u.src.dodgeCrit, u, amount * (1 - 1 / (R.critDamage + extra))]);
    if (crit && extra) parts.push([u.src.critDamage, u, amount * (extra / (R.critDamage + extra))]);
    return { to: f, kind: 'hit', amount, crit, parts };
  }
  // One attack on one or more enemies: the "before" reactions, then all the damage at once, then the "after" reactions.
  function strike(u, k, targets, { regular, single, quiet }) {
    const a = AB[k], shot = regular && a.shots ? S.shot : undefined;
    if (single && regular) {
      const cause = { why: 'targeted', by: u.id, k, target: targets[0].id, shot };
      window(targets[0].side, cause, { protector: (w) => w.side === targets[0].side && w !== targets[0] && !targets[0].front && !S.redirect && targets[0] });
    }
    if (S.over || !u.alive) return;
    const spared = single && regular && S.redirect ? targets[0] : null;   // whoever a Protector stepped in front of
    if (single && regular && S.redirect) { targets = [S.redirect]; S.redirect = null; }
    const hits = targets.map((f) => (k === 'executor' ? { to: f, kind: 'hit', amount: f.hp, execute: true } : roll(u, f, a, regular, single)));
    if (spared && hits[0].kind === 'hit' && hits[0].amount >= spared.hp + spared.shield) saved(targets[0], spared, 'protector');
    const shared = [];   // Devotion: the half a Paladin takes for someone
    for (const h of hits) {
      const f = h.to;
      if (f.immune || f.frozen) { h.kind = 'immune'; h.amount = 0; continue; }
      if (quiet) continue;   // what a signature does at the end of a turn is nobody's attack: nothing answers it
      const real = () => h.kind === 'hit' && h.amount > 0;
      window(f.side, { why: 'attacked', by: u.id, k, target: f.id, shot, amount: h.amount, hp: f.hp }, {
        parry: (w) => w === f && h.kind !== 'parry' && h,
        evasion: (w) => single && w === f && !a.sure && !(f.pk.flier && u.cls === 'hunter' && !a.magic) && real() && h,
        manashield: (w) => w === f && real() && h,
        takecover: (w) => !single && w === f && real() && h,
        halo: (w) => single && w !== f && w.side === f.side && beside(f, w) && real() && h,
        devotion: (w) => w !== f && w.side === f.side && beside(f, w) && real() && !h.shared && !h.execute && Object.assign(h, { out: shared }),
        iceblock: (m) => single && m === f && h.kind === 'hit' && h.amount >= f.hp + f.shield && (m.tally.uses.iceblock ?? 0) < X.iceblockPerFight && h,
      });
      if (S.over) return;
      // would it down them? Those who can still stop that: a parent, then a Guardian Spirit
      if (real() && h.amount >= f.hp + f.shield && f.alive) window(f.side, { why: 'attacked', by: u.id, k, target: f.id, shot, amount: h.amount, hp: f.hp }, {
        kinshield: (w) => h.to === f && w !== f && w.kin.kinshield?.includes(f.ref) && real() && h,
        guardian: (w) => h.to === f && !h.held && w !== f && w.side === f.side && real() && h,
      });
      if (S.over) return;
    }
    hits.push(...shared);
    const down = [], dealt = [], crossed = [], low = [];
    for (const h of hits) {
      const f = h.to;
      if (h.kind !== 'hit' || !f.alive || (f.hp <= 0 && !h.execute)) { h.amount = 0; h.left = f.hp; continue; }
      const soak = h.execute ? 0 : Math.min(f.shield, h.amount); f.shield -= soak; if (soak) h.soak = soak;
      if (f.pk.grudge && !quiet && f.side !== u.side) f.grudge = Math.min(4, f.grudge + 1);
      if (soak && soak >= h.amount) { h.left = f.hp; h.took = 0; continue; }          // the Shield took all of it: not damaged
      const before = share(f); let took = Math.min(f.hp, h.amount - soak);
      if (took >= f.hp && f.tr.laststanding && !f.lastUsed) { f.lastUsed = true; h.survived = true; took = f.hp - 1; }
      if (took >= f.hp && h.held) took = f.hp - 1;
      for (const [id, who, n] of h.parts ?? []) helped(who, id, who === u ? (n * took) / (h.amount || 1) : n); // (only the Health really taken counts)
      f.hp -= took; h.left = f.hp; h.took = took; u.tally.damage += took; add(u.tally.dealt, k, took); f.deeds.took += took; dealt.push(f);
      if (f.hp <= 0) { down.push(f); h.over = h.execute ? 0 : h.amount - soak - took; }
      else if (before * 100 >= X.executorBelow && share(f) * 100 < X.executorBelow) crossed.push(f);
      if (f.hp > 0) low.push([f, before]);
    }
    emit('hits', { by: u.id, k, hits: hits.map((h) => ({ to: h.to.id, kind: h.kind, amount: h.amount, crit: !!h.crit, left: h.left, execute: !!h.execute, soak: h.soak, survived: h.survived, held: h.held || undefined, shared: h.shared, why: h.parts?.length ? [...new Set(h.parts.map((x) => x[0]))] : undefined })) });
    for (const h of hits) if (h.kind === 'hit' && h.to.hp > 0) {
      const attack = !quiet && a.type !== 'sign', brand = attack && !a.burns && u.pk.brand;
      if (a.burns || brand) { h.to.burnFor = Math.max(h.to.burn ? h.to.burnFor : 0, (a.hits === 'one' || a.burnsHard) && !brand ? R.burnDamage : Math.round(R.areaBurn * (brand || 1))); h.to.burn = R.burnTurns + (u.pk.burnTurns ?? 0); h.to.burnBy = u; if (u.pk.hot) h.to.burnFor = Math.round(h.to.burnFor * (1 + u.pk.hot / 100)); h.to.hot = u.pk.hot ? u.pk.hot / (100 + u.pk.hot) : 0; h.to.branded = !!brand; emit('burning', { u: h.to.id }); }
      if (a.poisons || (attack && u.pk.venom)) { const was = h.to.poison > 0 ? h.to.poisonFor : 0; h.to.poison = R.poisonTurns; h.to.poisonFor = Math.max(was, Math.round(R.poisonDamage * (a.poisons ? 1 : u.pk.venom))); h.to.poisonBy = u; emit('poisoned', { u: h.to.id }); }
      if (attack && u.pk.fester && h.to.side !== u.side) { h.to.poisonFor = (h.to.poison > 0 ? h.to.poisonFor : 0) + u.pk.fester; h.to.poison = R.poisonTurns; h.to.poisonBy = u; emit('poisoned', { u: h.to.id }); }
      if (attack && u.pk.stun && h.to.side !== u.side && rand() * 100 < u.pk.stun && h.to.rp > 0) { losePoint(u, h.to, 'regular'); helped(u, u.src.stun, 1); emit('perk', { u: u.id, id: u.src.stun, target: h.to.id }); }
      if (attack && u.pk.rime && !h.to.rime) { h.to.rime = u.pk.rime; helped(u, u.src.rime, 1); emit('perk', { u: u.id, id: u.src.rime, target: h.to.id }); }
      if (a.steals) losePoint(u, h.to, a.steals);
      if (a.slows && !h.to.slowed && !h.to.iced) { h.to.slowed = true; emit('slowed', { u: h.to.id }); }
      if (a.chills) {
        if (h.to.slowed) { h.to.slowed = false; h.to.iced = true; emit('iced', { u: h.to.id }); } else if (!h.to.iced) { h.to.slowed = true; emit('slowed', { u: h.to.id }); }
      }
    }
    if (a.drains && dealt.length) restore(u, u, hits[0].took, k);
    if (a.aids && u.alive) restore(u, lowest(living(u.side)), data.healing[a.aids] * (stat(u, a.gift ? 'giftPower' : 'power') / 100) * u.scale, k);
    if (a.mends && dealt.length && u.alive) restore(u, u, data.healing[a.mends] * (stat(u, 'power') / 100) * u.scale, k);
    if (!quiet && u.alive && u.hp > 0) {
      const mine = hits.filter((h) => h.to.side !== u.side && h.took), bite = mine.reduce((n, h) => n + h.took, 0) * (u.pk.leech ?? 0) / 100, fang = mine.reduce((n, h) => n + (h.crit ? h.took : 0), 0) * (u.pk.fang ?? 0) / 100;
      for (const [n, id] of [[bite, u.src.leech], [fang, u.src.fang]]) if (n >= 1 && u.hp < u.max) helped(u, id, restore(u, u, n, 'leech', id));
      const mercy = mine.reduce((n, h) => n + h.took, 0) * (u.pk.mercy ?? 0) / 100, weak = mercy >= 1 ? lowest(living(u.side)) : null; if (weak && weak.hp < weak.max) helped(u, u.src.mercy, restore(u, weak, mercy, 'mercy', u.src.mercy));
      if (mine.some((h) => h.crit)) grow(u, 'onCrit');
    }
    for (const f of down) {
      if (!single && f.cls === 'mage' && knows(f, 'iceblock') && !f.used.iceblock && f.xp > 0) emit('note', { u: f.id, k, why: 'area' });
      die(f, u, regular ? null : k);
    }
    if (S.over) return;
    if (u.pk.overkill && single && !quiet && u.alive) for (const h of hits) if (h.over >= 1 && !h.to.alive) { const next = lowest(living(1 - u.side).filter((f) => !f.stealth)); if (next) { const n = u.tally.damage; pulse(u, 'overkill', [next], h.over * u.pk.overkill); helped(u, u.src.overkill, u.tally.damage - n); } if (S.over) return; }
    lowHealth(low);
    if (quiet) { if (down.length) window(down[0].side, { why: 'damaged', by: u.id, k, targets: dealt.map((f) => f.id), down: down.map((f) => f.id) }, deathTests(down, u)); return; }
    for (const h of hits) if (h.kind === 'dodge' && h.to.pk.stormborn && h.to.alive && u.alive && !S.over) { const n = u.hp; strike(h.to, 'stormborn', [u], { single: true, quiet: true }); helped(h.to, h.to.src.stormborn, n - u.hp); }
    if (S.over) return;
    afterAttack(u, k, { hits, dealt, regular, single });
    if (S.over) return;
    after(u, k, { dealt, down, crossed, regular, single, shot });
  }
  // (depth pass) what answers an attack whether it hurt anyone or not
  function afterAttack(u, k, { hits, dealt, regular, single }) {
    const f = hits[0].to, up = (x) => x.alive && !x.immune && !x.frozen, foes = hits.filter((h) => h.to.side !== u.side);
    const dodged = foes.find((h) => h.kind === 'dodge' && up(h.to))?.to, crit = foes.find((h) => h.crit && h.took && up(h.to))?.to, hurt = foes.find((h) => h.took)?.to;
    const status = dealt.filter((x) => x.alive && (x.burn > 0 || x.poison > 0 || x.slowed || x.rime));
    if (foes.length) window(f.side, { why: 'struck', by: u.id, k, target: f.id, targets: foes.map((h) => h.to.id) }, {
      purify: (r) => (AB[k].burns || AB[k].poisons || AB[k].chills || AB[k].slows || u.pk.brand || u.pk.venom || u.pk.fester || u.pk.rime) && r.side === f.side && lowest(status.filter((x) => x !== r && x.alive && (x.burn > 0 || x.poison > 0 || x.slowed || x.rime))),
      covering: (r) => single && r.side === f.side && r !== f && up(u) && u,
      eagleeye: (r) => dodged && r.side === u.side && r !== u && dodged.alive && dodged,
      opportunist: (r) => crit && r.side === u.side && r !== u && crit.alive && crit,
      rebuke: (r) => foes.some((h) => h.crit && h.took && h.to !== r) && r.side === f.side && u.alive && u,
      retaliate: (r) => single && hurt === r && r.alive && up(u) && u,
      flareup: (r) => single && hurt === r && r.alive && up(u) && u,
      chilltouch: (r) => single && hurt === r && r.alive && up(u) && u,
      fanflames: (r) => r.side === u.side && r !== u && lowest(dealt.filter((x) => up(x) && x.burn > 0)),
      slipstream: (r) => r.alive && !r.focus && foes.some((h) => h.to === r && h.kind === 'dodge') && r,
      arc: (r) => foes.some((h) => h.crit && h.took) && r.side === u.side && r !== u && pickOther(foes.filter((h) => h.crit).map((h) => h.to)),
      sibling: (r) => regular && r.side === u.side && r.kin.sibling?.includes(u.ref) && lowest(dealt.filter(up)),
    });
  }
  const pickOther = (not) => lowest(living(1 - not[0].side).length ? living(not[0].side).filter((f) => !not.includes(f) && !f.stealth && !f.immune && !f.frozen) : []);
  // (depth pass) someone has just dropped below a line: a Field Vial, Second Breath, Vanish
  function lowHealth(list) {
    for (const [f, before] of list) {
      if (f.pk.vial && !f.vialed && f.alive && share(f) < 0.5) { f.vialed = true; helped(f, f.src.vial, restore(f, f, (f.max * f.pk.vial) / 100, 'leech', f.src.vial)); }
      const fell = (at) => before * 100 >= at && f.alive && share(f) * 100 < at;
      if (fell(R.breathBelow) || fell(R.vanishBelow)) window(f.side, { why: 'low', target: f.id, at: fell(R.breathBelow) ? R.breathBelow : R.vanishBelow }, { breath: (r) => r === f && fell(R.breathBelow) && r, vanish: (r) => r === f && fell(R.vanishBelow) && !r.stealth && r,
        frostguard: (r) => fell(R.vanishBelow) && r !== f && r.side === f.side && f, soothing: (r) => fell(R.vanishBelow) && r !== f && r.side === f.side && f });
    }
  }
  function after(u, k, { dealt, down, crossed, regular, single, shot }) {
    if (!dealt.length) return;
    const alive = (list) => lowest(list.filter((f) => f.alive && f.hp > 0));     // several to choose from: the lowest % health
    const side = dealt[0].side, foeOf = (r) => r.side !== side;
    window(side, { why: 'damaged', by: u.id, k, shot, targets: dealt.map((f) => f.id), down: down.map((f) => f.id) }, {
      ...deathTests(down, u),
      ...killTests(down, u),
      followup: (r) => r === u && regular && alive(dealt),
      executor: (r) => foeOf(r) && alive(crossed.filter((f) => !f.immune && !f.frozen && share(f) * 100 < X.executorBelow)),
      mark: (r) => !X.markPrey && r === u && alive(dealt.filter((f) => !f.marked)),
      teamup: (r) => foeOf(r) && r !== u && alive(dealt.filter((f) => f.marked)),
      mending: (r) => single && !foeOf(r) && r !== dealt[0] && alive(dealt),
      retribution: (r) => dealt.includes(r) && r.alive && u.alive && u,
    });
  }
  // (depth pass) the killer's own answers to a kill
  const killTests = (down, u) => { const got = down.some((f) => !f.alive && f.side !== u.side); return got ? {
    bloodlust: (r) => r === u && living(1 - u.side).some((f) => !f.stealth) && r,
    spellecho: (r) => r === u && r,
    rival: (r) => r.side === u.side && r.kin.rival?.includes(u.ref) && r,
  } : {}; };
  const deathTests = (down, by) => (!down.length ? {} : {
    avenge: (r) => by && by.alive && by.side !== r.side && r.side === down[0].side && down.some((f) => f !== r && !f.alive) && by,
    pyre: (r) => r.side === down[0].side && down.some((f) => f !== r && !f.alive) && living(1 - r.side).length > 0 && r,
    vigil: (r) => r.side === down[0].side && down.some((f) => f !== r && !f.alive) && living(r.side).some((f) => f.hp < f.max) && r,
    wrath: (r) => by && by.alive && by.side !== r.side && r.side === down[0].side && down.some((f) => f !== r && !f.alive) && by,
    vow: (r) => r.side === down[0].side && down.some((f) => !f.alive && r.kin.vow?.includes(f.ref)) && (by?.alive && by.side !== r.side ? by : lowest(living(1 - r.side).filter((f) => !f.stealth))),
    enrage: (r) => r.side === down[0].side && down.some((f) => f !== r && !f.alive) && r,
    resurrection: (r) => r.side === down[0].side && down.find((f) => !f.alive && f !== r && !S.revives.some((v) => v.who === f)),
    vengeance: (r) => r.side === down[0].side && !r.vengeance && living(r.side).length === 1 && r,
  });
  // (era) deeds: a killing blow kept from an ally (or from oneself, by a reaction); k: the reaction that did it, or null
  function saved(u, f, k) { if (u !== f) u.deeds.saves++; if (k) u.deeds.turned.push({ k, who: f.ref ?? f.id, name: f.name, did: u === f ? 'survived' : 'saved' }); }
  function die(f, by, k = null) {
    if (f.pk.phoenix && !f.risen) { f.risen = true; f.hp = Math.round((f.max * f.pk.phoenix) / 100); helped(f, f.src.phoenix, f.hp); emit('rise', { u: f.id, left: f.hp, id: f.src.phoenix }); return; }
    f.shield = 0; f.slowed = false; f.iced = false; S.fallen.push({ who: f, by });
    if (by && by.side !== f.side) {
      if (f.boss) by.deeds.bossKill = true;
      if (S.fallen.some((x) => x.by === f && by.bonded.includes(x.who.ref))) by.deeds.avenged++;
      if (k) by.deeds.turned.push({ k, who: f.ref ?? f.id, name: f.name, did: 'killed' });
    }
    f.alive = false; f.hp = 0; f.burn = 0; f.marked = false; f.stealth = false; f.immune = 0; f.frozen = 0; f.bless = 0; f.poison = 0; f.rime = 0; f.renew = []; f.exposed = false; f.guard = false; f.focus = false;
    f.tally.fellAt = [S.round, S.turn];
    for (const h of units) if (h.prey === f) h.prey = null; // the hunt ends with a death, even if they are brought back
    if (by) by.tally.kills++;
    emit('death', { u: f.id, by: by?.id ?? null });
    if (by && by.side !== f.side) grow(by, 'onKill');
    if (f.channel) { const lost = S.revives.filter((v) => v.by === f); S.revives = S.revives.filter((v) => v.by !== f); f.channel = null; for (const v of lost) emit('revivelost', { u: f.id, target: v.who.id }); }
    if (!living(f.side).length) end(1 - f.side);
  }
  function restore(u, f, amount, k, by) { // by: the signature or equipment it comes from, when it is not an action
    if (u.tr.savior) amount *= 1 + X.savior / 100;
    if (by === undefined) amount *= uplift(u) * (1 + (u.pk.gives ?? 0) / 100);
    const got = Math.min(f.max - f.hp, Math.round(amount));
    if (got > 0 && u !== f && share(f) * 100 < X.saveBelow) saved(u, f, AB[k].type === 'reaction' ? k : null);
    f.hp += got; u.tally.healing += got; add(u.tally.healed, k, got);
    emit('heal', { by: u.id, to: f.id, k, amount: got, left: f.hp, from: by });
    if (AB[k].shields) {
      const add = Math.max(0, Math.min(Math.round(amount) - got, Math.round(f.max * R.shieldCap) - f.shield));
      if (add) { f.shield += add; emit('shield', { by: u.id, u: f.id, k, amount: add, total: f.shield }); }
    }
    if (u.pk.radiant && by === undefined && !S.over && Math.round(amount) - got >= 1) { // Radiant: what was too much hits an enemy
      const foes = living(1 - u.side); if (foes.length) { const n = u.tally.damage; pulse(u, 'radiant', [foes[Math.floor(rand() * foes.length)]], Math.min(R.radiantCap, Math.round(amount) - got)); helped(u, u.src.radiant, u.tally.damage - n); }
    }
    return got;
  }
  // (depth pass) harm that is not an attack: a set amount, less Armor and Shield, and nothing answers it but a death
  function pulse(u, k, targets, amount) {
    const down = [], low = [], hits = [];
    for (const f of targets) {
      if (f.immune || f.frozen) { hits.push({ to: f.id, kind: 'immune', amount: 0, left: f.hp }); continue; }
      const n = Math.max(1, Math.round(amount * (1 - armor(f) / 100))), soak = Math.min(f.shield, n), before = share(f), took = Math.min(f.hp, n - soak);
      f.shield -= soak; f.hp -= took; f.deeds.took += took; u.tally.damage += took; add(u.tally.dealt, k, took); hits.push({ to: f.id, kind: 'hit', amount: n, crit: false, left: f.hp, soak: soak || undefined });
      if (f.hp <= 0) down.push(f); else if (took) low.push([f, before]);
    }
    emit('hits', { by: u.id, k, hits });
    for (const f of down) die(f, u, k);
    if (S.over) return;
    lowHealth(low);
    if (down.length) window(down[0].side, { why: 'damaged', by: u.id, k, targets: targets.map((f) => f.id), down: down.map((f) => f.id) }, deathTests(down, u));
  }
  function shieldUp(u, f, amount, k) {
    amount *= 1 + (u.pk.gives ?? 0) / 100;
    const n = Math.max(0, Math.min(Math.round(amount), Math.round(f.max * R.shieldCap) - f.shield));
    if (n) { f.shield += n; add(u.tally.healed, k, 0); emit('shield', { by: u.id, u: f.id, k, amount: n, total: f.shield }); }
    return n;
  }
  const scaled = (u, by, fn) => { const was = u.scale; u.scale = was * by; fn(); u.scale = was; };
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
    mark: (u, f) => { f.marked = true; if (X.markPrey) u.prey = f; emit('marked', { u: f.id, by: u.id }); },
    resurrection: (u, f) => { u.channel = f; S.revives.push({ who: f, by: u }); emit('channel', { u: u.id, target: f.id }); },
    mending: (u, f) => restore(u, f, data.healing.low * (stat(u, 'power') / 100), 'mending'),
    bless: (u, f) => { f.bless++; emit('buff', { u: f.id, k: 'bless', n: f.bless }); },
    aura: (u) => { for (const f of living(u.side)) f.plus.armor += X.auraArmor; emit('buff', { u: u.id, k: 'aura', all: true }); },
    vengeance: (u) => { u.vengeance = true; u.immune = X.vengeanceTurns + (S.ending && X.vengeanceTurns === 1 ? 1 : 0); emit('buff', { u: u.id, k: 'vengeance' }); },
    retribution: (u, f) => strike(u, 'retribution', [f], { single: true }),
    // the depth pass
    retaliate: (u, f) => strike(u, 'retaliate', [f], { single: true }),
    bloodlust: (u) => perform(u, 'slash', true),
    breath: (u) => restore(u, u, (u.max * R.breathHeals) / 100, 'breath'),
    evasion: (u, h) => { if (h.amount >= u.hp + u.shield) saved(u, u, 'evasion'); add(u.tally.stopped, 'evasion', h.amount); h.kind = 'dodge'; h.amount = 0; },
    opportunist: (u, f) => strike(u, 'opportunist', [f], { single: true }),
    vanish: (u) => { u.stealth = true; emit('buff', { u: u.id, k: 'vanish' }); },
    manashield: (u, h) => halve(u, h, 'manashield'),
    takecover: (u, h) => halve(u, h, 'takecover'),
    spellecho: (u) => perform(u, u.order[0], true),
    backlash: (u, f) => strike(u, 'backlash', [f], { single: true }),
    covering: (u, f) => strike(u, 'covering', [f], { single: true }),
    quickdraw: (u) => perform(u, 'shoot', true),
    eagleeye: (u, f) => strike(u, 'eagleeye', [f], { single: true }),
    guardian: (u, h) => { saved(u, h.to, 'guardian'); h.held = true; },
    purify: (u, f) => { cleanse(u, f); restore(u, f, data.healing.small * (stat(u, 'power') / 100), 'purify'); },
    wrath: (u, f) => strike(u, 'wrath', [f], { single: true }),
    devotion: (u, h) => { const n = Math.floor(h.amount / 2); if (h.amount >= h.to.hp + h.to.shield && h.amount - n < h.to.hp + h.to.shield) saved(u, h.to, 'devotion'); h.amount -= n; add(u.tally.stopped, 'devotion', n); if (n > 0) h.out.push({ to: u, kind: 'hit', amount: n, shared: true }); },
    oath: (u) => { for (const f of living(u.side)) if (f.front) shieldUp(u, f, data.shield.low * (stat(u, 'power') / 100), 'oath'); },
    flareup: (u, f) => strike(u, 'flareup', [f], { single: true }),
    chilltouch: (u, f) => strike(u, 'chilltouch', [f], { single: true }),
    fanflames: (u, f) => strike(u, 'fanflames', [f], { single: true }),
    pyre: (u) => strike(u, 'pyre', pickArea(u, { hits: 'front' }), { single: false }),
    frostguard: (u, f) => shieldUp(u, f, data.shield.low * (stat(u, 'giftPower') / 100), 'frostguard'),
    coldsnap: (u) => strike(u, 'coldsnap', pickArea(u, { hits: 'front' }), { single: false }),
    slipstream: (u) => { u.focus = true; emit('stance', { u: u.id, k: 'slipstream' }); },
    arc: (u, f) => strike(u, 'arc', [f], { single: true }),
    firstbolt: (u) => { const foes = living(1 - u.side); strike(u, 'firstbolt', [foes[Math.floor(rand() * foes.length)]], { single: true }); },
    soothing: (u, f) => restore(u, f, data.healing.low * (stat(u, 'giftPower') / 100), 'soothing'),
    halo: (u, h) => { const n = Math.floor(h.amount / 2); if (h.amount >= h.to.hp + h.to.shield && h.amount - n < h.to.hp + h.to.shield) saved(u, h.to, 'halo'); h.amount -= n; add(u.tally.stopped, 'halo', n); },
    vigil: (u) => { for (const f of living(u.side)) if (f.hp < f.max) restore(u, f, data.healing.dawn * (stat(u, 'giftPower') / 100), 'vigil'); },
    rebuke: (u, f) => losePoint(u, f, 'regular'),
    avenge: (u, f) => strike(u, 'avenge', [f], { single: true }),
    kinshield: (u, h) => { saved(u, h.to, 'kinshield'); h.to = u; emit('instead', { u: u.id }); },
    vow: (u, f) => strike(u, 'vow', [f], { single: true }),
    sibling: (u, f) => strike(u, 'sibling', [f], { single: true }),
    student: (u, h) => scaled(u, R.studentPower / 100, () => perform(u, h.k, true)),
    rival: (u) => { u.plus.crit = (u.plus.crit ?? 0) + R.rivalCrit; emit('buff', { u: u.id, k: 'rival' }); },
  });
  function cleanse(u, f) { if (f.burn || f.poison || f.slowed || f.rime) { f.burn = 0; f.poison = 0; f.slowed = false; f.rime = 0; emit('cleansed', { u: f.id, by: u.id }); } }
  const shielded = (u, a) => (a.on === 'all' ? living(u.side) : a.on === 'front' && living(u.side).some((f) => f.front) ? living(u.side).filter((f) => f.front) : [lowest(living(u.side))]);
  function halve(u, h, k) { const n = Math.floor(h.amount / 2); if (h.amount >= u.hp + u.shield && h.amount - n < u.hp + u.shield) saved(u, u, k); h.amount -= n; add(u.tally.stopped, k, n); }
  // (depth pass) Regular Actions that harm nobody. Each returns true when it is one of them.
  function stance(u, k, a) {
    const pow = stat(u, a.gift ? 'giftPower' : 'power') / 100;
    if (k === 'brace') shieldUp(u, u, (u.max * R.brace * u.scale) / 100, k);
    else if (k === 'defend') { u.guard = true; emit('stance', { u: u.id, k }); }
    else if (k === 'focus') { u.focus = true; emit('stance', { u: u.id, k }); }
    else if (a.shield) for (const f of shielded(u, a)) shieldUp(u, f, data.shield[a.shield] * pow * u.scale, k);
    else return false;
    return true;
  }

  // ---- one Regular Action
  function perform(u, k, replay = false) {
    const a = AB[k], act = { cancelled: false };
    let targets = [], fizzle = null;
    if (a.self) targets = [u]; else if (a.shield) targets = shielded(u, a);
    else if (a.healing && !a.damage) targets = a.hits === 'all' ? living(u.side) : [lowest(living(u.side))];
    else if (k === 'layhands') {
      const near = living(u.side).filter((f) => f !== u && beside(u, f));
      if (near.length && !off?.has(k)) targets = [lowest(near)]; else fizzle = 'no ally stands next to them';
    } else if (a.hits === 'one') {
      const f = pickOne(u, a);
      if (f) targets = [f]; else fizzle = 'every enemy is hidden';
    } else targets = pickArea(u, a);
    emit('act', { u: u.id, k, targets: targets.map((f) => f.id), replay, rp: u.rp, next: u.next, area: !!a.hits && a.hits !== 'one', ...(u.prey && targets[0] === u.prey ? { prey: true } : {}) });
    if (u.cls === 'mage' || u.cls === 'priest') window(1 - u.side, { why: 'casts', by: u.id, k }, { counterspell: (m) => m.side !== u.side && !act.cancelled && Object.assign(act, { id: u.id }) });
    if (S.over || !u.alive) return;
    if (act.cancelled) { emit('cancelled', { u: u.id, k }); return; }
    if (fizzle) { emit('fizzle', { u: u.id, k, why: fizzle }); return; }
    if (stance(u, k, a)) return;
    if (k === 'layhands') return restore(u, targets[0], targets[0].max, k);
    if (a.healing) {
      const amount = data.healing[a.healing] * (stat(u, a.gift ? 'giftPower' : 'power') / 100) * u.scale;
      for (const f of (a.heals ?? a.hits) === 'all' ? living(u.side) : targets) { if (a.cleans) cleanse(u, f); restore(u, f, amount, k); if (S.over) return; }
      if (a.renews) targets[0].renew.push({ by: u, amount, left: 2 });
      if (!a.damage) return;
    }
    if (a.hits !== 'one') return strike(u, k, targets, { regular: true, single: false });
    for (let i = 0; i < (a.shots ?? 1) && !S.over && canAct(u); i++) {
      const f = i ? (a.same ? (targets[0].alive ? targets[0] : null) : pickOne(u, a)) : targets[0];
      if (!f) break;
      S.shot = i + 1; if (!replay) u.aim = f; if (a.shots) emit('shot', { u: u.id, k, n: i + 1, of: a.shots, target: f.id });
      strike(u, k, [f], { regular: true, single: true });
    }
  }
  function takeTurn(u) {
    if (!u.alive) return;
    if (u.frozen) return emit('skip', { u: u.id, why: 'iceblock' });
    if (u.channel) return emit('skip', { u: u.id, why: 'channel' });
    if (u.iced) { u.iced = false; if (u.rp > 0) u.rp--; return emit('skip', { u: u.id, why: 'iced', rp: u.rp }); }
    if (u.rp <= 0) return emit('skip', { u: u.id, why: 'points' });
    const k = u.order[u.next], place = u.next, kills = u.tally.kills, opener = !u.struck; u.struck = true;
    u.rp--; u.next = (u.next + 1) % 3; count(u, k);
    if (u.stealth) { u.stealth = false; emit('unstealth', { u: u.id }); }
    u.exposed = false; u.guard = false;
    u.spite = u.pk.grudge && AB[k].damage ? u.grudge * u.pk.grudge : 0; if (u.spite) u.grudge = 0;
    if (u.pk.cost && AB[k].damage) { const n = Math.min(u.hp - 1, Math.round((u.max * u.pk.cost) / 100)); if (n > 0) { u.hp -= n; emit('pay', { u: u.id, amount: n, left: u.hp, id: u.src.cost }); } }
    u.boosted = u.focus && !!AB[k].damage; if (u.boosted) u.focus = false; // Focus waits for an action that does damage
    const did = () => (u.tally.dealt[k] ?? 0) + (u.tally.healed[k] ?? 0), had = did(), wards = () => living(u.side).reduce((n, f) => n + f.shield, 0), stood = wards(), open = place === 0 && u.pk.opener ? 1 + u.pk.opener / 100 : 1; u.aim = null; // (set by the action itself, so not when it was cancelled)
    if (open > 1 && (AB[k].damage || AB[k].healing || AB[k].shield || k === 'brace')) emit('opener', { u: u.id, id: u.src.opener, k, n: u.pk.opener });
    if (u.honed.includes(k) || open > 1) scaled(u, (u.honed.includes(k) ? 1 + R.honed / 100 : 1) * open, () => perform(u, k)); else perform(u, k);
    if (open > 1) helped(u, u.src.opener, (did() - had + (AB[k].shield || k === 'brace' ? Math.max(0, wards() - stood) : 0)) * (1 - 1 / open));
    u.spite = 0;
    if (u.pk.whirl && AB[k].hits === 'one' && AB[k].damage && u.aim && !S.over && canAct(u)) { // Whirlwind: the same action on somebody else
      const last = u.aim, rest = living(1 - u.side).filter((f) => f !== last && !f.stealth); if (rest.length) { const was = u.tally.damage; emit('perk', { u: u.id, id: u.src.whirl, k }); scaled(u, u.pk.whirl / 100, () => strike(u, k, [rest[Math.floor(rand() * rest.length)]], { single: true })); helped(u, u.src.whirl, u.tally.damage - was); }
    }
    u.boosted = false; u.acted = true; if (AB[k].exposes && u.alive) { u.exposed = true; emit('stance', { u: u.id, k }); }
    // Echo and Twinned Blade: the same action again, weaker
    for (const [n, id, now] of [[u.pk.echo, u.src.echo, place === 2], [u.pk.twinned, u.src.twinned, opener]]) if (n && now && !S.over && canAct(u) && (AB[k].damage || AB[k].healing || AB[k].shield || k === 'brace')) {
      const was = u.tally.damage + u.tally.healing; emit('perk', { u: u.id, id, k }); scaled(u, Math.min(100, n) / 100, () => perform(u, k, true)); helped(u, id, u.tally.damage + u.tally.healing - was);
    }
    if (!S.over && u.side === 0 && u.alive) window(u.side, { why: 'acted', by: u.id, k }, { student: (r) => r !== u && r.kin.student?.includes(u.ref) && (AB[k].damage || AB[k].healing || AB[k].shield || k === 'brace') && { k } });
    if (u.pk.executioner && u.turnKill !== S.turns && !S.over && canAct(u) && u.tally.kills > kills) { u.turnKill = S.turns; u.rp++; helped(u, u.src.executioner, 1); emit('perk', { u: u.id, id: u.src.executioner }); takeTurn(u); return; }
    // (era) Second wind: once per battle, act again after a kill. The extra action costs no point.
    if (u.tr.secondwind && !u.windUsed && !S.over && canAct(u) && u.tally.kills > kills) { u.windUsed = true; u.rp++; emit('again', { u: u.id }); takeTurn(u); }
  }
  // Highest Agility first; tied units alternate sides, starting with the side that won the coin toss.
  function turnOrder() {
    const groups = {};
    for (const u of units) if (u.alive) (groups[Math.round((stat(u, 'agility') - (u.slowed ? R.slowAgility : u.rime)) * 100)] ??= [[], []])[u.side].push(u);
    const out = [];
    for (const g of Object.keys(groups).map(Number).sort((a, b) => b - a)) {
      const [a, b] = [groups[g][first], groups[g][1 - first]];
      for (let i = 0; i < Math.max(a.length, b.length); i++) { if (a[i]) out.push(a[i]); if (b[i]) out.push(b[i]); }
    }
    return out;
  }

  // (depth pass) the end of a turn for one unit: poison, Renew, and the signatures that work then
  function endOfTurn(u) {
    if (u.alive && u.poison > 0) {
      u.poison--;
      if (!u.immune && !u.frozen) {
        const before = share(u); let took = Math.min(u.hp, u.poisonFor);
        if (took >= u.hp && u.tr.laststanding && !u.lastUsed) { u.lastUsed = true; took = u.hp - 1; }
        u.hp -= took; u.deeds.took += took; u.poisonBy.tally.damage += took; if (u.poisonBy.pk.venom) helped(u.poisonBy, u.poisonBy.src.venom, took); else if (u.poisonBy.pk.fester) helped(u.poisonBy, u.poisonBy.src.fester, took);
        emit('burn', { u: u.id, amount: took, left: u.hp, turns: u.poison, poison: true });
        if (u.hp <= 0) { die(u, u.poisonBy); if (S.over) return; window(u.side, { why: 'burn', target: u.id, down: [u.id] }, deathTests(u.alive ? [] : [u], u.poisonBy)); }
        else lowHealth([[u, before]]);
      }
    }
    for (const r of [...u.renew]) { if (S.over || !u.alive) return; if (u.hp < u.max) restore(r.by, u, r.amount, 'renew'); if (--r.left <= 0) u.renew = u.renew.filter((x) => x !== r); }
    if (!u.alive || S.over || u.frozen || u.channel) return;
    grow(u, 'ascend');
    const p = u.pk, pow = stat(u, 'giftPower') / 100, foes = living(1 - u.side), id = (k) => u.src[k], count2 = (k, fn) => { const d = u.tally.damage + u.tally.healing; fn(); helped(u, id(k), u.tally.damage + u.tally.healing - d); };
    if (p.warm && u.hp < u.max) count2('warm', () => restore(u, u, (u.max * p.warm) / 100, 'warm', id('warm')));
    if (p.livingflame && foes.length) count2('livingflame', () => { pulse(u, 'livingflame', pickArea(u, AB.livingflame.hits ? AB.livingflame : { hits: 'front' }), data.damage.flame * pow); if (!S.over && u.alive && u.hp < u.max) restore(u, u, data.healing.small * pow, 'livingflame', id('livingflame')); });
    if (p.winter && foes.length) { helped(u, id('winter'), shieldUp(u, u, data.shield.winter * pow, 'winter')); const row = pickArea(u, { hits: 'front' }).filter((f) => !f.slowed && !f.iced); for (const f of row) { f.slowed = true; emit('slowed', { u: f.id, by: u.id, k: 'winter' }); } }
    if (p.stormeye && foes.length) count2('stormeye', () => pulse(u, 'stormeye', [foes[Math.floor(rand() * foes.length)]], data.damage.eye * pow));
    if (p.dawn && !S.over) count2('dawn', () => { const f = lowest(living(u.side)); if (f.hp < f.max) restore(u, f, data.healing.dawn * pow, 'dawn', id('dawn')); });
  }

  // ---- the fight
  for (const u of units) if (u.pk.ward) u.shield += Math.round((u.max * u.pk.ward) / 100);
  emit('start', { first, units: units.map((u) => ({ id: u.id, side: u.side, cls: u.cls, slot: u.slot, name: u.name, max: u.max, order: u.order, ref: u.ref, gift: u.gift, boss: u.boss, huge: u.huge, reactions: u.reactions, fresh: u.fresh, signs: u.signs?.length ? u.signs : undefined, gear: u.gear?.length ? u.gear : undefined, bonds: Object.keys(u.kin).length ? Object.keys(u.kin) : undefined, shield: u.shield || undefined })) });
  while (!S.over && S.round < R.maxRounds) {
    S.round++;
    for (const u of units) { u.rp = R.regularPoints; u.xp = R.reactionPoints; u.used = {}; u.bless = 0; u.frozen = 0; u.struck = false; if (u.pk.points) u.xp = u.pk.points; }
    for (const u of units) if (u.channel && !S.revives.some((v) => v.by === u)) u.channel = null;
    emit('round', { n: S.round });
    if (S.round === 1) window(first, { why: 'start' }, { stealth: (r) => r, pack: (r) => r, aura: (r) => r, oath: (r) => r, quickdraw: (r) => r, coldsnap: (r) => r, firstbolt: (r) => r, mark: (r) => X.markPrey && !r.prey && living(1 - r.side).filter((f) => !f.stealth).reduce((m, f) => (!m || might(f) > might(m) ? f : m), null) });
    if (S.over) break;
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
        u.hp -= took; u.deeds.took += took; u.burnBy.tally.damage += took; if (u.branded) helped(u.burnBy, u.burnBy.src.brand, took); if (u.hot && u.burnBy.pk.hot) helped(u.burnBy, u.burnBy.src.hot, took * u.hot); emit('burn', { u: u.id, amount: took, left: u.hp, turns: u.burn });
        const down = u.hp <= 0 ? [u] : [];
        if (down.length) die(u, u.burnBy);
        const crossed = u.alive && before * 100 >= X.executorBelow && share(u) * 100 < X.executorBelow;
        window(u.side, { why: 'burn', target: u.id, down: down.map((f) => f.id) }, { ...deathTests(down, u.burnBy), executor: (r) => r.side !== u.side && crossed && u.alive && u });
        if (u.alive && !S.over) lowHealth([[u, before]]);
      }
      for (const u of order) if (!S.over) endOfTurn(u);
      if (S.turn === R.turnsPerRound) window(first, { why: 'roundend' }, { resonance: (r) => r });
      for (const u of units) if (u.frozen) { u.frozen--; if (!u.frozen) emit('fade', { u: u.id, k: 'iceblock' }); }
      for (const u of units) if (u.immune) { u.immune--; if (!u.immune) emit('fade', { u: u.id, k: 'vengeance' }); }
      S.ending = false;
    }
  }
  S.turn = S.endTurn ?? R.turnsPerRound;
  emit('end', { winner: S.winner, round: S.round, turn: S.turn });
  return { events, winner: S.winner, rounds: S.round, turn: S.turn, turns: S.turns, first, longest: S.longest, seed, fallen: [...new Set(S.fallen.map((x) => x.who))].filter((u) => !u.alive).map((u) => u.id),
    units: units.map((u) => ({ id: u.id, side: u.side, cls: u.cls, name: u.name, hp: u.hp, max: u.max, alive: u.alive, tally: u.tally, ref: u.ref, gift: u.gift, boss: !!u.boss, deeds: u.deeds, base: { ...u.base, ...(u.honed.length ? { honed: u.honed } : {}), ...(u.pk.reactDamage ? { reactDamage: u.pk.reactDamage } : {}), ...(u.pk.critDamage ? { critDamage: u.pk.critDamage } : {}) } })) }; // (era) base: their own numbers, for the action texts
}

// A short fingerprint of a fight, so the check can compare browser and Node in one line.
export function fightDigest(events) {
  let h = 2166136261;
  for (const ch of JSON.stringify(events)) h = Math.imul(h ^ ch.charCodeAt(0), 16777619);
  return `${events.length} events #${(h >>> 0).toString(16)}`;
}
