// Draws any card the sim holds (s.pending), in the framed-portrait look (DESIGN.md): the title on
// a ribbon over the subject's framed portrait (two smaller frames for a pair), the name on a
// brass plate, the reveal on a scroll, the options as ribbon banners. Shows only what the sim
// decided; picking an option calls onPick(index). The reveal beat (The gift wakes, Coming of
// age) is timed by the dynasty screen through CSS variables on the card (see dynasty.js).
import { portraitImg, shieldSvg } from './portrait.js';
import { regulars, reactions, pushedOut, waits, fighterStats } from '../dynasty/kit.js';
import { actionHtml, actionText, actionShort } from '../dynasty/action-text.js';
import { giftPool } from '../dynasty/library.js';
import { eraOf, isBossYear } from '../dynasty/eras.js';
import { shownStats, letter, geneStat } from '../dynasty/people.js';
import { figure, astro, nameplate, tags as factTags } from '../vesper/stage.js';
import { gearIcon, goldHtml, gearIcons, gearChip } from './gear-view.js';
import { RARITY } from '../combat/depth.js';
import { asClass, afterPick } from '../dynasty/sim.js';
import { esc, person, pct, rating, ratingBadge, giftsShown, giftColors, giftNames, statGrade, reactChance, signHtml, signChip, signChips, signsOf, chip, infoBtn, outWhy, downsNote } from './shared.js';

const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];
const NO_PICK = new Set(['wedorparted', 'downed']);
const GROWTH = new Set(['firststeps', 'giftwakes', 'squire', 'comingofage', 'seasoned', 'mastery', 'drill', 'drillpick']); // the cards where someone grows: their Rating stands on them (Brian, 2026-12-23)
export const BEAT_CARDS = new Set(['giftwakes', 'comingofage']);

// What this pick does to their Rating: "D+ → C-" (eight-year era, grown-ups). Brian's note on seeing the rank while choosing growth.
const MOVES = new Set(['seasoned', 'mastery', 'drillpick']);
export function rateMove(data, s, card, o) {
  if (!data.real || !MOVES.has(card.type)) return null;
  const from = rating(data, s, person(s, card.subject)).value, n = afterPick(data, s, card, o), to = rating(data, n.s, n.p).value;
  return from && to ? [from, to] : null;
}
const CONDITIONAL = new Set(['tactician', 'inspiring', 'teacher']); // worth something only with others, so a Rating cannot show it
const rateHtml = (m, o) => (m ? `<b class="opt-rate">${CONDITIONAL.has(o?.trait ?? o?.kind) ? 'Not counted in the Rating' : m[0] === m[1] ? `Rating stays ${m[0]}` : `Rating ${m[0]} → ${m[1]}`}</b>` : '');
// When a child can first fight, so what is spent on them is spent knowingly.
export function agesInto(s, p) {
  const y = s.year + 16 - p.age;
  return y > s.years ? `They come of age after year ${s.years}: too young to fight.` : `They come of age in year ${y}.`;
}
const kidLine = (data, s, p) => `${signsOf(data, p).map((g) => `<div class="v-kidsign">${signChip(data, g.id)} ${esc(g.text)}</div>`).join('')}<p class="v-small">${agesInto(s, p)}</p>`; // what they were born with, on every card of childhood
const TITLES = { wed: 'They wed', parted: 'They part' };
const titleOf = (s, card) => (card.type === 'downed' && card.dies ? 'Fallen' : card.type === 'wedorparted' ? TITLES[card.result] : card.type === 'stepsdown' ? `${person(s, card.subject).name} joins the fighters` : card.title);

export function renderCard(root, { data, s, card, onPick }) {
  const C = data.content;
  const p = card.subject ? person(s, card.subject) : null;
  const p2 = card.subject2 ? person(s, card.subject2) : null;
  const meta = C.MILESTONES[card.type] ?? C.EVENTS[card.type] ?? {};
  // The gift wakes shows the gift it reveals; any other card shows only what was revealed before.
  const shown = (x) => (x === p && card.type === 'giftwakes' ? x.genes.expressed : giftsShown(x));
  const gifts = shown(p);
  const colors = giftColors(C, gifts);
  const pair = !!p2;

  const frame = (x, small) => `<figure class="portrait${small ? ' portrait-half' : ''}">${portraitImg(C, x, giftColors(C, shown(x)), giftNames(C, shown(x)))}<figcaption>Stand-in portrait</figcaption></figure>`;
  const plate = (x) => {
    const house = C.HOUSES[x.house];
    return `<button class="plate who-plate" type="button" data-person="${esc(x.id)}" aria-label="${esc(x.name)}: open their character card"><span class="name">${esc(x.name)}</span><span class="meta">Age ${x.age} · ${shieldSvg(house?.color ?? 'var(--color-line)')} ${esc(house?.name ?? '')}<span class="plate-more">Card ›</span></span></button>`;
  };
  const parents = p && !pair ? p.parents.map((id) => person(s, id)).filter(Boolean) : [];

  const reveal = revealHtml(data, s, card, p, p2);
  const opts = card.options.map((o, i) => optionHtml(data, s, card, o, i)).join('');
  const tagsUsed = [...new Set(card.options.flatMap((o) => o.tags ?? []))];
  const pickLabel = NO_PICK.has(card.type) ? '' : meta.pick ?? PICK_LABEL[card.type] ?? 'Choose';

  const kin = parents.length ? `<div class="parents">Child of ${parents.map((x) => `${esc(x.name)}${giftsShown(x).length ? ` (${esc(C.DOMAINS[x.genes.expressed[0]].name)})` : ''}`).join(' and ')}</div>` : '';
  // Eight-year era: the person is the layout (src/vesper). Same card, same parts; the figure and the name take the frame's place.
  const left = data.real ? `<header class="card-title"><h2>${esc(titleOf(s, card))}</h2></header>
      ${p ? `${astro()}${figure(C, p, gifts)}${pair ? figure(C, p2) : ''}${pair ? `<div class="v-pair">${[p, p2].map((x) => nameplate(x, [x.discipline ? C.DISCIPLINES[x.discipline].name : null, `Age ${x.age}`])).join('')}</div>` : nameplate(p, factTags(C, p, card.type === 'giftwakes'))}${kin}` : ''}` : null;

  root.innerHTML = `
  <article class="card${pair ? ' pair' : ''}${p ? '' : ' no-subject'}" data-type="${card.type}"${card.dies ? ' data-dies' : ''}${colors[0] ? ` style="--gift:${colors[0]}"` : ''}>
    <div class="card-left">
      ${left ?? `<header class="ribbon card-title"><h2>${esc(card.title)}</h2></header>
      ${pair ? `<div class="portrait-pair">${frame(p, true)}${frame(p2, true)}</div>` : p ? frame(p) : ''}`}
    </div>
    <div class="card-right">
      ${data.real ? '' : p ? `<section class="subject">
        ${pair ? `<div class="plates">${plate(p)}${plate(p2)}</div>` : plate(p)}
        ${parents.length ? `<div class="parents">Child of ${parents.map((x) => `${esc(x.name)}${giftsShown(x).length ? ` (${esc(C.DOMAINS[x.genes.expressed[0]].name)})` : ''}`).join(' and ')}</div>` : ''}
      </section>` : ''}
      ${reveal ? `<section class="reveal">${data.real && GROWTH.has(card.type) ? ratingBadge(data, s, p) : ''}${reveal}</section>` : ''}
      ${card.placeholder && data.real ? '<p class="placeholder-flag">Placeholder rewards: their form is still open</p>' : card.placeholder ? '<p class="placeholder-flag">Placeholder: the form of rewards is still open</p>' : ''}
      ${pickLabel ? `<div class="ribbon pick-label"><span>${esc(pickLabel)}</span></div>` : ''}
      <ol class="options${NO_PICK.has(card.type) ? ' continue-only' : ''}">${opts}</ol>
      ${tagsUsed.length && !data.real ? `<dl class="tag-legend">${tagsUsed.map((t) => `<div><dt><span class="tag">${esc(C.CLASS_TAGS[t].name)}</span></dt><dd>${esc(C.CLASS_TAGS[t].text)}</dd></div>`).join('')}</dl>` : ''}
    </div>
  </article>`;
  root.querySelectorAll('.option').forEach((b) => b.addEventListener('click', () => onPick(Number(b.dataset.i))));
}

// Pick labels for event cards (the pitch names the milestone picks only). *(my call)*
const PICK_LABEL = { stepsdown: 'Who steps down', growingclose: 'Guide them', childborn: 'Who takes the year off', anotherchild: 'Another child?', recruiting: 'Take one recruit', spoils: 'Take one', rally: 'Rally the family', shop: 'For sale', training: 'Who trains?', drill: 'How?', drillpick: 'Which?', secondchance: 'Who learns something more?' };
const DEPTH = new Set(['spoils', 'rally', 'shop', 'training', 'secondchance', 'drill', 'drillpick']); // the cards of gold, equipment and training

function optionHtml(data, s, card, o, i) {
  const C = data.content;
  if (NO_PICK.has(card.type)) {
    return `<li><button class="option continue" data-i="${i}" type="button"><span class="opt-body"><span class="opt-text">${esc(o.text)}</span><span class="opt-label">Continue</span></span></button></li>`;
  }
  if (data.real && DEPTH.has(card.type)) return depthOption(data, s, card, o, i);
  const who = o.recruit ?? (o.fighter ? person(s, o.fighter) : o.parent ? person(s, o.parent) : null);
  if (o.learns) return classOption(data, s, card, o, i); // eight-year era: the class card says what they would start with
  if (o.kind === 'unlock') return `<li><button class="option unlock" data-i="${i}" type="button"><span class="opt-num">${ROMAN[i] ?? i + 1}</span><span class="opt-body"><span class="opt-label">${esc(o.label)}</span><span class="opt-disc">Learn a ${esc(o.type)}${rateHtml(rateMove(data, s, card, o), o)}</span><span class="opt-text">${actionHtml(data, o.action, fighterStats(data, person(s, card.subject), s))}${unlockNote(data, o.action, s.year, person(s, card.subject))}${pushedOut(data, person(s, card.subject), o.action) ? ` <i>Replaces ${esc(data.combat.abilities[pushedOut(data, person(s, card.subject), o.action)].name)} in the order, unless you change it.</i>` : ''}</span></span></button></li>`;
  const tags = (o.tags ?? []).map((t) => `<span class="tag" title="${esc(C.CLASS_TAGS[t]?.text ?? '')}">${esc(C.CLASS_TAGS[t]?.name ?? t)}</span>`).join(' ');
  return `<li${who ? ' class="has-who"' : ''}><button class="option" data-i="${i}" type="button">
    <span class="opt-num">${ROMAN[i] ?? i + 1}</span>
    ${who ? chip(C, who) : ''}
    <span class="opt-body"><span class="opt-label">${esc(o.label)}</span>
    ${o.discipline ? `<span class="opt-disc">${esc(o.discipline)}</span>` : ''}
    ${data.real && card.type === 'stepsdown' ? '' : data.real && o.parent ? parentText(data, s, card, who) : `<span class="opt-text">${esc(data.real ? o.text.replace('Placeholder: ', '').replace(/^./, (c) => c.toUpperCase()) : o.text)}</span>`}
    ${MOVES.has(card.type) && data.real ? `<span class="opt-disc">${o.kind === 'deed' ? 'A trait earned in battle' : card.type === 'mastery' ? 'A mastery' : o.kind === 'training' ? 'Training' : o.kind === 'rank' ? 'Their ability' : 'A trait'}${rateHtml(rateMove(data, s, card, o), o)}</span>` : ''}
    ${data.real && o.fighter && card.type === 'stepsdown' ? `<span class="opt-big">${rating(data, s, who).value ?? '?'}<i>Rating</i></span>${who.downs ? `<span class="opt-text"><b class="opt-hurt">${esc(downsNote(data, who))}</b></span>` : ''}${outWhy(s, who) ? `<span class="opt-text"><b class="opt-hurt">${esc(outWhy(s, who).text.replace(/^./, (c) => c.toUpperCase()))} this year</b></span>` : ''}${who.married && person(s, who.partner)?.role === 'fighter' ? `<span class="opt-text"><b>Married to ${esc(person(s, who.partner).name)}</b>: +${pct(data.pairing.marriedTogether)} damage together</span>` : ''}<span class="opt-text">${signChips(data, who)}</span><span class="opt-text su-stats">${letters(data, who)}</span><span class="opt-text">Knows ${esc([...regulars(data, who), ...reactions(data, who)].map((k) => data.combat.abilities[k].name).join(', '))}</span>` : ''}
    ${o.recruit && data.real ? `<span class="opt-text">${signsOf(data, who).map((g) => `${signChip(data, g.id)} ${esc(g.text)}`).join('<br>')}</span>` : ''}${tags ? `<span class="opt-tags">${tags}</span>` : ''}</span>
  </button>${who ? infoBtn(who) : ''}</li>`;
}

// Equipment, boons and training. One row each: what it is, what it does, what it costs or changes.
function depthOption(data, s, card, o, i) {
  const AB = data.combat.abilities, p = card.subject ? person(s, card.subject) : null, row = (cls, mark, body, off = false) => `<li${cls ? ` class="${cls}"` : ''}><button class="option${o.gear ? ` gear ${data.combat.gear[o.gear].rarity}` : ''}" data-i="${i}" type="button"${off ? ' disabled data-dear' : ''}>${mark}<span class="opt-body">${body}</span></button>${o.fighter ? infoBtn(person(s, o.fighter)) : ''}</li>`, num = `<span class="opt-num">${ROMAN[i] ?? i + 1}</span>`;
  if (o.kind === 'back' || o.kind === 'leave') return row('v-plain', '', `<span class="opt-label">${o.kind === 'back' ? '‹ Back' : esc(o.label)}</span>`);
  if (o.gear) { const have = [...s.stash, ...s.people.flatMap((x) => x.gear ?? [])].filter((g) => g.id === o.gear).length;
    return row('', `<span class="g-i ${data.combat.gear[o.gear].rarity}">${gearIcon(o.gear)}</span>`, `<span class="opt-label">${esc(o.label)}</span><span class="opt-disc">${RARITY[data.combat.gear[o.gear].rarity]}${have ? ` · you have ${have === 1 ? 'one' : have}` : ''}${o.price ? `<b class="opt-rate">${o.price} gold${o.dear ? ': not enough' : ''}</b>` : ''}</span><span class="opt-text">${esc(o.text)}.</span>`, o.dear); }
  if (o.fighter) { const f = person(s, o.fighter);
    return row('has-who', `${num}${chip(data.content, f)}`, `<span class="opt-label">${esc(o.label)}</span><span class="opt-disc">${esc(data.content.DISCIPLINES[f.discipline].name)}, ${f.age}${outWhy(s, f) ? ` · ${esc(outWhy(s, f).text)} this year` : ''}</span><span class="opt-text">${signChips(data, f)}${gearIcons(data, f)}</span><span class="opt-big">${rating(data, s, f).value ?? '?'}<i>Rating</i></span>`); }
  const m = card.type === 'drillpick' ? rateMove(data, s, card, o) : null, who = p ? fighterStats(data, p, s) : null;
  if (o.kind === 'learn' && o.action) return row('v-lean', '', `<span class="opt-label">${esc(o.label)}</span><span class="opt-disc">${esc(o.type)}${AB[o.action].gift ? ' · Gift' : ''}${rateHtml(m, o)}</span><span class="opt-text">${actionHtml(data, o.action, who)}${o.place && o.place === o.forgets ? ` <i>In place of ${esc(AB[o.place].name)}, which they forget.</i>` : `${o.place ? ` <i>Takes ${esc(AB[o.place].name)}'s place ${o.type === 'Reaction' ? 'among those ready' : 'in the order'}.</i>` : ''}${o.forgets ? ` <i>They forget ${esc(AB[o.forgets].name)}.</i>` : ''}`}</span>`);
  if (o.kind === 'master' && o.action) return row('v-lean', '', `<span class="opt-label">${esc(o.label)}</span><span class="opt-disc">${esc(o.type)}${p.order.includes(o.action) || p.react.includes(o.action) ? ' · in use' : ''}${rateHtml(m, o)}</span><span class="opt-text">${o.type === 'Reaction' ? `${actionHtml(data, o.action, who)} <i>Fires ${reactChance(data, { ...p, honed: [...(p.honed ?? []), o.action] }, o.action)}% of the time, not ${reactChance(data, p)}%.</i>` : `${actionHtml(data, o.action, { ...who, honed: [...(p.honed ?? []), o.action] })} <i>Was ${esc(actionShort(data, o.action, who))}.</i>`}</span>`);
  if (o.kind === 'stat' && o.stat) { const to = afterPick(data, s, card, o); return row('', num, `<span class="opt-label">${esc(o.label)} ${esc(statGrade(data, p, o.stat))} → ${esc(statGrade(data, to.p, o.stat))}</span><span class="opt-disc">${o.stat === data.content.DISCIPLINES[p.discipline].main ? 'Main stat' : ''}${rateHtml(m, o)}</span><span class="opt-text">${(data.grid?.words.stats ?? STAT_DOES)[o.stat]}.</span>`); }
  return row('', num, `<span class="opt-label">${esc(o.label)}</span><span class="opt-text">${esc(o.text)}.</span>`);
}
const STAT_DOES = { might: 'Hits harder with Warrior actions', finesse: 'Acts earlier, crits and dodges more; Rogue and Hunter actions hit harder', vigor: 'More Health; Paladin actions hit harder', gift: 'Gift actions are stronger; Mage and Priest actions too' };

// What a pick is really worth, said before it is made: reactions have a limit, and the last place in the order is not always reached.
function unlockNote(data, k, year, p = null) {
  const chance = p?.signs ? reactChance(data, p) : data.combat.reactions.chance;
  const A = data.combat.abilities[k];
  if (/^At the start of combat/.test(A.text)) return ` <i>${chance}% chance, once, as the fight starts.</i>`;
  if (A.type === 'reaction') return ` <i>${chance}% chance when its moment comes; at most once a round.</i>`;
  if (waits(k)) return ' <i>Kept in reserve: put it in their order on the squad screen.</i>';
  return A.slot ? ' <i>It waits for the third turn, so it needs someone who lasts that long.</i>' + (year <= 3 ? ' <i>Most fights in the first years end sooner.</i>' : '') : ' <i>Goes first in their order; you can move it.</i>';
}
function classOption(data, s, card, o, i) {
  if (data.grid) return gridClass(data, s, card, o, i);
  const C = data.content, AB = data.combat.abilities, who = fighterStats(data, asClass(data, person(s, card.subject), o), s), of = (t) => o.learns.filter((k) => AB[k].type === t && !AB[k].gift).map((k) => { const n = actionShort(data, k, who); return n ? `${AB[k].name} (${n})` : `${AB[k].name}: ${actionText(data, k, who).replace(/\.$/, '')}`; }).join('; ');
  const tags = o.tags.map((t) => `<span class="tag" title="${esc(C.CLASS_TAGS[t].text)}">${esc(C.CLASS_TAGS[t].name)}: ${esc(C.CLASS_TAGS[t].short)}</span>`).join(' ');
  return `<li><button class="option" data-i="${i}" type="button"><span class="opt-num">${ROMAN[i]}</span><span class="opt-body"><span class="opt-label">${esc(o.label)}</span><span class="opt-disc">${C.DISCIPLINES[o.kind].row === 'F' ? 'Front row' : 'Back row'} · leans on ${esc(C.STAT_NAMES[C.DISCIPLINES[o.kind].main])}<b class="opt-rate">Rating ${rating(data, s, asClass(data, person(s, card.subject), o)).value}</b></span>
    <span class="opt-text">${esc(o.text)}.</span><span class="opt-text"><b>Actions</b> ${esc(of('regular'))} · <b>Reaction</b> ${esc(of('reaction'))}</span>${tags ? `<span class="opt-tags">${tags}</span>` : ''}</span></button></li>`;
}
// The grid era: what the class does on the board, and its one ability in this person's hands.
function gridClass(data, s, card, o, i) {
  const C = data.content, q = asClass(data, person(s, card.subject), o), who = fighterStats(data, q, s), tags = o.tags.map((t) => `<span class="tag">${esc(C.CLASS_TAGS[t].name)}: ${esc(C.CLASS_TAGS[t].short)}</span>`).join(' ');
  return `<li><button class="option" data-i="${i}" type="button"><span class="opt-num">${ROMAN[i]}</span><span class="opt-body"><span class="opt-label">${esc(o.label)}</span><span class="opt-disc">Leans on ${esc(C.STAT_NAMES[C.DISCIPLINES[o.kind].main])}<b class="opt-rate">Rating ${rating(data, s, q).value}</b></span>
    <span class="opt-text">${esc(o.text)}. ${esc(data.grid.classLine(data, q, s))}</span><span class="opt-text"><b>${esc(data.combat.abilities[o.learns[0]].name)}</b> ${actionHtml(data, o.learns[0], who)}</span>${tags ? `<span class="opt-tags">${tags}</span>` : ''}</span></button></li>`;
}
// What someone can already do, on their growth card, so the pick is made against it.
function knowsHtml(data, p, s) {
  if (data.grid) return `<div class="odds"><span class="odds-house">${esc(data.combat.abilities[p.known[0]].name)}:</span> ${actionHtml(data, p.known[0], fighterStats(data, p, s))}</div>`;
  const AB = data.combat.abilities, who = fighterStats(data, p, s), name = (k) => `<span class="odd" style="--gift:var(--color-gilt-dark)" title="${esc(actionText(data, k, who))}">${esc(AB[k].name)}</span>`;
  return `<div class="odds"><span class="odds-house">Actions:</span> ${regulars(data, p).map(name).join(' ')}</div><div class="odds"><span class="odds-house">Reactions:</span> ${reactions(data, p).map(name).join(' ')}</div>`;
}

const statLine = (data, p, keys) => keys.map((k) => `<span class="stat"><b>${esc(data.content.STAT_NAMES[k])}</b> ${esc(statGrade(data, p, k))}</span>`).join('');
const letters = (data, p) => shownStats(data, p).map((k) => `${esc(data.content.STAT_NAMES[k])} ${esc(statGrade(data, p, k))}`).join(', ');
const giftSpan = (C, g) => `<span class="odd" style="--gift:${C.DOMAINS[g].hairColor}">${esc(C.DOMAINS[g].name)}</span>`;
// What was known before this card, so the pick is made against all of it (eight-year era).
const knownBefore = (data, p, fresh) => { const old = shownStats(data, p).filter((k) => !fresh.includes(k)); return data.real && old.length ? `<div class="stats v-known"><span class="stat">Known before:</span>${statLine(data, p, old)}</div>` : ''; };

// ---- having a child: what each parent brings (eight-year era)
// An option: whose house, what gift that makes likely, and who is missing from this year's fight.
function parentText(data, s, card, x) {
  const C = data.content, h = card.giftOdds.find((o) => o.house === x.house), odds = oddChips(C, h.odds);
  const cost = x.role === 'fighter' && x.sitOutYear >= s.year ? `${data.grid && !(x.hurtUntil >= s.year) ? 'Raising a child, and out' : 'Injured and out'} ${data.grid ? 'of the next fight' : 'this year'} anyway, so it costs you nothing more` : x.role === 'fighter' ? `<b>Misses ${data.grid ? 'the next' : "this year's"} fight:</b> ${esc(C.DISCIPLINES[x.discipline].name)}, Rating ${rating(data, s, x).value ?? '?'}` : 'A mentor, so you lose no fighter';
  return `<span class="opt-text">Raised in ${esc(C.HOUSES[x.house]?.name ?? x.house)}: ${odds}</span><span class="opt-text">${cost}</span>`;
}
// Side by side: each parent's gift, the stats they were born with (what a child takes after), and what that makes of the child.
// The child's signature: each parent's, or a fresh roll by rarity. One line for both houses unless they differ by more than a point or two.
function signOddsHtml(data, s, list, a, b) {
  if (!list) return '';
  const same = list.length < 2 || [...new Set(list.flatMap((h) => Object.keys(h.parents)))].every((id) => Math.abs((list[0].parents[id] ?? 0) - (list[1].parents[id] ?? 0)) < 0.025);
  const whose = (id) => [a, b].filter((x) => x.signs?.includes(id)).map((x) => `${esc(x.name)}'s`).join(' and ');
  const line = (h) => { const F = h.fresh; return `<div class="sign-odds"><div class="odds-house">The child's signature${same ? '' : `, raised in ${esc(data.content.HOUSES[h.house].name)}`}</div><ul>${Object.entries(h.parents).sort((x, y) => y[1] - x[1]).map(([id, c]) => `<li><b class="so-n">${pct(c)}</b> <span>${whose(id)} ${signChip(data, id)}: ${esc(data.combat.signs[id].text)}</span></li>`).join('')}<li><b class="so-n">${pct(F.common + F.rare + F.epic)}</b> <span>a new one: <span class="sign-c rare">rare ${pct(F.rare)}</span>, <span class="sign-c epic">epic ${pct(F.epic)}</span></span></li><li><b class="so-n">${pct(h.double)}</b> <span>two signatures at once</span></li></ul></div>`; };
  return (same ? list.slice(0, 1) : list).map(line).join('');
}
function parentsTable(data, s, a, b, born = 0, oddsList = null) { // born: the year the child would be born
  const y = born + 16, card = y > s.years ? `A child born now comes of age after year ${s.years}: too young to fight.` : '';
  const C = data.content, L = (g) => letter(data.ui.letters.stat, geneStat(data, g)), both = [a, b], known = both.map((x) => shownStats(data, x));
  const cell = (x, i, k) => (known[i].includes(k) ? `<td class="${x.genes.stats[k] >= (data.genes.child ? 5 : 4) ? 'hi' : ''}">${L(x.genes.stats[k])}</td>` : '<td>?</td>');
  const child = (k) => { if (!known.every((l) => l.includes(k))) return '<td>?</td>'; const m = Math.max(a.genes.stats[k], b.genes.stats[k]), G = data.genes, to = (n) => L(Math.min(G.cap, m + n)); return `<td class="kid"><b>${to(G.child[0])}</b> <span>or ${to(Math.max(...G.child))}</span></td>`; };
  return `<table class="kin-t"><thead><tr><th></th>${both.map((x) => `<th>${esc(x.name)}</th>`).join('')}<th>The child</th></tr></thead><tbody>
    <tr data-row="domain"><th>Gift</th>${both.map((x) => `<td>${x.genes.expressed.map((g) => giftSpan(C, g)).join(' ')}</td>`).join('')}<td class="kid"><span>one of theirs, most likely</span></td></tr>
    ${C.STATS.map((k) => `<tr><th>${esc(C.STAT_NAMES[k])}</th>${both.map((x, i) => cell(x, i, k)).join('')}${child(k)}</tr>`).join('')}</tbody></table>
    ${signOddsHtml(data, s, oddsList, a, b)}
    <p class="v-small">Grades they were born with, before any training. A child is born better than the better parent; bold is likeliest.${card ? ` ${card}` : ''}</p>`;
}

// The full reveal at 16: what was hidden until now stands out, then what was known, their signature and the gift action they were dealt.
function comingOfAge(data, s, p, r, label) {
  const fresh = r.stats ?? [], old = data.content.STATS.filter((k) => !fresh.includes(k)), who = fighterStats(data, { ...p, discipline: 'warrior', order: [], react: [] }, s);
  return `${label(fresh.length ? 'Now you know' : 'Everything about them')}${fresh.length ? `<div class="stats full v-new">${statLine(data, p, fresh)}</div>` : ''}<div class="stats full v-old">${statLine(data, p, old)}</div>
    ${signHtml(data, p)}${p.gifted.map((k) => `<div class="gift-ability"><b>${esc(data.combat.abilities[k].name)}</b> (their gift action, any class) ${actionHtml(data, k, who)}</div>`).join('')}
    ${s.people.filter((x) => x.role === 'fighter').length >= data.roster.fighterCap ? `<p class="v-warn">Your ${data.roster.fighterCap} fighter places are full. When ${esc(p.name)} joins, you choose someone to retire.</p>` : ''}`;
}
// The scroll: what the card reveals, in words. Only what the sim put on the card or has revealed.
function revealHtml(data, s, card, p, p2) {
  const C = data.content;
  const label = (t) => `<div class="reveal-label">${esc(t)}</div>`;
  const r = card.reveal ?? {};
  switch (card.type) {
    case 'firststeps': return `${label(C.MILESTONES.firststeps.reveal)}<div class="stats">${statLine(data, p, r.stats)}</div>${data.real ? kidLine(data, s, p) : ''}`;
    // The gift and its Gift grade together (Brian, 2026-12-07); one Gift grade even for a dual.
    case 'giftwakes': return label(C.MILESTONES.giftwakes.reveal) + r.gift.map((g, i) => {
      const d = C.DOMAINS[g];
      return `<div class="gift" style="--gift:${d.hairColor}">
        <div class="gift-name">${esc(d.name)}${C.cloaks ? '' : `<span class="gift-hair">${esc(d.hair)}</span>`}${i === 0 ? statLine(data, p, r.stats).replace('class="stat"', 'class="stat gift-grade"') : ''}</div>
        ${data.real ? `<div class="gift-ability">${data.grid ? data.grid.words.gift : `At 16 they get one of these: ${giftPool(data, g, 'start').map((k) => `<b>${esc(data.combat.abilities[k].name)}</b>`).join(', ').replace(/, ([^,]*)$/, ' or $1')}. More can be learned later.`}</div>` : `<div class="gift-ability"><b>${esc(d.ability.name)}</b> ${esc(d.ability.text)}</div>`}
        <div class="gift-id">${esc(d.identity)}</div>
      </div>`;
    }).join('') + knownBefore(data, p, r.stats) + (data.real ? kidLine(data, s, p) : '');
    case 'squire': return `${label(C.MILESTONES.squire.reveal)}<div class="stats">${r.stats.length ? statLine(data, p, r.stats) : `All known already: ${statLine(data, p, C.STATS)}`}</div>${r.stats.length ? knownBefore(data, p, r.stats) : ''}${data.real ? kidLine(data, s, p) : ''}${data.real ? p.genes.expressed.map((g) => `<div class="gift-ability" data-domain="${g}"><b>Gift:</b> ${giftSpan(C, g)}</div>`).join('') : ''}`;
    case 'comingofage': {
      const traits = p.traits.map((t) => C.TRAITS[t]).filter(Boolean);
      if (data.real) return comingOfAge(data, s, p, r, label);
      return `${label(C.MILESTONES.comingofage.reveal)}
        <div class="stats full">${statLine(data, p, C.STATS)}</div>
        <div class="traits">${traits.length ? traits.map((t) => `<span class="trait"><b>${esc(t.name)}</b> ${esc(t.text)}</span>`).join('') : '<span class="trait">No innate traits</span>'}</div>`;
    }
    case 'seasoned': case 'mastery': {
      const d = card.type === 'seasoned' ? r.deeds : r.career;
      const parts = [['battles', 'battles'], ['kills', 'kills'], ['downs', 'times downed'], ['saves', 'saves'], ['untouched', 'battles untouched'], ['avenged', 'avenged'], ['bossKills', 'boss kills'], ['lastStanding', 'last standing'], ['turned', 'reactions that turned a fight']].filter(([k]) => d?.[k]).map(([k, w]) => `<span class="stat"><b>${d[k]}</b> ${data.real && d[k] === 1 ? w.replace(/^(battle|kill|time|save|boss kill|reaction)s\b/, '$1') : w}</span>`);
      const cls = p.discipline ? `<div class="reveal-sub">${esc([...new Set(p.genes.expressed.map((g) => C.CLASSES[g][p.discipline].name))].join(' / '))}</div>` : '';
      return `${label(card.type === 'seasoned' ? 'Deeds so far' : C.MILESTONES.mastery.reveal)}${cls}<div class="stats">${parts.join('') || '<span class="stat">No battles yet</span>'}</div>${data.real ? `<div class="stats">${statLine(data, p, shownStats(data, p))}</div>${signHtml(data, p)}${knowsHtml(data, p, s)}` : ''}`;
    }
    case 'stepsdown': return data.real ? `${label('Your fighter places are full')}<p>${esc(p.name)} takes a place, so <b>one of these fighters retires</b>. It can be anyone. ${data.grid ? '' : 'You lose their actions, so look at what each can do. '}${esc(card.options[0].text.replace(/^Retires and /, 'Whoever goes '))}.${isBossYear(data, s.year + 1) ? ' <b>The boss is next year.</b>' : ''}</p>` : `${label('The roster is full')}<p>${esc(p.name)} comes of age. One of the three oldest fighters retires: a mentor if a slot is free.</p>`;
    case 'growingclose': return `${label(C.EVENTS.growingclose.name)}<div class="stats"><span class="stat"><b>Bond</b> ${Math.round(card.bond * 10) / 10}</span><span class="stat"><b>Marriage odds</b> ${pct(card.marryOdds)}</span></div>${data.real ? `<p class="v-small">In the same squad, a married pair hits ${pct(data.pairing.marriedTogether)} harder.</p>` + parentsTable(data, s, p, p2, s.year + 1, card.signOdds) : ''}${oddsHtml(C, card.giftOdds)}`;
    case 'anotherchild': return data.real ? `${label('What each parent passes on')}${parentsTable(data, s, p, p2, s.year, card.signOdds)}` : `${label('A married pair')}${oddsHtml(C, card.giftOdds)}`;
    case 'childborn': return data.real ? `${label('What each parent passes on')}${parentsTable(data, s, p, p2, s.year, card.signOdds)}<p class="v-small">Whoever raises the child gives them their house, and that house\'s gift is likelier to show.</p>` : `${label('A child is born')}<p>To ${esc(p.name)} and ${esc(p2.name)}. The child joins the house of the parent who rears them.</p>`;
    case 'wedorparted': return data.real ? `${label(card.result === 'wed' ? 'Married' : 'Separate ways')}<p>${esc(card.options[0].text)}${![card.subject, card.subject2].every((id) => person(s, id).role === 'fighter') ? '' : card.result === 'wed' ? ` In the same squad, a married pair hits ${pct(data.pairing.marriedTogether)} harder.` : s.year + data.pairing.separatedApartYears - 1 >= s.years ? ' They cannot be in the same squad again.' : ` They cannot be in the same squad until year ${s.year + data.pairing.separatedApartYears}.`}</p><div class="stats"><span class="stat">It was ${pct(card.marryOdds)} likely they would marry</span></div>` : `${label(card.result === 'wed' ? 'Wed' : 'Parted')}<p>${esc(card.options[0].text)}</p><div class="stats"><span class="stat"><b>The odds were</b> ${pct(card.marryOdds)} to marry</span></div>`;
    case 'recruiting': if (card.freed) return `${label('Free again')}<p>You set ${card.candidates.length === 1 ? 'one captive' : 'two captives'} free, and ${card.candidates.length === 1 ? 'they want' : 'both want'} to fight for you. One can join the family.</p>`; { const free = data.roster.fighterCap - s.people.filter((x) => x.role === 'fighter').length; return `${label(C.EVENTS.recruiting.name)}<p>${free} ${data.real && free === 1 ? 'place' : 'places'} free among the fighters. ${data.real ? 'Some stats are hidden.' : 'Genes partly hidden.'}</p>`; }
    case 'downed': if (data.real && card.dies) { const kids = s.people.filter((x) => x.parents.includes(p.id) && x.role !== 'dead'), w = [p.partner && person(s, p.partner)].find((x) => x && x.role !== 'dead'), d = p.deeds, n = (k, one, many) => (k ? `<span class="stat"><b>${k}</b> ${k === 1 ? one : many}</span>` : '');
      return `${label('Remembered')}<p>${esc(p.name)} fell for the third time, and did not get up. They were ${p.age}.</p><div class="stats">${n(d.battles, 'battle', 'battles')}${n(d.kills, 'kill', 'kills')}${n(d.saves, 'life saved', 'lives saved')}</div>${w || kids.length ? `<p>Leaves behind ${[w && esc(w.name), ...kids.map((k) => esc(k.name))].filter(Boolean).join(', ').replace(/, ([^,]*)$/, ' and $1')}.</p>` : ''}`; }
      return `${label(card.dies ? 'Fallen' : 'Downed')}<p>${esc(card.options[0].text)}</p><div class="stats"><span class="stat"><b>Times downed</b> ${p.downs}</span></div>`;
    case 'spoils': if (data.real) return `${label(card.boss ? 'The boss is beaten' : 'You won')}<p>${goldHtml(`+${card.gold}`)} You have ${s.gold} gold now, and one of these three pieces is yours. Give it to someone on ${data.grid ? '' : 'the squad screen or '}their character card.</p>${storesLine(data, s)}`;
      return `${label('After a won battle')}<p>One reward for next year's battle.</p>`;
    case 'rally': return `${label('You lost, and pull together')}<p>${goldHtml(`+${card.gold}`)} You have ${s.gold} gold now. One of these helps you turn it around.</p>`;
    case 'shop': return `${label('Your purse')}<p class="v-purse">${goldHtml(s.gold)}</p><p>The shop comes in years ${data.real.economy.shopYears.map((y) => y + (eraOf(data, s.year) - 1) * data.era.bossEvery).join(' and ')} of this era. ${card.bought.length ? `Bought: ${card.bought.map((id) => `<b>${esc(data.combat.gear[id].name)}</b>`).join(', ')}.` : 'Buy as much as you can pay for.'}</p>${storesLine(data, s)}`;
    case 'training': return `${label('Every two years')}<p>One fighter trains hard this year: ${data.grid ? 'a better stat, or their ability mastered' : 'a new action, a better stat, or an action mastered'}. Put it into the one you build around, or turn someone into something else.</p>`;
    case 'secondchance': return `${label('After the loss')}<p>One fighter gets a growth moment more this year.</p>`;
    case 'drill': case 'drillpick': return `${label(card.how === 'learn' ? 'Their library' : `${p.name} as they are`)}<div class="stats">${statLine(data, p, data.content.STATS)}</div>${signHtml(data, p)}${knowsHtml(data, p, s)}${card.how === 'learn' ? '' : p.honed?.length ? `<div class="odds"><span class="odds-house">Mastered:</span> ${p.honed.map((k) => esc(data.combat.abilities[k].name)).join(', ')}</div>` : ''}`;
    default: return '';
  }
}
const storesLine = (data, s) => { const l = s.people.filter((x) => x.gear?.length).map((x) => `${esc(x.name)}: ${x.gear.map((g) => gearChip(data, g)).join(', ')}`); if (s.stash.length) l.push(`In the stores: ${s.stash.map((g) => gearChip(data, g)).join(', ')}`); return l.length ? `<p class="v-small v-carry">${l.join(' · ')}</p>` : ''; };

const oddChips = (C, odds) => odds.map((o) => `<span class="odd" style="--gift:${C.DOMAINS[o.gift.split('+')[0]].hairColor}">${esc(o.gift.split('+').map((x) => C.DOMAINS[x].name).join(' + '))} ${pct(o.chance)}</span>`).join(' ');
function oddsHtml(C, byHouse) {
  return byHouse.map((h) => `<div class="odds"><span class="odds-house">Raised in ${esc(C.HOUSES[h.house]?.name ?? h.house)}:</span> ${oddChips(C, h.odds)}</div>`).join('');
}
