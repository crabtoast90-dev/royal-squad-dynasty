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
  ['Move, then act', 'Tap one of your fighters, tap a square to move to, then attack, use their ability or wait. When all of them have gone, the enemy goes.'],
  ['They strike back', 'Whoever you attack hits back if you are within their reach. Bows shoot from 2 squares away and cannot strike back at somebody beside them.'],
  ['Sides and backs', 'Attacks do more from the side, and most from behind.'],
  ['Speed', 'Somebody with 5 more Speed than their enemy attacks twice.'],
  ['Going down', 'Nobody dies. A fighter who goes down spends weeks in the Infirmary.'],
];
export const KINDS = {
  rescue: 'Stand on a cage to free the captive in it. Get there before the last turn shown, then beat whoever is left.',
  kills: 'Each of your fighters has their own count to make: two enemies beaten. Once they have it, they leave the field safely. Share the enemies out, so nobody is left without one.',
  camps: 'The red tents keep sending enemies. Stand on a tent to break it. Break them all to win. A tent teaches your squad less for each enemy it has sent, so go early.',
};
export const HELP = [
  ['The goal', 'The Warlord comes on the last day of the second year. Be ready with two strong squads. Until then keep the threat under 100, or the realm falls early.'],
  ['Time', 'Time stands still until you press Play. It stops by itself whenever something happens.'],
  ['Missions', 'There are three types. Rescue: free captives, who then join you. Kill count: each fighter must beat two enemies. Reinforcements: break the camps that keep sending more.'],
  ['Relationships', 'A couple, marked ♥, hit at least 20% harder when they fight in the same squad. Friends, marked +, hit a little harder too. Every fight side by side brings people closer.'],
  ['Staying in the field', 'A squad on its way home can go straight on to another mission. They do not heal and cannot be given equipment. Whoever went down rides home with what was won.'],
  ['Between missions', 'Train in the Barracks, forge at the Blacksmith, heal in the Infirmary and give honours in the Great Hall. A dot marks a place with something to do.'],
];
