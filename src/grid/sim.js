// The rules of the grid fight. Pure and seeded: no DOM, no Math.random, no clock. The page and the bots both play through it.
//   newFight(G, { board, mine, foes, seed })   mine: fighters with a square; foes: enemies with a square. A mission's board (data.js) also has camps,
//                          captives and arrival squares; send: the enemies its camps send, captives: who is held, lv: the enemy's level
//   act(G, f, order)       order: { id, to: [x, y], do: 'attack' | 'ability' | 'wait', at: [x, y] }. Returns the events, or throws.
//   enemyTurn(G, f)        the whole enemy side, in order. Returns the events.
// An event is what happened, in the order it happened; the page plays them one at a time.
import { rand } from '../dynasty/rng.js';

export const DIRS = [[1, 0], [0, 1], [-1, 0], [0, -1]]; // east, south, west, north
export const dist = (a, b) => Math.abs(a.x - b.x) + Math.abs(a.y - b.y);
const xy = ([x, y]) => ({ x, y });
export const inside = (f, x, y) => x >= 0 && y >= 0 && x < f.size.w && y < f.size.h;
export const blocked = (f, x, y) => f.walls[y][x];
export const at = (f, x, y) => f.units.find((u) => u.alive && u.x === x && u.y === y);
export const alive = (f, side) => f.units.filter((u) => u.alive && (side === undefined || u.side === side));
export const byId = (f, id) => f.units.find((u) => u.id === id);
const clone = (f) => ({ ...f, units: f.units.map((u) => ({ ...u })), camps: f.camps.map((c) => ({ ...c })), captives: f.captives.map((c) => ({ ...c })), due: [...f.due] });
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
  const walls = [], starts = [], foes = [], camps = [], captives = [], arrive = [];
  b.map.forEach((row, y) => { walls.push([...row].map((c) => c === '#')); [...row].forEach((c, x) => { if (c === 'S') starts.push([x, y]); if (c === 'C') camps.push([x, y]); if (c === 'P') captives.push([x, y]); if (c === 'r') arrive.push([x, y]); if (G.letters[c]) foes.push({ kind: G.letters[c], x, y }); }); });
  return { walls, starts, foes, camps, captives, arrive, size: { w: b.map[0].length, h: b.map.length } };
}
// A fighter of a class with its plain numbers. over: anything to change (the era puts its real people here).
export function fighter(G, cls, over = {}) {
  const c = G.classes[cls];
  return { cls, name: c.name, max: c.health, power: c.power, crit: c.crit, dodge: c.dodge, armor: c.armor, move: c.move, speed: c.speed, reach: c.reach, hit: c.hit, magic: !!c.magic, look: c.look, ability: c.ability, lv: 1, exp: 0, ...over };
}
export function foe(G, kind, over = {}) {
  const k = G.foes[kind], c = G.classes[k.cls];
  return { kind, cls: k.cls, name: k.name, max: k.health, power: 100, crit: 0, dodge: k.dodge ?? 0, armor: k.armor, move: k.move, speed: k.speed, lv: 1, reach: k.reach ?? c.reach, hit: k.hit, magic: !!c.magic, look: c.look, ability: k.ability ?? null, plate: !!k.plate, thick: !!k.thick, huge: !!k.huge, pale: !!k.pale, mend: k.mend ?? 0, ...(k.sweep ? { sweep: true } : {}), ...(k.boss ? { boss: true } : {}), ...(k.captain ? { captain: true } : {}), ...(k.hold ? { hold: true } : {}), ...over };
}
export function newFight(G, { board, mine, foes, seed = 1, send, captives, lv = 1 }) {
  const B = readBoard(G, board), units = [];
  const add = (u, side, i) => units.push({ ...u, id: `${side ? 'e' : 'p'}${i + 1}`, side, hp: u.hp ?? u.max, alive: true, done: false, ready: 0, stun: false, f: side ? 2 : 0 });
  mine.forEach((u, i) => add(u, 0, i));
  (foes ?? B.foes.map((e) => foe(G, e.kind, { x: e.x, y: e.y, lv: rankLevel(G, e.kind, lv) }))).forEach((u, i) => add(u, 1, i));
  const seen = {}; // two of a kind get a number
  for (const u of units) { const l = units.filter((o) => o.side === u.side && o.name === u.name); if (l.length > 1) { seen[u.side + u.name] = (seen[u.side + u.name] ?? 0) + 1; u.label = `${u.name} ${seen[u.side + u.name]}`; } else u.label = u.name; }
  return { board: board.id, mission: board.mission ?? null, size: B.size, walls: B.walls, units, turn: 1, rng: (Math.imul(seed, 2654435761) >>> 0) || 1, over: null, seed, lv,
    camps: B.camps.map(([x, y]) => ({ x, y, up: true })), captives: B.captives.map(([x, y], i) => ({ x, y, state: 'held', ...captives?.[i] })), arrive: B.arrive, every: board.every ?? 0, until: board.until ?? 0, most: board.most ?? 99, ...(board.quota ? { quota: board.quota } : {}), ...(board.flee ? { flee: board.flee } : {}),
    send: send ?? [...(board.send ?? '')].map((c) => foe(G, G.letters[c], { lv })), sent: 0, due: [] };
}

// A captain is two levels above their fighters, the boss three.
export const rankLevel = (G, kind, lv) => lv + (G.foes[kind].boss ? 3 : G.foes[kind].captain ? 2 : 0);
// One enemy of a mission: this side's own scale and the scale for so many of them (data.js). by, hit: % on top, for tuning and for the era's years.
export function scaled(G, side, kind, lv, { by = 100, hit = by, ...over } = {}) { const S = (G.sides[side]?.scale ?? 100) / 100; return foe(G, kind, { max: Math.round((G.foes[kind].health * G.many.health * S * by) / 10000), power: Math.round((G.many.hit * S * hit) / 100), lv: rankLevel(G, kind, lv), ...over }); }
// Where a squad stands to begin with: one column forward for the front, one back for the rest, with room between them. front: true or false for each.
export function lineUp(starts, front) { const X = [...new Set(starts.map((p) => p[0]))].sort((a, b) => b - a), mid = starts.reduce((n, p) => n + p[1], 0) / starts.length, free = [...starts], out = []; for (const isFront of front) { const want = isFront ? X[0] : X[1] ?? X[0], v = ([x, y]) => Math.abs(x - want) * 3 + Math.abs(y - mid) + 4 * out.filter((o) => Math.abs(o[1] - y) + Math.abs(o[0] - x) <= 1).length + 2 * out.filter((o) => o[1] === y).length, best = free.reduce((a, b) => (v(b) < v(a) - 1e-9 ? b : a)); out.push(best); free.splice(free.indexOf(best), 1); } return out; }
// Everything a mission's fight needs besides your fighters: { board, foes, send, lv }
export function missionFight(G, board, lv, scale = {}) { const make = (k, o) => scaled(G, board.side, k, lv, { ...scale, ...o }); return { board, lv, foes: readBoard(G, board).foes.map((e) => make(e.kind, { x: e.x, y: e.y })), send: [...board.send].map((c) => make(G.letters[c])) }; }
export const heldAt = (f, x, y) => f.captives.find((c) => c.state === 'held' && c.x === x && c.y === y);
export const campAt = (f, x, y) => f.camps.find((c) => c.up && c.x === x && c.y === y);

// ---------------------------------------------------------------- moving
// Every square a unit can end on: a map from "x,y" to how it got there. You walk through friends, never through enemies. Someone who holds their
// ground has only their own square until they are hurt. An enemy never stops on a camp or on a captive, so nobody can block one by standing on it.
export function moves(G, f, u, from = u) {
  const out = new Map([[`${from.x},${from.y}`, { x: from.x, y: from.y, n: 0, by: null }]]), q = [out.get(`${from.x},${from.y}`)];
  const who = new Map(f.units.filter((o) => o.alive && o.id !== u.id).map((o) => [`${o.x},${o.y}`, o]));
  const far = u.hold && !u.woke && !u.runs ? 0 : u.move;
  for (let i = 0; i < q.length; i++) {
    const c = q[i]; if (c.n >= far) continue;
    for (const [dx, dy] of DIRS) {
      const x = c.x + dx, y = c.y + dy, k = `${x},${y}`;
      if (!inside(f, x, y) || blocked(f, x, y) || out.has(k)) continue;
      const o = who.get(k); if (o && o.side !== u.side) continue;
      const n = { x, y, n: c.n + 1, by: c, held: !!o || (u.side === 1 && !!(campAt(f, x, y) || heldAt(f, x, y))) }; out.set(k, n); q.push(n);
    }
  }
  for (const [k, v] of out) if (v.held) out.delete(k);
  return out;
}
export function pathTo(m) { const out = []; for (let c = m; c; c = c.by) out.unshift([c.x, c.y]); return out; }
// The square on the shortest walk to a target as far as this unit gets this turn. Friends in the way are walked around when possible.
function walkToward(G, f, u, goal, can) {
  const far = new Map([[`${goal.x},${goal.y}`, 0]]), q = [[goal.x, goal.y]], who = new Set(alive(f, 1 - u.side).filter((o) => o !== goal).map((o) => `${o.x},${o.y}`));
  for (let i = 0; i < q.length; i++) for (const [dx, dy] of DIRS) { const x = q[i][0] + dx, y = q[i][1] + dy, k = `${x},${y}`; if (!inside(f, x, y) || blocked(f, x, y) || far.has(k) || who.has(k)) continue; far.set(k, far.get(`${q[i][0]},${q[i][1]}`) + 1); q.push([x, y]); }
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
// The castle's own equipment (src/castle/gear.js): flank: % more from the side or behind. wall: weapons do this % less from the front. fresh: % more to
// anyone unhurt. fury: % more for each enemy brought down this fight. riposte: % more when striking back. shove: a basic attack drives them back a square.
// echo: turns sooner the ability is ready. siphon: % of what the ability does comes back as Health. again: once a turn, a kill lets them go again.
// smoke: the first blow aimed at them each turn misses.
// What one blow does, before luck: { amount, crit amount, chances, side }. a: null for the basic attack.
export function blow(G, u, from, t, a = null) {
  const R = G.rules, side = a?.shape === 'leap' ? 'behind' : a?.flat ? 'flat' : sideOf(from, t), magic = a ? !!a.magic : u.magic, area = a && ['arc', 'line', 'blast', 'around'].includes(a.shape);
  let n = (a ? a.hit : u.hit) * might(u, a); const P = u.perks;
  if (side === 'side') n *= R.side; if (side === 'behind') n *= R.behind;
  const plate = t.plate && side === 'front' && !magic && !a?.pierce, thick = t.thick && area;
  if (plate) n *= R.plate; if (thick) n *= R.thick;
  if (!magic && !a?.pierce) n *= 1 - t.armor / 100;
  if (P?.finish && t.hp < t.max / 2) n *= 1 + P.finish / 100; if (P?.slayer && t.boss) n *= 1 + P.slayer / 100; if (t.perks?.tough) n *= 1 - t.perks.tough / 100;
  if (P?.flank && (side === 'side' || side === 'behind')) n *= 1 + P.flank / 100; if (P?.fresh && t.hp === t.max) n *= 1 + P.fresh / 100; if (P?.fury) n *= 1 + (P.fury * (u.felled ?? 0)) / 100; if (t.perks?.wall && side === 'front' && !magic) n *= 1 - t.perks.wall / 100;
  const amount = Math.max(1, Math.round(n));
  return { amount, big: Math.round(n * (R.crit + (P?.critUp ?? 0))), crit: u.crit, dodge: a || side === 'behind' ? 0 : t.dodge, side, plate, thick };
}
// Fast enough to strike them twice in one exchange. Only basic attacks; an ability lands once.
export const twice = (G, u, t) => (u.speed ?? 0) - (t.speed ?? 0) >= G.rules.faster;
export const expected = (b) => ((b.amount * (100 - b.crit) + b.big * b.crit) / 100) * (1 - b.dodge / 100);
const abilityOf = (G, u) => G.abilities[u.ability];
export const isReady = (f, u) => !!u.ability && f.turn >= u.ready;
export const waitFor = (f, u) => Math.max(0, u.ready - f.turn);

// Where a Shadow Step lands: the square behind the target, or the nearest free one to it that still counts as behind.
export function behindOf(G, f, u, t) {
  const [fx, fy] = DIRS[t.f], x = t.x - fx, y = t.y - fy;
  if (!inside(f, x, y) || blocked(f, x, y)) return null;
  const o = at(f, x, y); return o && o.id !== u.id ? null : { x, y };
}
// Every way to aim an ability from a square: [{ at: [x, y], hits: [units], heals: [units], cells: [[x, y]], land }]
export function aims(G, f, u, from) {
  const a = abilityOf(G, u); if (!a) return [];
  const foes = alive(f, 1 - u.side), out = [], me = { ...u, x: from.x, y: from.y }, on = (cells) => foes.filter((t) => cells.some(([x, y]) => t.x === x && t.y === y));
  if (a.shape === 'one') for (const t of foes) { if (dist(from, t) === 1) out.push({ at: [t.x, t.y], hits: [t], heals: [], cells: [[t.x, t.y]] }); }
  if (a.shape === 'leap') for (const t of foes) { const d = dist(from, t), land = d >= a.reach[0] && d <= a.reach[1] && behindOf(G, f, me, t); if (land) out.push({ at: [t.x, t.y], hits: [t], heals: [], cells: [[t.x, t.y]], land: [land.x, land.y] }); }
  if (a.shape === 'arc') for (const [dx, dy] of DIRS) { const x = from.x + dx, y = from.y + dy, cells = [[x, y], [x + dy, y + dx], [x - dy, y - dx]].filter(([p, q]) => inside(f, p, q)); if (inside(f, x, y)) out.push({ at: [x, y], hits: on(cells), heals: [], cells }); }
  if (a.shape === 'line') for (const [dx, dy] of DIRS) { const cells = []; for (let i = 1; i <= a.reach[1]; i++) { const x = from.x + dx * i, y = from.y + dy * i; if (!inside(f, x, y) || blocked(f, x, y)) break; cells.push([x, y]); } if (cells.length) out.push({ at: cells[0], hits: on(cells), heals: [], cells }); }
  if (a.shape === 'blast') for (let y = 0; y < f.size.h; y++) for (let x = 0; x < f.size.w; x++) { const d = Math.abs(x - from.x) + Math.abs(y - from.y); if (d < a.reach[0] || d > a.reach[1]) continue; const cells = []; for (let j = -1; j <= 1; j++) for (let i = -1; i <= 1; i++) if (inside(f, x + i, y + j)) cells.push([x + i, y + j]); out.push({ at: [x, y], hits: on(cells), heals: [], cells }); }
  if (a.shape === 'around') { const cells = []; for (let y = 0; y < f.size.h; y++) for (let x = 0; x < f.size.w; x++) if (Math.abs(x - from.x) + Math.abs(y - from.y) <= a.radius) cells.push([x, y]); out.push({ at: [from.x, from.y], hits: on(cells), heals: alive(f, u.side).map((t) => (t.id === u.id ? me : t)).filter((t) => dist(from, t) <= a.radius), cells }); }
  return out;
}
export const useful = (aim) => aim.hits.length > 0 || aim.heals.some((t) => t.hp < t.max);
const sameAt = (a, b) => a[0] === b[0] && a[1] === b[1];

// ---------------------------------------------------------------- doing
export const veiled = (f, t) => !!t.perks?.smoke && t.smoked !== f.turn;
function strike(G, f, u, t, a, ev, luck, part = 1) {
  const b = blow(G, u, u, t, a); if (part !== 1) { b.amount = Math.max(1, Math.round(b.amount * part)); b.big = Math.round(b.big * part); } const veil = !a && veiled(f, t); if (veil) t.smoked = f.turn; const dodge = veil || (b.dodge > 0 && luck(b.dodge)), crit = !dodge && b.crit > 0 && luck(b.crit), amount = dodge ? 0 : crit ? b.big : b.amount, was = t.hp;
  t.hp = Math.max(0, t.hp - amount); let note = null; const P = t.perks;
  if (!t.hp && P?.rise && !t.risen) { t.risen = true; t.hp = Math.max(1, Math.round((t.max * P.rise) / 100)); note = P.riseBy; } if (!t.hp) { t.alive = false; if (u.perks?.fury) u.felled = (u.felled ?? 0) + 1; }
  if (t.alive && P?.vial && !t.drunk && t.hp < t.max / 2) { t.drunk = true; ev.push({ t: 'aid', u: t.id, n: Math.min(t.max - t.hp, Math.round((t.max * P.vial) / 100)), by: 'Field Vial' }); }
  if (was > t.hp && t.hold) t.woke = true;
  if (crit && u.perks?.fang && u.hp < u.max) ev.push({ t: 'aid', u: u.id, n: Math.min(u.max - u.hp, Math.round(((was - t.hp) * u.perks.fang) / 100)), by: 'Vampiric Fang' }); if (a?.stun && t.alive) t.stun = true;
  return { to: t.id, amount, ...(note ? { note } : {}), dealt: Math.max(0, was - t.hp), crit, dodge, side: b.side, plate: b.plate, thick: b.thick, left: t.hp, down: !t.alive, stun: !!(a?.stun && t.alive) };
}
const nearestFacing = (f, u) => { const l = alive(f, 1 - u.side); if (l.length) { const t = l.reduce((a, b) => (dist(u, b) < dist(u, a) ? b : a)); u.f = facing(u, t); } };
const roll = (f) => (pct) => rand(f) * 100 < pct;
// When a fight is over. Camps: all of them broken. Captain and boss: they fall. Rescue: at least one captive is free, and no enemy and no camp is
// left; lost when every captive is.
// Kills: whoever has beaten `quota` enemies leaves the field, unhurt from then on; won once nobody is left on it and at least one of them left
// that way; lost once fewer enemies are left than the counts still need. From turn `flee` one more enemy a turn runs for the far edge, and is gone.
// On a plain board, and on any map once no enemy and no camp is left: nobody of theirs stands.
// How many enemies your fighters on the field still have to beat between them, in a kill count.
export const owed = (f) => alive(f, 0).reduce((n, u) => n + Math.max(0, f.quota - (u.beat ?? 0)), 0);
export function outcome(f) {
  if (f.mission !== 'kills' && !alive(f, 0).length) return 'lost'; const none = !alive(f, 1).length && !f.camps.some((c) => c.up), M = f.mission;
  if (M === 'kills') { const on = alive(f, 0); return !on.length ? (f.units.some((u) => u.gone && !u.side) ? 'won' : 'lost') : owed(f) > alive(f, 1).length ? 'lost' : null; }
  if (M === 'rescue') return f.captives.every((c) => c.state === 'lost') ? 'lost' : none && f.captives.every((c) => c.state !== 'held') ? 'won' : null;
  if (M === 'camps' && f.camps.every((c) => !c.up)) return 'won'; if ((M === 'captain' || M === 'boss') && !alive(f, 1).some((u) => u.captain)) return 'won';
  return none ? 'won' : null;
}
// A kill count: whoever has made theirs walks off.
function leaving(f, ev) { if (!f.quota) return; for (const e of ev) if (e.t === 'hit' && !e.counted) { e.counted = true; const u = byId(f, e.u); if (!u.side) u.beat = (u.beat ?? 0) + e.hits.filter((h) => h.down).length; } for (const u of f.units) if (!u.side && u.alive && (u.beat ?? 0) >= f.quota) { u.gone = true; u.alive = false; ev.push({ t: 'leave', u: u.id }); } }
function finish(f, ev) {
  leaving(f, ev);
  const over = outcome(f);
  if (over && !f.over) { f.over = over; ev.push({ t: 'over', over }); }
  return ev;
}
function doMove(G, f, u, to, ev, can = moves(G, f, u)) {
  const m = can.get(`${to[0]},${to[1]}`); if (!m) throw new Error(`${u.id} cannot reach ${to}`);
  const path = pathTo(m); if (path.length > 1) { const [p, q] = path.slice(-2); u.f = facing(xy(p), xy(q)); [u.x, u.y] = to; ev.push({ t: 'move', u: u.id, path, f: u.f }); }
}
// ---------------------------------------------------------------- experience
// What is left of it for someone this level against that one.
export function worthIt(G, mine, theirs) { const X = G.xp, d = theirs - mine; return d >= 0 ? Math.min(X.most, 1 + d * X.above) : X.below[Math.min(X.below.length - 1, -d)]; }
// What an exchange with this enemy teaches: for hurting it, or for bringing it down. Whoever a camp sent teaches nothing.
export function lesson(G, u, t, down) { const X = G.xp; if (t.sent || u.lv >= X.cap) return 0; return Math.max(1, Math.round((down ? X.kill * (t.boss ? X.boss : t.captain ? X.captain : 1) : X.hit) * worthIt(G, u.lv, t.lv))); }
function gain(G, u, n, ev, luck) {
  if (u.side || !u.alive || n < 1 || u.lv >= G.xp.cap) return; u.exp += n; u.got ??= { health: 0, power: 0, speed: 0, ap: 0 }; ev.push({ t: 'exp', u: u.id, n, exp: u.exp % 100, lv: u.lv });
  while (u.exp >= 100 && u.lv < G.xp.cap) {
    u.exp -= 100; u.lv++; const L = G.level, odds = u.odds ?? L.by[u.cls], up = Object.fromEntries(['health', 'power', 'speed', 'ap'].map((k) => [k, Math.floor(odds[k] / 100) + (luck(odds[k] % 100) ? 1 : 0)]));
    least(up); u.got = Object.fromEntries(Object.keys(up).map((k) => [k, u.got[k] + up[k]])); const was = { ...u }; grow(G, u, up);
    ev.push({ t: 'level', u: u.id, lv: u.lv, max: u.max, hp: u.hp, up: { health: u.max - was.max, hit: Math.round((u.hit * u.power) / 100) - Math.round((was.hit * was.power) / 100), speed: up.speed, ap: Math.round(up.ap * L.ap * 100) } });
  }
  if (u.lv >= G.xp.cap) u.exp = 0;
}
// a level always raises two things at least *(my call)*
export function least(up) { for (const k of ['power', 'health']) if (Object.values(up).filter(Boolean).length < 2) up[k] ||= 1; return up; }
// so many level gains, put on a fighter's numbers
export function grow(G, u, up) { const L = G.level, h = Math.round(G.classes[u.cls].health * L.health) * up.health; u.max += h; if (u.hp !== undefined) u.hp += h; u.power += L.power * up.power; u.speed += L.speed * up.speed; u.ap = (u.ap ?? 1) + L.ap * up.ap; return u; }
// what one exchange taught one fighter: hits: their own hits in it
function learnt(G, f, u, hits, ev, luck) { if (u.side || !u.alive) return; const by = new Map(); for (const h of hits) { const o = by.get(h.to) ?? { dealt: 0, down: false }; by.set(h.to, { dealt: o.dealt + h.dealt, down: o.down || h.down }); } let n = 0; for (const [id, o] of by) if (o.dealt) n += lesson(G, u, byId(f, id), o.down); gain(G, u, n, ev, luck); }

// ---------------------------------------------------------------- the mission's own squares
// What a camp teaches everyone of yours still standing when it is broken, where the page's table has a pot for it (the castle's): it starts full and every
// fighter the camp sends is paid out of it, and teaches nothing. So waiting for more of them can only cost experience.
export const campWorth = (G, c) => (G.xp.pot ? Math.max(G.xp.pot.least, G.xp.pot.full - G.xp.pot.each * (c.gave ?? 0)) : 0);
// Someone of yours stands on a camp or beside a captive's post: the camp is broken, the captive free. Both teach something.
function claim(G, f, u, ev, luck) {
  if (u.side || !u.alive) return; const c = campAt(f, u.x, u.y), p = heldAt(f, u.x, u.y);
  if (c) { const each = campWorth(G, c); c.up = false; const i = f.camps.indexOf(c); f.due = f.due.filter((d) => d.camp !== i); ev.push({ t: 'camp', u: u.id, i, at: [c.x, c.y], due: f.due.map((d) => [d.x, d.y]), ...(each ? { each } : {}) }); if (each) for (const o of alive(f, 0)) gain(G, o, Math.max(1, Math.round(each * worthIt(G, o.lv, f.lv))), ev, luck); else gain(G, u, Math.max(1, Math.round(G.xp.camp * worthIt(G, u.lv, f.lv))), ev, luck); }
  if (p) { p.state = 'free'; ev.push({ t: 'free', u: u.id, i: f.captives.indexOf(p), at: [p.x, p.y] }); gain(G, u, Math.max(1, Math.round(G.xp.freed * worthIt(G, u.lv, f.lv))), ev, luck); }
}
// Every few turns each camp still up marks a square; whoever it sends steps out there at the end of that turn, after the enemy's moves. Standing on the mark keeps them out.
function markArrivals(f, ev) {
  if (!f.every || f.turn % f.every || !f.arrive.length) return; const room = f.most - alive(f, 1).length; f.due = [];
  f.camps.forEach((c, i) => { if (!c.up || f.due.length >= room) return; const free = f.arrive.filter(([x, y]) => !f.due.some((d) => d.x === x && d.y === y)), [x, y] = free[(f.sent + i * 2) % free.length]; f.due.push({ camp: i, x, y }); f.sent++; });
  if (f.due.length) ev.push({ t: 'mark', at: f.due.map((d) => [d.x, d.y]) });
}
function arrivals(f, ev) {
  const came = []; for (const d of f.due) { const o = at(f, d.x, d.y); if (o || !f.send.length) continue; const n = f.units.filter((u) => u.side).length, k = f.send[n % f.send.length], u = { ...k, id: `e${n + 1}`, side: 1, hp: k.max, x: d.x, y: d.y, alive: true, done: false, ready: 0, stun: false, f: d.x < f.size.w / 2 ? 0 : 2, sent: true }; u.label = `${u.name} ${f.units.filter((q) => q.side && q.name === u.name).length + 1}`; f.units.push(u); came.push({ ...u }); f.camps[d.camp].gave = (f.camps[d.camp].gave ?? 0) + 1; }
  f.due = []; if (came.length) ev.push({ t: 'arrive', units: came });
}
// small heals a blow set off, played after it
function aid(f, ev, late) { for (const e of late) { const t = byId(f, e.u); if (!t.alive || e.n < 1) continue; t.hp = Math.min(t.max, t.hp + e.n); ev.push({ t: 'hit', u: t.id, look: 'heal', f: t.f, note: e.by, hits: [], heals: [{ to: t.id, amount: e.n, left: t.hp }] }); } }
// Everyone a basic attack reaches: the target, and for a boss that sweeps also whoever stands beside them, level with it.
export const swept = (f, u, from, t) => { if (!u.sweep) return [t]; const [dx, dy] = DIRS[facing(from, t)]; return [t, ...alive(f, 1 - u.side).filter((o) => o.id !== t.id && [1, -1].some((k) => o.x === t.x + dy * k && o.y === t.y + dx * k))]; };
// Whoever is hit by a basic attack and still stands hits back with their own, if it reaches that far. An ability is never answered.
export const strikesBack = (u, t, from) => t.alive && u.alive && !t.stun && t.hit > 0 && inReach(t, t, from);
// Driven one square straight back, if that square is free. Nobody huge, and never onto a camp or a cage.
function shove(f, u, t, ev) { if (!t.alive || t.huge) return; const [dx, dy] = DIRS[facing(u, t)], x = t.x + dx, y = t.y + dy; if (!inside(f, x, y) || blocked(f, x, y) || at(f, x, y) || campAt(f, x, y) || heldAt(f, x, y)) return; const from = [t.x, t.y]; t.x = x; t.y = y; ev.push({ t: 'shove', u: t.id, path: [from, [x, y]], f: t.f }); }
// The exchange, in Fire Emblem's order: you, their answer, then a second blow from whichever of the two is fast enough for one.
function doAttack(G, f, u, t, ev, luck) {
  u.f = facing(u, t); const mine = [], theirs = [];
  const go = (from, to, extra, part = 1) => { if (from.perks?.shove && !inReach(from, from, to)) return; if (extra.back && from.perks?.riposte) part *= 1 + from.perks.riposte / 100; const late = [], on = from === u ? swept(f, from, from, to) : [to], hits = on.filter((o) => o.alive).map((o) => strike(G, f, from, o, null, late, luck, part)); (from === u ? mine : theirs).push(...hits); ev.push({ t: 'hit', ...extra, u: from.id, look: from.look, f: from.f, hits, ...(on.length > 1 ? { cells: on.map((o) => [o.x, o.y]) } : {}) }); aid(f, ev, late); if (from.perks?.shove && !hits[0].dodge) shove(f, from, to, ev); };
  go(u, t, {}); if (u.perks?.twin && t.alive) go(u, t, { note: 'Twinned Blade' }, u.perks.twin / 100);
  if (strikesBack(u, t, u)) { t.f = facing(t, u); go(t, u, { back: true, note: 'strikes back' }); }
  if (twice(G, u, t) && u.alive && t.alive) go(u, t, { again: true, note: 'strikes again' });
  else if (twice(G, t, u) && u.alive && strikesBack(u, t, u)) go(t, u, { back: true, again: true, note: 'strikes back again' });
  learnt(G, f, u, mine, ev, luck); learnt(G, f, t, theirs, ev, luck);
}
export const cooldownOf = (G, u) => G.rules.cooldown - (u.perks?.echo ?? 0);
function doAbility(G, f, u, aim, ev, luck) {
  const a = abilityOf(G, u); u.ready = f.turn + cooldownOf(G, u);
  if (aim.land) { const from = [u.x, u.y]; [u.x, u.y] = aim.land; ev.push({ t: 'leap', u: u.id, from, to: aim.land }); }
  if (a.shape !== 'around') u.f = facing(u, xy(aim.at));
  const late = [], hits = aim.hits.map((t) => strike(G, f, u, byId(f, t.id), a, late, luck));
  const heals = a.heal ? aim.heals.map((x) => { const t = byId(f, x.id), n = healOf(u, a, t); t.hp += n; return { to: t.id, amount: n, left: t.hp }; }) : [];
  ev.push({ t: 'hit', u: u.id, look: u.ability, k: u.ability, f: u.f, at: aim.at, cells: aim.cells, hits, heals }); aid(f, ev, late);
  if (u.perks?.siphon && u.alive) aid(f, ev, [{ u: u.id, n: Math.min(u.max - u.hp, Math.round((hits.reduce((n, h) => n + h.dealt, 0) * u.perks.siphon) / 100)), by: 'Siphon Ring' }]);
  learnt(G, f, u, hits, ev, luck); if (heals.some((h) => h.amount > 0) && (u.mended = (u.mended ?? 0) + 1) <= (G.xp.heals ?? Infinity)) gain(G, u, Math.max(1, Math.round(G.xp.heal * worthIt(G, u.lv, f.lv))), ev, luck);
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
  const u = byId(f, o.id), ev = []; doMove(G, f, u, o.to, ev); claim(G, f, u, ev, luck); if (outcome(f)) { u.done = true; return finish(f, ev); }
  if (o.do === 'attack') doAttack(G, f, u, at(f, ...o.at), ev, luck);
  else if (o.do === 'ability') doAbility(G, f, u, aims(G, f, u, u).find((x) => sameAt(x.at, o.at)), ev, luck);
  else nearestFacing(f, u);
  if (o.do === 'ability' && abilityOf(G, u).shape === 'around') nearestFacing(f, u);
  if (o.do === 'ability') claim(G, f, u, ev, luck);
  if (u.perks?.again && u.alive && u.freed !== f.turn && ev.some((e) => e.t === 'hit' && e.u === u.id && e.hits.some((h) => h.down))) { u.freed = f.turn; ev.push({ t: 'again', u: u.id }); return finish(f, ev); }
  u.done = true; if (u.alive) ev.push({ t: 'done', u: u.id, f: u.f });
  return finish(f, ev);
}

// ---------------------------------------------------------------- the enemy
// How an enemy decides, all of it: a Healer mends the most hurt friend it can reach. Otherwise, of everyone it can reach and hit this turn, it goes for
// one it would down; failing that, for the one it would hurt the most, from the best side it can get to. If it can hit nobody it walks toward the nearest:
// they all come at you ("by default they should move towards the player to act", Brian, 2026-12-24), but for the few who hold their ground.
export function plan(G, f, u) {
  const can = moves(G, f, u), foes = alive(f, 1 - u.side); if (!foes.length) return null;
  if (u.mend) {
    let best = null; for (const t of alive(f, u.side)) if (t.max - t.hp >= u.mend / 2) for (const m of can.values()) { const d = t.id === u.id ? 0 : dist(m, t); if (d > 3) continue; const v = (1 - t.hp / t.max) * 1000 - m.n; if (!best || v > best.v) best = { v, m, t }; }
    if (best) return { to: [best.m.x, best.m.y], do: 'mend', target: best.t.id, can };
  }
  if (u.runs) { const goal = { x: f.size.w - 1, y: u.y }, m = [...can.values()].reduce((a, b) => (goal.x - b.x < goal.x - a.x || (b.x === a.x && Math.abs(b.y - u.y) < Math.abs(a.y - u.y)) ? b : a)); return { to: [m.x, m.y], do: 'flee', target: foes[0].id, out: m.x === goal.x, can }; }
  let best = null;
  for (const t of foes) for (const m of can.values()) {
    if (!inReach(u, m, t)) continue; const b = blow(G, u, m, t), all = b.amount * (twice(G, u, t) ? 2 : 1), e = Math.min(t.hp, all * (1 - b.dodge / 100));
    const more = u.sweep ? swept(f, u, m, t).slice(1).reduce((a, o) => a + Math.min(o.hp, blow(G, u, m, o).amount), 0) : 0, v = (b.amount >= t.hp ? 10000 : all >= t.hp ? 5000 : 0) + (e + more) * 100 + (u.reach[1] > 1 ? Math.min(...foes.map((o) => dist(o, m))) : 0) - m.n * 0.1; // an archer keeps its distance when it makes no difference to the hit
    if (!best || v > best.v + 1e-9) best = { v, m, t };
  }
  if (best) return { to: [best.m.x, best.m.y], do: 'attack', target: best.t.id, can };
  const near = foes.reduce((a, b) => (dist(u, b) < dist(u, a) ? b : a)), m = walkToward(G, f, u, near, can);
  return { to: [m.x, m.y], do: 'walk', target: near.id, can };
}
export const enemyOrder = (f) => { const mine = alive(f, 0), d = (u) => Math.min(...mine.map((o) => dist(u, o))); return alive(f, 1).sort((a, b) => d(a) - d(b) || (a.id < b.id ? -1 : 1)); }; // the nearest goes first
// Kills: from turn `flee`, one more of them breaks away each turn, whoever is nearest the road
export const runners = (f) => (f.flee && f.turn >= f.flee ? alive(f, 1).filter((u) => !u.runs).sort((a, b) => b.x - a.x || (a.id < b.id ? -1 : 1)).slice(0, 1).map((u) => u.id) : []);
export function enemyTurn(G, f, luck = roll(f)) {
  const all = []; if (f.over) return all;
  all.push({ t: 'side', side: 1, turn: f.turn }); for (const id of runners(f)) byId(f, id).runs = true;
  for (const id of enemyOrder(f).map((u) => u.id)) {
    const u = byId(f, id), ev = []; if (!u.alive || f.over) continue;
    if (u.stun) { u.stun = false; all.push({ t: 'stunned', u: id }); continue; }
    const p = plan(G, f, u); if (!p) break;
    doMove(G, f, u, p.to, ev, p.can); const t = byId(f, p.target);
    if (p.do === 'attack') doAttack(G, f, u, t, ev, luck);
    else if (p.do === 'mend') { const n = Math.min(t.max - t.hp, Math.round(u.mend * (u.power / 100))); t.hp += n; if (t.id !== u.id) u.f = facing(u, t); ev.push({ t: 'hit', u: id, look: 'heal', f: u.f, hits: [], heals: [{ to: t.id, amount: n, left: t.hp }] }); }
    else if (p.do === 'flee') { if (p.out) { u.alive = false; u.gone = true; ev.push({ t: 'leave', u: id }); } }
    else nearestFacing(f, u);
    if (u.alive) ev.push({ t: 'done', u: id, f: u.f }); all.push(...finish(f, ev));
  }
  if (!f.over) {
    arrivals(f, all); f.turn++; for (const u of f.units) u.done = false;
    if (f.until && f.turn > f.until) f.captives.forEach((c, i) => { if (c.state === 'held') { c.state = 'lost'; all.push({ t: 'lost', i, at: [c.x, c.y] }); } }); finish(f, all);
    if (!f.over && f.turn > G.rules.turnLimit) { f.over = 'lost'; all.push({ t: 'over', over: 'lost', late: true }); }
    if (!f.over) { all.push({ t: 'side', side: 0, turn: f.turn }); markArrivals(f, all); }
  }
  return all;
}
// Every square the enemy could hit next turn, and by whom, as things stand (yours do not move). only: one enemy.
export function threat(G, f, only = null) {
  const out = new Map();
  for (const u of alive(f, 1)) {
    if (u.stun || (only && u.id !== only)) continue; const cells = new Set();
    for (const m of moves(G, f, u).values()) for (let y = Math.max(0, m.y - u.reach[1]); y <= Math.min(f.size.h - 1, m.y + u.reach[1]); y++) for (let x = Math.max(0, m.x - u.reach[1]); x <= Math.min(f.size.w - 1, m.x + u.reach[1]); x++) if (!blocked(f, x, y) && (inReach(u, m, { x, y }) || (u.sweep && Math.abs(x - m.x) === 1 && Math.abs(y - m.y) === 1))) cells.add(`${x},${y}`);
    for (const k of cells) out.set(k, [...(out.get(k) ?? []), u.id]);
  }
  return out;
}
// Who an enemy would go for if the turn ended now.
export function intent(G, f, id) { const u = byId(f, id); if (u.stun) return { do: 'stunned' }; const p = plan(G, f, u); if (!p) return null; const t = byId(f, p.target); return { ...p, blow: p.do === 'attack' ? blow(G, u, xy(p.to), t) : null, twice: p.do === 'attack' && twice(G, u, t), veil: p.do === 'attack' && veiled(f, t) }; }
export const digest = (f) => JSON.stringify([f.turn, f.over, f.rng, f.units.map((u) => [u.id, u.x, u.y, u.hp, u.f, u.ready, u.done, u.stun, u.lv, u.exp ?? 0]), f.camps.map((c) => c.up), f.captives.map((c) => c.state), f.due]);
