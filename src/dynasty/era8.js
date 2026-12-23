// The eight-year era with real fights: every number and all content that differs from the 20-year
// prototype (data.js, content.js), which stays as it was. The fight's own numbers (damage tiers,
// class sheet, abilities) are in src/combat/data.js; this file turns people into fighters and sets
// the enemy. The rules that read it are in kit.js and sim.js. Change numbers here by name;
// ?tune=real.foes.power.8:120 tries one, `npm run sim` reports what it does.
import { DYNASTY } from './data.js';
import { COMBAT } from '../combat/data.js';
import { IDENTITIES, UNITS } from './identities.js';
import * as CONTENT from './content.js';

const D = CONTENT.DOMAINS;
const plain = (names) => Object.fromEntries(Object.entries(names).map(([k, v]) => [k, { name: v, text: '' }]));
const CLASS_NAMES = { warrior: 'Warrior', rogue: 'Rogue', mage: 'Mage', hunter: 'Hunter', priest: 'Priest', paladin: 'Paladin' };

const content = {
  cloaks: true, // under 16, a small hooded figure stands in for the portrait (portrait.js)
  ...CONTENT,
  EVENTS: { ...CONTENT.EVENTS, spoils: { name: 'Spoils' }, rally: { name: 'After the loss' }, shop: { name: 'The shop' }, training: { name: 'Intensive training' }, drill: { name: 'Intensive training' }, drillpick: { name: 'Intensive training' }, secondchance: { name: 'Second chance' } },
  SPOILS: { ...CONTENT.SPOILS },
  // The gifts keep their names, hair and identity; their ability is now the gift's Regular Action.
  // The Fire gift's was called Fireball. The Mage has a Fireball of its own, so the gift's is Wildfire *(my call)*.
  DOMAINS: Object.fromEntries(Object.entries({ fire: 'wildfire', frost: 'icelance', storm: 'chainlight', light: 'holylight' })
    .map(([g, k]) => [g, { ...D[g], action: k, ability: { name: COMBAT.abilities[k].name, text: COMBAT.abilities[k].text } }])),
  // The combat prototype's six classes. main: the stat that sets how hard the class's own actions hit or heal *(my call)*.
  DISCIPLINES: {
    warrior: { name: 'Warrior', main: 'might', row: 'F', identity: 'Holds the front row and hits hard' },
    paladin: { name: 'Paladin', main: 'vigor', row: 'F', identity: 'Front row: tough, strikes back and protects the squad' },
    rogue: { name: 'Rogue', main: 'finesse', row: 'F', identity: 'Fast crits that finish off the wounded' },
    hunter: { name: 'Hunter', main: 'finesse', row: 'B', identity: 'Acts first, and strikes hard from the back row' },
    mage: { name: 'Mage', main: 'gift', row: 'B', identity: 'The most damage, spread around; frail' },
    priest: { name: 'Priest', main: 'gift', row: 'B', identity: 'Keeps the squad standing' },
  },
  CLASSES: { fire: plain(CLASS_NAMES), frost: plain(CLASS_NAMES), storm: plain(CLASS_NAMES), light: plain(CLASS_NAMES) },
  // The same three bonuses, saying what they do in the real fight.
  // Hardy, Prodigy, Quick, Strong-boned and Late bloomer are signatures now, or gone (DECISIONS.md, R8); Devoted and Restless stay, as
  // temperaments that only matter for marriage. Two names gave way so nothing on screen is called the same as something else *(my call)*.
  UPBRINGINGS: { ...CONTENT.UPBRINGINGS, wild: { name: 'Raised wild', text: '+1 to three random stats', randomStats: 3, each: 1 } },
  TRAITS: { ...CONTENT.TRAITS, steadfast: { ...CONTENT.TRAITS.steadfast, name: 'Stalwart' }, tactician: { ...CONTENT.TRAITS.tactician, text: '+20% damage with an ally of bond 4 or more in the squad' }, gifttouched: { ...CONTENT.TRAITS.gifttouched, text: 'The gift action is 30% stronger' }, scarred: { ...CONTENT.TRAITS.scarred, gained: 'Was Downed', text: '+2 Vigor. Each time they are Downed costs them the next fight; the third is death' } },
  CLASS_TAGS: {
    mentor: { name: "Mentor's class", short: 'class actions +10%', text: 'A mentor or the fighter they squired under has this class: its actions hit and heal 10% harder' },
    parent: { name: "Parent's class", short: '+2 to its main stat', text: "+2 to that class's main stat" },
    fit: { name: 'Natural fit', short: 'gift action +10%', text: 'The gift action is 10% stronger' },
  },
  MASTERIES: {
    signature: { name: 'Gift mastery', text: 'Gift actions are 50% stronger' },
    secondwind: { name: 'Second wind', text: 'Once per battle, act again after a kill' },
    paragon: { name: 'Paragon', text: "+4 to the class's main stat" },
    teacher: { name: 'Teacher', text: 'Children who squire under this fighter gain double' },
  },
  MILESTONES: {
    ...CONTENT.MILESTONES,
    firststeps: { ...CONTENT.MILESTONES.firststeps, reveal: 'One of the four stats' },
    squire: { ...CONTENT.MILESTONES.squire, reveal: 'One more stat' },
    giftwakes: { ...CONTENT.MILESTONES.giftwakes, reveal: 'The gift and its grade' }, // hair waits for the real portraits: the stand-ins do not follow the gift
    comingofage: { ...CONTENT.MILESTONES.comingofage, reveal: 'Everything about them', pick: 'A class' },
    seasoned: { ...CONTENT.MILESTONES.seasoned, pick: 'What they learn' },
    mastery: { ...CONTENT.MILESTONES.mastery, pick: 'What they master' },
  },
};

// What having an action ready adds to the Rating (0.1 = 10%). Measured (scripts/worth.mjs).
export const ACTION_WORTH = {
  reckless: 0.11, momentous: 0.11, parry: 0.09, slash: 0.09, retaliate: 0.08, enrage: 0.07, breath: 0.05, bloodlust: 0.05, cleave: 0.04, protector: 0.04,
  stunning: 0.04, brace: 0.03, knives: 0.13, evasion: 0.13, twinstrike: 0.11, followup: 0.09, eviscerate: 0.09, executor: 0.07, shadowstep: 0.06, opportunist: 0.06,
  stab: 0.05, vanish: 0.04, poisoned: 0.04, stealth: 0.03, missile: 0.16, flamestrike: 0.11, iceblock: 0.1, pyroblast: 0.1, fireball: 0.09, counterspell: 0.08,
  backlash: 0.08, manashield: 0.07, bolt: 0.05, spellecho: 0.05, resonance: 0.04, barrage: 0.02, covering: 0.13, twinshot: 0.11, piercing: 0.11, deadly: 0.1,
  pack: 0.09, quickdraw: 0.09, shoot: 0.08, mark: 0.06, volley: 0.06, rain: 0.05, eagleeye: 0.04, teamup: 0.02, nova: 0.18, guardian: 0.09,
  resurrection: 0.09, smite: 0.09, sanctuary: 0.08, mending: 0.08, renew: 0.08, wrath: 0.08, bless: 0.07, nosferatu: 0.05, heal: 0.04, purify: 0.02,
  aura: 0.11, crusader: 0.1, retribution: 0.09, judgment: 0.08, oath: 0.08, hammer: 0.07, faith: 0.06, layhands: 0.05, devotion: 0.05, rebuke: 0.05,
  consecration: 0.04, vengeance: 0.03, avenge: 0.05, strike: 0.03, takecover: 0.02, defend: 0, focus: 0, combust: 0.1, inferno: 0.09, flamelash: 0.08,
  pyre: 0.07, wildfire: 0.06, flareup: 0.05, fanflames: 0.05, cinderrain: 0.04, cauterize: 0.02, icebreaker: 0.1, blizzard: 0.09, coldsnap: 0.08, icelance: 0.08,
  chilltouch: 0.05, frostguard: 0.05, frostbreath: 0.04, frostward: 0.04, glacialwall: 0.03, tempest: 0.14, stormspear: 0.1, thunderbolt: 0.08, firstbolt: 0.08, arc: 0.05,
  chainlight: 0.05, shock: 0.04, thunderclap: 0.03, slipstream: 0.03, sunburst: 0.15, truelight: 0.1, sunlance: 0.07, soothing: 0.07, halo: 0.06, cleansing: 0.06,
  vigil: 0.05, holylight: 0.05, daybreak: 0.05,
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
    // ---- signatures: where a child's comes from (%), and how often two (depth.js has the signatures themselves). From the content sheet.
    signs: { weights: { mother: 35, father: 35, fresh: 30 }, genetic: 1.5, fresh: { common: 70, rare: 25, epic: 5 }, double: 0.02, ageless: 0.01 }, // ageless: stronger by this a year, instead of weaker *(my call)*
    reactSlots: 3,
    // ---- gold, equipment, the shop and training (depth pass, stage 2). From the content sheet; the numbers are *(my call)*.
    economy: {
      start: 20, win: 15, loss: 8, // gold in the purse in year 1; for a won year; for a lost one. A purse for about two pieces a visit
      price: { common: 20, rare: 30, epic: 45 }, rarity: { common: 55, rare: 33, epic: 12 }, // rarity: the odds (%) of each piece in the spoils and the shop
      shopYears: [3, 6], shopSize: 5, trainYears: [2, 4, 6, 8], trainStat: 3, // trainStat: points for "a grade" (C to B)
      heirloom: 0.1, // a piece carried by a second generation of the same family is this much stronger
    },
    // Rally boons: one of three after a loss.
    boons: {
      vengeance: { name: 'Vengeance', text: 'The whole squad deals 20% more damage for the next two fights', fights: 2, dmg: 0.2 },
      medics: { name: 'Field medics', text: 'The injured are healed and can fight next year, and for two fights nobody who falls misses a year', fights: 2 },
      sword: { name: 'Hired sword', text: 'A strong mercenary can take a place in next year\'s squad. They leave after the fight', choices: 4, better: 3 },
      secondchance: { name: 'Second chance', text: 'One more growth moment next year, for a fighter you choose' },
    },
    identities: IDENTITIES, units: UNITS, // the enemies' own sheets, by name
    quietAges: [4, 12], // no card at these ages for a child who cannot reach 16 in this era (empty: every card comes)
    unlockAges: [20, 24, 28], // one unlock each; at 32 and later a card still offers whatever is left
    maxGrowth: 4, // the most a growth card offers: every locked action, then the traits earned in battle

    // ---- from a person to a fighter. A stat of 8 is the class sheet as written; each point above or below changes it by this.
    // The Rating (and what the scripted players go by): how much a class's own actions are worth, and what each unlock adds.
    // Measured by replaying fights with and without each (2026-12-23); the first guesses rated Warriors far too high and Mages too low.
    rating: {
      offence: { warrior: 0.55, rogue: 1.05, mage: 1.6, hunter: 1.45, priest: 0.95, paladin: 0.75 },
      actions: ACTION_WORTH, honed: 0.028, // honed: what a mastered action adds
    },
    healthUp: 1.3, // "Damage is too high/characters are too squishy, lets increase health across the board by about 30% without compensating damage" (Brian, 2026-12-23): both sides
    traits: { tactician: 0.2, gifttouched: 0.3 }, // the two general traits that were too weak to pick (0.1 and 0.15 before)
    stats: { par: 8, power: 0.03, gift: 0.04, health: 0.03, crit: 0.8, agility: 0.6, dodge: 0.3 },
    rankPower: 0.1, // Mentor's class: +10%

    // ---- the enemy, year by year. size: units. health and power: % of the class sheet. reactions: how many the squad knows between them, per enemy (a boss's own are extra).
    foes: {
      // How many a side, drawn from this list each year: "fights of varying unit size ... as little as 2 or 3 ... some use all 6 slots. Boss fights will trend towards more" (Brian, 2026-12-23)
      sizes: { 1: [2, 3], 2: [3, 4], 3: [2, 3, 4, 5], 4: [3, 4, 5, 6], 5: [2, 4, 5, 6], 6: [3, 4, 5, 6], 7: [2, 3, 4, 5, 6], 8: [4, 5, 6, 6] },
      // the enemy squad's grade each year: the average Rating a squad needs to win half the time (npm run grade; Brian's difficulty rating)
    grade: { 1: 84, 2: 90, 3: 93, 4: 96, 5: 98, 6: 101, 7: 104, 8: 108 },
    huge: 1.25, hugePower: { 2: 1.1, 3: 1.35, 4: 1.1, 5: 1.25, 6: 1.4 }, // a Champion: health for as many as they stand for, times this; power by how many you field
      ease: 1, // "Fights are too easy now, we can undo the 15% nerf to enemies" (Brian, 2026-12-23, after 0.85 the same day): health and power, the boss too
      health: { 1: 236, 2: 280, 3: 339, 4: 370, 5: 434, 6: 463, 7: 500, 8: 287 }, // years 1 and 2: "Half their HP" (Brian, 2026-12-23). From year 3: harder since anyone can be retired (R6) *(my call)*
      power: { 1: 158, 2: 170, 3: 143, 4: 140, 5: 135, 6: 143, 7: 138, 8: 89 },
      reactions: { 1: 0.67, 2: 0.67, 3: 0.75, 4: 0.75, 5: 0.75, 6: 0.75, 7: 0.75, 8: 0.33 },
      boss: { health: 1186, power: 121, crit: 15, agility: 60 }, // the boss's own numbers (health is points, not %)
    },

    // The boss's guard, by how many a side. Every other year's enemy is in identities.js.
    boss: {
      4: ['The boss', 'One huge fighter and three guards. The boss hits the whole front row, then one of you very hard, and may block an attack each round.', 'F2 boss, F1 paladin, B1 mage, B3 priest'],
      5: ['The boss', 'One huge fighter and four guards. The boss hits the whole front row, then one of you very hard, and may block an attack each round.', 'F2 boss, F1 paladin, F3 warrior, B1 mage, B3 priest'],
      6: ['The boss', 'One huge fighter and five guards. The boss hits the whole front row, then one of you very hard, and may block an attack each round.', 'F2 boss, F1 paladin, F3 warrior, B1 mage, B2 priest, B3 hunter'],
    },
    guards: { // what each class of guard knows, in the order they are dealt Reactions
      warrior: ['slash', 'stunning', 'protector', 'parry', 'momentous', 'enrage'], rogue: ['stab', 'shadowstep', 'followup', 'executor', 'knives', 'stealth'], mage: ['fireball', 'missile', 'iceblock', 'flamestrike', 'resonance', 'counterspell'],
      hunter: ['shoot', 'rain', 'mark', 'teamup', 'deadly', 'pack'], priest: ['heal', 'nosferatu', 'mending', 'nova', 'resurrection', 'bless'], paladin: ['consecration', 'hammer', 'retribution', 'aura', 'layhands', 'vengeance'],
    },
    bossUnit: { cls: 'warrior', name: 'The Boss', order: ['consecration', 'stunning', 'momentous'], reactions: ['parry', 'retribution'] },
    // The family is rolled anew for every era (family.js). traits: what a fighter over 28 took at one growth moment instead of an action.
    family: { traits: ['battlehardened', 'gifttouched', 'inspiring', 'swift', 'keeneye', 'tactician'] },
    deeds: { veteran: 10, untouched: 3, savior: 3 }, // how many battles or saves earn each trait (the pitch's own counts)
  },

  // The starting roster's template: ages, family tree and who is married are used as they are; names, sexes, classes, gifts, houses and
  // traits are rolled anew for each era (family.js). Ages put a growth moment in every year, and three children come of age (years 3, 5 and 7).
  // Fighters under 28 know what their age implies (one unlock each at 20 and 24). The five over 28 took a trait at one of
  // their growth moments instead, trait is which *(my call)*.
  start: [
    { key: 'e1', name: 'Agnes', sex: 'f', age: 66, house: 'ashford', gift: 'fire', discipline: 'mage', role: 'elder' },
    { key: 'e2', name: 'Ulric', sex: 'm', age: 63, house: 'dawnmere', gift: 'light', discipline: 'paladin', role: 'elder' },
    { key: 'a1', name: 'Garrick', sex: 'm', age: 40, house: 'ashford', gift: 'fire', discipline: 'warrior', role: 'fighter', trait: 'battlehardened' },
    { key: 'a5', name: 'Roderick', sex: 'm', age: 39, house: 'ashford', gift: 'fire', discipline: 'mage', role: 'fighter', partner: 'a3', trait: 'gifttouched' },
    { key: 'a3', name: 'Maud', sex: 'f', age: 35, house: 'dawnmere', gift: 'light', discipline: 'priest', role: 'fighter', partner: 'a5', trait: 'inspiring' },
    { key: 'a2', name: 'Osric', sex: 'm', age: 33, house: 'winterholt', gift: 'frost', discipline: 'paladin', role: 'fighter', partner: 'a4', trait: 'swift' },
    { key: 'a4', name: 'Elinor', sex: 'f', age: 30, house: 'galewyn', gift: 'storm', discipline: 'hunter', role: 'fighter', partner: 'a2', trait: 'keeneye' },
    { key: 'a6', name: 'Tamsin', sex: 'f', age: 22, house: 'winterholt', gift: 'frost', discipline: 'mage', role: 'fighter' },
    { key: 'a7', name: 'Corwin', sex: 'm', age: 21, house: 'galewyn', gift: 'storm', discipline: 'rogue', role: 'fighter', sibling: 'a6' },
    { key: 'a8', name: 'Wren', sex: 'f', age: 19, house: 'dawnmere', gift: 'light', discipline: 'warrior', role: 'fighter', under: 'a1' },
    { key: 't1', name: 'Edmund', sex: 'm', age: 14, house: 'ashford', parents: ['a1'], role: 'child' },
    { key: 't2', name: 'Isolde', sex: 'f', age: 12, house: 'dawnmere', parents: ['a3', 'a5'], role: 'child' },
    { key: 'k1', name: 'Hal', sex: 'm', age: 10, house: 'winterholt', parents: ['a2', 'a4'], role: 'child' },
    { key: 'k2', name: 'Agatha', sex: 'f', age: 7, house: 'ashford', parents: ['a3', 'a5'], role: 'child' },
    { key: 'k3', name: 'Maren', sex: 'f', age: 4, house: 'galewyn', parents: ['a2', 'a4'], role: 'child' },
    { key: 'k4', name: 'Osmund', sex: 'm', age: 1, house: 'dawnmere', parents: ['a3', 'a5'], role: 'child' },
  ],
  // sibling and under (who they squired under): so the bond reactions are there from the first year *(my call)*.
  startBattlesPerYear: 0.4, // battles a starting fighter has already fought, per year since 16 *(my call)*

  // Brian's targets for this era (2026-12-23). npm run sim says pass or fail for each in BALANCE.md.
  targets: {
    ...DYNASTY.targets,
    bossWinSensible: { min: 50, max: 70 },
    bossWinRandom: { max: 25 },
    yearlyWin: { sensibleMin: 75, sensibleMax: 90 },
differentSquads: 33, // the simple answer (the strongest who can fight, one in front) is the best squad in at most this % of years
    afterLoss: 65, answer: { min: 12, max: 28 }, bare: 30, shop: { min: 1.5, max: 2.5 }, doubles: { min: 1, max: 3.5 }, epic: 4, // % of wins after a loss; points an answer is worth; % of wins without one; pieces a visit; % of births; points an epic signature is worth
    eraMinutes: { min: 30, max: 40 },
    reactions: { ally: 1.5, enemy: 0.5 }, // "about 1.5 per allied character per fight and .5 per enemy character on average"
  },
  ui: { ...DYNASTY.ui, beat: { ...DYNASTY.ui.beat, rite: 2.6, born: 9, inputHold: 0.6, burst: 0.35, burstMax: 1 }, rating: { per: 1 },
    // how a squad's average Rating stands against the enemy's grade, in words: from this many points above it (scripts/grade.mjs: 6 points is about 75%, 18 is 95%)
    odds: [[15, 'an easy one: room for the young'], [6, 'you are favoured'], [-3, 'an even fight'], [-10, 'they are favoured'], [-999, 'a very hard one']],
    // Letters instead of numbers (Brian, 2026-12-23). The lowest number that earns each, best first. A stat point is about one step.
    letters: {
      stat: [['S+', 22], ['S', 20], ['S-', 18], ['A+', 16], ['A', 14], ['A-', 13], ['B+', 12], ['B', 11], ['B-', 10], ['C+', 9], ['C', 8], ['C-', 7], ['D+', 6], ['D', 5], ['D-', 0]],
      rating: [['S+', 118], ['S', 112], ['S-', 106], ['A+', 100], ['A', 94], ['A-', 88], ['B+', 82], ['B', 76], ['B-', 71], ['C+', 66], ['C', 62], ['C-', 58], ['D+', 54], ['D', 50], ['D-', 0]],
    }, time: { card: 10, noPick: 4, classCard: 25, reveal: 5, setup: 45, report: 15, fight: 8, act: 3.35, react: 3.2 } },
  // Three sets for Brian to choose from: "different squads" is the one target the depth pass has not reached.
  candidates: {
    'Harder years': 'real.foes.health.1:248,real.foes.power.1:163,real.foes.health.2:294,real.foes.power.2:175,real.foes.health.3:356,real.foes.power.3:147,real.foes.health.4:388,real.foes.power.4:144,real.foes.health.5:456,real.foes.power.5:139,real.foes.health.6:486,real.foes.power.6:147,real.foes.health.7:525,real.foes.power.7:142',
    'Sharper enemies': 'real.units.shield.perk.plate:75,real.units.bulwark.perk.plate:75,real.units.cannon.perk.crowd:180,real.units.archer.perk.crowd:180,real.units.raider.perk.crowd:150,real.units.cutter.perk.crowd:150,real.units.slinger.perk.crowd:150,real.units.champion.perk.thick:80,real.units.titan.perk.thick:80,real.units.burner.perk.brittle:180,real.units.healer.perk.brittle:180,real.units.binder.perk.brittle:180,real.units.duelist.perk.crowd:150,real.units.fencer.perk.crowd:150,real.units.avenger.perk.crowd:150',
    'Both, a little': 'real.foes.health.1:241,real.foes.power.1:161,real.foes.health.2:286,real.foes.power.2:173,real.foes.health.3:346,real.foes.power.3:146,real.foes.health.4:377,real.foes.power.4:143,real.foes.health.5:443,real.foes.power.5:138,real.foes.health.6:472,real.foes.power.6:146,real.foes.health.7:510,real.foes.power.7:141,real.units.shield.perk.plate:66,real.units.bulwark.perk.plate:66,real.units.cannon.perk.crowd:155,real.units.archer.perk.crowd:155,real.units.raider.perk.crowd:125,real.units.cutter.perk.crowd:125,real.units.slinger.perk.crowd:125,real.units.champion.perk.thick:75,real.units.titan.perk.thick:75,real.units.burner.perk.brittle:155,real.units.healer.perk.brittle:155,real.units.binder.perk.brittle:155,real.units.duelist.perk.crowd:125,real.units.fencer.perk.crowd:125,real.units.avenger.perk.crowd:125',
  },
};
