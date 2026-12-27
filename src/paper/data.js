// The drawn battlefield test (drawn.html): every number. The rules are stand-ins, just enough to make the drawings act; the real ones are in src/fight3d/.
export const D = {
  // the board: . free, o broken pillar, P tall pillar, c candles, s statue, b banner, R the Rogue, w Wick, T Toller
  board: ['P..b....cP', '.....w....', '..o....T..', '......o...', '.w........', '....s.....', '.......w..', '..o......c', 'c....R....', 'P...b....P'],
  tall: { rogue: 1.62, toller: 2.15, wick: 1.75, stump: 1.15, pillar: 3.1, candles: 1.35, statue: 1.0, banner: 2.1 }, // in tiles; the figures by their "ready" drawing
  props: { o: 'stump', P: 'pillar', c: 'candles', s: 'statue', b: 'banner' },
  hero: { hp: 4, acts: 3, walk: 5, step: 5 }, foes: { wick: { hp: 2, walk: 4, name: 'Wick' }, toller: { hp: 4, walk: 3, name: 'Toller' } },
  cam: { yaw: 0.62, pitch: 0.60, dist: 15.5, near: 5.6, nearPitch: 0.26, fov: 34, min: 7, max: 22 },
  ms: { step: 125, wind: 190, hit: 70, hold: 330, fade: 190, foeWind: 420 },
  ink: { black: 0x050304, bone: 0xf2e2c8, red: 0x9c1024, gold: 0xe9a24a }, sun: [0.86, 0.50], // where the shadows fall
};
