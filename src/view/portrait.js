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
    <div class="portrait-window">${cloaked(C, p) ? cloakSvg(p, giftColors, { small: true }) : `<img class="portrait-img" src="${BASE}portraits/${portraitFile(C, p)}.webp" alt="Portrait of ${String(p.name).replace(/[&<>"]/g, '')}" width="560" height="818">`}</div>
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

// Children of the eight-year era (content.cloaks): no stand-in portrait shows a child, so until 16 they are a small
// hooded figure with a lantern, lit in their gift's color once it wakes. At 16 the hood comes off *(my call)*.
export const cloaked = (C, p) => !!C.cloaks && p.age < 16;
export function cloakSvg(p, colors = [], { small = false } = {}) {
  const lit = colors[0] ? `--lamp:${colors[0]};--lamp2:${colors[1] ?? colors[0]}` : '', k = small ? 1 : Math.min(0.94, 0.6 + p.age * 0.024), id = `ck${String(p.id).replace(/\W/g, '')}${small ? 's' : ''}`;
  return `<svg class="cloak${small ? ' portrait-img' : ''}${colors[0] ? ' lit' : ''}" style="${lit}" viewBox="${small ? '165 90 310 454' : '0 0 640 936'}" preserveAspectRatio="xMidYMax meet" role="img" aria-label="${String(p.name).replace(/[&<>"]/g, '')}, a hooded child with a lantern">
  <defs><radialGradient id="${id}g"><stop offset="0" stop-color="var(--lamp)" stop-opacity=".95"/><stop offset=".25" stop-color="var(--lamp2)" stop-opacity=".45"/><stop offset="1" stop-color="var(--lamp2)" stop-opacity="0"/></radialGradient>
  <linearGradient id="${id}c" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="var(--cloak-1)"/><stop offset="1" stop-color="var(--cloak-2)"/></linearGradient></defs>
  <g transform="translate(320 936) scale(${k}) translate(-320 -936)">
    <path d="M320 118C236 120 186 190 190 292c2 52-20 78-44 128C98 520 84 700 70 936h500c-14-236-28-416-76-516-24-50-46-76-44-128 4-102-46-172-130-174Z" fill="url(#${id}c)"/>
    <path d="M320 118C236 120 186 190 190 292c2 52-20 78-44 128M320 118c84 2 134 72 130 174-2 52 20 78 44 128" fill="none" stroke="var(--cloak-rim)" stroke-width="5"/>
    <path d="M320 168c-58 2-88 54-86 124 2 74 40 122 86 124 46-2 84-50 86-124 2-70-28-122-86-124Z" fill="var(--cloak-in)"/>
    <path d="M262 300c2 62 28 98 58 100 30-2 56-38 58-100-8 26-12-8-34-22-30 30-60 14-82 22Z" fill="var(--cloak-face)"/>
    <path d="M190 400c40 60 90 66 130 66s90-6 130-66c10 44-50 104-130 104S180 444 190 400Z" fill="var(--cloak-1)" stroke="var(--cloak-rim)" stroke-width="4"/>
    <circle cx="320" cy="486" r="17" fill="var(--color-gilt)"/><path d="M320 474l12 12-12 12-12-12Z" fill="var(--cloak-2)"/>
    <path d="M232 540c-30 120-50 250-56 396M408 540c30 120 50 250 56 396M320 510c-6 60-4 90 0 110" fill="none" stroke="var(--cloak-in)" stroke-width="7" opacity=".7"/>
    <g transform="translate(0 -110)">
    <path d="M176 610c40 60 80 84 128 84l4-34c-40-6-70-30-96-74ZM464 610c-40 60-80 84-128 84l-4-34c40-6 70-30 96-74Z" fill="var(--cloak-3)" stroke="var(--cloak-rim)" stroke-width="3"/>
    <circle class="lamp" cx="320" cy="745" r="400" fill="url(#${id}g)"/>
    <path d="M292 690c0-34 56-34 56 0" fill="none" stroke="var(--color-gilt)" stroke-width="7"/><path d="M280 700h80l-8 16h-64Z" fill="var(--color-gilt)"/>
    <path class="lamp" d="M290 716h60v74h-60Z" fill="var(--lamp)"/><path class="lamp" d="M320 728c18 22 14 48 0 52-14-4-18-30 0-52Z" fill="var(--color-gilt-light)"/>
    <path d="M288 716v74M320 716v74M352 716v74M278 790h84l6 14h-96Z" fill="var(--color-gilt)" stroke="var(--color-gilt)" stroke-width="5"/>
    </g>
    <ellipse class="lamp glow" cx="320" cy="392" rx="66" ry="84" fill="url(#${id}g)"/>
  </g></svg>`;
}

// A small heraldic shield in the house color.
export function shieldSvg(color) {
  return `<svg viewBox="0 0 24 28" class="shield" aria-hidden="true"><path d="M2 2 H22 V13 C22 21 12 26 12 26 C12 26 2 21 2 13 Z" fill="${color}" stroke="var(--color-line)" stroke-width="1.5"/><path d="M2 9 H22" stroke="var(--color-accent)" stroke-width="1.5"/></svg>`;
}
