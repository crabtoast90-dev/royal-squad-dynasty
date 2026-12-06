// Draws one card from the sim's pending card, in the framed-portrait look (DESIGN.md): the title
// on a ribbon over the subject's framed portrait, the name on a brass plate, the reveal on a
// scroll, the options as ribbon banners. Shows only what the sim decided; picking an option calls
// onPick(index). Lane A extends this with every card type and the reveal beats.
import { portraitImg, shieldSvg } from './portrait.js';

const esc = (t) => String(t).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' })[c]);
const ROMAN = ['I', 'II', 'III', 'IV', 'V', 'VI'];

export function renderCard(root, { data, s, card, onPick }) {
  const C = data.content;
  const p = card.subject ? s.people.find((x) => x.id === card.subject) : null;
  const house = p ? C.HOUSES[p.house] : null;
  const giftShown = p && (p.revealed.gift || card.type === 'giftwakes');
  const gifts = giftShown ? p.genes.expressed : [];
  const giftColors = gifts.map((g) => C.DOMAINS[g].hairColor);
  const giftNames = gifts.map((g) => esc(C.DOMAINS[g].name));
  const parents = p ? p.parents.map((id) => s.people.find((x) => x.id === id)).filter(Boolean) : [];
  const revealLabel = C.MILESTONES[card.type]?.reveal ?? '';

  let reveal = '';
  if (card.type === 'giftwakes') {
    reveal = gifts.map((g) => {
      const d = C.DOMAINS[g];
      return `<div class="gift" style="--gift:${d.hairColor}">
        <div class="gift-name">${esc(d.name)}<span class="gift-hair">${esc(d.hair)}</span></div>
        <div class="gift-ability"><b>${esc(d.ability.name)}</b> ${esc(d.ability.text)}</div>
        <div class="gift-id">${esc(d.identity)}</div>
      </div>`;
    }).join('');
  }

  root.innerHTML = `
  <article class="card" data-type="${card.type}"${giftColors[0] ? ` style="--gift:${giftColors[0]}"` : ''}>
    <div class="card-left">
      <header class="ribbon card-title"><h2>${esc(card.title)}</h2></header>
      ${p ? `<figure class="portrait">${portraitImg(C, p, giftColors, giftNames)}<figcaption>Stand-in portrait</figcaption></figure>` : ''}
    </div>
    <div class="card-right">
      ${p ? `<section class="subject">
        <div class="plate">
          <div class="name">${esc(p.name)}</div>
          <div class="meta">Age ${p.age} · ${shieldSvg(house?.color ?? '#555')} ${esc(house?.name ?? '')}</div>
        </div>
        ${parents.length ? `<div class="parents">Child of ${parents.map((x) => `${esc(x.name)} (${esc(C.DOMAINS[x.genes.expressed[0]].name)})`).join(' and ')}</div>` : ''}
      </section>` : ''}
      ${reveal || revealLabel ? `<section class="reveal">${revealLabel ? `<div class="reveal-label">${esc(revealLabel)}</div>` : ''}${reveal}</section>` : ''}
      <div class="ribbon pick-label"><span>${esc(C.MILESTONES[card.type]?.pick ?? 'Choose')}</span></div>
      <ol class="options">
        ${card.options.map((o, i) => `<li><button class="option" data-i="${i}" type="button">
          <span class="opt-num">${ROMAN[i] ?? i + 1}</span>
          <span class="opt-body"><span class="opt-label">${esc(o.label)}</span>
          <span class="opt-text">${esc(o.text)}</span>
          ${(o.tags ?? []).map((t) => `<span class="tag">${esc(C.CLASS_TAGS[t]?.name ?? t)}</span>`).join('')}</span>
        </button></li>`).join('')}
      </ol>
    </div>
  </article>`;
  for (const b of root.querySelectorAll('.option')) b.addEventListener('click', () => onPick(Number(b.dataset.i)));
}
