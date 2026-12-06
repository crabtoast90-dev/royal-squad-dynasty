// Look mockup 1, "The table": a candlelit council table (AI-generated placeholder image) with the
// card dealt onto it as a worn parchment card; the tutors are three smaller cards dealt beside it.
import { asset, esc, ROMAN, giftVars, parentsLine, shield, lookPortrait, STAND_IN } from './look-common.js';

export function renderTable(d) {
  const gifts = d.gifts.map((g) => `
    <div class="look-t-gift">
      <div class="look-t-gift-name"><i class="look-t-gem" aria-hidden="true"></i>${esc(g.name)}<span class="look-t-hair">${esc(g.hair)}</span></div>
      <div class="look-t-ability"><b>${esc(g.ability.name)}</b> ${esc(g.ability.text)}</div>
      <div class="look-t-identity">${esc(g.identity)}</div>
    </div>`).join('');
  return `
  <div class="look look-t" data-look="1" style="${giftVars(d)}--look-img:url(${asset('look/table.webp')})">
    <div class="look-bg" aria-hidden="true"></div>
    <div class="look-t-layout">
      <div class="look-t-deal">
        <article class="look-card look-t-card">
          <header class="look-t-head">
            <svg class="look-t-rule" viewBox="0 0 120 10" aria-hidden="true"><path d="M2 5 H48 M72 5 H118 M60 1 L64 5 L60 9 L56 5 Z"/></svg>
            <h2>${esc(d.title)}</h2>
          </header>
          <section class="look-t-subject">
            <figure class="look-t-plate">${lookPortrait(d, 'look-t-portrait')}<figcaption>${STAND_IN}</figcaption></figure>
            <div class="look-t-who">
              <div class="look-t-name">${esc(d.name)}</div>
              <div class="look-t-meta">Age ${esc(d.age)}</div>
              <div class="look-t-meta">${shield(d)} ${esc(d.house)}</div>
              <div class="look-t-parents">${parentsLine(d)}</div>
            </div>
          </section>
          <section class="look-t-reveal">
            <div class="look-t-label">${esc(d.revealLabel)}</div>
            ${gifts}
          </section>
        </article>
      </div>
      <section class="look-t-hand">
        <div class="look-t-pick">${esc(d.pickLabel)}</div>
        <ol class="look-t-opts">
          ${d.options.map((o, i) => `<li><button class="look-opt look-t-opt" type="button" data-i="${i}">
            <span class="look-t-num">${ROMAN[i]}</span>
            <span class="opt-label">${esc(o.label)}</span>
            <span class="opt-text">${esc(o.text)}</span>
            ${o.tags.map((t) => `<span class="look-tag">${esc(t)}</span>`).join('')}
            <span class="look-t-seal" aria-hidden="true">${ROMAN[i]}</span>
          </button></li>`).join('')}
        </ol>
        <div class="look-picked look-t-note" hidden></div>
      </section>
    </div>
  </div>`;
}
