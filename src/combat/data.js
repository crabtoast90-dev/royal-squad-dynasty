// THE FIGHT: every combat number lives in this file. Copied from royal-squad-combat on 2026-12-23; what changed for the
// eight-year era is marked (era). How a character's stats, age, bonds and traits turn into these numbers, and the enemy
// squads of each year, are in src/dynasty/real.js. To try a number: ?tune=combat.classes.rogue.crit:40

import { SIGNS, BONDS, NEW_ABILITIES } from './depth.js';
import { GEAR } from './gear.js';

export const COMBAT = {
  gear: GEAR,
  signs: SIGNS, bonds: BONDS, // the depth pass: signatures and bond reactions (depth.js)

  // ---------------------------------------------------------------- THE TIERS
  // What "low", "medium" and "high" mean on every ability.
  damage: { low: 45, medium: 85, high: 125,
    retribution: 60,         // the Paladin's Retribution has its own number: at medium (85) it killed Mages, Hunters and Rogues from full health
    area: 27,                // (era) every attack that hits several enemies: low less 40% (Brian, 2026-12-23: "AoE attacks are overpowered")
    burst: 27, lance: 55, chain: 23, flame: 14, eye: 32, bolt: 68 },   // (era) the gift actions: Wildfire (45 less 40%), Ice Lance, Chain Lightning (38 less 40%). The Gift stat scales them
  healing: { small: 14, dawn: 22, low: 28, medium: 55, holy: 45 },   // (era) holy: Holy Light, the Light gift's action

  shield: { low: 18, medium: 45, winter: 18 },   // (era) what the shielding actions give

  // ---------------------------------------------------------------- THE CLASSES
  // health    how much damage the unit can take
  // power     % of the tier damage and healing it deals (100 = exactly the tier number)
  // crit      % chance to crit
  // dodge     % chance an attack misses the unit completely
  // armor     % of each hit that is blocked (10 armor = 10% less damage)
  // agility   turn order: highest acts first
  // presence  how often it gets picked by Normal targeting (compared with its squad mates)
  classes: {
    warrior: { name: 'Warrior', health: 145, power: 100, crit: 10, dodge: 0,  armor: 15, agility: 45, presence: 130 },
    rogue:   { name: 'Rogue',   health: 85,  power: 100, crit: 25, dodge: 15, armor: 0,  agility: 65, presence: 80 },
    mage:    { name: 'Mage',    health: 80,  power: 100, crit: 10, dodge: 0,  armor: 0,  agility: 55, presence: 90 },
    hunter:  { name: 'Hunter',  health: 80,  power: 100, crit: 15, dodge: 5,  armor: 5,  agility: 70, presence: 90 },
    priest:  { name: 'Priest',  health: 115, power: 120, crit: 5,  dodge: 0,  armor: 5,  agility: 50, presence: 90 },
    paladin: { name: 'Paladin', health: 115, power: 100, crit: 5,  dodge: 0,  armor: 10, agility: 35, presence: 120 },
  },

  // ---------------------------------------------------------------- THE RULES
  rules: {
    turnsPerRound: 3,
    regularPoints: 3,        // per unit, per round
    reactionPoints: 3,       // per unit, per round
    frontRowPresence: 1.5,   // Presence counts this much more in the front row
    critDamage: 1.75,        // a crit deals this many times the damage
    highCrit: 70,            // % crit chance of the abilities that say "high crit chance"
    burnDamage: 10,          // a burning unit takes this at the end of every turn (ignores armor and dodge)
    areaBurn: 6,             // (era) the same when an attack on several enemies set it (Flamestrike): 40% less
    burnTurns: 3,            // how many turns burn lasts; burning again starts the count over, it does not stack
    maxArmor: 75,            // armor and dodge can never go above these
    maxDodge: 75,
    slowAgility: 40,         // (era) a Slowed unit's Agility drops by this much, so it acts last
    shieldCap: 0.5,          // (era) Shield never goes above this share of the unit's full health
    radiantCap: 80,        // (era) the most one overflowing heal can do as Radiant damage
    honed: 30, honedReact: 25,         // (era) a mastered action: this % stronger; a mastered Reaction: this many points likelier to fire
    poisonDamage: 10, poisonTurns: 3,   // (era) poison: like a burn, and the two add up
    exposed: 30, guard: 50, focus: 50,  // (era) Reckless Swing, Defend, Focus: %
    brace: 25,               // (era) Brace: a Shield of this % of full health
    breathBelow: 30, breathHeals: 25, vanishBelow: 50,  // (era) Second Breath and Vanish
    studentPower: 40, rivalCrit: 15,    // (era) bond reactions: As I Was Taught, Rivalry
    maxRounds: 12,           // safety stop only: a fight this long is called a draw
  },

  // ---------------------------------------------------------------- THE REACTIONS' OWN NUMBERS
  reactions: {
    chance: 50,              // a reaction's chance to trigger when its moment comes (Brian's rule; taken out for the era on 2026-12-23, and put back by him the same day)
    enrageDamage: 50,        // Enrage: +% damage for the rest of combat
    executorBelow: 15,       // Executor: fires when an enemy drops below this % health
    packDodge: 10,           // Aspect of the Pack: +dodge for the whole squad
    markDamage: 30,          // Mark: the Hunter who marked them deals +% damage to them
    markPrey: 1,             // (era) "trigger at the start of combat and ... cause the Hunter to target that enemy with all their actions if eligible, with the Hunter dealing 30% more damage to them" (Brian, 2026-12-24). 0: the combat prototype's Mark
    iceblockTurns: 1,        // Ice Block: lasts this many turns (era: "One-turn saves" on; it was the rest of the round)
    iceblockPerFight: 99,    // Ice Block: most uses in one fight (99 = no limit, so once every round)
    reviveHealth: 50,        // Resurrection: back at this % health
    mendingCharges: 1,       // Prayer of Mending: uses per round (era: 1, Brian 2026-12-23; it was 2)
    blessStats: 20,          // Bless: +% to every stat until the end of the round
    auraArmor: 10,           // Protection Aura: +armor for the whole squad
    giantslayer: 25, avenger: 20, savior: 25,   // (era) the deed traits' own numbers, as the pitch has them
    saveBelow: 25,           // (era) healing an ally under this % health counts as keeping them from falling
    vengeanceDamage: 100,    // Divine Vengeance: +% damage for the rest of combat (100 = double)
    vengeanceTurns: 1,       // Divine Vengeance: immune for this many turns (era: "One-turn saves" on; it was a round)
  },

  // ---------------------------------------------------------------- THE ABILITIES
  // The class sheet. damage / healing name a tier above. hits: 'one', 'all', or 'front' (the enemy front row).
  // target: 'normal' (by Presence), 'random' (every enemy equally likely), 'back' (back row, by Presence).
  // slot: 3 means it is locked to the 3rd place in the order.
  abilities: {
    slash:        { cls: 'warrior', type: 'regular', name: 'Slash', damage: 'medium', hits: 'one', target: 'normal', text: 'Medium damage to one enemy.' },
    stunning:     { cls: 'warrior', type: 'regular', name: 'Stunning Strike', damage: 'low', hits: 'one', target: 'normal', steals: 'reaction', text: 'Low damage. The target loses a Reaction point.' },
    momentous:    { cls: 'warrior', type: 'regular', name: 'Momentous Blow', damage: 'high', hits: 'one', target: 'normal', slot: 3, text: 'High damage to one enemy. Always 3rd.' },
    protector:    { cls: 'warrior', type: 'reaction', name: 'Protector', text: 'When a back-row ally is targeted by a Regular Action, the Warrior takes the attack instead.' },
    parry:        { cls: 'warrior', type: 'reaction', name: 'Parry', text: 'When the Warrior is attacked, blocks it. No damage.' },
    enrage:       { cls: 'warrior', type: 'reaction', name: 'Enrage', text: 'When an ally dies, +50% damage for the rest of combat.' },

    stab:         { cls: 'rogue', type: 'regular', name: 'Stab', damage: 'low', hits: 'one', target: 'normal', highCrit: true, text: 'Low damage to one enemy, high crit chance.' },
    knives:       { cls: 'rogue', type: 'regular', name: 'Fan of Knives', damage: 'area', hits: 'all', text: 'Minor damage to all enemies.' },
    shadowstep:   { cls: 'rogue', type: 'regular', name: 'Shadowstep', damage: 'low', hits: 'one', target: 'back', highCrit: true, text: 'Low damage to a back-row enemy, high crit chance.' },
    followup:     { cls: 'rogue', type: 'reaction', name: 'Follow-up', damage: 'low', text: 'When the Rogue damages an enemy with a Regular Action, strikes that enemy again for low damage.' },
    stealth:      { cls: 'rogue', type: 'reaction', name: 'Stealth', text: 'At the start of combat, cannot be targeted until the Rogue next acts.' },
    executor:     { cls: 'rogue', type: 'reaction', name: 'Executor', text: 'When an enemy drops below 15% health, kills it.' },

    fireball:     { cls: 'mage', magic: true, type: 'regular', name: 'Fireball', damage: 'medium', hits: 'one', target: 'random', burns: true, text: 'Medium damage and burn to a random enemy.' },
    flamestrike:  { cls: 'mage', magic: true, type: 'regular', name: 'Flamestrike', damage: 'area', hits: 'all', burns: true, text: 'Minor damage and a weak burn to all enemies.' },
    missile:      { cls: 'mage', magic: true, type: 'regular', name: 'Magic Missile', damage: 'low', hits: 'one', target: 'random', shots: 3, text: 'Fires 3 times. Each shot: low damage to a random enemy.' },
    counterspell: { cls: 'mage', type: 'reaction', name: 'Counterspell', text: "When an enemy Mage or Priest takes a Regular Action, cancels it." },
    iceblock:     { cls: 'mage', type: 'reaction', name: 'Ice Block', text: 'When a single-target action would kill the Mage: immune, but cannot act, for one turn.' },
    resonance:    { cls: 'mage', type: 'reaction', name: 'Arcane Resonance', text: 'At the end of the 3rd turn, uses the Regular Action in slot 2 again.' },

    shoot:        { cls: 'hunter', type: 'regular', name: 'Shoot', damage: 'medium', hits: 'one', target: 'normal', text: 'Medium damage to one enemy.' },
    rain:         { cls: 'hunter', type: 'regular', name: 'Rain of Arrows', damage: 'area', hits: 'front', text: 'Minor damage to the enemy front row.' },
    deadly:       { cls: 'hunter', type: 'regular', name: 'Deadly Shot', damage: 'medium', hits: 'one', target: 'normal', alwaysCrit: true, slot: 3, text: 'Medium damage, always a crit. Always 3rd.' },
    pack:         { cls: 'hunter', type: 'reaction', name: 'Aspect of the Pack', text: 'At the start of combat, all allies gain 10% dodge.' },
    teamup:       { cls: 'hunter', type: 'reaction', name: 'Team-up', damage: 'low', text: 'When another ally damages a Marked enemy, shoots it for low damage.' },
    mark:         { cls: 'hunter', type: 'reaction', name: 'Mark', text: 'At the start of combat, marks the boss, or the enemy who hits hardest. The Hunter aims every action at them if it can reach them, and deals 30% more damage to them.' },

    heal:         { cls: 'priest', type: 'regular', name: 'Heal', healing: 'medium', text: 'Medium healing to the ally with the lowest % health.' },
    nova:         { cls: 'priest', magic: true, type: 'regular', name: 'Holy Nova', damage: 'area', healing: 'low', hits: 'front', heals: 'all', text: 'Low healing to all allies and minor damage to the enemy front row.' },
    nosferatu:    { cls: 'priest', magic: true, type: 'regular', name: 'Nosferatu', damage: 'low', hits: 'one', target: 'normal', drains: true, text: 'Low damage to one enemy. Heals the Priest for the damage dealt.' },
    resurrection: { cls: 'priest', type: 'reaction', name: 'Resurrection', text: 'When an ally dies, channels until the end of the round. The ally returns at 50% health at the start of the next turn.' },
    mending:      { cls: 'priest', type: 'reaction', name: 'Prayer of Mending', healing: 'low', text: 'When an ally is damaged by a single-target action, low healing to that ally.' },
    bless:        { cls: 'priest', type: 'reaction', name: 'Bless', text: 'When an ally uses a Reaction, that ally gains 20% to all stats until the end of the round.' },

    consecration: { cls: 'paladin', type: 'regular', name: 'Consecration', damage: 'area', hits: 'front', text: 'Minor damage to the enemy front row.' },
    hammer:       { cls: 'paladin', type: 'regular', name: 'Hammer of Justice', damage: 'low', hits: 'one', target: 'normal', steals: 'regular', text: 'Low damage. The target loses a Regular point.' },
    layhands:     { cls: 'paladin', type: 'regular', name: 'Lay on Hands', text: 'Fully heals the adjacent ally with the lowest % health.' },
    aura:         { cls: 'paladin', type: 'reaction', name: 'Protection Aura', text: 'At the start of combat, all allies gain 10 Armor.' },
    vengeance:    { cls: 'paladin', type: 'reaction', name: 'Divine Vengeance', text: 'When all other allies are dead: double damage for the rest of combat and immune for one turn.' },
    retribution:  { cls: 'paladin', type: 'reaction', name: 'Retribution', damage: 'retribution', text: 'When the Paladin is damaged by an action, damages the attacker back (more than low, less than medium).' },

    // (era) THE GIFT ACTIONS: one per gift, a fourth kind of Regular Action, scaled by the Gift stat. From the gift abilities in
    // src/dynasty/content.js and the pitch. Fire's was called Fireball; the Mage already has a Fireball, so it is Wildfire here.
    // hits: 'near' = one enemy and everyone next to it; 'chain' = one enemy, then up to 2 others.
    wildfire:     { cls: 'fire', gift: true, deal: 'start', magic: true, type: 'regular', name: 'Wildfire', damage: 'burst', hits: 'near', text: 'Minor damage to one enemy and every enemy next to it.' },
    icelance:     { cls: 'frost', gift: true, deal: 'start', magic: true, type: 'regular', name: 'Ice Lance', damage: 'lance', hits: 'one', target: 'normal', chills: true, text: 'Low damage and Slows: the target acts last. A Slowed target is Frozen instead: it misses its next turn.' },
    chainlight:   { cls: 'storm', gift: true, deal: 'start', magic: true, type: 'regular', name: 'Chain Lightning', damage: 'chain', hits: 'chain', text: 'Minor damage to one enemy, then jumps to up to 2 others.' },
    holylight:    { cls: 'light', gift: true, deal: 'start', type: 'regular', name: 'Holy Light', healing: 'holy', shields: true, text: 'Heals the ally with the lowest % health. Healing they do not need becomes Shield.' },
    ...NEW_ABILITIES,
  },
};

export const GIFT_ACTION = { fire: 'wildfire', frost: 'icelance', storm: 'chainlight', light: 'holylight' };
export const CLASS_IDS = Object.keys(COMBAT.classes);
export const SLOTS = ['F1', 'F2', 'F3', 'B1', 'B2', 'B3'];
