// Every screen of the castle with 3D fights as HTML (a copy of src/castle/view.js), read from the campaign's state. Decides nothing: buttons carry data-act, and main.js turns them into orders.
import { CASTLE, FACILITIES } from './data.js';
import * as S from './sim.js';
import { esc, rating, signsOf, statGrade } from '../view/shared.js';
import { portraitFile, cloaked, cloakSvg } from '../view/portrait.js';
import { GOLD } from '../view/gear-view.js';
import { gearIcon } from '../castle/gear-art.js';
import { PATTERNS } from './gear.js';
import { pieceText, gearText } from '../dynasty/gear.js';
import { lineup } from './missions.js';
import { letter } from '../dynasty/people.js';
import { chance, words, SUITS } from './odds.js';
import { fromCompany } from '../dynasty/kit.js';
import { STEPS, TIPS, FIGHT, KINDS, HELP } from './lessons.js';

const BASE = import.meta.env?.BASE_URL ?? '/', cap = (t) => t[0].toUpperCase() + t.slice(1), days = (n) => `${n} day${n === 1 ? '' : 's'}`;
export const SPOTS = { table: { x: 57, y: 24 }, hall: { x: 24, y: 36 }, barracks: { x: 10.5, y: 72 }, smith: { x: 41, y: 86 }, infirmary: { x: 62, y: 63 } };
const btn = (act, label, data = {}, { on = true, cls = '', title = '' } = {}) => `<button type="button" class="cb ${cls}" data-act="${act}"${Object.entries(data).map(([k, v]) => ` data-${k}="${esc(v)}"`).join('')}${on ? '' : ' disabled'}${title ? ` title="${esc(title)}"` : ''}>${label}</button>`;
const bar = (done, of, cls = '') => `<span class="bar ${cls}"><i style="width:${Math.round((100 * done) / Math.max(1, of))}%"></i></span>`;

export function createView({ D, get }) {
  const C = D.content, K = D.castle, abil = (p) => S.kit(p).first;
  // the three things somebody can do, one line each; the last one waits for level 4
  const moves = (p, u) => { const c = S.G.classes[p.discipline], t = (id, no) => { const k = S.G.skills[id], a = S.amountText(u, id); return `<p class="mv${no ? ' soft' : ''}"><b class="gold">${esc(k.name)}</b> ${no ? `(at level ${S.G.second}) ` : ''}${esc(k.text)}${a ? ` <i>${esc(a)}, ${k.ap} points.</i>` : ` <i>${k.ap} points.</i>`}</p>`; }; return t(c.basic) + t(c.first) + t(c.second, !S.kit(p).has); };
  const cls = (p) => C.DISCIPLINES[p.discipline]?.name ?? '', rate = (s, p) => rating(D, s, p).value ?? '';
  const face = (p, size = '') => (cloaked(C, p) ? `<span class="face ${size}">${cloakSvg(p, [], { small: true })}</span>` : `<span class="face ${size}"><img src="${BASE}portraits/${portraitFile(C, p)}.webp" alt="" loading="lazy"></span>`);
  const P = (s, id) => S.byId(s, id);

  // ---- who somebody belongs with: spouse, family, friends (a bond of 4 makes both stronger side by side)
  function ties(s, p, all = false) {
    const out = [];
    for (const o of s.people) {
      if (o === p || (!all && o.role !== 'fighter')) continue; const b = S.bond(s, p.id, o.id), kin = (o.parents ?? []).includes(p.id) ? 'child' : (p.parents ?? []).includes(o.id) ? 'parent' : (p.parents ?? []).some((x) => (o.parents ?? []).includes(x)) ? 'sibling' : null;
      if (p.partner === o.id) out.push({ o, k: 'wed', say: o.name, b }); else if (b >= D.pairing.bondThreshold) out.push({ o, k: 'bond', say: kin ? `${o.name} (${kin})` : o.name, b }); else if (kin) out.push({ o, k: 'kin', say: `${kin}: ${o.name}`, b });
    }
    return out.sort((a, b) => 'wbk'.indexOf(a.k[0]) - 'wbk'.indexOf(b.k[0]));
  }
  // how much harder two people hit for being in the same squad
  const up = (s, a, b) => Math.round(100 * fromCompany(D, a, s, [a, b]).all);
  const gain = (s, a, b) => { const n = up(s, a, b), m = up(s, b, a); return !n && !m ? 'not yet close' : n === m ? `+${n}% damage each` : `${esc(a.name)} +${n}%, ${esc(b.name)} +${m}% damage`; };
  const MARK = { wed: '♥ ', bond: '+ ', kin: '' };
  const tieLine = (s, p, here = []) => ties(s, p).map((t) => `<span class="t-${t.k}${here.includes(t.o.id) ? ' here' : ''}">${MARK[t.k]}${esc(t.say)}</span>`).join(' ') || '<span class="none">No close ties</span>';
  // The card used wherever fighters are listed: everything about who to care about, without a click.
  function card(s, p, { act = 'who', data = {}, on = false, here = [], off = false, extra = '', best = '', mark = '' } = {}) {
    const w = S.whereIs(D, s, p), near = here.length && !on ? ties(s, p).filter((t) => here.includes(t.o.id)) : [];
    return `<button type="button" class="pc at-${w.at}${on ? ' on' : ''}${off ? ' off' : ''}${near.length ? ` near-${near[0].k}` : ''}" data-ties="${ties(s, p).map((t) => t.o.id).join(' ')}"${mark ? ` aria-pressed="${on}"` : ''} data-key="${p.id}" data-act="${act}" data-id="${p.id}"${Object.entries(data).map(([k, v]) => ` data-${k}="${v}"`).join('')}${off ? ' aria-disabled="true"' : ''}>
      ${face(p)}<span class="pc-b"><span class="pc-n"><b>${esc(p.name)}</b> <i>${p.age}</i><em class="rate">${esc(rate(s, p))}</em></span>
      <span class="pc-c">${esc(cls(p))} ${p.lv ?? 1}${best ? ` <u>${best}</u>` : ''}${p.gear.length ? ` <span class="gi">${p.gear.map((g) => `<span class="${D.combat.gear[g.id].rarity}">${gearIcon(g.id)}</span>`).join('')}</span>` : ''}${p.due ? ' <span class="due" title="An honour is due">★</span>' : ''}</span>
      <span class="pc-t">${tieLine(s, p, here)}</span>${near.map((t) => `<span class="with w-${t.k}">${MARK[t.k] || ''}With ${esc(t.o.name)}: ${gain(s, p, t.o)}</span>`).join('')}${on && mark ? `<span class="going">✓ ${mark}</span>` : ''}
      <span class="pc-w">${extra || `${w.text}${w.days ? `, ${days(w.days)}` : ''}`}</span></span></button>`;
  }
  const sorted = (s) => S.fighters(s).sort((a, b) => S.rate(D, s, b) - S.rate(D, s, a));

  // ---- one person, in full
  function who(s, p, extra = '') {
    if (!p) return ''; const F = p.role === 'fighter', w = F ? S.whereIs(D, s, p) : null, u = F ? S.squadUnit(D, s, p.id, [p.id]) : null;
    return `<section class="who" data-key="who-${p.id}"><header>${face(p, 'big')}<div><h3>${esc(p.name)}</h3><p>${F ? `Level ${p.lv ?? 1} ${esc(cls(p))}, ` : p.role === 'elder' ? 'Elder, ' : 'Child, '}age ${p.age}. ${esc(C.HOUSES[p.house].name)}</p>${F ? `<p class="soft">${w.text}${w.days ? `, ${days(w.days)}` : ''}. ${p.fights ? `${p.fights} mission${p.fights === 1 ? '' : 's'}, ${p.deeds.kills} beaten` : 'No missions yet'}</p>` : ''}</div>${F ? `<em class="rate big">${esc(rate(s, p))}</em>` : ''}</header>
      ${F ? `<div class="stats">${C.STATS.map((k) => `<span${k === S.mainOf(D, p) ? ' class="main"' : ''}>${esc(C.STAT_NAMES[k])} <b>${esc(statGrade(D, p, k, true))}</b></span>`).join('')}</div>
      <p class="nums">${u.max} Health. Power ${u.power}. Speed ${u.speed}. A step costs ${u.step}.${u.crit ? ` ${u.crit}% critical.` : ''}${u.dodge ? ` Dodges ${u.dodge}%.` : ''}${u.armor ? ` Armor ${u.armor}%.` : ''}</p>
      ${moves(p, u)}
      ${signsOf(D, p).map((g) => `<p><b class="${g.rare}">${esc(g.name)}</b> ${esc(g.text)}</p>`).join('')}${p.traits.filter((t) => C.TRAITS[t] && !C.TRAITS[t].temperament).map((t) => `<p><b>${esc(C.TRAITS[t].name)}</b> ${esc(C.TRAITS[t].text)}</p>`).join('')}
      ${p.gear.map((g) => `<p><b class="${D.combat.gear[g.id].rarity}">${esc(D.combat.gear[g.id].name)}</b> ${esc(pieceText(D, g))}</p>`).join('')}` : ''}
      <p class="pc-t full">${ties(s, p, true).map((t) => `<span class="t-${t.k}">${MARK[t.k]}${esc(t.say)}</span>`).join(' ') || 'No close ties'}</p>${extra}</section>`;
  }
  const improve = (s, f) => { const W = K.works[f]; if (!W) return ''; if (s.built[f]) return `<p class="improve done"><b>${esc(W.name)}</b> ${esc(W.text)}.</p>`; if (s.work?.at === f) return `<p class="improve"><b>Building: ${esc(W.name)}</b> ${bar(s.work.of - s.work.left, s.work.of)} ${days(s.work.left)} left</p>`;
    return `<div class="improve"><b>${esc(W.name)}</b> <span>${esc(W.text)}.</span> ${btn('build', `Build: ${W.cost} gold, ${days(W.days)}`, { at: f }, { on: !s.work && s.gold >= W.cost })}${s.work ? `<small>The builders are busy for ${days(s.work.left)}.</small>` : s.gold < W.cost ? `<small>You have ${s.gold} gold.</small>` : ''}</div>`; };

  // ---- the top bar and the castle
  function top(s, ui) {
    const d = S.dateOf(D, s.day), left = K.calendar.days - s.day, t = Math.floor(s.threat);
    return `<div class="date"><b>${d.day} ${d.month}</b><span>Year ${d.year}</span></div>
      <div class="clock" role="group" aria-label="The calendar">${btn('pause', '<svg viewBox="0 0 24 24"><path d="M7 5h3v14H7zM14 5h3v14h-3z"/></svg>', {}, { cls: ui.play ? '' : 'on', title: 'Pause (space)' })}${btn('play', '<svg viewBox="0 0 24 24"><path d="M7 4l13 8-13 8z"/></svg>', { x: 1 }, { cls: ui.play === 1 ? 'on' : '', title: 'Play (space)' })}${btn('play', '<svg viewBox="0 0 24 24"><path d="M3 5l9 7-9 7zM12 5l9 7-9 7z"/></svg>', { x: 2 }, { cls: ui.play === 2 ? 'on' : '', title: 'Fast' })}</div>
      <div class="threat${t >= K.threat.warn ? ' high' : ''}" title="At 100 the realm falls. The higher it is on the last day, the stronger the Warlord."><span>Threat <b>${t}</b> of 100</span>${bar(s.threat, 100)}<em>At 100 the realm falls. ${left > 0 ? `The Warlord arrives in ${days(left)}` : 'The Warlord is here'}</em></div>
      <div class="gold-n" title="Rents bring ${K.gold.month} gold a month">${GOLD}<b>${s.gold}</b></div>
      ${btn('help', '?', {}, { cls: 'quiet helpb', title: 'How to play' })}${btn('mute', `<i class="note1">♪</i><span>${ui.muted ? 'Sound off' : 'Sound on'}</span>`, {}, { cls: `quiet mute${ui.muted ? ' off' : ''}`, title: ui.muted ? 'Sound is off' : 'Sound is on' })}${btn('leave', 'Leave', {}, { cls: 'quiet' })}`;
  }
  // what a facility is doing, in one or two short lines, for its plate on the castle
  function plate(s, f) {
    const l = [], soon = (x) => Math.min(...x);
    if (f === 'table') { const o = s.missions.filter((m) => m.state === 'open'); l.push(o.length ? `<b>${o.length} mission${o.length > 1 ? 's' : ''}</b>, leave within ${days(Math.max(0, soon(o.map((m) => S.leaveBy(D, s, m)))))}` : 'No missions now'); for (const q of s.squads.slice(0, 3)) l.push(q.phase === 'there' ? '<b>A squad has arrived</b>' : `Squad ${q.phase === 'out' ? 'there' : 'home'} in ${days(q.left)}`); }
    if (f === 'barracks') { const n = S.places(D, s), t = s.train; l.push(`<b>${t.length} of ${n}</b> training`); if (t.length) { const x = [...t].sort((a, b) => a.left - b.left)[0]; l.push(`${esc(P(s, x.id).name)} done in ${days(x.left)}`); } }
    if (f === 'smith') { if (s.forge.length) for (const x of s.forge) l.push(`<b>${esc(D.combat.gear[x.id].name)}</b> in ${days(x.left)}`); else l.push('The anvil is cold'); if (s.stash.length) l.push(`<b>${s.stash.length} piece${s.stash.length > 1 ? 's' : ''}</b> to give out`); }
    if (f === 'infirmary') { const h = S.fighters(s).filter((p) => S.whereIs(D, s, p).at === 'hurt'), b = S.beds(D, s); l.push(h.length ? `<b>${s.beds.length} of ${b}</b> beds taken` : 'All beds free'); if (h.length) { const x = [...h].sort((a, c) => S.healDays(D, s, a) - S.healDays(D, s, c))[0]; l.push(`${esc(x.name)} healed in ${days(S.healDays(D, s, x))}`); if (h.length > s.beds.length) l.push(`${h.length - s.beds.length} waiting for a bed`); } }
    if (f === 'hall') { const due = S.fighters(s).filter((p) => p.due && S.whereIs(D, s, p).at !== 'away').length; l.push(due ? `<b>${due} honour${due > 1 ? 's' : ''}</b> to give` : `${S.fighters(s).length} of ${K.roster.max} fighters`); }
    if (s.work?.at === f) l.push(`Building, ${days(s.work.left)}`);
    return l.map((x) => `<span>${x}</span>`).join('');
  }
  const wants = (s) => { const out = {}; for (const t of S.todo(D, s)) out[t.to] = 1; return out; };
  function rail(s, ui) { const w = wants(s); return ['table', 'barracks', 'smith', 'infirmary', 'hall'].map((f, i) => `<button type="button" class="rl${ui.at === f ? ' on' : ''}${w[f] ? ' want' : ''}" data-act="go" data-to="${f}" data-key="r-${f}"><kbd>${i + 1}</kbd>${esc(FACILITIES[f].name)}</button>`).join(''); }
  function road(s) {
    return s.squads.map((q) => { const m = s.missions.find((x) => x.n === q.m), at = q.phase === 'out' ? 1 - q.left / q.trip : q.phase === 'back' ? q.left / q.trip : 1; return `<li data-key="q-${q.n}"><span class="rd"><i style="left:${(at * 100).toFixed(1)}%;transform:translateX(-${(at * 100).toFixed(1)}%)">${q.ids.map((id) => face(P(s, id), 'tiny')).join('')}</i></span><span>${!q.ids.length ? 'What the squad won: ' : ''}${q.phase === 'out' ? `To ${esc(S.placeOf(D, m).name)}, ${days(q.left)}` : q.phase === 'back' ? `Home from ${esc(S.placeOf(D, m).name)}, ${days(q.left)}` : `At ${esc(S.placeOf(D, m).name)}`}</span></li>`; }).join('');
  }
  const soonList = (s, n) => S.coming(D, s).slice(0, n).map((e) => `<li class="c-${e.t}${e.bad ? ' bad' : ''}"><button type="button" data-act="go" data-to="${e.to}"${e.m ? ` data-m="${e.m}"` : ''}><b>${e.in}</b><span>${esc(e.text)}</span></button></li>`).join('');
  // night falls over the castle as the threat fills, and is full on the last day
  const night = (s) => (s.final ? 1 : Math.min(0.85, Math.max(0, (s.threat - 55) / 45, (30 - (K.calendar.days - s.day)) / 40)));
  // the first things to do, ticked off as they are done
  function steps(s, ui) {
    if (ui.tips.off) return ''; const by = s.tally?.by ?? {}, l = STEPS.map((x) => ({ ...x, ok: !!x.done(s, by) })); if (l.every((x) => x.ok)) return ''; const next = l.find((x) => !x.ok);
    return `<section class="steps" data-key="steps"><h2>First steps</h2><ul>${l.map((x) => `<li class="${x.ok ? 'ok' : x === next ? 'next1' : ''}"><i>${x.ok ? '✓' : ''}</i>${x.to && !x.ok ? `<button type="button" data-act="go" data-to="${x.to}">${esc(x.text)}</button>` : `<span>${esc(x.text)}</span>`}</li>`).join('')}</ul>${btn('notips', 'Hide all tips', {}, { cls: 'quiet' })}</section>`;
  }
  const tip = (ui, k) => (!ui.tips.off && !ui.tips.seen[k] && TIPS[k] ? `<div class="tip" data-key="tip-${k}"><p>${esc(TIPS[k])}</p>${btn('seen', 'Got it', { k })}</div>` : '');
  function help() { return `<div class="over-page help"><h1>How to play</h1><dl>${[...HELP, ...FIGHT.map(([a, b]) => [`In a fight: ${a.toLowerCase()}`, b])].map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl><div class="acts">${btn('nohelp', 'Close', {}, { cls: 'go' })}${btn('yestips', 'Show the tips again')}</div></div>`; }
  // before the first fight, and before the first of each kind of mission
  function lesson(s, ui) { const F = S.fightSetup(D, s), m = s.missions.find((x) => x.n === s.fight.m), first = !ui.tips.seen.fight; return `<div class="over-page help"><p class="kind">Mission type</p><h1>${esc(K.jobs[m.job].name)}</h1><p class="big">${esc(KINDS[m.job])}</p>${first ? `<h2>How a fight works</h2><dl>${FIGHT.map(([a, b]) => `<div><dt>${esc(a)}</dt><dd>${esc(b)}</dd></div>`).join('')}</dl>` : ''}<div class="acts">${btn('learned', 'Begin the fight', { k: F.job }, { cls: 'go' })}</div></div>`; }
  function home(s, ui) {
    const w = wants(s), r = road(s);
    return `<div class="stage" data-key="stage"><div class="paint"${ui.art('castle')}></div><div class="paint night"${ui.art('siege', `opacity:${night(s).toFixed(2)}`)}></div>${Object.entries(SPOTS).map(([f, at]) => `<button type="button" class="spot s-${f}${w[f] ? ' want' : ''}" data-key="s-${f}" data-act="go" data-to="${f}" style="--x:${at.x}%;--y:${at.y}%;--n:${at.y / 100}"><strong>${esc(FACILITIES[f].name)}</strong>${plate(s, f)}</button>`).join('')}</div>
      <aside class="soon" data-key="soon">${steps(s, ui)}${r ? `<h2>On the road</h2><ul class="road">${r}</ul>` : ''}<h2>Coming, in days</h2><ul class="next">${soonList(s, K.ui.ahead)}</ul></aside>`;
  }

  // ---- the War Table
  const side = (k) => S.G.sides[k], enemyLine = (m) => `<b>${esc(side(m.enemy).name)}</b>, ${K.hard[m.hard].name}, level ${S.levelOn(D, m.opens)}`;
  const pays = (m) => [m.gold ? `${m.gold} gold` : '', m.piece ? `a ${D.combat.gear[m.piece].name}` : '', K.jobs[m.job].people ? 'whoever you save' : ''].filter(Boolean).join(', ');
  const teaches = (s, m) => { const k = ['open', 'scouted'].includes(m.state) && S.patternOf(s, m); return k ? `<dt>Teaches the smith</dt><dd><span class="gi ${D.combat.gear[k].rarity}">${gearIcon(k)}</span> <b class="${D.combat.gear[k].rarity}">${esc(D.combat.gear[k].name)}</b>. ${esc(gearText(D, k))}</dd>` : ''; };
  const held = (s, m) => (m.held.length ? `<dt>Held there</dt><dd>${m.held.map((id) => { const p = P(s, id); return `${esc(p.name)}, ${esc(cls(p))} <em class="rate">${esc(rate(s, p))}</em>`; }).join('<br>')}</dd>` : '');
  function table(s, ui) {
    const m = s.missions.find((x) => x.n === ui.m); if (m && ui.pick && m.state === 'open') return choose(s, ui, m);
    const live = s.missions.filter((x) => ['open', 'scouted', 'taken'].includes(x.state)).sort((a, b) => 'ots'.indexOf(a.state[0]) - 'ots'.indexOf(b.state[0]) || a.until - b.until);
    const pins = live.map((x) => { const p = S.placeOf(D, x); return `<button type="button" class="pin p-${x.state} j-${x.job}${ui.m === x.n ? ' on' : ''}" data-key="p-${x.n}" data-act="mission" data-m="${x.n}" style="left:${p.x}%;top:${p.y}%"><i></i><span>${esc(p.name)}<small>${esc(K.jobs[x.job].name)}</small></span></button>`; }).join('');
    const lines = live.filter((x) => x.state !== 'scouted').map((x) => { const p = S.placeOf(D, x); const f = s.squads.find((q) => q.m === x.n && q.from && q.phase !== 'back')?.from ?? K.home; return `<line x1="${f.x}" y1="${f.y}" x2="${p.x}" y2="${p.y}" class="l-${x.state}"/>`; }).join('');
    const toks = s.squads.filter((q) => q.ids.length).map((q) => { const a = S.whereOn(D, s, q); return `<span class="tok" data-key="t-${q.n}" style="left:${a.x}%;top:${a.y}%">${face(P(s, q.ids[0]), 'tiny')}</span>`; }).join('');
    return `<div class="map" data-key="map"${ui.art('map')}><svg viewBox="0 0 100 100" preserveAspectRatio="none">${lines}</svg><span class="keep" style="left:${K.home.x}%;top:${K.home.y}%">Castle</span>${pins}${toks}</div>
      <div class="side">${live.length ? live.map((x) => mission(s, ui, x)).join('') : '<section class="panel"><h3>The table is quiet</h3><p>No missions, and nothing the scouts can see yet. A good time to train and to forge.</p></section>'}${improve(s, 'table')}</div>`;
  }
  function mission(s, ui, m) {
    const J = K.jobs[m.job], p = S.placeOf(D, m), j = S.journey(D, s, m), l = S.leaveBy(D, s, m), q = s.squads.find((x) => x.m === m.n);
    return `<section class="panel mis m-${m.state}${ui.m === m.n ? ' on' : ''}" data-key="m-${m.n}"><h3>${esc(p.name)}</h3><p class="kind">Mission type: <b>${esc(J.name)}</b></p><p class="soft">${esc(J.text)}</p>
      <dl><dt>Enemy</dt><dd>${enemyLine(m)}</dd><dt>Pays</dt><dd>${esc(pays(m))}, threat −${J.win}</dd>${teaches(s, m)}${held(s, m)}<dt>Journey</dt><dd>${days(j)} each way</dd>${m.state === 'open' ? `<dt>If they lose</dt><dd>Threat +${J.lost}</dd><dt>If nobody goes</dt><dd class="bad">Threat +${J.miss}</dd><dt>Leave</dt><dd class="${l <= 6 ? 'bad' : ''}">within ${days(Math.max(0, l))}</dd>` : m.state === 'scouted' ? `<dt>Opens</dt><dd>in ${days(m.opens - s.day)}</dd>` : ''}</dl>
      ${m.state === 'open' ? btn('pick', 'Choose a squad', { m: m.n }, { cls: 'go' }) : m.state === 'taken' && q ? `<p class="soft">${q.ids.map((id) => esc(P(s, id).name)).join(', ')}: ${q.phase === 'out' ? `there in ${days(q.left)}` : q.phase === 'back' ? `home in ${days(q.left)}` : 'fighting'}</p>` : '<p class="soft">Scouts only. Nobody can set out yet.</p>'}</section>`;
  }
  const oddsHtml = (s, ids, job, enemy, by, left = 1) => { if (!ids.length) return '<p class="odds">Nobody chosen yet</p>'; const c = chance(D, s, ids.map((id) => P(s, id)), job, enemy, by, left); return `<p class="odds o-${words(c)[0]}"><b>${words(c)[1]}</b></p>`; };
  // arcs over the squad, from everybody to everybody they are close to
  function arcs(s, ids, n) {
    const x = (i) => ((i + 0.5) * 100) / n, out = [], marks = []; ids.forEach((a, i) => ids.slice(i + 1).forEach((b, k) => { const j = i + 1 + k, t = ties(s, P(s, a)).find((y) => y.o.id === b); if (!t) return; const h = 34 - 9 * (j - i); out.push(`<path class="a-${t.k}" d="M${x(i)} 34Q${(x(i) + x(j)) / 2} ${2 * h - 34} ${x(j)} 34"/>`); if (t.k !== 'kin') marks.push(`<i class="a-${t.k}" style="left:${(x(i) + x(j)) / 2}%;top:${h}px">${t.k === 'wed' ? '♥' : '+'}</i>`); }));
    return out.length ? `<div class="arcs" aria-hidden="true"><svg viewBox="0 0 100 34" preserveAspectRatio="none">${out.join('')}</svg>${marks.join('')}</div>` : '';
  }
  const slots = (s, ids, act, n = K.squad.max) => `${arcs(s, ids, n)}<div class="slots">${Array.from({ length: n }, (_, i) => { const p = ids[i] && P(s, ids[i]); return p ? `<button type="button" class="slot" data-act="${act}" data-id="${p.id}" title="Take ${esc(p.name)} out" data-key="sl-${p.id}">${face(p, 'mid')}<b>${esc(p.name)}</b><span>${esc(cls(p))} <em class="rate">${esc(rate(s, p))}</em></span>${holds(p)}</button>` : '<span class="slot empty"><i>+</i></span>'; }).join('')}</div>`;
  // Two places for equipment under everybody chosen, and what is in the stores to fill them with. A piece given is theirs for good, so it asks once.
  const holds = (p) => `<i class="holds">${[0, 1].map((i) => { const g = p.gear[i]; return g ? `<span class="${D.combat.gear[g.id].rarity}" title="${esc(D.combat.gear[g.id].name)}: ${esc(pieceText(D, g))}">${gearIcon(g.id)}</span>` : '<span class="none" title="Free"></span>'; }).join('')}</i>`;
  const pieceRow = (id, tail = '') => { const g = D.combat.gear[id]; return `<span class="gi ${g.rarity}">${gearIcon(id)}</span><span class="gb"><b class="${g.rarity}">${esc(g.name)}</b><span>${esc(gearText(D, id))}</span>${tail}</span>`; };
  const better = (s, p, piece) => { const was = rate(s, p), to = rate(s, { ...p, gear: [...p.gear, piece] }); return to === was ? `Rating stays ${was}` : `Rating ${was} → ${to}`; };
  const forGood = (s, ui, piece) => { const p = P(s, ui.gift); return `<div class="forgood"><p><b>${esc(p.name)}</b> keeps the <b class="${D.combat.gear[piece.id].rarity}">${esc(D.combat.gear[piece.id].name)}</b> for good. ${better(s, p, piece)}.</p><div class="acts">${btn('giveto', 'Give it for good', { id: p.id }, { cls: 'go' })}${btn('nogift', 'Not yet')}</div></div>`; };
  const stored = (s, ui) => s.stash.map((g) => `<button type="button" class="opt gear${ui.piece === g.n ? ' on' : ''}" data-key="g-${g.n}" data-act="piece" data-n="${g.n}">${pieceRow(g.id)}</button>`).join('');
  function arm(s, ui, ids) {
    const piece = s.stash.find((g) => g.n === ui.piece); if (!s.stash.length) return '';
    if (!ids.length) return `<div class="arm"><p><b class="gold">${s.stash.length} piece${s.stash.length > 1 ? 's' : ''} of equipment in the stores.</b> Choose who goes, then give them out here.</p></div>`;
    if (piece && ui.gift && ids.includes(ui.gift)) return `<div class="arm">${forGood(s, ui, piece)}</div>`;
    if (piece) return `<div class="arm"><h4>Who gets the ${esc(D.combat.gear[piece.id].name)}?</h4><p class="soft">${esc(pieceText(D, piece))}. They keep it for good.</p><div class="opts row">${ids.map((id) => { const p = P(s, id), no = S.giveNo(D, s, piece.n, p); return `<button type="button" class="opt who-gets" data-act="gift" data-id="${id}"${no ? ' disabled' : ''}><b>${esc(p.name)}</b><em>${no ? esc(no) : better(s, p, piece)}</em></button>`; }).join('')}</div>${btn('piece', 'Back', { n: '' }, { cls: 'quiet' })}</div>`;
    return `<div class="arm"><h4>Equipment in the stores <small>Pick one to give to somebody going. It stays with them for good.</small></h4><div class="opts row">${stored(s, ui)}</div></div>`;
  }
  function together(s, ids) {
    const l = ids.map((id) => P(s, id)), out = []; l.forEach((a, i) => { for (const t of ties(s, a)) if (ids.indexOf(t.o.id) > i) out.push(`<li class="t-${t.k}">${MARK[t.k]}${esc(a.name)} and ${esc(t.o.name)} <b>${gain(s, a, t.o)}</b></li>`); });
    return out.length ? `<ul class="pairs">${out.join('')}</ul>` : ids.length > 1 ? '<p class="soft">Nobody here is close yet. Fighting together brings them closer.</p>' : '';
  }
  // the squads out there that could go straight on to this one
  const fromField = (s, m) => S.inField(D, s, m).map((q) => { const l = S.able(D, s, q), d = S.fieldDays(D, s, q, m); return `<button type="button" class="opt onw" data-act="onward" data-q="${q.n}" data-m="${m.n}" data-key="on-${q.n}-${m.n}"><span class="faces">${l.map((id) => face(P(s, id), 'tiny')).join('')}</span><span><b>Send the squad already out: ${days(d)}</b><span>${l.map((id) => `${esc(P(s, id).name)} ${Math.round(100 * S.leftOf(D, s, q, id))}%`).join(', ')} Health. No healing on the way</span></span></button>`; }).join('');
  // the same page for a squad that is not at home: only its own people, as they are, and nothing from the stores
  function onward(s, ui, m, q) {
    const J = K.jobs[m.job], p = S.placeOf(D, m), ids = ui.squad, by = S.strengthOf(D, m.opens, m.hard, m.job), d = S.fieldDays(D, s, q, m), fit = SUITS[m.enemy], can = S.able(D, s, q), left = ids.length ? ids.reduce((a, id) => a + S.leftOf(D, s, q, id), 0) / ids.length : 1, no = S.onwardProblem(D, s, q, m, ids);
    return `<div class="choose" data-key="choose"><section class="panel lead"><h3>${esc(p.name)}</h3><p class="kind">Mission type: <b>${esc(J.name)}</b></p><p class="soft">${esc(J.text)}</p><p>${enemyLine(m)}: ${esc(lineup(m.job, m.enemy, m.map, m.flip, ids.length || 4))}. ${esc(side(m.enemy).hint)}</p>
        ${slots(s, ids, 'unpick')}${oddsHtml(s, ids, m.job, m.enemy, by, left)}${together(s, ids)}
        <dl><dt>Pays</dt><dd>${esc(pays(m))}, threat −${J.win}</dd>${teaches(s, m)}${held(s, m)}<dt>From where they are</dt><dd><b>${days(d)}</b>, then ${days(S.journey(D, s, m))} home</dd></dl>
        <div class="acts pinned">${btn('goon', 'Straight on', { m: m.n, q: q.n }, { on: !no, cls: 'go' })}${btn('unchoose', 'Back to the map')}</div></section>
      <div class="pool"><div class="arm"><h4>Straight from the field</h4><p>They fight with the Health they have left, and nobody can be given equipment. Whoever you leave out rides home, with everything the squad has won.</p></div><section class="grid20">${q.ids.map((id) => { const o = P(s, id), h = S.leftOf(D, s, q, id), on = ids.includes(id); return card(s, o, { act: on ? 'unpick' : 'add', on, off: !can.includes(id), here: ids, mark: 'Going on', best: fit.includes(o.discipline) ? 'suits' : '', extra: h ? `${Math.round(100 * h)}% Health left${bar(h * 100, 100, h < 0.4 ? 'low' : '')}` : 'Went down. Rides home' }); }).join('')}</section></div></div>`;
  }
  function choose(s, ui, m) {
    const field = ui.field && s.squads.find((x) => x.n === ui.field); if (field) return onward(s, ui, m, field);
    const J = K.jobs[m.job], p = S.placeOf(D, m), j = S.journey(D, s, m), l = S.leaveBy(D, s, m), ids = ui.squad, by = S.strengthOf(D, m.opens, m.hard, m.job), I = side(m.enemy), fit = SUITS[m.enemy], away = S.coming(D, s).filter((e) => e.t === 'open' || (e.t === 'leave' && e.m !== m.n)).slice(0, 3);
    return `<div class="choose" data-key="choose"><section class="panel lead"><h3>${esc(p.name)}</h3><p class="kind">Mission type: <b>${esc(J.name)}</b></p><p class="soft">${esc(J.text)}</p><p>${enemyLine(m)}: ${esc(lineup(m.job, m.enemy, m.map, m.flip, ui.squad.length || 4))}. ${esc(I.hint)}</p><p class="soft">Good against them: ${fit.map((k) => esc(C.DISCIPLINES[k].name)).join(', ')}.</p>
        ${slots(s, ids, 'unpick')}${oddsHtml(s, ids, m.job, m.enemy, by)}${together(s, ids)}
        <dl><dt>Pays</dt><dd>${esc(pays(m))}, threat −${J.win}</dd>${teaches(s, m)}${held(s, m)}<dt>Away</dt><dd><b>${days(j * 2)}</b>, there and back</dd><dt>Leave</dt><dd class="${l <= 6 ? 'bad' : ''}">within ${days(Math.max(0, l))}</dd></dl>
        <div class="acts pinned">${btn('send', ids.length ? `Send ${ids.length === 4 ? 'the four' : ids.length}` : 'Send', { m: m.n }, { on: ids.length > 0, cls: 'go' })}${btn('unchoose', 'Back to the map')}</div>
        <p class="soft">While they are away: ${away.length ? away.map((e) => `${esc(e.text)} (${days(e.in)})`).join('; ') : 'nothing else is known to be coming'}.</p></section>
      <div class="pool">${fromField(s, m)}${arm(s, ui, ids)}<section class="grid20">${sorted(s).map((q) => { const w = S.whereIs(D, s, q), ok = S.isFree(D, s, q), on = ids.includes(q.id); return card(s, q, { act: on ? 'unpick' : 'add', on, off: !ok, here: ids, mark: 'Going', best: fit.includes(q.discipline) ? 'suits' : '', extra: w.at === 'training' ? `${esc(w.text)}, ${days(w.days)} left. Would stop` : '' }); }).join('')}</section></div></div>`;
  }

  // ---- the Barracks
  function barracks(s, ui) {
    const n = S.places(D, s), p = P(s, ui.who), at = p && S.whereIs(D, s, p);
    const tiles = Array.from({ length: n }, (_, i) => { const t = s.train[i], q = t && P(s, t.id); return t ? `<div class="tile" data-key="tr-${t.id}">${face(q, 'mid')}<div><b>${esc(q.name)}</b><span>${esc(S.drillText(D, s, q, t.drill))}</span>${bar(t.of - t.left, t.of)}<small>${days(t.left)} left</small></div>${btn('calloff', 'Call off', { id: q.id }, { cls: 'quiet' })}</div>` : `<div class="tile free" data-key="tr-free${i}"><div><b>A free place</b><span>Pick a fighter, then what they train</span></div></div>`; }).join('');
    let extra = ''; if (p?.role === 'fighter') {
      if (at.at === 'home') extra = `<div class="drills"><h4>Train ${esc(p.name)}</h4>${Object.keys(K.training.drills).map((k) => { const d = S.drillDays(D, p, k), q = after(p, k), was = rate(s, p), to = rate(s, q); return `<button type="button" class="opt" data-act="train" data-id="${p.id}" data-drill="${k}"${s.train.length >= n || S.drillNo(D, s, p, k) ? ' disabled' : ''}><b>${esc(K.training.drills[k].name)}</b><span>${esc(S.drillText(D, s, p, k))}</span><em>${S.drillNo(D, s, p, k) ? esc(S.drillNo(D, s, p, k)) : days(d)}${K.training.drills[k].level && !S.drillNo(D, s, p, k) ? `, level ${p.lv ?? 1} → ${Math.min(S.levelOn(D, s.day), (p.lv ?? 1) + K.training.drills[k].level)}` : ''}${was !== to ? `, rating ${was} → ${to}` : ''}</em></button>`; }).join('')}${s.train.length >= n ? '<p class="soft">Every place is taken.</p>' : ''}</div>`;
      else extra = `<p class="soft">${at.at === 'training' ? 'Training now.' : at.at === 'away' ? 'Away: nobody can train on the road.' : 'Hurt: the Infirmary first.'}</p>`;
    }
    return `<div class="left"><section class="panel"><h3>Training places</h3><div class="tiles">${tiles}</div>${improve(s, 'barracks')}</section></div><section class="grid20">${sorted(s).map((q) => card(s, q, { on: ui.who === q.id })).join('')}</section><div class="right">${p ? who(s, p, extra) : '<section class="panel"><p>Pick a fighter to see them in full and to train them.</p></section>'}</div>`;
  }
  function after(p, k) { const T = K.training.drills[k], q = { ...p, bonus: { ...p.bonus }, ranks: { ...p.ranks } }; if (T.stat) q.bonus[T.stat === 'main' ? S.mainOf(D, p) : T.stat] += T.by; if (T.rank) q.ranks.gift = (q.ranks.gift ?? 0) + 1; return q; }

  // ---- the Blacksmith
  function smith(s, ui) {
    const n = S.anvils(D, s), piece = ui.piece != null && s.stash.find((g) => g.n === ui.piece), free = s.forge.length < n;
    const forge = Array.from({ length: n }, (_, i) => { const f = s.forge[i]; return f ? `<div class="tile" data-key="f-${i}"><span class="gi ${D.combat.gear[f.id].rarity}">${gearIcon(f.id)}</span><div><b>${esc(D.combat.gear[f.id].name)}</b>${bar(f.of - f.left, f.of)}<small>${days(f.left)} left</small></div></div>` : `<div class="tile free" data-key="f-${i}"><div><b>The anvil is cold</b><span>Choose something to forge</span></div></div>`; }).join('');
    const make = (id) => { const c = S.pieceCost(D, id); return `<button type="button" class="opt gear" data-act="forge" data-piece="${id}"${free && s.gold >= c ? '' : ' disabled'}>${pieceRow(id, `<em>${c} gold, ${days(S.pieceDays(D, id))}</em>`)}</button>`; }, mine = s.patterns.map(make).reverse().join(''), list = S.forgeable(D, s).filter((id) => !s.patterns.includes(id)).map(make).join('');
    const unknown = Object.entries(PATTERNS).map(([e, l]) => [e, l.filter((id) => !s.patterns.includes(id)).length]).filter(([, k]) => k);
    const stores = stored(s, ui) || '<p class="soft">Nothing in the stores.</p>';
    const cards = sorted(s).map((p) => { const carries = p.gear.map((g) => D.combat.gear[g.id].name).join(', ') || 'Carries nothing'; if (!piece) return card(s, p, { act: 'gearof', on: ui.who === p.id, extra: esc(carries) });
      const no = S.giveNo(D, s, piece.n, p); return card(s, p, { act: 'gift', on: ui.gift === p.id, off: !!no, extra: no ?? better(s, p, piece) }); }).join('');
    const p = P(s, ui.who), own = !piece && p?.role === 'fighter' ? `<section class="panel"><h3>${esc(p.name)} has</h3>${p.gear.map((g) => `<div class="opt gear">${pieceRow(g.id)}</div>`).join('') || '<p class="soft">Nothing yet. Pick a piece from the stores, then tap them.</p>'}</section>` : '';
    return `<div class="left"><section class="panel"><h3>On the anvil</h3><div class="tiles">${forge}</div></section>${mine ? `<section class="panel"><h3>Learned from the enemy</h3><div class="opts">${mine}</div></section>` : ''}<section class="panel"><h3>${mine ? 'Always known' : 'Forge something new'}</h3><div class="opts">${list}</div></section>${unknown.length ? `<section class="panel"><h3>Still to learn</h3><p class="soft">Beat an enemy and the smith learns one of their patterns.</p><ul class="learn">${unknown.map(([e, k]) => `<li><b>${esc(side(e).name)}</b> ${k} pattern${k > 1 ? 's' : ''}</li>`).join('')}</ul></section>` : ''}<section class="panel">${improve(s, 'smith')}</section></div>
      <div class="mid"><section class="panel"><h3>In the stores</h3><div class="opts two">${stores}</div></section><p class="lead-in">${piece ? (ui.gift ? '' : `Who gets the ${esc(D.combat.gear[piece.id].name)}? They keep it for good. ${btn('piece', 'Nobody', { n: '' }, { cls: 'quiet' })}`) : 'Two pieces each, and a piece stays with them for good. Pick one above, then who gets it.'}</p>${piece && ui.gift ? `<section class="panel">${forGood(s, ui, piece)}</section>` : ''}<section class="grid20">${cards}</section>${own}</div>`;
  }

  // ---- the Infirmary
  function infirmary(s, ui) {
    const n = S.beds(D, s), hurt = S.fighters(s).filter((p) => p.hurt > 0), here = hurt.filter((p) => S.whereIs(D, s, p).at === 'hurt'), wait = here.filter((p) => !s.beds.includes(p.id)), road = hurt.filter((p) => !here.includes(p));
    const bed = (i) => { const p = s.beds[i] && P(s, s.beds[i]); return p ? `<button type="button" class="bed${ui.bed ? ' pickable' : ''}" data-key="b-${p.id}" data-act="${ui.bed ? 'swapbed' : 'who'}" data-id="${p.id}">${face(p, 'mid')}<b>${esc(p.name)} <em class="rate">${esc(rate(s, p))}</em></b><span>${esc(cls(p))}</span><small>${ui.bed ? 'Give up this bed' : `${days(S.healDays(D, s, p))} in bed`}</small></button>` : `<div class="bed free" data-key="bf-${i}"><i>${gearIcon('vial')}</i><b>A free bed</b></div>`; };
    return `<div class="wide"><section class="panel"><h3>Beds</h3><p class="soft">In a bed somebody heals more than twice as fast as without one.</p><div class="beds">${Array.from({ length: n }, (_, i) => bed(i)).join('')}</div></section>
      <section class="panel"><h3>${wait.length ? 'Waiting for a bed' : here.length ? 'Nobody is waiting' : 'Nobody is hurt'}</h3>${wait.map((p) => `<div class="tile" data-key="w-${p.id}">${face(p, 'mid')}<div><b>${esc(p.name)} <em class="rate">${esc(rate(s, p))}</em></b><span>${days(S.healDays(D, s, p))} without a bed</span></div>${btn('wantbed', ui.bed === p.id ? 'Tap whose bed they take' : 'Give them a bed', { id: p.id }, { cls: ui.bed === p.id ? 'on' : '' })}</div>`).join('')}${road.length ? `<p class="soft">Hurt, and still on the road: ${road.map((p) => esc(p.name)).join(', ')}.</p>` : ''}
      <p class="soft">After a fight: down is ${K.wounds.down} days in bed, under a third of Health ${K.wounds.bad.days}, under two thirds ${K.wounds.light.days}. More than that and they are ready to go.</p>${improve(s, 'infirmary')}</section></div>`;
  }

  // ---- the Great Hall
  function hall(s, ui) {
    const due = S.fighters(s).filter((p) => p.due > 0), p = P(s, ui.who), at = p?.role === 'fighter' && S.whereIs(D, s, p).at;
    const honour = p?.due && p.offer ? `<div class="drills"><h4>An honour for ${esc(p.name)}</h4>${at === 'away' ? '<p class="soft">When they are home.</p>' : p.offer.map((h, i) => `<button type="button" class="opt" data-act="honour" data-id="${p.id}" data-i="${i}"><b>${esc(h.label)}</b><span>${esc(h.text)}</span></button>`).join('')}</div>` : '';
    const fam = Object.entries(C.HOUSES).map(([h, H]) => { const l = s.people.filter((q) => q.house === h && ['fighter', 'elder', 'child'].includes(q.role)).sort((a, b) => b.age - a.age); if (!l.length) return ''; const seen = new Set(), units = [];
      for (const q of l) { if (seen.has(q.id)) continue; seen.add(q.id); const o = q.partner && P(s, q.partner); if (o) seen.add(o.id); units.push(o && o.house === h ? [q, o] : [q]); if (o && o.house !== h) seen.delete(o.id); }
      return `<section class="house" style="--house:${H.color}"><h3>${esc(H.name)}</h3><div class="kin">${units.map((u) => `<span class="couple">${u.map((q) => `<button type="button" class="kinp${ui.who === q.id ? ' on' : ''}${p && (ties(s, p, true).some((t) => t.o === q)) ? ' tied' : ''}" data-act="who" data-id="${q.id}">${face(q, 'mid')}<b>${esc(q.name)}</b><span>${q.age}${q.role === 'fighter' ? ` · ${esc(cls(q))} <em class="rate">${esc(rate(s, q))}</em>` : q.role === 'elder' ? ' · elder' : ''}</span>${q.due ? '<i class="due">★</i>' : ''}</button>`).join('<i class="heart">♥</i>')}</span>`).join('')}</div></section>`; }).join('');
    return `<div class="left"><section class="panel"><h3>Honours</h3>${due.length ? `<p>After their first fight, and again after the third, sixth and tenth, a fighter has earned an honour.</p><div class="duel">${due.map((q) => `<button type="button" class="cb${ui.who === q.id ? ' on' : ''}" data-act="who" data-id="${q.id}">★ ${esc(q.name)}${S.whereIs(D, s, q).at === 'away' ? ' (away)' : ''}</button>`).join('')}</div>` : '<p class="soft">None to give now. A fighter earns one after their first fight, then the third, sixth and tenth.</p>'}</section>
        <section class="panel"><h3>The calendar</h3><ul class="next">${soonList(s, 12)}</ul></section></div>
      <div class="mid fams">${fam}</div><div class="right">${p ? who(s, p, honour) : ''}<section class="panel"><h3>What has happened</h3><ul class="log">${s.log.filter((e) => e.t !== 'rent').slice(-14).reverse().map((e) => { const d = S.dateOf(D, e.day); return `<li class="${e.bad ? 'bad' : ''}"><b>${d.day} ${d.month.slice(0, 3)}</b> ${esc(e.text)}</li>`; }).join('') || '<li>Nothing yet.</li>'}</ul></section></div>`;
  }
  const ROOMS = { table, barracks, smith, infirmary, hall };
  const room = (s, ui) => `<div class="room at-${ui.at}${ui.pick ? ' choosing' : ''}" data-key="room-${ui.at}"><div class="paint"${ui.art(ui.at)}></div><header class="rh">${btn('home', '‹ Castle', {}, { cls: 'back' })}<h1>${esc(FACILITIES[ui.at].name)}</h1><p>${esc(FACILITIES[ui.at].job)}</p></header>${tip(ui, ui.at === 'table' && ui.pick ? 'choose' : ui.at)}<div class="rb">${ROOMS[ui.at](s, ui)}</div></div>`;

  // ---- what stopped the clock
  const GO = { arrived: 'Begin the fight', mission: 'Go to the War Table', expiring: 'Go to the War Table', trained: 'Go to the Barracks', forged: 'Give it to somebody', healed: '', home: 'Go to the Blacksmith', built: '', missed: '', march: '', warlord: 'To the walls' };
  function notice(s, ui) {
    if (s.fight) { const F = S.fightSetup(D, s); return `<div class="note big"><p><b>${s.fight.kind === 'mission' ? `Your squad has reached ${esc(F.title)}.` : esc(F.title)}</b><span>${esc(K.jobs[F.job]?.name ?? 'The last day')}: ${esc(F.name)}</span></p>${btn('fight', s.fight.plan ? 'Back to the fight' : 'Begin the fight', {}, { cls: 'go' })}</div>`; }
    if (s.final?.stage === 'choose') return `<div class="note big"><p><b>The Warlord is at the gates.</b><span>Choose who holds the gate and who faces him.</span></p>${btn('walls', 'To the walls', {}, { cls: 'go' })}</div>`;
    if (!ui.notes.length || ui.play || ui.at) return ''; const to = ui.notes.find((e) => GO[e.t] && (e.t !== 'home' || e.to === 'smith'));
    return `<div class="note">${ui.notes.map((e) => `<p class="${e.bad ? 'bad' : ''}">${esc(e.text)}</p>`).join('')}<div class="acts">${to ? btn('go', GO[to.t], { to: to.to, ...(to.m ? { m: to.m } : {}) }, { cls: ui.at === to.to ? 'hide' : '' }) : ''}${btn('play', 'Carry on', { x: ui.speed }, { cls: 'go' })}</div></div>`;
  }
  // ---- the last day: two fights, two squads
  function walls(s, ui) {
    const G1 = ui.gate, L = ui.lord, spot = ui.wall, l = S.defenders(D, s).map((p) => p.id), box = (k, ids, title, text) => `<section class="panel wall${spot === k ? ' on' : ''}"><button type="button" class="wh" data-act="wall" data-k="${k}"><h3>${title}</h3><span>${spot === k ? 'Choosing now' : 'Choose these'}</span></button><p>${text}</p>${slots(s, ids, 'unwall')}${oddsHtml(s, ids, K.final[k].job, K.final[k].enemy, S.finalStrength(D, s, k))}${together(s, ids)}</section>`;
    return `<div class="paint back"${ui.art('siege')}></div><div class="over-page walls"><h1>The Warlord is at the gates</h1><p>Two fights, one after the other, and nobody can be in both. The threat stands at ${Math.floor(s.threat)}: ${s.threat > K.final.par + 5 ? 'he comes stronger for it' : s.threat < K.final.par - 5 ? 'he comes weaker for it' : 'he comes at his usual strength'}. Lose the gate and the Warlord is ${Math.round((K.final.broken - 1) * 100)}% stronger. Lose to the Warlord and the castle falls.</p>
      <div class="two">${box('gate', G1, 'Hold the gate', `They pour through two burning gates. Stand on both to close them; an enemy within 2 tiles holds a gate open. ${esc(side(K.final.gate.enemy).name)}: ${esc(lineup(K.final.gate.job, K.final.gate.enemy, 2, false))}.`)}${box('lord', L, 'Face the Warlord', 'Bring them down to win. Two burning gates feed the fight. Their bells sweep the three tiles in front, so spread out and strike from behind.')}</div>
      ${arm(s, ui, [...G1, ...L])}<section class="grid20">${sorted(s).map((p) => { const at = G1.includes(p.id) ? 'gate' : L.includes(p.id) ? 'lord' : null; return card(s, p, { act: at ? 'unwall' : 'toWall', on: !!at, off: !l.includes(p.id), here: spot === 'gate' ? G1 : L, mark: at === 'gate' ? 'At the gate' : at === 'lord' ? 'Facing the Warlord' : '' }); }).join('')}</section>
      <div class="acts">${btn('defend', G1.length && L.length ? 'Stand and fight' : 'Choose both squads', {}, { on: G1.length > 0 && L.length > 0, cls: 'go' })}</div></div>`;
  }
  // ---- somebody has finished training: what it did for them, and what they could take up next
  function trained(s, ui) {
    const one = (e) => {
      const p = P(s, e.who), a = e.was, b = e.now, A = rating(D, s, p).value, was = letterOf(a.rate), up = [['Level', a.lv, b.lv], ['Health', a.health, b.health], [`${S.kit(p).basic.name} hits for`, a.hit, b.hit], [`${abil(p).name} hits for`, a.ability, b.ability], ['Heals', a.heal, b.heal], ['Speed', a.speed, b.speed], ['Critical', a.crit, b.crit, '%'], ['Dodge', a.dodge, b.dodge, '%']].filter((x) => x[1] !== x[2]);
      const free = S.whereIs(D, s, p).at === 'home' && s.train.length < S.places(D, s), next = free ? Object.keys(K.training.drills).filter((k) => !S.drillNo(D, s, p, k)) : [], now = s.train.find((t) => t.id === p.id);
      return `<section class="gain" data-key="gain-${p.id}">${face(p, 'huge')}<div><h2>${esc(p.name)}</h2><p>${esc(K.training.drills[e.drill].name)} finished. ${esc(cls(p))}, age ${p.age}.</p><p class="rates"><span>Rating</span> <em class="rate">${esc(was)}</em>${was !== A ? ` <i>→</i> <em class="rate big">${esc(A)}</em>` : ' <small>as before, but closer to the next</small>'}</p>
        <dl class="ups">${up.map(([n, x, y, c = '']) => `<dt>${esc(n)}</dt><dd>${x}${c} <i>→</i> <b>${y}${c}</b> <em>+${y - x}${c}</em></dd>`).join('')}</dl>
        ${now ? `<p class="gold">Now: ${esc(K.training.drills[now.drill].name)}, ${days(now.left)}.</p>` : next.length ? `<div class="nexts"><span>Next for ${esc(p.name)}</span>${next.map((k) => btn('trainnext', `${esc(K.training.drills[k].name)}, ${days(S.drillDays(D, p, k))}`, { id: p.id, drill: k }, { title: S.drillText(D, s, p, k) })).join('')}</div>` : ''}</div></section>`;
    };
    return `<div class="over-page gains"><h1>Training finished</h1>${ui.trained.map(one).join('')}<div class="acts">${btn('closetrained', 'Carry on', {}, { cls: 'go' })}${btn('go', 'Go to the Barracks', { to: 'barracks' })}</div></div>`;
  }
  const letterOf = (n) => (D.ui.letters.rating.find(([, k]) => n >= k) ?? ['D-'])[0];
  // straight after a fight: the other missions this squad could reach from here
  function further(s, r) {
    const q = r.kind === 'mission' && !s.fight && !s.over && !s.final && s.squads.find((x) => x.m === r.m && x.phase === 'back'); if (!q) return ''; const l = s.missions.filter((m) => S.inField(D, s, m).includes(q)); if (!l.length) return '';
    return `<section class="further"><h2>Or go straight on</h2><p class="soft">No healing and no new equipment on the way.</p>${l.map((m) => btn('onward', `${esc(S.placeOf(D, m).name)}, ${esc(K.jobs[m.job].name)}: ${days(S.fieldDays(D, s, q, m))} from here`, { q: q.n, m: m.n })).join('')}</section>`;
  }
  function report(s, r) {
    const list = [r.gold ? `${r.gold} gold` : '', r.piece ? `a ${D.combat.gear[r.piece].name}` : '', ...r.freed.map((id) => P(s, id).name)].filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' and $1');
    return `<div class="over-page rep ${r.won ? 'won' : 'lost'}"><h1>${r.won ? 'Victory' : 'Defeat'}</h1><p>${r.kind === 'mission' ? `${esc(r.title)}, mission type ${esc(K.jobs[r.job].name)}. ` : ''}${esc(r.name)}. ${r.beaten} beaten in ${r.turns} of your turns.${r.held ? ` ${r.freed.length} of ${r.held} captives saved.` : ''}${r.threat ? ` Threat ${Math.floor(r.threat[0])} → ${Math.floor(r.threat[1])}.` : ''}</p>${r.kind === 'mission' ? `<p>${list ? `They bring home ${esc(list)}. ` : ''}Home in ${days(r.back)}.</p>${r.pattern ? `<p class="learned"><span class="gi ${D.combat.gear[r.pattern].rarity}">${gearIcon(r.pattern)}</span> The smith will learn to make the <b class="${D.combat.gear[r.pattern].rarity}">${esc(D.combat.gear[r.pattern].name)}</b>. ${esc(gearText(D, r.pattern))}.</p>` : ''}` : ''}
      <ul>${r.rows.map((x) => { const p = P(s, x.id); return `<li>${face(p, 'mid')}<div><b>${esc(p.name)}</b> <span>${esc(cls(p))}</span><p>${x.kills} beaten, ${x.damage} damage${x.healing ? `, ${x.healing} healed` : ''}${x.freed ? `, freed ${x.freed}` : ''}${x.camps ? `, closed ${x.camps} gate${x.camps > 1 ? 's' : ''}` : ''}</p>${x.level[1] > x.level[0] ? `<p class="gold">Level ${x.level[0]} → ${x.level[1]}</p>${x.learnt ? `<p class="rare"><b>Learned ${esc(x.learnt)}</b></p>` : ''}` : ''}<p class="${x.hurt ? 'bad' : 'good'}">${x.down ? `Went down${x.by ? ` to ${esc(x.by)}` : ''}: ` : ''}${x.hurt ? `${days(x.hurt)} in a bed` : 'Fit to go again'}</p>${x.honour ? '<p class="gold">★ Has earned an honour</p>' : ''}</div></li>`; }).join('')}</ul>
      ${r.won ? '' : `<p class="soft">Still standing: ${r.standing.map((u) => `${esc(u.name)} (${u.hp} of ${u.max})`).join(', ')}.</p>`}${further(s, r)}<div class="acts">${btn('closerep', r.kind === 'mission' ? 'Ride home' : 'Continue', {}, { cls: 'go' })}</div></div>`;
  }
  function end(s, ui) {
    const used = S.fighters(s).filter((p) => p.fights).sort((a, b) => b.fights - a.fights), v = Object.entries(s.tally?.visits ?? {}).sort((a, b) => b[1] - a[1]), T = s.tally ?? {};
    return `<div class="paint back"${ui.art(s.over.won ? 'castle' : 'siege')}></div><div class="over-page end ${s.over.won ? 'won' : 'lost'}"><h1>${s.over.won ? 'The realm is safe' : s.over.why === 'threat' ? 'The realm has fallen' : 'The castle has fallen'}</h1><p>${esc(s.log.at(-1).text)}</p>
      <div class="sum"><span><b>${s.count.won}</b> missions won</span><span><b>${s.count.lost}</b> lost</span><span><b>${s.count.missed}</b> let go</span><span><b>${used.length}</b> of ${S.fighters(s).length} fighters fought</span><span><b>${T.choices ?? 0}</b> choices you made</span><span><b>${Math.round((T.ms ?? 0) / 60000)}</b> minutes played</span></div>
      <ul class="used">${used.map((p) => `<li>${face(p, 'mid')}<b>${esc(p.name)}</b><span>${p.fights} fight${p.fights > 1 ? 's' : ''}, ${p.deeds.kills} beaten</span></li>`).join('')}</ul>${v.length ? `<p class="soft">Places you visited: ${v.map(([k, n]) => `${esc(FACILITIES[k]?.name ?? k)} ${n}`).join(', ')}.</p>` : ''}
      <div class="acts">${btn('again', 'A new campaign', {}, { cls: 'go' })}${btn('leave', 'Leave')}</div></div>`;
  }
  function start(ui) {
    const s = ui.saved, d = s && S.dateOf(D, s.day);
    return `<div class="start"><div class="paint"${ui.art('castle')}></div><div class="sbox"><h1>Royal Squad</h1><h2>The castle, with fights in 3D</h2><p>A castle, fifteen fighters, and two years until the Warlord comes. Send squads out, train and arm the rest, and keep the threat down until then. The clock only runs when you press Play.</p><div class="acts">${s ? btn('resume', `Continue: ${d.day} ${d.month}, year ${d.year}`, {}, { cls: 'go' }) : ''}${btn('new', s ? (ui.sure ? 'Lose the saved one?' : 'Start again') : 'Begin', {}, { cls: s ? '' : 'go' })}</div><p class="soft">It saves as you go. Other versions: <a href="./castle.html">the castle with 2D fights</a>, <a href="./">the auto-battler</a>, <a href="./grid.html">one grid fight</a>, <a href="./grid-era.html">one era</a>.</p></div></div>`;
  }
  return { help, lesson, trained, top, home, room, rail, notice, walls, report, end, start };
}
export { cap, letter, CASTLE };
