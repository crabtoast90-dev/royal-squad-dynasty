// Royal Squad content: every domain, discipline, class, ability, trait and card in the
// prototype, by name. Text comes from docs/Royal_Squad_Pitch.pdf word for word; entries the
// pitch marks with an asterisk are Brian's and must not be reworded. Change content here,
// never in the sim or the view. Numbers that tune the game live in data.js.
//
// `battle` blocks are PLACEHOLDERS for the auto-battle (Lane B owns them): rough stand-ins
// for each effect so a fight can be resolved. They are not design.

export const STATS = ['might', 'finesse', 'vigor', 'gift'];
export const STAT_NAMES = { might: 'Might', finesse: 'Finesse', vigor: 'Vigor', gift: 'Gift' };

// The four prototype domains (Stone and Shadow are out of this prototype).
export const DOMAINS = {
  fire: {
    name: 'Fire', hair: 'Red hair', hairColor: '#c8432b',
    identity: 'Explosive damage: crits that burst over an area',
    ability: { name: 'Fireball', mine: true, text: 'Deals 7 (+80% Gift) to all enemies in a 3x3 area.', base: 7, scale: { gift: 0.8 }, kind: 'damage', targets: 3 },
  },
  frost: {
    name: 'Frost', hair: 'White hair', hairColor: '#e8eef4',
    identity: 'Slows, stuns and durability; shattering stunned enemies for big damage',
    ability: { name: 'Ice Lance', text: 'Deals 8 (+80% Gift) to a target and Slows it. A Slowed target is Frozen instead.', base: 8, scale: { gift: 0.8 }, kind: 'damage', targets: 1, slows: true, slowFreezes: true },
  },
  storm: {
    name: 'Storm', hair: 'Blue hair', hairColor: '#3b78d8',
    identity: 'Speed, lightning and dodging',
    ability: { name: 'Chain Lightning', text: 'Deals 6 (+60% Gift) to a target, then jumps to up to 2 nearby enemies.', base: 6, scale: { gift: 0.6 }, kind: 'damage', targets: 3 },
  },
  light: {
    name: 'Light', hair: 'Gold hair', hairColor: '#e2b13c',
    identity: 'Shields, heals and area effects',
    ability: { name: 'Holy Light', text: 'Heals an ally for 8 (+100% Gift). Excess healing becomes Shield.', base: 8, scale: { gift: 1.0 }, kind: 'heal', targets: 1 },
  },
};

// The six disciplines. main = the class's main stat (used by Paragon, Parent's class and
// Natural fit). The pitch does not name main stats: see DECISIONS.md.
export const DISCIPLINES = {
  warrior: {
    name: 'Warrior', leansOn: 'Body', identity: 'Heavy melee: durable, with big hits', main: 'might', tanky: true,
    ability: { name: 'Heavy Blade', mine: true, text: 'Deals 12 (+200% Might) damage to a target.', base: 12, scale: { might: 2.0 }, hits: 1 },
  },
  duelist: {
    name: 'Duelist', leansOn: 'Body', identity: 'Light melee: fast, with multiple hits and counterattacks', main: 'finesse',
    ability: { name: 'Flurry', text: 'Strikes a target twice for 5 (+90% Finesse) each.', base: 5, scale: { finesse: 0.9 }, hits: 2 },
  },
  archer: {
    name: 'Archer', leansOn: 'Body', identity: 'Reliable single-target damage from range', main: 'finesse', ranged: true,
    ability: { name: 'Aimed Shot', text: 'Deals 9 (+160% Finesse) to a target at long range.', base: 9, scale: { finesse: 1.6 }, hits: 1 },
  },
  battlemage: {
    name: 'Battlemage', leansOn: 'Gift', identity: 'Tanky melee: the gift protects the Battlemage and strikes what is around it', main: 'vigor', tanky: true,
    ability: { name: 'Warding Strike', text: 'Deals 8 (+80% Gift) to a target and grants you 6 (+80% Vigor) Shield.', base: 8, scale: { gift: 0.8 }, hits: 1, shield: { base: 6, scale: { vigor: 0.8 } } },
  },
  spellblade: {
    name: 'Spellblade', leansOn: 'Gift', identity: 'Melee hits trigger the gift', main: 'might',
    ability: { name: 'Spellstrike', text: 'Deals 8 (+90% Might) (+90% Gift) to a target.', base: 8, scale: { might: 0.9, gift: 0.9 }, hits: 1 },
  },
  mage: {
    name: 'Mage', leansOn: 'Gift', identity: 'Casts the gift at range and over a wider area; frail', main: 'gift', ranged: true, frail: true,
    ability: { name: 'Arcane Bolt', text: 'Deals 9 (+140% Gift) to a target at range.', base: 9, scale: { gift: 1.4 }, hits: 1 },
  },
};

// The 24 named classes (domain x discipline). mine = marked with an asterisk in the pitch.
// battle = how the auto-battle (Lane B, a PLACEHOLDER) reads the unique effect. Numbers the
// pitch's text gives are used as written; where the text gives none, the block says
// `placeholder` and borrows the shape of a similar written effect (3 +40% Gift, like Dawnbow
// and Crusader). Every number scales with the fighter's unique-effect bonus (Natural fit,
// Signature). Keys battle.js understands:
//   active: { name, every (rounds), base, scale, targets, ... }  an active used every N rounds
//     (use: 'disc' strikes with the discipline ability instead of base/scale)
//   physCrit (+crit on discipline hits), refundOnKill (every physical kill refunds the attack: strike again),
//   onHit { base, scale, jump, shield } (bonus on each discipline hit), slowOnHit, slowFreezes ("a Slowed
//   target is Frozen instead": only where the text says so), freezeOnHit,
//   endTurn { base, scale, targets } (damage to adjacent foes), whenHit { base, scale },
//   freezeWhenHit, slowAttackers, shatterSplash, dodge, counterOnDodge, extraShot (a second
//   arrow at this share of the damage), heal { base, scale, when: 'firstAttack'|'arrow'|'endTurn', adjacent }.
// "Adjacent" foes are the ones next to the target in the foe line; adjacent allies are the
// fighters next to this one in the lineup.
const FX = { base: 3, scale: { gift: 0.4 }, placeholder: true }; // the borrowed shape for effects the pitch gives no number
export const CLASSES = {
  fire: {
    warrior: { name: 'Berserker', mine: true, text: 'Physical attacks gain 30% crit chance. On kill, refund the AP cost of the killing attack.', battle: { physCrit: 0.3, refundOnKill: true } },
    duelist: { name: 'Flamedancer', mine: true, text: 'Active, Burning Cross: attacks all enemies in a T shape with a flaming blade.', battle: { active: { name: 'Burning Cross', every: 3, use: 'disc', targets: 4 } } },
    archer: { name: 'Emberhawk', mine: true, text: 'Active, Flame Shot: fires an arrow that is a guaranteed crit and explodes around the target.', battle: { active: { name: 'Flame Shot', every: 3, use: 'disc', crit: true, splash: 0.5, splashTargets: 2 } } },
    battlemage: { name: 'Immolator', mine: true, text: 'At end of turn, deals fire damage to each adjacent enemy.', battle: { endTurn: { ...FX, targets: 2 } } },
    spellblade: { name: 'Flameblade', mine: true, text: 'Attacks deal bonus Fire damage on hit.', battle: { onHit: { ...FX } } },
    mage: { name: 'Pyromancer', mine: true, text: 'Active, Flamestrike: deals 10 (+100% Gift) to all enemies in a 5x5 area.', battle: { active: { name: 'Flamestrike', every: 3, base: 10, scale: { gift: 1.0 }, targets: 5 } } },
  },
  frost: {
    warrior: { name: 'Warden', mine: true, text: 'Attacking and being attacked each have a chance to Freeze the enemy.', battle: { freezeOnHit: 0.25, freezeWhenHit: 0.25 } },
    duelist: { name: 'Frostfang', text: 'Each hit Slows. Hitting a Slowed enemy Freezes it.', battle: { slowOnHit: true, slowFreezes: true } },
    archer: { name: 'Shatterbow', text: 'Active, Shatter Shot: deals 10 (+120% Finesse) to a target. Against a Frozen enemy it deals triple damage and hits adjacent enemies.', battle: { active: { name: 'Shatter Shot', every: 3, base: 10, scale: { finesse: 1.2 }, targets: 1, vsFrozen: 3, frozenTargets: 3 } } },
    battlemage: { name: 'Avalanche', text: 'Enemies that attack you in melee are Slowed. Your Shatter hits also damage every enemy adjacent to you.', battle: { slowAttackers: true, shatterSplash: 2 } },
    spellblade: { name: 'Frostblade', text: 'Attacks deal bonus Frost damage on hit and Slow the target.', battle: { onHit: { ...FX }, slowOnHit: true } },
    mage: { name: 'Cryomancer', text: 'Active, Blizzard: deals 6 (+70% Gift) to all enemies in a 5x5 area and Slows them. Slowed enemies are Frozen instead.', battle: { active: { name: 'Blizzard', every: 3, base: 6, scale: { gift: 0.7 }, targets: 5, slows: true, slowFreezes: true } } },
  },
  storm: {
    warrior: { name: 'Raider', mine: true, text: 'Active, Stormcharge: charge through all enemies in a line, dealing 10 (+70% Might) (+70% Gift) physical damage.', battle: { active: { name: 'Stormcharge', every: 3, base: 10, scale: { might: 0.7, gift: 0.7 }, targets: 3, physical: true } } },
    duelist: { name: 'Tempest', text: 'Gain 30% dodge. After dodging, strike the attacker for free.', battle: { dodge: 0.3, counterOnDodge: true } },
    archer: { name: 'Galeshot', text: 'Every shot fires a second arrow at 50% damage.', battle: { extraShot: 0.5 } },
    battlemage: { name: 'Thunderlord', text: 'When attacked, lightning strikes the attacker for 5 (+60% Gift).', battle: { whenHit: { base: 5, scale: { gift: 0.6 } } } },
    spellblade: { name: 'Stormblade', text: 'Attacks deal bonus Storm damage on hit that jumps to one nearby enemy.', battle: { onHit: { ...FX, jump: 1 } } },
    mage: { name: 'Stormcaller', text: 'Active, Thunderstorm: 4 lightning strikes hit random enemies in range for 6 (+60% Gift) each.', battle: { active: { name: 'Thunderstorm', every: 3, base: 6, scale: { gift: 0.6 }, strikes: 4 } } },
  },
  light: {
    warrior: { name: 'Paladin', mine: true, text: 'Active, Divine Shield: become immune to damage for a turn.', battle: { active: { name: 'Divine Shield', every: 3, immune: true } } },
    duelist: { name: 'Templar', text: 'Your first attack each turn also heals you and adjacent allies for 4 (+50% Gift).', battle: { heal: { base: 4, scale: { gift: 0.5 }, when: 'firstAttack', self: true, adjacent: true } } },
    archer: { name: 'Dawnbow', text: 'Each arrow that hits heals the most wounded ally for 3 (+40% Gift).', battle: { heal: { base: 3, scale: { gift: 0.4 }, when: 'arrow' } } },
    battlemage: { name: 'Crusader', text: 'At end of turn, heals you and each adjacent ally for 3 (+40% Gift).', battle: { heal: { base: 3, scale: { gift: 0.4 }, when: 'endTurn', self: true, adjacent: true } } },
    spellblade: { name: 'Dawnblade', text: 'Attacks deal bonus Light damage on hit and grant you the same amount as Shield.', battle: { onHit: { ...FX, shield: true } } },
    mage: { name: 'Cleric', text: 'Active, Sanctuary: heals all allies in a 5x5 area for 6 (+80% Gift).', battle: { active: { name: 'Sanctuary', every: 3, heal: { base: 6, scale: { gift: 0.8 } } } } },
  },
};

// Foes in the placeholder battle have no names or setting yet: the report calls them by
// their place in the line ("the third foe") *(my call)*.
export const FOES = {
  foe: 'foe',
  boss: 'the boss',
  ordinals: ['first', 'second', 'third', 'fourth', 'fifth', 'sixth', 'seventh', 'eighth', 'ninth', 'tenth', 'eleventh', 'twelfth'],
};

// Traits. gained: how it is gained (pitch text). inherited: can pass to children.
// growth: +1 to that stat at every milestone card (the pitch says "+X growth at every card").
export const TRAITS = {
  hardy: { name: 'Hardy', gained: 'Innate', text: '+Vigor growth at every card', inherited: true, innate: true, growth: 'vigor' },
  prodigy: { name: 'Prodigy', gained: 'Innate', text: '+Gift growth at every card', inherited: true, innate: true, growth: 'gift' },
  quick: { name: 'Quick', gained: 'Innate', text: '+Finesse growth at every card', inherited: true, innate: true, growth: 'finesse' },
  strongboned: { name: 'Strong-boned', gained: 'Innate', text: '+Might growth at every card', inherited: true, innate: true, growth: 'might' },
  devoted: { name: 'Devoted', gained: 'Innate', text: 'Much likelier to marry than separate', inherited: true, innate: true, temperament: true },
  restless: { name: 'Restless', gained: 'Innate', text: 'Likelier to separate; +1 Finesse', inherited: true, innate: true, temperament: true, flat: { finesse: 1 } },
  latebloomer: { name: 'Late bloomer', gained: 'Innate', text: 'Peak years run 30 to 45', inherited: true, innate: true },
  giantslayer: { name: 'Giantslayer', gained: 'Landed the killing blow on a boss', text: '+25% damage to bosses', inherited: true, deed: true },
  veteran: { name: 'Veteran', gained: 'Fought 10 battles', text: '+2 to all stats', inherited: false, deed: true, flat: { might: 2, finesse: 2, vigor: 2, gift: 2 } },
  untouched: { name: 'Untouched', gained: 'Finished 3 battles without taking damage', text: '+15% dodge', inherited: true, deed: true },
  savior: { name: 'Savior', gained: 'Kept an ally from being downed 3 times', text: 'Heals and shields are 25% stronger', inherited: true, deed: true },
  avenger: { name: 'Avenger', gained: 'Killed an enemy that downed a bonded ally', text: '+20% damage while a bonded ally is wounded', inherited: false, deed: true },
  laststanding: { name: 'Last standing', gained: 'Won a battle as the only fighter still up', text: 'Once per battle, survive a killing blow', inherited: false, deed: true },
  scarred: { name: 'Scarred', gained: 'Was downed', text: '+2 Vigor, and one step closer to death', inherited: false, flat: { vigor: 2 } },

  // General traits for the Seasoned card's "a general trait" pool: DRAFTS written by Claude at
  // Brian's request (the pitch's own general pool was innate traits). Earned, not inherited.
  // `battle` holds their placeholder effect in the auto-battle.
  steadfast: { name: 'Steadfast', gained: 'Seasoned card', text: '+3 Vigor', inherited: false, general: true, flat: { vigor: 3 } },
  keeneye: { name: 'Keen eye', gained: 'Seasoned card', text: '+10% crit chance', inherited: false, general: true, battle: { crit: 0.1 } },
  battlehardened: { name: 'Battle-hardened', gained: 'Seasoned card', text: 'Takes 10% less damage', inherited: false, general: true, battle: { guard: 0.1 } },
  swift: { name: 'Swift', gained: 'Seasoned card', text: '+10% dodge', inherited: false, general: true, battle: { dodge: 0.1 } },
  gifttouched: { name: 'Gift-touched', gained: 'Seasoned card', text: 'The gift ability is 15% stronger', inherited: false, general: true, battle: { gift: 0.15 } },
  tactician: { name: 'Tactician', gained: 'Seasoned card', text: '+10% damage while fielded with a bonded ally', inherited: false, general: true, battle: { bondedDmg: 0.1 } },
  inspiring: { name: 'Inspiring', gained: 'Seasoned card', text: 'Allies fielded with this fighter build bond with them twice as fast', inherited: false, general: true, bondMult: 2 },
};

// Milestone cards (prototype card set). Age: when it fires. Reveal and pick are pitch text.
export const MILESTONES = {
  firststeps: { name: 'First steps', age: 4, reveal: 'Two of the four stats, as rough grades', pick: 'An upbringing' },
  giftwakes: { name: 'The gift wakes', age: 8, reveal: 'The gift and its grade, and the hair color that comes with it', pick: 'A tutor' },
  squire: { name: 'Squire year', age: 12, reveal: 'The rest of the stats', pick: 'A fighter to squire under' },
  comingofage: { name: 'Coming of age', age: 16, reveal: 'Everything, including temperament', pick: 'A class' },
  seasoned: { name: 'Seasoned', age: '20, 24, 28, 36 and on', reveal: 'Deeds since the last card', pick: 'A growth option' },
  mastery: { name: 'Mastery', age: 32, reveal: 'Career so far', pick: 'A mastery perk' },
};

// Upbringings (age 4). Three are offered from this pool.
export const UPBRINGINGS = {
  yard: { name: 'Raised in the training yard', text: '+2 Might', add: { might: 2 } },
  road: { name: 'Raised on the road', text: '+2 Finesse', add: { finesse: 2 } },
  hearth: { name: 'Raised at the hearth', text: '+2 Vigor', add: { vigor: 2 } },
  library: { name: 'Raised in the library', text: '+2 Gift', add: { gift: 2 } },
  elders: { name: 'Raised among the elders', text: '+1 to two random stats', randomStats: 2, each: 1 },
  wild: { name: 'Raised wild', text: '+1 to a random stat, and gains a random innate trait', randomStats: 1, each: 1, innateTrait: true },
};

// Tutors (age 8). Three are offered. The elder tutor appears whenever an elder with the
// child's gift is mentoring.
export const TUTORS = {
  sword: { name: 'Sword tutor', text: '+3 Might', add: { might: 3 } },
  hunt: { name: 'Hunt master', text: '+3 Finesse', add: { finesse: 3 } },
  drill: { name: 'Drill sergeant', text: '+3 Vigor', add: { vigor: 3 } },
  scholar: { name: 'Scholar of the gift', text: '+3 Gift', add: { gift: 3 } },
  elder: { name: 'An elder of the same gift', text: "+4 Gift, and a chance to learn one of the elder's traits", add: { gift: 4 }, learnTrait: true, needsElder: true },
};

// Squire year (age 12): three active fighters are offered.
export const SQUIRE = { text: "The child gains +2 to that fighter's main stat, starts a bond with them, and may pick up one of their traits." };

// Coming of age (16): all six disciplines, with bonus tags.
export const CLASS_TAGS = {
  mentor: { name: "Mentor's class", text: 'Starts with the class ability one rank higher' },
  parent: { name: "Parent's class", text: "+2 to that class's main stat" },
  fit: { name: 'Natural fit', text: '+10% to the unique effect' },
};

// Seasoned (adult cards): one option from each of three pools where possible.
export const SEASONED_POOLS = {
  deed: { name: 'A deed trait', text: 'If one was earned since the last card' },
  training: { name: 'Training', text: '+3 to one stat' },
  rank: { name: 'Rank up', text: 'Rank up the gift ability or the discipline ability: +25% effect' },
  general: { name: 'A general trait', text: 'A trait from the pool' },
};

// Mastery (32): a placeholder until second unique effects are written. Three are offered.
export const MASTERIES = {
  signature: { name: 'Signature', text: "The class's unique effect is 50% stronger" },
  secondwind: { name: 'Second wind', text: 'Once per battle, act again after a kill' },
  paragon: { name: 'Paragon', text: "+4 to the class's main stat" },
  teacher: { name: 'Teacher', text: 'Children who squire under this fighter gain double' },
};

// Event cards: trigger and options as the pitch writes them.
export const EVENTS = {
  growingclose: { name: 'Growing close', trigger: 'Two eligible fighters reach a bond threshold', options: "Guide together or guide apart. Shows the odds of marriage and the child's gift odds." },
  childborn: { name: 'A child is born', trigger: 'A pair was guided together', options: 'Pick which parent takes the year off. The child joins that parent\'s house.' },
  wedorparted: { name: 'Wed or parted', trigger: 'The year after a birth', options: 'No pick. Shows the result of the roll.' },
  anotherchild: { name: 'Another child', trigger: 'A married pair, every several years', options: 'Yes, with a choice of parent, or not now.' },
  recruiting: { name: 'Recruiting drive', trigger: 'Periodic, and more often when the roster is short', options: 'Pick one of three outsiders, each with partly hidden genes.' },
  stepsdown: { name: 'Who steps down', trigger: 'A 16-year-old comes of age and the roster is full', options: 'Pick one of three fighters to retire. They become a mentor if a slot is free.' },
  downed: { name: 'Downed', trigger: 'A fighter fell in battle', options: 'No pick. They gain Scarred and sit out a year. The third time is death.' },
  spoils: { name: 'Spoils', trigger: 'After a won battle', options: 'Pick one of three rewards. The form of rewards is still open.' },
};

// PLACEHOLDER: the pitch leaves the form of battle rewards open. These are one-battle
// supplies so the Spoils card has something to pick; flagged as placeholders on screen.
export const SPOILS = {
  whetstones: { name: 'Whetstones', text: 'Placeholder: +10% damage in the next battle', next: { dmg: 0.1 } },
  bandages: { name: 'Field dressings', text: 'Placeholder: every fighter starts the next battle with a small Shield', next: { shield: 10 } },
  scouts: { name: "Scouts' report", text: 'Placeholder: enemies start the next battle with 10% less health', next: { foeHp: -0.1 } },
  banners: { name: 'New banners', text: 'Placeholder: +1 bond between every pair fielded next battle', next: { bond: 1 } },
};

// The four starting houses. The pitch does not name them: names and colors are placeholders (see DECISIONS.md).
export const HOUSES = {
  ashford: { name: 'House Ashford', gift: 'fire', color: '#8e1f2b' },
  winterholt: { name: 'House Winterholt', gift: 'frost', color: '#5b6f86' },
  galewyn: { name: 'House Galewyn', gift: 'storm', color: '#1f3c6e' },
  dawnmere: { name: 'House Dawnmere', gift: 'light', color: '#b07d1e' },
};

// Names for people born or recruited during play (placeholder pools).
export const NAMES = {
  m: ['Aldric', 'Bram', 'Cedric', 'Doran', 'Emeric', 'Fenwick', 'Gareth', 'Hugo', 'Ivo', 'Jory', 'Kael', 'Leoric', 'Merek', 'Perrin', 'Rowan', 'Silas', 'Tobin', 'Wystan', 'Alaric', 'Bastian', 'Lucan', 'Tristan', 'Wilmot', 'Anselm', 'Godric', 'Hamon', 'Odo', 'Piers', 'Randal', 'Theo'],
  f: ['Adela', 'Beatrix', 'Catrin', 'Edith', 'Elspeth', 'Gwen', 'Ida', 'Joan', 'Linnea', 'Mirabel', 'Nesta', 'Odile', 'Petra', 'Rosalind', 'Sabine', 'Sybil', 'Thea', 'Yvaine', 'Alys', 'Cecily', 'Helena', 'Orla', 'Rhosyn', 'Ysolde', 'Avice', 'Emma', 'Hawise', 'Juliana', 'Matilda', 'Rohese'],
};

// Rough grades shown for the four stat genes (1 = lowest, 5 = highest).
export const GRADES = ['', 'Poor', 'Fair', 'Good', 'Strong', 'Exceptional'];

// Portraits from Brian's Homecoming bank (refs/portraits, tagged in refs/portraits/TAGS.md),
// one per character for now; hair does not show the gift yet, so the portrait frame does
// (Brian, 2026-12-06: "use them as they are for now"). The view reads this; the sim does not.
// `hair` names the gift a portrait's hair already matches. The two party-hat portraits are left out *(my call)*.
export const PORTRAITS = {
  twins: ['2_01718'], // the same face as 2_01717: the eight-year era, where nobody shares a face, leaves it out
  bank: {
    '10_00017': { sex: 'm' }, '11_00020': { sex: 'f' }, '12_00013': { sex: 'm' }, '13_00062': { sex: 'f', hair: 'fire' },
    '14_00015': { sex: 'f' }, '15_00015': { sex: 'f', hair: 'frost' }, '2_01710': { sex: 'm' }, '2_01711': { sex: 'm' },
    '2_01712': { sex: 'm' }, '2_01713': { sex: 'f' }, '2_01714': { sex: 'f' }, '2_01715': { sex: 'm' },
    '2_01716': { sex: 'm' }, '2_01717': { sex: 'm' }, '2_01718': { sex: 'm' }, '3_00247': { sex: 'm' },
    '3_00248': { sex: 'f' }, '4_00033': { sex: 'm', hair: 'fire' }, '6_00025': { sex: 'f' },
  },
  // More faces, for the eight-year era only (the 20-year version keeps its own). hair: in the color of that gift. old: for people past 35.
  bank8: {
    'fire-f1': { sex: 'f', hair: 'fire' }, 'fire-f2': { sex: 'f', hair: 'fire' }, 'fire-f3': { sex: 'f', hair: 'fire' }, 'fire-f4': { sex: 'f', hair: 'fire' }, 'fire-m1': { sex: 'm', hair: 'fire', old: true }, 'fire-m2': { sex: 'm', hair: 'fire' }, 'fire-m3': { sex: 'm', hair: 'fire' }, 'fire-m4': { sex: 'm', hair: 'fire' },
    'frost-f1': { sex: 'f', hair: 'frost' }, 'frost-f2': { sex: 'f', hair: 'frost', old: true }, 'frost-f3': { sex: 'f', hair: 'frost' }, 'frost-f4': { sex: 'f', hair: 'frost' }, 'frost-m1': { sex: 'm', hair: 'frost' }, 'frost-m2': { sex: 'm', hair: 'frost' }, 'frost-m3': { sex: 'm', hair: 'frost' }, 'frost-m4': { sex: 'm', hair: 'frost', old: true },
    'storm-f1': { sex: 'f', hair: 'storm' }, 'storm-f2': { sex: 'f', hair: 'storm' }, 'storm-f3': { sex: 'f', hair: 'storm' }, 'storm-f4': { sex: 'f', hair: 'storm' }, 'storm-m1': { sex: 'm', hair: 'storm' }, 'storm-m3': { sex: 'm', hair: 'storm' }, 'storm-m4': { sex: 'm', hair: 'storm', old: true },
    'light-f1': { sex: 'f', hair: 'light' }, 'light-f2': { sex: 'f', hair: 'light' }, 'light-f3': { sex: 'f', hair: 'light' }, 'light-f4': { sex: 'f', hair: 'light' }, 'light-m1': { sex: 'm', hair: 'light' }, 'light-m2': { sex: 'm', hair: 'light' }, 'light-m3': { sex: 'm', hair: 'light', old: true }, 'light-m4': { sex: 'm', hair: 'light' },
    // From Brian's portrait bank (his pick, 2026-12-23; refs/portraits/pharos).
    'pharos-01': { sex: 'f', hair: 'light' }, 'pharos-03': { sex: 'f' }, 'pharos-05': { sex: 'f' }, 'pharos-06': { sex: 'f', hair: 'light' }, 'pharos-07': { sex: 'f' },
    'pharos-08': { sex: 'm' }, 'pharos-10': { sex: 'm', hair: 'light' }, 'pharos-11': { sex: 'm' }, 'pharos-12': { sex: 'f' }, 'pharos-13': { sex: 'm', hair: 'frost' },
    'pharos-14': { sex: 'f' }, 'pharos-15': { sex: 'm' }, 'pharos-16': { sex: 'f', hair: 'frost' }, 'pharos-17': { sex: 'm', hair: 'fire' }, 'pharos-18': { sex: 'f' },
    'pharos-19': { sex: 'm' }, 'pharos-20': { sex: 'm', hair: 'light' },
  },
  // The starting roster, by name. Red and white hair go to Fire and Frost fighters whose gift is already known *(my call)*.
  start: {
    Agnes: '13_00062', Tamsin: '15_00015', Maud: '14_00015', Elinor: '2_01714', Wren: '11_00020',
    Isolde: '3_00248', Agatha: '6_00025', Maren: '2_01713',
    Garrick: '4_00033', Ulric: '10_00017', Osric: '12_00013', Roderick: '2_01712', Corwin: '2_01710',
    Edmund: '2_01715', Hal: '3_00247', Osmund: '2_01716',
  },
};
