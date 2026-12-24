// The three kinds of mission (Brian, 2026-12-24) and the two fights of the last day, as boards for the grid fight. Maps use the grid's own letters
// (src/grid/data.js): S your squares, # rock, 1 to 4 the enemy's fighters, J a guard, C a camp, P a captive, r where more arrive, W the Warlord.
import { YEAR_BOARD } from '../grid/year/rules.js';
import { mission } from '../grid/data.js';

const M = YEAR_BOARD.missions;
export const MISSIONS = {
  // Allies held across the map, lost if you are too slow
  rescue: { ...M.rescue, bring: 4, until: 7, most: 12, goal: 'Stand on a cage to free a captive. After turn {until} those still caged are lost. Then beat everyone who is left and break the camp.', maps: [
    ['..S..#....2.JP.', '.SS......1.....', '.SS..3..#....r.', '.SS.......1....', '.SS...........C', '..S..3..#......', '.......1.....r.', 'r...#..........', '.....#......JP.', 'r.........2....'],
    ['.....#..1...P..', '..S.......2.J..', '.SS..3........r', '.SS......#.....', '.SS..#....2...C', '.SS......#.....', '.SS..3........r', '..S.......1.J..', '.....#......P..', 'r........#.....']] },
  // Everyone has a count to make, and leaves the field when they have
  kills: { name: 'Kill count', bring: 4, every: 0, flee: 8, quota: 2, most: 13, goal: 'Each of your fighters must beat {quota} enemies, and leaves the field when they have. From turn {flee} the enemy runs for the road on the right. Won when all of yours still standing have made their count.', maps: [
    ['......#........', '..S......1..J..', '.SS...3........', '.SS......1.....', '.SS..#.....J#..', '.SS............', '.SS...3.....2..', '..S......1.J...', '......#........', '..........J....'],
    ['.........#.....', '..S....1.......', '.SS......3..J..', '.SS..#......#..', '.SS.....1..J...', '.SS..#......#..', '.SS......3..J..', '..S....1....2..', '.........#.....', '..........J....']] },
  // Camps that send more, some behind you, until you stand on them
  camps: { ...M.camps, name: 'Reinforcements', bring: 4, every: 2, most: 13, goal: 'Stand on all {n} camps to win. Until then every camp sends one more every second turn, some of them behind you.', maps: [
    ['r......#...2.JC', '..S....1.......', '.SS..#.......r.', '.SS.......1....', '.SS....#.......', '.SS..3.........', '.SS......#..2..', '..S.......1....', '.....#.......r.', 'r......#.....JC'],
    ['..S...#....2.JC', '.SS......1.....', '.SS..3........r', '.SS....#....2..', '.SS............', '..S....#..1....', 'r....3.........', '.......1......r', '..#.....#......', 'r............JC']] },
  boss: { ...M.boss, bring: 4, most: 12, maps: [
    ['r.....#.....2C.', '..S......1.....', '.SS..3..#...r..', '.SS............', '.SS..#......W..', '.SS......1.....', '.SS..3..#...r..', '..S............', '.....#......2..', 'r.....#......C.']] },
};
export const G = { ...YEAR_BOARD, missions: { ...YEAR_BOARD.missions, ...MISSIONS } };
export function boardFor(id, side, n = 0, flip = false) {
  const K = MISSIONS[id], b = mission(G, id, side, n, flip); return { ...b, goal: b.goal.replace('{quota}', K.quota).replace('{flee}', K.flee), ...(K.quota ? { quota: K.quota, flee: K.flee } : {}) };
}
