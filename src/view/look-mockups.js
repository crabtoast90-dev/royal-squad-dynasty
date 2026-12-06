// C0 look mockups: the same "The gift wakes" card in three directions (?mode=look&dir=1|2|3),
// for Brian's look score. Each direction lives in its own look-*.js and draws only what the sim
// decided; a pick calls onPick(index) and comes back as showPicked(index). Nothing here is
// final: the winning direction moves into DESIGN.md, theme.css and card-view.js after the score.
import '../look-mockups.css';
import { lookData, pickedText } from './look-common.js';
import { renderTable } from './look-table.js';
import { renderFrame } from './look-frame.js';
import { renderGlass } from './look-glass.js';

export const LOOK_DIRS = [
  { n: 1, short: 'Table', render: renderTable },
  { n: 2, short: 'Frame', render: renderFrame },
  { n: 3, short: 'Glass', render: renderGlass },
];

export function renderLook(root, { data, s, card, dir, onPick, onDir, onAgain }) {
  const look = LOOK_DIRS.find((x) => x.n === dir) ?? LOOK_DIRS[0];
  const d = lookData(data, s, card);
  root.innerHTML = `${look.render(d)}
  <nav class="look-switch" aria-label="Look mockups">
    <span class="look-switch-label">Look</span>
    ${LOOK_DIRS.map((x) => `<button class="look-switch-btn" type="button" data-dir="${x.n}" aria-pressed="${x.n === look.n}">${x.n} ${x.short}</button>`).join('')}
  </nav>`;
  for (const b of root.querySelectorAll('.look-opt')) b.addEventListener('click', () => onPick(Number(b.dataset.i)));
  for (const b of root.querySelectorAll('.look-switch-btn')) b.addEventListener('click', () => onDir(Number(b.dataset.dir)));
  return {
    dir: look.n,
    showPicked(i) {
      const lookRoot = root.querySelector('.look');
      lookRoot.classList.add('is-picked');
      for (const b of root.querySelectorAll('.look-opt')) { b.disabled = true; b.classList.toggle('chosen', Number(b.dataset.i) === i); b.blur(); }
      const box = root.querySelector('.look-picked');
      box.hidden = false;
      box.innerHTML = `<p>${pickedText(d, i)}</p><button class="look-again" type="button">Deal again</button>`;
      box.querySelector('.look-again').addEventListener('click', onAgain);
    },
  };
}
