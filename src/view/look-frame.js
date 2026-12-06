// Look mockup 2, "The framed portrait": a gilt frame (AI-generated placeholder image) holds the
// portrait as the card's centre and glows in the gift's color, sealed with the gift; the title,
// name and tutors sit on ribbons and a brass plate around it, gallery-lit on a dark wall.
import { asset, esc, ROMAN, giftVars, parentsLine, shield, lookPortrait, STAND_IN } from './look-common.js';

const ribbon = (text, cls = '') => `<div class="look-f-ribbon ${cls}"><span>${text}</span></div>`;

export function renderFrame(d) {
  const g = d.gifts[0];
  const seal = g ? `<div class="look-f-seal" aria-hidden="true"><span>${esc(g.name)}</span></div>` : '';
  const gifts = d.gifts.map((x) => `
    <div class="look-f-gift">
      <div class="look-f-gift-name">${esc(x.name)}<span class="look-f-hair">${esc(x.hair)}</span></div>
      <div class="look-f-ability"><b>${esc(x.ability.name)}</b> ${esc(x.ability.text)}</div>
      <div class="look-f-identity">${esc(x.identity)}</div>
    </div>`).join('');
  return `
  <div class="look look-f" data-look="2" style="${giftVars(d)}--look-img:url(${asset('look/frame.webp')})">
    <div class="look-bg" aria-hidden="true"></div>
    <div class="look-f-layout">
      <div class="look-f-left">
        ${ribbon(esc(d.title), 'look-f-title')}
        <figure class="look-f-frame">
          <div class="look-f-glow" aria-hidden="true"></div>
          ${lookPortrait(d, 'look-f-portrait')}
          <div class="look-f-gilt" aria-hidden="true"></div>
          ${seal}
          <figcaption>${STAND_IN}</figcaption>
        </figure>
      </div>
      <article class="look-card look-f-card">
        <div class="look-f-plate">
          <div class="look-f-name">${esc(d.name)}</div>
          <div class="look-f-meta">Age ${esc(d.age)} · ${shield(d)} ${esc(d.house)}</div>
        </div>
        <div class="look-f-parents">${parentsLine(d)}</div>
        <section class="look-f-reveal">
          <div class="look-f-label">${esc(d.revealLabel)}</div>
          ${gifts}
        </section>
        ${ribbon(esc(d.pickLabel), 'look-f-pick')}
        <ol class="look-f-opts">
          ${d.options.map((o, i) => `<li><button class="look-opt look-f-opt" type="button" data-i="${i}">
            <span class="look-f-num">${ROMAN[i]}</span>
            <span class="look-f-opt-body"><span class="opt-label">${esc(o.label)}</span>
            <span class="opt-text">${esc(o.text)}</span>
            ${o.tags.map((t) => `<span class="look-tag">${esc(t)}</span>`).join('')}</span>
          </button></li>`).join('')}
        </ol>
        <div class="look-picked look-f-note" hidden></div>
      </article>
    </div>
  </div>`;
}
