// PLACEHOLDER portraits (Lane C replaces them with the portrait bank): a head-and-shoulders
// silhouette whose hair takes the gift's color and whose tunic takes the house color.
// A child whose gift has not woken yet has plain brown hair; a dual-domain person has a streak.
const NO_GIFT_HAIR = '#6b4a2e';

export function portraitSvg({ child, hair = NO_GIFT_HAIR, streak = null, house = '#555', sex = 'f' }) {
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
