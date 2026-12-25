// How a squad stands on a mission: a guess from its average rating and how many go, fitted to thousands of played fights (scripts/castle.mjs --odds). Pure.
import { rate } from './sim.js';
export const FIT = {base: 1.717, rating: 0.071, by: -0.066, count: {1:-5.69, 2:-4.57, 3:-1.85, 4:0}, job: {kills: -1.31, rescue: 1.02, camps: 0, boss: -0.59}, side: {brute: 0.05, line: 0.02, wall: 0.29, shades: -0.45, pack: -0.22, coven: 0.36}, kills: {1:3.45, 2:3.62, 3:1.33, 4:0, by: 0.06}};
export const score = (avg, n, job, side, by) => FIT.base + FIT.rating * (avg - 88) + FIT.by * (by.by - 100) + FIT.count[n] + (job === 'kills' && FIT.kills ? FIT.kills.by * (by.by - 100) + FIT.kills[n] : 0) + (FIT.job[job] ?? 0) + (FIT.side[side] ?? 0);
export const chance = (D, s, people, job, side, by) => 1 / (1 + Math.exp(-score(people.reduce((a, p) => a + rate(D, s, p), 0) / people.length, people.length, job, side, by)));
export const words = (c) => (c >= 0.9 ? ['easy', 'Your squad should win this'] : c >= 0.72 ? ['good', 'Your squad is favoured'] : c >= 0.45 ? ['even', 'It could go either way'] : c >= 0.2 ? ['hard', 'The enemy is favoured'] : ['bad', 'Your squad would very likely lose']);
// Which classes suit an enemy: from the grid's own answers to each kind (src/grid/data.js)
export const SUITS = { wall: ['mage', 'hunter'], pack: ['mage', 'warrior'], brute: ['rogue', 'hunter'], line: ['rogue', 'warrior'], coven: ['rogue', 'hunter'], shades: ['mage', 'paladin'] };
