// Automatic players for the 3D fight, for measuring it and for ?auto. quick: the best-looking turn, by simple sums. think: the ten best-looking turns
// each played on for a while in a copy, and the one that leaves the squad best off.
import { FIGHT as F } from './data.js';
import { aimed, aims, alive, advance, at, blessOf, clone, cost, dist, face, foldOf, foeTurn, forecast, healOf, key, move, near, order, reach, run, shieldOf, unit, use, end } from './rules.js';

const hitsFor = (f) => (1 - f.dodge) * (f.each * (1 - f.pc) + f.crit * f.pc) * f.n;
const weight = (v) => (v.boss ? 5 : v.kind === 'toller' ? 1.7 : 1);
// what one use is worth, with `left` as each enemy's Health by now
function gain(S, u, id, a, p, left) {
  const k = F.skills[id]; let q = 0;
  a.tos.forEach((uid, i) => { const v = unit(S, uid), hp = left.get(uid) ?? v.hp; if (hp <= 0) return; const e = Math.min(hp, hitsFor(forecast(u, v, k.shape === 'leap' ? { ...k, leap: true } : k, p, foldOf(k, i)))); let w = (10 * e) / v.max + (e >= hp - 1 ? 5 : 0); if (k.shape === 'blast') w *= v.init > k.after ? 0.9 : 0.35; if (k.push) w += 1.6; q += w * weight(v); });
  if (id === 'nova') for (const x of a.pals) { const v = unit(S, x); q += (9 * Math.min(v.max - v.hp, healOf(u))) / v.max; }
  if (id === 'aegis') { const v = unit(S, a.pals[0]), n = shieldOf(u) - v.shield, d = Math.min(...alive(S, 'foe').map((f) => dist(f, v === u ? p : v)), 99); q += d < 6 && n > 0 ? (8 * n) / v.max : 0; }
  if (id === 'bless') { const v = unit(S, a.pals[0]); q += v === u || v.bless > 0 ? 0 : (F.skills.bless.uses * blessOf(u) * (F.classes[v.cls].front || v.cls === 'hunter' ? 3.4 : 2.6)) / 100; }
  if (id === 'fast') { const n = alive(S, 'foe').filter((f) => dist(f, p) < 5.5).length; q += Math.min(4, n) * 1.7; }
  return q;
}
// the goal's own pull: a cage or a burning gate still to be stood on
function pull(S) { const t = [...S.gates.filter((g) => g.open && !(at(S, g.x, g.y)?.side === 'hero')), ...S.cages.filter((c) => c.state === 'held')]; return t.map((g) => { const m = reach(S, { x: g.x, y: g.y, side: 'none', uid: -1 }, 40, 1, F.diag); m.set(key(g.x, g.y), { c: 0 }); return m; }); }
// an enemy that this very turn may bring low enough counts as a target for Finish
function ahead(S, u, id, p) { if (!F.skills[id].wounded) return aims(S, u, id, p); S.soon = true; const l = aims(S, u, id, p); delete S.soon; return l; }
export function options(S, cap, wide = 99) {
  const u = unit(S, S.actor), C = F.classes[u.cls], foes = alive(S, 'foe'), go = reach(S, u, cap), spots = [{ x: u.x, y: u.y, c: 0 }, ...go.values()], out = [], goals = pull(S), boss = foes.find((f) => f.boss), me = u.hp / u.max;
  for (const p of spots) {
    const uses = [], left = new Map(); let ap = cap - p.c, q = -p.c * 0.012; const last = {};
    const list = []; for (const id of u.skills) if (cost(u, id) <= ap && !(id === 'fast' && u.fast)) for (const a of ahead(S, u, id, p)) list.push({ id, a, c: cost(u, id), once: ['fast', 'aegis', 'bless', 'nova', 'flamestrike'].includes(id) });
    for (let n = 0; n < 7; n++) { let b = null; for (const o of list) { if (o.c > ap + 1e-6 || (o.once && last[o.id])) continue; const wo = F.skills[o.id].wounded; if (wo) { const v = unit(S, o.a.tos[0]); if ((left.get(v.uid) ?? v.hp) >= v.max * wo) continue; } const g = gain(S, u, o.id, o.a, p, left); if (g > 0.25 && (!b || g / o.c > b.g / b.o.c)) b = { g, o }; } if (!b) break; const { o } = b; uses.push(['s', o.id, ...o.a.aim]); last[o.id] = 1; ap -= o.c; q += b.g; const k = F.skills[o.id]; o.a.tos.forEach((x, i) => { const v = unit(S, x), hp = left.get(x) ?? v.hp, e = hitsFor(forecast(u, v, k.shape === 'leap' ? { ...k, leap: true } : k, p, foldOf(k, i))); if (k.back && e >= hp) ap += k.back; left.set(x, hp - e); }); if (k.shape === 'leap') break; }
    let danger = 0; for (const f of foes) if ((left.get(f.uid) ?? f.hp) > 0) danger += Math.max(0, 6.5 - dist(p, f)); q -= danger * (C.front ? 0.05 : 0.22) * (me < 0.4 ? 2 : 1);
    if (!uses.length) { const d = Math.min(...foes.map((f) => dist(p, f)), 30); q -= foes.length ? 0.35 * Math.max(0, d - (C.front ? 1 : 4)) : 0; }
    for (const g of goals) { const d = g.get(key(p.x, p.y))?.c ?? 30; q += d < 0.1 ? 13 : Math.max(0, 9 - d) * (S.job === 'camps' ? 0.32 : 0.28); } if (boss) q -= 0.25 * dist(p, boss);
    out.push({ p, uses, q, spend: cap - ap });
  }
  return out.sort((a, b) => b.q - a.q).slice(0, wide);
}
const TAKE = 1.55;
// one turn, order by order. Each order goes through give(), so a page can show them one at a time. Returns the list
export function playPlan(S, o, give = (x) => order(S, x)) {
  const u = unit(S, S.actor); if (o.p.c > 0) give(['m', o.p.x, o.p.y]);
  for (const x of o.uses) { if (S.over || S.actor !== u.uid) return; if (cost(u, x[1]) > S.ap + 1e-6 || !aimed(S, u, x[1], x[2], x[3])?.tos.concat(aimed(S, u, x[1], x[2], x[3])?.pals ?? []).length) continue; give(x); }
}
function finishTurn(S, give) { if (S.over || !S.actor) return; const u = unit(S, S.actor), f = alive(S, 'foe').sort((a, b) => dist(u, a) - dist(u, b))[0]; if (f) give(['f', f.x, f.y]); give(['e']); }
const best = (S, wide) => { const h = S.ap >= F.line.half + 5 ? options(S, S.ap - F.line.half, wide)[0] : null, a = options(S, S.ap, wide)[0]; return h && a.q < h.q * TAKE + 1 ? h : a; };
export function quick(S, give = (x) => order(S, x)) { for (let i = 0; i < 3 && !S.over && S.actor; i++) { const o = best(S); if (!o.uses.length && (i || o.p.c < 1)) break; playPlan(S, o, give); if (S.ap < 15 || (S.ap >= 50 && S.ap < 65)) break; } finishTurn(S, give); }
export function worth(S) { let v = 0; for (const u of S.units) { if (u.side === 'hero') v += u.hp > 0 ? 9 + 9 * (u.hp / u.max) + (3 * Math.min(u.shield, u.max)) / u.max : 0; else if (u.hp > 0) v -= (4 + 4 * (u.hp / u.max)) * weight(u); } v += S.beaten * 0.8; for (const g of S.gates) if (!g.open) v += 12; for (const c of S.cages) v += c.state === 'free' ? 10 : c.state === 'lost' ? -10 : 0; if (S.over === 'won') v += 40; if (S.over === 'lost') v -= 80; return v; }
export function think(S0, give, wide = 5, far = 90) {
  const l = [...options(S0, S0.ap, wide), ...(S0.ap >= 60 ? options(S0, S0.ap - F.line.half, wide) : [])]; let b = null;
  for (const o of l) { const S = clone(S0); playPlan(S, o); finishTurn(S, (x) => order(S, x)); const stop = S.clock + far; let g = 0; while (!S.over && S.clock < stop && g++ < 30) { const a = advance(S); if (!a || S.over || S.clock >= stop) break; if (a.side === 'hero') { const q = options(S, S.ap >= 60 ? 50 : S.ap, 1)[0]; playPlan(S, q); finishTurn(S, (x) => order(S, x)); } else foeTurn(S); } const v = worth(S) + 0.03 * o.q; if (!b || v > b.v) b = { v, o }; }
  playPlan(S0, b.o, give); finishTurn(S0, give);
}
export const PLAYERS = { quick, think: (S, give = (x) => order(S, x)) => think(S, give) };
// a whole fight. Returns the orders given
export function playFight(S, bot = 'quick', cap = 160) { const orders = []; let g = 0; while (g++ < cap && run(S)) PLAYERS[bot](S, (o) => { orders.push(o); return order(S, o); }); if (!S.over) S.over = 'lost'; return orders; }
