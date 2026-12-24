// One eight-year era with grid fights: the live era's own data (src/dynasty/era8.js) with what the grid changes. Numbers and words only.
// The rules that read `grid` are in rules.js. Nothing here is loaded by the live game.
import { ERA8 } from '../../dynasty/era8.js';
import { GRID } from '../data.js';

const C = ERA8.content, K = ERA8.combat, keep = (o, over) => Object.fromEntries(Object.entries(over).map(([k, v]) => [k, { ...o[k], ...v }]));

// ---- the board's table, for this era: the missions and the enemies are the board's own (src/grid/data.js)
export const YEAR_GRID = { ...GRID, boards: [] };

const signs = keep(K.signs, {
  nimble: { text: '+3 Finesse and +8% dodge', worth: 0 }, sturdy: { text: '+3 Vigor' }, strong: { text: '+3 Might', worth: 0 }, quick: { text: 'Moves 1 square further, and +2 Speed', stats: {}, speed: 2, worth: 0.04 }, precise: { text: '+10% crit chance' }, fleet: {},
  deadly: { text: '+5% crit chance, and their crits do 125% more damage, not 50%', perks: { critUp: 0.75 }, worth: 0.05 }, gifted: { text: 'Gift up a letter grade, and their ability is 35% stronger' }, hardy: { perks: { tough: 20 }, worth: 0.1 }, stormborn: { text: '+8% dodge', worth: 0 },
  titan: {}, ageless: {}, prodigy: { text: 'Full adult strength from 16 and 15% more for life' }, unshakable: { text: '+8% Health' , rarity: 'common' }, executioner: { text: '15% more damage' },
});
for (const s of Object.values(signs)) delete s.fight; // what they did in the auto-battle's own moments
const gear = keep(K.gear, {
  whetstone: {}, plate: { text: '+{armor} Armor: weapons do {armor}% less to them, magic the same' }, boots: { text: 'Moves 1 square further, and +2 Speed', stats: {}, move: 1, speed: 2, worth: 0.04 }, focus: { text: 'Their ability is {gift}% stronger' }, vial: { perks: 'vial', worth: 0.06 },
  crest: { text: '+{guard} Health in every fight', guard: 45, worth: 0 }, fang: { perks: 'fang', worth: 0.03 },
  twinned: { text: 'Their basic attack lands a second time at {twinned}% strength', perks: 'twin' , worth: 0.12 }, axe: { perks: 'finish', worth: 0.09 }, phoenix: { text: 'The first blow that would down them leaves them at {phoenix}% Health instead. Burns up when it does', perks: 'rise' },
});
const B = ERA8.real.boons, T = C.TRAITS, D = C.DISCIPLINES;
// A fight every second year, four in an era, the boss last (docs/GRID_NEXT.md, "Lets build this", Brian, 2026-12-24). What belongs to a year in the live
// era and is about fights is doubled here, or it would be worth half as much.
export const ERA_GRID = {
  ...ERA8,
  era: { ...ERA8.era, years: 8, bossEvery: 8 },
  roster: { ...ERA8.roster, deathOnDown: 99, downedCard: 'deaths' }, // a downed fighter misses a year, and nobody dies
  growth: { ...ERA8.growth, signature: 0.3 },
  pairing: { ...ERA8.pairing, bondPerBattle: 2 * ERA8.pairing.bondPerBattle },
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
    identities: GRID.sides, bosses: { 1: { ...ERA8.real.bosses[1], name: GRID.foes.warlord.name } },
    deeds: { veteran: 7, untouched: 2, savior: 3 },
    economy: { ...ERA8.real.economy, win: 32, loss: 18, shopYears: [3, 5, 7] },
    boons: { ...B, medics: { ...B.medics, text: 'The injured are healed and can fight, and for two fights nobody who falls misses the next one' }, sword: { ...B.sword, text: 'A strong mercenary can take a place in the next fight. They leave after it' } },
    foes: { ...ERA8.real.foes, sizes: Object.fromEntries(Array.from({ length: 8 }, (_, i) => [i + 1, [5]])), later: {} },
    traits: { ...ERA8.real.traits, gifttouched: 0.15 },
  },
  ui: { ...ERA8.ui },
  tune: {
    health: 1.05 * GRID.health.mine,                 // the era's health numbers to the board's
    power: 1.54,                  // the era's power numbers to the board's: an ordinary fighter of year 1 hits for what the class sheet says
    rank: 0.15,                   // "Their ability grows" at a growth moment
    gift: 0.014,                  // each point of Gift above par, on the ability
    speed: 0.2,                   // Speed from each point of Finesse above par
    // ---- experience. A fight's enemies are of the year's level, a captain two above, the boss three (sim.js).
    foeLevel: { 2: 3, 4: 6, 6: 9, 8: 12 },
    past: 0.13,                   // levels someone has already, for each year since 16, when the family starts
    child: 0.5,                   // a child comes of age with this share of their stronger parent's level
    // chance in 100 that a level raises each number: the class's own (GRID.level.by), and this much for each letter grade they were born with above C
    born: { health: 9, power: 9, speed: 9, ap: 9 }, par: 3,
    // % of the enemy's health and hits, year by year
    years: { 2: { by: 121, hit: 127 }, 4: { by: 128, hit: 131 }, 6: { by: 141, hit: 145 }, 8: { by: 162, hit: 172 } },
  },
};
