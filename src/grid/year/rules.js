// The join between the live era's rules (src/dynasty/) and the grid fight: what a person is on the board, the enemy of the year, what a growth
// moment gives when there is one ability and nothing to unlock, and the fight itself. Pure. The live rules call these only when the data carries
// `grid`, which only the grid era's page (and its checks) puts there.
//   A plan is the squad as data: [{ id, at, order, spot: [x, y] }], and on its first entry `orders`: every order the player gave, in order.
//   battle() plays those orders again from the start, so the same plan is always the same fight.
import { shuffle, pick, randInt } from '../../dynasty/rng.js';
import { byId, bond, stat as statOf } from '../../dynasty/people.js';
import { fighterStats, PLACES } from '../../dynasty/kit.js';
import { strength as pieceBy } from '../../dynasty/gear.js';
import { lineupBlockers } from '../../dynasty/sim.js';
import { newFight, act, enemyTurn, alive, digest, fighter, foe, readBoard, replay } from '../sim.js';
import { abilityText } from '../data.js';
import { planner, greedy, nearest } from '../bots.js';
import { ERA_GRID, YEAR_GRID as G, BOSS } from './data.js';

const abilityOf = (p) => G.classes[p.discipline].ability, signs = (data, p) => (p.signs ?? []).map((x) => data.combat.signs[x]);
// How much stronger than its line their ability is: Gift, a Focus, what growth moments and mastery added.
function aid(data, p) {
  const K = data.real.stats, over = giftOf(data, p) - K.par, focus = [...signs(data, p).map((x) => x.stats?.gift ?? 0), ...(p.gear ?? []).map((g) => (data.combat.gear[g.id].stats?.gift ?? 0) * pieceBy(data, g))].reduce((a, x) => a + x, 0);
  // Titan's Blood, Prodigy and the like raise Power already: only what is about the gift alone counts here
  const both = signs(data, p).reduce((a, x) => a + (x.stats?.power ? x.stats.gift ?? 0 : 0), 0);
  return Math.max(0.6, 1 + data.tune.gift * over + p.unique + focus - both + (p.ranks.gift ?? 0) * data.tune.rank + (p.traits.includes('gifttouched') ? data.real.traits.gifttouched : 0) + (p.honed?.length ? data.combat.rules.honed / 100 : 0));
}
const giftOf = (data, p) => statOf(data, p, 'gift');

// ---------------------------------------------------------------- a person on the board
export function unit(data, p, s, allies = []) {
  const f = fighterStats(data, p, s, allies), c = G.classes[p.discipline], perks = {}, add = (k, v, by) => { perks[k] = (perks[k] ?? 0) + v; if (by) perks.riseBy = by; };
  for (const x of signs(data, p)) for (const [k, v] of Object.entries(x.perks ?? {})) add(k, v);
  let move = c.move + ((p.signs ?? []).includes('quick') ? 1 : 0), guard = 0;
  for (const g of p.gear ?? []) { const W = data.combat.gear[g.id], by = pieceBy(data, g); move += W.move ?? 0; guard += (W.guard ?? 0) * by;
    if (g.id === 'vial') add('vial', W.fight.vial * by); if (g.id === 'fang') add('fang', W.fight.fang * by); if (g.id === 'twinned') add('twin', W.fight.twinned * by); if (g.id === 'axe') add('finish', W.fight.finish * by); if (g.id === 'phoenix') add('rise', W.fight.phoenix * by, 'Phoenix Feather'); }
  if (p.traits.includes('giantslayer')) add('slayer', 25);
  if (p.traits.includes('laststanding') && !perks.rise) add('rise', 0.1, 'Last standing');
  return fighter(G, p.discipline, { name: p.name, ref: p.id, max: Math.round(f.health * data.tune.health + guard), power: Math.round(f.power / data.tune.power), ap: f.ap, crit: Math.min(75, f.crit), dodge: Math.min(60, f.dodge), armor: Math.min(60, f.armor), move, ...(Object.keys(perks).length ? { perks } : {}) });
}
// The Rating: how they compare with a plain fighter of their class, whatever the class. 88 is plain.
function strength(data, p, s) {
  const u = unit(data, p, null), c = G.classes[p.discipline], lasts = (q) => q.max / (1 - q.armor / 100) / (1 - (q.dodge * 0.8) / 100), hits = (q) => (q.power / 100) * (0.65 + 0.35 * (q.ap ?? 1)) * (1 + q.crit * 0.005);
  const extra = [...signs(data, p), ...(p.gear ?? []).map((g) => ({ worth: (data.combat.gear[g.id].worth ?? 0) * pieceBy(data, g) }))].reduce((a, x) => a + (x.worth ?? 0), 0) + 0.03 * p.traits.filter((t) => ['giantslayer', 'laststanding'].includes(t)).length;
  return 88 * Math.sqrt((lasts(u) / lasts(fighter(G, p.discipline))) * (hits(u) / hits(fighter(G, p.discipline)))) * (1 + extra);
}
const apOf = (data, k, who) => (who?.ap ?? 1) + (who?.honed?.includes(k) && !who.mastered ? data.combat.rules.honed / 100 : 0); // honed without mastered: a card showing what mastering it would do
const text = (data, k, who) => abilityText(G, { ability: k, power: who ? who.power / data.tune.power : 100, ap: apOf(data, k, who) });
const short = (data, k, who) => { const a = G.abilities[k], m = who ? (who.power / data.tune.power / 100) * apOf(data, k, who) : 1; return `${Math.round(a.hit * m)} damage${a.heal ? `, ${Math.round(a.heal * m)} healing` : ''}`; };
const reachText = (u) => (u.reach[0] === u.reach[1] ? 'the next square' : `${u.reach[0]} to ${u.reach[1]} squares away`);

// ---------------------------------------------------------------- growing
// A growth moment, with one ability and nothing to unlock. The 20-year version's own three kinds (a stat, their ability ranks up, a general trait),
// and any trait earned in battle on top, as the live era does *(my call)*.
function growth(data, s, p) {
  const T = data.content.TRAITS, N = data.content.STAT_NAMES, k = abilityOf(p), out = [];
  out.push({ kind: 'rank', which: 'gift', label: `${G.abilities[k].name} grows`, text: `Their ability is ${Math.round(data.tune.rank * 100)}% stronger` });
  const st = pick(s, [data.content.DISCIPLINES[p.discipline].main, 'vigor', ...data.content.STATS]); out.push({ kind: 'training', stat: st, label: `Training: ${N[st]}`, text: `+${data.growth.training} ${N[st]}` });
  const pool = shuffle(s, Object.keys(T).filter((t) => T[t].general && !p.traits.includes(t))); if (pool.length) out.push({ kind: 'general', trait: pool[0], label: T[pool[0]].name, text: T[pool[0]].text });
  for (const t of p.pendingDeeds) if (out.length < data.real.maxGrowth) out.push({ kind: 'deed', trait: t, label: T[t].name, text: T[t].text });
  return out;
}
// Growth moments someone has behind them already: their ability and their main stat, turn about.
function grown(data, s, p, n) { for (let i = 0; i < n; i++) if (i % 2) p.bonus[data.content.DISCIPLINES[p.discipline].main] += data.growth.training; else p.ranks.gift = (p.ranks.gift ?? 0) + 1; }
// "I choose four fighters": if fewer than four could fight, the injured come back, the strongest first; then whoever is raising a child.
function muster(s, fs) {
  const free = () => fs.filter((f) => f.sitOutYear < s.year).length, back = fs.filter((f) => f.sitOutYear >= s.year).sort((a, b) => (b.hurtUntil >= s.year) - (a.hurtUntil >= s.year) || a.downs - b.downs);
  while (free() < 4 && back.length) { const f = back.shift(); f.sitOutYear = s.year - 1; f.hurtUntil = s.year - 1; f.early = s.year; }
}

// ---------------------------------------------------------------- the enemy of the year
export const boardOf = (foes) => ({ id: foes.id, name: foes.name, field: foes.field, hint: foes.idea, map: foes.map });
function makeFoes(data, s) {
  const y = s.year, boss = y % data.era.bossEvery === 0, id = boss ? 'boss' : s.idents[y], I = boss ? BOSS : data.real.identities[id], by = (data.tune.years[y] * data.tune.enemy[id]) / 10000;
  const units = readBoard(G, I).foes.map((e) => foe(G, e.kind, { x: e.x, y: e.y, max: Math.round(G.foes[e.kind].health * by), power: Math.round(100 * by) }));
  return { name: I.name, idea: I.hint, id, field: I.field, map: [...I.map], units, boss, seed: 1 + randInt(s, 999999) };
}

// ---------------------------------------------------------------- the fight
function planProblem(data, s, q, plan) {
  if (!Array.isArray(plan) || !plan.length) return 'pick your fighters';
  const need = Math.min(q.size, q.available.length); if (plan.length > q.size) return `more than ${q.size} fighters`;
  if (new Set(plan.map((u) => u.id)).size !== plan.length) return 'the same fighter twice'; if (plan.some((u) => !q.available.includes(u.id))) return 'someone who cannot fight this year';
  if (plan.length < need && !plan.some((u, i) => lineupBlockers(s, plan.slice(0, i).map((x) => x.id), u.id).length) && plan.length < need - q.apart.length) return `fewer than ${need} fighters`;
  const starts = readBoard(G, boardOf(s.foes)).starts.map(String); if (plan.some((u) => !starts.includes(String(u.spot))) || new Set(plan.map((u) => String(u.spot))).size !== plan.length) return 'a square nobody can start on';
  return null;
}
// The fight as it stands at the start, for the page and for playing it again.
export function begin(data, s, plan) {
  const people = plan.map((u) => byId(s, u.id));
  return newFight(G, { board: boardOf(s.foes), foes: structuredClone(s.foes.units), seed: s.foes.seed, mine: people.map((p, i) => ({ ...unit(data, p, s, people), x: plan[i].spot[0], y: plan[i].spot[1] })) });
}
function battle(data, s, plan) {
  const f = begin(data, s, plan), was = f.units.map((u) => ({ ...u })), ev = replay(G, f, plan[0].orders ?? []); if (!f.over) f.over = 'lost'; s.lastFour = plan.map((u) => u.id);
  const of = (id) => f.units.find((u) => u.id === id), mine = f.units.filter((u) => !u.side), won = f.over === 'won', t = Object.fromEntries(f.units.map((u) => [u.id, { damage: 0, healing: 0, kills: 0, took: 0, uses: 0, side: 0, behind: 0, by: null, bossKill: false, saved: null, dodged: 0, crits: 0, best: 0 }])); let turn = 1, first = null;
  for (const e of ev) { if (e.t === 'side') turn = e.turn; if (e.t !== 'hit') continue; const a = t[e.u]; if (e.k) a.uses++;
    for (const h of e.hits) { const b = t[h.to]; a.damage += h.dealt; b.took += h.dealt; if (h.dodge) b.dodged++; if (h.crit) a.crits++; if (h.side === 'side') a.side++; if (h.side === 'behind') a.behind++; a.best = Math.max(a.best, h.dealt); if (h.note) b.saved = h.note; if (h.down) { a.kills++; b.by = e.u; b.fell = turn; if (of(h.to).boss) a.bossKill = true; if (!of(h.to).side) first ??= { u: h.to, by: e.u, turn, side: h.side }; } }
    for (const h of e.heals ?? []) a.healing += h.amount; }
  const people = plan.map((u) => byId(s, u.id));
  return {
    real: true, grid: true, win: won, boss: s.foes.boss, foes: { name: s.foes.name, units: s.foes.units.map((u) => u.kind) }, digest: digest(f), rounds: Math.min(f.turn, G.rules.turnLimit), turn: f.turn, reactions: 0, bySide: [0, 0], acts: ev.filter((e) => e.t === 'hit').length,
    first: first && { ...first, by: of(first.by).name, name: of(first.u).name }, standing: alive(f, 1).map((u) => ({ name: u.label, hp: u.hp, max: was.find((x) => x.id === u.id).max })), late: !alive(f, 1).length ? false : f.turn > G.rules.turnLimit,
    fighters: mine.map((u) => { const x = t[u.id]; return { id: u.ref, unit: u.id, name: u.name, cls: G.classes[u.cls].name, kills: x.kills, damage: x.damage, healing: x.healing, uses: x.uses ? { [u.ability]: x.uses } : {}, side: x.side, behind: x.behind, crits: x.crits, dodged: x.dodged, best: x.best, fellAt: x.fell ?? null, by: x.by && of(x.by).name, saved: x.saved, left: u.hp, max: u.max,
      reactions: [], perks: x.saved === 'Phoenix Feather' ? { phoenix: 1 } : {}, turned: [], saves: 0, avenged: 0, bossKill: x.bossKill, untouched: x.took === 0, fell: !u.alive, downed: !u.alive, lastStanding: won && u.alive && mine.length > 1 && mine.filter((q) => q.alive).length === 1,
      bonded: people.some((o) => o.id !== u.ref && bond(s, o.id, u.ref) >= data.pairing.bondThreshold), order: [u.ability], share: 0, actives: 0, dealt: {}, healed: {}, stopped: {}, denied: {}, missed: {} }; }),
  };
}

// ---------------------------------------------------------------- the scripted player
// The four strongest who may stand together, with someone in front; front fighters on the squares nearest the enemy.
export function pickFour(data, s, first = []) {                // first: who stood last time, kept if they can fight
  const q = s.pending, by = [...q.available].sort((a, b) => first.includes(b) - first.includes(a) || strength(data, byId(s, b), s) - strength(data, byId(s, a), s)), out = [], front = (id) => data.content.DISCIPLINES[byId(s, id).discipline].row === 'F';
  for (const id of by) if (out.length < q.size && !lineupBlockers(s, out, id).length && !(out.length === q.size - 1 && !out.some(front) && !front(id) && by.some((x) => front(x) && !out.includes(x)))) out.push(id);
  const starts = readBoard(G, boardOf(s.foes)).starts, col = Math.max(...starts.map((x) => x[0])), F = starts.filter(([x]) => x === col).sort((a, b) => Math.abs(a[1] - 3.5) - Math.abs(b[1] - 3.5)), B = starts.filter(([x]) => x < col).sort((a, b) => Math.abs(a[1] - 3.5) - Math.abs(b[1] - 3.5));
  return out.map((id, i) => ({ id, at: PLACES[i], order: [abilityOf(byId(s, id))], react: [], spot: (front(id) ? F : B).shift() }));
}
const PLAYERS = { planner, greedy, nearest };
export function playOut(f, bot = 'planner') { const orders = []; while (!f.over) { const o = PLAYERS[bot](G, f); orders.push(o); act(G, f, o); if (!f.over && !alive(f, 0).some((u) => !u.done)) enemyTurn(G, f); } return orders.map(({ id, to, do: d, at }) => ({ id, to, do: d, ...(at ? { at } : {}) })); }
function botPlan(data, s) { const plan = pickFour(data, s); plan[0].orders = playOut(begin(data, s, plan), data.player ?? 'planner'); return plan; }

export const HOOKS = {
  aid, strength, growth, grown, muster, makeFoes, planProblem, battle, botPlan, abilityText: text, abilityShort: short,
  classLine: (data, p, s) => { const u = unit(data, p, s); return `Moves ${u.move}, hits for ${Math.round((u.hit * u.power) / 100)}, ${reachText(u)}`; },
  numbers: (data, p, s) => { const u = unit(data, p, s); return [['Health', u.max], ['Hits for', Math.round((u.hit * u.power) / 100)], ['Reach', reachText(u)], ['Moves', u.move], ['Crit', `${u.crit}%`], ['Dodge', `${u.dodge}%`], ['Armor', `${u.armor}%`]]; },
  words: {
    gift: 'Whatever class they choose at 16, a higher Gift makes its ability stronger.',
    stats: { might: 'Knights hit harder', finesse: 'More critical hits and dodges; Rogues and Hunters hit harder', vigor: 'More Health; Paladins hit harder', gift: 'Their ability is stronger; Mages and Priests hit harder' },
  },
};
export const ERA = { ...ERA_GRID, grid: HOOKS };
export { G as YEAR_BOARD };
