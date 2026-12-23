// The eight-year era with real fights: every number and all content that differs from the 20-year
// prototype (data.js, content.js), which stays as it was. The fight's own numbers (damage tiers,
// class sheet, abilities) are in src/combat/data.js; this file turns people into fighters and sets
// the enemy. The rules that read it are in kit.js and sim.js. Change numbers here by name;
// ?tune=era.foes.power.8:120 tries one, `npm run sim` reports what it does.
import { DYNASTY } from './data.js';
import { COMBAT } from '../combat/data.js';
import * as CONTENT from './content.js';

const D = CONTENT.DOMAINS;
const plain = (names) => Object.fromEntries(Object.entries(names).map(([k, v]) => [k, { name: v, text: '' }]));
const CLASS_NAMES = { warrior: 'Warrior', rogue: 'Rogue', mage: 'Mage', hunter: 'Hunter', priest: 'Priest', paladin: 'Paladin' };

const content = {
  cloaks: true, // under 16, a small hooded figure stands in for the portrait (portrait.js)
  ...CONTENT,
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
  CLASS_TAGS: {
    mentor: { name: "Mentor's class", text: 'Class actions hit and heal 10% harder' },
    parent: { name: "Parent's class", text: "+2 to that class's main stat" },
    fit: { name: 'Natural fit', text: 'The gift action is 10% stronger' },
  },
  MASTERIES: {
    signature: { name: 'Signature', text: 'The gift action is 50% stronger' },
    secondwind: { name: 'Second wind', text: 'Once per battle, act again after a kill' },
    paragon: { name: 'Paragon', text: "+4 to the class's main stat" },
    teacher: { name: 'Teacher', text: 'Children who squire under this fighter gain double' },
  },
  MILESTONES: {
    ...CONTENT.MILESTONES,
    comingofage: { ...CONTENT.MILESTONES.comingofage, pick: 'A class' },
    seasoned: { ...CONTENT.MILESTONES.seasoned, pick: 'What they learn' },
    mastery: { ...CONTENT.MILESTONES.mastery, pick: 'What they master' },
  },
};

export const ERA8 = {
  ...DYNASTY,
  content,
  combat: COMBAT,
  era: { ...DYNASTY.era, years: 8, bossEvery: 8 },
  simEras: 1000,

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
    unlockAges: [20, 24, 28], // one unlock each; at 32 and later a card still offers whatever is left

    // ---- from a person to a fighter. A stat of 8 is the class sheet as written; each point above or below changes it by this.
    stats: { par: 8, power: 0.03, gift: 0.04, health: 0.03, crit: 0.8, agility: 0.6, dodge: 0.3 },
    rankPower: 0.1, // Mentor's class: +10%
    shieldPerSupply: 1.5, // Field dressings: 10 x this = the Shield each fighter starts with
    maxDowned: 2, // the first this many to fall and stay down are Downed (Scarred, out for a year); anyone else who fell is back next year *(my call)*

    // ---- the enemy, year by year. size: units. health and power: % of the class sheet. reactions: how many each knows.
    foes: {
      size: { 1: 3, 2: 3, 3: 4, 4: 4, 5: 5, 6: 5, 7: 6 },
      health: { 1: 280, 2: 295, 3: 215, 4: 212, 5: 155, 6: 146, 7: 114, 8: 120 },
      power: { 1: 108, 2: 112, 3: 95, 4: 96, 5: 83, 6: 80, 7: 68, 8: 78 },
      reactions: { 1: 1, 2: 1, 3: 1, 4: 1, 5: 2, 6: 2, 7: 2, 8: 1 },
      boss: { health: 500, power: 110, crit: 15, agility: 60 }, // the boss's own numbers (health is points, not %)
    },

    // The combat prototype's four squads, at each size. The 3s and 6s are its own; the 4s and 5s are made from them *(my call)*.
    squads: {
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
        ['Shield Wall', 'A full front row, with a Priest and a Mage behind it.', 'F1 warrior, F2 paladin, F3 warrior, B1 priest, B2 mage'],
        ['Ember Court', 'Three Mages: damage to everyone, every turn.', 'F1 warrior, F3 warrior, B1 mage, B2 mage, B3 mage'],
        ['Night Knives', 'Three Rogues jump your back row while a Hunter softens the front.', 'F1 rogue, F2 paladin, F3 rogue, B2 rogue, B1 hunter'],
        ['The Hunt', 'Three Hunters Mark targets and Team-up on every hit.', 'F1 warrior, F2 paladin, B1 hunter, B2 hunter, B3 hunter'],
      ],
      6: [
        ['Shield Wall', 'Two Warriors and a Paladin in front; two Priests and a Mage behind them.', 'F1 warrior, F2 paladin, F3 warrior, B1 priest, B2 mage, B3 priest'],
        ['Ember Court', 'Three Mages: damage to everyone, every turn.', 'F1 warrior, F2 paladin, F3 warrior, B1 mage, B2 mage, B3 mage'],
        ['Night Knives', 'Three Rogues jump the back row while Hunters soften the front.', 'F1 rogue, F2 paladin, F3 rogue, B1 hunter, B2 rogue, B3 hunter'],
        ['The Hunt', 'Three Hunters Mark targets and Team-up on every hit.', 'F1 warrior, F2 paladin, F3 rogue, B1 hunter, B2 hunter, B3 hunter'],
      ],
      boss: ['The boss', 'One huge fighter and five guards. The boss hits the whole front row, then one of you very hard, and blocks one attack every round.', 'F2 boss, F1 warrior, F3 paladin, B1 mage, B2 priest, B3 hunter'],
    },
    bossUnit: { cls: 'warrior', name: 'The Boss', order: ['consecration', 'stunning', 'momentous'], reactions: ['parry', 'retribution', 'enrage'] },
    deeds: { veteran: 10, untouched: 3, savior: 3 }, // how many battles or saves earn each trait (the pitch's own counts)
  },

  // The starting roster. Ages put a growth moment in every year, and three children come of age (years 3, 5 and 7).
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
    { key: 'a7', name: 'Corwin', sex: 'm', age: 20, house: 'galewyn', gift: 'storm', discipline: 'rogue', role: 'fighter' },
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
    reactions: { at3: 7, at6: 16 }, // "near what scored 4.7"
  },
  ui: { ...DYNASTY.ui, beat: { ...DYNASTY.ui.beat, rite: 2.6 }, rating: { per: 1 }, time: { card: 10, noPick: 4, classCard: 25, reveal: 5, setup: 45, report: 15, fight: 8, act: 3.35, react: 3.2 } },
  // Offered to Brian because the first two fights fire more reactions than what scored 4.7. All three change years 1 and 2 only.
  candidates: {
    'A. Quiet enemies': 'real.foes.reactions.1:0,real.foes.reactions.2:0',
    'B. Quicker, sharper fights': 'real.foes.health.1:160,real.foes.health.2:165,real.foes.power.1:140,real.foes.power.2:146',
    'C. Both': 'real.foes.reactions.1:0,real.foes.reactions.2:0,real.foes.health.1:190,real.foes.health.2:200,real.foes.power.1:140,real.foes.power.2:145',
  },
};
