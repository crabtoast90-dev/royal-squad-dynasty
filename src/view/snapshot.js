// The feedback window screenshots a canvas. This game is drawn in HTML, so before a capture we
// draw a plain picture of the screen into the canvas: the year, the card, who it is about, the options.
export function drawSnapshot(canvas, lines) {
  const css = getComputedStyle(document.documentElement);
  const v = (n) => css.getPropertyValue(n).trim();
  canvas.width = Math.round(innerWidth);
  canvas.height = Math.round(innerHeight);
  const g = canvas.getContext('2d');
  g.fillStyle = v('--color-bg');
  g.fillRect(0, 0, canvas.width, canvas.height);
  const pad = 16;
  let y = 40;
  for (const [i, text] of lines.entries()) {
    g.fillStyle = i === 0 ? v('--color-accent') : v('--color-text');
    g.font = `${i <= 1 ? 700 : 400} ${i === 1 ? 24 : 16}px Georgia, serif`;
    for (const part of wrap(g, text, canvas.width - pad * 2)) { g.fillText(part, pad, y); y += i === 1 ? 30 : 22; }
    y += 6;
  }
}
function wrap(g, text, width) {
  const out = [];
  let cur = '';
  for (const w of String(text).split(' ')) {
    const t = cur ? `${cur} ${w}` : w;
    if (g.measureText(t).width > width && cur) { out.push(cur); cur = w; } else cur = t;
  }
  if (cur) out.push(cur);
  return out;
}
