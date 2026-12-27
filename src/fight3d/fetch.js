// Getting files over a bad connection: how far along it is, and trying again when one fails or stops moving. Each file is asked for once.
const files = new Map(), STALL = 15000, FIRST = 30000, AT_ONCE = 5, TRIES = 8, PACK = 1.87; // PACK: how much smaller the models travel than they are
export const loading = () => { let a = 0, again = false; for (const f of files.values()) { a += f.k; again ||= f.again; } return { k: files.size ? a / files.size : 1, again }; };
let busy = 0; const queue = [], turn = () => (busy < AT_ONCE ? (busy++, Promise.resolve()) : new Promise((ok) => queue.push(ok))), done1 = () => { const q = queue.shift(); if (q) q(); else busy--; }; // a few at a time, so that a weak line is not split over dozens
async function once(url, f) {
  const c = new AbortController(); let t = setTimeout(() => c.abort(), FIRST); const alive = () => { clearTimeout(t); t = setTimeout(() => c.abort(), STALL); };
  try {
    const r = await fetch(url, { signal: c.signal }); if (!r.ok) throw Object.assign(new Error(`${r.status} for ${url}`), { gone: r.status === 404 }); const all = Number(r.headers.get('content-length')) * (r.headers.get('content-encoding') ? PACK : 1), type = r.headers.get('content-type') ?? ''; if (!r.body) return await r.blob();
    const l = []; let n = 0; for (const rd = r.body.getReader(); ;) { const { done, value } = await rd.read(); if (done) break; alive(); l.push(value); n += value.length; f.k = all ? Math.min(0.98, n / all) : 0.5; } return new Blob(l, { type });
  } finally { clearTimeout(t); }
}
export function get(url) {
  const old = files.get(url); if (old) return old.p; const f = { k: 0, again: false }; files.set(url, f);
  f.p = (async () => { for (let i = 0; ; i++) { await turn(); try { const b = await once(url, f).finally(done1); f.k = 1; f.again = false; return b; } catch (e) { if (e.gone || i >= TRIES) { files.delete(url); throw e; } f.again = true; f.k = 0; await new Promise((ok) => setTimeout(ok, Math.min(5000, 600 * 1.6 ** i))); } } })(); return f.p;
}
export const words = () => { const { k, again } = loading(); return `Loading ${Math.floor(k * 100)}%${again ? '. The connection is weak, still trying' : ''}`; };
// a picture for <img>, a texture or a canvas, from memory
const urls = new Map(); export async function picture(url) { if (!urls.has(url)) urls.set(url, URL.createObjectURL(await get(url))); return urls.get(url); }
