// Sound and music. The sound engine of the Presentation Lab, trimmed: a random take with a small pitch change, a cap on how
// many play at once, music dipping under big hits, one limiter at the end. Nothing plays before the first tap (browsers insist).
const TAKES = { swing: 3, sword_strike: 3, palm_strike: 3, guard_block: 3, spell_windup: 3, spell_cast: 3, spell_hit: 3, knockout: 3, shield_up: 3, beam: 3, button: 3, win: 3, loss: 3,
  blade: 3, bell: 2, impact: 3, taiko: 2, shimmer: 2, finisher: 2, choir: 1, crash: 1, riser: 1 };
const ALIAS = { fire: ['beam', 'impact'], smoke: ['swing'], counter: ['guard_block', 'crash'] };       // events made of other sounds
const LEVEL = { swing: 0.7, sword_strike: 0.75, palm_strike: 0.8, guard_block: 0.65, spell_windup: 0.45, spell_cast: 0.5, spell_hit: 0.6, knockout: 0.8, shield_up: 0.6, beam: 0.55, button: 0.4, win: 0.8, loss: 0.8,
  blade: 1.3, bell: 0.4, impact: 0.55, taiko: 0.7, shimmer: 1.2, finisher: 1.1, choir: 0.45, crash: 0.3, riser: 0.4 };
// Moments outside the fight, built from the same files: [sound, take, loudness, after (s), speed, low-pass Hz]. No random pitch: the bells and the
// choir are in the menu track's own key, so these must stay in tune.
const DEEP = [['taiko', 2, 0.6, 0, 0.7], ['choir', 1, 0.35, 0.05, 0.75, 900]];
const CUES = {
  hover: [['button', 1, 0.2, 0, 1.3]], tap: [['button', 1, 0.4]], card: [['swing', 2, 0.25, 0, 0.5, 1500]], pick: [['button', 1, 0.4], ['bell', 1, 0.15, 0.02, 0.5]],
  learn: [['riser', 1, 0.25, 0, 1.5], ['taiko', 2, 0.6, 0.28], ['bell', 1, 0.4, 0.28], ['shimmer', 1, 0.8, 0.4]],
  wait: [['riser', 1, 0.3]], fire: [['choir', 1, 0.4], ['beam', 1, 0.4, 0.1]], frost: [['choir', 1, 0.4], ['shimmer', 1, 0.9, 0.1]], storm: [['choir', 1, 0.4], ['spell_cast', 2, 0.4, 0.1]], light: [['choir', 1, 0.4], ['bell', 2, 0.3, 0.1]],
  comingofage: [['taiko', 1, 0.5], ['shield_up', 2, 0.4, 0.15]], born: [['bell', 1, 0.25], ['bell', 2, 0.2, 0.18], ['shimmer', 2, 0.6, 0.1]], wed: [['bell', 1, 0.25], ['bell', 2, 0.25], ['choir', 1, 0.2]],
  wedding: [['choir', 1, 0.4], ['bell', 1, 0.3, 0.5], ['bell', 2, 0.4, 1.45], ['shimmer', 2, 0.6, 1.5], ['choir', 1, 0.45, 1.5], ['bell', 1, 0.3, 2.1], ['bell', 2, 0.28, 2.7], ['bell', 1, 0.22, 3.4]], // the rings meet at 1.45
  rare: [['shimmer', 1, 0.7, 0.35], ['bell', 1, 0.4, 0.35]], epic: [['riser', 1, 0.3], ['taiko', 2, 0.7, 0.45], ['crash', 1, 0.35, 0.45], ['choir', 1, 0.5, 0.5], ['bell', 1, 0.45, 0.5]],   // a high roll at birth
  parted: [['bell', 1, 0.3, 0, 0.5, 1000]], stepsdown: [['taiko', 2, 0.4, 0, 0.8], ['bell', 1, 0.2, 0.3, 0.5]], fallen: DEEP, place: [['guard_block', 2, 0.15, 0, 0.8, 1200]],
  march: [['taiko', 1, 0.7], ['taiko', 2, 0.7, 0.2], ['crash', 1, 0.25, 0.2]], won: [['win', 1, 0.55], ['choir', 1, 0.45, 0.1], ['crash', 1, 0.3, 0.3]], lost: [['loss', 1, 0.6, 0, 0.85], ...DEEP.map(([a, b, c, d, ...r]) => [a, b, c, d + 1.2, ...r])],
  first: [['bell', 1, 0.5]],                                                                             // in the fight: the learning scene's own note, when what was learned fires
};
const TRIM = { bell: 0.055, choir: 0.055, crash: 0.055, finisher: 0.055, impact: 0.055, taiko: 0.055, riser: 0.33, 'blade-1': 0.09, 'blade-2': 0.1 }; // these files open with a stray tick or a run-up: start after it
const EVEN = { 'blade-2': 1.25, 'blade-3': 1.8, 'swing-2': 0.8, 'swing-3': 1.6, 'shield_up-2': 0.7, 'spell_cast-1': 0.6 };                                                       // takes recorded louder or softer than the others
const AIR = { menu: 20000, soft: 4500, dark: 1100 };                                                        // how open the music sounds, by screen
const DUCK = new Set(['sword_strike', 'knockout', 'finisher', 'win', 'loss']);
const MUSIC = { menu: ['audio/menu.mp3', 1058380], battle: ['audio/battle.mp3', 3305533] };             // file, loop length in samples at 44.1 kHz
const MASTER = 0.85, MUSIC_LEVEL = 0.34, MAX_VOICES = 10, MAX_SAME = 3, GAP = 0.05;

let air = 'menu', filter, at = {}, begun = 0; // at: where each track was left
let ac = null, master, sfx, bus, duck, want = null, music = null, token = 0, muted = false, stung = false;
try { muted = localStorage.getItem('rsc-muted') === '1'; } catch { /* no storage here */ }
const takes = {}, last = {}, voices = [], tracks = {}, stats = { loaded: 0, asked: 0, played: 0, unknown: [], starts: 0, cues: {} };
const lead = (b) => { const d = b.getChannelData(0); for (let i = 0; i < Math.min(d.length, 8192); i++) if (Math.abs(d[i]) > 1e-4) return Math.max(0, i - 8) / b.sampleRate; return 0; };
async function decode(url) { const r = await fetch(url); if (!r.ok) throw new Error(`sound failed to load: ${url}`); const buf = await ac.decodeAudioData(await r.arrayBuffer()); return { buf, off: lead(buf) }; }

function unlock() {
  if (!ac) {
    try { ac = new (window.AudioContext || window.webkitAudioContext)(); } catch { return; }
    const lim = ac.createDynamicsCompressor(); lim.threshold.value = -3; lim.knee.value = 0; lim.ratio.value = 20; lim.attack.value = 0.002; lim.release.value = 0.15; lim.connect(ac.destination);
    master = ac.createGain(); master.gain.value = muted ? 0 : MASTER; master.connect(lim);
    sfx = ac.createGain(); sfx.connect(master); duck = ac.createGain(); duck.connect(master); bus = ac.createGain(); bus.gain.value = MUSIC_LEVEL; filter = ac.createBiquadFilter(); filter.type = 'lowpass'; filter.Q.value = 0.3; filter.frequency.value = AIR[air]; bus.connect(filter); filter.connect(duck);
    for (const [id, n] of Object.entries(TAKES)) Promise.all(Array.from({ length: n }, (_, i) => decode(`audio/sfx/${id}-${i + 1}.mp3`).then((t) => ({ ...t, off: TRIM[`${id}-${i + 1}`] ?? TRIM[id] ?? t.off, even: EVEN[`${id}-${i + 1}`] ?? 1 })))).then((l) => { takes[id] = l; stats.loaded++; }).catch((e) => console.warn(e.message));
    if (want) start(want); setTimeout(() => (tracks.battle ??= decode(MUSIC.battle[0])).catch(() => { delete tracks.battle; }), 4000); // the battle track, ahead of the first fight
  }
  if (ac.state !== 'running' && !document.hidden) ac.resume().catch(() => {});
}
addEventListener('pointerdown', unlock, true); addEventListener('pointerup', unlock, true); addEventListener('keydown', unlock, true);
document.addEventListener('visibilitychange', () => { if (ac) (document.hidden ? ac.suspend() : ac.resume()).catch(() => {}); });

function stop(v) { const t = ac.currentTime; v.g.gain.setTargetAtTime(0, t, 0.008); try { v.src.stop(t + 0.05); } catch { /* already over */ } voices.splice(voices.indexOf(v), 1); }
function play(id, pan = 0, level = 1) {
  if (!id) return; if (ALIAS[id]) { ALIAS[id].forEach((k, i) => play(k, pan, level * (i ? 0.7 : 1))); return; }
  if (!TAKES[id]) { if (!stats.unknown.includes(id)) stats.unknown.push(id); return; }
  stats.asked++; if (!ac || muted || !takes[id] || ac.state !== 'running') return;
  const now = ac.currentTime; for (let i = voices.length - 1; i >= 0; i--) if (voices[i].end < now) voices.splice(i, 1);
  const same = voices.filter((v) => v.id === id); if (same.some((v) => now - v.t0 < GAP)) return;
  if (same.length >= MAX_SAME) stop(same[0]); else if (voices.length >= MAX_VOICES) stop(voices[0]);
  const list = takes[id]; let k = Math.floor(Math.random() * list.length); if (list.length > 1 && k === last[id]) k = (k + 1) % list.length; last[id] = k;
  const src = ac.createBufferSource(), g = ac.createGain(); src.buffer = list[k].buf; src.playbackRate.value = 2 ** ((Math.random() - 0.5) * 0.1); g.gain.value = LEVEL[id] * level * list[k].even; src.connect(g);
  if (ac.createStereoPanner) { const p = ac.createStereoPanner(); p.pan.value = Math.max(-1, Math.min(1, pan)) * 0.5; g.connect(p); p.connect(sfx); } else g.connect(sfx);
  src.start(now, list[k].off); voices.push({ id, t0: now, end: now + src.buffer.duration, src, g }); stats.played++;
  if (DUCK.has(id)) { duck.gain.cancelScheduledValues(now); duck.gain.setTargetAtTime(0.5, now, 0.015); duck.gain.setTargetAtTime(1, now + 0.25, 0.3); }
}
function cue(name) {
  stats.asked++; if (!CUES[name]) { if (!stats.unknown.includes(name)) stats.unknown.push(name); return; } stats.cues[name] = (stats.cues[name] ?? 0) + 1;
  if (!ac || muted || ac.state !== 'running') return; stats.played++;
  for (const [id, n, gain, after = 0, speed = 1, low = 0] of CUES[name]) {
    const t = takes[id]?.[n - 1]; if (!t) continue;
    const src = ac.createBufferSource(), g = ac.createGain(); src.buffer = t.buf; src.playbackRate.value = speed; g.gain.value = gain; src.connect(g);
    if (low) { const f = ac.createBiquadFilter(); f.type = 'lowpass'; f.frequency.value = low; g.connect(f); f.connect(sfx); } else g.connect(sfx);
    src.start(ac.currentTime + after, t.off);
  }
}
async function start(name) {
  const mine = ++token, old = music; music = null;
  if (old) { const [, n] = MUSIC[old.name]; at[old.name] = ((ac.currentTime - begun) + (at[old.name] ?? 0)) % (n / 44100); old.g.gain.setTargetAtTime(0, ac.currentTime, 0.15); try { old.src.stop(ac.currentTime + 0.9); } catch { /* over */ } }
  if (!name) return;
  try {
    const [file, samples] = MUSIC[name], t = await (tracks[name] ??= decode(file)); if (mine !== token) return;
    const src = ac.createBufferSource(), g = ac.createGain(), now = ac.currentTime; src.buffer = t.buf; src.loop = true; src.loopStart = t.off; src.loopEnd = t.off + samples / 44100;
    g.gain.setValueAtTime(0, now); g.gain.linearRampToValueAtTime(1, now + 0.6); src.connect(g); g.connect(bus); begun = now; src.start(now, t.off + (at[name] ?? 0)); music = { src, g, name }; stats.starts++;
  } catch (e) { delete tracks[name]; console.warn(e.message); }
}
export const sound = {
  play, cue,
  air(name) { if (air === name) return; air = name; if (ac) filter.frequency.setTargetAtTime(AIR[name], ac.currentTime, 0.4); },
  sting(won) { if (stung) return false; stung = true; this.music(null); play(won ? 'win' : 'loss'); setTimeout(() => { if (want === null) this.music('menu'); }, 2600); return true; }, // once a fight: at the last blow, or with the results when the end was skipped; then the quiet track
  music(name) { if (name === 'battle') stung = false; if (want === name) return; want = name; if (ac) start(name); },                         // 'menu', 'battle' or null
  get muted() { return muted; },
  mute(m) { muted = m; try { localStorage.setItem('rsc-muted', m ? '1' : '0'); } catch { /* no storage here */ } if (ac) master.gain.setTargetAtTime(m ? 0 : MASTER, ac.currentTime, 0.02); },
  state: () => ({ ...stats, kinds: Object.keys(TAKES).length, unlocked: !!ac, muted, want, music: music?.name ?? null }),
};
