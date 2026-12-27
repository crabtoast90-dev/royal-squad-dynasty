// Everything the castle teaches a new player (Kelly, 2026-12-25: "there are no tips or tutorials"): the first steps, a tip in each place, what each
// kind of mission asks, how a fight works, and the How to play page. Words only; view.js draws them and main.js remembers what has been read.
export const STEPS = [
  { k: 'train', text: 'Put a fighter into training', to: 'barracks', done: (s, by) => by.train },
  { k: 'forge', text: 'Forge a piece of equipment', to: 'smith', done: (s, by) => by.forge },
  { k: 'wait', text: 'Press Play and wait for a mission', done: (s) => s.missions.some((m) => !['hidden', 'scouted'].includes(m.state)) },
  { k: 'send', text: 'Choose a squad and send it', to: 'table', done: (s, by) => by.send },
  { k: 'win', text: 'Let time run until they arrive, and win', done: (s) => s.count.won > 0 },
  { k: 'honour', text: 'Give an honour to somebody who fought', to: 'hall', done: (s, by) => by.honour },
];
export const TIPS = {
  table: 'Tap a mission to read about it, then choose who goes. Each mission has a last day to set out. If nobody goes, the threat grows.',
  choose: 'Pick up to four. "Suits" marks the classes that do well against this enemy. Hearts and plus signs show who hits harder together. Give out equipment here too, before they leave.',
  barracks: 'Pick a fighter, then what to train. It takes days, but you can call them off for a mission and they keep the days already done.',
  smith: 'Forge equipment with gold, then give it to somebody. A piece stays with that person for good. Beating a new enemy teaches the smith new pieces.',
  infirmary: 'The wounded come here by themselves when they get home. If there are too few beds, you decide who gets one.',
  hall: 'See who is family to whom. A star means somebody has earned an honour: tap them and choose one of three.',
};
export const FIGHT = [
  ['The timeline', 'It runs along the top. Whoever reaches 0 acts next. Point at a face on it to find them on the field.'],
  ['100 points a turn', 'Steps, attacks and abilities all cost points, in any order. Stop with 50 or more left and that fighter is back at 50. Spend more and they are back at 100.'],
  ['Sides and backs', 'Attacks do a quarter more from the side and half as much again from behind. That goes for you too: before you end a turn, Turn for free to face the danger.'],
  ['Three moves each', 'A cheap attack that is always there, one ability, and a second ability at level 4. Point at a button to read all about it.'],
  ['Going down', 'Nobody dies. A fighter who goes down spends weeks in the Infirmary.'],
];
export const KINDS = {
  rescue: 'Stand on a cage to free the captive in it, before the clock shown under the timeline runs out. Then beat whoever is left.',
  kills: 'Beat the number of enemies shown under the timeline, all of you together, before the clock runs out. More keep coming, so go to them.',
  camps: 'The burning gates keep sending enemies. Stand on a gate to close it. An enemy within 2 tiles holds it open, so clear them away first. Close them all to win.',
};
export const HELP = [
  ['The goal', 'The Warlord comes on the last day of the second year. Be ready with two strong squads. Until then keep the threat low: at 100 the realm falls early, and every point above 40 makes the last day harder, every point below it easier.'],
  ['Time', 'Time stands still until you press Play. It stops by itself whenever something happens.'],
  ['Missions', 'There are three types. Rescue: free captives, who then join you. Kill count: beat enough enemies, all of you together, before time runs out. Reinforcements: close the burning gates that keep sending more.'],
  ['Relationships', 'A couple, marked ♥, hit at least 20% harder when they fight in the same squad. Friends, marked +, hit a little harder too. Every fight side by side brings people closer.'],
  ['Staying in the field', 'A squad on its way home can go straight on to another mission. They do not heal and cannot be given equipment. Whoever went down rides home with what was won.'],
  ['Between missions', 'Train in the Barracks, forge at the Blacksmith, heal in the Infirmary and give honours in the Great Hall. A dot marks a place with something to do.'],
];
