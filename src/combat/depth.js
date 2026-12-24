// THE DEPTH PASS (2026-12-23): signatures, bond reactions and the new actions, from the design room's content sheet
// (KellyNToast1, prototypes/2026-12-23-royal-squad-depth/CONTENT.md). Names, texts and numbers; the rules that read them are in sim.js.
// Part of COMBAT (data.js), so every number can be tried by name: ?tune=combat.signs.eager.fight.first:50

// ---------------------------------------------------------------- SIGNATURES
// kind      'stat' (genetic: 1.5 times as likely to be inherited), 'gift' (needs that gift) or 'combat'
// flat      points added to a stat (3 points = one letter grade, C to B)
// stats     added to the numbers the fight reads: dodge, agility, crit in points; health and gift in % (0.08 = 8%)
// fight     what it does during the fight (see "perks" in sim.js)
// worth     what the Rating adds for what the stats do not already show (0.10 = 10% more), measured (scripts/signs.mjs)
export const SIGNS = {
  nimble:   { name: 'Nimble', kind: 'stat', rarity: 'common', text: '+3 Finesse and +8% dodge. Their dodge chance counts as crit chance too', flat: { finesse: 3 }, stats: { dodge: 8 }, fight: { dodgeCrit: 1 }, worth: 0 },
  sturdy:   { name: 'Sturdy', kind: 'stat', rarity: 'common', text: '+3 Vigor. Single-target attacks deal extra damage equal to 11% of their full Health', flat: { vigor: 3 }, fight: { bulk: 11 }, worth: 0 },
  strong:   { name: 'Strong', kind: 'stat', rarity: 'common', text: '+3 Might. When a single-target action kills, twice the damage left over hits another enemy', flat: { might: 3 }, fight: { overkill: 2 }, worth: 0.02 },
  quick:    { name: 'Quick', kind: 'stat', rarity: 'common', text: '+25 Agility. 1% more damage for every 3 Agility they have over the target', stats: { agility: 25 }, fight: { swift: 0.3333 }, worth: 0.04 },
  precise:  { name: 'Precise', kind: 'stat', rarity: 'common', text: '+10% crit chance. Each strike that crits makes them 15% stronger for the rest of the fight', stats: { crit: 10 }, fight: { onCrit: 15 }, worth: 0 },
  deadly:   { name: 'Deadly', kind: 'stat', rarity: 'rare', text: '+5% crit chance, and their crits do 150% more damage, not 75%', stats: { crit: 5 }, fight: { critDamage: 0.75 }, worth: 0.02 },
  gifted:   { name: 'Gifted', kind: 'stat', rarity: 'rare', text: 'Gift up a letter grade, and gift actions are 35% stronger', flat: { gift: 3 }, stats: { gift: 0.35 }, worth: 0 },
  hardy:    { name: 'Hardy', kind: 'stat', rarity: 'rare', text: 'Takes 20% less damage from every attack', fight: { hardy: 20 }, worth: 0.05 },
  titan:    { name: "Titan's Blood", kind: 'stat', rarity: 'epic', text: 'Might and Vigor each up a letter grade, and 12% more damage and Health', flat: { might: 3, vigor: 3 }, stats: { power: 0.12, gift: 0.12, health: 0.12 }, worth: 0 },
  ageless:  { name: 'Ageless', kind: 'stat', rarity: 'epic', text: 'Never declines with age: 1% stronger for every year past 16', worth: 0.06 },
  prodigy:  { name: 'Prodigy', kind: 'stat', rarity: 'epic', text: 'Full adult strength from 16 and 15% more for life, and knows one extra action at 16', stats: { power: 0.15, gift: 0.15, health: 0.15 }, worth: 0.0 },

  kindled:  { name: 'Kindled', kind: 'gift', gift: 'fire', rarity: 'common', text: 'Their burns last one turn longer and do double damage', fight: { burnTurns: 1, hot: 100 }, worth: 0.03 },
  rimed:    { name: 'Rimed', kind: 'gift', gift: 'frost', rarity: 'common', text: 'Their hits slow the target a little: -12 Agility for the fight', fight: { rime: 12 }, worth: 0.04 },
  fleet:    { name: 'Fleet', kind: 'gift', gift: 'storm', rarity: 'common', text: '+12% dodge', stats: { dodge: 12 }, worth: 0 },
  warm:     { name: 'Warm', kind: 'gift', gift: 'light', rarity: 'common', text: 'Heals 9% of full Health at the end of each turn', fight: { warm: 9 }, worth: 0.02 },
  scorch:   { name: 'Scorch', kind: 'gift', gift: 'fire', rarity: 'rare', text: '60% more damage to burning enemies', fight: { scorch: 60 }, worth: 0.03 },
  shatter:  { name: 'Shatter', kind: 'gift', gift: 'frost', rarity: 'rare', text: '70% more damage to Slowed or Frozen enemies', fight: { shatter: 70 }, worth: 0.02 },
  stormborn: { name: 'Stormborn', kind: 'gift', gift: 'storm', rarity: 'rare', text: '+8% dodge. Each dodge strikes the attacker with lightning', stats: { dodge: 8 }, fight: { stormborn: 1 }, worth: 0.01 },
  radiant:  { name: 'Radiant', kind: 'gift', gift: 'light', rarity: 'rare', text: 'Healing beyond full Health hits a random enemy, for up to 80', fight: { radiant: 1 }, worth: 0.03 },
  livingflame: { name: 'Living Flame', kind: 'gift', gift: 'fire', rarity: 'epic', text: 'At the end of each turn, flames hurt the enemy front row and heal them a little', fight: { livingflame: 1 }, worth: 0.12 },
  winter:   { name: 'Heart of Winter', kind: 'gift', gift: 'frost', rarity: 'epic', text: 'At the end of each turn, gains a Shield and slows the enemy front row', fight: { winter: 1 }, worth: 0.11 },
  stormeye: { name: 'Eye of the Storm', kind: 'gift', gift: 'storm', rarity: 'epic', text: 'At the end of each turn, lightning strikes a random enemy', fight: { stormeye: 1 }, worth: 0.11 },
  dawn:     { name: 'Dawn', kind: 'gift', gift: 'light', rarity: 'epic', text: 'At the end of each turn, heals the ally with the lowest % Health', fight: { dawn: 1 }, worth: 0.09 },

  eager:    { name: 'Eager', kind: 'combat', rarity: 'common', text: 'The Regular Action in slot 1 is 45% stronger', fight: { opener: 45 }, worth: 0.04 },
  vengeful: { name: 'Vengeful', kind: 'combat', rarity: 'common', text: 'Each hit they take makes their next Regular Action that does damage 25% stronger, up to 100%', fight: { grudge: 25 }, worth: 0.03 },
  ruthless: { name: 'Ruthless', kind: 'combat', rarity: 'common', text: '50% more damage to anyone burning, poisoned, Slowed, Frozen or Marked', fight: { preys: 50 }, worth: 0.04 },
  merciful: { name: 'Merciful', kind: 'combat', rarity: 'common', text: 'Heals the weakest ally for 15% of the damage they deal, and their healing is 20% stronger', fight: { mercy: 15, gives: 20 }, worth: 0.02 },
  steadfast: { name: 'Steadfast', kind: 'combat', rarity: 'rare', text: 'Their Reactions fire 75% of the time, not 50%, and hit 50% harder', fight: { react: 25, reactDamage: 50 }, worth: 0.03 },
  relentless: { name: 'Relentless', kind: 'combat', rarity: 'rare', text: 'Each kill makes them 60% stronger for the rest of the fight', fight: { onKill: 60 }, worth: 0.02 },
  bloodthirsty: { name: 'Bloodthirsty', kind: 'combat', rarity: 'rare', text: 'Heals for 30% of the damage they deal', fight: { leech: 30 }, worth: 0.04 },
  venomous: { name: 'Venomous', kind: 'combat', rarity: 'rare', text: 'Each of their hits poisons for 3 turns: 6 damage a turn, and every further hit adds 6 more', fight: { fester: 6 }, worth: 0.04 },
  warded:   { name: 'Warded', kind: 'combat', rarity: 'rare', text: 'Starts each fight with a Shield of 15% of full Health, and is 30% stronger while they have a Shield', fight: { ward: 15, warded: 30 }, worth: 0.05 },
  provoked: { name: 'Provoked', kind: 'combat', rarity: 'rare', text: 'Each Reaction they use makes them 35% stronger for the rest of the fight', fight: { onReact: 35 }, worth: 0.04 },
  concussive: { name: 'Concussive', kind: 'combat', rarity: 'rare', text: 'Each of their hits has a 30% chance to take a Regular point from the target', fight: { stun: 30 }, worth: 0.03 },
  bloodprice: { name: 'Blood Price', kind: 'combat', rarity: 'rare', text: 'Their attacks deal 35% more, and each costs them 4% of full Health', fight: { price: 35, cost: 4 }, worth: 0.05 },
  commanding: { name: 'Commanding', kind: 'combat', rarity: 'rare', text: 'While they stand, every other ally hits and heals 10% harder', fight: { command: 10 }, worth: 0.06 },
  unshakable: { name: 'Unshakable', kind: 'combat', rarity: 'epic', text: 'Their reactions always fire and hit 60% harder, and +8% Health', fight: { react: 50, reactDamage: 60 }, stats: { health: 0.08 }, worth: 0 },
  echo:     { name: 'Echo', kind: 'combat', rarity: 'epic', text: 'The Regular Action in slot 3 fires a second time at full strength, if it hits, heals or shields', fight: { echo: 100 }, worth: 0.04 },
  bastion:  { name: 'Bastion', kind: 'combat', rarity: 'epic', text: 'Every single-target attack aims at them while they stand, and they take 30% less damage', fight: { taunt: 1, hardy: 30 }, worth: 0.09 },
  whirlwind: { name: 'Whirlwind', kind: 'combat', rarity: 'epic', text: 'Their single-target Regular Actions also strike another enemy at 60% strength', fight: { whirl: 60 }, worth: 0.06 },
  ascendant: { name: 'Ascendant', kind: 'combat', rarity: 'epic', text: '25% stronger at the end of every turn, for the rest of the fight', fight: { ascend: 25 }, worth: 0.06 },
  executioner: { name: 'Executioner', kind: 'combat', rarity: 'epic', text: '15% more damage. A kill grants an immediate extra action, once per turn', stats: { power: 0.15, gift: 0.15 }, fight: { executioner: 1 }, worth: 0 },
};
export const RARITY = { common: 'Common', rare: 'Rare', epic: 'Epic' };

// ---------------------------------------------------------------- BOND REACTIONS
// Always fire, once per round, and cost no Reaction point. text: {a} is who has it, {b} the other.
export const BONDS = {
  kinshield: { name: "Parent's Shield", pair: 'parent and child', text: 'If a blow would down {b}, {a} takes it instead' },
  vow:       { name: 'Vow', pair: 'married', text: 'When one is downed, the other strikes back at once' },
  sibling:   { name: 'Side by Side', pair: 'siblings', text: "When one hits with a Regular Action, the other strikes the same enemy" },
  student:   { name: 'As I Was Taught', pair: 'mentor and student', text: "{a} repeats {b}'s Regular Action at {n}% strength" },
  rival:     { name: 'Rivalry', pair: 'parted', text: 'When one scores a kill, the other gains {n}% crit chance for the fight' },
};

// ---------------------------------------------------------------- THE NEW ACTIONS (added to the class sheet's own in data.js)
// magic: spells; they go through plate (a Shield wall's armor), as gift actions do. pierce: ignores Armor. sure: cannot be dodged.
// once: at most once a fight. add: true keeps them off the plain units of the combat prototype, whose rules are compared fight for fight.
const NEW = {
  cleave:     { cls: 'warrior', type: 'regular', name: 'Cleave', damage: 'area', hits: 'front', text: 'Minor damage to the enemy front row.' },
  reckless:   { cls: 'warrior', type: 'regular', name: 'Reckless Swing', damage: 'high', hits: 'one', target: 'normal', exposes: true, text: 'High damage to one enemy. The Warrior takes 30% more damage until their next action.' },
  brace:      { cls: 'warrior', type: 'regular', name: 'Brace', self: true, text: 'Gains a Shield worth a quarter of full Health.' },
  retaliate:  { cls: 'warrior', type: 'reaction', name: 'Retaliate', damage: 'low', text: 'When the Warrior is damaged by a single-target action, strikes the attacker for low damage.' },
  bloodlust:  { cls: 'warrior', type: 'reaction', name: 'Bloodlust', text: 'When the Warrior kills an enemy, uses Slash at once on another.' },
  breath:     { cls: 'warrior', type: 'reaction', name: 'Second Breath', once: true, text: 'When the Warrior drops below 30% Health, heals a quarter of full Health. Once a fight.' },

  twinstrike: { cls: 'rogue', type: 'regular', name: 'Twin Strike', damage: 'low', hits: 'one', target: 'normal', shots: 2, same: true, text: 'Strikes one enemy twice. Each hit: low damage, and can crit.' },
  eviscerate: { cls: 'rogue', type: 'regular', name: 'Eviscerate', damage: 'medium', finish: 'high', hits: 'one', target: 'normal', text: 'Medium damage to one enemy, or high if they are below half Health.' },
  poisoned:   { cls: 'rogue', type: 'regular', name: 'Poisoned Blade', damage: 'low', hits: 'one', target: 'normal', poisons: true, text: 'Low damage and poison to one enemy.' },
  evasion:    { cls: 'rogue', type: 'reaction', name: 'Evasion', text: 'When the Rogue is attacked by a single-target action, dodges it.' },
  opportunist: { cls: 'rogue', type: 'reaction', name: 'Opportunist', damage: 'low', text: 'When an ally crits an enemy, strikes that enemy for low damage.' },
  vanish:     { cls: 'rogue', type: 'reaction', name: 'Vanish', once: true, text: 'When the Rogue drops below half Health, cannot be targeted until they next act. Once a fight.' },

  bolt:       { cls: 'mage', type: 'regular', name: 'Arcane Bolt', damage: 'medium', hits: 'one', target: 'normal', magic: true, text: 'Medium damage to one enemy.' },
  barrage:    { cls: 'mage', type: 'regular', name: 'Arcane Barrage', damage: 'area', hits: 'back', magic: true, text: 'Minor damage to the enemy back row.' },
  pyroblast:  { cls: 'mage', type: 'regular', name: 'Pyroblast', damage: 'high', hits: 'one', target: 'normal', slot: 3, magic: true, text: 'High damage to one enemy. Always 3rd.' },
  manashield: { cls: 'mage', type: 'reaction', name: 'Mana Shield', text: 'When the Mage is hit, halves the damage.' },
  spellecho:  { cls: 'mage', type: 'reaction', name: 'Spell Echo', text: 'When the Mage kills an enemy, uses the Regular Action in slot 1 again.' },
  backlash:   { cls: 'mage', type: 'reaction', name: 'Backlash', damage: 'low', magic: true, text: 'When an enemy uses a Reaction, hits that enemy for low damage.' },

  volley:     { cls: 'hunter', type: 'regular', name: 'Volley', damage: 'area', hits: 'back', text: 'Minor damage to the enemy back row.' },
  piercing:   { cls: 'hunter', type: 'regular', name: 'Piercing Shot', damage: 'medium', hits: 'one', target: 'normal', pierce: true, text: 'Medium damage to one enemy. Ignores Armor.' },
  twinshot:   { cls: 'hunter', type: 'regular', name: 'Twin Shot', damage: 'low', hits: 'one', target: 'random', shots: 2, text: 'Fires twice. Each shot: low damage to a random enemy.' },
  covering:   { cls: 'hunter', type: 'reaction', name: 'Covering Fire', damage: 'low', text: 'When an ally is attacked by a single-target action, shoots the attacker for low damage.' },
  quickdraw:  { cls: 'hunter', type: 'reaction', name: 'Quick Draw', text: 'At the start of combat, uses Shoot once.' },
  eagleeye:   { cls: 'hunter', type: 'reaction', name: 'Eagle Eye', damage: 'low', sure: true, text: "When an enemy dodges an ally's attack, shoots that enemy for low damage that cannot be dodged." },

  smite:      { cls: 'priest', type: 'regular', name: 'Smite', damage: 'medium', hits: 'one', target: 'normal', magic: true, text: 'Medium damage to one enemy.' },
  renew:      { cls: 'priest', type: 'regular', name: 'Renew', healing: 'low', renews: true, text: 'Low healing to the ally with the lowest % health, now and at the end of the next two turns.' },
  sanctuary:  { cls: 'priest', type: 'regular', name: 'Sanctuary', shield: 'low', on: 'all', text: 'A low Shield on all allies.' },
  guardian:   { cls: 'priest', type: 'reaction', name: 'Guardian Spirit', once: true, text: 'When an attack would down an ally, they stay up at 1 Health. Once a fight.' },
  purify:     { cls: 'priest', type: 'reaction', name: 'Purify', healing: 'small', text: 'When an ally is burned, poisoned or slowed, removes it. Small healing to that ally.' },
  wrath:      { cls: 'priest', type: 'reaction', name: 'Divine Wrath', damage: 'medium', magic: true, text: 'When an ally is downed, medium damage to the killer.' },

  crusader:   { cls: 'paladin', type: 'regular', name: 'Crusader Strike', damage: 'medium', hits: 'one', target: 'normal', mends: 'small', text: 'Medium damage to one enemy, and small healing to the Paladin.' },
  faith:      { cls: 'paladin', type: 'regular', name: 'Shield of Faith', shield: 'medium', on: 'lowest', text: 'A medium Shield on the ally with the lowest % health.' },
  judgment:   { cls: 'paladin', type: 'regular', name: 'Judgment', damage: 'high', hits: 'one', target: 'normal', slot: 3, text: 'High damage to one enemy. Always 3rd.' },
  devotion:   { cls: 'paladin', type: 'reaction', name: 'Devotion', text: "When an adjacent ally is hit, takes half of the damage in their place." },
  oath:       { cls: 'paladin', type: 'reaction', name: 'Sacred Oath', shield: 'low', text: 'At the start of combat, front-row allies gain a low Shield.' },
  rebuke:     { cls: 'paladin', type: 'reaction', name: 'Rebuke', text: 'When an enemy crits an ally, that enemy loses a Regular point.' },

  strike:     { cls: 'any', type: 'regular', name: 'Strike', damage: 'low', hits: 'one', target: 'normal', text: 'Low damage to one enemy.' },
  defend:     { cls: 'any', type: 'regular', name: 'Defend', self: true, text: 'Takes half damage until their next action.' },
  focus:      { cls: 'any', type: 'regular', name: 'Focus', self: true, text: 'Their next action deals 50% more damage.' },
  avenge:     { cls: 'any', type: 'reaction', name: 'Avenge', damage: 'low', text: 'When an ally is downed, strikes the killer for low damage.' },
  takecover:  { cls: 'any', type: 'reaction', name: 'Take Cover', text: 'When hit by an action that hits several units, takes half of it.' },

  // GIFT ACTIONS (Brian, 2026-12-23: "2 more default ones you get at age 16 (it randomly chooses 1 of the 3 for the domain), as well as
  // 3 actions and reactions per domain that can be learned in growth events later on"). The first of each three, and only it, was there before.
  // deal: 'start' is one of the three dealt at 16; 'later' is offered at growth moments. First draft of the content is *(my call)*.
  flamelash:  { cls: 'fire', gift: true, deal: 'start', magic: true, type: 'regular', name: 'Flame Lash', damage: 'lance', hits: 'one', target: 'normal', burns: true, text: 'Low damage and a burn to one enemy.' },
  cinderrain: { cls: 'fire', gift: true, deal: 'start', magic: true, type: 'regular', name: 'Cinder Rain', damage: 'flame', hits: 'back', burns: true, text: 'Minor damage and a weak burn to the enemy back row.' },
  inferno:    { cls: 'fire', gift: true, deal: 'later', magic: true, type: 'regular', name: 'Inferno', damage: 'burst', hits: 'all', burns: true, slot: 3, text: 'Minor damage and a weak burn to all enemies. Always 3rd.' },
  combust:    { cls: 'fire', gift: true, deal: 'later', magic: true, type: 'regular', name: 'Combust', damage: 'medium', finish: 'high', finishIf: 'burn', hits: 'one', target: 'normal', text: 'Medium damage to one enemy, or high if they are burning.' },
  cauterize:  { cls: 'fire', gift: true, deal: 'later', type: 'regular', name: 'Cauterize', healing: 'low', cleans: true, text: 'Low healing to the ally with the lowest % health. Removes burn, poison and Slow from them.' },
  flareup:    { cls: 'fire', gift: true, deal: 'later', magic: true, type: 'reaction', name: 'Flare Up', damage: 'flame', burns: true, burnsHard: true, text: 'When damaged by a single-target action, deals minor damage and a burn to the attacker.' },
  fanflames:  { cls: 'fire', gift: true, deal: 'later', magic: true, type: 'reaction', name: 'Fan the Flames', damage: 'eye', text: 'When an ally hits a burning enemy, deals minor damage to that enemy.' },
  pyre:       { cls: 'fire', gift: true, deal: 'later', magic: true, type: 'reaction', name: 'Pyre', sweeps: true, damage: 'burst', burns: true, text: 'When an ally is downed, minor damage and a weak burn to the enemy front row.' },

  frostward:  { cls: 'frost', gift: true, deal: 'start', type: 'regular', name: 'Frost Ward', shield: 'medium', on: 'lowest', text: 'A medium Shield on the ally with the lowest % health.' },
  frostbreath: { cls: 'frost', gift: true, deal: 'start', magic: true, type: 'regular', name: 'Frost Breath', damage: 'flame', hits: 'front', slows: true, text: 'Minor damage to the enemy front row, and Slows them: they act last.' },
  blizzard:   { cls: 'frost', gift: true, deal: 'later', magic: true, type: 'regular', name: 'Blizzard', damage: 'burst', hits: 'all', slows: true, slot: 3, text: 'Minor damage to all enemies, and Slows them. Always 3rd.' },
  icebreaker: { cls: 'frost', gift: true, deal: 'later', magic: true, type: 'regular', name: 'Icebreaker', damage: 'medium', finish: 'high', finishIf: 'slow', hits: 'one', target: 'normal', text: 'Medium damage to one enemy, or high if they are Slowed or Frozen.' },
  glacialwall: { cls: 'frost', gift: true, deal: 'later', type: 'regular', name: 'Glacial Wall', shield: 'low', on: 'front', text: 'A low Shield on every ally in the front row.' },
  chilltouch: { cls: 'frost', gift: true, deal: 'later', magic: true, type: 'reaction', name: 'Chilling Touch', damage: 'flame', slows: true, text: 'When damaged by a single-target action, deals minor damage to the attacker and Slows them.' },
  frostguard: { cls: 'frost', gift: true, deal: 'later', type: 'reaction', name: 'Frostguard', shield: 'low', text: 'When an ally drops below half Health, gives them a low Shield.' },
  coldsnap:   { cls: 'frost', gift: true, deal: 'later', magic: true, type: 'reaction', name: 'Cold Snap', sweeps: true, damage: 'flame', slows: true, text: 'At the start of combat, minor damage to the enemy front row, and Slows them.' },

  thunderbolt: { cls: 'storm', gift: true, deal: 'start', magic: true, sure: true, type: 'regular', name: 'Thunderbolt', damage: 'bolt', hits: 'one', target: 'normal', text: 'Low damage to one enemy. Cannot be dodged.' },
  shock:      { cls: 'storm', gift: true, deal: 'start', magic: true, type: 'regular', name: 'Shock', damage: 'lance', hits: 'one', target: 'normal', steals: 'reaction', text: 'Low damage to one enemy, who loses a Reaction point.' },
  tempest:    { cls: 'storm', gift: true, deal: 'later', magic: true, sure: true, type: 'regular', name: 'Tempest', damage: 'eye', hits: 'one', target: 'random', shots: 3, text: 'Three bolts. Each: minor damage to a random enemy. Cannot be dodged.' },
  thunderclap: { cls: 'storm', gift: true, deal: 'later', magic: true, type: 'regular', name: 'Thunderclap', damage: 'chain', hits: 'front', steals: 'reaction', text: 'Minor damage to the enemy front row. Each loses a Reaction point.' },
  stormspear: { cls: 'storm', gift: true, deal: 'later', magic: true, sure: true, type: 'regular', name: 'Storm Spear', damage: 'high', hits: 'one', target: 'normal', slot: 3, text: 'High damage to one enemy. Cannot be dodged. Always 3rd.' },
  slipstream: { cls: 'storm', gift: true, deal: 'later', type: 'reaction', name: 'Slipstream', text: 'After dodging an attack, their next action deals 50% more damage.' },
  arc:        { cls: 'storm', gift: true, deal: 'later', magic: true, sure: true, type: 'reaction', name: 'Arc', damage: 'eye', text: 'When an ally crits, lightning jumps to another enemy for minor damage.' },
  firstbolt:  { cls: 'storm', gift: true, deal: 'later', magic: true, sure: true, type: 'reaction', name: 'First Bolt', damage: 'lance', text: 'At the start of combat, low damage to a random enemy.' },

  sunlance:   { cls: 'light', gift: true, deal: 'start', magic: true, type: 'regular', name: 'Sunlance', damage: 'lance', hits: 'one', target: 'normal', aids: 'small', text: 'Low damage to one enemy, and small healing to the ally with the lowest % health.' },
  daybreak:   { cls: 'light', gift: true, deal: 'start', type: 'regular', name: 'Daybreak', healing: 'dawn', hits: 'all', text: 'Small healing to all allies.' },
  sunburst:   { cls: 'light', gift: true, deal: 'later', magic: true, type: 'regular', name: 'Sunburst', damage: 'burst', healing: 'dawn', hits: 'all', heals: 'all', slot: 3, text: 'Minor damage to all enemies and small healing to all allies. Always 3rd.' },
  truelight:  { cls: 'light', gift: true, deal: 'later', magic: true, sure: true, pierce: true, type: 'regular', name: 'True Light', damage: 'medium', hits: 'one', target: 'normal', text: 'Medium damage to one enemy. Ignores Armor and cannot be dodged.' },
  cleansing:  { cls: 'light', gift: true, deal: 'later', type: 'regular', name: 'Cleansing Light', healing: 'dawn', hits: 'all', cleans: true, text: 'Small healing to all allies. Removes burn, poison and Slow from them.' },
  soothing:   { cls: 'light', gift: true, deal: 'later', type: 'reaction', name: 'Soothing Light', healing: 'low', text: 'When an ally drops below half Health, low healing to that ally.' },
  halo:       { cls: 'light', gift: true, deal: 'later', type: 'reaction', name: 'Halo', text: 'When an adjacent ally is hit by a single-target action, halves the damage.' },
  vigil:      { cls: 'light', gift: true, deal: 'later', type: 'reaction', name: 'Vigil', healing: 'dawn', text: 'When an ally is downed, small healing to every ally still standing.' },

  // what signatures, bonds and poison do in the fight: never learned, never on a card
  livingflame: { cls: 'fx', type: 'sign', gift: true, magic: true, sure: true, name: 'Living Flame', damage: 'flame', healing: 'small' },
  winter:     { cls: 'fx', type: 'sign', gift: true, name: 'Heart of Winter', shield: 'winter' },
  stormeye:   { cls: 'fx', type: 'sign', gift: true, magic: true, sure: true, name: 'Eye of the Storm', damage: 'eye' },
  dawn:       { cls: 'fx', type: 'sign', gift: true, name: 'Dawn', healing: 'dawn' },
  warm:       { cls: 'fx', type: 'sign', gift: true, quick: true, name: 'Warm' },
  stormborn:  { cls: 'fx', type: 'sign', gift: true, magic: true, sure: true, name: 'Stormborn', damage: 'eye' },
  radiant:    { cls: 'fx', type: 'sign', gift: true, magic: true, sure: true, name: 'Radiant', damage: 'eye' },
  leech:      { cls: 'fx', type: 'sign', quick: true, name: 'Bloodthirsty' },
  overkill:   { cls: 'fx', type: 'sign', sure: true, name: 'Strong' },
  mercy:      { cls: 'fx', type: 'sign', quick: true, name: 'Merciful' },
  kinshield:  { cls: 'fx', type: 'bond', bond: true, name: BONDS.kinshield.name },
  vow:        { cls: 'fx', type: 'bond', bond: true, name: BONDS.vow.name, damage: 'medium' },
  sibling:    { cls: 'fx', type: 'bond', bond: true, name: BONDS.sibling.name, damage: 'low' },
  student:    { cls: 'fx', type: 'bond', bond: true, name: BONDS.student.name },
  rival:      { cls: 'fx', type: 'bond', bond: true, name: BONDS.rival.name },
};
export const NEW_ABILITIES = Object.fromEntries(Object.entries(NEW).map(([k, a]) => [k, { ...a, add: true }]));
export const GENERIC = Object.keys(NEW).filter((k) => NEW[k].cls === 'any');
