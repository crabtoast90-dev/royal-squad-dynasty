// The page after a grid fight: who did what, who was hurt, what they earned. Reads the sim's own report (rules.js), nothing else.
import { esc, person, chip } from '../../view/shared.js';
import { figure, astro } from '../../vesper/stage.js';

const times = (n) => (n === 1 ? 'once' : n === 2 ? 'twice' : `${n} times`), hits = (n) => `${n} ${n === 1 ? 'hit' : 'hits'}`;
export function renderReport(root, { data, s, rep, year, earned, onContinue }) {
  const C = data.content, AB = data.combat.abilities, over = s.over || year === s.years;
  const best = [...rep.fighters].sort((a, b) => b.damage + b.healing - a.damage - a.healing)[0];
  const whenOf = (p, t) => { let y = Math.ceil((p.age + 1) / 4) * 4 - p.age; if (p.age + y === 32) y += 4; return over || p.role !== 'fighter' || p.traits.includes(t) ? '' : year + y > s.years ? '. Too late to learn it now' : `. Offered ${y === 1 ? 'next year' : `in ${y} years`}`; };
  const row = (f) => {
    const p = person(s, f.id), k = Object.keys(f.uses)[0], out = [];
    if (k) out.push(`<b>${esc(AB[k].name)}</b> used ${times(f.uses[k])}`);
    if (f.side || f.behind) out.push(`${[f.behind ? `${hits(f.behind)} from behind` : '', f.side ? `${f.behind ? f.side : hits(f.side)} from the side` : ''].filter(Boolean).join(', ')}`);
    if (f.saved) out.push(f.saved === 'Last standing' ? 'Stayed up at 1 Health' : `${esc(f.saved)} kept them standing, and burned up`);
    if (f.twice) out.push(`Struck twice ${times(f.twice)}`); if (f.camps) out.push(f.camps === 1 ? 'Broke a camp' : `Broke ${f.camps} camps`); if (f.freed) out.push(f.freed === 1 ? 'Freed a captive' : `Freed ${f.freed} captives`);
    if (f.bossKill) out.push('Landed the killing blow on the boss'); if (f.lastStanding) out.push('The last one standing'); if (f.untouched) out.push('Took no damage');
    const got = (earned[f.id] ?? []).filter((t) => t !== 'scarred').map((t) => `<span class="tag">${esc(C.TRAITS[t]?.name ?? t)}</span> ${esc(C.TRAITS[t]?.text ?? '')}${whenOf(p, t)}`).join('. ');
    const hurt = !f.downed ? '' : over || p.sword || p.role === 'hired' ? 'Fell' : p.sitOutYear > year ? 'Injured: misses the next fight' : 'Fell, but can fight next time';
    return `<li><button class="rep-fighter${f.downed ? ' downed' : ''}" type="button" data-person="${esc(p.id)}">${chip(C, p)}<span class="f-body">
      <span class="f-line"><b class="f-name">${esc(f.name)}</b> <span class="f-class">${esc(f.cls)}</span>${hurt ? ` · <span class="rep-down">${hurt}</span>` : ` · ${f.left}/${f.max} Health left`}</span>
      <span class="f-line"><span class="rep-n">${f.kills}</span> beaten · ${f.damage} damage${f.healing ? ` · ${f.healing} healed` : ''}</span>
      ${f.level ? `<span class="f-line${f.level.to > f.level.from ? ' rep-earned' : ''}">${f.level.to > f.level.from ? `<b>Level ${f.level.from} → ${f.level.to}</b>` : `Level ${f.level.to}`} · +${f.exp} experience</span>` : ''}
      ${out.length ? `<span class="f-line f-soft">${out.join(' · ')}</span>` : ''}
      ${(earned[f.id] ?? []).includes('scarred') && !over ? `<span class="f-line f-soft"><b>Scarred:</b> ${esc(C.TRAITS.scarred.text)} for good</span>` : ''}
      ${got ? `<span class="f-line rep-earned">Earned: ${got}</span>` : ''}
    </span><span class="rep-more" aria-hidden="true">›</span></button></li>`;
  };
  const fell = rep.fighters.filter((f) => f.fellAt).sort((a, b) => a.fellAt - b.fellAt)[0], why = rep.win ? '' : `${fell ? `<b>${esc(fell.name)}</b> fell first, on turn ${fell.fellAt}${fell.by ? `, to ${esc(fell.by)}` : ''}. ` : ''}${rep.late ? 'Time ran out. ' : ''}Still standing: ${rep.standing.map((u) => `${esc(u.name)} (${u.hp} of ${u.max})`).join(', ')}.`;
  root.innerHTML = `
  <section class="report" data-type="report" data-result="${rep.win ? 'won' : 'lost'}">
    <div class="rep-top">${astro()}${figure(C, person(s, best.id))}<header class="card-title"><h2>${rep.boss ? `Year ${year}, the boss fight` : `Year ${year}, after the fight`}</h2></header>
    <div class="result ${rep.win ? 'won' : 'lost'}">${rep.win ? 'Victory' : 'Defeat'}</div>
    <p class="v-best"><b>${esc(best.name)}</b> ${[best.kills ? `beat ${best.kills}` : '', `${best.damage} damage`, best.healing ? `${best.healing} healed` : ''].filter(Boolean).join(', ')}</p></div>
    ${why ? `<p class="lineup-hint v-why">${why}</p>` : ''}
    <p class="lineup-hint">${esc(rep.mission.title === rep.foes.name ? rep.foes.name : `${rep.mission.title}: ${rep.foes.name}`)}, ${rep.rounds} ${rep.rounds === 1 ? 'turn' : 'turns'}.${rep.mission.ofCamps ? ` ${rep.mission.camps} of ${rep.mission.ofCamps} ${rep.mission.ofCamps === 1 ? 'camp' : 'camps'} broken.` : ''}${rep.mission.ofCaptives ? ` ${rep.mission.free.length ? `${esc(rep.mission.free.join(' and '))} freed.` : 'No captive was freed in time.'}` : ''}${rep.gold ? ` +${rep.gold} gold: you have ${s.gold} now.` : ''}</p>
    <ol class="rep-fighters">${rep.fighters.map(row).join('')}</ol>
    <div class="go-bar"><button id="continue" class="btn primary go" type="button">Continue</button></div>
  </section>`;
  root.querySelector('#continue').addEventListener('click', onContinue);
}
