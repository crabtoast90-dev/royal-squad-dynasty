// After a real fight (eight-year era): what it did to your people. The numbers of the fight itself are on the battle's own
// results screen; this one is about who they are becoming: deeds, traits earned, who is hurt, and what their new actions did.
// Also the end of the era. Only reads what the sim holds.
import { gearChip } from './gear-view.js';
import { esc, person, chip, rating, statGrade, signsOf, signChips, reactChance } from './shared.js';
import { shownStats } from '../dynasty/people.js';
import { eraCount, ERA_WORDS } from '../dynasty/eras.js';
import { firstFall, impact } from '../dynasty/kit.js';
import { figure, astro } from '../vesper/stage.js';

const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`);
export function renderAftermath(root, { data, s, rep, year, earned, news, newTraits = {}, onContinue }) {
  const C = data.content, AB = data.combat.abilities;
  // What a new action did, as a result and not a count.
  // who an action felled or stopped, read from the fight itself
  const E = rep.fight.events, foe = (id) => { const u = rep.fight.units.find((x) => x.id === id); return u?.boss ? 'the boss' : `the enemy ${u?.name.replace(/^Red /, '')}`; };
  const list = (l) => esc([...new Set(l)].join(', ').replace(/, ([^,]*)$/, ' and $1'));
  function ends(f, k) {
    const killed = [], cancelled = [], stopped = []; let last = null, chill = null, stop = null;
    for (const e of E) {
      if (e.t === 'hits') { last = e; if (e.hits.some((h) => h.kind === 'hit')) chill = e; }
      else if (e.t === 'death' && e.by === f.unit && last?.by === f.unit && last.k === k && last.hits.some((h) => h.to === e.u)) killed.push(foe(e.u));
      else if (e.t === 'react') { if (e.k === 'counterspell') stop = e; }
      else if (e.t === 'burn') last = null; // a burn's kill has no single action behind it
      else if (e.t === 'cancelled' && k === 'counterspell' && stop?.u === f.unit) cancelled.push(`${foe(e.u)}'s ${AB[e.k].name}`);
      else if (e.t === 'iced' && chill?.by === f.unit && chill.k === k) stopped.push(foe(e.u));
    }
    return [killed.length ? `killed ${list(killed)}` : '', cancelled.length ? `cancelled ${list(cancelled)}` : '', stopped.length ? `froze ${list(stopped)}` : ''].filter(Boolean).join(', ');
  }
  // It fired and achieved nothing: say why. Empty when that cannot be said (a buff has no numbers).
  function nothing(f, k) {
    const E = rep.fight.events, kinds = new Set(E.filter((e) => e.t === 'hits' && e.by === f.unit && e.k === k).flatMap((e) => e.hits.map((h) => h.kind)));
    if (kinds.size && !kinds.has('hit')) return `but the blow was ${list([kinds.has('parry') ? 'blocked' : '', kinds.has('dodge') ? 'dodged' : '', kinds.has('immune') ? 'stopped by Ice Block' : ''].filter(Boolean))}`;
    const heals = E.filter((e) => e.t === 'heal' && e.by === f.unit && e.k === k);
    const fizzled = E.find((e) => e.t === 'fizzle' && e.u === f.unit && e.k === k);
    return heals.length && heals.every((e) => !e.amount) ? 'but nobody it reached needed healing' : fizzled ? `but it fizzled: ${esc(fizzled.why)}` : '';
  }
  // Someone who fell while a Resurrection was on its way, but the fight ended first.
  const tooLate = (f) => { const E = rep.fight.events, c = E.filter((e) => e.t === 'channel' && e.target === f.unit).at(-1); return c && !E.slice(E.indexOf(c)).some((e) => e.t === 'revive' && e.u === f.unit) && !E.slice(E.indexOf(c)).some((e) => e.t === 'revivelost' && e.target === f.unit) ? rep.fighters.find((o) => o.unit === c.u)?.name : ''; };
  function did(f, k) {
    const p = person(s, f.id), shield = rep.fight.events.reduce((a, e) => a + (e.t === 'shield' && e.by === f.unit && e.k === k ? e.amount : 0), 0), got = [f.dealt[k] ? `${f.dealt[k]} damage` : '', f.healed[k] ? `${f.healed[k]} healed` : '', f.stopped[k] ? `${f.stopped[k]} damage blocked` : '', shield ? `a Shield of ${shield}` : ''].filter(Boolean).join(', ');
    const sig = AB[k].gift && p.mastery === 'signature' ? Math.round(((f.dealt[k] ?? 0) + (f.healed[k] ?? 0)) * data.growth.signature / (1 + p.unique)) : 0;
    const end = ends(f, k), none = !got && !end ? nothing(f, k) : '';
    return `fired ${times(f.uses[k])}${none ? `, ${none}` : ''}${got ? `: ${got}` : ''}${end ? `${got ? ', and ' : ': '}${end}` : ''}${sig ? `, about ${sig} of it from Gift mastery` : ''}`;
  }
  function whyNot(f, k) {
    const fell = f.fellAt ? `${esc(f.name)} fell on turn ${f.fellAt[1]}${f.fellAt[0] > 1 ? ` of round ${f.fellAt[0]}` : ''}` : '';
    if (AB[k].type === 'reaction') return f.missed[k] ? `its moment came ${times(f.missed[k])}, but the ${reactChance(data, person(s, f.id), k)}% roll failed` : f.denied[k] ? 'no reaction points were left' : k === 'counterspell' && !rep.fight.units.some((o) => o.side && ['mage', 'priest'].includes(o.cls)) ? 'the enemy had no Mage or Priest' : k === 'counterspell' && !f.fellAt && rep.fighters.some((o) => o.id !== f.id && o.uses[k]) ? 'another Mage\'s came first' : fell ? `${fell} before its moment came` : 'its moment never came';
    const i = f.order.indexOf(k);
    const place = ['first', 'second', 'third'][i], busy = rep.fight.events.some((e) => e.t === 'channel' && e.u === f.unit);
    if (i >= 0 && !fell && busy) return `it was ${place} in the order, and ${esc(f.name)} was busy with Resurrection`;
    if (i >= 0 && !(fell && f.fellAt[1] <= i + 1 && f.fellAt[0] === 1) && rep.fight.events.some((e) => e.t === 'skip' && e.u === f.unit && e.why === 'points')) return `it was ${place} in the order, and ${esc(f.name)} had no Regular points left`;
    return i < 0 ? 'it was not in the order' : fell ? `${fell}, and it was ${['first', 'second', 'third'][i]} in the order` : `it was ${['first', 'second', 'third'][i]} in the order, and the fight ended first`;
  }
  // What a new trait did. Shares are worked back from the totals, so they say "about".
  const hits = rep.fight.events.filter((e) => e.t === 'hits');
  function traitDid(f, t) {
    const share = (n, x) => Math.round((n * x) / (1 + x)), T = C.TRAITS[t];
    const dodged = hits.filter((e) => e.by !== f.unit).flatMap((e) => e.hits).filter((h) => h.to === f.unit && h.kind === 'dodge').length;
    const crits = hits.filter((e) => e.by === f.unit).flatMap((e) => e.hits).filter((h) => h.crit).length;
    const gift = Object.keys(f.uses).filter((k) => AB[k]?.gift).reduce((a, k) => a + (f.dealt[k] ?? 0) + (f.healed[k] ?? 0), 0);
    const what = t === 'tactician' ? (f.bonded ? `about ${share(f.damage, data.real.traits.tactician)} of their damage` : 'no bonded ally in the squad, so it did nothing')
      : t === 'swift' || t === 'untouched' ? dodged ? `they dodged ${dodged} ${dodged === 1 ? 'hit' : 'hits'}` : 'no dodges this fight' : t === 'keeneye' ? `they landed ${crits} ${crits === 1 ? 'crit' : 'crits'}`
        : t === 'gifttouched' ? `about ${share(gift, data.real.traits.gifttouched)} of what their gift action did` : '';
    return `<b>${esc(T.name)}</b> ${esc(T.text)}${what ? `: ${what}` : ''}`;
  }
  // What a signature did, from the fight's own count (tally.perks): only the ones that did something are named.
  const DID = { hardy: (n) => `${n} damage shrugged off`, warm: (n) => `${n} healed`, bloodthirsty: (n) => `${n} healed`, dawn: (n) => `${n} healed`, winter: (n) => `Shields of ${n} in all`, livingflame: (n) => `${n} damage and healing`, steadfast: (n) => `made ${n} ${n === 1 ? 'Reaction' : 'Reactions'} fire that would not have`, executioner: (n) => `${n} extra ${n === 1 ? 'action' : 'actions'}`, rimed: (n) => `slowed ${n} ${n === 1 ? 'enemy' : 'enemies'}`,
    eager: (n) => `${n} more from their opening action`, merciful: (n) => `healed ${n} by hitting`, venomous: (n) => `${n} damage from poison`, concussive: (n) => `took ${n} Regular ${n === 1 ? 'point' : 'points'}`, commanding: (n) => `${n} more damage from the others`, bastion: (n) => `${n} damage shrugged off`,
    ...Object.fromEntries(['precise', 'relentless', 'provoked', 'ascendant'].map((k) => [k, (n) => `grew ${n}% stronger during the fight`])) };
  // The same for equipment. Pieces that only change a number are worked out from the hits.
  const on = (f) => hits.flatMap((e) => (e.by === f.unit ? [] : e.hits)).filter((h) => h.to === f.unit && h.kind === 'hit'), many = (n, w) => `${n} ${w}${n === 1 ? '' : 's'}`;
  const by = (g) => (g.heirloom && !rep.heirlooms.includes(g.n) ? 1 + data.real.economy.heirloom : 1);
  const NOTHING = { vial: 'not needed: never below half Health, or downed at once', axe: 'no hit on anyone below half Health', scope: 'none of their attacks landed on the back row', phoenix: 'not needed', crown: 'no Reaction fired because of it', glove: 'no Reaction of theirs did damage', plate: 'nothing hit them', crest: 'nothing hit them', brand: 'nobody burned', venom: 'nobody was poisoned' };
  const GEAR_DID = {
    vial: (n) => (n ? `healed ${n}` : ''), phoenix: (n) => (n ? 'brought them back, and burned up' : ''), brand: (n) => (n ? `${n} damage from burning` : ''), venom: (n) => (n ? `${n} damage from poison` : ''),
    boots: (n, f) => { const e = rep.fight.events.find((x) => x.t === 'turn'), at = (e?.order ?? []).indexOf(f.unit) + 1; return at ? `acted ${at === 1 ? 'first' : `${at}${['', '', 'nd', 'rd'][at] ?? 'th'}`} of ${e.order.length}` : ''; },
    crown: (n) => (n ? `made ${many(n, 'Reaction')} fire that would not have` : ''),
    fang: (n, f) => { const c = hits.filter((e) => e.by === f.unit).flatMap((e) => e.hits).filter((h) => h.crit).length; return c ? `${many(c, 'crit')}, healed ${n}` : 'no crits this fight'; },
    whetstone: (n, f) => { const c = hits.filter((e) => e.by === f.unit).flatMap((e) => e.hits).filter((h) => h.crit).length; return c ? `they landed ${many(c, 'crit')}` : 'no crits this fight'; },
    plate: (n, f, g) => { const a = rep.fight.units.find((u) => u.id === f.unit).base.armor, x = Math.round(on(f).reduce((q, h) => q + (h.amount * data.combat.gear.plate.stats.armor * by(g)) / (100 - a), 0)); return x ? `about ${x} damage kept off` : ''; },
    crest: (n, f, g) => { const x = Math.min(data.combat.gear.crest.guard * by(g), on(f).reduce((q, h) => q + (h.soak ?? 0), 0)); return x ? `its Shield took ${Math.round(x)} damage` : ''; },
    focus: (n, f, g) => { const x = Object.keys(f.uses).filter((k) => AB[k]?.gift).reduce((q, k) => q + (f.dealt[k] ?? 0) + (f.healed[k] ?? 0), 0), G = data.combat.gear.focus.stats.gift * by(g); return x ? `about ${Math.round((x * G) / (1 + G))} of what their gift actions did` : 'no gift action this fight'; },
  };
  const added = (f, id) => { const n = Math.round(f.perks?.[id] ?? 0); return n > 0 ? (DID[id] ?? ((x) => `${x} more damage`))(n) : ''; };
  const lines = (f) => {
    const out = [];
    for (const g of signsOf(data, person(s, f.id))) if (added(f, g.id)) out.push(`<span class="sign-c ${g.rare}">${esc(g.name)}</span> ${added(f, g.id)}`);
    for (const g of rep.gear?.[f.id] ?? []) { const n = Math.round(f.perks?.[g.id] ?? 0), G = data.combat.gear[g.id]; const twin = !n && G.fight && signsOf(data, person(s, f.id)).find((x) => Object.keys(G.fight).some((k) => x.fight?.[k])); const w = twin ? `is counted together with ${esc(twin.name)}` : (GEAR_DID[g.id] ? GEAR_DID[g.id](n, f, g) : n > 0 ? `${n} more damage` : '') || NOTHING[g.id] || 'made no difference this fight'; out.push(`<span class="sign-c ${G.rarity}">${esc(G.name)}</span> ${w}`); if (rep.heirlooms.includes(g.n)) out.push(`<span class="sign-c epic">${esc(G.name)}</span> is an Heirloom now, carried by a second generation: 10% stronger for good`); }
    for (const [k, n] of Object.entries(f.uses)) if (AB[k]?.type === 'bond') out.push(`<b>${esc(AB[k].name)}</b> (bond) ${did(f, k)}`);
    for (const t of newTraits[f.id] ?? []) out.push(`<span class="tag su-new">New</span> ${traitDid(f, t)}`);
    for (const k of news[f.id] ?? []) if (f.uses[k] || !(person(s, f.id).waited?.[k] > 2)) out.push(`<span class="tag su-new">New</span> <b>${esc(AB[k].name)}</b> ${f.uses[k] ? did(f, k) : `did not fire: ${whyNot(f, k)}`}`);
    const turned = {};
    for (const t of f.turned) (turned[`${t.k}|${t.did}`] ??= []).push(t.name);
    for (const [key, who] of Object.entries(turned)) {
      if (key.endsWith('|killed') && (news[f.id] ?? []).includes(key.split('|')[0])) continue; // its own line has said so
      const [k, did] = key.split('|'), names = [...new Set(who.map((n) => n.replace(/^Red /, 'the enemy ').replace(/^The /, 'the ')))].join(' and ');
      out.push(did === 'killed' ? `<b>${esc(AB[k].name)}</b> killed ${esc(names)}` : did === 'saved' && k === 'resurrection' ? `<b>${esc(AB[k].name)}</b> brought ${esc(names)} back` : did === 'saved' && k === 'protector' ? `<b>${esc(AB[k].name)}</b> stepped in front of a killing blow meant for ${esc(names)}` : did === 'saved' && !AB[k].healing ? `<b>${esc(AB[k].name)}</b> kept ${esc(names)} standing` : did === 'saved' ? `<b>${esc(AB[k].name)}</b> healed ${esc(names)} back from the edge` : `<b>${esc(AB[k].name)}</b> kept them alive${who.length > 1 ? ` ${times(who.length)}` : ''}`);
    }
    const bySaves = f.saves - f.turned.filter((t) => t.did === 'saved').length;
    if (bySaves > 0) out.push(`Healed an ally back from the edge${bySaves > 1 ? ` ${times(bySaves)}` : ''}`);
    if (f.bossKill) out.push('Landed the killing blow on the boss');
    if (f.avenged) out.push('Avenged a fallen friend');
    if (f.lastStanding) out.push('The last one standing');
    if (f.untouched) out.push('Took no damage');
    return out;
  };
  // when a trait earned here is offered: their next growth moment
  const over = s.over || (rep.boss && year === s.years), stops = (f) => Object.values(f.stopped ?? {}).reduce((a, n) => a + n, 0);
  // why it was lost, from the fight itself: who fell first and to what, and how the reactions went
  const why = () => {
    const F = firstFall(rep), sum = (o) => Object.values(o ?? {}).reduce((a, n) => a + n, 0); if (!F) return '';
    const by = rep.fight.units.find((u) => u.id === F.by), first = rep.fighters.find((f) => f.unit === F.unit), what = F.k === 'burn' ? ', burning' : F.k === 'poison' ? ', poisoned' : by ? `, to ${by.boss ? 'the boss' : `the enemy ${esc(by.name.replace(/^Red /, ''))}`}'s ${esc(AB[F.k].name)}` : '';
    const fired = rep.fighters.reduce((a, f) => a + f.reactions.reduce((b, [, n]) => b + n, 0), 0), missed = rep.fighters.reduce((a, f) => a + sum(f.missed) + sum(f.denied), 0);
    return `<b>${esc(first.name)}</b> fell first, on turn ${F.turn}${F.round > 1 ? ` of round ${F.round}` : ''}${what}. ${fired} of your ${fired + missed} chances to react came off.`;
  };
  const whenOf = (p, t) => { let y = Math.ceil((p.age + 1) / 4) * 4 - p.age; if (p.age + y === 32) y += 4; // the Mastery card at 32 has its own list
    return over || p.role !== 'fighter' || p.traits.includes(t) ? '' : year + y > s.years ? '. Too late to learn it now' : `. Offered ${y === 1 ? 'next year' : `in ${y} years`}`; };
  const row = (f) => {
    const p = person(s, f.id), l = lines(f);
    const got = (p.role === 'dead' || (f.downed && p.downs >= data.roster.deathOnDown) ? [] : earned[f.id] ?? []).filter((t) => t !== 'scarred').map((t) => `<span class="tag">${esc(C.TRAITS[t]?.name ?? t)}</span> ${esc(C.TRAITS[t]?.text ?? '')}${whenOf(p, t)}`).join('. ');
    const hurt = f.downed ? (p.role === 'dead' || p.downs >= data.roster.deathOnDown ? 'Killed: their third time down' : over || p.role === 'hired' ? 'Fell' : rep.medics ? `Fell, but the field medics have them back next year. Fall ${p.downs} of ${data.roster.deathOnDown}` : p.sword ? 'Fell' : `Injured: misses next year. Fall ${p.downs} of ${data.roster.deathOnDown}`) : '';
    return `<li><button class="rep-fighter${f.downed ? ' downed' : ''}" type="button" data-person="${esc(p.id)}">
      ${chip(C, p)}
      <span class="f-body">
        <span class="f-line"><b class="f-name">${esc(f.name)}</b> <span class="f-class">${esc(f.cls)}</span>${hurt ? ` · <span class="rep-down">${hurt}</span>` : ''}</span>
        <span class="f-line"><span class="rep-n">${f.kills}</span> ${f.kills === 1 ? 'kill' : 'kills'} · ${f.damage} damage${f.healing ? ` · ${f.healing} healed` : ''}${stops(f) ? ` · ${stops(f)} blocked` : ''}</span>
        ${f.downed && tooLate(f) ? `<span class="f-line f-soft">${esc(tooLate(f))}'s Resurrection was under way, but the fight ended first</span>` : ''}
        ${l.map((x) => `<span class="f-line f-soft">${x}</span>`).join('')}
        ${(earned[f.id] ?? []).includes('scarred') && !p.sword && p.downs < data.roster.deathOnDown && !over ? '<span class="f-line f-soft"><b>Scarred:</b> +2 Vigor for good</span>' : ''}
        ${got ? `<span class="f-line rep-earned">Earned: ${got}</span>` : ''}
      </span>
      <span class="rep-more" aria-hidden="true">›</span>
    </button></li>`;
  };
  // the figure on this page: whoever did the most (the battle's own results name the same one)
  const best = [...rep.fighters].sort((a, b) => impact(b) - impact(a))[0];
  const bestWords = [best.kills ? `${best.kills} ${best.kills === 1 ? 'kill' : 'kills'}` : '', best.damage ? `${best.damage} damage` : '', best.healing ? `${best.healing} healed` : '', stops(best) ? `${stops(best)} blocked` : ''].filter(Boolean).join(', ');
  const down = rep.fighters.some((f) => f.downed);
  root.innerHTML = `
  <section class="report" data-type="report" data-result="${rep.win ? 'won' : 'lost'}">
    <div class="rep-top">${astro()}${figure(C, person(s, best.id))}<header class="card-title"><h2>${rep.boss ? `Year ${year}, the boss fight` : `Year ${year}, after the fight`}</h2></header>
    <div class="result ${rep.win ? 'won' : 'lost'}">${rep.win ? 'Victory' : 'Defeat'}</div>
    <p class="v-best"><b>${esc(best.name)}</b> ${bestWords}</p></div>
    ${rep.win ? '' : `<p class="lineup-hint v-why">${why()}</p>`}
    <p class="lineup-hint">${[s.year === 1 ? 'Damage counts only the Health really taken.' : '', down && !over ? `${rep.medics ? 'Field medics: nobody misses next year.' : 'Anyone who falls and does not get up misses next year.'} The third fall is death.` : '', rep.vengeance ? `Vengeance: the whole squad dealt ${Math.round(rep.vengeance * 100)}% more damage.` : '', rep.gold ? `+${rep.gold} gold: you have ${s.gold} now.` : ''].filter(Boolean).join(' ')}</p>
    <ol class="rep-fighters">${rep.fighters.map(row).join('')}</ol>
    <div class="go-bar"><button id="continue" class="btn primary go" type="button">Continue</button></div>
  </section>`;
  root.querySelector('#continue').addEventListener('click', onContinue);
}

// The end of an era. After year 32 the whole campaign: every fight, and what became of everyone who fought. After the bosses before
// that (card: the sim's 'eraend' card) the same page about the family as it stands, and the way on.
export function renderEraEnd(root, { data, s, card = null, onAgain }) {
  const C = data.content, AB = data.combat.abilities, per = data.era.bossEvery, era = card ? card.era : eraCount(data), wins = s.metrics.wins, bosses = s.metrics.bosses, won = card ? card.win : !!s.metrics.boss, foe = data.real.bosses[era].name, beaten = bosses.filter(Boolean).length;
  const drilled = (p) => s.metrics.trained.filter((x) => x.id === p.id && x.action && x.kind === 'learn').map((x) => x.action);
  const known = (p) => [...new Set([...(s.metrics.unlocks[p.id] ?? []), ...drilled(p)])].filter((k) => k !== 'class').map((k) => AB[k].name + (p.honed?.includes(k) ? ' (mastered)' : '')).concat((p.honed ?? []).filter((k) => ![...(s.metrics.unlocks[p.id] ?? []), ...drilled(p)].includes(k)).map((k) => `${AB[k].name} (mastered)`));
  const words = { fighter: 'still fighting', elder: 'a mentor now', gone: 'left the roster', dead: 'died in battle', hired: 'a hired sword' };
  const all = s.people.filter((p) => p.discipline && !p.startElder && (!card || p.role === 'fighter')).sort((a, b) => b.deeds.kills + b.deeds.saves - a.deeds.kills - a.deeds.saves);
  const hero = won ? s.people.find((p) => p.id === s.bossSlain?.[era]) : null; // whoever felled the boss stands on the page
  const nth = (i) => (data.grid ? 2 * (i + 1) : i + 1); // the grid era fights every second year
  const row = (e) => { const w = wins.slice(e * per, (e + 1) * per); return w.length ? `<ol class="era-years"${eraCount(data) > 1 ? ` aria-label="The ${ERA_WORDS[e + 1]} era"` : ''}>${w.map((x, i) => `<li class="${x ? 'won' : 'lost'}"><b>${nth(i) === per ? 'Boss' : `Year ${e * per + nth(i)}`}</b><span>${x ? 'Won' : 'Lost'}</span></li>`).join('')}</ol>` : ''; };
  const now = wins.slice((era - 1) * per, era * per).filter(Boolean).length;
  // the children the era leaves behind: what the pairings and the childhood picks were for
  const kids = s.people.filter((p) => p.role === 'child').sort((a, b) => b.age - a.age);
  const kid = (p) => `<li><button class="rep-fighter" type="button" data-person="${esc(p.id)}">${chip(C, p)}<span class="f-body"><span class="f-line"><b class="f-name">${esc(p.name)}</b> ${p.age} <span class="f-class">${esc(C.HOUSES[p.house]?.name ?? '')}</span> ${signChips(data, p)}</span>
      <span class="f-line f-soft">${[p.revealed.gift ? `${p.genes.expressed.map((g) => C.DOMAINS[g].name).join(' and ')} gift` : 'Gift still asleep', ...shownStats(data, p).map((k) => `${C.STAT_NAMES[k]} ${statGrade(data, p, k)}`)].map(esc).join(' · ')}</span></span><span class="rep-more" aria-hidden="true">›</span></button></li>`;
  root.innerHTML = `
  <section class="report" data-type="over"${card ? ' data-mid' : ''} data-result="${won ? 'won' : 'lost'}">
    <div class="rep-top">${astro()}${all[0] ? figure(C, hero ?? all[0]) : ''}<header class="card-title"><h2>${card ? `The ${ERA_WORDS[era]} era ends` : data.grid ? 'The era ends' : 'The last era ends'}</h2></header>
    <div class="result ${won ? 'won' : 'lost'}">${won ? `${esc(foe)} is beaten` : `${esc(foe)} stands`}</div>
    <p class="lineup-hint">${hero ? `${esc(hero.name)} landed the killing blow. ` : ''}${card ? `${won ? 'Your family held.' : 'Your squad fell, but the family goes on.'} ${now} of ${per} fights won this era. ${eraCount(data) - era === 1 ? 'One boss is' : `${['', 'One', 'Two', 'Three'][eraCount(data) - era]} bosses are`} still to come.</p>
    <p class="lineup-hint">Old enemies return stronger. Everyone's falls are forgotten.` : `${data.grid ? '' : `${wins.length} years and ${beaten} of ${eraCount(data)} bosses beaten. `}${wins.filter(Boolean).length} of ${wins.length} fights won.`}</p>
    ${card ? row(era - 1) : `<div class="era-all">${Array.from({ length: eraCount(data) }, (_, e) => row(e)).join('')}</div>`}</div>
    <ol class="rep-fighters">${all.map((p) => `<li><button class="rep-fighter${p.role === 'dead' ? ' downed' : ''}" type="button" data-person="${esc(p.id)}">${chip(C, p)}<span class="f-body">
      <span class="f-line"><b class="f-name">${esc(p.name)}</b> ${p.age} <span class="f-class">${esc(C.DISCIPLINES[p.discipline].name)}</span> · ${p.sword ? 'a hired sword' : words[p.role]} ${signChips(data, p)}</span>
      <span class="f-line"><span class="rep-n">${p.deeds.kills}</span> ${p.deeds.kills === 1 ? 'kill' : 'kills'}${p.deeds.saves ? ` · ${p.deeds.saves} saved` : ''}${p.bosses ? ` · beat ${p.bosses} ${p.bosses === 1 ? 'boss' : 'bosses'}` : ''}${p.deeds.downs ? ` · downed ${times(p.deeds.downs)}` : ''} ${data.grid && p.lv ? ` · level ${p.lv}` : ''} · Rating ${rating(data, s, p).value ?? '?'}</span>
      ${p.gear?.length ? `<span class="f-line f-soft">Carries ${p.gear.map((g) => gearChip(data, g)).join(', ')}</span>` : ''}
      ${known(p).length ? `<span class="f-line f-soft">Learned ${known(p).map(esc).join(', ')}</span>` : ''}
      ${p.traits.filter((t) => C.TRAITS[t]?.deed).length ? `<span class="f-line rep-earned">${p.traits.filter((t) => C.TRAITS[t]?.deed).map((t) => `<span class="tag">${esc(C.TRAITS[t].name)}</span>`).join(' ')}</span>` : ''}
    </span><span class="rep-more" aria-hidden="true">›</span></button></li>`).join('')}${kids.length ? `<li class="rep-next">The next generation</li>${kids.map(kid).join('')}` : ''}</ol>
    <div class="go-bar"><button id="again" class="btn primary go" type="button">${card ? `On to the ${ERA_WORDS[era + 1]} era` : 'Play again'}</button></div>
  </section>`;
  root.querySelector('#again').addEventListener('click', onAgain);
}
