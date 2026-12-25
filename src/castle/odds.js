// How a squad stands on a mission: a guess from its average rating and how many go, fitted to thousands of played fights (scripts/castle.mjs --odds). Pure.
import { rate } from './sim.js';
export const FIT = {"base":4.248,"rating":0.076,"by":-0.022,"count":{"1":-6.55,"2":-5,"3":-2.3,"4":0},"job":{"kills":0.2,"rescue":1.3,"camps":0,"boss":-1.23},"side":{"brute":-0.63,"line":0.78,"wall":0.11,"shades":-0.56,"pack":-0.43,"coven":0.83},"kills":{"1":3.95,"2":2.85,"3":1.31,"4":0,"by":0.01}};
export const score = (avg, n, job, side, by) => FIT.base + FIT.rating * (avg - 88) + FIT.by * (by.hit - 100) + FIT.count[n] + (job === 'kills' && FIT.kills ? FIT.kills.by * (by.hit - 100) + FIT.kills[n] : 0) + (FIT.job[job] ?? 0) + (FIT.side[side] ?? 0);
// left: the share of their Health they still have, on average (a squad that never went home). WORN: what being without it costs
export const WORN = 4;
export const chance = (D, s, people, job, side, by, left = 1) => 1 / (1 + Math.exp(-score(people.reduce((a, p) => a + rate(D, s, p), 0) / people.length, people.length, job, side, by) + WORN * (1 - left)));
export const words = (c) => (c >= 0.9 ? ['easy', 'Your squad should win this'] : c >= 0.72 ? ['good', 'Your squad is favoured'] : c >= 0.45 ? ['even', 'It could go either way'] : c >= 0.2 ? ['hard', 'The enemy is favoured'] : ['bad', 'Your squad would very likely lose']);
// Which classes suit an enemy: from the grid's own answers to each kind (src/grid/data.js)
export const SUITS = { wall: ['mage', 'hunter'], pack: ['mage', 'warrior'], brute: ['rogue', 'hunter'], line: ['rogue', 'warrior'], coven: ['rogue', 'hunter'], shades: ['mage', 'paladin'] };
