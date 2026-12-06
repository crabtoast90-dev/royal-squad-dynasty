// Look mockup 3, "Stained glass": the card is an arched window. Lead lines between panes, a
// border of real-looking glass (AI-generated placeholder texture), the portrait set in the
// central lancet under a halo of the gift's color; text on pale painted glass; the tutors are
// three lower panes that light up when chosen.
import { asset, esc, ROMAN, giftVars, parentsLine, shield, lookPortrait, STAND_IN } from './look-common.js';

// A strip of small glass pieces cut from the texture, each showing a different part of it.
const pieces = (n, cls) => Array.from({ length: n }, (_, i) => `<i class="look-g-piece ${cls}" style="--px:${(i * 37) % 100}%;--py:${(i * 61 + 13) % 100}%"></i>`).join('');

export function renderGlass(d) {
  const gifts = d.gifts.map((g) => `
    <div class="look-g-gift">
      <div class="look-g-gift-name">${esc(g.name)}<span class="look-g-hair">${esc(g.hair)}</span></div>
      <div class="look-g-ability"><b>${esc(g.ability.name)}</b> ${esc(g.ability.text)}</div>
      <div class="look-g-identity">${esc(g.identity)}</div>
    </div>`).join('');
  return `
  <div class="look look-g" data-look="3" style="${giftVars(d)}--look-img:url(${asset('look/glass.webp')})">
    <div class="look-bg" aria-hidden="true"></div>
    <article class="look-card look-g-window">
      <div class="look-g-arch">
        <div class="look-g-border look-g-border-l">${pieces(9, '')}</div>
        <div class="look-g-border look-g-border-r">${pieces(9, '')}</div>
        <header class="look-g-title"><h2>${esc(d.title)}</h2></header>
        <div class="look-g-main">
          <figure class="look-g-lancet">
            <div class="look-g-halo" aria-hidden="true"></div>
            ${lookPortrait(d, 'look-g-portrait')}
            <figcaption>${STAND_IN}</figcaption>
          </figure>
          <div class="look-g-text">
            <div class="look-g-pane look-g-who">
              <div class="look-g-name">${esc(d.name)}</div>
              <div class="look-g-meta"><span>Age ${esc(d.age)}</span><span class="look-g-dot">·</span><span>${shield(d)} ${esc(d.house)}</span></div>
              <div class="look-g-parents">${parentsLine(d)}</div>
            </div>
            <div class="look-g-pane look-g-reveal">
              <div class="look-g-label">${esc(d.revealLabel)}</div>
              ${gifts}
            </div>
          </div>
        </div>
        <div class="look-g-pick"><span>${esc(d.pickLabel)}</span></div>
        <ol class="look-g-opts">
          ${d.options.map((o, i) => `<li><button class="look-opt look-g-opt" type="button" data-i="${i}">
            <span class="look-g-roundel">${ROMAN[i]}</span>
            <span class="look-g-opt-body"><span class="opt-label">${esc(o.label)}</span>
            <span class="opt-text">${esc(o.text)}</span>
            ${o.tags.map((t) => `<span class="look-tag">${esc(t)}</span>`).join('')}</span>
          </button></li>`).join('')}
        </ol>
        <div class="look-g-sill">${pieces(7, 'look-g-piece-sill')}</div>
      </div>
    </article>
    <div class="look-picked look-g-note" hidden></div>
  </div>`;
}
