// Two scripted players. nearest: walks each fighter to the nearest enemy and hits it, position ignored. planner: tries every order for every
// fighter, plays the enemy's answer in its head, and takes the best. Neither knows how the dice will fall.
import { moves, aims, useful, act, enemyTurn, alive, dist, blow, expected, inReach, isReady, clone, at, twice } from './sim.js';

const never = () => false;                                  // in the planner's head nobody crits or dodges
export function orders(G, f, u) {                            // every legal order for one fighter
  const out = [], foes = alive(f, 1);
  for (const m of moves(G, f, u).values()) {
    const to = [m.x, m.y]; out.push({ id: u.id, to, do: 'wait', n: m.n });
    for (const t of foes) if (inReach(u, m, t)) out.push({ id: u.id, to, do: 'attack', at: [t.x, t.y], n: m.n });
    if (isReady(f, u)) for (const a of aims(G, f, u, m)) if (useful(a)) out.push({ id: u.id, to, do: 'ability', at: a.at, n: m.n, who: a.hits.map((t) => t.id).join() + a.heals.map((t) => t.id).join() });
  }
  return out;
}
// the same people hit from many squares: the few nearest squares are enough to choose from
function fewer(all, keep = 4) { const n = {}; return [...all].sort((a, b) => a.n - b.n).filter((o) => !o.who || (n[o.who] = (n[o.who] ?? 0) + 1) <= keep);
}
const posts = (f) => [...(f.mission === 'rescue' ? f.captives.filter((c) => c.state === 'held') : []), ...f.camps.filter((c) => c.up)];
function towards(G, f, u) { const l = posts(f), t = l.reduce((a, b) => (dist(u, b) < dist(u, a) ? b : a), l[0]); return orders(G, f, u).filter((o) => o.do === 'wait').sort((a, b) => dist({ x: a.to[0], y: a.to[1] }, t) - dist({ x: b.to[0], y: b.to[1] }, t))[0]; }
export function nearest(G, f) {
  const mine = alive(f, 0).filter((u) => !u.done); if (!mine.length) return null;
  const u = mine[0], foes = alive(f, 1); if (!foes.length) return towards(G, f, u); const t = foes.reduce((a, b) => (dist(u, b) < dist(u, a) ? b : a)), all = orders(G, f, u), hits = (o) => o.at && (o.do === 'attack' ? o.at[0] === t.x && o.at[1] === t.y : aims(G, f, u, { x: o.to[0], y: o.to[1] }).find((a) => a.at[0] === o.at[0] && a.at[1] === o.at[1]).hits.includes(t));
  const first = (l) => l.sort((a, b) => a.n - b.n)[0];
  return first(all.filter((o) => o.do === 'ability' && hits(o))) ?? first(all.filter((o) => o.do === 'attack' && hits(o))) ?? all.filter((o) => o.do === 'wait').sort((a, b) => dist({ x: a.to[0], y: a.to[1] }, t) - dist({ x: b.to[0], y: b.to[1] }, t))[0];
}

// How good a position is for the player: enemy health taken off, enemies down, fighters up and healthy, who can be hit next.
const worth = (u) => (u.hit * u.power) / 100 + (u.mend ? 18 : 0);
export function value(G, f) {
  let v = 0;
  for (const u of f.units) {
    const w = 0.5 + worth(u) / 30;
    if (u.side) { if (u.gone) v -= 40; else if (!u.alive) v += 60 * w + u.max * w * 0.9; else v += (u.max - u.hp) * w * 0.9; }
    else if (u.gone) v += 150; else if (!u.alive) v -= 130; else v -= (u.max - u.hp) * (0.6 + 0.5 * (1 - u.hp / u.max));
  }
  const foes = alive(f, 1), mine = alive(f, 0); // no hurry is still a hurry: closing in counts a little
  if (foes.length) for (const u of mine) v -= Math.min(...foes.map((t) => dist(u, t))) * 0.8;
  // the mission: camps to stand on, captives to reach, a captain to bring down
  const M = f.mission, near = (p) => Math.min(...mine.map((u) => dist(u, p)));
  if (M && mine.length) {
    for (const c of f.camps) v += c.up ? -near(c) * (M === 'camps' ? 3 : 1) : M === 'camps' ? 130 : 70;
    for (const c of f.captives) v += c.state === 'held' ? -near(c) * 7 : c.state === 'free' ? 260 : -120;
    if (M === 'captain' || M === 'boss') for (const t of f.units) if (t.captain) v += t.alive ? (t.max - t.hp) * 0.8 - near(t) * 3 : 400;
    if (f.quota) for (const u of f.units) if (!u.side) v += 45 * Math.min(f.quota, u.beat ?? 0);
    for (const u of mine) if (f.due.some((d) => d.x === u.x && d.y === u.y)) v += 25;
  }
  for (const u of mine) v += ((u.lv ?? 1) * 100 + (u.exp ?? 0)) * 0.25;
  return v;
}
// look: how many of the best-looking orders get the enemy's answer played out. blind: does not see which side a hit comes from.
// only: orders this player would never consider are left out (a player who holds back: src/castle/bots.js).
export function planner(G, f, { look = 10, blind = false, only = null } = {}) {
  const mine = alive(f, 0).filter((u) => !u.done); if (!mine.length) return null;
  const B = blind ? { ...G, rules: { ...G.rules, side: 1, behind: 1 } } : G, tries = [];
  for (const u of mine) for (const o of fewer(only ? orders(G, f, u).filter(only) : orders(G, f, u))) {
    const c = clone(f), was = alive(c, 1).map((t) => [t, t.hp]); act(B, c, o, never);
    let v = value(B, c);
    if (o.do === 'attack') { const t = at(f, ...o.at), b = blow(B, u, { x: o.to[0], y: o.to[1] }, t); v += (expected(b) - b.amount) * 1.2 * (twice(G, u, t) ? 2 : 1); }
    if (o.do === 'ability') v -= 6; // an ability spent for nothing much is a waste
    tries.push({ o, c, v, was });
  }
  tries.sort((a, b) => b.v - a.v);
  if (!tries.length) return null; if (!look) return tries[0].o;
  // the best few of each fighter, judged by where the enemy leaves everyone
  const seen = {}, short = tries.filter((t) => (seen[t.o.id] = (seen[t.o.id] ?? 0) + 1) <= look);
  for (const id of new Set(mine.map((u) => u.id))) short.push(...tries.filter((t) => t.o.id === id && t.o.do === 'wait').slice(0, 4));
  let best = null;
  for (const t of short) { if (!t.c.over) enemyTurn(B, t.c, never); const v = value(B, t.c) + t.v * 0.35 + (t.c.over === 'won' ? 500 : t.c.over === 'lost' ? -500 : 0); if (!best || v > best.v) best = { v, o: t.o }; }
  return best.o;
}
// greedy: takes the best order it can see and never thinks about the enemy's answer. A player who knows the rules and does not look ahead.
export const greedy = (G, f) => planner(G, f, { look: 0 });
export const BOTS = { nearest, greedy, planner, blind: (G, f) => planner(G, f, { blind: true }) };
