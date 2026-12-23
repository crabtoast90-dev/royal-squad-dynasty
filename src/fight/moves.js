// How every ability looks and sounds. Nothing here changes who wins.
//   anim   which drawing the unit uses: 'attack', 'cast' (Mage, Priest) or 'special' (shield up, knife fan, shot at the sky, hammer raised)
//   bolt   what flies to the target: 'fire', 'arcane', 'holy', 'arrow', 'knife', 'ice', 'storm' (lightning, from one target to the next).   sky: arrows go up and rain down.
//   hit    the effect on whoever is hit (public/fx).   size: how big it is drawn.   on: where a reaction's own effect shows
//   snd    [as the wind-up starts, as it is let go, as it lands]
export const MOVES = {
  slash:        { anim: 'attack', hit: 'slash', size: 1, snd: ['swing', null, 'sword_strike'] },
  stunning:     { anim: 'attack', hit: 'slash', size: 0.8, stars: true, snd: ['swing', null, 'palm_strike'] },
  momentous:    { anim: 'attack', hit: 'slash', size: 1.6, big: true, snd: ['riser', null, 'finisher'] },
  protector:    { anim: 'special', snd: [null, null, 'shield_up'] },
  parry:        { anim: 'special', hit: 'shield', size: 1, snd: [null, null, 'guard_block'] },
  enrage:       { on: 'self', glow: 'mark', snd: [null, null, 'taiko'] },

  stab:         { anim: 'attack', hit: 'stab', size: 1, snd: ['swing', null, 'blade'] },
  knives:       { anim: 'special', bolt: 'knife', hit: 'stab', size: 0.7, snd: ['swing', 'blade', 'spell_hit'] },
  shadowstep:   { anim: 'attack', blink: true, hit: 'stab', size: 1.2, snd: ['smoke', null, 'blade'] },
  followup:     { anim: 'attack', hit: 'stab', size: 1, strike: true, snd: ['swing', null, 'blade'] },
  stealth:      { on: 'self', effect: 'smoke', size: 1, snd: [null, null, 'smoke'] },
  executor:     { anim: 'attack', blink: true, hit: 'stab', size: 1.7, big: true, strike: true, snd: ['smoke', null, 'finisher'] },

  fireball:     { anim: 'attack', charge: 'burn', bolt: 'fire', hit: 'fire', size: 1.2, big: true, snd: ['spell_windup', 'spell_cast', 'fire'] },
  flamestrike:  { anim: 'cast', charge: 'burn', hit: 'pillar', size: 1.2, big: true, snd: ['spell_windup', 'beam', 'fire'] },
  missile:      { anim: 'attack', charge: 'magic', bolt: 'arcane', hit: 'arcane', size: 1, snd: [null, 'spell_cast', 'spell_hit'] },
  counterspell: { anim: 'cast', on: 'target', effect: 'seal', size: 1.3, snd: [null, null, 'counter'] },
  iceblock:     { on: 'self', effect: 'ice', size: 1.4, frames: [0, 5], snd: [null, null, 'shimmer'] },
  resonance:    { anim: 'cast', on: 'self', effect: 'arcane', size: 1.3, snd: [null, null, 'shimmer'] },

  shoot:        { anim: 'attack', bolt: 'arrow', hit: 'stab', size: 0.8, snd: [null, 'swing', 'spell_hit'] },
  rain:         { anim: 'special', sky: true, hit: 'stab', size: 0.6, snd: [null, 'swing', 'spell_hit'] },
  deadly:       { anim: 'attack', charge: 'accent', bolt: 'arrow', hit: 'fire', size: 0.8, big: true, snd: ['riser', 'swing', 'finisher'] },
  pack:         { anim: 'special', on: 'squad', glow: 'good', snd: [null, null, 'taiko'] },
  teamup:       { anim: 'attack', bolt: 'arrow', hit: 'stab', size: 0.8, strike: true, snd: [null, 'swing', 'spell_hit'] },
  mark:         { on: 'target', effect: 'aim', snd: [null, null, 'bell'] },

  heal:         { anim: 'cast', charge: 'holy', hit: 'heal', size: 1.1, snd: [null, 'bell', 'shimmer'] },
  nova:         { anim: 'cast', charge: 'holy', hit: 'holy', size: 1, snd: ['choir', 'beam', 'spell_hit'] },
  nosferatu:    { anim: 'attack', charge: 'holy', bolt: 'holy', hit: 'arcane', size: 1, snd: [null, 'spell_cast', 'spell_hit'] },
  resurrection: { anim: 'cast', on: 'target', glow: 'holy', snd: [null, null, 'choir'] },
  mending:      { anim: 'cast', snd: [null, null, 'bell'] },
  bless:        { anim: 'cast', on: 'target', glow: 'holy', snd: [null, null, 'bell'] },

  consecration: { anim: 'attack', hit: 'quake', size: 1.1, big: true, snd: ['swing', null, 'finisher'] },
  hammer:       { anim: 'attack', hit: 'quake', size: 0.9, stars: true, big: true, snd: ['swing', null, 'palm_strike'] },
  layhands:     { anim: 'special', charge: 'holy', hit: 'heal', size: 1.3, snd: ['choir', 'bell', 'shimmer'] },
  aura:         { anim: 'special', on: 'squad', effect: 'shield', size: 0.8, snd: [null, null, 'shield_up'] },
  vengeance:    { anim: 'special', on: 'self', effect: 'holy', size: 1.7, big: true, snd: [null, null, 'choir'] },
  retribution:  { anim: 'attack', hit: 'holy', size: 1, strike: true, big: true, snd: ['swing', null, 'finisher'] },

  // the gift actions (the eight-year era)
  wildfire:     { anim: 'cast', charge: 'burn', bolt: 'fire', hit: 'fire', size: 1.3, big: true, snd: ['spell_windup', 'spell_cast', 'fire'] },
  icelance:     { anim: 'cast', charge: 'reaction', bolt: 'ice', hit: 'ice', size: 1.1, snd: ['spell_windup', 'spell_cast', 'shimmer'] },
  chainlight:   { anim: 'cast', charge: 'text', bolt: 'storm', hit: 'arcane', size: 1.1, snd: ['spell_windup', 'beam', 'spell_hit'] },
  holylight:    { anim: 'cast', charge: 'holy', hit: 'heal', size: 1.2, snd: ['choir', 'bell', 'shimmer'] },
};
// milliseconds before the blow that each effect starts, so its brightest frame is the hit
export const LEAD = { slash: 70, stab: 110, fire: 60, pillar: 170, arcane: 70, holy: 170, quake: 90, heal: 100, shield: 100 };
