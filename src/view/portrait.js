// Portraits. Each character gets one picture from Brian's bank (content PORTRAITS): the
// starting roster by name, anyone born or recruited by a fixed pick from their id. The bank's
// hair does not show the gift yet, so the frame does (see portraitImg). The silhouette below is the fallback.
const BASE = import.meta.env?.BASE_URL ?? '/';

export function portraitFile(C, p) {
  const P = C.PORTRAITS;
  if (P.start[p.name]) return P.start[p.name]; // starting names are not in the NAMES pools, so no newcomer shares one
  // Born or recruited: never a portrait whose hair already matches a gift (it would give the gift away).
  const pool = Object.keys(P.bank).filter((k) => P.bank[k].sex === p.sex && !P.bank[k].hair);
  let h = 0;
  for (const ch of String(p.id)) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return pool[h % pool.length];
}

// The portrait in its gilt frame. Plain gilt until the gift is known, then the frame glows in the
// gift's color (two colors for a dual) and a seal on the bottom rail names it. data-frame carries
// the gift color(s) for the check.
// small: the chip version (lineup, next-up board, options): the same frame, a plain seal gem.
export function portraitImg(C, p, giftColors, giftNames = [], { small = false } = {}) {
  const [a, b] = giftColors;
  const vars = a ? `--gift:${a};--gift2:${b ?? a}` : '';
  const seal = small ? (a ? '<div class="portrait-seal" aria-hidden="true"></div>' : '') : giftNames.length ? `<div class="portrait-seal" aria-hidden="true">${giftNames.map((n) => `<span>${n}</span>`).join('')}</div>` : '';
  return `<div class="portrait-frame${a ? ' gifted' : ''}${small ? ' small' : ''}" data-frame="${giftColors.join(' ') || 'none'}" style="${vars}">
    <div class="portrait-glow" aria-hidden="true"></div>
    <div class="portrait-window"><img class="portrait-img" src="${BASE}portraits/${portraitFile(C, p)}.webp" alt="Portrait of ${String(p.name).replace(/[&<>"]/g, '')}" width="560" height="818"></div>
    <div class="portrait-gilt" aria-hidden="true"></div>
    ${seal}
  </div>`;
}

// Fallback silhouette: hair in the gift's color, tunic in the house color.
const NO_GIFT_HAIR = 'var(--color-ink-soft)'; // plain brown-grey until the gift shows

export function portraitSvg({ child, hair = NO_GIFT_HAIR, streak = null, house = 'var(--color-line)', sex = 'f' }) {
  const s = child ? 0.86 : 1; // children are drawn smaller in the frame
  const long = sex === 'f';
  return `<svg viewBox="0 0 100 120" class="portrait-svg" role="img" aria-label="Placeholder portrait">
  <g transform="translate(50 ${child ? 66 : 60}) scale(${s}) translate(-50 -60)">
    ${long ? `<path class="hair" d="M27 46 C25 22 75 22 73 46 L76 86 C66 92 34 92 24 86 Z" fill="${hair}"/>` : ''}
    <path d="M18 120 C20 92 34 84 50 84 C66 84 80 92 82 120 Z" fill="${house}"/>
    <path d="M42 74 L58 74 L57 88 L43 88 Z" fill="var(--color-skin)"/>
    <ellipse cx="50" cy="54" rx="${child ? 19 : 17}" ry="${child ? 21 : 22}" fill="var(--color-skin)"/>
    <path class="hair" d="M30 52 C28 28 72 28 70 52 C66 40 58 36 50 37 C42 36 34 40 30 52 Z" fill="${hair}"/>
    ${streak ? `<path d="M52 34 C60 35 66 40 69 49 C64 42 58 39 52 38 Z" fill="${streak}"/>` : ''}
  </g>
</svg>`;
}

// A small heraldic shield in the house color.
export function shieldSvg(color) {
  return `<svg viewBox="0 0 24 28" class="shield" aria-hidden="true"><path d="M2 2 H22 V13 C22 21 12 26 12 26 C12 26 2 21 2 13 Z" fill="${color}" stroke="var(--color-line)" stroke-width="1.5"/><path d="M2 9 H22" stroke="var(--color-accent)" stroke-width="1.5"/></svg>`;
}
