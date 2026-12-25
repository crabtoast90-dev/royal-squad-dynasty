// The three kinds of mission (Brian, 2026-12-24) and the two fights of the last day, as boards for the grid fight. Maps use the grid's own letters
// (src/grid/data.js): S your squares, # rock, 1 to 4 the enemy's fighters, J a guard, C a camp, P a captive, r where more arrive, W the Warlord.
import { YEAR_BOARD } from '../grid/year/rules.js';
import { mission } from '../grid/data.js';
import { readBoard } from '../grid/sim.js';

const M = YEAR_BOARD.missions;
export const MISSIONS = {
  // Allies held across the map, lost if you are too slow
  rescue: { ...M.rescue, bring: 4, until: 7, most: 12, goal: 'Stand on a cage to free a captive. After turn {until} those still caged are lost. Then beat everyone who is left and break the camp.', maps: [
    ['..S..#....2.JP.', '.SS......1.....', '.SS..3..#....r.', '.SS.......1....', '.SS...........C', '..S..3..#......', '.......1.....r.', 'r...#..........', '.....#......JP.', 'r.........2....'],
    ['.....#..1...P..', '..S.......2.J..', '.SS..3........r', '.SS......#.....', '.SS..#....2...C', '.SS......#.....', '.SS..3........r', '..S.......1.J..', '.....#......P..', 'r........#.....']] },
  // Everyone has a count to make, and leaves the field when they have
  kills: { name: 'Kill count', bring: 4, every: 0, flee: 4, quota: 2, most: 13, goal: 'Each of your fighters must beat {quota} enemies, and leaves the field when they have. From turn {flee} one more enemy each turn slips away along the road on the right. Won when all of yours still standing have made their count.', maps: [
    ['......#........', '..S......1..J..', '.SS...3........', '.SS......1.....', '.SS..#.....J#..', '.SS............', '.SS...3.....2..', '..S......1.J...', '......#........', '..........J....'],
    ['.........#.....', '..S....1.......', '.SS......3..J..', '.SS..#......#..', '.SS.....1..J...', '.SS..#......#..', '.SS......3..J..', '..S....1....2..', '.........#.....', '..........J....']] },
  // Camps that send more, some behind you, until you stand on them
  camps: { ...M.camps, name: 'Reinforcements', bring: 4, every: 2, most: 13, goal: 'Stand on all {n} camps to win. Until then every camp sends one more every second turn, some of them behind you. A camp teaches your whole squad, and less for each fighter it has sent.', maps: [
    ['r......#...2.JC', '..S....1.......', '.SS..#.......r.', '.SS.......1....', '.SS....#.......', '.SS..3.........', '.SS......#..2..', '..S.......1....', '.....#.......r.', 'r......#.....JC'],
    ['..S...#....2.JC', '.SS......1.....', '.SS..3........r', '.SS....#....2..', '.SS............', '..S....#..1....', 'r....3.........', '.......1......r', '..#.....#......', 'r............JC'],
    // the castle's own gate, for the last day: the wall behind you has one way through
    ['r...#...r....JC', '.SS.#...1......', '.SS.#......#.2.', '.SS.....3......', '.SS......1....r', '.SS......1.....', '.SS.....3......', '.SS.#......#.2.', '.SS.#..........', '....#...r....JC']] },
  boss: { ...M.boss, bring: 4, most: 12, maps: [
    ['r.....#.....2C.', '..S......1.....', '.SS..3..#...r..', '.SS............', '.SS..#......W..', '.SS......1.....', '.SS..3..#...r..', '..S............', '.....#......2..', 'r.....#......C.']] },
};
// Enemies whose name says what they bring: more Casters in the Coven, more Archers in the Firing Line than on the grid's own boards
const E = YEAR_BOARD.sides, sides = { ...E, coven: { ...E.coven, cast: 'cmkm', hint: 'Their bolts ignore armor, and a Healer mends them.' }, line: { ...E.line, cast: 'aaas', hint: 'Beside an Archer, you are safe from its bow.' }, brute: { ...E.brute, hint: 'The Brutes are huge and slow. Fast fighters strike them twice.' }, shades: { ...E.shades, hint: 'Shades dodge most attacks. Not from behind, and not an ability.' } };
// Fire Emblem's own reaches (Brian, 2026-12-25): the next square for a blade, 2 for a bow, 1 or 2 for magic. Abilities keep theirs.
const at = (l, reach) => Object.fromEntries(Object.entries(l).map(([k, v]) => [k, { ...v, ...(reach[k] ? { reach: reach[k] } : {}) }]));
const classes = at(YEAR_BOARD.classes, { hunter: [2, 2], mage: [1, 2], priest: [1, 2] }), F = YEAR_BOARD.foes, foes = { ...F, archer: { ...F.archer, know: 'Hits hard from 2 squares away, falls fast. Cannot shoot anyone beside it.' }, caster: { ...F.caster, know: 'Its bolts ignore armor. Reaches 2 squares.' } };
// A camp's experience is a pot for the whole squad: full, less `each` for every fighter it has sent, never under `least`. heals: how many healings teach in a fight
const xp = { ...YEAR_BOARD.xp, pot: { full: 45, each: 9, least: 5 }, heals: 3 };
export const G = { ...YEAR_BOARD, classes, foes, xp, sides, missions: { ...YEAR_BOARD.missions, ...MISSIONS } };
export function boardFor(id, side, n = 0, flip = false) {
  const K = MISSIONS[id], b = mission(G, id, side, n, flip); return { ...b, goal: b.goal.replace('all two', 'both').replace('{quota}', K.quota).replace('{flee}', K.flee), ...(K.quota ? { quota: K.quota, flee: K.flee } : {}) };
}
// Fewer of yours have fewer counts to make, so fewer of the enemy are there: two for each fighter short, the ones who would have come to you
export const fielded = (id, foes, n) => { if (id !== 'kills') return foes; let cut = Math.max(0, 4 - n) * 2; return foes.filter((e) => !(cut > 0 && !e.hold && cut--)); };
// Who is on the field, in words: '4 Guards, 3 Knives and a Caster'
export function lineup(id, side, map, flip, n = 4) {
  const B = readBoard(G, boardFor(id, side, map, flip)), c = {}; for (const e of fielded(id, B.foes.map((x) => ({ ...x, hold: G.foes[x.kind].hold })), n)) c[e.kind] = (c[e.kind] ?? 0) + 1;
  return Object.entries(c).sort((a, b) => b[1] - a[1]).map(([k, m]) => { const N = G.foes[k].name; return m === 1 ? `${/^[AEIOU]/.test(N) ? 'an' : 'a'} ${N}` : `${m} ${N === 'Knife' ? 'Knives' : `${N}s`}`; }).join(', ').replace(/, ([^,]*)$/, ' and $1');
}
