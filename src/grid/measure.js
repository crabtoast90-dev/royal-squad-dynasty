// Plays whole grid fights with the scripted players and counts what the warning signs need. Used by npm run grid and the check.
import { shuffle } from '../dynasty/rng.js';
import { fighter, newFight, readBoard, missionFight, lineUp, act, enemyTurn, alive, byId, isReady, blow, aims, useful } from './sim.js';
import { BOTS, orders } from './bots.js';
import { GRID_UI, mission } from './data.js';

export function playBoard(G, board, bot, seed, squad = board.squad, foes) {
  const spots = shuffle({ rng: seed * 77 + 1 }, readBoard(G, board).starts), f = newFight(G, { board, seed, foes, mine: squad.map((u, i) => ({ ...(typeof u === 'string' ? fighter(G, u) : u), x: spots[i][0], y: spots[i][1] })) });
  return finish(G, f, bot);
}
// One mission with plain fighters of one level against an enemy scaled by `by` (100: as written).
export const SQUAD = ['warrior', 'rogue', 'mage', 'priest', 'hunter', 'paladin'], FRONT = ['warrior', 'rogue', 'paladin'];
export function playMission(G, id, side, bot, seed, { lv = 3, foeLv = lv, by = 100, hit = by } = {}) {
  const board = mission(G, id, side, seed, seed % 4 > 1), spots = lineUp(readBoard(G, board).starts, SQUAD.slice(0, board.bring).map((c) => FRONT.includes(c)));
  const f = newFight(G, { ...missionFight(G, board, foeLv, { by, hit }), seed, mine: SQUAD.slice(0, board.bring).map((c, i) => fighter(G, c, { lv, x: spots[i][0], y: spots[i][1] })) });
  return finish(G, f, bot);
}
export function finish(G, f, bot) {
  const m = { orders: 0, hits: 0, side: 0, behind: 0, dealt: 0, bonus: 0, fresh: 0, freshUsed: 0, ready: 0, used: 0, acts: 0, both: 0, better: 0, back: 0, backDowns: 0, downs: 0, twice: 0, twiceOn: 0, sent: 0, walked: 0 }, waiting = {};
  while (!f.over) {
    const o = BOTS[bot](G, f), u = byId(f, o.id), can = isReady(f, u), all = orders(G, f, u), hasAb = can && all.some((x) => x.do === 'ability');
    if (hasAb) { m.ready++; if (o.do === 'ability') m.used++; if (!waiting[u.id]) { m.fresh++; if (o.do === 'ability') m.freshUsed++; } waiting[u.id] = o.do !== 'ability'; }
    const ev = act(G, f, o); m.orders++; count(G, m, ev.filter((e) => !byId(f, e.u)?.side)); tally(m, f, ev);
    if (!f.over && !alive(f, 0).some((x) => !x.done)) { const e = enemyTurn(G, f); tally(m, f, e); m.acts += e.filter((x) => x.t === 'hit').length + e.filter((x) => x.t === 'move').length * 0.35; }
  }
  m.sent = f.units.filter((u) => u.sent).length; const mine = f.units.filter((u) => !u.side), gains = mine.map((u) => u.got ? Object.values(u.got).reduce((a, b) => a + b, 0) : 0);
  return { won: f.over === 'won', levels: f.units.filter((u) => !u.side).map((u) => u.lv), gains, left: alive(f, 1).length, turns: Math.min(f.turn, G.rules.turnLimit), up: alive(f, 0).length, minutes: (GRID_UI.setup + m.orders * GRID_UI.order + (m.orders + m.acts) * GRID_UI.act) / 60, ...m, f };
}
// what striking back does for the player: damage and downs
function tally(m, f, ev) { for (const e of ev) if (e.t === 'hit' && e.again) m[byId(f, e.u).side ? 'twiceOn' : 'twice']++; for (const e of ev) if (e.t === 'hit' && !byId(f, e.u).side) for (const h of e.hits) { if (h.down) m.downs++; if (e.back) { m.back += h.dealt; if (h.down) m.backDowns++; } } }
function count(G, m, ev) { for (const e of ev) if (e.t === 'hit') for (const h of e.hits) { m.hits++; m.dealt += h.dealt; if (h.side === 'side' || h.side === 'behind') { m[h.side]++; m.bonus += h.dealt * (1 - 1 / G.rules[h.side]); } } }
export function many(G, board, bot, n, squad, foes) {
  const l = Array.from({ length: n }, (_, i) => playBoard(G, board, bot, i + 1, squad, foes)), sum = (k) => l.reduce((a, x) => a + x[k], 0), p = (a, b) => (b ? Math.round((100 * a) / b) : 0);
  return { win: p(sum('won'), n), turns: sum('turns') / n, orders: sum('orders') / n, up: sum('up') / n, minutes: sum('minutes') / n, side: p(sum('side'), sum('hits')), behind: p(sum('behind'), sum('hits')), bonus: p(sum('bonus'), sum('dealt')), fresh: p(sum('freshUsed'), sum('fresh')), used: p(sum('used'), sum('ready')), back: p(sum('back'), sum('dealt') + sum('back')), backDowns: p(sum('backDowns'), sum('downs')) };
}
