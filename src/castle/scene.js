// The paintings behind each place, and what each place sounds like. A place without a painting stays plain.
const PAINTED = __CASTLE_ART__, BASE = import.meta.env?.BASE_URL ?? '/';
export const art = (k, more = '') => (PAINTED.includes(k) ? ` style="background-image:url(${BASE}castle/${k}.webp)${more ? `;${more}` : ''}"` : ' hidden');
// Quiet loops under the music, one for the castle and one for each room, fading over as you walk. Nothing loads before the first tap.
const LEVEL = 0.5, FADE = 0.5, files = {}; let ac = null, out = null, now = null, want = 'castle', muted = false;
async function change() {
  if (!ac || (now?.k ?? null) === want) return; const k = want, t = ac.currentTime; if (now) { now.g.gain.setTargetAtTime(0, t, FADE / 2); now.src.stop(t + FADE * 4); now = null; } if (!k) return;
  try { const buf = await (files[k] ??= fetch(`${BASE}castle/air/${k}.mp3`).then((r) => r.arrayBuffer()).then((b) => ac.decodeAudioData(b))); if (want !== k || now) return; const src = ac.createBufferSource(), g = ac.createGain(); src.buffer = buf; src.loop = true; src.loopStart = 0.06; src.loopEnd = buf.duration - 0.06; g.gain.value = 0; g.gain.setTargetAtTime(LEVEL, ac.currentTime, FADE); src.connect(g).connect(out); src.start(0, 0.06); now = { k, src, g }; }
  catch { delete files[k]; }                                                          // no sound is not worth stopping for
}
// Life in the castle: one small sound now and then, never the same twice running, a little to one side. Only on the castle's own page.
const LIFE = ['sheep1', 'sheep2', 'cart', 'bell', 'children', 'hens', 'dog', 'chop'], VOICE = 0.6; let last = null, soon = null;
async function life() {
  clearTimeout(soon); soon = setTimeout(life, 5000 + Math.random() * 7000); if (!ac || ac.state !== 'running' || want !== 'castle' || muted) return; const l = LIFE.filter((k) => k !== last), k = l[Math.floor(Math.random() * l.length)]; last = k;
  try { const b = await (files[k] ??= fetch(`${BASE}castle/air/life/${k}.mp3`).then((r) => r.arrayBuffer()).then((x) => ac.decodeAudioData(x))); if (want !== 'castle') return; const src = ac.createBufferSource(), g = ac.createGain(), p = ac.createStereoPanner(); src.buffer = b; src.playbackRate.value = 0.95 + Math.random() * 0.1; g.gain.value = VOICE * (0.7 + Math.random() * 0.3); p.pan.value = Math.random() * 0.6 - 0.3; src.connect(g).connect(p).connect(out); src.start(); heard.push(k); } catch { delete files[k]; }
}
export const heard = [];
function wake() { if (!ac) { try { ac = new AudioContext(); } catch { return; } out = ac.createGain(); out.gain.value = muted ? 0 : 1; out.connect(ac.destination); change(); soon = setTimeout(life, 2500); } if (ac.state === 'suspended' && !document.hidden) ac.resume().catch(() => {}); }
export const air = {
  start(m) { muted = m; for (const e of ['pointerdown', 'keydown']) addEventListener(e, wake, true); document.addEventListener('visibilitychange', () => { if (ac) (document.hidden ? ac.suspend() : ac.resume()).catch(() => {}); }); },
  room(f) { want = f === 'fight' ? null : f ?? 'castle'; change(); }, mute(m) { muted = m; if (out) out.gain.value = m ? 0 : 1; },
};
