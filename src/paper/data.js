// The drawn battlefield test (drawn.html): every number. The rules are stand-ins, just enough to make the drawings act; the real ones are in src/fight3d/.
export const D = {
  // the board: . free, o broken pillar, P tall pillar, c candles, s statue, b banner; R the Rogue, H the Hunter, M the Mage; w Wick, T Toller
  board: ['P..b....cP', '..w.......', '..o..T.w..', '......o.w.', '.w..w.....', '....s.....', '..........', '..o......c', 'c..HR.M...', 'P...b....P'],
  tall: { rogue: 1.62, hunter: 1.66, mage: 1.86, toller: 2.15, wick: 1.7, stump: 1.15, pillar: 3.1, candles: 1.35, statue: 1.0, banner: 2.1 }, // in tiles; the figures by their "ready" drawing
  props: { o: 'stump', P: 'pillar', c: 'candles', s: 'statue', b: 'banner' },
  heroes: { rogue: { name: 'Rogue', hp: 4, acts: 3, walk: 5, at: ['slash', 'step'] }, hunter: { name: 'Hunter', hp: 3, acts: 3, walk: 4, at: ['bow', 'pierce'] }, mage: { name: 'Mage', hp: 3, acts: 3, walk: 4, at: ['bolt', 'chain', 'flame'] } },
  // cost in actions, reach in tiles, hit in health
  arts: {
    slash: { name: 'Slash', cost: 1, reach: 1, hit: 1, say: 'Tap an enemy beside her. From behind it hits twice as hard.' }, step: { name: 'Shadow Step', cost: 1, reach: 6, hit: 1, say: 'Tap an enemy up to six tiles off: she comes out of its shadow and stabs it in the back.' },
    bow: { name: 'Bow', cost: 1, reach: 8, hit: 1, say: 'Tap an enemy up to eight tiles off.' }, pierce: { name: 'Piercing Shot', cost: 2, reach: 9, hit: 2, say: 'One arrow through everybody in a line. Tap an enemy.' },
    bolt: { name: 'Bolt', cost: 1, reach: 6, hit: 1, say: 'Tap an enemy up to six tiles off.' }, chain: { name: 'Chain', cost: 2, reach: 6, hit: 1, jumps: 3, gap: 4.2, say: 'Lightning that jumps to three more enemies. Tap the first.' }, flame: { name: 'Flamestrike', cost: 2, reach: 7, hit: 2, say: 'Fire from the sky on three by three tiles. Tap an enemy or a tile.' },
  },
  foes: { wick: { hp: 2, walk: 4, name: 'Wick' }, toller: { hp: 4, walk: 3, name: 'Toller' } },
  run: { rogue: ['runa', 'runb', 'runc', 'run'], hunter: ['run', 'run2'], mage: ['run', 'run2'], wick: ['ready'], toller: ['ready'] },
  instead: { hurt: ['through'], smear: ['slash'], through: ['slash'], rise: ['ready'], guard: ['ready'], wind: ['ready'], slash: ['ready'], run: ['ready'], kneel: ['hurt', 'ready'], down: ['hurt', 'ready'], won: ['high', 'ready'] }, // a pose nobody drew: use this
  cam: { yaw: 0.62, pitch: 0.60, dist: 15.5, near: 5.6, nearPitch: 0.26, fov: 34, min: 7, max: 22 },
  ms: { step: 130, wind: 190, smear: 50, hit: 70, hold: 230, through: 95, rise: 95, fade: 190, foeWind: 360, draw: 380, arrow: 46, bolt: 62, fire: [90, 80, 170, 170, 230, 420] }, // arrow and bolt: a tile
  light: { most: 12, floor: 0.85, candle: [1.0, 0.52, 0.20], violet: [0.62, 0.34, 1.0], gold: [0.95, 0.82, 0.42], fire: [1.0, 0.46, 0.14], bone: [1.0, 0.86, 0.68] },
  ink: { black: 0x050304, bone: 0xf2e2c8, red: 0x9c1024, gold: 0xe9a24a, violet: 0x8a4ae0, green: 0x5f8a2a }, sun: [0.86, 0.50], // where the shadows fall
};
