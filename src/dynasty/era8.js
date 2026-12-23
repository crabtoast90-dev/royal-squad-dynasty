// The eight-year era with real fights: every number and all content that differs from the 20-year
// prototype (data.js, content.js), which stays as it was. The fight's own numbers (damage tiers,
// class sheet, abilities) are in src/combat/data.js; this file turns people into fighters and sets
// the enemy. The rules that read it are in kit.js and sim.js. Change numbers here by name;
// ?tune=real.foes.power.8:120 tries one, `npm run sim` reports what it does.
import { DYNASTY } from './data.js';
import { COMBAT } from '../combat/data.js';
import * as CONTENT from './content.js';

const D = CONTENT.DOMAINS;
const plain = (names) => Object.fromEntries(Object.entries(names).map(([k, v]) => [k, { name: v, text: '' }]));
const CLASS_NAMES = { warrior: 'Warrior', rogue: 'Rogue', mage: 'Mage', hunter: 'Hunter', priest: 'Priest', paladin: 'Paladin' };

const content = {
  cloaks: true, // under 16, a small hooded figure stands in for the portrait (portrait.js)
  ...CONTENT,
  SPOILS: { ...CONTENT.SPOILS, banners: { name: 'New banners', text: 'Placeholder: +1 bond between every pair fielded next battle, and +8% damage', next: { bond: 1, dmg: 0.08 } }, bandages: { ...CONTENT.SPOILS.bandages, text: 'Placeholder: every fighter starts the next battle with a Shield of 11', next: { shield: 7 } } }, // measured: the four are now worth about the same
  // The gifts keep their names, hair and identity; their ability is now the gift's Regular Action.
  // The Fire gift's was called Fireball. The Mage has a Fireball of its own, so the gift's is Wildfire *(my call)*.
  DOMAINS: Object.fromEntries(Object.entries({ fire: 'wildfire', frost: 'icelance', storm: 'chainlight', light: 'holylight' })
    .map(([g, k]) => [g, { ...D[g], action: k, ability: { name: COMBAT.abilities[k].name, text: COMBAT.abilities[k].text } }])),
  // The combat prototype's six classes. main: the stat that sets how hard the class's own actions hit or heal *(my call)*.
  DISCIPLINES: {
    warrior: { name: 'Warrior', main: 'might', row: 'F', identity: 'Holds the front row and takes hits for the back row' },
    paladin: { name: 'Paladin', main: 'vigor', row: 'F', identity: 'Front row: strikes back, steals points, protects the squad' },
    rogue: { name: 'Rogue', main: 'finesse', row: 'F', identity: 'Fast crits that finish off the wounded' },
    hunter: { name: 'Hunter', main: 'finesse', row: 'B', identity: 'Acts first, Marks a target for the whole squad' },
    mage: { name: 'Mage', main: 'gift', row: 'B', identity: 'The most damage, spread around; frail' },
    priest: { name: 'Priest', main: 'gift', row: 'B', identity: 'Keeps the squad standing' },
  },
  CLASSES: { fire: plain(CLASS_NAMES), frost: plain(CLASS_NAMES), storm: plain(CLASS_NAMES), light: plain(CLASS_NAMES) },
  // The same three bonuses, saying what they do in the real fight.
  TRAITS: { ...CONTENT.TRAITS, tactician: { ...CONTENT.TRAITS.tactician, text: '+20% damage with an ally of bond 4 or more in the squad' }, gifttouched: { ...CONTENT.TRAITS.gifttouched, text: 'The gift action is 30% stronger' }, scarred: { ...CONTENT.TRAITS.scarred, gained: 'Was Downed', text: '+2 Vigor. Each time they are Downed costs them the next fight; the third is death' } },
  CLASS_TAGS: {
    mentor: { name: "Mentor's class", short: 'class actions +10%', text: 'A mentor or the fighter they squired under has this class: its actions hit and heal 10% harder' },
    parent: { name: "Parent's class", short: '+2 to its main stat', text: "+2 to that class's main stat" },
    fit: { name: 'Natural fit', short: 'gift action +10%', text: 'The gift action is 10% stronger' },
  },
  MASTERIES: {
    signature: { name: 'Signature', text: 'The gift action is 50% stronger' },
    secondwind: { name: 'Second wind', text: 'Once per battle, act again after a kill' },
    paragon: { name: 'Paragon', text: "+4 to the class's main stat" },
    teacher: { name: 'Teacher', text: 'Children who squire under this fighter gain double' },
  },
  MILESTONES: {
    ...CONTENT.MILESTONES,
    giftwakes: { ...CONTENT.MILESTONES.giftwakes, reveal: 'The gift and its grade' }, // hair waits for the real portraits: the stand-ins do not follow the gift
    comingofage: { ...CONTENT.MILESTONES.comingofage, reveal: 'Everything about them', pick: 'A class' },
    seasoned: { ...CONTENT.MILESTONES.seasoned, pick: 'What they learn' },
    mastery: { ...CONTENT.MILESTONES.mastery, pick: 'What they master' },
  },
};

export const ERA8 = {
  ...DYNASTY,
  content,
  pairing: { ...DYNASTY.pairing, marriedTogether: 0.2 }, // at 0.1 marrying two fighters was never worth it
  combat: COMBAT,
  era: { ...DYNASTY.era, years: 8, bossEvery: 8 },
  simEras: 1000,
  aging: { ...DYNASTY.aging, youngFactor: 0.95 }, // strength at 16 (0.8 in the 20-year version): with eight years, a child you raised should be worth fielding soon *(my call)*
  roster: { ...DYNASTY.roster, stepDownChoices: 8, downedCard: 'deaths' }, // stepDownChoices: anyone but the newcomer ("Let me retire anyone", Brian, 2026-12-23). downedCard: only a death gets a card; an injury is told on the after-fight page *(my call)*. 'all' brings the others back

  real: {
    // ---- what a class starts with at 16: two Regular Actions and one Reaction *(my call)*.
    // later: what is left to unlock, in the order a starting adult is taken to have learned them.
    kits: {
      warrior: { start: ['slash', 'stunning', 'protector'], later: ['parry', 'momentous', 'enrage'] },
      rogue: { start: ['stab', 'shadowstep', 'followup'], later: ['executor', 'knives', 'stealth'] },
      mage: { start: ['fireball', 'missile', 'iceblock'], later: ['flamestrike', 'resonance', 'counterspell'] },
      hunter: { start: ['shoot', 'rain', 'mark'], later: ['teamup', 'deadly', 'pack'] },
      priest: { start: ['heal', 'nosferatu', 'mending'], later: ['nova', 'resurrection', 'bless'] },
      paladin: { start: ['consecration', 'hammer', 'retribution'], later: ['aura', 'layhands', 'vengeance'] },
    },
    quietAges: [4, 12], // no card at these ages for a child who cannot reach 16 in this era (empty: every card comes)
    unlockAges: [20, 24, 28], // one unlock each; at 32 and later a card still offers whatever is left
    maxGrowth: 4, // the most a growth card offers: every locked action, then the traits earned in battle

    // ---- from a person to a fighter. A stat of 8 is the class sheet as written; each point above or below changes it by this.
    // The Rating (and what the scripted players go by): how much a class's own actions are worth, and what each unlock adds.
    // Measured by replaying fights with and without each (2026-12-23); the first guesses rated Warriors far too high and Mages too low.
    rating: {
      offence: { warrior: 0.55, rogue: 1.05, mage: 1.6, hunter: 1.45, priest: 0.95, paladin: 0.75 },
      actions: { counterspell: 0.14, deadly: 0.14, momentous: 0.13, parry: 0.12, aura: 0.12, pack: 0.11, nova: 0.11, bless: 0.1, flamestrike: 0.1, layhands: 0.1, knives: 0.09, executor: 0.08, teamup: 0.08, resurrection: 0.06, enrage: 0.04, resonance: 0.04, stealth: 0.03, vengeance: 0.03 },
    },
    traits: { tactician: 0.2, gifttouched: 0.3 }, // the two general traits that were too weak to pick (0.1 and 0.15 before)
    stats: { par: 8, power: 0.03, gift: 0.04, health: 0.03, crit: 0.8, agility: 0.6, dodge: 0.3 },
    rankPower: 0.1, // Mentor's class: +10%
    shieldPerSupply: 1.5, // Field dressings: 7 x this = the Shield each fighter starts with (11, which their text says)

    // ---- the enemy, year by year. size: units. health and power: % of the class sheet. reactions: how many the squad knows between them, per enemy (a boss's own are extra).
    foes: {
      // How many a side, drawn from this list each year: "fights of varying unit size ... as little as 2 or 3 ... some use all 6 slots. Boss fights will trend towards more" (Brian, 2026-12-23)
      sizes: { 1: [2, 3], 2: [3, 4], 3: [2, 3, 4, 5], 4: [3, 4, 5, 6], 5: [2, 4, 5, 6], 6: [3, 4, 5, 6], 7: [2, 3, 4, 5, 6], 8: [4, 5, 6, 6] },
      bySize: { 2: 0.8, 3: 0.92, 4: 0.96, 5: 0.97, 6: 0.95 }, // enemy health and power by how many a side (not the boss's fight), so a fight of two is about as hard as a fight of six *(my call)*
      ease: 0.85, // "It's a little too hard right now, lets lower enemy stats by 15%" (Brian, 2026-12-23): health and power, the boss too
      health: { 1: 120, 2: 126, 3: 162, 4: 186, 5: 205, 6: 214, 7: 220, 8: 228 }, // years 1 and 2: "Half their HP" (Brian, 2026-12-23). From year 3: harder since anyone can be retired (R6) *(my call)*
      power: { 1: 108, 2: 110, 3: 95, 4: 97, 5: 89, 6: 93, 7: 89, 8: 78 },
      reactions: { 1: 0.67, 2: 0.67, 3: 0.75, 4: 0.75, 5: 0.75, 6: 0.75, 7: 0.75, 8: 0.33 },
      boss: { health: 943, power: 109, crit: 15, agility: 60 }, // the boss's own numbers (health is points, not %)
    },

    // The combat prototype's four squads. The 3s are its own; the others are made from its 3s and 6s *(my call)*.
    squads: {
      2: [
        ['Shield Wall', 'A Warrior in front, and a Priest who keeps them standing.', 'F2 warrior, B2 priest'],
        ['Ember Court', 'A Mage burns whoever they can reach; a Paladin stands in the way.', 'F2 paladin, B2 mage'],
        ['Night Knives', 'Two Rogues: they go for your back row.', 'F1 rogue, F3 rogue'],
        ['The Hunt', 'The Hunter Marks a target; the Rogue finishes it.', 'F2 rogue, B2 hunter'],
      ],
      3: [
        ['Shield Wall', 'The Warrior takes hits for the back row and the Priest patches them up.', 'F2 warrior, F1 paladin, B2 priest'],
        ['Ember Court', 'Two Mages burn everyone behind a Warrior who protects them.', 'F2 warrior, B1 mage, B3 mage'],
        ['Night Knives', 'Two Rogues and a Priest: they go for your back row.', 'F1 rogue, F3 rogue, B2 priest'],
        ['The Hunt', 'Hunters Mark a target and everyone piles on.', 'F2 paladin, B1 hunter, B3 hunter'],
      ],
      4: [
        ['Shield Wall', 'Two in front take the hits; the Priest and the Mage work behind them.', 'F2 warrior, F1 paladin, B2 priest, B1 mage'],
        ['Ember Court', 'Two Mages burn everyone; a Warrior and a Paladin stand in the way.', 'F1 warrior, F3 paladin, B1 mage, B3 mage'],
        ['Night Knives', 'Rogues jump your back row while a Hunter softens the front.', 'F1 rogue, F3 rogue, B2 priest, B3 hunter'],
        ['The Hunt', 'Hunters Mark a target; the Rogue finishes it.', 'F2 paladin, F3 rogue, B1 hunter, B3 hunter'],
      ],
      5: [
        ['Shield Wall', 'Three in front take the hits; the Priest and the Mage work behind them.', 'F1 paladin, F2 warrior, F3 warrior, B1 mage, B2 priest'],
        ['Ember Court', 'Two Mages burn everyone; a Priest heals the two who stand in the way.', 'F1 warrior, F3 paladin, B1 mage, B2 priest, B3 mage'],
        ['Night Knives', 'Rogues jump your back row while a Hunter and a Warrior hold the front.', 'F1 rogue, F2 warrior, F3 rogue, B2 priest, B3 hunter'],
        ['The Hunt', 'Hunters Mark a target; the Rogue finishes it. The Priest heals.', 'F2 paladin, F3 rogue, B1 hunter, B2 priest, B3 hunter'],
      ],
      6: [
        ['Shield Wall', 'A full front row takes the hits, with every kind of help behind it.', 'F1 paladin, F2 warrior, F3 warrior, B1 mage, B2 priest, B3 hunter'],
        ['Ember Court', 'Two Mages burn everyone behind a full front row.', 'F1 warrior, F2 rogue, F3 paladin, B1 mage, B2 priest, B3 mage'],
        ['Night Knives', 'Rogues jump your back row while the rest wear down the front.', 'F1 rogue, F2 warrior, F3 rogue, B1 mage, B2 priest, B3 hunter'],
        ['The Hunt', 'Hunters Mark a target and everyone piles on.', 'F1 rogue, F2 paladin, F3 warrior, B1 hunter, B2 priest, B3 hunter'],
      ],
      boss: {
        4: ['The boss', 'One huge fighter and three guards. The boss hits the whole front row, then one of you very hard, and may block an attack each round.', 'F2 boss, F1 paladin, B1 mage, B3 priest'],
        5: ['The boss', 'One huge fighter and four guards. The boss hits the whole front row, then one of you very hard, and may block an attack each round.', 'F2 boss, F1 paladin, F3 warrior, B1 mage, B3 priest'],
        6: ['The boss', 'One huge fighter and five guards. The boss hits the whole front row, then one of you very hard, and may block an attack each round.', 'F2 boss, F1 paladin, F3 warrior, B1 mage, B2 priest, B3 hunter'],
      },
    },
    bossUnit: { cls: 'warrior', name: 'The Boss', order: ['consecration', 'stunning', 'momentous'], reactions: ['parry', 'retribution'] },
    // The family is rolled anew for every era (family.js). missing: what a fighter over 28 has not learned, by class; traits: what they took instead.
    family: { missing: { warrior: 'parry', rogue: 'executor', mage: 'flamestrike', hunter: 'deadly', priest: 'nova', paladin: 'layhands' }, traits: ['battlehardened', 'gifttouched', 'inspiring', 'swift', 'keeneye', 'tactician'] },
    deeds: { veteran: 10, untouched: 3, savior: 3 }, // how many battles or saves earn each trait (the pitch's own counts)
  },

  // The starting roster's template: ages, family tree and who is married are used as they are; names, sexes, classes, gifts, houses and
  // traits are rolled anew for each era (family.js). Ages put a growth moment in every year, and three children come of age (years 3, 5 and 7).
  // Fighters under 28 know what their age implies (one unlock each at 20 and 24). The five over 28 took a trait at one of
  // their growth moments instead, so everyone still has something to learn: missing is what, trait is what they took *(my call)*.
  start: [
    { key: 'e1', name: 'Agnes', sex: 'f', age: 66, house: 'ashford', gift: 'fire', discipline: 'mage', role: 'elder' },
    { key: 'e2', name: 'Ulric', sex: 'm', age: 63, house: 'dawnmere', gift: 'light', discipline: 'paladin', role: 'elder' },
    { key: 'a1', name: 'Garrick', sex: 'm', age: 40, house: 'ashford', gift: 'fire', discipline: 'warrior', role: 'fighter', missing: 'parry', trait: 'battlehardened' },
    { key: 'a5', name: 'Roderick', sex: 'm', age: 39, house: 'ashford', gift: 'fire', discipline: 'mage', role: 'fighter', partner: 'a3', missing: 'flamestrike', trait: 'gifttouched' },
    { key: 'a3', name: 'Maud', sex: 'f', age: 35, house: 'dawnmere', gift: 'light', discipline: 'priest', role: 'fighter', partner: 'a5', missing: 'nova', trait: 'inspiring' },
    { key: 'a2', name: 'Osric', sex: 'm', age: 33, house: 'winterholt', gift: 'frost', discipline: 'paladin', role: 'fighter', partner: 'a4', missing: 'layhands', trait: 'swift' },
    { key: 'a4', name: 'Elinor', sex: 'f', age: 30, house: 'galewyn', gift: 'storm', discipline: 'hunter', role: 'fighter', partner: 'a2', missing: 'deadly', trait: 'keeneye' },
    { key: 'a6', name: 'Tamsin', sex: 'f', age: 22, house: 'winterholt', gift: 'frost', discipline: 'mage', role: 'fighter' },
    { key: 'a7', name: 'Corwin', sex: 'm', age: 21, house: 'galewyn', gift: 'storm', discipline: 'rogue', role: 'fighter' },
    { key: 'a8', name: 'Wren', sex: 'f', age: 19, house: 'dawnmere', gift: 'light', discipline: 'warrior', role: 'fighter' },
    { key: 't1', name: 'Edmund', sex: 'm', age: 14, house: 'ashford', parents: ['a1'], role: 'child' },
    { key: 't2', name: 'Isolde', sex: 'f', age: 12, house: 'dawnmere', parents: ['a3', 'a5'], role: 'child' },
    { key: 'k1', name: 'Hal', sex: 'm', age: 10, house: 'winterholt', parents: ['a2', 'a4'], role: 'child' },
    { key: 'k2', name: 'Agatha', sex: 'f', age: 7, house: 'ashford', parents: ['a3', 'a5'], role: 'child' },
    { key: 'k3', name: 'Maren', sex: 'f', age: 4, house: 'galewyn', parents: ['a2', 'a4'], role: 'child' },
    { key: 'k4', name: 'Osmund', sex: 'm', age: 1, house: 'dawnmere', parents: ['a3', 'a5'], role: 'child' },
  ],
  startBattlesPerYear: 0.4, // battles a starting fighter has already fought, per year since 16 *(my call)*

  // Brian's targets for this era (2026-12-23). npm run sim says pass or fail for each in BALANCE.md.
  targets: {
    ...DYNASTY.targets,
    bossWinSensible: { min: 50, max: 70 },
    bossWinRandom: { max: 25 },
    yearlyWin: { sensibleMin: 75, sensibleMax: 90 },
    unlockRuns: 90, // % of eras in which every character gets at least one action unlock
    eraMinutes: { min: 25, max: 40 },
    reactions: { ally: 1.5, enemy: 0.5 }, // "about 1.5 per allied character per fight and .5 per enemy character on average"
  },
  ui: { ...DYNASTY.ui, beat: { ...DYNASTY.ui.beat, rite: 2.6, inputHold: 0.6, burst: 0.35, burstMax: 1 }, rating: { per: 1 },
    // Letters instead of numbers (Brian, 2026-12-23). The lowest number that earns each, best first. A stat point is about one step.
    letters: {
      stat: [['S+', 22], ['S', 20], ['S-', 18], ['A+', 16], ['A', 14], ['A-', 13], ['B+', 12], ['B', 11], ['B-', 10], ['C+', 9], ['C', 8], ['C-', 7], ['D+', 6], ['D', 5], ['D-', 0]],
      rating: [['S+', 118], ['S', 112], ['S-', 106], ['A+', 100], ['A', 94], ['A-', 88], ['B+', 82], ['B', 76], ['B-', 71], ['C+', 66], ['C', 62], ['C-', 58], ['D+', 54], ['D', 50], ['D-', 0]],
    }, time: { card: 10, noPick: 4, classCard: 25, reveal: 5, setup: 45, report: 15, fight: 8, act: 3.35, react: 3.2 } },
  // Three sets for Brian to choose from: his -15% (2026-12-23) takes the sensible player's wins past the targets.
  candidates: {
    'Easy start, harder end': 'real.foes.ease:1,real.foes.health.1:102,real.foes.health.2:107,real.foes.health.3:138,real.foes.health.4:158,real.foes.health.5:185,real.foes.health.6:203,real.foes.health.7:220,real.foes.health.8:228,real.foes.power.1:92,real.foes.power.2:94,real.foes.power.3:81,real.foes.power.4:82,real.foes.power.5:80,real.foes.power.6:88,real.foes.power.7:89,real.foes.power.8:78', // -15% in years 1 to 4, -10% in 5, -5% in 6, nothing off in 7 and for the boss
    'Only 5% off': 'real.foes.ease:0.95',
    '15% off health only': 'real.foes.ease:1,real.foes.health.1:102,real.foes.health.2:107,real.foes.health.3:138,real.foes.health.4:158,real.foes.health.5:174,real.foes.health.6:182,real.foes.health.7:187,real.foes.health.8:194,real.foes.boss.health:802',
  },
};
