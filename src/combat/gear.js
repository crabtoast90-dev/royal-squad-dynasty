// EQUIPMENT (depth pass, stage 2), from the design room's content sheet. Part of COMBAT (data.js), so every number can be tried by
// name: ?tune=combat.gear.axe.fight.finish:50. The rules that hand it out and move it are in src/dynasty/gear.js.
// text      {key} is filled in from stats, fight or guard below, so a sentence never disagrees with its number
// stats     added to the numbers the fight reads: crit, armor, agility in points; gift in % (0.15 = 15%)
// guard     the Shield the bearer starts each fight with
// fight     what it does during the fight ("perks" in sim.js)
// per       its worth counts once for each Reaction they have ready ('reactions'), or each one that strikes ('strikes')
// worth     what the Rating adds for what the stats do not already show, measured (scripts/gear.mjs)
export const GEAR = {
  whetstone: { name: 'Whetstone', rarity: 'common', text: '+{crit}% crit chance', stats: { crit: 15 }, worth: 0 },
  plate:     { name: 'Iron Plate', rarity: 'common', text: '+{armor} Armor: attacks do {armor}% less to them', stats: { armor: 12 }, worth: 0 },
  boots:     { name: 'Swift Boots', rarity: 'common', text: 'Acts earlier: +{agility} Agility', stats: { agility: 20 }, worth: 0.02 },
  focus:     { name: 'Gift Focus', rarity: 'common', text: 'Gift actions are {gift}% stronger', stats: { gift: 0.25 }, worth: 0 },
  vial:      { name: 'Field Vial', rarity: 'common', text: 'The first time they drop below half Health, heals {vial}% of it', fight: { vial: 20 }, worth: 0.055 },
  glove:     { name: "Duelist's Glove", rarity: 'rare', text: 'Their Reactions deal {reactDamage}% more damage', fight: { reactDamage: 50 }, worth: 0.03, per: 'strikes' },
  brand:     { name: 'Burning Brand', rarity: 'rare', text: 'Their attacks burn: {burnFor} damage a turn for 3 turns', fight: { brand: 1.5 }, burnFor: 9, worth: 0.035 },
  scope:     { name: "Hunter's Scope", rarity: 'rare', text: '{backRow}% more damage to the enemy back row', fight: { backRow: 30 }, worth: 0.035 },
  crest:     { name: "Guardian's Crest", rarity: 'rare', text: 'Starts each fight with a Shield of {guard}', guard: 45, worth: 0.085 },
  fang:      { name: 'Vampiric Fang', rarity: 'rare', text: '+{crit}% crit chance, and their crits heal them for {fang}% of the damage', stats: { crit: 10 }, fight: { fang: 50 }, worth: 0.02 },
  venom:     { name: 'Venom Vial', rarity: 'rare', text: 'Their attacks poison: {poisonFor} damage a turn for 3 turns', fight: { venom: 1 }, poisonFor: 10, worth: 0.055 },
  twinned:   { name: 'Twinned Blade', rarity: 'epic', text: 'Their first Regular Action each round hits a second time at {twinned}% strength', fight: { twinned: 50 }, worth: 0.075 },
  crown:     { name: 'Crown of Echoes', rarity: 'epic', text: 'Their Reactions are {react} points likelier to fire (50% becomes 85%)', fight: { react: 35 }, worth: 0.025, per: 'reactions' },
  axe:       { name: "Executioner's Axe", rarity: 'epic', text: '{finish}% more damage to enemies below half Health', fight: { finish: 60 }, worth: 0.045 },
  phoenix:   { name: 'Phoenix Feather', rarity: 'epic', text: 'When downed, returns at {phoenix}% Health. Burns up when it does', fight: { phoenix: 30 }, worth: 0.14 },
};
// The sentence with its numbers in; by: an Heirloom's effect is a tenth stronger. all: the table in use (it may be tuned).
export function gearText(id, by = 1, all = GEAR) {
  const G = all[id], t = G.text.replace(/\{(\w+)\}/g, (_, k) => { const v = G.stats?.[k] ?? G.fight?.[k] ?? G[k]; return Math.round((v < 1 ? v * 100 : v) * by); });
  return id === 'crown' ? t.replace('85%', `${Math.min(100, 50 + Math.round(G.fight.react * by))}%`) : t;
}
