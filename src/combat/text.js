// Turns the fight's events into plain sentences. The callouts, the chain panel and the log all use these words.
import { COMBAT } from './data.js';
const AB = COMBAT.abilities;

export function createText(start) {
  const N = Object.fromEntries(start.units.map((u) => [u.id, start.units.some((x) => x.ref) ? u.name.replace(/^Red /, 'Enemy ') : u.name]));   // (era) not a colour
  const n = (id) => N[id] ?? '?';
  const O = Object.fromEntries(start.units.map((u) => [u.id, u.order]));
  const own = start.units.some((u) => u.ref), team = (w) => (own ? (w ? 'The enemy' : 'Your squad') : w ? 'Red' : 'Blue');   // (era) your squad has names
  const act = (c) => (c.k ? AB[c.k].name + (c.shot ? ` shot ${c.shot}` : '') : '');
  const list = (ids) => (ids.length > 2 ? `${ids.length} units` : ids.map(n).join(' and '));
  // why a reaction fired
  function why(e) {
    const c = e.cause, a = act(c);
    if (c.why === 'start') return 'Combat started';
    if (c.why === 'roundend') return 'The 3rd turn of the round ended';
    if (c.why === 'reaction') return `${n(c.by)} used ${a}`;
    if (c.why === 'casts') return `${n(c.by)} started ${a}`;
    if (c.why === 'targeted') return `${n(c.by)} targeted ${n(c.target)} with ${a}`;
    if (c.why === 'attacked') return e.k === 'iceblock' ? `${n(c.by)}'s ${a} would do ${c.amount} damage, and ${n(c.target)} has ${c.hp} health` : `${n(c.by)} attacked ${n(c.target)} with ${a}`;
    if (e.k === 'executor') return `${n(e.target)} dropped below ${COMBAT.reactions.executorBelow}% health`;
    if (['enrage', 'vengeance', 'resurrection'].includes(e.k)) {
      if (e.k === 'vengeance') return `${n(e.u)} is the last one standing`;
      return `${e.k === 'resurrection' ? n(e.target) : list(c.down.filter((d) => d !== e.u))} died`;
    }
    if (e.k === 'retribution') return `${n(c.by)}'s ${a} damaged ${n(e.u)}`;
    if (e.k === 'teamup') return `${n(c.by)}'s ${a} damaged ${n(e.target)}, who is Marked`;
    if ((c.targets ?? []).length > 1 && ['followup', 'mark'].includes(e.k)) return `${n(c.by)}'s ${a} damaged ${c.targets.length} units, and ${n(e.target)} has the lowest % health${e.k === 'mark' ? ' of the unmarked' : ''}`;
    return `${n(c.by)}'s ${a} damaged ${e.target ? n(e.target) : list(c.targets ?? [])}`;
  }
  // what it does, as the callout's headline
  function what(e) {
    const c = e.cause, a = act(c);
    return {
      protector: `takes ${a} for ${n(c.target)}`, parry: `blocked ${a}`, enrage: `+${COMBAT.reactions.enrageDamage}% damage`,
      followup: `strikes ${n(e.target)} again`, stealth: 'cannot be targeted, only area actions hit', executor: `executes ${n(e.target)}`,
      counterspell: `cancelled ${a}`, iceblock: `survived ${a}`, resonance: `repeats ${AB[O[e.u][1]].name}, its 2nd action`,
      pack: `squad gains ${COMBAT.reactions.packDodge}% dodge`, teamup: `shoots Marked ${n(e.target)}`, mark: `${n(e.target)} takes +${COMBAT.reactions.markDamage}% damage`,
      resurrection: `channels to revive ${n(e.target)}`, mending: `heals ${n(e.target)}`, bless: `${n(e.target)} gains +${COMBAT.reactions.blessStats}% stats`,
      aura: `squad gains ${COMBAT.reactions.auraArmor} Armor`, vengeance: 'double damage and immune', retribution: `strikes back at ${n(e.target)}`,
    }[e.k];
  }
  const hit = (h) => (h.kind === 'dodge' ? `${n(h.to)} dodged` : h.kind === 'parry' ? `${n(h.to)} blocked it` : h.kind === 'immune' ? `${n(h.to)} is immune` : h.execute ? `${n(h.to)} executed` : `${n(h.to)} −${h.amount}${h.crit ? ' crit' : ''}${h.soak ? ` (Shield took ${Math.min(h.soak, h.amount)})` : ''}${h.survived ? ', and survives it: Last standing' : ''}${h.burns ? ' and burns' : ''}`);
  // one log line per event worth telling (null = nothing to say)
  function line(e) {
    switch (e.t) {
      case 'round': return `Round ${e.n}`;
      case 'turn': return `Turn ${e.n}`;
      case 'act': return `${n(e.u)}: ${AB[e.k].name}${e.replay ? ' (again)' : ''}${AB[e.k].healing && AB[e.k].damage ? `: heals every ally, hits ${e.targets.length === 1 ? n(e.targets[0]) : 'the front row'}` : AB[e.k].shots > 1 ? `: ${AB[e.k].shots} shots, each at a random enemy` : e.targets.length === 1 ? ` on ${n(e.targets[0])}` : AB[e.k].hits === 'near' ? ` on ${n(e.targets[0])} and ${e.targets.length > 2 ? 'the enemies' : 'the enemy'} beside them` : AB[e.k].hits === 'chain' ? ` on ${e.targets.map(n).join(', then ')}` : e.area && AB[e.k].hits === 'front' ? ' on the front row' : e.area ? ' on all enemies' : ''}`;
      case 'react': return `${n(e.u)}'s ${AB[e.k].name}: ${what(e)}. Why: ${why(e)}`;
      case 'hits': return e.hits.map((h) => hit({ ...h, burns: AB[e.k].burns && h.kind === 'hit' && h.left > 0 })).join(', ');
      case 'heal': return e.amount ? `${n(e.to)} +${e.amount} health` : `${n(e.to)} is already at full health`;
      case 'shield': return `${n(e.u)} gains a Shield of ${e.amount}`;
      case 'slowed': return `${n(e.u)} is Slowed: acts last from the next turn`;
      case 'iced': return `${n(e.u)} is Frozen: misses the next turn`;
      case 'again': return `Second wind: ${n(e.u)} acts again after a kill`;
      case 'unstealth': return `${n(e.u)} leaves Stealth to act`;
      case 'shot': return `Shot ${e.n} of ${e.of} on ${n(e.target)}`;
      case 'spent': return `${n(e.u)} already used ${AB[e.k].name} this round`;
      case 'point': return e.had ? `${n(e.u)} loses a ${e.type === 'regular' ? 'Regular' : 'Reaction'} point` : `${n(e.u)} had no ${e.type === 'regular' ? 'Regular' : 'Reaction'} point to lose`;
      case 'cancelled': return `${AB[e.k].name} is cancelled. The point is spent`;
      case 'fizzle': return `${AB[e.k].name} fizzles: ${e.why}`;
      case 'skip': return `${n(e.u)} cannot act: ${{ iced: 'Frozen by Ice Lance', iceblock: 'inside Ice Block', channel: 'Resurrection takes the Priest until the round ends', points: 'no Regular points left' }[e.why]}`;
      case 'unlucky': return `${n(e.u)}'s ${AB[e.k].name} did not trigger`;
      case 'denied': return `${n(e.u)} wanted ${AB[e.k].name}, but has no Reaction points left`;
      case 'note': return `Ice Block did not answer: ${AB[e.k].name} hits several enemies at once, and Ice Block stops only single-target actions`;
      case 'death': return `${n(e.u)} is defeated`;
      case 'revive': return `${n(e.u)} is revived with ${e.left} health`;
      case 'revivelost': return `${n(e.u)} died while channeling: the revive of ${n(e.target)} is lost`;
      case 'burn': return `${n(e.u)} burns −${e.amount}`;
      case 'fade': return `${AB[e.k].name} ends on ${n(e.u)}`;
      case 'end': return e.winner === null ? 'Nobody can win: stopped' : `${team(e.winner)} wins in round ${e.round}, turn ${e.turn}`;
      default: return null;
    }
  }
  return { n, why, what, line, team };
}
