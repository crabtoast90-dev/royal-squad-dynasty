// FPS overlay, shown when the URL has ?debug. Real numbers only on real devices.
export function createDebugOverlay(el) {
  el.hidden = false;
  let frames = 0;
  let last = performance.now();
  let worst = 0;
  let prev = last;
  return {
    frame() {
      const now = performance.now();
      worst = Math.max(worst, now - prev);
      prev = now;
      frames++;
      if (now - last >= 500) {
        el.textContent = `${((frames * 1000) / (now - last)).toFixed(0)} fps  worst ${worst.toFixed(0)} ms\n${innerWidth}x${innerHeight} @${devicePixelRatio}x`;
        frames = 0;
        worst = 0;
        last = now;
      }
    },
  };
}
