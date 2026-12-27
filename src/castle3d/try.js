// A made-up fight for trying the Rogue's Finish at once (castle-3d.html?try=finish): a level 4 Rogue acts first, with five wounded enemies in reach.
import * as S from './sim.js';
import { FIGHT } from '../fight3d/data.js';
import { setupFor, spotsFor } from './missions.js';

export function tryFinish(D, n) {
  const want = n % 2 ? 'm' : 'f'; let s, l, rogue; for (let k = 0; k < 60; k++) { s = S.newCampaign(D, 1 + n + k * 101); l = S.fighters(s); rogue = l.find((p) => p.discipline === 'rogue'); if (rogue?.sex === want) break; } // a woman, then a man, and so on
  rogue ??= l[0]; rogue.discipline = 'rogue'; const pick = (c) => l.find((p) => p.discipline === c);
  const faces = { f: ['storm-f1', 'fire-f1', 'light-f2', 'frost-f3', 'pharos-01'], m: ['frost-m2', 'storm-m4', 'light-m1', 'fire-m2', 'frost-m4'] }[rogue.sex]; rogue.face = faces[Math.floor(n / 2) % faces.length]; for (const p of l) if (p !== rogue && p.face === rogue.face) delete p.face; for (const p of l) p.lv = Math.max(4, p.lv ?? 1);
  const ids = [rogue, ...['warrior', 'hunter', 'priest', 'paladin', 'mage'].map(pick).filter((p) => p && p !== rogue)].slice(0, 4).map((p) => p.id), F = setupFor({ job: 'kills', side: Object.keys(FIGHT.sides)[0], map: 0, flip: false, n: 4, lv: 4, by: { by: 100, hit: 100 }, seed: 5 + n }), at = spotsFor(F, ids.map((id, i) => i < 2));
  F.waves = []; F.need = 5; F.limit = 0; F.goal = 'Five wounded enemies. Finish them all in one turn.'; F.hint = 'Pick Finish and take the enemies beside the Rogue one after another: every kill pays for the next.'; F.foes = ['wick', 'toller', 'wick', 'wick', 'toller'].map((k, i) => [k, 0, i, 40 + i * 6]);
  // the Rogue stands in the first open place in the middle of the board, the enemies round about
  const B = F.board, free = (x, y) => B[y]?.[x] === '.', ring = [[0, -1], [1, 0], [-1, 0], [0, 1], [1, -2], [-1, -2], [2, -1], [-2, -1], [0, -3], [0, -2]]; let c = null; let best = -1; for (let y = 3; y < B.length - 2; y++) for (let x = 3; x < B[0].length - 3; x++) { if (!free(x, y) || !ring.slice(0, 4).every(([a, b]) => free(x + a, y + b))) continue; let k = 0; for (let b = -2; b <= 3; b++) for (let a = -3; a <= 3; a++) k += free(x + a, y + b) ? 1 : 0; if (k > best) { best = k; c = [x, y]; } } // the most open place, so that nothing hides it
  const l2 = ring.map(([a, b]) => [c[0] + a, c[1] + b]).filter(([x, y]) => free(x, y)); F.foes.forEach((f, i) => { [f[1], f[2]] = l2[i]; });
  const mine = ids.map((id, i) => { const [x, y] = i ? at[i] : c; return { ...S.squadUnit(D, s, id, ids), x, y }; });
  return { s, setup: { ...F, mine }, ready(f) { for (const u of f.units) { if (u.side === 'foe') u.hp = Math.round(u.max * 0.22); else u.init = u.ref === rogue.id ? 0 : u.init + 20; } } };
}
