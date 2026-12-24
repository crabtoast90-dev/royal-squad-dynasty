// Every number and every word of the grid fight's rules. Change it here, by name; the page and the enemies read the same table.
// Health (times 1.5), crit, dodge and armor come from the auto-battler's class sheet (src/combat/data.js); what is new is reach, moves, speed, levels and squares.
import { COMBAT } from '../combat/data.js';

const from = (cls, o) => { const c = COMBAT.classes[cls]; return { health: Math.round(c.health * 1.5), power: c.power, crit: c.crit, dodge: c.dodge, armor: c.armor, ...o }; };

export const GRID = {
  squad: 4,
  // every number in the tables below, times these. attack and ability: yours. foe: their hits. mend: every healing (Brian's triple damage, then his
  // counterattacks and "abilities are a bit overpowered", 2026-12-24)
  damage: { attack: 3, ability: 2.4, foe: 2.2 }, health: { mine: 1.3, foe: 1.6 }, mend: 1.3,
  rules: {
    side: 1.25, behind: 1.5,       // a hit from the side, and from behind
    crit: 1.5,                     // a critical hit
    cooldown: 3,                   // used on turn 2, ready again on turn 5
    faster: 5,                     // this much more Speed than whoever you fight, and you strike twice (Fire Emblem's own number)
    turnLimit: 40,                 // nobody wins after this many turns: only there so that no fight runs for ever
    plate: 0.4,                    // what a Shield lets through from the front
    thick: 0.35,                   // what a Brute lets through from an ability that hits an area
    brittle: 1.5,                  // what a Caster takes from a heavy single blow (none yet)
  },
  // Experience, the way Fire Emblem does it: 100 to a level, a little for a hit, much more for whoever lands the killing blow, and very little once
  // you are above the enemy's level. below[n]: what is left of it when you are n levels above them. above: more for each level they are above you.
  xp: { hit: 12, kill: 50, camp: 40, freed: 40, heal: 12, captain: 2, boss: 3, above: 0.12, most: 1.6, below: [1, 0.8, 0.55, 0.35, 0.2, 0.1, 0.05], cap: 20 },
  // A level: each of these may go up. health: share of the class's Health. power: points of strength. ap: the ability. by: the chance in 100, by class (in the era, what someone was born with moves it).
  level: { health: 0.05, power: 5, speed: 1, ap: 0.06, by: { warrior: { health: 85, power: 65, speed: 25, ap: 35 }, paladin: { health: 80, power: 60, speed: 20, ap: 45 }, rogue: { health: 45, power: 60, speed: 65, ap: 45 }, hunter: { health: 45, power: 65, speed: 45, ap: 45 }, mage: { health: 40, power: 70, speed: 35, ap: 60 }, priest: { health: 60, power: 50, speed: 30, ap: 70 } } },
  // move: squares. speed: 5 more than the enemy strikes twice. reach: nearest and farthest square of the basic attack, counted in steps. hit: damage at Power 100.
  classes: {
    warrior: from('warrior', { name: 'Knight', move: 4, speed: 8, reach: [1, 1], hit: 32, look: 'slash', basic: 'Sword', ability: 'cleave' }),
    paladin: from('paladin', { name: 'Paladin', move: 4, speed: 6, reach: [1, 1], hit: 30, look: 'crusader', basic: 'Hammer', ability: 'hammer' }),
    rogue: from('rogue', { name: 'Rogue', move: 5, speed: 13, reach: [1, 1], hit: 30, look: 'stab', basic: 'Knives', ability: 'shadowstep' }),
    hunter: from('hunter', { name: 'Hunter', move: 4, speed: 10, reach: [2, 4], hit: 28, look: 'shoot', basic: 'Bow', ability: 'piercing' }),
    mage: from('mage', { name: 'Mage', move: 4, speed: 8, reach: [1, 3], hit: 30, magic: true, look: 'missile', basic: 'Bolt', ability: 'flamestrike' }),
    priest: from('priest', { name: 'Priest', move: 4, speed: 7, reach: [1, 2], hit: 22, magic: true, look: 'nosferatu', basic: 'Light', ability: 'nova' }),
  },
  // shape: how it is aimed. arc: a square beside you and the two next to it. leap: appear behind one enemy. line: everyone in a straight
  // line. blast: a 3 by 3 patch. around: everyone within `radius` steps of the caster. one: a single enemy beside you.
  abilities: {
    cleave: { name: 'Cleave', shape: 'arc', hit: 46, text: 'Hits the three squares in front of you for {hit}.' },
    hammer: { name: 'Hammer of Justice', shape: 'one', hit: 40, stun: true, text: 'Hits one enemy beside you for {hit}. It loses its next turn.' },
    shadowstep: { name: 'Shadow Step', shape: 'leap', reach: [1, 6], hit: 40, text: 'Appear behind an enemy up to {reach} squares away and stab it in the back for {hit}.' },
    piercing: { name: 'Piercing Shot', shape: 'line', reach: [1, 6], hit: 44, pierce: true, text: 'An arrow through everyone in a straight line, {reach} squares long, for {hit}. It ignores armor and shields.' },
    flamestrike: { name: 'Flamestrike', shape: 'blast', reach: [1, 4], hit: 40, magic: true, flat: true, text: 'Burns a 3 by 3 patch up to {reach} squares away for {hit}. It never burns your own.' },
    nova: { name: 'Holy Nova', shape: 'around', radius: 2, hit: 24, heal: 34, magic: true, flat: true, text: 'Everyone within {reach} squares: heals your side {heal}, burns the enemy for {hit}.' },
  },
  // The enemy types, from the auto-battler's identities. Each has one thing to know and an answer to it. They have a basic attack and no ability.
  foes: {
    shield: { name: 'Shield', cls: 'warrior', type: 'Wall', health: 240, armor: 0, hit: 18, move: 3, speed: 3, plate: true, know: 'Weapons do 60% less from the front.', answer: 'Go around it, or use magic or Piercing Shot.' },
    archer: { name: 'Archer', cls: 'hunter', type: 'Glass cannon', health: 128, armor: 0, hit: 21, move: 3, speed: 7, know: 'Hits hard from 2 to 4 squares away, falls fast. Cannot shoot anyone beside it.', answer: 'Get someone next to it.' },
    knife: { name: 'Knife', cls: 'rogue', type: 'Swarm', health: 142, armor: 0, hit: 24, move: 5, speed: 9, know: 'Weak alone, and there are many.', answer: 'Let them bunch up, then hit an area.' },
    brute: { name: 'Brute', cls: 'paladin', type: 'Champion', health: 355, armor: 0, hit: 28, move: 3, speed: 2, thick: true, huge: true, know: 'Huge. Takes 65% less from abilities that hit an area.', answer: 'Single blows, from behind.' },
    shade: { name: 'Shade', cls: 'rogue', type: 'Dodger', health: 165, armor: 0, hit: 27, move: 5, speed: 12, dodge: 60, pale: true, know: 'Dodges 6 attacks in 10.', answer: 'Hit it from behind or with an ability: it cannot dodge those.' },
    caster: { name: 'Caster', cls: 'mage', type: 'Caster', health: 135, armor: 0, hit: 22, move: 3, speed: 6, know: 'Its bolts ignore armor. Reaches 3 squares.', answer: 'It is frail: reach it first.' },
    healer: { name: 'Healer', cls: 'priest', type: 'Caster', health: 155, armor: 0, hit: 9, move: 3, speed: 5, mend: 16, know: 'Heals the most hurt enemy within 3 squares instead of attacking.', answer: 'Take it down first.' },
    // the few that do not come to you: "that can be a rare thing for certain enemy types" (Brian, 2026-12-24)
    guard: { name: 'Guard', cls: 'warrior', type: 'Holds its ground', health: 205, armor: 0, hit: 24, move: 3, speed: 4, hold: true, know: 'Holds its ground: only fights what comes next to it, until you hurt it.', answer: 'Go to it when you are ready. A bow or a spell wakes it.' },
    captain: { name: 'The Captain', cls: 'paladin', type: 'Captain', health: 620, armor: 0, hit: 34, move: 4, speed: 8, hold: true, huge: true, captain: true, know: 'Holds their ground: only fights what comes next to them, until you hurt them. The fight ends when they fall.', answer: 'Get to them, two or three at once.' },
    warlord: { name: 'The Warlord', cls: 'warrior', type: 'Boss', health: 1000, armor: 0, hit: 32, move: 3, speed: 7, hold: true, thick: true, huge: true, boss: true, captain: true, sweep: true, know: 'Hits the three squares in front of them. Takes 65% less from abilities that hit an area. Holds their ground until you hurt them.', answer: 'Spread out, stun them, and strike from behind.' },
  },
  // S: where your fighters may start. #: blocked. A letter: that enemy starts there. Left is your side.
  boards: [
    { id: 'gate', name: 'The Shield Wall', field: 'bg-ground', squad: ['warrior', 'rogue', 'hunter', 'mage'], hint: 'Shields in front, archers behind. The front is where the Shields are strong.',
      map: ['..........', '.SS.....a.', '.SS#..s...', '.SS...s...', '.SS...s...', '.SS#..s...', '.SS.....a.', '..........'] },
    { id: 'night', name: 'The Night Pack', field: 'night', squad: ['warrior', 'paladin', 'mage', 'priest'], hint: 'Six quick ones, two of them hard to hit. They go for whoever they can hit hardest.',
      map: ['.......k..', '..#.....h.', '.SS...#...', '.SS.....k.', '.SS.....k.', '.SS...#...', '..#.....h.', '.......k..'] },
    { id: 'brute', name: 'The Brute', field: 'boss', squad: ['paladin', 'rogue', 'hunter', 'priest'], hint: 'One huge enemy with help. It can only face one way.',
      map: ['..........', '..#.....c.', '.SS..#.s..', '.SS.....B.', '.SS.......', '.SS..#.s..', '..#.....m.', '..........'] },
  ],
  letters: { s: 'shield', a: 'archer', k: 'knife', B: 'brute', h: 'shade', c: 'caster', m: 'healer', J: 'guard', K: 'captain', W: 'warlord' },
  // ---- the missions: the big maps. 1 front, 2 far, 3 quick, 4 special: who that is depends on the enemy (sides, below). C: a camp. P: a captive.
  // r: where a camp's fighters arrive, marked a turn ahead. J, K, W: guards, the Captain, the Warlord. bring: how many of yours.
  // every: the camps send on every nth turn. until: captives are lost when this turn ends. most: no more than this many enemies at once.
  missions: {
    camps: { name: 'Break the camps', bring: 5, every: 3, most: 14, goal: 'Stand on all {n} camps to win. Each one sends more fighters until you do.', maps: [
      ['r......#...2.JC', '..S....1.......', '.SS..#....3..r.', '.SS.......1....', '.SS....#....2..', '.SS..3.......JC', '.SS......#..2..', '..S.......1....', '.....#..3....r.', 'r......#...2.JC'],
      ['..S...#....2.JC', '.SS......1.....', '.SS..3........r', '.SS....#..1.2..', '.SS......JC....', '..S....#..1....', 'r....3......2..', '.......1......r', '..#.....#......', 'r........2...JC']] },
    captain: { name: 'Take the Captain', bring: 4, every: 3, most: 13, goal: 'The fight is won the moment the Captain falls, whoever else still stands.', maps: [
      ['r....#......C..', '..S....3.......', '.SS.......2..#.', '.SS...#..1.....', '.SS.......4..K.', '.SS...#..1.....', '.SS.......2..#.', '..S....3.......', '.......#....r..', 'r....#......C..'],
      ['r.......#....K.', '.....#....1..J.', '..S....3....2..', '.SS......1.....', '.SS..#......#..', '.SS....#..4....', '.SS..........C.', '..S...3..2.....', '....#.....r....', 'r......#.......']] },
    rescue: { name: 'Rescue', bring: 5, every: 3, until: 8, most: 14, goal: 'Stand on a cage to free a captive before turn {until} is over, or they are lost. Then beat everyone who is left and break the camp.', maps: [
      ['..S..#....2.JP.', '.SS......1.....', '.SS..3..#....r.', '.SS.......1....', '.SS...1.......C', '..S..3..#...2..', '.......1.....r.', 'r...#..........', '.....#...3..JP.', 'r.........2....'],
      ['.....#..1..JP..', '..S.......2....', '.SS..3........r', '.SS......#..1..', '.SS..#....2...C', '.SS......#..1..', '.SS..3........r', '..S.......2....', '.....#..1..JP..', 'r........#.....']] },
    boss: { name: 'The Warlord', bring: 6, every: 3, most: 15, goal: 'Bring down the Warlord to win. Two camps send more fighters until you stand on them.', maps: [
      ['r.....#.....2C.', '..S......1.....', '.SS..3..#...r..', '.SS......1.2...', '.SS..#......W..', '.SS......1.4...', '.SS..3..#...r..', '..S......1.....', '.....#......2..', 'r.....#......C.']] },
  },
  // twice as many enemies as on the small boards, so each hits half as hard, and stands a little longer. % of the tables above
  many: { health: 125, hit: 45 },
  // who the enemy is. 1 to 4: their fighters on the maps above. send: who the camps send, in turn. scale: % of their health and hits, to make them equal
  sides: {
    wall: { name: 'The Shield Wall', field: 'bg-ground', scale: 100, cast: 'saka', send: 'ka', hint: 'Shields in front, Archers behind.' },
    pack: { name: 'The Night Pack', field: 'night', scale: 97, cast: 'khkh', send: 'kh', hint: 'All of them quick, some hard to hit. They reach you first.' },
    brute: { name: 'The Brutes', field: 'boss', scale: 99, cast: 'Bcks', send: 'ks', hint: 'Huge and slow. Fast fighters strike them twice.', few: { 1: 's' } },
    line: { name: 'The Firing Line', field: 'hunt', scale: 98, cast: 'saas', send: 'ak', hint: 'Archers everywhere. Beside them, you are safe from their bows.' },
    coven: { name: 'The Coven', field: 'ember', scale: 105, cast: 'kckm', send: 'ck', hint: 'Casters and Healers. Their bolts ignore armor.' },
    shades: { name: 'The Shades', field: 'night', scale: 84, cast: 'hahk', send: 'ha', hint: 'Half of them dodge most attacks. Not from behind, and not an ability.' },
  },
};

const by = (table, k, m) => { for (const o of Object.values(table)) if (o[k]) o[k] = Math.round(o[k] * m); };
by(GRID.classes, 'hit', GRID.damage.attack); by(GRID.abilities, 'hit', GRID.damage.ability); by(GRID.foes, 'hit', GRID.damage.foe); by(GRID.classes, 'health', GRID.health.mine); by(GRID.foes, 'health', GRID.health.foe); by(GRID.abilities, 'heal', GRID.mend); by(GRID.foes, 'mend', GRID.mend);

// A mission as a board: this map with this enemy on it. flip: upside down, so the same map is not the same fight.
export function mission(G, id, side, n = 0, flip = false) {
  const M = G.missions[id], E = G.sides[side], used = {};
  const rows = M.maps[n % M.maps.length].map((row) => row.replace(/[1-4]/g, (d) => { used[d] = (used[d] ?? 0) + 1; return E.few?.[d] && used[d] % 2 === 0 ? E.few[d] : E.cast[d - 1]; }));
  return { id: `${id}-${side}`, mission: id, side, name: id === 'boss' ? M.name : E.name, title: M.name, field: id === 'boss' ? 'boss' : E.field, hint: E.hint, goal: M.goal.replace('{until}', M.until).replace('{n}', ['no', 'one', 'two', 'three'][rows.join('').split('C').length - 1]), map: flip ? rows.reverse() : rows, every: M.every, until: M.until, most: M.most, send: E.send, bring: M.bring };
}

// The page: how long things take to play out (ms), and what a square is called. Nothing here changes a fight.
export const GRID_UI = {
  step: 95, windup: 340, flight: 230, area: 260, recover: 420, stagger: 170, think: 300, gap: 140, side: 850, leap: 260, down: 420, stunned: 650, march: 130, exp: 420, level: 1500, arrive: 700, mark: 500,
  order: 10, act: 1.2, setup: 35,  // seconds: a person over one order, one blow or walk playing out, choosing places. Only for the time estimate
  sides: { front: 'from the front', side: 'from the side', behind: 'from behind', flat: '' },
};
// An ability's line with this fighter's own numbers in it.
export const abilityText = (G, u) => { const a = G.abilities[u.ability]; return a ? a.text.replace('{hit}', Math.round((a.hit * u.power * (u.ap ?? 1)) / 100)).replace('{heal}', Math.round(((a.heal ?? 0) * u.power * (u.ap ?? 1)) / 100)).replace('{reach}', a.reach?.[1] ?? a.radius) : ''; };
