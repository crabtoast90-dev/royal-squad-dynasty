// The rules of the grid fight. Pure and seeded: no DOM, no Math.random, no clock. The page and the bots both play through it.
//   newFight(G, { board, mine, foes, seed })   mine: fighters with a square; foes: enemies with a square
//   act(G, f, order)       order: { id, to: [x, y], do: 'attack' | 'ability' | 'wait', at: [x, y] }. Returns the events, or throws.
//   enemyTurn(G, f)        the whole enemy side, in order. Returns the events.
// An event is what happened, in the order it happened; the page plays them one at a time.
import { rand } from '../dynasty/rng.js';

export const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]]; // east, south, west, north
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const xy = ([x, y]) => ({ x, y });
export const inside = (G, x, y) => x >= 0 && y >= 0 && x < G.size.w && y < G.size.h;
export const blocked = (f, x, y) => f.walls[y][x];
export const at = (f, x, y) => f.units.find((u) => u.alive && u.x === x && u.y === y);
export const alive = (f, side) => f.units.filter((u) => u.alive && (side === undefined || u.side === side));
export const byId = (f, id) => f.units.find((u) => u.id === id);
const clone = (f) => ({ ...f, units: f.units.map((u) => ({ ...u })) });
export { clone };
// Play a list of orders on a fight, as a player gave them: { id, to, do, at } for one fighter, { do: 'end' } for ending the turn early. The enemy
// goes whenever everyone has. Returns every event.
export function replay(G, f, orders) {
  const ev = [{ t: 'side', side: 0, turn: 1 }];
  for (const o of orders) { if (f.over) break; if (o.do === 'end') { ev.push(...enemyTurn(G, f)); continue; } ev.push(...act(G, f, o)); if (!f.over && !alive(f, 0).some((u) => !u.done)) ev.push(...enemyTurn(G, f)); }
  return ev;
}

// Reads a board's map: the walls, your starting squares and the enemies.
export function readBoard(G, b) {
  const walls = [], starts = [], foes = [];
  b.map.forEach((row, y) => { walls.push([...row].map((c) => c === '#')); [...row].forEach((c, x) => { if (c === 'S') starts.push([x, y]); if (G.letters[c]) foes.push({ kind: G.letters[c], x, y }); }); });
  return { walls, starts, foes };
}
// A fighter of a class with its plain numbers. over: anything to change (the era puts its real people here).
export function fighter(G, cls, over = {}) {
  const c = G.classes[cls];
  return { cls, name: c.name, max: c.health, power: c.power, crit: c.crit, dodge: c.dodge, armor: c.armor, move: c.move, reach: c.reach, hit: c.hit, magic: !!c.magic, look: c.look, ability: c.ability, ...over };
}
export function foe(G, kind, over = {}) {
  const k = G.foes[kind], c = G.classes[k.cls];
  return { kind, cls: k.cls, name: k.name, max: k.health, power: 100, crit: 0, dodge: k.dodge ?? 0, armor: k.armor, move: k.move, reach: k.reach ?? c.reach, hit: k.hit, magic: !!c.magic, look: c.look, ability: k.ability ?? null, plate: !!k.plate, thick: !!k.thick, huge: !!k.huge, pale: !!k.pale, mend: k.mend ?? 0, ...(k.sweep ? { sweep: true } : {}), ...(k.boss ? { boss: true } : {}), ...over };
}
export function newFight(G, { board, mine, foes, seed = 1 }) {
  const B = readBoard(G, board), units = [];
  const add = (u, side, i) => units.push({ ...u, id: `${side ? 'e' : 'p'}${i + 1}`, side, hp: u.hp ?? u.max, alive: true, done: false, ready: 0, stun: false, f: side ? 2 : 0 });
  mine.forEach((u, i) => add(u, 0, i));
  (foes ?? B.foes.map((e) => foe(G, e.kind, { x: e.x, y: e.y }))).forEach((u, i) => add(u, 1, i));
  const seen = {}; // two of a kind get a number
  for (const u of units) { const l = units.filter((o) => o.side === u.side && o.name === u.name); if (l.length > 1) { seen[u.side + u.name] = (seen[u.side + u.name] ?? 0) + 1; u.label = `${u.name} ${seen[u.side + u.name]}`; } else u.label = u.name; }
  return { board: board.id, walls: B.walls, units, turn: 1, rng: (Math.imul(seed, 2654435761) >>> 0) || 1, over: null, seed };
}

// ---------------------------------------------------------------- moving
// Every square a unit can end on: a map from "x,y" to how it got there. You walk through friends, never through enemies.
export function moves(G, f, u, from = u) {
  const out = new Map([[`${from.x},${from.y}`, { x: from.x, y: from.y, n: 0, by: null }]]), q = [out.get(`${from.x},${from.y}`)];
  const who = new Map(f.units.filter((o) => o.alive && o.id !== u.id).map((o) => [`${o.x},${o.y}`, o]));
  for (let i = 0; i < q.length; i++) {
    const c = q[i]; if (c.n >= u.move) continue;
    for (const [dx, dy] of DIRS) {
      const x = c.x + dx, y = c.y + dy, k = `${x},${y}`;
      if (!inside(G, x, y) || blocked(f, x, y) || out.has(k)) continue;
      const o = who.get(k); if (o && o.side !== u.side) continue;
      const n = { x, y, n: c.n + 1, by: c, held: !!o }; out.set(k, n); q.push(n);
    }
  }
  for (const [k, v] of out) if (v.held) out.delete(k);
  return out;
}
export function pathTo(m) { const out = []; for (let c = m; c; c = c.by) out.unshift([c.x, c.y]); return out; }
// The square on the shortest walk to a target as far as this unit gets this turn. Friends in the way are walked around when possible.
function walkToward(G, f, u, goal, can) {
  const far = new Map([[`${goal.x},${goal.y}`, 0]]), q = [[goal.x, goal.y]], who = new Set(alive(f, 1 - u.side).filter((o) => o !== goal).map((o) => `${o.x},${o.y}`));
  for (let i = 0; i < q.length; i++) for (const [dx, dy] of DIRS) { const x = q[i][0] + dx, y = q[i][1] + dy, k = `${x},${y}`; if (!inside(G, x, y) || blocked(f, x, y) || far.has(k) || who.has(k)) continue; far.set(k, far.get(`${q[i][0]},${q[i][1]}`) + 1); q.push([x, y]); }
  let best = null;
  for (const m of can.values()) { const d = far.get(`${m.x},${m.y}`) ?? 99 + dist(m, goal); if (!best || d < best.d || (d === best.d && m.n < best.m.n)) best = { d, m }; }
  return best.m;
}

// ---------------------------------------------------------------- hitting
// Which way a hit comes from: 'front', 'side' or 'behind', by the way the target faces.
export function sideOf(from, t) {
  const [fx, fy] = DIRS[t.f], dx = from.x - t.x, dy = from.y - t.y, along = dx * fx + dy * fy, across = Math.abs(dx * fy - dy * fx);
  return along > 0 && along >= across ? 'front' : along < 0 && -along > across ? 'behind' : 'side';
}
export const facing = (from, to) => { const dx = to.x - from.x, dy = to.y - from.y; return Math.abs(dx) >= Math.abs(dy) ? (dx >= 0 ? 0 : 2) : dy > 0 ? 1 : 3; };
export const inReach = (u, from, t) => { const d = dist(from, t); return d >= u.reach[0] && d <= u.reach[1]; };
// How strong someone's blow is: their Power, and for the ability what makes that stronger (the era's Gift stat, a Gift Focus, mastering it).
export const might = (u, a = null) => (u.power / 100) * (a ? u.ap ?? 1 : 1);
export const healOf = (u, a, t) => Math.min(t.max - t.hp, Math.round(a.heal * might(u, a)));
// What the era's people may carry into a fight besides numbers (u.perks): tough: takes this % less. finish: % more to anyone below half Health.
// slayer: % more to a boss. critUp: added to what a critical hit multiplies by. fang: a critical hit heals this % of it. twin: the basic attack
// lands again at this %. vial: the first time they drop below half, heals this %. rise: the first killing blow leaves them at this % instead.
// What one blow does, before luck: { amount, crit amount, chances, side }. a: null for the basic attack.
export function blow(G, u, from, t, a = null) {
  const R = G.rules, side = a?.shape === 'leap' ? 'behind' : a?.flat ? 'flat' : sideOf(from, t), magic = a ? !!a.magic : u.magic, area = a && ['arc', 'line', 'blast', 'around'].includes(a.shape);
  let n = (a ? a.hit : u.hit) * might(u, a); const P = u.perks;
  if (side === 'side') n *= R.side; if (side === 'behind') n *= R.behind;
  const plate = t.plate && side === 'front' && !magic && !a?.pierce, thick = t.thick && area;
  if (plate) n *= R.plate; if (thick) n *= R.thick;
  if (!magic && !a?.pierce) n *= 1 - t.armor / 100;
  if (P?.finish && t.hp < t.max / 2) n *= 1 + P.finish / 100; if (P?.slayer && t.boss) n *= 1 + P.slayer / 100; if (t.perks?.tough) n *= 1 - t.perks.tough / 100;
  const amount = Math.max(1, Math.round(n));
  return { amount, big: Math.round(n * (R.crit + (P?.critUp ?? 0))), crit: u.crit, dodge: a || side === 'behind' ? 0 : t.dodge, side, plate, thick };
}
export const expected = (b) => ((b.amount * (100 - b.crit) + b.big * b.crit) / 100) * (1 - b.dodge / 100);
const abilityOf = (G, u) => G.abilities[u.ability];
export const isReady = (f, u) => !!u.ability && f.turn >= u.ready;
export const waitFor = (f, u) => Math.max(0, u.ready - f.turn);

// Where a Shadow Step lands: the square behind the target, or the nearest free one to it that still counts as behind.
export function behindOf(G, f, u, t) {
  const [fx, fy] = DIRS[t.f], x = t.x - fx, y = t.y - fy;
  if (!inside(G, x, y) || blocked(f, x, y)) return null;
  const o = at(f, x, y); return o && o.id !== u.id ? null : { x, y };
}
// Every way to aim an ability from a square: [{ at: [x, y], hits: [units], heals: [units], cells: [[x, y]], land }]
export function aims(G, f, u, from) {
  const a = abilityOf(G, u); if (!a) return [];
  const foes = alive(f, 1 - u.side), out = [], me = { ...u, x: from.x, y: from.y }, on = (cells) => foes.filter((t) => cells.some(([x, y]) => t.x === x && t.y === y));
  if (a.shape === 'one') for (const t of foes) { if (dist(from, t) === 1) out.push({ at: [t.x, t.y], hits: [t], heals: [], cells: [[t.x, t.y]] }); }
  if (a.shape === 'leap') for (const t of foes) { const d = dist(from, t), land = d >= a.reach[0] && d <= a.reach[1] && behindOf(G, f, me, t); if (land) out.push({ at: [t.x, t.y], hits: [t], heals: [], cells: [[t.x, t.y]], land: [land.x, land.y] }); }
  if (a.shape === 'arc') for (const [dx, dy] of DIRS) { const x = from.x + dx, y = from.y + dy, cells = [[x, y], [x + dy, y + dx], [x - dy, y - dx]].filter(([p, q]) => inside(G, p, q)); if (inside(G, x, y)) out.push({ at: [x, y], hits: on(cells), heals: [], cells }); }
  if (a.shape === 'line') for (const [dx, dy] of DIRS) { const cells = []; for (let i = 1; i <= a.reach[1]; i++) { const x = from.x + dx * i, y = from.y + dy * i; if (!inside(G, x, y) || blocked(f, x, y)) break; cells.push([x, y]); } if (cells.length) out.push({ at: cells[0], hits: on(cells), heals: [], cells }); }
  if (a.shape === 'blast') for (let y = 0; y < G.size.h; y++) for (let x = 0; x < G.size.w; x++) { const d = Math.abs(x - from.x) + Math.abs(y - from.y); if (d < a.reach[0] || d > a.reach[1]) continue; const cells = []; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (inside(G, x + i, y + j)) cells.push([x + i, y + j]); out.push({ at: [x, y], hits: on(cells), heals: [], cells }); }
  if (a.shape === 'around') { const cells = []; for (let y = 0; y < G.size.h; y++) for (let x = 0; x < G.size.w; x++) if (Math.abs(x - from.x) + Math.abs(y - from.y) <= a.radius) cells.push([x, y]); out.push({ at: [from.x, from.y], hits: on(cells), heals: alive(f, u.side).map((t) => (t.id === u.id ? me : t)).filter((t) => dist(from, t) <= a.radius), cells }); }
  return out;
}
export const useful = (aim) => aim.hits.length > 0 || aim.heals.some((t) => t.hp < t.max);
const sameAt = (a, b) => a[0] === b[0] && a[1] === b[1];

// ---------------------------------------------------------------- doing
function strike(G, f, u, t, a, ev, luck, part = 1) {
  const b = blow(G, u, u, t, a); if (part !== 1) { b.amount = Math.max(1, Math.round(b.amount * part)); b.big = Math.round(b.big * part); } const dodge = b.dodge > 0 && luck(b.dodge), crit = !dodge && b.crit > 0 && luck(b.crit), amount = dodge ? 0 : crit ? b.big : b.amount, was = t.hp;
  t.hp = Math.max(0, t.hp - amount); let note = null; const P = t.perks;
  if (!t.hp && P?.rise && !t.risen) { t.risen = true; t.hp = Math.max(1, Math.round((t.max * P.rise) / 100)); note = P.riseBy; } if (!t.hp) t.alive = false;
  if (t.alive && P?.vial && !t.drunk && t.hp < t.max / 2) { t.drunk = true; ev.push({ t: 'aid', u: t.id, n: Math.min(t.max - t.hp, Math.round((t.max * P.vial) / 100)), by: 'Field Vial' }); }
  if (crit && u.perks?.fang && u.hp < u.max) ev.push({ t: 'aid', u: u.id, n: Math.min(u.max - u.hp, Math.round(((was - t.hp) * u.perks.fang) / 100)), by: 'Vampiric Fang' }); if (a?.stun && t.alive) t.stun = true;
  return { to: t.id, amount, ...(note ? { note } : {}), dealt: Math.max(0, was - t.hp), crit, dodge, side: b.side, plate: b.plate, thick: b.thick, left: t.hp, down: !t.alive, stun: !!(a?.stun && t.alive) };
}
const nearestFacing = (f, u) => { const l = alive(f, 1 - u.side); if (l.length) { const t = l.reduce((a, b) => (dist(u, b) < dist(u, a) ? b : a)); u.f = facing(u, t); } };
const roll = (f) => (pct) => rand(f) * 100 < pct;
function finish(f, ev) {
  const over = !alive(f, 1).length ? 'won' : !alive(f, 0).length ? 'lost' : null;
  if (over && !f.over) { f.over = over; ev.push({ t: 'over', over }); }
  return ev;
}
function doMove(G, f, u, to, ev, can = moves(G, f, u)) {
  const m = can.get(`${to[0]},${to[1]}`); if (!m) throw new Error(`${u.id} cannot reach ${to}`);
  const path = pathTo(m); if (path.length > 1) { const [p, q] = path.slice(-2); u.f = facing(xy(p), xy(q)); [u.x, u.y] = to; ev.push({ t: 'move', u: u.id, path, f: u.f }); }
}
// small heals a blow set off, played after it
function aid(f, ev, late) { for (const e of late) { const t = byId(f, e.u); if (!t.alive || e.n < 1) continue; t.hp = Math.min(t.max, t.hp + e.n); ev.push({ t: 'hit', u: t.id, look: 'heal', f: t.f, note: e.by, hits: [], heals: [{ to: t.id, amount: e.n, left: t.hp }] }); } }
// Everyone a basic attack reaches: the target, and for a boss that sweeps also whoever stands beside them, level with it.
export const swept = (f, u, from, t) => { if (!u.sweep) return [t]; const [dx, dy] = DIRS[facing(from, t)]; return [t, ...alive(f, 1 - u.side).filter((o) => o.id !== t.id && [1, -1].some((k) => o.x === t.x + dy * k && o.y === t.y + dx * k))]; };
// Whoever is hit by a basic attack and still stands hits back with their own, if it reaches that far. An ability is never answered.
export const strikesBack = (u, t, from) => t.alive && u.alive && !t.stun && t.hit > 0 && inReach(t, t, from);
function doAttack(G, f, u, t, ev, luck) {
  u.f = facing(u, t); let late = []; const on = swept(f, u, u, t);
  ev.push({ t: 'hit', u: u.id, look: u.look, f: u.f, hits: on.map((o) => strike(G, f, u, o, null, late, luck)), ...(on.length > 1 ? { cells: on.map((o) => [o.x, o.y]) } : {}) }); aid(f, ev, late);
  if (u.perks?.twin && t.alive) { late = []; ev.push({ t: 'hit', u: u.id, look: u.look, f: u.f, note: 'Twinned Blade', hits: [strike(G, f, u, t, null, late, luck, u.perks.twin / 100)] }); aid(f, ev, late); }
  if (strikesBack(u, t, u)) { late = []; t.f = facing(t, u); ev.push({ t: 'hit', back: true, u: t.id, look: t.look, f: t.f, note: 'strikes back', hits: [strike(G, f, t, u, null, late, luck)] }); aid(f, ev, late); }
}
function doAbility(G, f, u, aim, ev, luck) {
  const a = abilityOf(G, u); u.ready = f.turn + G.rules.cooldown;
  if (aim.land) { const from = [u.x, u.y]; [u.x, u.y] = aim.land; ev.push({ t: 'leap', u: u.id, from, to: aim.land }); }
  if (a.shape !== 'around') u.f = facing(u, xy(aim.at));
  const late = [], hits = aim.hits.map((t) => strike(G, f, u, byId(f, t.id), a, late, luck));
  const heals = a.heal ? aim.heals.map((x) => { const t = byId(f, x.id), n = healOf(u, a, t); t.hp += n; return { to: t.id, amount: n, left: t.hp }; }) : [];
  ev.push({ t: 'hit', u: u.id, look: u.ability, k: u.ability, f: u.f, at: aim.at, cells: aim.cells, hits, heals }); aid(f, ev, late);
}
// What is wrong with an order, in words, or null.
export function orderProblem(G, f, o) {
  const u = byId(f, o.id); if (f.over) return 'The fight is over'; if (!u?.alive || u.side) return 'Not one of yours'; if (u.done) return `${u.name} has already gone`;
  if (!moves(G, f, u).has(`${o.to[0]},${o.to[1]}`)) return 'Too far'; const from = xy(o.to);
  if (o.do === 'attack') { const t = at(f, ...o.at); return !t || t.side !== 1 ? 'No enemy there' : inReach(u, from, t) ? null : 'Out of reach'; }
  if (o.do === 'ability') { if (!isReady(f, u)) return `Ready in ${waitFor(f, u)}`; const a = aims(G, f, u, from).find((x) => sameAt(x.at, o.at)); return !a ? 'Cannot aim there' : useful(a) ? null : 'Nobody there'; }
  return o.do === 'wait' ? null : 'What?';
}
export function act(G, f, o, luck = roll(f)) {
  const bad = orderProblem(G, f, o); if (bad) throw new Error(bad);
  const u = byId(f, o.id), ev = []; doMove(G, f, u, o.to, ev);
  if (o.do === 'attack') doAttack(G, f, u, at(f, ...o.at), ev, luck);
  else if (o.do === 'ability') doAbility(G, f, u, aims(G, f, u, u).find((x) => sameAt(x.at, o.at)), ev, luck);
  else nearestFacing(f, u);
  if (o.do === 'ability' && abilityOf(G, u).shape === 'around') nearestFacing(f, u);
  u.done = true; if (u.alive) ev.push({ t: 'done', u: u.id, f: u.f });
  return finish(f, ev);
}

// ---------------------------------------------------------------- the enemy
// How an enemy decides, all of it: a Healer mends the most hurt friend it can reach. Otherwise, of everyone it can reach and hit this turn, it goes for
// one it would down; failing that, for the one it would hurt the most, from the best side it can get to. If it can hit nobody it walks toward the nearest.
export function plan(G, f, u) {
  const can = moves(G, f, u), foes = alive(f, 1 - u.side); if (!foes.length) return null;
  if (u.mend) {
    let best = null; for (const t of alive(f, u.side)) if (t.max - t.hp >= u.mend / 2) for (const m of can.values()) { const d = t.id === u.id ? 0 : dist(m, t); if (d > 3) continue; const v = (1 - t.hp / t.max) * 1000 - m.n; if (!best || v > best.v) best = { v, m, t }; }
    if (best) return { to: [best.m.x, best.m.y], do: 'mend', target: best.t.id, can };
  }
  let best = null;
  for (const t of foes) for (const m of can.values()) {
    if (!inReach(u, m, t)) continue; const b = blow(G, u, m, t), e = Math.min(t.hp, b.amount * (1 - b.dodge / 100));
    const more = u.sweep ? swept(f, u, m, t).slice(1).reduce((a, o) => a + Math.min(o.hp, blow(G, u, m, o).amount), 0) : 0, v = (b.amount >= t.hp ? 10000 : 0) + (e + more) * 100 + (u.reach[1] > 1 ? Math.min(...foes.map((o) => dist(o, m))) : 0) - m.n * 0.1; // an archer keeps its distance when it makes no difference to the hit
    if (!best || v > best.v + 1e-9) best = { v, m, t };
  }
  if (best) return { to: [best.m.x, best.m.y], do: 'attack', target: best.t.id, can };
  const near = foes.reduce((a, b) => (dist(u, b) < dist(u, a) ? b : a)), m = walkToward(G, f, u, near, can);
  return { to: [m.x, m.y], do: 'walk', target: near.id, can };
}
export const enemyOrder = (f) => { const mine = alive(f, 0), d = (u) => Math.min(...mine.map((o) => dist(u, o))); return alive(f, 1).sort((a, b) => d(a) - d(b) || (a.id < b.id ? -1 : 1)); }; // the nearest goes first
export function enemyTurn(G, f, luck = roll(f)) {
  const all = []; if (f.over) return all;
  all.push({ t: 'side', side: 1, turn: f.turn });
  for (const id of enemyOrder(f).map((u) => u.id)) {
    const u = byId(f, id), ev = []; if (!u.alive || f.over) continue;
    if (u.stun) { u.stun = false; all.push({ t: 'stunned', u: id }); continue; }
    const p = plan(G, f, u); if (!p) break;
    doMove(G, f, u, p.to, ev, p.can); const t = byId(f, p.target);
    if (p.do === 'attack') doAttack(G, f, u, t, ev, luck);
    else if (p.do === 'mend') { const n = Math.min(t.max - t.hp, Math.round(u.mend * (u.power / 100))); t.hp += n; if (t.id !== u.id) u.f = facing(u, t); ev.push({ t: 'hit', u: id, look: 'heal', f: u.f, hits: [], heals: [{ to: t.id, amount: n, left: t.hp }] }); }
    else nearestFacing(f, u);
    if (u.alive) ev.push({ t: 'done', u: id, f: u.f }); all.push(...finish(f, ev));
  }
  if (!f.over) { f.turn++; if (f.turn > G.rules.turnLimit) { f.over = 'lost'; all.push({ t: 'over', over: 'lost', late: true }); } else { for (const u of f.units) u.done = false; all.push({ t: 'side', side: 0, turn: f.turn }); } }
  return all;
}
// Every square the enemy could hit next turn, and by whom, as things stand (yours do not move). only: one enemy.
export function threat(G, f, only = null) {
  const out = new Map();
  for (const u of alive(f, 1)) {
    if (u.stun || (only && u.id !== only)) continue; const cells = new Set();
    for (const m of moves(G, f, u).values()) for (let y = Math.max(0, m.y - u.reach[1]); y <= Math.min(G.size.h - 1, m.y + u.reach[1]); y++) for (let x = Math.max(0, m.x - u.reach[1]); x <= Math.min(G.size.w - 1, m.x + u.reach[1]); x++) if (!blocked(f, x, y) && (inReach(u, m, { x, y }) || (u.sweep && Math.abs(x - m.x) === 1 && Math.abs(y - m.y) === 1))) cells.add(`${x},${y}`);
    for (const k of cells) out.set(k, [...(out.get(k) ?? []), u.id]);
  }
  return out;
}
// Who an enemy would go for if the turn ended now.
export function intent(G, f, id) { const u = byId(f, id); if (u.stun) return { do: 'stunned' }; const p = plan(G, f, u); if (!p) return null; const t = byId(f, p.target); return { ...p, blow: p.do === 'attack' ? blow(G, u, xy(p.to), t) : null }; }
export const digest = (f) => JSON.stringify([f.turn, f.over, f.rng, f.units.map((u) => [u.id, u.x, u.y, u.hp, u.f, u.ready, u.done, u.stun])]);
