// The film test (castle-3d.html?try=drawn&film): one Rogue whose stance, run and Knives are frames of painted video clips, seen from five sides and mirrored to eight. Everything else of hers, and everybody else, is as before.
// Made by tools/art/puppet (the moves), film.py (the paid clips) and film_pack.py (the frames). A picture's size is given in the puppet's own metres.
import { DrawnView, loadDrawn, addDrawings } from './view.js';
import { N } from './data.js';
import FP from './film-poses.json';
const M = N.film, VIEWS = [0, 45, 90, 135, 180], filmed = new Set(), wrap = (a) => Math.atan2(Math.sin(a), Math.cos(a)), D = 180 / Math.PI;
const cut = (list) => list.split('|').flatMap((s) => { const [from, to, ms, a, b, ev] = s.trim().split(' '), n = +to - +from + 1; return Array.from({ length: n }, (_, i) => ({ pose: `k${+from + i}`, ms: +ms / n, f: +a + ((b - a) * (i + 1)) / n, up: 0, ev: i || !ev ? null : ev.slice(1) })); }), KNIVES = M.knives.map(cut);
export async function loadFilm(S, low) { filmed.clear(); for (const u of S.units) if (u.look === 'film') filmed.add(u.uid); await Promise.all([loadDrawn(S.units, S.send ?? [], low), filmed.size ? addDrawings(FP, low) : 0]); }
export class FilmView extends DrawnView {
  add(uid, ...a) { const u = super.add(uid, ...a); if (filmed.has(uid)) { u.film = true; u.seen = 0; u.mirror = 1; u.still = u.size; this.side(u, true); } return u; }
  // the side she is seen from: her own angle to the camera in steps of 45 degrees. Turning, she passes through the steps between
  side(u, now, dt = 0) {
    super.side(u, now && !u.film, dt); if (!u.film) return; u.next = null; u.turn = 1; if (this.has(u)) u.wide = 1;
    const a = wrap(u.ang - Math.atan2(this.toCam.x, this.toCam.z)) * D, b = Math.abs(a); if (b > 7 && b < 173) u.mirror = a > 0 ? -1 : 1; if (Math.abs(b - u.seen) > 22.5 + 5) u.seen = VIEWS[Math.round(b / 45)];
  }
  has(u) { return u.film && !!FP[`film-45-${u.pose === 'ready' ? 'rest0' : u.pose}`]; }
  choose(u) { if (!this.has(u)) { if (u.film) u.size = u.still; return super.choose(u); } u.size = M.metre / M.ppm; u.flip = u.mirror; u.front = u.seen < 90; return `film-${u.seen}-${u.pose === 'ready' ? 'rest0' : u.pose}`; }
  walk(uid, path, speed) { const s = super.walk(uid, path, speed), u = this.units.get(uid); if (u.film) u.go.cycles = Math.max(1, Math.round(u.go.l / N.stride.rogue)); return s; } // whole cycles, so that the run ends on the frame the braking begins with
  play(uid, skill, onHit) { const u = this.units.get(uid); if (!u.film || skill !== 'knives') return super.play(uid, skill, onHit); u.alt = !u.alt; const q = KNIVES[u.alt ? 0 : 1]; u.aim ??= { l: [], hits: 1, tiles: [] }; u.A.mode = 'clip'; u.seq = { q, i: -1, t: 0, onHit, skill, n: 0, from: [0, 0], at: [0, 0] }; this.next(u); return q.reduce((a, s) => a + s.ms, 0) / 1000 + 0.05; }
  next(u) { super.next(u); if (this.has(u)) { u.sq = 1; u.lean = 0; if (M.trail.includes(u.pose)) this.ghost(u); } }
  sim(dt) { super.sim(dt); for (const u of this.units.values()) if (u.film && !u.gone) this.roll(u, dt); }
  roll(u, dt) {
    const g = u.go; if (g) { u.brk = 0; const z = g.sec - g.t, at = g.now ?? 0, start = Math.min(M.go.n / M.go.fps, g.sec * 0.3); u.air = 0; u.lean = 0; u.sq = 1; if (z < g.b && g.sec > 0.3) { u.brk = 1 - z / g.b; u.pose = `stop${Math.min(4, Math.floor(u.brk * 5))}`; } else if (g.t < start) u.pose = `go${Math.min(M.go.n - 1, Math.floor((g.t / start) * M.go.n))}`; else { const c = (at / g.l) * g.cycles; u.pose = `run${Math.floor(c * 15) % 15}`; } u.stopT = 0; return; }
    if (u.pose === 'stop' || u.stopT > 0) { u.stopT = (u.stopT ?? 0) + dt; const i = 5 + Math.floor(u.stopT * M.stop.fps); u.settle = 0; u.sq = 1; if (u.seq || i > 15 || !/^(stop|ready)/.test(u.pose)) { u.stopT = 0; if (/^stop/.test(u.pose)) u.pose = 'ready'; } else u.pose = `stop${i}`; }
    if (u.seq && this.has(u)) { u.lean = 0; }
  }
  put(f, name, sq, turn) { super.put(f, name, sq, turn); if (f.film) f.s.u.boil.value = this.has(f) ? M.boil : 1; }
  frame(dt) { super.frame(dt); for (const u of this.units.values()) if (this.has(u)) u.s.u.wave.value *= M.wave; }
}
