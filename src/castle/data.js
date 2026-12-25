// Every number and every word of the castle campaign's rules. Change it here, by name (?tune=threat.daily:0.1 tries one).
// People, classes, equipment and the fight are the grid era's (src/grid/year/), the maps are in missions.js; what is new is the calendar.
import { GRID } from '../grid/data.js';

export const CASTLE = {
  calendar: { days: 730, year: 365, lengths: [31, 28, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31], months: ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September', 'October', 'November', 'December'] },
  roster: { max: 20 },
  gold: { start: 50, month: 14 },
  squad: { max: 4 },

  // ---- the threat to the realm, 0 to 100. At 100 the realm falls.
  threat: { start: 30, daily: 0.09, // about 65 over the two years, before anything you do
    warn: 75 },

  // ---- missions. They come in waves: how many at once, and the day the first of each wave appears.
  waves: [[6, 1], [50, 2], [155, 2], [265, 2], [380, 2], [505, 2]],
  apart: [10, 26],                  // days between two of the same wave
  scouted: 40,                       // the scouts report one this many days before it opens
  window: [22, 34],                  // days it stays open beyond the journey there
  // the three kinds. gold: what it pays; win: threat taken off; miss: threat added if nobody goes; lost: if they go and are beaten. A rescue pays in people.
  jobs: {
    rescue: { name: 'Rescue', text: 'Free the captives caged across the field before time runs out.', gold: 15, people: 2, win: 4, miss: 8, lost: 6 },
    kills: { name: 'Kill count', text: 'Each fighter you send must beat two enemies. Whoever has done so leaves the field.', gold: 60, win: 4, miss: 7, lost: 5 },
    camps: { name: 'Reinforcements', text: 'Stand on every enemy camp to break it. Until then they keep sending more fighters, some behind you.', gold: 20, win: 8, miss: 11, lost: 8 },
  },
  extra: 265,                        // from this day the enemy's spoils can also be one of the castle's own pieces
  spoils: 0.55,                      // the chance that one that is not a rescue also pays a piece of equipment
  hard: { light: { name: 'light', by: 0.85, pay: 0.75 }, even: { name: 'fair', by: 1, pay: 1 }, heavy: { name: 'heavy', by: 1.17, pay: 1.5 } },
  // the enemy on the first day and on the last: their level (what beating them teaches), and % of the grid's Health and hits
  // by: their Health. Kept near your own fighters' at every stage (Brian, 2026-12-25: 2 to 3 times his "makes my units feel inferior")
  foe: { level: [3, 11], by: [57, 82], hit: [218, 430] }, kind: { rescue: 1.06, kills: 1.45, camps: 1 }, stout: { kills: 1.18 },
  // where it is: x and y on the painted map (% of it), and the days one way
  places: [
    { id: 'mill', name: 'Millbrook', x: 35, y: 62, days: 6 }, { id: 'ford', name: 'Harrow Ford', x: 62, y: 47, days: 7 }, { id: 'abbey', name: 'Saint Orla Abbey', x: 56, y: 33, days: 9 },
    { id: 'quarry', name: 'The Quarry', x: 16, y: 44, days: 12 }, { id: 'port', name: 'Saltgate', x: 73, y: 80, days: 13 }, { id: 'pines', name: 'Blackpine', x: 76, y: 31, days: 14 },
    { id: 'fen', name: 'The Long Fen', x: 24, y: 80, days: 17 }, { id: 'pass', name: 'Winter Pass', x: 38, y: 17, days: 20 }, { id: 'tower', name: 'The Broken Tower', x: 89, y: 52, days: 21 }, { id: 'march', name: 'The Far March', x: 90, y: 20, days: 26 },
  ],
  home: { x: 50.5, y: 51 },
  // a squad that has won or lost can go straight on to another mission instead of riding home (Kelly, 2026-12-25). It takes nothing but the Health it has left.
  field: { road: 0.42, least: 2 },   // days for each 1% of the map between two places, and the fewest days
  bondFight: 1,                      // each pair in a squad, for a fight side by side

  // ---- the Barracks. days: how long; each time the same person repeats one it takes `again` longer
  training: { places: 3, again: 0.5, drills: {
    strike: { name: 'Weapon drill', stat: 'main', by: 7, days: 95, text: 'Hits harder: +7 {main}' },
    endure: { name: 'Endurance', stat: 'vigor', by: 7, days: 85, text: 'Harder to bring down: +7 Vigor' },
    spar: { name: 'Sparring', level: 3, days: 65, text: 'Gains up to 3 levels, but not past level {level}. That limit rises as the enemy grows stronger' },
    craft: { name: 'Ability practice', rank: 2, days: 100, text: '{ability} is 30% stronger' },
  } },

  // ---- the Blacksmith. What they can make at the start is the auto-battler's; the rest is learned from the enemies you beat (gear.js).
  // A piece given to somebody stays with them for good (Brian, 2026-12-25). It can only pass on when they die or retire and leave a child: nobody does yet.
  smith: { anvils: 1, cost: { common: 20, rare: 35, epic: 60 }, days: { common: 18, rare: 28, epic: 40 } },

  // ---- the Infirmary. Days in bed by how much Health they had left; without a bed they heal at `floor` of the speed
  wounds: { beds: 3, floor: 0.4, down: 65, bad: { below: 0.4, days: 40 }, light: { below: 0.75, days: 18 } },

  // ---- honours: after this many fights a fighter has earned one (given in the Great Hall)
  honours: [1, 3, 6, 10, 15],

  // ---- improving a facility, once each. One building crew
  works: {
    table: { name: 'Way stations', text: 'Every journey is a quarter shorter', cost: 45, days: 30, journey: 0.75 },
    barracks: { name: 'A second yard', text: 'Two more training places', cost: 55, days: 35, places: 2 },
    smith: { name: 'A second anvil', text: 'Forge two pieces at once', cost: 40, days: 30, anvils: 1 },
    infirmary: { name: 'A healing garden', text: 'Two more beds, and everyone in bed heals half again as fast', cost: 50, days: 35, beds: 2, heal: 1.5 },
  },

  // the lowest rating for each letter. Wider than the grid era's, so two years of growth fits in it: they start at C and B, and an S is somebody you made
  letters: [['S+', 240], ['S', 215], ['S-', 193], ['A+', 173], ['A', 157], ['A-', 144], ['B+', 132], ['B', 121], ['B-', 111], ['C+', 102], ['C', 94], ['C-', 86], ['D+', 78], ['D', 70], ['D-', 0]],

  // ---- the last day: two fights, two squads. threat: what each point of threat above or below 40 adds to both
  final: { threat: 0.003, par: 40, gate: { enemy: 'wall', job: 'camps', by: 1.12 }, lord: { enemy: 'pack', job: 'boss', by: 1.07 }, hit: 1.08, broken: 1.12, // hit: on top, for their hits only. broken: the Warlord if the gate was lost
    warn: [120, 60, 30] },

  // ---- the page. ms for a day at each speed
  ui: { day: { 1: 420, 2: 130 }, ahead: 9 },
};
export const FOES = GRID.sides;
export const FACILITIES = {
  table: { name: 'War Table', job: 'Missions, and who goes on them' }, barracks: { name: 'Barracks', job: 'Your fighters, and what they train' }, smith: { name: 'Blacksmith', job: 'Equipment, forged for gold' },
  infirmary: { name: 'Infirmary', job: 'Where the wounded heal' }, hall: { name: 'Great Hall', job: 'Families, honours and the calendar' },
};
// The people you start with: the family tree only. Names, sexes, classes, gifts and faces are rolled for each campaign.
export const START = [
  { key: 'e1', age: 67, role: 'elder', fam: 0 }, { key: 'e2', age: 63, role: 'elder', fam: 3 },
  { key: 'a1', age: 44, fam: 0, parents: ['e1'], wed: 'a2' }, { key: 'a2', age: 41, fam: 0, in: true, wed: 'a1' }, { key: 'a3', age: 20, fam: 0, parents: ['a1', 'a2'] }, { key: 'a4', age: 17, fam: 0, parents: ['a1', 'a2'] },
  { key: 'b1', age: 36, fam: 1, wed: 'b2' }, { key: 'b2', age: 34, fam: 1, in: true, wed: 'b1' }, { key: 'b3', age: 31, fam: 1, sibling: 'b1' },
  { key: 'c1', age: 29, fam: 2, wed: 'c2' }, { key: 'c2', age: 27, fam: 2, in: true, wed: 'c1' }, { key: 'c3', age: 24, fam: 2, sibling: 'c1' },
  { key: 'd1', age: 38, fam: 3, parents: ['e2'] }, { key: 'd2', age: 22, fam: 3, sibling: 'd3' }, { key: 'd3', age: 19, fam: 3, sibling: 'd2' },
  { key: 'f1', age: 33, fam: 1, in: true }, { key: 'f2', age: 26, fam: 2, in: true },
  { key: 'k1', age: 11, role: 'child', fam: 0, parents: ['a1', 'a2'] }, { key: 'k2', age: 9, role: 'child', fam: 1, parents: ['b1', 'b2'] }, { key: 'k3', age: 5, role: 'child', fam: 1, parents: ['b1', 'b2'] }, { key: 'k4', age: 1, role: 'child', fam: 2, parents: ['c1', 'c2'] },
];
