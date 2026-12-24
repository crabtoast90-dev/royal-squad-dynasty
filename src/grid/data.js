// Every number and every word of the grid fight's rules. Change it here, by name; the page and the enemies read the same table.
// Health (times 1.5), crit, dodge and armor come from the auto-battler's class sheet (src/combat/data.js); what is new is reach, moves and squares.
import { COMBAT } from '../combat/data.js';

const from = (cls, o) => { const c = COMBAT.classes[cls]; return { health: Math.round(c.health * 1.5), power: c.power, crit: c.crit, dodge: c.dodge, armor: c.armor, ...o }; };

export const GRID = {
  size: { w: 10, h: 8 },
  squad: 4,
  // every number in the tables below, times these. attack and ability: yours. foe: their hits. mend: every healing (Brian's triple damage, then his
  // counterattacks and "abilities are a bit overpowered", 2026-12-24)
  damage: { attack: 3, ability: 2.4, foe: 2.2 }, health: { mine: 1.3, foe: 1.6 }, mend: 1.3,
  rules: {
    side: 1.25, behind: 1.5,       // a hit from the side, and from behind
    crit: 1.5,                     // a critical hit
    cooldown: 3,                   // used on turn 2, ready again on turn 5
    turnLimit: 20,                 // nobody wins after this many turns: the enemy holds the field
    plate: 0.4,                    // what a Shield lets through from the front
    thick: 0.35,                   // what a Brute lets through from an ability that hits an area
    brittle: 1.5,                  // what a Caster takes from a heavy single blow (none yet)
  },
  // move: squares. reach: nearest and farthest square of the basic attack, counted in steps. hit: damage at Power 100.
  classes: {
    warrior: from('warrior', { name: 'Knight', move: 4, reach: [1, 1], hit: 32, look: 'slash', basic: 'Sword', ability: 'cleave' }),
    paladin: from('paladin', { name: 'Paladin', move: 4, reach: [1, 1], hit: 30, look: 'crusader', basic: 'Hammer', ability: 'hammer' }),
    rogue: from('rogue', { name: 'Rogue', move: 5, reach: [1, 1], hit: 30, look: 'stab', basic: 'Knives', ability: 'shadowstep' }),
    hunter: from('hunter', { name: 'Hunter', move: 4, reach: [2, 4], hit: 28, look: 'shoot', basic: 'Bow', ability: 'piercing' }),
    mage: from('mage', { name: 'Mage', move: 4, reach: [1, 3], hit: 30, magic: true, look: 'missile', basic: 'Bolt', ability: 'flamestrike' }),
    priest: from('priest', { name: 'Priest', move: 4, reach: [1, 2], hit: 22, magic: true, look: 'nosferatu', basic: 'Light', ability: 'nova' }),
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
    shield: { name: 'Shield', cls: 'warrior', type: 'Wall', health: 240, armor: 0, hit: 18, move: 3, plate: true, know: 'Weapons do 60% less from the front.', answer: 'Go around it, or use magic or Piercing Shot.' },
    archer: { name: 'Archer', cls: 'hunter', type: 'Glass cannon', health: 128, armor: 0, hit: 21, move: 3, know: 'Hits hard from 2 to 4 squares away, falls fast. Cannot shoot anyone beside it.', answer: 'Get someone next to it.' },
    knife: { name: 'Knife', cls: 'rogue', type: 'Swarm', health: 142, armor: 0, hit: 24, move: 5, know: 'Weak alone, and there are many.', answer: 'Let them bunch up, then hit an area.' },
    brute: { name: 'Brute', cls: 'paladin', type: 'Champion', health: 355, armor: 0, hit: 28, move: 3, thick: true, huge: true, know: 'Huge. Takes 65% less from abilities that hit an area.', answer: 'Single blows, from behind.' },
    shade: { name: 'Shade', cls: 'rogue', type: 'Dodger', health: 165, armor: 0, hit: 27, move: 5, dodge: 60, pale: true, know: 'Dodges 6 attacks in 10.', answer: 'Hit it from behind or with an ability: it cannot dodge those.' },
    caster: { name: 'Caster', cls: 'mage', type: 'Caster', health: 135, armor: 0, hit: 22, move: 3, know: 'Its bolts ignore armor. Reaches 3 squares.', answer: 'It is frail: reach it first.' },
    healer: { name: 'Healer', cls: 'priest', type: 'Caster', health: 155, armor: 0, hit: 9, move: 3, mend: 16, know: 'Heals the most hurt enemy within 3 squares instead of attacking.', answer: 'Take it down first.' },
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
  letters: { s: 'shield', a: 'archer', k: 'knife', B: 'brute', h: 'shade', c: 'caster', m: 'healer' },
};

const by = (table, k, m) => { for (const o of Object.values(table)) if (o[k]) o[k] = Math.round(o[k] * m); };
by(GRID.classes, 'hit', GRID.damage.attack); by(GRID.abilities, 'hit', GRID.damage.ability); by(GRID.foes, 'hit', GRID.damage.foe); by(GRID.classes, 'health', GRID.health.mine); by(GRID.foes, 'health', GRID.health.foe); by(GRID.abilities, 'heal', GRID.mend); by(GRID.foes, 'mend', GRID.mend);

// The page: how long things take to play out (ms), and what a square is called. Nothing here changes a fight.
export const GRID_UI = {
  step: 95, windup: 340, flight: 230, area: 260, recover: 420, stagger: 170, think: 300, gap: 140, side: 850, leap: 260, down: 420, stunned: 650,
  order: 10, act: 1.2, setup: 35,  // seconds: a person over one order, one blow or walk playing out, choosing places. Only for the time estimate
  sides: { front: 'from the front', side: 'from the side', behind: 'from behind', flat: '' },
};
// An ability's line with this fighter's own numbers in it.
export const abilityText = (G, u) => { const a = G.abilities[u.ability]; return a ? a.text.replace('{hit}', Math.round((a.hit * u.power * (u.ap ?? 1)) / 100)).replace('{heal}', Math.round(((a.heal ?? 0) * u.power * (u.ap ?? 1)) / 100)).replace('{reach}', a.reach?.[1] ?? a.radius) : ''; };
