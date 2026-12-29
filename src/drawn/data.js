// The castle's 3D fight, drawn: every number of the picture. The rules, the timeline and the controls are src/fight3d/ and know nothing of this.
export const N = {
  tall: { knight: 2.62, paladin: 2.62, rogue: 2.45, rogue2: 2.55, hunter: 2.62, mage: 2.9, priest: 2.72, toller: 3.7, wick: 2.35, warlord: 5.3, stump: 2.1, pillar: 5.2, candles: 2.1, statue: 1.7, banner: 3.5, gate: 3.9, shut: 3.9, cage: 2.9, freed: 2.9, arch: 5.2, spears: 2.9 }, // in metres (a tile is 1.6); figures by their "ready" drawing
  who: { warrior: 'knight', paladin: 'paladin', rogue: 'rogue', rogue2: 'rogue2', film: 'rogue', hunter: 'hunter', mage: 'mage', priest: 'priest', wick: 'wick', toller: 'toller', warlord: 'warlord' },
  // the light of each: colour in light, and the ink of their scraps
  glow: { warrior: [1.0, 0.45, 0.16], paladin: [1.0, 0.78, 0.30], rogue: [1.0, 0.16, 0.26], hunter: [0.62, 0.95, 0.30], mage: [0.62, 0.34, 1.0], priest: [0.50, 0.76, 1.0], wick: [1.0, 0.45, 0.14], toller: [1.0, 0.42, 0.12], warlord: [1.0, 0.36, 0.10] },
  fire: [1.0, 0.46, 0.14], candle: [1.0, 0.52, 0.20],
  // Walking: metres a whole cycle of drawings covers (so that the feet stay where they step), seconds to set off and to brake, how long the braking drawing stays, how fast a figure turns (radians a second)
  stride: { rogue: 3.3, rogue2: 3.3, knight: 3.2, paladin: 3.2, hunter: 3.3, mage: 3.1, priest: 3.1, toller: 3.5, wick: 2.4, warlord: 4.2, any: 2.5 }, start: 0.13, brake: 0.20, settle: 0.13, turn: 17, corner: 0.34, upright: ['mage', 'priest'], // these two stand straight and are drawn from the side only in motion
 
  // The film test (film.js). ppm: pixels of a clip for one metre of the puppet; metre: how large the puppet's metre stands on the board. knives, two blows in turn: "first frame, last frame, ms, forward from, to (in tiles) !event"
  film: { ppm: 354, metre: 1.55, go: { n: 7, fps: 38 }, stop: { fps: 34 }, boil: 0.35, wave: 0.25, trail: ['k9', 'k17'], knives: ['1 5 140 0 -.10|6 9 60 -.10 .14|10 13 190 .16 .18 !hit|14 28 290 .16 0', '4 8 100 0 .04|14 17 70 .04 .16|18 22 190 .17 .18 !hit|23 28 200 .14 0'] },
  volume: 0.55, key: [-0.55, 0.62, 0.35], // how strongly a figure is shaded as a body, and from where the light of the place falls
  // One attack, drawing by drawing: "pose ms forward up !event". forward in tiles towards the target, up in metres. Events: hit (once per blow), go (something flies off and hits when it arrives),
  // sky (arrows up, then down), smite (the hammer of light), and light, sound or shake names the picture itself answers
  moves: {
    warrior: { any: 'coil 120 -.10|high 170 -.18 .12 !whoosh|smear 50 .16|hit 60 .30 0 !hit|hit 190 .33|through 130 .28|ready 90 0', cleave: 'coil 210 -.14 0 !charge|spin 70 .06 0 !whoosh|spin 90 .16 0 !hit|spun 270 .20|through 110 .10|ready 90 0', fast: 'high 200 0 .15 !charge|stand 700 0 0 !plant', counter: 'high 90 -.05|smear 45 .12|hit 230 .26 0 !hit|ready 90 0' },
    paladin: { any: 'coil 170 -.12|high 230 -.20 .35 !whoosh|smear 50 .14|hit 60 .26 0 !hit|hit 270 .28|through 150 .16|ready 90 0', hammer: 'through 110 -.05|call 520 -.05 .10 !charge|bring 60 .10 0 !smite|bring 480 .14|ready 90 0', aegis: 'through 100 0|bless 700 .06 0 !charge|ready 80 0' },
    rogue: { any: 'stab1 130 -.14|stab2 60 .34 0 !hit|stab2 140 .38|stab4 120 .20|ready 60 0', any2: 'stab4 110 -.08|stab3 60 .24 0 !hit|stab3 140 .28|stab4 100 .16|ready 60 0', shadowstep: 'leap 150 -.10 1.5|leap 90 .22 .5|land 60 .30 0 !hit|land 200 .30|through 100 .22|rise 90 .10|ready 60 0', finish: 'cross1 190 -.14 .30 !charge|cross2 60 .24 0 !hit|cross3 250 .55|cross4 240 .40|ready 80 0' },
    hunter: { any: 'nock 120 0|half 110 -.04 0 !draw|full 200 -.08|loose 60 .05 0 !go|loose 190 .02|after 150 0|ready 70 0', piercing: 'nock 120 0|half 100 -.05 0 !draw|great 620 -.12 0 !charge|recoil 60 -.22 0 !go|recoil 330 -.42|after 170 -.2|ready 90 0', volley: 'nock 120 0|half 100 0 0 !draw|sky 330 -.05 0 !charge|loose 70 0 0 !sky|sky 150 -.05 0 !up|loose 90 0 0 !up|after 330 0|ready 80 0' },
    mage: { any: 'spark 130 -.05|whirl 230 -.12 0 !charge|hurl 60 .12 0 !go|hurl 190 .14|after 150 .06|ready 80 0', flamestrike: 'spark 100 0|call 560 0 .55 !charge|slam 60 0 0 !slam|slam 420 0|ready 90 0', chain: 'spark 90 0|gather 560 -.10 .15 !charge|sweep 60 .14 0 !flash|sweep 420 .16|after 150 .05|ready 90 0' },
    priest: { any: 'spark 120 -.04|whirl 190 -.08 .10 !charge|hurl 60 .10 0 !go|hurl 170 .12|after 170 .04|ready 80 0', nova: 'spark 90 0|gather 520 0 0 !charge|open 700 0 .70 !flash|land 200 0|ready 90 0', bless: 'spark 100 0|bless 760 .04 .12 !charge|land 150 0|ready 80 0' },
    wick: { any: 'hold 200 -.16|high 130 -.05 .30|smear 60 .30 .10 !hit|hit 90 .42 0 !hit|hit 190 .42|run1 90 .1|ready 60 0' },
    toller: { any: 'hold 260 -.12|high 230 -.10 .10 !whoosh|smear 55 .16|hit 60 .22 0 !hit|hit 330 .24|run1 130 .1|ready 80 0', release: 'hold 160 -.14|high 190 -.12 .15 !whoosh|smear 55 .16|hit 60 .24 0 !slam|hit 480 .26|run1 130 .1|ready 80 0' },
    warlord: { any: 'hold 280 -.10|high 260 -.08 .15 !whoosh|smear 60 .14|hit 60 .20 0 !hit|hit 380 .22|run1 140 .1|ready 80 0', release: 'hold 180 -.12|high 230 -.10 .2 !whoosh|smear 60 .16|hit 60 .24 0 !slam|hit 560 .26|run1 130 .1|ready 80 0' },
  },
  sound: { charge: { warrior: 'cock', paladin: 'holy', rogue: 'whoosh', hunter: 'cock', mage: 'spell', priest: 'holy' }, hit: { warrior: 'cleave', paladin: 'smite', rogue: 'knife', hunter: 'break', mage: 'zap', priest: 'spell', wick: 'claw', toller: 'anchor', warlord: 'anchor' }, go: { hunter: 'arrow', mage: 'spell', priest: 'holy' } },
  // how long the fight waits before an effect that comes from above or from a staff (the picture's own time; the clock of the rules does not move)
  pace: { chain: 760, nova: 640, flamestrike: 700, landing: 620, aegis: 440, bless: 460, fast: 340 },
  // what a bolt or an arrow looks like: drawing, length in metres, milliseconds for a metre, the burst it ends in, how large
  shots: { bow: ['fx-arrow', 3.0, 34, 'fx-wind', 3.0], piercing: ['fx-hawk', 5.4, 30, 'fx-wind', 4.6], bolt: ['fx-comet', 3.9, 44, 'fx-arcane', 3.9], light: ['fx-light', 3.6, 42, 'fx-nova', 3.0] },
  burst: { warrior: ['fx-steel', 3.4], paladin: ['fx-steel', 3.9], rogue: ['fx-steel', 2.6], wick: ['fx-steel', 2.3], toller: ['fx-steel', 4.0], warlord: ['fx-steel', 5.0] },
  frames: [36, 46, 62, 84, 84, 96, 110, 130], // the eight frames of an effect, in milliseconds
  places: { rose: [1, 0.97, 0.94], choir: [0.72, 0.94, 0.98], dawn: [1.06, 0.93, 0.82], siege: [1.12, 0.80, 0.70] },
  burn: { 'fx-nova': 0.2, 'fx-holy': 0.35, 'fx-fire': 0.6, 'fx-steel': 1.0, 'fx-arcane': 0.9, 'fx-wind': 0.9 }, // how much brighter than painted the bright ink burns
  lights: 14, floor: 0.80,
  ink: { black: 0x050304, bone: 0xf2e2c8, red: 0xa81228, gold: 0xe9a24a }, sun: [0.86, 0.50],
};
