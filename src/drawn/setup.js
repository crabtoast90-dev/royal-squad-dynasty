// The fight the drawn castle opens with: any four of the six classes, at level 4 with both abilities, against a castle fight of one's choice. The boards, enemies and rules are the castle's own.
import * as S from '../castle3d/sim.js';
import { setupFor, spotsFor } from '../castle3d/missions.js';
import { FIGHT as G } from '../fight3d/data.js';
export const CAST = ['warrior', 'paladin', 'rogue', 'hunter', 'mage', 'priest'], FIRST = ['paladin', 'rogue', 'hunter', 'mage'];
export const FIGHTS = {
  host: { name: 'The Bell Host', text: 'Beat eleven enemies before the rest slip away. The Tollers swing slowly and hit hard.', o: { job: 'kills', side: 'brute', map: 0, by: { by: 92, hit: 170 } } },
  lord: { name: 'The Warlord', text: 'One huge enemy with a pack around them, and burning gates that send more until you stand on them.', o: { job: 'boss', side: 'pack', map: 0, by: { by: 90, hit: 130 } } },
};
export function setup(D, which, cast, n = 0) {
  const s = S.newCampaign(D, 11), l = S.fighters(s).slice(0, 4), F = setupFor({ ...FIGHTS[which].o, flip: n % 2 === 1, n: 4, lv: 4, seed: 7 + n }), at = spotsFor(F, cast.map((c) => !!G.classes[c].front)); l.forEach((p, i) => { p.discipline = cast[i]; p.lv = 4; p.sex = ['warrior', 'mage'].includes(cast[i]) ? 'm' : 'f'; }); const ids = l.map((p) => p.id);
  return { s, setup: { ...F, mine: ids.map((id, i) => ({ ...S.squadUnit(D, s, id, ids), name: D.content.DISCIPLINES[cast[i]].name, x: at[i][0], y: at[i][1] })) } };
}
