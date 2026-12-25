// The scripted players of the castle campaign's fights, and where a squad starts on the board.
import { readBoard, act, enemyTurn, alive, lineUp } from '../grid/sim.js';
import { planner, greedy, nearest } from '../grid/bots.js';
import * as S from './sim.js';
import { chance } from './odds.js';

// front fighters one column nearer the enemy, the rest behind them
export function spots(D, s, ids, board) { const starts = readBoard(S.G, board).starts, at = lineUp(starts, ids.map((id) => D.content.DISCIPLINES[S.byId(s, id).discipline].row === 'F')); return ids.map((id, i) => ({ id, spot: at[i] })); }
// Backs up and waits: never leaves its own side of the field, and hits whatever comes to it. turns: until then; after it plays as Greedy does.
export const waiter = (turns) => (G, f) => { const line = 4, own = (o) => o.to[0] <= line; return f.turn > turns ? greedy(G, f) : planner(G, f, { look: 0, only: own }) ?? greedy(G, f); };
export const PLAY = { planner, greedy, nearest, wait4: waiter(4), waits: waiter(99) };
export function playOn(f, bot = 'greedy') {
  const orders = []; while (!f.over) { const o = PLAY[bot](S.G, f); orders.push({ id: o.id, to: o.to, do: o.do, ...(o.at ? { at: o.at } : {}) }); act(S.G, f, o); if (!f.over && !alive(f, 0).some((u) => !u.done)) enemyTurn(S.G, f); } return orders;
}
export function playFight(D, s, bot = 'greedy') { const F = S.fightSetup(D, s), plan = spots(D, s, F.ids, F.board); return S.settle(D, s, plan, playOn(S.begin(D, s, plan), bot)); }

// ---------------------------------------------------------------- the ones who run the castle
// manage(D, s, how, give): everything one of them would decide today, each passed to give(order). Nothing here is known only to a script: it reads
// what the page shows. squad: 'spare' (the weakest four who should still win), 'best' (always the four strongest at home), 'same' (always the same four).
export const STYLES = {
  sensible: { squad: 'spare', keep: true }, strongest: { squad: 'best', keep: true }, same: { squad: 'same', keep: true }, bare: { squad: 'spare', keep: false }, field: { squad: 'spare', keep: true, field: true }, idle: { squad: null, keep: false },
};
const rank = (D, s, l) => [...l].sort((a, b) => S.rate(D, s, b) - S.rate(D, s, a) || (a.id < b.id ? -1 : 1));
export function chooseSquad(D, s, m, how) {
  const by = S.strengthOf(D, m.opens, m.hard, m.job), odds = (l) => chance(D, s, l, m.job, m.enemy, by), all = rank(D, s, S.fighters(s)), free = all.filter((p) => S.isFree(D, s, p)), late = S.leaveBy(D, s, m) <= 2;
  if (how === 'same') { const four = (s.four ??= all.slice(0, 4).map((p) => p.id)); const l = free.filter((p) => four.includes(p.id)); return l.length === 4 || (late && l.length > 1) ? l.map((p) => p.id) : null; }
  if (free.length < 3) return null; let l = free.slice(0, 4); if (how === 'best') return l.map((p) => p.id);
  if (odds(l) < 0.7 && !late) return null; if (odds(l) < 0.3) return null;                    // wait for somebody better to come home, or let it go
  for (let k = 0; k < free.length - 4; k++) { const n = free.slice(k + 1, k + 5); if (odds(n) >= 0.86) l = n; else break; } return l.map((p) => p.id);
}
export function manage(D, s, style, give) {
  const H = STYLES[style], K = D.castle;
  if (H.field) for (const m of s.missions.filter((x) => x.state === 'open')) for (const q of S.inField(D, s, m)) { // straight on, when enough of them are still well
    const ids = S.able(D, s, q).filter((id) => S.leftOf(D, s, q, id) >= 0.4), l = ids.map((id) => S.byId(s, id)), left = ids.reduce((a, id) => a + S.leftOf(D, s, q, id), 0) / ids.length;
    if (m.state === 'open' && ids.length > 2 && chance(D, s, l, m.job, m.enemy, S.strengthOf(D, m.opens, m.hard, m.job), left) >= 0.6) give({ do: 'onward', q: q.n, m: m.n, ids });
  }
  if (H.squad) for (const m of s.missions.filter((x) => x.state === 'open').sort((a, b) => K.hard[b.hard].by - K.hard[a.hard].by)) { const ids = chooseSquad(D, s, m, H.squad); if (ids) give({ do: 'send', m: m.n, ids }); }
  if (!H.keep) return;
  for (const p of S.fighters(s)) while (p.due > 0 && S.whereIs(D, s, p).at !== 'away') { S.honourOf(D, s, p); give({ do: 'honour', id: p.id, i: 0 }); }
  for (const g of [...s.stash]) { const p = rank(D, s, S.fighters(s)).find((x) => S.whereIs(D, s, x).at !== 'away' && x.gear.length < 2 && !x.gear.some((y) => y.id === g.id)); if (p) give({ do: 'give', n: g.n, id: p.id }); }
  if (!s.work) { const f = ['barracks', 'infirmary', 'table'].find((x) => !s.built[x]); if (f && s.gold >= K.works[f].cost) give({ do: 'build', at: f }); }
  const saving = ['barracks', 'infirmary'].some((x) => !s.built[x]) && !s.work;
  if (!saving && s.forge.length < S.anvils(D, s)) { const k = S.forgeable(D, s).filter((x) => S.pieceCost(D, x) <= s.gold).sort((a, b) => S.pieceCost(D, b) - S.pieceCost(D, a) || (a < b ? -1 : 1))[s.day % 2]; if (k) give({ do: 'forge', piece: k }); }
  for (const p of rank(D, s, S.fighters(s)).filter((x) => S.whereIs(D, s, x).at === 'home')) { if (s.train.length >= S.places(D, s)) break; const left = K.calendar.days - s.day, k = Object.keys(K.training.drills).filter((d) => !S.drillNo(D, s, p, d) && S.drillDays(D, p, d) < left).sort((a, b) => (a === 'spar' ? -9 : p.done[a] ?? 0) - (b === 'spar' ? -9 : p.done[b] ?? 0))[0]; if (k) give({ do: 'train', id: p.id, drill: k }); }
}
export function standFinal(D, s, style = 'sensible') { const l = rank(D, s, S.defenders(D, s)).map((p) => p.id); return style === 'sensible' || style === 'bare' ? { do: 'defend', lord: [0, 1, 2, 5].map((i) => l[i]).filter(Boolean), gate: [3, 4, 6, 7].map((i) => l[i]).filter(Boolean) } : { do: 'defend', lord: l.slice(0, 4), gate: l.slice(4, 8) }; }
// a whole campaign. watch(s): called every day; on(order), report(rep)
export function playCampaign(D, seed, style = 'sensible', { fight = 'greedy', watch, on, report, final, before } = {}) {
  const s = S.newCampaign(D, seed), give = (o) => { const no = S.order(D, s, o); if (no) throw new Error(`${style}, day ${s.day}: ${o.do}: ${no}`); on?.(o, s); };
  while (!s.over) { if (s.fight) { before?.(s); const r = playFight(D, s, fight); report?.(r, s); continue; } if (s.final) { final?.(s); const o = standFinal(D, s, style); if (!o.lord.length || !o.gate.length) { s.over = { won: false, why: 'nobody' }; break; } give(o); continue; } manage(D, s, style, give); watch?.(s); S.tick(D, s); }
  return s;
}
