// The join between the live era's rules (src/dynasty/) and the grid fight: what a person is on the board, the enemy of the year, what a growth
// moment gives when there is one ability and nothing to unlock, and the fight itself. Pure. The live rules call these only when the data carries
// `grid`, which only the grid era's page (and its checks) puts there.
//   A plan is the squad as data: [{ id, at, order, spot: [x, y] }], and on its first entry `orders`: every order the player gave, in order.
//   battle() plays those orders again from the start, so the same plan is always the same fight.
import { shuffle, pick, randInt, rand } from '../../dynasty/rng.js';
import { byId, bond, stat as statOf } from '../../dynasty/people.js';
import { fighterStats, PLACES } from '../../dynasty/kit.js';
import { strength as pieceBy } from '../../dynasty/gear.js';
import { lineupBlockers, makeRecruit } from '../../dynasty/sim.js';
import { newFight, act, enemyTurn, alive, digest, fighter, readBoard, replay, missionFight, grow, least, lineUp } from '../sim.js';
import { abilityText, mission } from '../data.js';
import { planner, greedy, nearest } from '../bots.js';
import { ERA_GRID, YEAR_GRID as G } from './data.js';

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
  let move = c.move + ((p.signs ?? []).includes('quick') ? 1 : 0), guard = 0, speed = c.speed + data.tune.speed * (statOf(data, p, 'finesse') - data.real.stats.par) + signs(data, p).reduce((a, x) => a + (x.speed ?? 0), 0);
  for (const g of p.gear ?? []) { const W = data.combat.gear[g.id], by = pieceBy(data, g); move += W.move ?? 0; speed += (W.speed ?? 0) * by; guard += (W.guard ?? 0) * by;
    if (g.id === 'vial') add('vial', W.fight.vial * by); if (g.id === 'fang') add('fang', W.fight.fang * by); if (g.id === 'twinned') add('twin', W.fight.twinned * by); if (g.id === 'axe') add('finish', W.fight.finish * by); if (g.id === 'phoenix') add('rise', W.fight.phoenix * by, 'Phoenix Feather'); }
  if (p.traits.includes('giantslayer')) add('slayer', 25);
  if (p.traits.includes('laststanding') && !perks.rise) add('rise', 0.1, 'Last standing');
  const u = fighter(G, p.discipline, { name: p.name, ref: p.id, max: Math.round(f.health * data.tune.health + guard), power: Math.round(f.power / data.tune.power), ap: f.ap, crit: Math.min(75, f.crit), dodge: Math.min(60, f.dodge), armor: Math.min(60, f.armor), move, speed: Math.max(1, Math.round(speed)), lv: p.lv ?? 1, exp: p.exp ?? 0, odds: odds(data, p), ...(Object.keys(perks).length ? { perks } : {}) });
  return p.got ? grow(G, u, p.got) : u;
}
// What a level raises, chance by chance: the class's, moved by the grades they were born with. So a strong bloodline grows faster *(my call)*.
export function odds(data, p) { const by = G.level.by[p.discipline], T = data.tune, g = p.genes.stats, at = { health: 'vigor', power: data.content.DISCIPLINES[p.discipline].main, speed: 'finesse', ap: 'gift' }; return Object.fromEntries(Object.entries(by).map(([k, v]) => [k, Math.max(5, v + T.born[k] * (g[at[k]] - T.par))])); }
// Levels someone has before they first fight for you, rolled like any other.
export function raise(data, s, p, to) { p.lv ??= 1; p.exp ??= 0; const o = odds(data, p); for (; p.lv < Math.min(G.xp.cap, to); p.lv++) { const up = Object.fromEntries(Object.keys(o).map((k) => [k, Math.floor(o[k] / 100) + (rand(s) * 100 < o[k] % 100 ? 1 : 0)])); least(up); p.got = Object.fromEntries(Object.keys(up).map((k) => [k, (p.got?.[k] ?? 0) + up[k]])); } }
const foeLevel = (data, year) => data.tune.foeLevel[Math.min(data.era.years, year + (year % 2))];
export const heirLevel = (data, s, p) => Math.max(1, ...p.parents.map((id) => Math.floor((byId(s, id)?.lv ?? 0) * data.tune.child)));
const begins = (data, s, p) => raise(data, s, p, heirLevel(data, s, p));
// The Rating: how they compare with a plain fighter of their class, whatever the class. 88 is plain.
function strength(data, p, s) {
  const u = unit(data, p, null), c = G.classes[p.discipline], lasts = (q) => q.max / (1 - q.armor / 100) / (1 - (q.dodge * 0.8) / 100), hits = (q) => (1 + 0.03 * (q.speed - c.speed)) * (q.power / 100) * (0.65 + 0.35 * (q.ap ?? 1)) * (1 + q.crit * 0.005);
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
function grown(data, s, p, n) { raise(data, s, p, p.role === 'recruit' ? Math.max(1, foeLevel(data, s.year) - 1) : 1 + Math.floor((p.age - 16) * data.tune.past)); for (let i = 0; i < n; i++) if (i % 2) p.bonus[data.content.DISCIPLINES[p.discipline].main] += data.growth.training; else p.ranks.gift = (p.ranks.gift ?? 0) + 1; }
// If fewer could fight than the mission takes, the injured come back, the strongest first; then whoever is raising a child.
function muster(s, fs) {
  const want = s.foes.bring;
  const free = () => fs.filter((f) => f.sitOutYear < s.year).length, back = fs.filter((f) => f.sitOutYear >= s.year).sort((a, b) => (b.hurtUntil >= s.year) - (a.hurtUntil >= s.year) || a.downs - b.downs);
  while (free() < want && back.length) { const f = back.shift(); f.sitOutYear = s.year - 1; f.hurtUntil = s.year - 1; f.early = s.year; }
}

// ---------------------------------------------------------------- the year's mission
// A fight every second year: one each of the three missions in a new order, then the boss.
export const fights = (data, year) => year % 2 === 0;
export const missionOf = (data, s, year) => (year % data.era.bossEvery === 0 ? 'boss' : shuffle({ rng: (s.seed * 7919 + 77) >>> 0 }, ['camps', 'captain', 'rescue'])[(year % data.era.bossEvery) / 2 - 1]);
// The next fight, for the bar at the bottom and the cards: { year, title, bring }, or null after the last.
export function nextFight(data, s) { const done = s.metrics.wins.length, year = 2 * (done + 1); if (year > s.years) return null; const id = missionOf(data, s, year), M = G.missions[id]; return { year, id, title: M.name, bring: M.bring }; }
// how long someone hurt in a fight, or raising a child, is away: the next fight
const away = (data, s) => (fights(data, s.year) ? 0 : 1), rest = 2;
export const boardOf = (foes) => foes.board;
function makeFoes(data, s) {
  const y = s.year, id = missionOf(data, s, y), side = id === 'boss' ? s.idents[y - 1] : s.idents[y], board = mission(G, id, side, randInt(s, G.missions[id].maps.length), rand(s) < 0.5), T = data.tune.years[y], F = missionFight(G, board, foeLevel(data, y), { by: T.by, hit: T.hit });
  s.sizes[y] = board.bring; const held = []; for (const _ of readBoard(G, board).captives) { let r = makeRecruit(data, s); for (let i = 0; i < 9 && held.some((h) => h.name === r.name); i++) r = makeRecruit(data, s); held.push(r); } // never two of one name
  return { name: board.name, title: board.title, idea: board.goal, id, side, board, units: F.foes, send: F.send, lv: F.lv, held, bring: board.bring, boss: id === 'boss', seed: 1 + randInt(s, 999999) };
}
const captives = (foes) => foes.held.map((p) => ({ ref: p.id, name: p.name, cls: p.discipline }));

// ---------------------------------------------------------------- the fight
function planProblem(data, s, q, plan) {
  if (!Array.isArray(plan) || !plan.length) return 'pick your fighters';
  const need = Math.min(q.size, q.available.length); if (plan.length > q.size) return `more than ${q.size} fighters`;
  if (new Set(plan.map((u) => u.id)).size !== plan.length) return 'the same fighter twice'; if (plan.some((u) => !q.available.includes(u.id))) return 'someone who cannot fight this year';
  if (plan.length < need && !plan.some((u, i) => lineupBlockers(s, plan.slice(0, i).map((x) => x.id), u.id).length) && plan.length < need - q.apart.length) return `fewer than ${need} fighters`;
  const starts = readBoard(G, boardOf(s.foes)).starts.map(String); if (plan.some((u) => !starts.includes(String(u.spot))) || new Set(plan.map((u) => String(u.spot))).size !== plan.length) return 'a square nobody can start on';
  return null;
}
export const parts = (foes) => ({ board: foes.board, foes: structuredClone(foes.units), send: structuredClone(foes.send), captives: captives(foes), lv: foes.lv, seed: foes.seed });
// The fight as it stands at the start, for the page and for playing it again.
export function begin(data, s, plan) {
  const people = plan.map((u) => byId(s, u.id));
  return newFight(G, { ...parts(s.foes), mine: people.map((p, i) => ({ ...unit(data, p, s, people), x: plan[i].spot[0], y: plan[i].spot[1] })) });
}
function battle(data, s, plan) {
  const f = begin(data, s, plan), was = f.units.map((u) => ({ ...u })), ev = replay(G, f, plan[0].orders ?? []); if (!f.over) f.over = 'lost'; s.lastFour = plan.map((u) => u.id);
  const of = (id) => f.units.find((u) => u.id === id), mine = f.units.filter((u) => !u.side), won = f.over === 'won', t = Object.fromEntries(f.units.map((u) => [u.id, { damage: 0, healing: 0, kills: 0, took: 0, uses: 0, exp: 0, twice: 0, camps: 0, freed: 0, side: 0, behind: 0, by: null, bossKill: false, saved: null, dodged: 0, crits: 0, best: 0 }])); let turn = 1, first = null;
  for (const e of ev) { if (e.t === 'side') turn = e.turn; if (e.t === 'exp') t[e.u].exp += e.n; if (e.t === 'camp') t[e.u].camps++; if (e.t === 'free') t[e.u].freed++; if (e.t !== 'hit') continue; if (e.again) t[e.u].twice++; const a = t[e.u]; if (e.k) a.uses++;
    for (const h of e.hits) { const b = t[h.to]; a.damage += h.dealt; b.took += h.dealt; if (h.dodge) b.dodged++; if (h.crit) a.crits++; if (h.side === 'side') a.side++; if (h.side === 'behind') a.behind++; a.best = Math.max(a.best, h.dealt); if (h.note) b.saved = h.note; if (h.down) { a.kills++; b.by = e.u; b.fell = turn; if (of(h.to).boss) a.bossKill = true; if (!of(h.to).side) first ??= { u: h.to, by: e.u, turn, side: h.side }; } }
    for (const h of e.heals ?? []) a.healing += h.amount; }
  const people = plan.map((u) => byId(s, u.id)), free = f.captives.flatMap((c, i) => (c.state === 'free' ? [s.foes.held[i]] : []));
  // what they learned stays with them, whether they won or fell
  const rose = Object.fromEntries(mine.map((u) => { const p = byId(s, u.ref), from = p.lv ?? 1; p.lv = u.lv; p.exp = u.exp; if (u.got) p.got = Object.fromEntries(Object.keys(u.got).map((k) => [k, (p.got?.[k] ?? 0) + u.got[k]])); return [u.id, { from, to: u.lv, now: u.exp, got: u.got ?? null }]; }));
  return {
    free, mission: { id: s.foes.id, title: s.foes.title, camps: f.camps.filter((c) => !c.up).length, ofCamps: f.camps.length, free: free.map((p) => p.name), ofCaptives: f.captives.length }, real: true, grid: true, win: won, boss: s.foes.boss, foes: { name: s.foes.name, units: f.units.filter((u) => u.side).map((u) => u.kind) }, digest: digest(f), rounds: Math.min(f.turn, G.rules.turnLimit), turn: f.turn, reactions: 0, bySide: [0, 0], acts: ev.filter((e) => e.t === 'hit').length,
    first: first && { ...first, by: of(first.by).name, name: of(first.u).name }, standing: alive(f, 1).map((u) => ({ name: u.label, hp: u.hp, max: u.max })), late: !alive(f, 1).length ? false : f.turn > G.rules.turnLimit,
    fighters: mine.map((u) => { const x = t[u.id]; return { id: u.ref, unit: u.id, name: u.name, cls: G.classes[u.cls].name, level: rose[u.id], exp: x.exp, twice: x.twice, camps: x.camps, freed: x.freed, kills: x.kills, damage: x.damage, healing: x.healing, uses: x.uses ? { [u.ability]: x.uses } : {}, side: x.side, behind: x.behind, crits: x.crits, dodged: x.dodged, best: x.best, fellAt: x.fell ?? null, by: x.by && of(x.by).name, saved: x.saved, left: u.hp, max: u.max,
      reactions: [], perks: x.saved === 'Phoenix Feather' ? { phoenix: 1 } : {}, turned: [], saves: 0, avenged: 0, bossKill: x.bossKill, untouched: x.took === 0, fell: !u.alive, downed: !u.alive, lastStanding: won && u.alive && mine.length > 1 && mine.filter((q) => q.alive).length === 1,
      bonded: people.some((o) => o.id !== u.ref && bond(s, o.id, u.ref) >= data.pairing.bondThreshold), order: [u.ability], share: 0, actives: 0, dealt: {}, healed: {}, stopped: {}, denied: {}, missed: {} }; }),
  };
}

// ---------------------------------------------------------------- the scripted player
// The strongest who may stand together, with someone in front; front fighters on the squares nearest the enemy.
export function pickFour(data, s, first = []) {                // first: who stood last time, kept if they can fight
  const q = s.pending, by = [...q.available].sort((a, b) => first.includes(b) - first.includes(a) || strength(data, byId(s, b), s) - strength(data, byId(s, a), s)), out = [], front = (id) => data.content.DISCIPLINES[byId(s, id).discipline].row === 'F';
  for (const id of by) if (out.length < q.size && !lineupBlockers(s, out, id).length && !(out.length === q.size - 1 && !out.some(front) && !front(id) && by.some((x) => front(x) && !out.includes(x)))) out.push(id);
  const spots = lineUp(readBoard(G, boardOf(s.foes)).starts, out.map(front));
  return out.map((id, i) => ({ id, at: PLACES[i], order: [abilityOf(byId(s, id))], react: [], spot: spots[i] }));
}
const PLAYERS = { planner, greedy, nearest };
export function playOut(f, bot = 'planner') { const orders = []; while (!f.over) { const o = PLAYERS[bot](G, f); orders.push(o); act(G, f, o); if (!f.over && !alive(f, 0).some((u) => !u.done)) enemyTurn(G, f); } return orders.map(({ id, to, do: d, at }) => ({ id, to, do: d, ...(at ? { at } : {}) })); }
function botPlan(data, s) { const plan = pickFour(data, s); plan[0].orders = playOut(begin(data, s, plan), data.player ?? 'planner'); return plan; }

export const HOOKS = {
  fights, away, rest, begins, nextFight, aid, strength, growth, grown, muster, makeFoes, planProblem, battle, botPlan, abilityText: text, abilityShort: short,
  classLine: (data, p, s) => { const u = unit(data, p, s); return `${p.lv ? '' : `Starts at level ${heirLevel(data, s, p)}. `}Speed ${u.speed}, moves ${u.move}, hits for ${Math.round((u.hit * u.power) / 100)}, ${reachText(u)}`; },
  numbers: (data, p, s) => { const u = unit(data, p, s); const L = p.lv ? [['Level', `${p.lv}`], ['Experience', `${p.exp} of 100`]] : []; return [...L, ['Health', u.max], ['Hits for', Math.round((u.hit * u.power) / 100)], ['Reach', reachText(u)], ['Speed', u.speed], ['Moves', u.move], ['Crit', `${u.crit}%`], ['Dodge', `${u.dodge}%`], ['Armor', `${u.armor}%`]]; },
  words: {
    gift: 'Whatever class they choose at 16, a higher Gift makes its ability stronger.',
    stats: { might: 'Knights hit harder', finesse: 'Faster, more critical hits and dodges; Rogues and Hunters hit harder', vigor: 'More Health; Paladins hit harder', gift: 'Their ability is stronger; Mages and Priests hit harder' },
  },
};
export const ERA = { ...ERA_GRID, grid: HOOKS };
export { G as YEAR_BOARD };
