// The setup before a real fight (eight-year era): who fights (as many as the enemy has, 2 to 6), where they stand, and the order of
// each one's three Regular Actions. It opens as last year's squad stood, so a year only needs changes.
// Only reads the sim; the plan goes back in through onGo(plan). The rules it applies are kit.js's own.
import { esc, person, chip, rating, outWhy, downsNote, signHtml, signChip, reactChance, foeGrade, squadGrade, odds } from './shared.js';
import { lineupBlockers, squadProblem } from '../dynasty/sim.js';
import { bond, gifts } from '../dynasty/people.js';
import { actionHtml } from '../dynasty/action-text.js';
import { fromCompany, bondsIn, kinIn, isReaction, regulars, reactions, freePlace, openingPlan, worth, fighterStats, answersIt } from '../dynasty/kit.js';
import { gearHtml, gearTap, gearIcons, idleLine, closeGear } from './gear-view.js';
import { face, bossOf } from '../fight/art.js';
import { eraOf, isBossYear, ERA_WORDS } from '../dynasty/eras.js';
import { figure, nameplate, figureSrc } from '../vesper/stage.js';

const fmt = (b) => String(Math.round(b * 10) / 10);
const arrow = (up) => `<svg class="icon" viewBox="0 0 24 24" aria-hidden="true"><path d="${up ? 'M5 15l7-7 7 7' : 'M5 9l7 7 7-7'}"/></svg>`;

// What the screen opens with: last year's squad in last year's places, and the strongest who can fight
// standing in for anyone who cannot. notes: what is different from last year, in words.
export function openSetup(data, s, q) {
  closeGear();
  const strong = [...q.available].sort((a, b) => worth(data, person(s, b), s) - worth(data, person(s, a), s));
  const plan = openingPlan(data, s, q, () => []), ids = plan.map((u) => u.id), notes = [];
  const added = [];
  for (const id of strong) if (plan.length < q.size && !ids.includes(id) && !lineupBlockers(s, ids, id).length) {
    ids.push(id); added.push(id);
    const p = person(s, id), taken = plan.map((u) => u.at);
    plan.push({ id, at: p.at && !taken.includes(p.at) ? p.at : freePlace(data, p, taken), order: [...p.order], react: [...p.react] });
  }
  const names = (l) => l.map((id) => person(s, id).name).join(', ').replace(/, ([^,]*)$/, ' and $1');
  if (s.lastSquad) {
    const gone = s.lastSquad.filter((id) => !q.available.includes(id));
    const left = gone.map((id) => person(s, id)).filter((p) => p.role !== 'fighter').map((p) => `${p.name} ${p.role === 'dead' ? 'has died' : p.sword ? 'was hired for one year, and has left' : 'has stepped down'}.`); // the injured and the away have their own line (outs)
    if (left.length) notes.push(left.join(' '));
    if (gone.length) notes.push([added.length ? `${names(added)} ${added.length > 1 ? 'stand' : 'stands'} in for ${names(gone)}.` : ''].filter(Boolean).join(' '));
    const back = s.people.filter((p) => p.role === 'fighter' && q.available.includes(p.id) && !ids.includes(p.id) && s.year > 1 && p.sitOutYear === s.year - 1).sort((a, b) => worth(data, b, s) - worth(data, a, s));
    const say = (p) => `${p.name} (${rating(data, s, p).value ?? '?'})`, ex = (p) => lineupBlockers(s, ids, p.id).map((b) => b.id), free = back.filter((p) => !ex(p).length);
    if (free.length) notes.push(`${free.map(say).join(', ').replace(/, ([^,]*)$/, ' and $1')} can fight again. Tap them below, then a place, to bring them in.`);
    for (const p of back) if (ex(p).length) notes.push(`${say(p)} can fight again, but not in the same squad as ${names(ex(p))}.`);
  } else notes.push(`Your ${['no', 'one', 'two', 'three', 'four', 'five', 'six'][plan.length]} strongest, to start with. Change anyone.`);
  for (const u of plan) {
    const p = person(s, u.id), A = data.combat.abilities;
    if (p.swapped && p.fresh?.includes(p.swapped.in) && !p.tried?.includes(p.swapped.in) && u.order[A[p.swapped.in].slot ? 2 : 0] === p.swapped.in) notes.push(`${p.name} opens with the new ${A[p.swapped.in].name}, in ${A[p.swapped.out].name}'s place.`.replace('opens with', A[p.swapped.in].slot ? 'ends the round with' : 'opens with'));
  }
  const was = s.lastSquad ? s.sizes[s.year - 1] : null, N = ['no', 'one', 'two', 'three', 'four', 'five', 'six'];
  if (was && was !== q.size) notes.unshift(`${N[q.size].replace(/^./, (c) => c.toUpperCase())} fighters this year${was > q.size && plan.every((u) => s.lastSquad.includes(u.id)) ? `: your ${N[plan.length]} strongest from last year's squad stand ready` : ''}.`);
  if (plan.length < q.size) {
    const kept = q.available.filter((id) => !plan.some((u) => u.id === id)).map((id) => [id, lineupBlockers(s, plan.map((u) => u.id), id)[0]?.id]).find(([, b]) => b);
    notes.unshift(kept ? `Only ${N[plan.length]} can fight together, against ${N[q.size]}: ${person(s, kept[0]).name} and ${person(s, kept[1]).name} parted.` : `You have only ${N[plan.length]} who can fight, against ${N[q.size]}.`);
  }
  if (isBossYear(data, s.year + 1)) notes.push(s.boons.some((b) => b.id === 'medics') ? 'Next year is the boss.' : 'Next year is the boss. Anyone who falls now misses it.');
  if (s.allHurt === s.year) notes.push('Nobody is fit to fight, so the injured fight this year.');
  for (const b of s.boons) { const B = data.real.boons[b.id], more = b.left > 1 && s.year < s.years ? 'this fight and the next' : 'this fight'; if (b.id === 'vengeance') notes.push(`${B.name}: your squad deals ${Math.round(B.dmg * 100)}% more damage, ${more}.`); else if (b.id === 'medics' && s.year < s.years) notes.push(`${B.name}: nobody who falls misses a year, ${more}.`); }
  for (const p of s.people) if (p.role === 'hired') notes.push(`${p.name}, a hired ${data.content.DISCIPLINES[p.discipline].name} (Rating ${rating(data, s, p).value}), can fight for you this year only.`);
  return { plan, notes: notes.filter(Boolean), added, sel: { team: 'mine', id: plan[0]?.id ?? q.available[0] } };
}

// What this year's identity gives an enemy, in words.
const perkLines = (k = {}) => [k.plate && `Plate armor: weapon hits do ${k.plate}% less. Magic, gifts and hits that ignore Armor do not care`, k.crowd && `Takes ${k.crowd}% more from actions that hit several`, k.thick && `Takes ${k.thick}% less from actions that hit several`,
  k.brittle && `Takes ${k.brittle}% more from heavy hits`, k.flier && "Hunters' shots, and anything that cannot be dodged, always hit", k.react && `Reactions always fire, and hit ${k.reactDamage}% harder (counted below)`].filter(Boolean);
let weaving = null; // the one listener that redraws the bond lines
export function renderSetup(root, { data, s, q, ui, onGo, redraw, onGear }) {
  const C = data.content, AB = data.combat.abilities, foes = s.foes, P = data.pairing;
  const cls = (id) => C.DISCIPLINES[person(s, id).discipline].name;
  const at = (place) => ui.plan.find((u) => u.at === place);
  const mine = (id) => ui.plan.find((u) => u.id === id);
  const fighters = s.people.filter((x) => x.role === 'fighter' || x.role === 'hired');
  const bench = fighters.filter((f) => !mine(f.id)).sort((a, b) => q.available.includes(b.id) - q.available.includes(a.id) || worth(data, b, s) - worth(data, a, s));
  const newOnes = (p) => (p.fresh ?? []).filter((k) => !(p.waited?.[k] >= 2)); // after two fights without firing it is not news any more
  const isNew = (p) => newOnes(p).length + (p.freshTraits ?? []).length > 0, orderOf = (p) => ui.kept?.[p.id]?.order ?? p.order, reactOf = (p) => ui.kept?.[p.id]?.react ?? p.react;
  const CROSS = '<svg class="su-cross" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 3h6v6h6v6h-6v6H9v-6H3V9h6z"/></svg>'; // the injured mark
  const outs = fighters.map((f) => [f, outWhy(s, f)]).filter(([, w]) => w).sort((a, b) => b[1].hurt - a[1].hurt);
  const picking = ui.sel.team === 'mine' && !mine(ui.sel.id) && q.available.includes(ui.sel.id) ? ui.sel.id : null, full = ui.plan.length >= q.size; // someone from the bench is about to step in
  const fits = (place) => { const there = at(place); return (there || !full) && !lineupBlockers(s, ui.plan.filter((x) => x !== there).map((x) => x.id), picking).length; };
  const near = (p) => (data.roster.deathOnDown - p.downs <= 1 ? '<span class="su-near" title="One more and they die">Last chance</span>' : '');
  const pill = '<span class="tag su-new">New</span>';

  const mySlot = (place) => {
    const u = at(place), p = u && person(s, u.id), on = ui.sel.team === 'mine' && u && ui.sel.id === u.id;
    const mates = u ? ui.plan.filter((o) => o.id !== u.id) : [], gain = u ? fromCompany(data, p, s, mates.map((o) => person(s, o.id))).all : 0;
    return `<button class="su-slot mine${u ? '' : ' free'}${on ? ' sel' : ''}${picking ? (fits(place) ? ' can' : ' cannot') : ''}" type="button" data-at="${place}"${u ? ` style="--gift:${C.DOMAINS[gifts(p)[0]].hairColor}"` : ''} aria-label="${u ? `${esc(p.name)}, ${cls(u.id)}, age ${p.age}, Rating ${rating(data, s, p).value ?? 'unknown'}` : 'Empty'}, ${place[0] === 'F' ? 'front' : 'back'} row">${u ? `<img class="bust" src="${figureSrc(C, p)}" alt="" draggable="false">${gain ? `<span class="su-gain${mates.some((o) => wedded(u.id, o.id)) ? ' wed' : ''}" title="Damage from fighting beside those they are close to">+${pcOf(gain)}</span>` : ''}<b>${esc(p.name)}</b><i>${p.role === 'hired' ? 'Hired ' : ''}${cls(u.id)}, ${p.age}</i><span class="su-rate" title="Rating">${rating(data, s, p).value ?? '?'}</span>${isNew(p) ? pill : ''}${gearIcons(data, p)}${near(p)}` : `<em>${picking && full ? 'Squad full' : 'Empty'}</em>`}</button>`;
  };
  const foeSlot = (place) => {
    const j = foes.units.findIndex((u) => u.at === place), u = foes.units[j], on = ui.sel.team === 'foe' && u && ui.sel.id === j;
    if (!u) return `<span class="su-slot foe free" aria-hidden="true"></span>`;
    const src = face(u.boss ? bossOf(u.cls) : u.cls, 1);
    return `<button class="su-slot foe${on ? ' sel' : ''}${u.boss ? ' boss' : ''}" type="button" data-foe="${j}" aria-label="Enemy ${esc(u.name ?? data.combat.classes[u.cls].name)}">${src ? `<img src="${src}" alt="">` : ''}<b>${esc(u.name?.replace(/^The /, '') ?? data.combat.classes[u.cls].name)}</b></button>`;
  };
  // Who is close to whom: a line between every two in the squad whose bond is high, and what it gives them, named under the board
  // ("some sort of indicator showing when two characters with high bond are fielded together", Brian, 2026-12-23).
  // Marriages always show; close pairs too while they are few, and otherwise only those of the fighter who is open.
  const wedded = (a, b) => person(s, a).married && person(s, a).partner === b, close = (a, b) => (wedded(a, b) ? { a, b, wed: true } : bond(s, a, b) >= P.bondThreshold ? { a, b } : null);
  const links = ui.plan.flatMap((x, i) => ui.plan.slice(i + 1).map((y) => close(x.id, y.id))).filter(Boolean).sort((x, y) => !!y.wed - !!x.wed);
  const linkOn = (l) => ui.sel.team === 'mine' && (l.a === ui.sel.id || l.b === ui.sel.id), near2 = links.filter((l) => !l.wed), shownLinks = links.filter((l) => l.wed || near2.length <= 3 || linkOn(l));
  const nm = (id) => esc(person(s, id).name), pcOf = (x) => `${Math.round(100 * x)}%`;
  const HEART = '<svg class="su-heart" viewBox="0 0 24 24" aria-hidden="true"><path d="M12 20.5C5 15 3 11.500 3 8.500A4.600 4.600 0 0 1 12 7a4.600 4.600 0 0 1 9 1.500C21 11.500 19 15 12 20.500z"/></svg>', LINK = '<svg class="su-heart link" viewBox="0 0 24 24" aria-hidden="true"><path d="M9 8H7a4 4 0 0 0 0 8h2M15 8h2a4 4 0 0 1 0 8h-2M8.500 12h7"/></svg>';
  const listed = near2.length <= 3 ? near2 : near2.filter(linkOn);
  const linksHtml = links.length ? `<ul class="su-links">${links.filter((l) => l.wed).map((l) => `<li class="wed${linkOn(l) ? ' on' : ''}" data-link="${l.a}|${l.b}"><span>${HEART}<b>${nm(l.a)} and ${nm(l.b)}</b> are married</span></li>`).join('')}${near2.length ? `<li class="near" data-near="${near2.length}"><span>${LINK}<b>${near2.length} close ${near2.length === 1 ? 'pair' : 'pairs'}</b>${listed.length ? `: ${listed.map((l) => (near2.length <= 3 ? `${nm(l.a)} and ${nm(l.b)}` : nm(l.a === ui.sel.id ? l.b : l.a))).join(', ')}${near2.length <= 3 ? '' : ` with ${nm(ui.sel.id)}`}` : ''}</span></li>` : ''}</ul><p class="su-line su-hint">The + on a fighter is the damage they gain from who fights beside them: up to ${pcOf(P.bondBonusCap)} from bonds, and ${pcOf(P.marriedTogether)} more for a spouse${ui.plan.some((u) => person(s, u.id).traits.includes('tactician')) ? `, and ${pcOf(data.real.traits.tactician)} for a Tactician beside a close friend` : ''}.</p>` : '';
  const friends = (id) => ui.plan.map((u) => [u, close(id, u.id)]).filter(([, l]) => l).map(([u, l]) => `<span>${l.wed ? HEART : LINK}${nm(u.id)}</span>`).join('');
  const board = `<div class="su-board"><span class="su-row">Back row</span><span class="su-row">Front row</span><span class="su-row foe">Front row</span><span class="su-row foe">Back row</span>
    ${[1, 2, 3].map((l) => mySlot(`B${l}`) + mySlot(`F${l}`) + foeSlot(`F${l}`) + foeSlot(`B${l}`)).join('')}<svg class="su-web" aria-hidden="true"></svg></div>${linksHtml}`;

  const about = (k, who, extra = '', boss = false) => `<div class="su-act"><b>${esc(AB[k].name)}</b>${extra}<span>${actionHtml(data, k, who, boss)}</span></div>`;
  // Up to three Reactions stand ready; one tap swaps a spare one in.
  function reactHtml(p, u, own, tag) {
    const max = data.real.reactSlots, ready = u ? u.react : reactOf(p), spare = reactions(data, p).filter((k) => !ready.includes(k)), chance = reactChance(data, p);
    return `<div class="reveal-label">Reactions: they fire by themselves</div><p class="su-line su-hint">${spare.length ? `Up to ${max} stand ready. ` : ''}When its moment comes, each fires ${chance}% of the time, at most once a round.${[...ready, ...spare].some((k) => p.honed?.includes(k)) ? ` A mastered one: ${reactChance(data, p, p.honed.find((k) => isReaction(data, k)))}%.` : ''}</p>
      ${ready.map((k) => `<div class="su-spare su-ready">${about(k, own, tag(k))}${u && spare.length ? `<button class="btn su-btn" type="button" data-rest="${k}"><span>Rest it</span></button>` : ''}</div>`).join('')}${ready.length ? '' : '<p class="su-line">None ready.</p>'}
      ${spare.length ? `<div class="reveal-label">Reactions resting</div>${spare.map((k) => `<div class="su-spare">${about(k, own, tag(k))}${u ? `<button class="btn su-btn" type="button" data-ready="${k}"><span>Use it${ready.length >= max ? `<small>replaces ${esc(AB[ready.at(-1)].name)}</small>` : ''}</span></button>` : ''}</div>`).join('')}` : ''}`;
  }
  // The bond reactions this squad brings, and the ones of the fighter who is open.
  const BD = data.combat.bonds, kin = bondsIn(s, ui.plan.map((x) => person(s, x.id)));
  const kinText = (l) => esc(BD[l.k].text).replace('{a}', `<b>${esc(person(s, l.a).name)}</b>`).replace('{b}', `<b>${esc(person(s, l.b).name)}</b>`).replace('{n}', l.k === 'student' ? data.combat.rules.studentPower : data.combat.rules.rivalCrit);
  const kinLi = (l) => `<li class="kin${ui.sel.team === 'mine' && (l.a === ui.sel.id || l.b === ui.sel.id) ? ' on' : ''}" data-kin="${l.k}"><b class="kin-n">${esc(BD[l.k].name)}</b> <i>${['vow', 'sibling', 'rival'].includes(l.k) ? `${esc(person(s, l.a).name)} and ${esc(person(s, l.b).name)}, ${BD[l.k].pair}` : BD[l.k].pair}</i> <span>${kinText(l)}</span></li>`;
  const kinHtml = kin.length ? `<div class="su-kin"><p class="su-line"><b>Bond reactions</b>: they always fire, once a round</p><ul>${kin.map(kinLi).join('')}</ul></div>` : '';
  const bondHtml = (p) => { const l = kin.filter((x) => x.a === p.id || x.b === p.id); return l.length ? `<div class="reveal-label">Bond reactions: always fire, once a round</div><ul class="su-kin-own">${l.map(kinLi).join('')}</ul>` : ''; };
  // Someone on the bench who would bring one.
  const kinWith = (p) => bondsIn(s, [...ui.plan.map((x) => person(s, x.id)), p]).filter((l) => l.a === p.id || l.b === p.id).map((l) => `${BD[l.k].name} with ${person(s, l.a === p.id ? l.b : l.a).name}`);
  const takes = (u, k) => (AB[k].slot || !AB[u.order[2]].slot ? 2 : 1); // the place in the order that "Use it" fills
  function editor() {
    if (ui.sel.team === 'foe') {
      const u = foes.units[ui.sel.id], c = data.combat.classes[u.cls], st = { ...c, ...u.stats, reactDamage: (u.perk?.reactDamage ?? 0) + (u.signs ?? []).reduce((a, x) => a + (data.combat.signs[x].fight?.reactDamage ?? 0), 0), opener: u.signs?.includes('eager') ? data.combat.signs.eager.fight.opener : 0 };
      return `<div class="reveal-label">${u.boss ? 'The boss' : 'Enemy'}</div><h3 class="su-name">${esc(u.name ?? c.name)}</h3><p class="su-line">Health ${Math.round(st.health)} · Agility ${st.agility}${st.dodge ? ` · Dodge ${st.dodge}%` : ''}${u.boss ? ' · towers over everyone here' : ''}</p>${perkLines(u.perk).map((t) => `<p class="su-line su-perk">${esc(t)}</p>`).join('')}${(u.signs ?? []).map((id) => `<p class="su-line su-perk">${signChip(data, id)} ${esc(data.combat.signs[id].text)}</p>`).join('')}
        <div class="reveal-label">Regular Actions, in order</div><ol class="su-order">${u.order.map((k, i) => `<li><span class="su-n"><span>${i + 1}</span></span>${about(k, { ...st, slot: i }, '', u.boss)}</li>`).join('')}</ol>
        <div class="reveal-label">Reactions</div>${u.reactions.map((k) => about(k, st, '', u.boss)).join('') || '<p class="su-line">Knows none.</p>'}`;
    }
    const p = person(s, ui.sel.id); if (!p) return '<p>Tap a fighter.</p>';
    const u = mine(p.id), own = fighterStats(data, p, s, u ? ui.plan.map((x) => person(s, x.id)) : []), out = !q.available.includes(p.id), blockers = u || out ? [] : lineupBlockers(s, ui.plan.map((x) => x.id), p.id);
    const fresh = newOnes(p), tag = (k) => (p.honed?.includes(k) ? ` <span class="tag su-honed">Mastered${isReaction(data, k) ? `: fires ${reactChance(data, p, k)}%` : ''}</span>` : '') + (fresh.includes(k) ? (AB[k].gift && p.mastery === 'signature' ? ' <span class="tag su-new">New: 50% stronger</span>' : `${AB[k].gift ? ' <span class="tag su-gift">Gift</span>' : ''} ${pill}`) : AB[k].gift ? ' <span class="tag su-gift">Gift</span>' : '');
    const order = u ? u.order : orderOf(p), spare = regulars(data, p).filter((k) => !order.includes(k));
    const bonds = u ? ui.plan.filter((x) => x.id !== p.id).map((x) => [person(s, x.id), bond(s, p.id, x.id)]).filter(([, v]) => v > 0).sort((a, b) => b[1] - a[1]) : [];
    const wed = p.married && u && mine(p.partner) ? person(s, p.partner) : null;
    const gone = out ? outWhy(s, p) : null, ex = blockers.map((b) => person(s, b.id).name).join(' and ');
    const why = out ? `Cannot fight this year: ${gone?.text ?? 'away'}.${gone?.hurt ? ' Back next year.' : ''}` : blockers.length ? `${p.name} and ${ex} parted, and cannot be in the same squad ${Math.max(...blockers.map((b) => b.until)) >= s.years ? 'again' : `until year ${Math.max(...blockers.map((b) => b.until)) + 1}`}. ${blockers.length > 1 ? `Leave ${ex} out first.` : `${p.name} can take ${ex}'s place.`}` : '', risk = downsNote(data, p);
    return `<div class="su-hero" style="--gift:${C.DOMAINS[gifts(p)[0]].hairColor}">${figure(C, p)}${nameplate(p, [cls(p.id), `Age ${p.age}`, gifts(p).map((g) => C.DOMAINS[g].name).join(' and '), `Rating ${rating(data, s, p).value ?? '?'}`])}
        ${u ? `<span class="su-tools"><button class="btn su-btn" id="su-move" type="button" aria-pressed="${!!ui.moving}">${ui.moving ? 'Cancel' : 'Move'}</button><button class="btn su-btn" id="su-out" type="button">Leave out</button></span>` : ''}</div>
      ${signHtml(data, p)}${gearHtml(data, s, p, { stores: true })}<p class="su-line su-own">Health ${own.health} · Armor ${own.armor} · Agility ${own.agility} (the highest acts first)</p>${risk ? `<p class="v-hurt">${CROSS}${esc(risk)}</p>` : ''}${why ? `<p class="f-why">${esc(why)}</p>` : !u ? `<p class="su-line">${ui.plan.length < q.size ? 'Tap an empty place to add them.' : 'Tap a place on your side: they take it from whoever stands there.'}</p>` : ''}
      <div class="reveal-label">Regular Actions, in order: one each turn, three a round</div><p class="su-line su-hint">Damage is before the target's Armor${u && bonds.length ? ', with their bonds counted in' : ''}. ${own.crit}% of hits crit, for ${Math.round((data.combat.rules.critDamage + (own.critDamage ?? 0) - 1) * 100)}% more.</p>
      <ol class="su-order">${order.map((k, i) => { const lock = AB[k].slot, up = u && !lock && i > 0, down = u && !lock && i < 2 && !AB[order[i + 1]].slot;
        return `<li><span class="su-n"><span>${i + 1}</span></span>${about(k, { ...own, slot: i }, tag(k))}${lock ? '<em>Always 3rd</em>' : u ? `<button class="btn su-ico" id="su-up-${i}" type="button" ${up ? '' : 'disabled'} aria-label="${esc(AB[k].name)} earlier">${arrow(true)}</button><button class="btn su-ico" id="su-down-${i}" type="button" ${down ? '' : 'disabled'} aria-label="${esc(AB[k].name)} later">${arrow(false)}</button>` : ''}</li>`; }).join('')}</ol>
      ${spare.length ? `<div class="reveal-label">Knows, but not using</div>${spare.map((k) => `<div class="su-spare">${about(k, own, tag(k))}${u ? `<button class="btn su-btn" type="button" data-use="${k}"><span>Use it<small>replaces ${esc(AB[u.order[takes(u, k)]].name)}</small></span></button>` : ''}</div>`).join('')}` : ''}
      ${reactHtml(p, u, own, tag)}
      ${u ? bondHtml(p) : ''}${p.mastery ? `<div class="reveal-label">Mastery</div><p class="su-line su-traits"><b>${esc(C.MASTERIES[p.mastery].name)}</b> ${esc(C.MASTERIES[p.mastery].text)}</p>` : ''}${p.traits.length ? `<div class="reveal-label">Traits</div><p class="su-line su-traits">${p.traits.map((t) => `<b>${esc(C.TRAITS[t].name)}</b>${(p.freshTraits ?? []).includes(t) ? ` ${pill}` : ''} ${esc(C.TRAITS[t].text)}`).join('<br>')}</p>` : ''}
      ${bonds.length ? `<p class="su-line">Bonds in this squad: ${bonds.map(([o, v]) => `${esc(o.name)} ${fmt(v)}`).join(', ')}. ${(() => { const g = fromCompany(data, p, s, ui.plan.map((x) => person(s, x.id))), parts = [`${pcOf(g.bonds)} from bonds${g.most ? ' (the most bonds give)' : ''}`, g.spouse && `${pcOf(g.spouse)} from fighting with ${esc(wed.name)}, their spouse`, g.tactician && `${pcOf(g.tactician)} as a Tactician beside a close friend`].filter(Boolean); return `They hit ${pcOf(g.all)} harder: ${parts.join(', ')}.`; })()}</p>` : ''}`;
  }

  const answers = foes.id ? ui.plan.filter((u) => answersIt(data, foes.id, { ...person(s, u.id), order: u.order, react: u.react })).map((u) => person(s, u.id).name) : [];
  const idle = idleLine(data, s, outs.map(([p]) => p));
  const said = [...ui.notes, idle].filter(Boolean).filter((n) => !/ stands? in for /.test(n) || ui.added.every(mine)).filter((n) => !/ with the new /.test(n) || ui.plan.some((u) => n.startsWith(`${person(s, u.id).name} `))); // no longer true once one of them is left out
  const problem = squadProblem(data, s, q, ui.plan);
  root.innerHTML = `
  <section class="setup" data-type="lineup">
    <header class="ribbon card-title"><h2>${foes.boss ? `The boss of the ${ERA_WORDS[eraOf(data, s.year)]} era` : 'The squad'}</h2></header>
    ${outs.length ? `<div class="su-outs"><b>Cannot fight this year</b>${outs.map(([p, w]) => `<span class="${w.hurt ? 'hurt' : 'away'}">${w.hurt ? CROSS : ''}${esc(p.name)}, ${esc(w.text)}</span>`).join('')}</div>` : ''}
    ${said.length ? `<div class="su-notes">${said.map((n) => `<p>${esc(n)}</p>`).join('')}</div>` : ''}
    <div class="su-main">
      <div class="su-field reveal"><div class="su-heads"><b>Your squad</b><i class="su-size">${ui.plan.length} against ${foes.units.length}</i><b class="foe">${esc(foes.name)}</b></div>
        <div class="su-grade" data-foe="${foeGrade(data, s.year)}"><span><b>${squadGrade(data, s, ui.plan.map((u) => person(s, u.id)), q.size)}</b><i>your average${ui.plan.length < q.size ? `, ${q.size - ui.plan.length} short` : ''}</i></span><em>${esc(odds(data, s, ui.plan.map((u) => person(s, u.id)), q.size))}</em><span class="foe"><i>their grade</i><b>${foeGrade(data, s.year)}</b></span></div>
        <p class="su-line su-idea"><b>${esc(foes.name)}.</b> ${esc(foes.idea)}${foes.signs?.length ? ` <span class="su-back">They come back stronger: every one of them is ${foes.signs.map((id) => `${signChip(data, id)} (${esc(data.combat.signs[id].text.replace(/^\+3 \w+\. /, '').replace(/^./, (c) => c.toLowerCase()))})`).join(' and ')}</span>` : ''}${answers.length ? ` <span class="su-answers">In your squad, ${esc(answers.join(', ').replace(/, ([^,]*)$/, ' and $1'))} ${answers.length > 1 ? 'bring' : 'brings'} an answer.</span>` : foes.id ? ' <span class="su-answers none">Nobody in your squad has an answer to them.</span>' : ''}</p>${board}${kinHtml}
        <p class="su-line su-sum">Total Health: <b>${ui.plan.reduce((n, u) => n + fighterStats(data, person(s, u.id), s).health, 0)}</b> against <b class="foe">${foes.units.reduce((n, u) => n + Math.round((u.stats?.health ?? data.combat.classes[u.cls].health)), 0)}</b></p>
        <p class="su-line" role="status">${ui.msg ? `<b class="su-msg">${esc(ui.msg)}</b> ` : ui.moving ? '<b class="su-go">Tap the place they should stand. Anyone there swaps with them.</b> ' : picking ? `<b class="su-go">Tap a lit place to put ${esc(person(s, picking).name)} there.</b> ` : s.year === 1 ? 'Drag a fighter to move or swap them. ' : ''} Enemies pick the front row more often.${s.year === 1 ? ' <b>Anyone who falls misses next year. A third fall is death.</b>' : ''} Tap an enemy to see what it does.</p></div>
      <div class="su-edit reveal">${editor()}</div>
      <div class="su-bench"><div class="ribbon pick-label"><span>Not fighting: tap one, then a place</span></div><ol class="roster">${bench.map((f) => { const out = !q.available.includes(f.id), on = ui.sel.team === 'mine' && ui.sel.id === f.id, bl = out ? [] : lineupBlockers(s, ui.plan.map((x) => x.id), f.id);
        return `<li><button class="fighter${on ? ' on' : ''}${out ? ' out' : ''}" type="button" data-bench="${f.id}"><span class="su-chip">${chip(C, f)}${out && outWhy(s, f)?.hurt ? CROSS : ''}</span><span class="f-body"><span class="f-line"><b class="f-name">${esc(f.name)}</b> ${f.age} <span class="f-class">${f.role === 'hired' ? 'Hired ' : ''}${cls(f.id)}</span>${gearIcons(data, f)}${isNew(f) ? ` ${pill}` : ''}</span><span class="f-line f-soft">${out ? `<b class="su-tag${outWhy(s, f)?.hurt ? ' hurt' : ''}">${outWhy(s, f)?.hurt ? 'Injured: out this fight' : `Out: ${esc(outWhy(s, f)?.text ?? 'away')}`}</b>` : `Rating <b class="f-rating">${rating(data, s, f).value ?? '?'}</b>${bl.length ? ` · not beside ${bl.map((b) => esc(person(s, b.id).name)).join(', ')}` : ''}${near(f)}${friends(f.id) ? `<span class="su-friend">${friends(f.id)}</span>` : ''}${kinWith(f).length ? `<span class="su-kinw">${esc(kinWith(f).join(', '))}</span>` : ''}`}</span></span></button></li>`; }).join('') || '<li class="su-line">Everyone is fighting.</li>'}</ol></div>
    </div>
    <div class="go-bar"><button id="to-battle" class="btn primary go" type="button"${problem ? ' disabled' : ''}>Fight with ${ui.plan.length} of ${q.size}</button></div>
  </section>`;

  // The lines are drawn from where the places really are, so they fit any screen.
  const web = root.querySelector('.su-web'), box = root.querySelector('.su-board');
  const weave = () => {
    const at = (id) => { const e = box.querySelector(`[data-at="${mine(id).at}"]`); return { x: e.offsetLeft + e.offsetWidth / 2, y: e.offsetTop + e.offsetHeight / 2, w: e.offsetWidth / 2, h: e.offsetHeight / 2 }; };
    // from the edge of one place to the edge of the other, so no line crosses either face
    const edge = (p, q, far) => { if (far) return [p.x - p.w + 8, p.y]; const dx = q.x - p.x, dy = q.y - p.y, k = Math.min(dx ? (p.w - 5) / Math.abs(dx) : 9, dy ? (p.h - 5) / Math.abs(dy) : 9); return [p.x + dx * k, p.y + dy * k]; };
    web.setAttribute('viewBox', `0 0 ${box.offsetWidth} ${box.offsetHeight}`);
    web.innerHTML = [...shownLinks].reverse().map((l) => { // marriages last, so a heart is never covered
      const p = at(l.a), q = at(l.b), far = Math.abs(p.x - q.x) < 4 && Math.abs(p.y - q.y) > p.h * 3, [x1, y1] = edge(p, q, far), [x2, y2] = edge(q, p, far), cx = far ? x1 - 14 : (x1 + x2) / 2, cy = (y1 + y2) / 2, bx = (x1 + 2 * cx + x2) / 4;
      return `<g class="${l.wed ? 'wed' : ''}${linkOn(l) ? ' on' : ''}${!far && Math.abs(p.y - q.y) > p.h * 3 ? ' long' : ''}"><path d="M${x1} ${y1}Q${cx} ${cy} ${x2} ${y2}"/>${far && !l.wed ? '' : `<g transform="translate(${bx} ${cy})"><circle r="${l.wed ? 12 : 8}"/>${l.wed ? '<path class="mark" d="M0 6C-5 2-6 0-6-2A3 3 0 0 1 0-3.500 3 3 0 0 1 6-2C6 0 5 2 0 6z"/>' : '<path class="mark bar" d="M-4 0H4M0-4V4"/>'}</g>`}</g>`;
    }).join('');
  };
  weave(); if (weaving) removeEventListener('resize', weaving); addEventListener('resize', weaving = () => { if (box.isConnected) weave(); });

  if (ui.look && matchMedia('(max-width: 899px)').matches) {
    const el = root.querySelector(ui.look);
    window.scrollBy(0, el.getBoundingClientRect().top - (ui.look === '.su-edit' ? innerHeight * 0.36 : 96));
  }
  ui.look = null;

  // ---- changes. Every one goes through here, and the screen is drawn again from the plan.
  const select = (team, id, msg = null) => { ui.moving = false; ui.msg = msg; ui.sel = { team, id }; redraw(); };
  const show = (team, id) => { ui.look = team === 'mine' && !mine(id) && q.available.includes(id) ? '.su-board' : '.su-edit'; select(team, id); }; // on a phone the details are under the board: bring them into view
  const keep = (x) => { (ui.kept ??= {})[x.id] = { order: x.order, react: x.react }; }; // an order the player set survives being left out
  function moveTo(id, place) { // someone in the squad moves (swapping), someone from the bench steps in (taking the place)
    const u = mine(id), there = at(place);
    if (u) { if (there === u) return show('mine', id); if (there) there.at = u.at; u.at = place; }
    else {
      if (!q.available.includes(id)) return select('mine', id);
      const rest = ui.plan.filter((x) => x !== there);
      const bl = lineupBlockers(s, rest.map((x) => x.id), id), me = person(s, id).name;
      if (bl.length) { const ex = bl.map((b) => person(s, b.id).name).join(' and '); return select('mine', id, `${me} and ${ex} parted and cannot be in the same squad. ${bl.length > 1 ? '' : `Put ${me} in ${ex}'s place, or `}${bl.length > 1 ? 'Leave' : 'leave'} ${ex} out first.`); }
      if (!there && ui.plan.length >= q.size) return select('mine', id, `${q.size} are already fighting. Put ${me} in someone's place, or leave someone out first.`);
      ui.plan = [...rest, { id, at: place, order: [...orderOf(person(s, id))], react: [...reactOf(person(s, id))] }]; if (there) keep(there);
    }
    select('mine', id);
  }
  const reordered = (id) => { ui.notes = ui.notes.filter((n) => !n.startsWith(`${person(s, id).name} opens with`) && !n.startsWith(`${person(s, id).name} ends the round`)); }; // the player has changed it: the note would be untrue
  const leave = (id) => { const u = mine(id); ui.moving = false; ui.msg = null; keep(u); ui.plan = ui.plan.filter((x) => x !== u); ui.sel = { team: 'mine', id }; redraw(); };
  let dropped = false;
  root.querySelector('.setup').addEventListener('dragstart', (e) => e.preventDefault()); // or the browser drags the portrait's picture instead of the fighter
  root.querySelector('.setup').addEventListener('click', (e) => {
    const b = e.target.closest('button'); if (!b || b.disabled || dropped) return;
    const u = ui.sel.team === 'mine' ? mine(ui.sel.id) : null;
    if (gearTap(b, { s, who: ui.sel.id, redraw, moved: () => { onGear?.(); redraw(); } })) { if (b.dataset.gslot !== undefined) root.querySelector('.g-own > .g-list')?.scrollIntoView({ block: 'center' }); return; }
    if (b.dataset.at) {
      const there = at(b.dataset.at), benched = ui.sel.team === 'mine' && !u && q.available.includes(ui.sel.id);
      if (ui.moving && u) { ui.moving = false; if (there === u) redraw(); else moveTo(u.id, b.dataset.at); }
      else if (benched) moveTo(ui.sel.id, b.dataset.at);
      else if (there) show('mine', there.id);
      else if (u) moveTo(u.id, b.dataset.at);
    } else if (b.dataset.foe) show('foe', +b.dataset.foe);
    else if (b.dataset.bench) show('mine', b.dataset.bench);
    else if (b.id === 'su-move') { ui.msg = null; ui.moving = !ui.moving; ui.look = ui.moving ? '.su-board' : null; redraw(); }
    else if (b.id === 'su-out' && u) leave(u.id);
    else if (b.dataset.use && u) { // it takes the 3rd place; if a locked action holds that, the 2nd. A locked one always goes 3rd
      const k = b.dataset.use, i = takes(u, k); u.order = u.order.map((x, j) => (j === i ? k : x)); reordered(u.id); redraw();
    } else if (b.dataset.rest && u) { u.react = u.react.filter((k) => k !== b.dataset.rest); redraw(); }
    else if (b.dataset.ready && u) { u.react = [...u.react.slice(0, data.real.reactSlots - 1), b.dataset.ready]; redraw();
    } else if (/^su-(up|down)-/.test(b.id) && u) {
      const [, kind, n] = b.id.split('-'), i = +n, j = kind === 'up' ? i - 1 : i + 1; [u.order[i], u.order[j]] = [u.order[j], u.order[i]]; reordered(u.id); redraw();
    } else if (b.id === 'to-battle') onGo(structuredClone(ui.plan));
  });
  // drag a fighter, from the field or the bench, to a place on your side
  for (const el of root.querySelectorAll('.su-slot.mine:not(.free), .fighter[data-bench]')) el.addEventListener('pointerdown', (e) => {
    const id = el.dataset.bench ?? at(el.dataset.at)?.id; if (!id || !q.available.includes(id) || (el.dataset.bench && e.pointerType === 'touch')) return; // on a phone the bench scrolls; tap instead
    let on = false; const x = e.clientX, y = e.clientY;
    const move = (m) => { if (!on && Math.hypot(m.clientX - x, m.clientY - y) < 8) return; on = true; el.classList.add('drag'); const z = el.currentCSSZoom ?? 1; el.style.transform = `translate(${(m.clientX - x) / z}px,${(m.clientY - y) / z}px)`; };
    const up = (m) => {
      removeEventListener('pointermove', move); removeEventListener('pointerup', up); removeEventListener('pointercancel', up);
      if (!on) return; el.classList.remove('drag'); el.style.transform = ''; if (m.type === 'pointercancel') return;
      dropped = true; setTimeout(() => { dropped = false; }, 50);
      el.style.visibility = 'hidden'; const over = document.elementFromPoint(m.clientX, m.clientY), t = over?.closest('[data-at]'); el.style.visibility = '';
      if (t) moveTo(id, t.dataset.at);
      else if (mine(id) && over?.closest('.su-bench')) leave(id); // dragged off the field
      else if (el.dataset.bench && (() => { const r = el.getBoundingClientRect(); return m.clientX > r.left && m.clientX < r.right && m.clientY > r.top && m.clientY < r.bottom; })()) show('mine', id); // a tap with a shaky hand
    };
    addEventListener('pointermove', move); addEventListener('pointerup', up); addEventListener('pointercancel', up);
  });
}
