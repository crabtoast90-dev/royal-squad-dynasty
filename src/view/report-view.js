// The battle report (PLACEHOLDER battle): won or lost, each fighter's kills, downs and deeds, then
// the battle's lines in order (battleWords), repeated lines merged. Only reads s.lastBattle.
import { esc, person, chip } from './shared.js';
import { battleWords } from '../dynasty/battle.js';

// "Round 2: Maud kept Elinor from falling." three times -> "Rounds 2, 4 and 5: Maud kept Elinor from falling (3 times)."
export function mergeLines(lines) {
  const out = [];
  const seen = new Map();
  for (const line of lines) {
    const m = line.match(/^Round (\d+): (.*)$/);
    if (!m) { out.push({ text: line }); continue; }
    const key = m[2];
    if (seen.has(key)) seen.get(key).rounds.push(m[1]);
    else { const e = { key, rounds: [m[1]] }; seen.set(key, e); out.push(e); }
  }
  const list = (xs) => (xs.length < 2 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs.at(-1)}`);
  return out.map((e) => {
    if (e.text) return e.text;
    if (e.rounds.length === 1) return `Round ${e.rounds[0]}: ${e.key}`;
    return `Rounds ${list(e.rounds)}: ${e.key.replace(/\.$/, '')} (${e.rounds.length} times).`;
  });
}

export function renderReport(root, { data, s, rep, earned, onContinue }) {
  const C = data.content;
  const lines = mergeLines(battleWords(data, rep));
  const deedWords = (f) => {
    const out = [];
    if (f.bossKill) out.push('Landed the killing blow on the boss');
    if (f.saves) out.push(`Kept an ally from falling${f.saves > 1 ? ` ${f.saves} times` : ''}`);
    if (f.avenged) out.push('Avenged a fallen ally');
    if (f.lastStanding) out.push('Last one standing');
    if (f.untouched && !f.downed) out.push('Untouched');
    return out;
  };
  const row = (f) => {
    const p = person(s, f.id);
    const new_ = (earned[f.id] ?? []).map((t) => `<span class="tag">${esc(C.TRAITS[t]?.name ?? t)}</span>`).join(' ');
    return `<li><button class="rep-fighter${f.downed ? ' downed' : ''}" type="button"${p ? ` data-person="${esc(p.id)}"` : ''}>
      ${p ? chip(C, p) : ''}
      <span class="f-body">
        <span class="f-line"><b class="f-name">${esc(f.name)}</b> <span class="f-class">${esc(f.cls ?? '')}</span></span>
        <span class="f-line"><span class="rep-n">${f.kills}</span> ${f.kills === 1 ? 'kill' : 'kills'}${f.downed ? ' · <span class="rep-down">Downed</span>' : ''}</span>
        ${deedWords(f).length ? `<span class="f-line f-soft">${deedWords(f).map(esc).join(' · ')}</span>` : ''}
        ${new_ ? `<span class="f-line">Earned: ${new_}</span>` : ''}
      </span>
      <span class="rep-more" aria-hidden="true">›</span>
    </button></li>`;
  };
  root.innerHTML = `
  <section class="report" data-type="report" data-result="${rep.win ? 'won' : 'lost'}">
    <header class="ribbon card-title"><h2>The battle</h2></header>
    <div class="result ${rep.win ? 'won' : 'lost'}">${rep.win ? 'Won' : 'Lost'}</div>
    <p class="placeholder-flag">the battle is an auto-resolved stand-in, not the real combat</p>
    <section class="reveal rep-lines">
      <div class="reveal-label">How it went</div>
      ${lines.map((l) => `<p>${esc(l)}</p>`).join('')}
    </section>
    <ol class="rep-fighters">${rep.fighters.map(row).join('')}</ol>
    <div class="go-bar"><button id="continue" class="btn primary go" type="button">Continue</button></div>
  </section>`;
  root.querySelector('#continue').addEventListener('click', onContinue);
}
