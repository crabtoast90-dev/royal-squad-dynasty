// The art direction page (art.html): numbered pictures; a tap opens one large, a second tap closes it.
import { STYLES, MOMENTS, SHEETS } from './data.js';
import './finish.js';

const $ = (id) => document.getElementById(id);
let n = 0;

function card([id, name, a, b], first) {
  n += 1;
  const who = b ? `<p class="who">${a}</p>` : '';
  return `<figure><button data-id="${id}" aria-label="Open ${name}"><img src="./art/${id}-s.webp" width="960" height="540" alt="${name}" ${first ? '' : 'loading="lazy"'}></button><figcaption><h3><b>${n}</b> ${name}</h3>${who}<p>${b ?? a}</p></figcaption></figure>`;
}

$('sheets').innerHTML = SHEETS.map((s) => card(s)).join('').replace(/<b>\d+<\/b> /g, '');
n = 0;
$('styles').innerHTML = STYLES.map((s, i) => card(s, i < 2)).join('');
$('moments').innerHTML = MOMENTS.map((s) => card(s)).join('');

const big = $('big');
document.addEventListener('click', (e) => {
  const b = e.target.closest('button[data-id]');
  if (b) {
    big.innerHTML = `<img src="./art/${b.dataset.id}.webp" alt="">`;
    big.showModal();
    const img = big.firstChild;
    img.onload = () => { big.scrollLeft = (big.scrollWidth - big.clientWidth) / 2; };
  } else if (e.target.closest('#big')) big.close();
});
