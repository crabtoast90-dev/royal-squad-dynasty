// How a squad stands on a mission: a guess from its average rating and how many go, fitted to thousands of played fights (scripts/castle.mjs --odds). Pure.
import { rate } from './sim.js';
export const FIT = {"base":2.341,"rating":0.047,"by":-0.013,"count":{"1":-4.917,"2":-2.813,"3":-1.293,"4":0},"job":{"camps":0,"rescue":-0.069,"kills":-0.409,"boss":-3.818},"side":{"wall":-0.977,"pack":0.616,"brute":-0.965,"line":0.691,"coven":-0.135,"shades":0.828}};
export const score = (avg, n, job, side, by) => FIT.base + FIT.rating * (avg - 88) + FIT.by * (by.hit - 100) + FIT.count[n] + (FIT.job[job] ?? 0) + (FIT.side[side] ?? 0);
// left: the share of their Health they still have, on average (a squad that never went home). WORN: what being without it costs
export const WORN = 4;
export const chance = (D, s, people, job, side, by, left = 1) => 1 / (1 + Math.exp(-score(people.reduce((a, p) => a + rate(D, s, p), 0) / people.length, people.length, job, side, by) + WORN * (1 - left)));
export const words = (c) => (c >= 0.9 ? ['easy', 'Your squad should win this'] : c >= 0.72 ? ['good', 'Your squad is favoured'] : c >= 0.45 ? ['even', 'It could go either way'] : c >= 0.2 ? ['hard', 'The enemy is favoured'] : ['bad', 'Your squad would very likely lose']);
// Which classes suit an enemy: from the grid's own answers to each kind (src/fight3d/data.js)
export const SUITS = { wall: ['mage', 'priest'], pack: ['warrior', 'mage'], brute: ['hunter', 'rogue'], line: ['warrior', 'rogue'], coven: ['hunter', 'paladin'], shades: ['mage', 'hunter'] };
