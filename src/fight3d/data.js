// The castle's 3D fight: every number and every word of its rules. The timeline, the points, the sides and the two enemies are the lab's Othercide
// study (Tidewatch, Lightfast); the classes, their levels and their equipment are Royal Squad's. Health, power and crit come from the person.
export const FIGHT = {
  // 100 points a turn. Stop with `half` or more left and you are back at 50; spend past it and you are back at 100
  line: { max: 100, half: 50, burst: 100 }, ap: 100, diag: 10 / 7,
  arc: { side: 60, back: 150, sideX: 1.25, backX: 1.5, sideDodge: 0.5, backDodge: 0 }, critX: 1.5, minHit: 3,
  ahead: 45,                      // how long before they arrive new enemies are shown
  arriveInit: [20, 26, 32, 38],
  most: 9,                        // no more enemies than this at once: a camp waits
  quick: 0.02,                    // each point of Speed above the class's own makes steps this much cheaper
  // step: points for one tile. basic: always there. first: the ability they start with. second: from level `at`
  second: 4,
  classes: {
    warrior: { name: 'Knight', step: 7, speed: 8, front: true, basic: 'sword', first: 'cleave', second: 'fast' },
    paladin: { name: 'Paladin', step: 8, speed: 6, front: true, basic: 'maul', first: 'hammer', second: 'aegis' },
    rogue: { name: 'Rogue', step: 5, speed: 13, front: true, basic: 'knives', first: 'shadowstep', second: 'finish' },
    hunter: { name: 'Hunter', step: 6, speed: 10, basic: 'bow', first: 'piercing', second: 'volley' },
    mage: { name: 'Mage', step: 7, speed: 8, basic: 'bolt', first: 'flamestrike', second: 'chain' },
    priest: { name: 'Priest', step: 7, speed: 7, basic: 'light', first: 'nova', second: 'bless' },
  },
  // hit: damage at Power 100 (abilities: times their ability strength too). shape: how it is aimed.
  // one: an enemy in reach. arc: the three tiles in front. line: everyone on a straight line. leap: land behind an enemy. blast: a 3 by 3 patch, `after` later.
  // around: everyone within reach of the caster. all: every enemy in reach and in sight. chain: one enemy, then the next nearest. ally: a friend, or themselves. self.
  skills: {
    sword: { name: 'Sword', basic: true, shape: 'one', ap: 30, reach: 1, hit: 118, turns: true, text: 'One strong cut at an enemy beside him.' },
    maul: { name: 'Hammer', basic: true, shape: 'one', ap: 35, reach: 1, hit: 160, turns: true, text: 'The heaviest and slowest blow there is, at an enemy beside them.' },
    knives: { name: 'Knives', basic: true, shape: 'one', ap: 15, reach: 1, hit: 54, turns: true, text: 'A quick, cheap stab: up to six in one turn.' },
    bow: { name: 'Bow', basic: true, shape: 'one', ap: 25, reach: 6, sight: true, holds: true, hit: 72, text: 'An arrow from far away. The enemy does not turn round.' },
    bolt: { name: 'Bolt', basic: true, shape: 'one', ap: 25, reach: 4, sight: true, holds: true, magic: true, hit: 78, text: 'A bolt that ignores armor.' },
    light: { name: 'Light', basic: true, shape: 'one', ap: 20, reach: 4, sight: true, holds: true, magic: true, hit: 50, text: 'A small, cheap flash that ignores armor.' },
    cleave: { name: 'Cleave', shape: 'arc', ap: 40, hit: 104, turns: true, always: true, text: 'One swing through the three tiles in front.' },
    hammer: { name: 'Hammer of Justice', shape: 'one', ap: 45, reach: 4, sight: true, holds: true, always: true, push: 30, hit: 84, text: 'Hits an enemy up to 4 tiles away and delays its next turn by 30.' },
    shadowstep: { name: 'Shadow Step', shape: 'leap', ap: 35, reach: 6, always: true, turns: true, hit: 74, text: 'Appear behind an enemy up to 6 tiles away and stab it in the back.' },
    piercing: { name: 'Piercing Shot', shape: 'line', ap: 40, reach: 7, always: true, holds: true, magic: true, hit: 68, text: 'One arrow through everyone in a line. Ignores armor.' },
    flamestrike: { name: 'Flamestrike', shape: 'blast', ap: 40, reach: 5, after: 20, always: true, holds: true, magic: true, hit: 128, text: 'Marks a 3 by 3 patch. Fire falls on it 20 later. Friends are safe.' },
    nova: { name: 'Holy Nova', shape: 'around', ap: 40, reach: 2, always: true, holds: true, magic: true, hit: 48, heal: 36, text: 'Heals every friend and burns every enemy within 2 tiles.' },
    fast: { name: 'Stand Fast', shape: 'self', ap: 25, hit: 105, always: true, guard: 35, call: 5, text: 'Until his next turn enemies within 5 tiles come for him. He strikes back every time and takes 35% less.' },
    aegis: { name: 'Aegis', shape: 'ally', ap: 25, reach: 5, shield: 80, text: 'A shield on a friend. It lasts until it is broken.' },
    finish: { name: 'Finish', shape: 'one', ap: 20, reach: 1, always: true, turns: true, wounded: 0.67, back: 25, hit: 130, text: 'Only on an enemy below two thirds Health. If it dies, 25 points come back.' },
    volley: { name: 'Volley', shape: 'all', ap: 45, reach: 5, sight: true, always: true, holds: true, hit: 56, text: 'An arrow at every enemy within 5 tiles.' },
    chain: { name: 'Chain', shape: 'chain', ap: 35, reach: 5, sight: true, always: true, holds: true, magic: true, hit: 78, jumps: 3, gap: 2.9, fade: 0.85, text: 'Lightning that jumps to three more enemies standing close.' },
    bless: { name: 'Bless', shape: 'ally', ap: 20, reach: 5, uses: 3, more: 40, text: 'A friend\'s next three attacks hit much harder.' },
  },
  // The study's two, and the Warlord built on the larger. ai pack: they agree on whoever is furthest and go for their back. near: goes for the nearest.
  // wind: after a hit they swing across three tiles, `after` later. counter: strikes back once a turn if hit from the front
  foes: {
    wick: { name: 'Wick', hp: 118, armor: 0, dodge: 5, crit: 5, move: 6, back: 40, ai: 'pack', hit: { n: 2, base: 20 }, know: 'Small and fast. The pack picks the furthest fighter and goes for their back.' },
    toller: { name: 'Toller', hp: 300, armor: 15, dodge: 0, crit: 5, move: 4, back: 55, ai: 'near', big: true, hit: { n: 1, base: 74 }, wind: { base: 88, after: 25, push: 20 }, counter: { base: 30 }, know: 'Slow and heavy. Goes for the nearest fighter.' },
    warlord: { name: 'The Warlord', hp: 1800, armor: 20, dodge: 0, crit: 10, move: 5, back: 38, ai: 'near', big: true, boss: true, half: true, hit: { n: 1, base: 55 }, wind: { base: 75, after: 22, push: 20 }, counter: { base: 40 }, know: 'A Toller grown huge, and faster. The fight ends when they fall.' },
  },
  // Who the enemy is. cast: who stands on the board's numbered tiles, in order. send: who arrives, in turn. The rest changes both kinds
  sides: {
    wall: { name: 'The Iron Wall', cast: 'wtww-tw-', send: 'wt', armor: 30, scale: 96, place: 'rose', hint: 'Thick iron. Weapons do a third less to them. Magic and Piercing Shot do not care.' },
    pack: { name: 'The Night Pack', cast: 'wwwwtwww', send: 'www', scale: 94, place: 'choir', hint: 'Many small ones who hunt one of you together. Hit several at once.' },
    brute: { name: 'The Bell Host', cast: 'twtw-t--', send: 'tw', scale: 94, place: 'dawn', hint: 'Mostly Tollers. Strike them from behind, or from far away.' },
    line: { name: 'The Long March', cast: 'wwt-w---', send: 'wwt', every: 0.8, scale: 104, place: 'dawn', hint: 'Few at first, and more arrive sooner. Be quick, or be ready to hold.' },
    coven: { name: 'The Ember Coven', cast: 'wtwwtw--', send: 'ww', pierce: true, scale: 96, place: 'choir', hint: 'Their blows burn through armor. Bring them down before they reach you.' },
    shades: { name: 'The Shades', cast: 'wwtwww--', send: 'ww', dodge: 45, scale: 96, place: 'rose', hint: 'They dodge many basic attacks, except from behind. Abilities never miss.' },
  },
  // experience: a little for using what you have, more for whoever brings an enemy down, and some for everyone when you win
  xp: { hit: 6, kill: 40, boss: 3, aid: 12, aids: 5, camp: 20, freed: 30, won: 45, lost: 15, most: 200 },
  // the three kinds of mission and the last day. every: how often an open camp sends. waves: when more arrive. limit: when time is up
  jobs: {
    rescue: { limit: 260, waves: [110, 200], size: 2, goal: 'Stand on a cage to free the captive in it, before the clock runs out. Then beat everyone who is left.' },
    kills: { limit: 300, waves: [50, 105, 160, 215], size: 3, each: 2.75, goal: 'Beat {n} enemies, all of you together, before the rest slip away. More keep coming.' },
    camps: { every: 85, first: 55, size: 1, guard: 2.3, goal: 'Stand on every burning gate to close it. An enemy within 2 tiles holds it open. Until all are closed, more keep coming through.' },
    boss: { every: 95, first: 75, size: 1, goal: 'Bring down the Warlord. The burning gates send more until you stand on them.' },
  },
};
// The boards, 12 by 11. F and B: where your front line and the others start. 1 to 8: the enemy (sides.cast). C: a burning gate. P: a cage. r: where more
// arrive. W: the Warlord. #: a pillar (blocks steps and shots). ~: a hole (blocks steps only). Your side is at the bottom.
export const BOARDS = {
  rescue: [
    ['  P..~.r..  ', ' ...#..1... ', '.2......##.P', '..#..4....3.', 'r....~~.6...', '....~~~...#.', '.#...5......', '.#....#..7.r', '...F.F..#...', ' ..B.B......', '  ........  '],
    ['   r....P   ', ' ..1..#..2. ', '.#...~~...#.', '...4....3...', 'P..#....#..r', '.....65.....', '.~~......~~.', '.....#..7...', '..#.F.F...#.', ' ...B.B.... ', '   ......   '],
  ],
  kills: [
    ['  r..1.2.r  ', ' .....#.... ', 'r.#.3..4.#.r', '....~~......', '.5..~~...6..', '......#.....', '.#........#.', 'r....7..8..r', '...#F.F.#...', ' ...B.B.... ', '  ........  '],
    ['  r......r  ', ' .1..##..2. ', '......3.....', 'r.~~..4.~~.r', '..~~....~~..', '.5...#....6.', '....7..8....', '.#........#.', 'r...F.F....r', ' ..#B.B.#.. ', '  ........  '],
  ],
  camps: [
    ['  .1..#2.C  ', ' .....#.... ', 'C..3....4...', '..#...~~..#.', '.....~~~....', '.5....6.....', '.#....#...7.', '......#.....', '...F.F....#.', ' ..B.B..... ', '  ........  '],
    ['  C..2...C  ', ' ...1.##... ', '..#.....4...', '......3...#.', '.#.~~....5..', '...~~.......', '.6.....#..7.', 'r.....#....r', '..#F.F......', ' ..B.B..... ', '  ........  '],
    ['  C.1..2.C  ', ' ....3.... .', '#.##....##.#', '...4....5...', '............', '.6.#.~~.#.7.', '...#.~~.#...', '............', '#.#.F.F.#..#', ' ...B.B.... ', '  ........  '],
  ],
  boss: [
    ['  C......C  ', ' ....#..... ', '..1...W..2..', '.#........#.', '...~~..~~...', '...~~..~~...', '....3.4.....', '.#........#.', '....F.F.....', ' ...B.B.... ', '  ........  '],
  ],
};
// Four places in the same ruined nave: its light, and how far its window's colors are turned (in turns). The Burning Gate is only for the last day
export const PLACES = {
  rose: { name: 'The Rose Floor', light: {} },
  choir: { name: 'The Sunken Choir', light: { key: '#bfe8ff', fill: '#2f9f8f', rim: '#3aa0ff', hemi: '#1c5a66', fog: '#031418', hue: 0.42 } },
  dawn: { name: 'The Dawn Chapel', light: { key: '#ffd08a', fill: '#8f7ad8', rim: '#ff9a5c', hemi: '#6a5a9a', fog: '#140c1c', hue: 0.08 } },
  siege: { name: 'The Burning Gate', light: { key: '#ff9a6a', fill: '#8a2f3a', rim: '#ff4a1c', hemi: '#5a1c1c', fog: '#170604', hue: 0.92 } },
};
// The Rogue's killing Finish. In seconds: cut, the eyes; full, the painted scene the first time in a turn; short, the times after it (without the eyes);
// line, when the slash crosses; draw, how long it takes; hold, the silence before they fall; poster, after a Finish that wins the fight.
// In the painting's own size of 1920 by 1080: how tall each enemy stands, how far apart, and where the line runs. lone: how far they stand aside when there is only one enemy.
// most: how many of this turn's enemies stand in it
export const FINALE = {
  cut: 0.72, full: 2.1, short: 1.2, poster: 2.6, line: 0.18, draw: 0.12, flash: 0.075, hold: 0.70,
  from: 3, most: 5, petals: 90, tall: { wick: 700, toller: 880, warlord: 1010 }, apart: 440, feet: 900, height: 345, tilt: -0.09, hero: 1090, lone: 270,
  words: ['No one left standing', 'Say goodnight', 'That was all of you?', 'Lights out'],
};
