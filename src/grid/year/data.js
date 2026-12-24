// One eight-year era with grid fights: the live era's own data (src/dynasty/era8.js) with what the grid changes. Numbers and words only.
// The rules that read `grid` are in rules.js. Nothing here is loaded by the live game.
import { ERA8 } from '../../dynasty/era8.js';
import { GRID } from '../data.js';

const C = ERA8.content, K = ERA8.combat, keep = (o, over) => Object.fromEntries(Object.entries(over).map(([k, v]) => [k, { ...o[k], ...v }])), M = GRID.boards;

// ---- the enemy of each year. map: which of the three boards' shapes. power and health by year are below.
const enemy = (name, map, field, hint, rows) => ({ name, field, hint, map: rows ?? M.find((b) => b.id === map).map });
export const ENEMIES = {
  wall: enemy('The Shield Wall', 'gate', 'bg-ground', M[0].hint),
  pack: enemy('The Night Pack', 'night', 'night', M[1].hint),
  brute: enemy('The Brute', 'brute', 'boss', M[2].hint),
  line: enemy('The Firing Line', '', 'hunt', 'Two Shields and three Archers behind them. Get beside the Archers and they cannot shoot you.',
    ['..........', '.SS...#.a.', '.SS.......', '.SS..#s...', '.SS...s.a.', '.SS..#....', '.SS.....a.', '....#.....']),
  coven: enemy('The Coven', '', 'ember', 'Three Casters, a Healer, and two Knives to keep you busy. Their bolts ignore armor.',
    ['........c.', '..#.......', '.SS..#k...', '.SS.....m.', '.SS.....c.', '.SS..#k...', '..#.......', '........c.']),
  shades: enemy('The Shades', '', 'night', 'Three that dodge most attacks, with two Archers. From behind, or with an ability, you cannot miss.',
    ['..........', '.SS.#...a.', '.SS....h..', '.SS..#....', '.SS....h..', '.SS..#....', '.SS....h..', '....#...a.']),
  duo: enemy('Two Brutes', '', 'boss', 'Two huge ones, a Healer and two Knives. Do not let both reach the same fighter.',
    ['..........', '..#...B...', '.SS.....k.', '.SS..#....', '.SS..#..m.', '.SS.....k.', '..#...B...', '..........']),
};
export const BOSS = enemy('The Warlord', '', 'boss', 'The Warlord hits the three squares in front of them. Stay spread out, and get behind.',
  ['..........', '..#....a..', '.SS..#....', '.SS....sW.', '.SS.....m.', '.SS..#....', '..#....a..', '..........']);
const foes = { ...GRID.foes, warlord: { name: 'The Warlord', cls: 'warrior', type: 'Boss', health: Math.round(510 * GRID.health.foe), armor: 0, hit: 30 * GRID.damage.foe, move: 3, thick: true, huge: true, boss: true, sweep: true, know: 'Hits the three squares in front of them. Takes 65% less from abilities that hit an area.', answer: 'Spread out, stun them, and strike from behind.' } };

// ---- the board's table, for this era
export const YEAR_GRID = { ...GRID, foes, letters: { ...GRID.letters, W: 'warlord' }, boards: [] };

const signs = keep(K.signs, {
  nimble: { text: '+3 Finesse and +8% dodge', worth: 0 }, sturdy: { text: '+3 Vigor' }, strong: { text: '+3 Might', worth: 0 }, quick: { text: 'Moves 1 square further', stats: {}, worth: 0.05 }, precise: { text: '+10% crit chance' }, fleet: {},
  deadly: { text: '+5% crit chance, and their crits do 125% more damage, not 50%', perks: { critUp: 0.75 }, worth: 0.05 }, gifted: { text: 'Gift up a letter grade, and their ability is 35% stronger' }, hardy: { perks: { tough: 20 }, worth: 0.1 }, stormborn: { text: '+8% dodge', worth: 0 },
  titan: {}, ageless: {}, prodigy: { text: 'Full adult strength from 16 and 15% more for life' }, unshakable: { text: '+8% Health' , rarity: 'common' }, executioner: { text: '15% more damage' },
});
for (const s of Object.values(signs)) delete s.fight; // what they did in the auto-battle's own moments
const gear = keep(K.gear, {
  whetstone: {}, plate: { text: '+{armor} Armor: weapons do {armor}% less to them, magic the same' }, boots: { text: 'Moves 1 square further', stats: {}, move: 1, worth: 0.05 }, focus: { text: 'Their ability is {gift}% stronger' }, vial: { perks: 'vial', worth: 0.06 },
  crest: { text: '+{guard} Health in every fight', guard: 45, worth: 0 }, fang: { perks: 'fang', worth: 0.03 },
  twinned: { text: 'Their basic attack lands a second time at {twinned}% strength', perks: 'twin' , worth: 0.12 }, axe: { perks: 'finish', worth: 0.09 }, phoenix: { text: 'The first blow that would down them leaves them at {phoenix}% Health instead. Burns up when it does', perks: 'rise' },
});
const T = C.TRAITS, D = C.DISCIPLINES;
export const ERA_GRID = {
  ...ERA8,
  era: { ...ERA8.era, years: 8, bossEvery: 8 },
  roster: { ...ERA8.roster, deathOnDown: 99, downedCard: 'deaths' }, // a downed fighter misses a year, and nobody dies
  growth: { ...ERA8.growth, signature: 0.3 },
  combat: { ...K, signs, gear, rules: { ...K.rules, honed: 20 },
    abilities: Object.fromEntries(Object.entries(GRID.classes).map(([cls, c]) => [c.ability, { ...GRID.abilities[c.ability], cls, type: 'regular', damage: true, slot: undefined }])) },
  content: {
    ...C,
    DISCIPLINES: Object.fromEntries(Object.entries({ warrior: 'Stands in front and holds the ground', paladin: 'Tough, and takes a turn away from the worst of them', rogue: 'Quick, and always ends up behind somebody', hunter: 'Shoots from 2 to 4 squares away', mage: 'Burns a crowd from 3 squares away; frail', priest: 'Keeps the squad standing' }).map(([k, identity]) => [k, { ...D[k], name: GRID.classes[k].name, identity }])),
    CLASSES: Object.fromEntries(Object.entries(C.CLASSES).map(([g, l]) => [g, { ...l, warrior: { ...l.warrior, name: 'Knight' } }])),
    DOMAINS: Object.fromEntries(Object.entries(C.DOMAINS).map(([k, d]) => [k, { ...d, identity: '' }])),
    TRAITS: { ...T, battlehardened: { ...T.battlehardened, text: 'Weapons do 10% less to them, magic the same' }, gifttouched: { ...T.gifttouched, text: 'Their ability is 15% stronger' }, scarred: { ...T.scarred, text: '+2 Vigor' }, laststanding: { ...T.laststanding, text: 'Once a fight, the first killing blow leaves them standing at 1 Health' } },
    CLASS_TAGS: { mentor: { name: "Mentor's class", short: 'hits 10% harder', text: 'A mentor or the fighter they squired under has this class: hits 10% harder' }, parent: C.CLASS_TAGS.parent, fit: { name: 'Natural fit', short: 'ability +10%', text: 'The ability is 10% stronger' } },
    MASTERIES: { signature: { name: 'Ability mastery', text: 'Their ability is 30% stronger' }, paragon: C.MASTERIES.paragon, teacher: C.MASTERIES.teacher },
  },
  real: {
    ...ERA8.real,
    identities: ENEMIES, bosses: { 1: { ...ERA8.real.bosses[1], name: BOSS.name } },
    foes: { ...ERA8.real.foes, sizes: Object.fromEntries(Array.from({ length: 8 }, (_, i) => [i + 1, [4]])), later: {} },
    traits: { ...ERA8.real.traits, gifttouched: 0.15 },
  },
  ui: { ...ERA8.ui },
  tune: {
    health: 1.05 * GRID.health.mine,                 // the era's health numbers to the board's
    power: 1.54,                  // the era's power numbers to the board's: an ordinary fighter of year 1 hits for what the class sheet says
    rank: 0.15,                   // "Their ability grows" at a growth moment
    gift: 0.014,                  // each point of Gift above par, on the ability
    // % of the enemy's own health and power, year by year, and then by which enemy it is. Year 8 is the Warlord
    years: { 1: 94, 2: 98, 3: 101, 4: 104, 5: 107, 6: 109, 7: 111, 8: 100 },
    enemy: { wall: 107, pack: 109, brute: 113, line: 124, coven: 117, shades: 116, duo: 111, boss: 120 },
  },
};
