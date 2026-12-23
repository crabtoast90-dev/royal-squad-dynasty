// The enemy of each year: seven identities, from the content sheet, and what each one is made of. Numbers and content only;
// makeFoes in kit.js puts them on the field. Every unit starts from its class (combat/data.js) times the year's health and power
// (era8.js), times its own h and p here. perk: what the identity gives its units in the fight (sim.js):
//   plate   weapon hits do this % less; magic, gifts and hits that ignore Armor go through
//   flier   Hunters' shots cannot be dodged
//   crowd   hits that reach several do this % more; thick: this % less
//   brittle high-damage hits do this % more
//   react   added to the 50% chance of their reactions; points: Reaction points a round
// sizes: the whole squad's health and power by how many you field, measured so that random squads win half of the fights against each of
// the seven at every size: what makes a year easier or harder is what you bring.
export const UNITS = {
  shield:  { cls: 'warrior', order: ['slash', 'brace', 'momentous'], reactions: ['protector', 'parry'], h: 1, p: 0.95, perk: { plate: 58 } },
  bulwark: { cls: 'paladin', order: ['hammer', 'consecration', 'judgment'], reactions: ['retribution', 'aura'], h: 1, p: 0.95, perk: { plate: 58 } },
  mender:  { cls: 'priest', order: ['smite', 'heal', 'renew'], reactions: ['mending', 'guardian'], h: 0.9, p: 0.9 },
  adept:   { cls: 'mage', order: ['bolt', 'fireball', 'pyroblast'], reactions: ['iceblock', 'manashield'], h: 0.9, p: 0.8 },

  screen:  { cls: 'warrior', order: ['slash', 'defend', 'stunning'], reactions: ['parry', 'enrage'], h: 1.35, p: 0.6 },
  cannon:  { cls: 'mage', order: ['fireball', 'bolt', 'pyroblast'], reactions: ['spellecho', 'resonance'], h: 0.38, p: 1.6, perk: { crowd: 130 } },
  archer:  { cls: 'hunter', order: ['shoot', 'volley', 'deadly'], reactions: ['mark', 'teamup'], h: 0.38, p: 1.6, perk: { crowd: 130 } },

  raider:  { cls: 'warrior', order: ['strike', 'slash', 'cleave'], reactions: ['avenge'], h: 0.42, p: 0.55, perk: { crowd: 100 } },
  cutter:  { cls: 'rogue', order: ['stab', 'eviscerate', 'strike'], reactions: ['followup'], h: 0.55, p: 0.55, perk: { crowd: 100 } },
  slinger: { cls: 'hunter', order: ['shoot', 'twinshot', 'strike'], reactions: ['avenge'], h: 0.55, p: 0.55, perk: { crowd: 100 } },

  champion: { cls: 'warrior', name: 'Champion', huge: true, order: ['cleave', 'reckless', 'momentous'], reactions: ['parry', 'retaliate', 'breath'], h: 1, p: 1, perk: { thick: 70 } },
  titan:   { cls: 'paladin', name: 'Champion', huge: true, order: ['consecration', 'crusader', 'judgment'], reactions: ['retribution', 'takecover'], h: 1.1, p: 1, perk: { thick: 70 } },

  burner:  { cls: 'mage', order: ['fireball', 'flamestrike', 'missile'], reactions: ['backlash', 'iceblock'], h: 1, p: 1, perk: { brittle: 125 } },
  healer:  { cls: 'priest', order: ['heal', 'smite', 'renew'], reactions: ['mending', 'resurrection'], h: 1, p: 1.25, perk: { brittle: 125 } },
  binder:  { cls: 'priest', order: ['renew', 'heal', 'smite'], reactions: ['bless', 'mending'], h: 1, p: 1.25, perk: { brittle: 125 } },

  dancer:  { cls: 'rogue', order: ['twinstrike', 'stab', 'eviscerate'], reactions: ['evasion', 'followup'], h: 0.95, p: 0.95, stats: { dodge: 50 }, perk: { flier: 1 } },
  hawk:    { cls: 'hunter', order: ['twinshot', 'shoot', 'volley'], reactions: ['mark', 'covering'], h: 0.95, p: 0.95, stats: { dodge: 58 }, perk: { flier: 1 } },

  duelist: { cls: 'warrior', order: ['slash', 'reckless', 'momentous'], reactions: ['parry', 'retaliate'], h: 1, p: 1, perk: { react: 50, points: 2, reactDamage: 60, crowd: 100 } },
  fencer:  { cls: 'rogue', order: ['stab', 'twinstrike', 'eviscerate'], reactions: ['evasion', 'followup'], h: 1, p: 1, perk: { react: 50, points: 2, reactDamage: 60, crowd: 100 } },
  avenger: { cls: 'paladin', order: ['crusader', 'hammer', 'judgment'], reactions: ['retribution', 'rebuke'], h: 1, p: 1, perk: { react: 50, points: 2, reactDamage: 60, crowd: 100 } },
};

// squads: by how many enemies there are. count: how many come when you field n (otherwise the same number as you).
// answers: what the hint means, for the scripted player and the balance report: these actions, or these classes, or gift actions.
export const IDENTITIES = {
  wall: {
    name: 'Shield wall', hint: 'Plate armor in front: weapons do less than half. Magic, gifts and hits that ignore Armor go straight through.', sizes: { 2: 0.41, 3: 0.48, 4: 0.49, 5: 0.55, 6: 0.62 },
    answers: { classes: ['mage'], actions: ['piercing', 'smite', 'nosferatu', 'nova', 'backlash', 'wrath'], magic: true },
    squads: { 2: 'F1 shield, F3 bulwark', 3: 'F1 shield, F3 bulwark, B2 mender', 4: 'F1 shield, F2 bulwark, F3 shield, B2 mender', 5: 'F1 shield, F2 bulwark, F3 shield, B1 adept, B3 mender', 6: 'F1 shield, F2 bulwark, F3 shield, B1 adept, B2 mender, B3 adept' },
  },
  glass: {
    name: 'Glass cannons', hint: 'A frail back row that hits very hard. Reach the back, or hit everyone at once.', sizes: { 2: 0.65, 3: 0.76, 4: 0.89, 5: 0.89, 6: 0.94 },
    answers: { classes: [], actions: ['shadowstep', 'volley', 'barrage', 'knives', 'rain', 'flamestrike', 'missile', 'twinshot', 'cinderrain', 'inferno', 'blizzard', 'tempest', 'chainlight', 'sunburst', 'nova'] },
    squads: { 2: 'F2 screen, B2 cannon', 3: 'F2 screen, B1 cannon, B3 archer', 4: 'F2 screen, B1 cannon, B2 archer, B3 cannon', 5: 'F1 screen, F3 screen, B1 cannon, B2 archer, B3 cannon', 6: 'F1 screen, F2 screen, F3 screen, B1 cannon, B2 archer, B3 cannon' },
  },
  swarm: {
    name: 'Swarm', hint: "Six weak fighters packed together. Actions that hit several do far more here; big single hits are wasted.", sizes: { 3: 0.69, 4: 0.94, 5: 1.21, 6: 1.59 }, count: () => 6,
    answers: { classes: [], actions: ['cleave', 'knives', 'flamestrike', 'rain', 'volley', 'barrage', 'nova', 'consecration', 'wildfire', 'chainlight', 'inferno', 'blizzard', 'sunburst', 'cinderrain', 'frostbreath', 'thunderclap'] },
    squads: { 6: 'F1 raider, F2 cutter, F3 raider, B1 slinger, B2 slinger, B3 slinger' },
  },
  champion: {
    name: 'Champion', hint: "One huge fighter, or two. Actions that hit several barely mark them: pour in single-target damage, and Mark them.", sizes: { 2: 0.44, 3: 0.53, 4: 0.59, 5: 0.66, 6: 0.69 }, count: (n) => (n <= 3 ? 1 : 2),
    answers: { classes: [], actions: ['mark', 'momentous', 'pyroblast', 'deadly', 'judgment', 'reckless', 'stormspear', 'executor', 'eviscerate', 'teamup', 'combust', 'icebreaker', 'truelight', 'slash', 'crusader', 'smite', 'piercing', 'shoot'] },
    squads: { 1: 'F2 champion', 2: 'F1 champion, F3 titan' },
  },
  casters: {
    name: 'Casters and healers', hint: "Mages burn you while Priests undo your damage. Heavy hits break them fast, and Counterspell stops a spell cold.", sizes: { 2: 0.53, 3: 0.56, 4: 0.6, 5: 0.62, 6: 0.65 },
    answers: { classes: [], actions: ['counterspell', 'momentous', 'pyroblast', 'deadly', 'judgment', 'reckless', 'stormspear', 'eviscerate', 'executor', 'combust', 'icebreaker'] },
    squads: { 2: 'F2 healer, B2 burner', 3: 'F2 healer, B1 burner, B3 burner', 4: 'F1 healer, F3 binder, B1 burner, B3 burner', 5: 'F1 healer, F3 binder, B1 burner, B2 healer, B3 burner', 6: 'F1 healer, F2 burner, F3 binder, B1 burner, B2 healer, B3 burner' },
  },
  dodgers: {
    name: 'Dodgers and fliers', hint: "Most hits miss them. Hunters' shots never do, nor does anything that cannot be dodged.", sizes: { 2: 0.41, 3: 0.42, 4: 0.44, 5: 0.46, 6: 0.51 },
    answers: { classes: ['hunter'], actions: ['eagleeye', 'thunderbolt', 'tempest', 'stormspear', 'truelight', 'firstbolt', 'arc'] },
    squads: { 2: 'F2 dancer, B2 hawk', 3: 'F1 dancer, F3 dancer, B2 hawk', 4: 'F1 dancer, F3 dancer, B1 hawk, B3 hawk', 5: 'F1 dancer, F2 dancer, F3 dancer, B1 hawk, B3 hawk', 6: 'F1 dancer, F2 dancer, F3 dancer, B1 hawk, B2 hawk, B3 hawk' },
  },
  duelists: {
    name: 'Duelists', hint: "Their Reactions always fire, and hit hard. Hit several at once, which hurts them far more, or take their Reaction points away.", sizes: { 2: 0.41, 3: 0.48, 4: 0.51, 5: 0.53, 6: 0.58 },
    answers: { classes: [], actions: ['stunning', 'shock', 'thunderclap', 'backlash', 'nova', 'flamestrike', 'knives', 'rain', 'volley', 'barrage', 'cleave', 'consecration', 'wildfire', 'chainlight', 'inferno', 'blizzard', 'sunburst', 'cinderrain', 'frostbreath'] },
    squads: { 2: 'F1 duelist, F3 fencer', 3: 'F1 duelist, F2 avenger, F3 fencer', 4: 'F1 duelist, F2 avenger, F3 fencer, B2 fencer', 5: 'F1 duelist, F2 avenger, F3 duelist, B1 fencer, B3 fencer', 6: 'F1 duelist, F2 avenger, F3 duelist, B1 fencer, B2 avenger, B3 fencer' },
  },
};
