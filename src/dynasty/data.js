// Royal Squad dynasty prototype: every number the sim uses. All are placeholders for tuning
// (the pitch says so). Ask for changes by name ("rules.bondThreshold to 4"); ?tune=path:value
// tries one in the browser, and `npm run sim -- --tune=path:value` in the balance report.
// Content (names, cards, classes, traits) lives in content.js.
import * as CONTENT from './content.js';

export const DYNASTY = {
  content: { ...CONTENT },

  era: { years: 10, bossEvery: 10, eraStep: 0.15 }, // one 10-year era; the year-10 battle is the boss (Brian, 2026-12-07: the manual combat test). eraStep: how much stronger each later era starts (80-year report only)

  roster: {
    fighterCap: 8, // "The roster is capped at 8"
    squadSize: 5, // "five fighters per battle"
    elderSlots: 3, // "Two or three mentor slots": 3 *(my call)*
    hardStop: 60, // "Sixty is the hard stop"
    elderLeavesAt: 70, // *(my call)* elders leave the roster at this age, so mentor slots turn over
    stepDownChoices: 3, // "Pick one of three fighters to retire": the three oldest *(my call)*
    deathOnDown: 3, // "The third time is death"
  },

  // Genes. Each stat has a gene graded 1-5; an adult's base stat = statBase + grade x statPerGrade.
  // Gift is one of the four stats (no separate gift strength, Brian 2026-12-07): gift abilities scale from it.
  genes: {
    statBase: 2,
    statPerGrade: 2,
    gradeWeights: [0, 1, 3, 4, 3, 1], // chance of grade 1..5 for starting and recruited people
    inheritNoise: [-1, 0, 0, 1], // child grade = parents' average (rounded) + one of these
    hiddenOtherChance: 0.15, // starting / recruited people: chance their hidden gift gene differs from the shown one
    dualChance: 0.04, // when a child's two gift genes differ: chance both express (dual-domain)
    houseDominance: 0.75, // "house blood runs strong": when a child carries its house's founding gift and another, chance the house's shows (Brian, 2026-12-06)
    innateTraitChance: 0.35, // starting / recruited people: chance of one innate trait
    traitPassChance: 0.4, // each inheritable trait a parent holds passes with this chance
    temperamentChance: 0.3, // chance of Devoted or Restless (half each) for starting / recruited people
  },

  // Growth per card, from content (upbringing, tutor...) plus these.
  growth: {
    traitGrowth: 1, // Hardy / Prodigy / Quick / Strong-boned: +1 to their stat at every milestone card
    training: 3, // Seasoned "Training: +3 to one stat"
    rankUp: 0.25, // "Rank up ... +25% effect"
    squireStat: 2, // "+2 to that fighter's main stat"
    squireBond: 1, // the bond a squire year starts
    squireTraitChance: 0.3, // "may pick up one of their traits"
    elderTraitChance: 0.5, // elder tutor: "a chance to learn one of the elder's traits"
    parentClassStat: 2, // "Parent's class: +2 to that class's main stat"
    fitUnique: 0.1, // "Natural fit: +10% to the unique effect"
    mentorRank: 1, // "Mentor's class: starts with the class ability one rank higher"
    signature: 0.5, // Mastery: unique effect 50% stronger
    paragon: 4, // Mastery: +4 main stat
    teacherMult: 2, // Mastery: squires gain double
  },

  // Aging. Peak 25-35, slow decline from 40 ("How steep the decline after 40 is" is open).
  aging: {
    youngFactor: 0.8, // battle strength at 16, rising to 1.0 at peakStart
    peakStart: 25,
    declineFrom: 40,
    declinePerYear: 0.015, // lost per year past declineFrom
    lateBloomer: { peakStart: 30, declineFrom: 45 },
  },

  // Pairing and children.
  pairing: {
    minAge: 18, // *(my call)* "a child at about 18"
    bondPerBattle: 1, // fielding two fighters together adds this to their bond
    childBondPerYear: 0.3, // children close in age grow up together: bond added each year... *(my call)*
    childBondFromAge: 8, // ...from this age...
    childBondAgeGap: 4, // ...between children at most this many years apart
    bondThreshold: 4, // "reach a bond threshold"
    shortChildren: 3, // "A safety net": fewer children than this on the roster...
    shortBondThreshold: 3, // ...and the threshold drops to this
    oneGrowingClosePerYear: true,
    marryBase: 0.55, // chance to marry after the first child, before bond and temperament
    marryPerBond: 0.03, // per bond point above the threshold
    devoted: 0.3, // "Much likelier to marry than separate"
    restless: -0.2, // "Likelier to separate"
    marryMin: 0.1,
    marryMax: 0.95,
    separatedApartYears: 3, // "will not deploy together for a few years"
    anotherChildChance: 0.1, // per year, for a married pair whose youngest is at least anotherChildGap
    anotherChildGap: 5,
    maxMotherAge: 42, // *(my call)* no births to mothers older than this
    bondBonusPerPoint: 0.01, // passive bond bonus: +1% damage per bond point with fielded allies...
    bondBonusCap: 0.08, // ...up to this
    marriedTogether: 0.1, // "a bonus when the two fight together": +10% damage each
  },

  recruiting: {
    shortChance: 0.6, // chance of a drive in a year the fighter roster is below the cap
    veryShortChance: 1.0, // ...and when it is 2 or more below
    candidates: 3,
    ageMin: 18,
    ageMax: 26,
  },

  cards: {
    maxPerYear: 7, // events wait a year rather than push a year past this many cards
  },

  // The party battle (M1, the pitch's "Manual combat test"; DECISIONS.md "The party battle").
  // Turn order by Finesse; on a fighter's turn the player picks an action and a target; a shared
  // point pool; foes show intent. Every number here is *(my call)* unless it quotes the pitch.
  battle: {
    hpBase: 40, hpPerVigor: 4, // a fighter's health: hpBase + hpPerVigor x Vigor (times the age factor)
    baseCrit: 0.05, critMult: 1.5,
    points: { start: 3, cap: 5, basicGain: 1, abilityCost: 1 }, // "a pool of points that starts at 3 and caps at 5. A basic attack adds 1 and an ability spends 1"
    basic: { base: 4, scale: 0.5 }, // the basic attack: base + scale x the class's main stat (Mage: Gift); one target
    roundGuard: 1000, // not a rule: a fight ends only when one side is gone (the squad never withdraws, Brian 2026-12-06); passing this many rounds would be a bug, so the engine stops with an error
    hitSpread: 0.2, // every hit rolls +-20%
    tankWeight: 2, // foes pick Warriors and Battlemages as their next target this many times as often
    rangedWeight: 1, // Archers as often as anyone (M1: no rows, so range does not hide them; was 0.8 in the auto-battle)
    frailWeight: 0.8, // Mages a little less often
    maxDodge: 0.5, // dodge never goes above this
    shatterMult: 2, // "Shatter: a hit on a Frozen enemy deals double damage and ends the freeze"
    shieldCap: 0.5, // Shield from Holy Light's overhealing tops out at half the fighter's health (other heals stop at full health)
    adjacentAllies: 2, // the allies next to a fighter in the lineup (Templar, Crusader)
    enemies: { countMin: 3, countMax: 5, hp: 320, atk: 18, finMin: 5, finMax: 22, growth: 0, threatSpread: 0.3 }, // "three to five lesser foes": the count rolls each year; health and attack grow `growth` a year and roll up to +-threatSpread; each foe's Finesse rolls finMin-finMax
    boss: { hp: 1400, atk: 23, finesse: 14, adds: 2, heavyEvery: 3, heavyMult: 3 }, // "The boss fights with two lesser foes and has one heavy attack, announced a turn ahead, every third turn"; no threat roll
    giantslayer: 0.25, untouchedDodge: 0.15, savior: 0.25, avenger: 0.2, // the traits' own numbers (pitch)
    saveBelow: 0.25, // a heal on an ally under 25% health counts as keeping them from being downed
  },

  // How the sensible bot plays a fight (it scores every legal action and target). Not rules.
  bots: {
    pointValue: 1.0, // a point is worth this many times the squad's average basic-attack damage
    killBonus: 1.5, // finishing a foe is worth this many times its attack, on top of the damage
    healWeight: 1.0, // a point of useful healing (missing health) against a point of damage
    shieldWeight: 0.8, // a point of Shield that a foe's shown intent will use
    freezeWorth: 1.0, // freezing a foe that would act is worth this many times its attack
    obviousMargin: 0.3, // report: a turn is "obvious" when its best action scores 30% over the next best action (or only one action is legal)
  },

  // Targets Brian set. npm run sim says pass / fail for each in BALANCE.md.
  targets: {
    cardsPerYear: { min: 3, max: 5, hardMax: 7 },
    comingOfAgeEvery: { min: 2, max: 5 }, // M1, 10-year era: min 3 -> 2 *(my call)*: the starting roster alone brings 4 comings-of-age inside 10 years (one every 2.5)
    rosterFull: { min: 7, pctYears: 90, never: 5, underPctEras: 1 }, // under 5 fighters in fewer than 1% of eras (Brian, 2026-12-06: relaxed from never)
    stepDownAge: { avg: 40, under35Pct: 10 },
    growingCloseEvery: { min: 3, max: 6 },
    eligiblePairPctYears: 80,
    children: { min: 3, max: 6 },
    earlyHook: { years: 5, pctRuns: 90 },
    allDomainsPctYears: 80,
    offHouseBirths: { min: 15, max: 35, reportOnly: true }, // Brian: not important for now
    dualBirths: { min: 2, max: 5 },
    bossWinSensible: { min: 50, max: 70 },
    bossWinRandom: { max: 25 },
    deedTraitsPctEras: 10, // B1: every deed trait (and Scarred) earned by someone in at least this % of eras (sensible bot)
    deedTraitFloors: { laststanding: 5 }, // Brian 2026-12-07: Last standing at about 7% of a 10-year era is fine (half the battles of a 20-year era)
    classDamageShare: { min: 5, max: 25, minFights: 100, uncapped: ['Berserker'] }, // B1: each class's average share of its squad's damage, both bots, fighters whose class was picked in play; Berserker may go over max, its text is uncapped (Brian, 2026-12-06)
    yearlyWin: { sensibleMin: 80, sensibleMax: 90, randomMax: 75, reportOnly: false }, // win rate in the years before the boss (Brian, 2026-12-06)
    fightMinutes: { ordinaryMin: 3, ordinaryMax: 5, bossMin: 5, bossMax: 8 }, // M1: "3 to 5 minutes for an ordinary year and 5 to 8 for the boss" (pitch), by the turn-time estimate in ui.time, sensible bot, average fight
  },

  // The page (A1). Not rules: how long the view's beats last, and the reading-time estimate
  // npm run sim uses for "a year takes 60-90 s" (Brian's target). All *(my call)* but the card.
  ui: {
    beat: { anticipation: 1.7, ignite: 2.1, dealIn: 0.8, chosenHold: 0.45, inputHold: 0.35 }, // seconds: the reveal cards' wait, the frame igniting, options dealt in, the chosen option glowing before the next screen, taps ignored after a new screen appears (so a double tap cannot skip it)
    battle: { actionLine: 0.7, foeLine: 0.9, endHold: 1.4 }, // seconds (M2): on the battle screen, each line of the fight after a pick shows this long before the next (the fighter's own action, then each foe turn), and Won/Lost holds before the report; a tap skips
    time: {
      card: 10, // "Each card ... should take about ten seconds" (pitch)
      noPick: 4, // a card with only Continue (Wed or parted, Downed): read and tap
      classCard: 20, // Coming of age: six classes to read
      reveal: 5, // the beat before the pick on The gift wakes and Coming of age (anticipation + ignite + deal-in, rounded)
      lineup: 15, // pick 5 of up to 8, reading bonds
      report: 10, // read the battle report
      fighterTurn: 8, // M1: a fighter's turn in the party battle: pick an action, pick a target, see it land
      foeTurn: 2, // M1: a foe's turn: watch it land and read its next intent
    },
  },

  simEras: 1000, // npm run sim plays this many seeded eras per bot
  longRuns: 200, // report-only 80-year campaigns

  // Candidate tuning sets that pass every target (found with npm run tune-search, checked by
  // npm run sim on 1000 eras). Brian picked B (now the numbers above). Their old battle numbers
  // (boss health, enemy growth) were dropped when the battle was reworked (B1) *(my call)*.
  candidates: {
    'A. More children': 'pairing.childBondPerYear:0.4,genes.hiddenOtherChance:0.15,genes.dualChance:0.05,pairing.anotherChildChance:0.3,pairing.anotherChildGap:5,pairing.bondThreshold:4',
    'B. Fewer children': 'pairing.childBondPerYear:0.3,genes.hiddenOtherChance:0.15,genes.dualChance:0.04,pairing.anotherChildChance:0.1,pairing.anotherChildGap:5,pairing.bondThreshold:4',
    'C. Old blood resurfaces': 'pairing.childBondPerYear:0.3,genes.hiddenOtherChance:0.2,genes.dualChance:0.04,pairing.anotherChildChance:0.15,pairing.anotherChildGap:3,pairing.bondThreshold:4',
  },

  longRunYears: 80, // report-only: bred cycles over a full campaign

  // The starting roster: 2 elders, 8 fighters (late teens into their 50s), 2 teenagers a year
  // or two from their class, 4 children at different ages, across four houses. Names, sexes,
  // couples and parents are *(my call)*; genes and stats roll from the seed.
  start: [
    { key: 'e1', name: 'Agnes', sex: 'f', age: 66, house: 'ashford', gift: 'fire', discipline: 'mage', role: 'elder' },
    { key: 'e2', name: 'Ulric', sex: 'm', age: 63, house: 'dawnmere', gift: 'light', discipline: 'warrior', role: 'elder' },
    { key: 'a1', name: 'Garrick', sex: 'm', age: 52, house: 'ashford', gift: 'fire', discipline: 'warrior', role: 'fighter' },
    { key: 'a2', name: 'Osric', sex: 'm', age: 44, house: 'winterholt', gift: 'frost', discipline: 'battlemage', role: 'fighter', partner: 'a4' },
    { key: 'a3', name: 'Maud', sex: 'f', age: 39, house: 'dawnmere', gift: 'light', discipline: 'mage', role: 'fighter', partner: 'a5' },
    { key: 'a4', name: 'Elinor', sex: 'f', age: 37, house: 'galewyn', gift: 'storm', discipline: 'archer', role: 'fighter', partner: 'a2' },
    { key: 'a5', name: 'Roderick', sex: 'm', age: 34, house: 'ashford', gift: 'fire', discipline: 'spellblade', role: 'fighter', partner: 'a3' },
    { key: 'a6', name: 'Tamsin', sex: 'f', age: 27, house: 'winterholt', gift: 'frost', discipline: 'duelist', role: 'fighter' },
    { key: 'a7', name: 'Corwin', sex: 'm', age: 23, house: 'galewyn', gift: 'storm', discipline: 'duelist', role: 'fighter' },
    { key: 'a8', name: 'Wren', sex: 'f', age: 19, house: 'dawnmere', gift: 'light', discipline: 'warrior', role: 'fighter' },
    { key: 't1', name: 'Edmund', sex: 'm', age: 15, house: 'ashford', parents: ['a1'], role: 'child' },
    { key: 't2', name: 'Isolde', sex: 'f', age: 14, house: 'dawnmere', parents: ['a3', 'a5'], role: 'child' },
    { key: 'k1', name: 'Hal', sex: 'm', age: 10, house: 'winterholt', parents: ['a2', 'a4'], role: 'child' },
    { key: 'k2', name: 'Agatha', sex: 'f', age: 7, house: 'ashford', parents: ['a3', 'a5'], role: 'child' },
    { key: 'k3', name: 'Maren', sex: 'f', age: 4, house: 'galewyn', parents: ['a2', 'a4'], role: 'child' },
    { key: 'k4', name: 'Osmund', sex: 'm', age: 1, house: 'dawnmere', parents: ['a3', 'a5'], role: 'child' },
  ],
  startBond: 2, // bond already built between every pair of starting fighters *(my call)*
  startMarriedBond: 6,
};
