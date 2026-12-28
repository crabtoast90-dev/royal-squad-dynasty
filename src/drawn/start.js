// The page before the drawn fight: which fight, and which four.
import { CAST, FIRST, FIGHTS } from './setup.js';
import { figure } from './art.js';
import './start.css';
export function choose(D, { go, last = null, said = '' }) {
  const e = document.createElement('div'); e.id = 'pick'; document.body.append(e); let cast = [...(last?.cast ?? FIRST)], which = last?.which ?? 'host'; const name = (c) => D.content.DISCIPLINES[c].name;
  const show = () => {
    e.innerHTML = `<div class="in"><h1>The castle fight, drawn</h1><p class="say">${said || 'The real fight and its real rules, with every figure, blow and spell a drawing. Pick a fight and four fighters.'}</p>
<div class="fights">${Object.entries(FIGHTS).map(([k, f]) => `<button data-f="${k}" class="${k === which ? 'on' : ''}" aria-pressed="${k === which}"><b>${f.name}</b><span>${f.text}</span></button>`).join('')}</div>
<div class="cast">${CAST.map((c) => `<button data-c="${c}" class="${c} ${cast.includes(c) ? 'on' : ''}" aria-pressed="${cast.includes(c)}"><img src="${figure(c)}" alt="" draggable="false"><b>${name(c)}</b></button>`).join('')}</div>
<div class="row"><button class="go" ${cast.length === 4 ? '' : 'disabled'}>${cast.length === 4 ? 'Fight' : `Pick ${4 - cast.length} more`}</button></div></div>`;
  };
  e.addEventListener('click', (ev) => { const b = ev.target.closest('button'); if (!b) return; if (b.dataset.f) which = b.dataset.f; else if (b.dataset.c) { const c = b.dataset.c; if (cast.includes(c)) cast = cast.filter((x) => x !== c); else { if (cast.length === 4) cast.shift(); cast.push(c); } } else { e.remove(); go({ which, cast: CAST.filter((c) => cast.includes(c)) }); return; } const y = e.scrollTop; show(); e.scrollTop = y; }); show();
}
