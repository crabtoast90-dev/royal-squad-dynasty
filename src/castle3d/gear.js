// A copy of src/castle/gear.js, with what each piece does on the 3D fight's timeline.
// The castle's own equipment (Brian, 2026-12-25: "want to get access to more as the game goes on"): twelve pieces that change how somebody fights on the
// grid, not only their numbers. The smith learns to make them from the enemies you beat (PATTERNS). The shape is the auto-battler's (src/combat/gear.js);
// `fight` goes onto the fighter as perks (src/grid/sim.js says what each does), `reach`, `bulk` and `move` change the fighter themselves.

export const PIECES = {
  tower: { name: 'Tower Shield', rarity: 'rare', text: 'Weapons do {wall}% less to them from the front', fight: { wall: 40 }, worth: 0.09 },
  riposte: { name: 'Riposte Blade', rarity: 'rare', text: '{riposte}% more damage to an enemy who has hurt them', fight: { riposte: 75 }, worth: 0.07 },
  dawn: { name: 'Dawn Blade', rarity: 'rare', text: '{fresh}% more damage to enemies at full Health', fight: { fresh: 40 }, worth: 0.08 },
  haft: { name: 'Long Haft', rarity: 'epic', text: 'Their basic attack reaches 1 tile further', reach: 1, worth: 0.12 },
  tooth: { name: 'Wolf Tooth', rarity: 'rare', text: 'Each enemy they bring down makes them hit {fury}% harder until the fight ends', fight: { fury: 12 }, worth: 0.08 },
  cloak: { name: 'Nightrunner Cloak', rarity: 'epic', text: 'Once a turn, bringing an enemy down gives 25 points back', fight: { again: 1 }, worth: 0.15 },
  belt: { name: "Giant's Belt", rarity: 'rare', text: '+{bulk}% Health, but moving costs a fifth more', bulk: 30, move: -1, worth: 0.08 },
  ram: { name: 'Ram Hammer', rarity: 'epic', text: 'Every basic attack delays the enemy\'s next turn by 10', fight: { shove: 1 }, worth: 0.12 },
  siphon: { name: 'Siphon Ring', rarity: 'rare', text: 'Their abilities heal them for {siphon}% of the damage', fight: { siphon: 35 }, worth: 0.07 },
  echo: { name: 'Echo Stone', rarity: 'epic', text: 'Their abilities cost 10 points less', fight: { echo: 1 }, worth: 0.13 },
  knife: { name: 'Cutthroat Knife', rarity: 'rare', text: '{flank}% more damage from the side or behind', fight: { flank: 30 }, worth: 0.1 },
  smoke: { name: 'Smoke Mantle', rarity: 'epic', text: 'The first attack aimed at them each turn misses', fight: { smoke: 1 }, worth: 0.15 },
};
// What each enemy teaches the smith: the first time you beat them, and the second.
export const PATTERNS = { wall: ['tower', 'riposte'], line: ['dawn', 'haft'], pack: ['tooth', 'cloak'], brute: ['belt', 'ram'], coven: ['siphon', 'echo'], shades: ['knife', 'smoke'] };

// What the pieces somebody carries do to them on the board.
export function wear(D, p, u) {
  for (const g of p.gear ?? []) { const W = PIECES[g.id] && D.combat.gear[g.id]; if (!W) continue; for (const [k, v] of Object.entries(W.fight ?? {})) (u.perks ??= {})[k] = (u.perks[k] ?? 0) + v; if (W.reach) u.reachUp = (u.reachUp ?? 0) + W.reach; if (W.bulk) u.max = Math.round(u.max * (1 + W.bulk / 100)); }
  return u;
}
