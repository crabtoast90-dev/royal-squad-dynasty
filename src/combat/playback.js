// How fast the fight plays on screen. Milliseconds at 1x speed. None of this changes who wins.
export const PLAY = {
  speeds: [0.5, 1, 2, 4],
  pace: 1.56,           // 1 = the first version. Brian, Dec 23: 20% longer (1.2), then 30% longer again (1.56)
  round: 900, turn: 450, act: 620, shot: 420, react: 1775, redirect: 350,
  windup: 380,          // from the start of a swing to the hit
  windupAgain: 200,     // the same unit striking again in the same action (Magic Missile's 2nd and 3rd shots)
  recover: 420,         // after the hit
  cutin: 1275,          // the portrait cut-in, inside the reaction's own time (react). 850 and 640 before Brian asked for 50% more
  reactSmall: 1370, cutinSmall: 960,   // the shorter cut-in for Bless and the start-of-combat reactions
  area: 420,            // arrows going up and coming down, columns of fire rising, before they hit
  flight: 260,          // arrows and spells in the air, after the release frame
  heal: 520, small: 260, skip: 650, note: 1000, burn: 420, death: 650, revive: 800, end: 900,
  travel: 190,          // a melee unit hopping to its target, and home again
  camera: { act: 1.14, hit: 1.2, react: 1.32, ease: 170 },   // how close the camera goes (1 = the whole field) and how fast it moves
};
