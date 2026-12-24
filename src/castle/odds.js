// How a squad stands on a mission: a guess from its average rating and how many go, fitted to thousands of played fights (scripts/castle.mjs --odds). Pure.
import { rate } from './sim.js';
export const FIT = { base: 1.531, rating: 0.096, by: -0.075, count: { 1: -8.06, 2: -4.76, 3: -2.12, 4: 0 }, job: { kills: 3.77, rescue: 0.45, camps: -0.57, boss: -1.34 }, side: { brute: -0.16, line: 1.53, wall: 0.89, shades: 0, pack: 0.05, coven: 0.01 } };
export const score = (avg, n, job, side, by) => FIT.base + FIT.rating * (avg - 88) + FIT.by * (by.by - 100) + FIT.count[n] + (FIT.job[job] ?? 0) + (FIT.side[side] ?? 0);
export const chance = (D, s, people, job, side, by) => 1 / (1 + Math.exp(-score(people.reduce((a, p) => a + rate(D, s, p), 0) / people.length, people.length, job, side, by)));
export const words = (c) => (c >= 0.9 ? ['easy', 'They should win this'] : c >= 0.72 ? ['good', 'They are favoured'] : c >= 0.45 ? ['even', 'It could go either way'] : c >= 0.2 ? ['hard', 'The enemy is favoured'] : ['bad', 'They would very likely lose']);
// Which classes suit an enemy: from the grid's own answers to each kind (src/grid/data.js)
export const SUITS = { wall: ['mage', 'hunter'], pack: ['mage', 'warrior'], brute: ['rogue', 'hunter'], line: ['rogue', 'warrior'], coven: ['rogue', 'hunter'], shades: ['mage', 'paladin'] };
