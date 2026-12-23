// Save and resume (eight-year era): the whole era as text, and back. The sim's state is plain data, but some of it points
// at the same object from two places (a couple is in the list of pairs and on a card), so each object is written once
// and pointed to by number. No DOM here except the browser's own storage in the last part.
export const SHAPE = 1; // raise this when the era's state changes so much that an old save cannot be played on

export function pack(root) {
  const at = new Map(), out = [];
  const ref = (v) => {
    if (v === null || typeof v !== 'object') return v === undefined ? null : v;
    if (!at.has(v)) {
      at.set(v, out.length); const slot = out.push(null) - 1;
      out[slot] = Array.isArray(v) ? v.map(ref) : Object.fromEntries(Object.entries(v).filter(([, x]) => x !== undefined && typeof x !== 'function').map(([k, x]) => [k, ref(x)]));
    }
    return { $: at.get(v) };
  };
  ref(root);
  return JSON.stringify(out);
}
export function unpack(text) {
  const rows = JSON.parse(text), made = rows.map((r) => (Array.isArray(r) ? [] : {}));
  const val = (v) => (v && typeof v === 'object' ? made[v.$] : v);
  rows.forEach((r, i) => { if (Array.isArray(r)) r.forEach((v) => made[i].push(val(v))); else for (const [k, v] of Object.entries(r)) made[i][k] = val(v); });
  return made[0];
}

const KEY = 'royal-squad-era';
export const store = {
  // true when it is really saved
  put(game) { try { localStorage.setItem(KEY, pack({ shape: SHAPE, ...game })); return true; } catch (e) { console.warn(`not saved: ${e.message}`); return false; } },
  get() { try { const t = localStorage.getItem(KEY), g = t && unpack(t); return g && g.shape === SHAPE && g.s?.people ? g : null; } catch { return null; } },
  drop() { try { localStorage.removeItem(KEY); } catch { /* nothing to drop */ } },
};
