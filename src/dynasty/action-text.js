// What an action really does in this fighter's hands: the ability's own sentence with its "low", "medium" and "minor"
// turned into numbers ("update the action tooltips to tell me how much damage the character is actually going to do",
// Brian, 2026-12-23). The same sum the fight does (combat/sim.js), before the target's armor and anything set off mid-fight.
// who: { power, giftPower, crit } from fighterStats, or an enemy's stats over its class's. Pure.
export function actionNumbers(data, k, who) {
  const D = data.combat, A = D.abilities[k], mult = ((A.gift ? who.giftPower ?? 100 : who.power ?? 100)) / 100 * (A.type === 'regular' && who.honed?.includes(k) ? 1 + D.rules.honed / 100 : 1) * (who.slot === 0 ? 1 + (who.opener ?? 0) / 100 : 1), single = A.type === 'regular' ? A.hits === 'one' : A.type === 'reaction' && !A.sweeps && !(A.hits && A.hits !== 'one');
  const hurts = A.type === 'regular' ? 1 + (who.price ?? 0) / 100 : A.type === 'reaction' ? 1 + (who.reactDamage ?? 0) / 100 : 1, extra = single && who.health ? (who.health * (who.bulk ?? 0)) / 100 : 0, sum = (n, crit = 1) => Math.max(1, Math.round((n * mult + extra) * crit * hurts)), gives = 1 + (who.gives ?? 0) / 100, crits = D.rules.critDamage + (who.critDamage ?? 0);
  return {
    damage: A.damage ? sum(D.damage[A.damage]) : null, crit: A.damage ? sum(D.damage[A.damage], crits) : null, heal: A.healing ? Math.max(1, Math.round(D.healing[A.healing] * mult * gives * (who.heals ?? 1))) : null,
    critChance: Math.max(D.rules.highCrit, who.crit ?? 0), burn: A.burns ? (A.hits === 'one' || A.burnsHard ? D.rules.burnDamage : D.rules.areaBurn) : null,
    finish: A.finish ? sum(D.damage[A.finish]) : null, shield: A.shield && D.shield[A.shield] ? Math.max(1, Math.round(D.shield[A.shield] * mult * gives)) : null,
    aid: A.mends || A.aids ? Math.max(1, Math.round(D.healing[A.mends ?? A.aids] * mult * gives * (who.heals ?? 1))) : null, // the small heal that comes with a hit
    own: who.health ? Math.round((who.health * (k === 'breath' ? D.rules.breathHeals * (who.heals ?? 1) : D.rules.brace * (mult / ((A.gift ? who.giftPower ?? 100 : who.power ?? 100) / 100))) * gives) / 100) : null, // a share of full Health
  };
}
export function actionText(data, k, who, boss = false) {
  if (data.grid) return data.grid.abilityText(data, k, who);
  const D = data.combat, A = D.abilities[k]; let t = A.text;
  if (who) {
    const n = actionNumbers(data, k, who);
    if (A.alwaysCrit) t = t.replace(/\w+ damage, always a crit/i, `${n.crit} damage, always a crit`);
    else if (n.damage) t = t.replace(/\b(high|medium|low|minor) damage/i, (m) => `${n.damage} damage${/high/i.test(m) ? ' (heavy)' : ''}`).replace(/damages the attacker back \(.*?\)/, `deals ${n.damage} damage back to the attacker`);
    if (A.highCrit) t = t.replace('high crit chance', `${n.critChance}% chance to crit for ${n.crit}`);
    if (n.heal) t = t.replace(/\b(high|medium|low|small) healing/i, `${n.heal} healing`).replace(/^Heals the ally with the lowest % health/, `Heals the ally with the lowest % health for ${n.heal}`);
    if (n.finish) t = t.replace(/, or high if/, `, or ${n.finish} damage${A.finish === 'high' ? ' (heavy)' : ''} if`);
    if (n.shield) t = t.replace(/\ba (medium|low) Shield\b/i, `a Shield of ${n.shield}`).replace(/^a/, 'A');
    if (A.mends || A.aids) t = t.replace(/small healing/, `${n.aid} healing`);
    if (who.health) t = t.replace(/a quarter of full Health/, `${n.own} Health`).replace(/worth (\d+) Health/, 'of $1');
    if (A.poisons) t = t.replace(/\bpoison\b/, `poison (${D.rules.poisonDamage} a turn, ${D.rules.poisonTurns} turns)`);
    if (n.burn) t = t.replace(/(a weak |a )?burn\b/, `a burn (${n.burn} a turn, ${D.rules.burnTurns} turns)`);
  }
  return boss ? t.replace(/the (Warrior|Paladin|Mage|Hunter)\b/i, 'the boss') : t;
}
// The same as HTML, with the numbers picked out.
const safe = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));
export const actionHtml = (data, k, who, boss) => { const h = safe(actionText(data, k, who, boss)); return data.grid ? h : who ? h.replace(/\b\d+(?= (?:damage|healing)\b)|(?<=Shield of )\d+|(?<=% health for )\d+|(?<=crit for )\d+/g, '<em class="act-n">$&</em>') : h; };
// "81 damage", "3 x 40 damage", "52 healing", or '' for an action with no number of its own.
export function actionShort(data, k, who) {
  if (data.grid) return data.grid.abilityShort(data, k, who);
  const A = data.combat.abilities[k], n = actionNumbers(data, k, who);
  return [n.damage ? `${A.shots ? `${A.shots} × ` : ''}${A.alwaysCrit ? n.crit : n.damage} damage` : '', n.heal ? `${n.heal} healing` : '', n.shield ? `Shield ${n.shield}` : ''].filter(Boolean).join(', ');
}
