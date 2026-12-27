// The castle's 3D fight, no picture in it. Pure: everything random comes from S.rng, so the same orders are always the same fight. With S.rec on, every
// function notes what happened in S.ev, in order, for the picture to play back.
//   const S = create(setup)   setup: { job, board, foes, waves, limit, captives, mine: [unit...], seed, ... } (missions.js makes one)
//   advance(S)                time moves on until somebody acts; returns them. Enemies: foeTurn(S). Yours: move, face, use, end, through order(S, o)
import { FIGHT as F } from './data.js';
export const key = (x, y) => y * 64 + x;
const DIRS = [[1, 0], [-1, 0], [0, 1], [0, -1], [1, 1], [1, -1], [-1, 1], [-1, -1]], D4 = DIRS.slice(0, 4);
const roll = (S) => { let a = (S.rng = (S.rng + 0x6d2b79f5) | 0), t = Math.imul(a ^ (a >>> 15), 1 | a); t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t; return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
export const cell = (S, x, y) => S.board[y]?.[x] ?? ' ';
export const walk = (S, x, y) => cell(S, x, y) === '.';
export const near = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
export const dist = (a, b) => Math.hypot(a.x - b.x, a.y - b.y);
export const alive = (S, side) => S.units.filter((u) => u.hp > 0 && (!side || u.side === side));
export const unit = (S, uid) => S.units.find((u) => u.uid === uid);
export const at = (S, x, y) => S.units.find((u) => u.hp > 0 && u.x === x && u.y === y);
export const skill = (id) => F.skills[id];
export const skillsOf = (u) => u.skills;
export const cost = (u, id) => { const k = F.skills[id]; return Math.max(5, k.ap - (k.basic ? 0 : u.perks?.echo ? 10 : 0)); };

// ---------------------------------------------------------------- setting up
export function foeUnit(S, kind, x, y, init) {
  const K = F.foes[kind], E = S.foe, max = Math.round(K.hp * E.by / 100), u = { uid: S.next++, side: 'foe', kind, name: K.name, lv: E.lv, x, y, fx: 0, fy: 1, hp: max, max, power: E.hit, gift: 1, crit: K.crit, dodge: Math.min(60, K.dodge + (E.dodge ?? 0)), armor: K.armor + (E.armor ?? 0), pierce: !!E.pierce, init, counter: !!K.counter, held: false, fresh: false, boss: !!K.boss };
  S.units.push(u); return u;
}
export function create(o, rec = false) {
  const S = { rng: (Math.imul(o.seed, 7919) + 13) | 0, rec, ev: [], job: o.job, board: o.board, foe: o.foe, send: o.send, sent: 0, clock: 0, units: [], marks: [], next: 1, actor: 0, ap: 0, again: false, over: null, quarry: 0, need: o.need ?? 0, beaten: 0, limit: o.limit ?? 0,
    gates: (o.gates ?? []).map(([x, y], i) => ({ i, x, y, open: true, sent: 0 })), cages: (o.cages ?? []).map((c, i) => ({ i, x: c.x, y: c.y, ref: c.ref ?? null, name: c.name ?? '', state: 'held' })), stats: { turns: 0, foeTurns: 0, bursts: 0, back: 0, side: 0 } };
  const by = [...o.mine].sort((a, b) => (b.speed ?? 0) - (a.speed ?? 0) || (a.ref < b.ref ? -1 : 1));
  for (const m of o.mine) S.units.push({ dodge: 0, armor: 0, crit: 0, gift: 1, ...m, uid: S.next++, side: 'hero', hp: m.hp ?? m.max, fx: 0, fy: -1, init: by.indexOf(m) * 6, held: false, shield: 0, bless: 0, blessBy: 0, fast: false, felled: 0, smoked: false, risen: false, vialed: false });
  for (const [k, x, y, i] of o.foes) foeUnit(S, k, x, y, i + Math.floor(roll(S) * 4));
  (o.waves ?? []).forEach((w, i) => S.marks.push({ id: 'w' + i, kind: 'tide', init: w.at, foes: w.foes, shown: w.at <= F.ahead }));
  for (const g of S.gates) tide(S, g, o.first + g.i * 18);
  S.every = o.every ?? 0; S.size = o.size ?? 1; if (S.limit) S.marks.push({ id: 'limit', kind: 'limit', init: S.limit, shown: true });
  return S;
}
// what a burning gate sends next
function tide(S, g, init) { const n = S.size ?? 1, foes = []; for (let i = 0; i < n; i++) foes.push([S.send[S.sent++ % S.send.length], g.x, g.y]); S.marks.push({ id: `g${g.i}-${g.sent}`, kind: 'tide', gate: g.i, init, foes, shown: init <= F.ahead }); }
export const clone = (S) => ({ ...S, avg: true, rec: false, ev: [], units: S.units.map((u) => ({ ...u })), marks: S.marks.map((m) => ({ ...m })), gates: S.gates.map((g) => ({ ...g })), cages: S.cages.map((c) => ({ ...c })), stats: { ...S.stats } });
export const snap = (S) => ({ clock: S.clock, actor: S.actor, ap: S.ap, beaten: S.beaten, quarry: S.quarry, gates: S.gates.map((g) => ({ ...g })), cages: S.cages.map((c) => ({ ...c })), units: S.units.map((u) => ({ uid: u.uid, x: u.x, y: u.y, fx: u.fx, fy: u.fy, hp: u.hp, init: u.init, shield: u.shield, bless: u.bless, fast: u.fast, counter: u.counter })), marks: S.marks.filter((m) => m.shown !== false).map((m) => ({ ...m })) });
const note = (S, t, o) => { if (S.rec) S.ev.push({ t, ...o, snap: snap(S) }); };

// ---------------------------------------------------------------- ground
// the cheapest way to every tile within budget. Friends can be walked through, not stopped on
export function reach(S, u, budget, step = u.step ?? 1, diag = step * F.diag) {
  const best = new Map([[key(u.x, u.y), { x: u.x, y: u.y, c: 0, from: null }]]), open = [best.get(key(u.x, u.y))], block = new Map(); for (const v of S.units) if (v.hp > 0 && v !== u) block.set(key(v.x, v.y), v.side);
  while (open.length) {
    let bi = 0; for (let i = 1; i < open.length; i++) if (open[i].c < open[bi].c) bi = i; const n = open[bi]; open[bi] = open[open.length - 1]; open.pop(); if (n.done) continue; n.done = true;
    for (const [dx, dy] of DIRS) {
      const x = n.x + dx, y = n.y + dy; if (!walk(S, x, y)) continue; const k = key(x, y), b = block.get(k); if (b && b !== u.side) continue; if (dx && dy && !(walk(S, x, n.y) && walk(S, n.x, y))) continue;
      const c = n.c + (dx && dy ? diag : step); if (c > budget + 1e-6) continue; const o = best.get(k); if (!o || c < o.c - 1e-6) { const m = { x, y, c, from: n }; best.set(k, m); open.push(m); }
    }
  }
  const out = new Map(); for (const [k, n] of best) if (n.c > 0 && !block.has(k)) out.set(k, n); return out;
}
export const pathTo = (n) => { const p = []; for (; n; n = n.from) p.unshift([n.x, n.y]); return p; };
export function sight(S, a, b) { const n = Math.ceil(dist(a, b) * 6); for (let i = 1; i < n; i++) if (cell(S, Math.round(a.x + ((b.x - a.x) * i) / n), Math.round(a.y + ((b.y - a.y) * i) / n)) === '#') return false; return true; }
// which side of `to` a blow from `from` lands on
export function arc(from, to) { const dx = from.x - to.x, dy = from.y - to.y, d = Math.hypot(dx, dy) * Math.hypot(to.fx, to.fy) || 1, a = (Math.acos(Math.max(-1, Math.min(1, (dx * to.fx + dy * to.fy) / d))) * 180) / Math.PI; return a >= F.arc.back ? 'back' : a >= F.arc.side ? 'side' : 'front'; }
const turnTo = (u, x, y) => { const dx = x - u.x, dy = y - u.y; if (!dx && !dy) return; const a = Math.round(Math.atan2(dy, dx) / (Math.PI / 4)) * (Math.PI / 4); u.fx = Math.round(Math.cos(a)); u.fy = Math.round(Math.sin(a)); };

// ---------------------------------------------------------------- what a blow does
// k: a skill, or an enemy's { base, n }. x: anything that scales it. pos: struck from there instead
export function forecast(by, to, k, pos = by, x = 1) {
  const foe = by.side === 'foe', P = by.perks ?? {}, Q = to.perks ?? {}, a = k.leap ? 'back' : to.fast ? 'front' : arc(pos, to), aX = a === 'back' ? F.arc.backX : a === 'side' ? F.arc.sideX : 1, ability = !foe && !k.basic;
  let n = ((k.base ?? k.hit) * by.power) / 100 * x * aX * (ability ? by.gift : 1); const magic = k.magic || by.pierce;
  if (!foe) {
    if (to.hp < to.max / 2 && P.finish) n *= 1 + P.finish / 100; if (to.boss && P.slayer) n *= 1 + P.slayer / 100; if (a !== 'front' && P.flank) n *= 1 + P.flank / 100;
    if (to.hp >= to.max && P.fresh) n *= 1 + P.fresh / 100; if (P.fury) n *= 1 + (P.fury * by.felled) / 100; if (to.hurtBy === by.uid && P.riposte) n *= 1 + P.riposte / 100; if (by.bless > 0) n *= 1 + by.blessBy / 100;
  }
  if (Q.tough) n *= 1 - Q.tough / 100; if (Q.wall && a === 'front' && !magic) n *= 1 - Q.wall / 100; if (to.fast) n *= 1 - F.skills.fast.guard / 100;
  if (!magic) n *= 1 - to.armor / 100; const critX = F.critX + (P.critUp ?? 0);
  return { arc: a, each: Math.max(F.minHit, Math.round(n)), crit: Math.max(F.minHit, Math.round(n * critX)), pc: by.crit / 100, dodge: k.always ? 0 : (to.dodge * (a === 'back' ? F.arc.backDodge : a === 'side' ? F.arc.sideDodge : 1)) / 100, n: k.n ?? 1 };
}
// One attack on one body. Returns what landed, for the note its caller writes.
function hurt(S, by, to, k, x = 1, pos = by) {
  const f = forecast(by, to, k, pos, x), hits = []; let sum = 0, soaked = 0; const smoke = to.perks?.smoke && !to.smoked; if (smoke) to.smoked = true;
  for (let i = 0; i < f.n && to.hp > 0; i++) {
    let v, miss = false, crit = false; if (S.avg) v = smoke ? 0 : (1 - f.dodge) * (f.each * (1 - f.pc) + f.crit * f.pc); else { miss = smoke || roll(S) < f.dodge; crit = !miss && roll(S) < f.pc; v = miss ? 0 : crit ? f.crit : f.each; }
    let took = v; if (to.shield > 0 && v > 0) { const s = Math.min(to.shield, v); to.shield -= s; took -= s; soaked += s; }
    to.hp -= took; if (to.hp < 0.5) to.hp = 0; sum += v; if (!to.hp && to.perks?.rise && !to.risen) { to.risen = true; to.hp = Math.max(1, Math.round((to.max * to.perks.rise) / 100)); hits.push({ v: Math.round(v), miss, crit, hp: to.hp, rose: true }); break; }
    hits.push({ v: Math.round(v), miss, crit, hp: to.hp, sh: to.shield }); by.dealt = (by.dealt ?? 0) + took; to.took = (to.took ?? 0) + v; if (!miss) by.landed = (by.landed ?? 0) + 1;
    if (crit && by.perks?.fang && !S.avg) by.hp = Math.min(by.max, by.hp + (took * by.perks.fang) / 100); if (by.perks?.siphon && !k.basic) by.hp = Math.min(by.max, by.hp + (took * by.perks.siphon) / 100);
  }
  if (to.hp > 0 && to.perks?.vial && !to.vialed && to.hp < to.max / 2) { to.vialed = true; to.hp = Math.min(to.max, to.hp + (to.max * to.perks.vial) / 100); hits.vial = true; }
  if (f.arc !== 'front') S.stats[f.arc]++; if (by.side === 'foe') by.did = true; if (sum > 0 && by.side === 'foe') by.hurtBy = to.uid; // whoever it hit can pay it back (Riposte Blade)
  return { to: to.uid, arc: f.arc, hits, sum: Math.round(sum), dead: to.hp <= 0, ...(soaked ? { soaked: Math.round(soaked) } : {}), ...(hits.vial ? { vial: true, hp: to.hp } : {}) };
}
function fell(S, by, v) {
  S.marks = S.marks.filter((m) => m.by !== v.uid || m.kind === 'fire'); if (v.side === 'foe') { S.beaten++; by.felled = (by.felled ?? 0) + 1; by.spree = Math.max(by.spree ?? 0, by.felled - (by.felledAt ?? 0)); by.taught = (by.taught ?? 0) + (v.boss ? F.xp.boss : v.sent ? 0.4 : 1); v.by = by.uid; } else v.by = by.name;
  note(S, 'down', { uid: v.uid, by: by.uid }); if (by.side === 'hero' && S.actor === by.uid && by.perks?.again && !S.again) { S.again = true; S.ap = Math.min(F.ap, S.ap + 25); note(S, 'gain', { uid: by.uid, n: 25, why: 'cloak' }); } shut(S); check(S);
}
function push(S, u, n) { if (u.hp <= 0) return; if (F.foes[u.kind]?.half) n /= 2; const was = u.init; u.init = Math.min(F.line.max, u.init + n); for (const m of S.marks) if (m.by === u.uid && m.kind === 'wind') m.init += n; note(S, 'push', { uid: u.uid, from: was, to: u.init }); }
function check(S) {
  if (S.over) return; const foes = S.units.some((u) => u.side === 'foe' && u.hp > 0), tides = S.marks.some((m) => m.kind === 'tide'), J = S.job;
  if (!S.units.some((u) => u.side === 'hero' && u.hp > 0)) S.over = 'lost';
  else if (J === 'boss' ? !S.units.some((u) => u.boss && u.hp > 0) : J === 'camps' ? S.gates.every((g) => !g.open) : J === 'kills' ? S.beaten >= S.need : !foes && !tides && S.cages.every((c) => c.state !== 'held') && S.cages.some((c) => c.state === 'free')) S.over = 'won';
  if (S.over) note(S, 'over', { over: S.over });
}

// ---------------------------------------------------------------- time
export function advance(S) {
  while (!S.over && !S.actor) {
    if (S.job !== 'camps' && !alive(S, 'foe').length) { const m = S.marks.filter((q) => q.kind === 'tide').sort((a, b) => a.init - b.init)[0]; if (m) { const d = m.init - 15; if (d > 0) for (const q of S.marks) if (q.kind === 'tide') q.init -= d; } } // nobody left to fight: the next ones come at once
    let nx = null, bp = 9; const see = (o, p) => { if (!nx || o.init < nx.init - 1e-9 || (Math.abs(o.init - nx.init) < 1e-9 && p < bp)) { nx = o; bp = p; } }; for (const m of S.marks) see(m, 0); for (const u of S.units) if (u.hp > 0) see(u, u.side === 'hero' ? 1 : 2);
    const dt = Math.max(0, nx.init); S.clock += dt; for (const m of S.marks) m.init -= dt; for (const u of S.units) if (u.hp > 0) u.init = Math.max(0, u.init - dt);
    for (const m of S.marks) if (m.kind === 'tide' && !m.shown && m.init <= F.ahead) { m.shown = true; note(S, 'warn', { id: m.id, foes: m.foes }); }
    if (nx.kind === 'tide' || nx.kind === 'fire' || nx.kind === 'wind' || nx.kind === 'limit') { S.marks = S.marks.filter((m) => m !== nx); land(S, nx); check(S); continue; }
    S.actor = nx.uid; nx.held = false; nx.counter = !!F.foes[nx.kind]?.counter; S.again = false; if (nx.side === 'hero') { S.ap = F.ap; S.stats.turns++; nx.fast = false; nx.smoked = false; nx.turns = (nx.turns ?? 0) + 1; nx.felledAt = nx.felled ?? 0; } else S.stats.foeTurns++; note(S, 'turn', { uid: nx.uid });
  }
  return unit(S, S.actor);
}
function land(S, m) {
  if (m.kind === 'limit') { note(S, 'limit', {}); if (S.job === 'kills') { S.over = 'lost'; note(S, 'over', { over: 'lost', late: true }); } else { for (const c of S.cages) if (c.state === 'held') { c.state = 'lost'; note(S, 'caged', { i: c.i }); } if (!S.cages.some((c) => c.state === 'free')) { S.over = 'lost'; note(S, 'over', { over: 'lost', late: true }); } } return; }
  if (m.kind === 'tide') {
    const g = m.gate == null ? null : S.gates[m.gate]; m.foes.forEach(([k, x, y], i) => {
      if (alive(S, 'foe').length >= F.most) return; let p = [x, y]; if (at(S, x, y)) { const r = [...reach(S, { x, y, side: 'none' }, 9, 1, 1.4).values()].sort((a, b) => a.c - b.c)[0]; if (!r) return; p = [r.x, r.y]; }
      const u = foeUnit(S, k, p[0], p[1], F.arriveInit[i % 4]), h = alive(S, 'hero').sort((a, b) => dist(u, a) - dist(u, b))[0]; u.fresh = true; u.sent = !!g; if (h) turnTo(u, h.x, h.y); note(S, 'arrive', { uid: u.uid, kind: k, x: p[0], y: p[1] });
    }); if (g?.open) { g.sent++; tide(S, g, S.every); } return;
  }
  const by = unit(S, m.by); if (!by || (by.hp <= 0 && m.kind !== 'fire')) return; const l = m.tiles.map(([x, y]) => at(S, x, y)).filter((v) => v && v.side !== by.side), k = m.kind === 'fire' ? F.skills.flamestrike : F.foes[by.kind].wind;
  if (m.kind === 'fire') { const was = [by.bless, by.blessBy]; by.bless = m.bless ? 1 : 0; by.blessBy = m.bless ?? 0; const tos = l.map((v) => hurt(S, by, v, k)); [by.bless, by.blessBy] = was; note(S, 'act', { uid: by.uid, skill: 'flamestrike', landed: true, tiles: m.tiles, tos }); for (const v of l) if (v.hp <= 0) fell(S, by, v); return; }
  const tos = l.map((v) => hurt(S, by, v, k)); note(S, 'act', { uid: by.uid, skill: 'wind', landed: true, tiles: m.tiles, tos }); for (const v of l) { if (v.hp <= 0) fell(S, by, v); else push(S, v, k.push); } for (const v of l) answer(S, v, by);
}
// Stand Fast: whoever attacks him is struck back
function answer(S, v, by) { if (S.over || !v.fast || v.hp <= 0 || by.hp <= 0 || dist(v, by) > 1.6) return; turnTo(v, by.x, by.y); const k = F.skills.fast, t = hurt(S, v, by, k); note(S, 'act', { uid: v.uid, skill: 'fast', back: true, tos: [t] }); if (by.hp <= 0) fell(S, v, by); }

// ---------------------------------------------------------------- one of yours acts
export const landing = (ap) => (ap >= F.line.half ? F.line.half : F.line.burst);
export const usable = (S, u, id) => u.skills.includes(id) && S.ap >= cost(u, id) && !(id === 'fast' && u.fast);
const canHit = (S, u, k, v, pos) => (k.reach + (k.basic ? u.reachUp ?? 0 : 0) <= 1 ? near(pos, v) === 1 : (k.reach === 1 ? near(pos, v) <= 1 + (u.reachUp ?? 0) : dist(pos, v) <= k.reach + (k.basic ? u.reachUp ?? 0 : 0) + 1e-6)) && (k.reach === 1 && !u.reachUp ? true : k.shape === 'leap' || sight(S, pos, v)) && (!k.wounded || S.soon || v.hp < v.max * k.wounded);
export const behind = (S, u, v) => { // where a leap lands: right behind, or as near to it as there is room
  const bx = v.x - v.fx, by = v.y - v.fy; return DIRS.map(([dx, dy]) => ({ x: v.x + dx, y: v.y + dy, d: Math.hypot(v.x + dx - bx, v.y + dy - by) + (dx && dy ? 0.1 : 0) })).filter((p) => walk(S, p.x, p.y) && (!at(S, p.x, p.y) || at(S, p.x, p.y) === u)).sort((a, b) => a.d - b.d)[0] ?? null;
};
export function lineTiles(S, pos, x, y, reachTo) { const l = Math.hypot(x - pos.x, y - pos.y); if (!l) return []; const dx = (x - pos.x) / l, dy = (y - pos.y) / l, out = [], seen = new Set(); for (let s = 0.5; s <= reachTo + 0.01; s += 0.25) { const a = Math.round(pos.x + dx * s), b = Math.round(pos.y + dy * s); if (a === pos.x && b === pos.y) continue; const c = cell(S, a, b); if (c === '#') break; const k = key(a, b); if (!seen.has(k)) { seen.add(k); if (c === '.') out.push([a, b]); } } return out; }
const patch = (S, x, y) => { const t = []; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (walk(S, x + i, y + j)) t.push([x + i, y + j]); return t; };
export const front3 = (S, pos, d) => [[d[0], d[1]], [d[0] - d[1], d[1] + d[0]], [d[0] + d[1], d[1] - d[0]]].map(([a, b]) => [pos.x + a, pos.y + b]).filter(([x, y]) => walk(S, x, y));
// What using a skill on (x, y) from pos would touch, or null if it cannot be aimed there. { aim, tiles, tos: [uid], pals: [uid], land }
export function aimed(S, u, id, x, y, pos = u) {
  const k = F.skills[id], foes = (t) => t.map(([a, b]) => at(S, a, b)).filter((v) => v && v.side !== u.side).map((v) => v.uid), v = at(S, x, y), enemy = v && v.side !== u.side ? v : null;
  switch (k.shape) {
    case 'one': return enemy && canHit(S, u, k, enemy, pos) ? { aim: [x, y], tiles: [[x, y]], tos: [enemy.uid] } : null;
    case 'leap': { if (!enemy || !canHit(S, u, k, enemy, pos)) return null; const l = behind(S, u, enemy); return l ? { aim: [x, y], tiles: [[x, y]], tos: [enemy.uid], land: l } : null; }
    case 'arc': { const dx = x - pos.x, dy = y - pos.y; if (!dx && !dy) return null; const d = Math.abs(dx) >= Math.abs(dy) ? [Math.sign(dx), 0] : [0, Math.sign(dy)], t = front3(S, pos, d); return t.length ? { aim: [pos.x + d[0], pos.y + d[1]], tiles: t, tos: foes(t) } : null; }
    case 'line': { if (x === pos.x && y === pos.y) return null; const t = lineTiles(S, pos, x, y, k.reach); return t.length ? { aim: [x, y], tiles: t, tos: foes(t) } : null; }
    case 'blast': return walk(S, x, y) && dist(pos, { x, y }) <= k.reach + 1e-6 ? { aim: [x, y], tiles: patch(S, x, y), tos: foes(patch(S, x, y)) } : null;
    case 'around': { const t = []; for (let j = -k.reach; j <= k.reach; j++) for (let i = -k.reach; i <= k.reach; i++) if (Math.hypot(i, j) <= k.reach + 0.3 && walk(S, pos.x + i, pos.y + j)) t.push([pos.x + i, pos.y + j]); return { aim: [pos.x, pos.y], tiles: t, tos: foes(t), pals: S.units.filter((q) => q.hp > 0 && q.side === u.side && (q === u || t.some(([a, b]) => a === q.x && b === q.y))).map((q) => q.uid) }; }
    case 'all': { const l = S.units.filter((q) => q.hp > 0 && q.side !== u.side && canHit(S, u, k, q, pos)); return { aim: [pos.x, pos.y], tiles: l.map((q) => [q.x, q.y]), tos: l.map((q) => q.uid) }; }
    case 'chain': { if (!enemy || !canHit(S, u, k, enemy, pos)) return null; const l = [enemy]; for (let i = 0; i < k.jumps; i++) { const a = l.at(-1), n = S.units.filter((q) => q.hp > 0 && q.side !== u.side && !l.includes(q) && dist(a, q) <= k.gap).sort((p, q) => dist(a, p) - dist(a, q) || p.uid - q.uid)[0]; if (!n) break; l.push(n); } return { aim: [x, y], tiles: l.map((q) => [q.x, q.y]), tos: l.map((q) => q.uid) }; }
    case 'ally': { const p = v ?? (x === pos.x && y === pos.y ? u : null); return p && p.side === u.side && (p === u || dist(pos, p) <= k.reach + 1e-6) ? { aim: p === u ? [pos.x, pos.y] : [x, y], tiles: [[p === u ? pos.x : p.x, p === u ? pos.y : p.y]], tos: [], pals: [p.uid] } : null; }
    case 'self': return { aim: [pos.x, pos.y], tiles: [[pos.x, pos.y]], tos: [], pals: [u.uid] };
    default: return null;
  }
}
// every place worth aiming a skill at from pos
export function aims(S, u, id, pos = u) {
  const k = F.skills[id], out = [], add = (x, y) => { const a = aimed(S, u, id, x, y, pos); if (a && (a.tos.length || a.pals?.length)) out.push(a); }; if (['around', 'all', 'self'].includes(k.shape)) add(pos.x, pos.y);
  else if (k.shape === 'arc') for (const [dx, dy] of D4) add(pos.x + dx, pos.y + dy); else if (k.shape === 'ally') for (const v of S.units) { if (v.hp > 0 && v.side === u.side) add(v === u ? pos.x : v.x, v === u ? pos.y : v.y); }
  else if (k.shape === 'blast') { const seen = new Set(); for (const v of S.units) if (v.hp > 0 && v.side !== u.side) for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) { const q = key(v.x + i, v.y + j); if (!seen.has(q)) { seen.add(q); add(v.x + i, v.y + j); } } }
  else for (const v of S.units) if (v.hp > 0 && v.side !== u.side) add(v.x, v.y);
  return out;
}
export const foldOf = (k, i) => (k.shape === 'chain' ? k.fade ** i : 1);
export const shieldOf = (u) => Math.round((F.skills.aegis.shield * u.power * u.gift) / 100), healOf = (u) => Math.round((F.skills.nova.heal * u.power * u.gift) / 100), blessOf = (u) => Math.round((F.skills.bless.more * u.power * u.gift) / 100);
export function move(S, x, y) {
  const u = unit(S, S.actor), n = reach(S, u, S.ap).get(key(x, y)); if (!n) return false; const p = pathTo(n), q = p.at(-2); S.ap -= n.c; if (S.ap < 1e-6) S.ap = 0; u.x = x; u.y = y; turnTo(u, x + (x - q[0]), y + (y - q[1])); note(S, 'move', { uid: u.uid, path: p, cost: n.c });
  shut(S);
  const c = S.cages.find((q2) => q2.state === 'held' && q2.x === x && q2.y === y); if (c) { c.state = 'free'; u.freed = (u.freed ?? 0) + 1; if (S.cages.every((q2) => q2.state !== 'held')) S.marks = S.marks.filter((m) => m.kind !== 'limit' && m.kind !== 'tide'); note(S, 'free', { uid: u.uid, i: c.i }); check(S); }
  return true;
}
// a burning gate closes under one of yours, unless an enemy within `guard` tiles still holds it open
export const holds = (S, g) => S.units.filter((v) => v.hp > 0 && v.side === 'foe' && dist(v, g) <= F.jobs.camps.guard + 1e-6);
function shut(S) { for (const g of S.gates) { const u = g.open && at(S, g.x, g.y); if (!u || u.side !== 'hero' || holds(S, g).length) continue; g.open = false; u.shut = (u.shut ?? 0) + 1; S.marks = S.marks.filter((m) => m.gate !== g.i); note(S, 'gate', { uid: u.uid, i: g.i }); check(S); } }
// where somebody's back points is part of ending a turn: turning is free
export function face(S, x, y) { const u = unit(S, S.actor); if (!u || u.side !== 'hero' || (x === u.x && y === u.y)) return false; turnTo(u, x, y); note(S, 'face', { uid: u.uid }); return true; }
export function use(S, id, x, y) {
  const u = unit(S, S.actor), k = F.skills[id]; if (!u || u.side !== 'hero' || !usable(S, u, id)) return false; const a = aimed(S, u, id, x, y); if (!a || (!a.tos.length && !a.pals?.length && k.shape !== 'blast')) return false;
  S.ap -= cost(u, id); if (S.ap < 1e-6) S.ap = 0; u.uses = { ...(u.uses ?? {}), [id]: (u.uses?.[id] ?? 0) + 1 };
  if (id === 'fast') { u.fast = true; note(S, 'act', { uid: u.uid, skill: id, tos: [], tiles: a.tiles }); return true; }
  if (id === 'aegis') { const p = unit(S, a.pals[0]), n = shieldOf(u); p.shield = Math.max(p.shield, n); u.aids = (u.aids ?? 0) + 1; note(S, 'act', { uid: u.uid, skill: id, tos: [], tiles: a.tiles, aid: [{ to: p.uid, shield: n }] }); return true; }
  if (id === 'bless') { const p = unit(S, a.pals[0]); p.bless = k.uses; p.blessBy = Math.max(p.blessBy && p.bless ? p.blessBy : 0, blessOf(u)); u.aids = (u.aids ?? 0) + 1; note(S, 'act', { uid: u.uid, skill: id, tos: [], tiles: a.tiles, aid: [{ to: p.uid, bless: p.blessBy }] }); return true; }
  if (k.shape === 'blast') { turnTo(u, x, y); S.marks.push({ id: `f${u.uid}-${S.stats.turns}-${Math.round(S.ap)}`, kind: 'fire', init: k.after, by: u.uid, tiles: a.tiles, at: a.aim, bless: u.bless > 0 ? u.blessBy : 0 }); if (u.bless) u.bless--; note(S, 'cast', { uid: u.uid, skill: id, tiles: a.tiles, at: a.aim }); return true; }
  let from = null; if (k.shape === 'leap') { from = [u.x, u.y]; u.x = a.land.x; u.y = a.land.y; } if (!['around', 'all'].includes(k.shape)) turnTo(u, x, y);
  const l = a.tos.map((q) => unit(S, q)), tos = l.map((v, i) => hurt(S, u, v, k.shape === 'leap' ? { ...k, leap: true } : k, foldOf(k, i))), aid = [];
  if (k.heal) { let any = 0; for (const p of a.pals.map((q) => unit(S, q))) { const n = Math.min(p.max - p.hp, healOf(u)); if (n > 0) { p.hp += n; any += n; u.healed = (u.healed ?? 0) + n; } aid.push({ to: p.uid, heal: Math.round(n), hp: p.hp }); } if (any > 1) u.aids = (u.aids ?? 0) + 1; }
  if (u.bless > 0 && tos.length) u.bless--; note(S, 'act', { uid: u.uid, skill: id, tiles: a.tiles, tos, ...(aid.length ? { aid } : {}), ...(from ? { from, to: [u.x, u.y] } : {}) });
  for (const v of l) if (v.hp <= 0) { fell(S, u, v); if (k.back && !S.over) { S.ap = Math.min(F.ap, S.ap + k.back); note(S, 'gain', { uid: u.uid, n: k.back, why: id }); } } if (S.over) return true;
  if (k.basic && u.perks?.twin && l[0]?.hp > 0) { const t = hurt(S, u, l[0], k, u.perks.twin / 100); note(S, 'act', { uid: u.uid, skill: id, tos: [t], twin: true }); if (l[0].hp <= 0) { fell(S, u, l[0]); if (S.over) return true; } }
  for (const v of l) { if (v.hp <= 0) continue; if (k.push) push(S, v, k.push); else if (k.basic && u.perks?.shove) push(S, v, 10); } if (k.basic && l[0]?.hp > 0) reply(S, u, l[0], k); else if (k.turns) for (const v of l) if (v.hp > 0) reply(S, u, v, k);
  return true;
}
// it turns to face a blade (once between its own turns); a bow or a spell it does not. And a Toller hit from the front strikes back, once
function reply(S, u, v, k) {
  const front = arc(u, v) === 'front'; if (k.turns && !v.held) { if (!front) { turnTo(v, u.x, u.y); note(S, 'face', { uid: v.uid }); } v.held = true; } else if (k.holds) v.held = true;
  const K = F.foes[v.kind]; if (K?.counter && v.counter && near(u, v) === 1 && front && u.hp > 0) { v.counter = false; const t = hurt(S, v, u, K.counter); note(S, 'act', { uid: v.uid, skill: 'counter', back: true, tos: [t] }); if (u.hp <= 0) fell(S, v, u); }
}
export function end(S) { shut(S); const u = unit(S, S.actor); if (!u) return; const to = landing(S.ap); if (u.hp > 0) u.init = to; if (to > F.line.half) S.stats.bursts++; S.actor = 0; note(S, 'end', { uid: u.uid, to, left: Math.round(S.ap) }); S.ap = 0; }
// One order, as it is kept in a saved fight: ['m', x, y] move, ['f', x, y] turn, ['s', skill, x, y] use, ['e'] end the turn. True if it could be done
export function order(S, o) { const ok = o[0] === 'm' ? move(S, o[1], o[2]) : o[0] === 'f' ? face(S, o[1], o[2]) : o[0] === 's' ? use(S, o[1], o[2], o[3]) : (end(S), true); const u = unit(S, S.actor); if (u && u.side === 'hero' && u.hp <= 0) end(S); return ok; }
// Time and the enemies, until one of yours is to act or it is over
export function run(S) { let g = 0; while (!S.over && g++ < 500) { const u = advance(S); if (!u || S.over) break; if (u.side === 'hero') return u; foeTurn(S); } return null; }
export function replay(S, orders) { for (const o of orders) { if (!S.actor) run(S); if (S.over) break; if (!order(S, o)) throw new Error(`cannot play ${o}`); } if (!S.over && !S.actor) run(S); return S; }

// ---------------------------------------------------------------- an enemy's turn: two actions, at most one of them a move
function wayTo(S, u, v, budget) { // the closest it can get to a tile beside v; behind it if there is a choice
  const all = reach(S, u, 99, 1, 1.5), K = F.foes[u.kind]; let best = null; for (const [dx, dy] of D4) { const n = all.get(key(v.x + dx, v.y + dy)); if (!n) continue; const a = arc(n, v), w = n.c - (K.ai === 'pack' ? (a === 'back' ? 1.6 : a === 'side' ? 0.8 : 0) : 0); if (!best || w < best.w) best = { n, w }; }
  let n = best?.n; if (!n) { let bd = near(u, v); for (const m of all.values()) if (m.c <= budget && near(m, v) < bd) { bd = near(m, v); n = m; } return n ?? null; }
  const free = (m) => !S.units.some((w) => w.hp > 0 && w !== u && w.x === m.x && w.y === m.y); while (n && (n.c > budget + 1e-6 || !free(n))) n = n.from; return n && n.c > 0 ? n : null;
}
export function quarryOf(S, u) {
  const hs = alive(S, 'hero'); if (!hs.length) return null;
  const call = hs.filter((v) => v.fast && dist(u, v) <= F.skills.fast.call + 1e-6).sort((a, b) => dist(u, a) - dist(u, b))[0]; if (call) return call; // whoever stands fast draws them in
  if (F.foes[u.kind].ai === 'pack') { let q = unit(S, S.quarry); if (!q || q.hp <= 0) { q = hs.reduce((a, b) => (dist(u, b) > dist(u, a) + 1e-9 ? b : a)); S.quarry = q.uid; note(S, 'quarry', { uid: u.uid, to: q.uid }); } return q; }
  const all = reach(S, { ...u, side: 'hero' }, 99, 1, 1.5), far = (v) => (near(u, v) === 1 ? 0 : Math.min(...D4.map(([dx, dy]) => all.get(key(v.x + dx, v.y + dy))?.c ?? 60 + dist(u, v)))); return hs.map((v) => [far(v), v.hp, v]).sort((a, b) => a[0] - b[0] || a[1] - b[1])[0][2];
}
export const threat = (S, u) => { const K = F.foes[u.kind], go = [...reach(S, u, K.move, 1, 1.5).values()], hit = new Set(); for (const n of [{ x: u.x, y: u.y }, ...go]) for (const [dx, dy] of D4) if (walk(S, n.x + dx, n.y + dy)) hit.add(key(n.x + dx, n.y + dy)); return { go, hit }; };
// Who an enemy would hit if it acted this moment, played out in a copy
export function wouldHit(S0, uid) { const S = clone(S0); S.rec = true; S.actor = uid; foeTurn(S); return S.ev.find((e) => e.t === 'act' && e.uid === uid)?.tos[0]?.to ?? 0; }
export function foeTurn(S) {
  const u = unit(S, S.actor), K = F.foes[u.kind]; let acts = 2, moved = false, swung = 0; const beside = () => alive(S, 'hero').filter((v) => near(u, v) === 1), fresh = u.fresh; u.fresh = false; const pinned = fresh && beside().length > 0;
  while (acts > 0 && u.hp > 0 && !S.over) {
    const q = quarryOf(S, u); if (!q) break; let v = near(u, q) === 1 ? q : null; const go = !v && !moved ? wayTo(S, u, q, K.move) : null; if (!v && (moved || !go)) v = beside()[0] ?? null; // cannot get to them: whoever is in reach will do
    if (v && fresh && !pinned) break;
    if (v) {
      acts--; turnTo(u, v.x, v.y);
      if (K.wind && swung) { const s = [-u.fy, u.fx], tiles = [[u.x + u.fx, u.y + u.fy], [u.x + u.fx + s[0], u.y + u.fy + s[1]], [u.x + u.fx - s[0], u.y + u.fy - s[1]]].filter(([x, y]) => walk(S, x, y)); S.marks.push({ id: `d${u.uid}-${S.stats.foeTurns}`, kind: 'wind', init: K.wind.after, by: u.uid, tiles }); note(S, 'windup', { uid: u.uid, tiles }); break; }
      swung++; const t = hurt(S, u, v, K.hit); note(S, 'act', { uid: u.uid, skill: 'claw', tos: [t] }); if (v.hp <= 0) fell(S, u, v); else answer(S, v, u);
    } else if (go) { acts--; moved = true; const p = pathTo(go), b = p.at(-2); u.x = go.x; u.y = go.y; turnTo(u, go.x + (go.x - b[0]), go.y + (go.y - b[1])); note(S, 'move', { uid: u.uid, path: p }); if (near(u, q) === 1) turnTo(u, q.x, q.y); } else break;
  }
  if (S.actor === u.uid) { shut(S); u.init = u.hp > 0 ? K.back : 0; S.actor = 0; note(S, 'end', { uid: u.uid, to: K.back }); }
}
export const digest = (S) => JSON.stringify([Math.round(S.clock * 10), S.over, S.beaten, S.units.map((u) => [u.uid, u.x, u.y, Math.round(u.hp)])]);
// What a skill does with this fighter's own numbers: { hit, heal, shield, more }
export const amounts = (u, id) => { const k = F.skills[id], g = k.basic ? 1 : u.gift ?? 1; return { hit: k.hit ? Math.round((k.hit * u.power * g) / 100) : 0, heal: id === 'nova' ? healOf(u) : 0, shield: id === 'aegis' ? shieldOf(u) : 0, more: id === 'bless' ? blessOf(u) : 0 }; };
export const amountText = (u, id) => { const a = amounts(u, id); return [a.hit && `${a.hit} damage`, a.heal && `heals ${a.heal}`, a.shield && `absorbs ${a.shield}`, a.more && `+${a.more}% damage`].filter(Boolean).join(', '); };
// Somebody's numbers, for the page that shows what training did
