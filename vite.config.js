import { defineConfig } from 'vite';
import { execSync } from 'node:child_process';
import { existsSync, readdirSync } from 'node:fs';

// The build's git commit, shown in feedback notes ("unknown" when there is no git history).
function commit() {
  try {
    const sh = (c) => execSync(c, { stdio: ['ignore', 'pipe', 'ignore'] }).toString().trim();
    return sh('git rev-parse --short HEAD') + (sh('git status --porcelain') ? '+edits' : '');
  } catch {
    return 'unknown';
  }
}

// The battle's sprite sheets that exist: a class without one is drawn as a plain unit.
const sprites = existsSync('public/sprites') ? readdirSync('public/sprites').filter((f) => f.endsWith('.webp')).map((f) => f.slice(0, -5)) : [];

// The castle's paintings that exist: a place without one stays plain.
const painted = existsSync('public/castle') ? readdirSync('public/castle').filter((f) => f.endsWith('.webp')).map((f) => f.slice(0, -5)) : [];

// Relative base so the build works at https://<user>.github.io/<repo>/
export default defineConfig({
  base: './',
  define: { __BUILD_COMMIT__: JSON.stringify(commit()), __SPRITES__: JSON.stringify(sprites), __CASTLE_ART__: JSON.stringify(painted) },
  // The live game's page, the grid fights and the two castles beside it.
  build: { chunkSizeWarningLimit: 1500, rollupOptions: { input: ['index.html', 'grid.html', 'grid-era.html', 'castle.html', 'castle-3d.html', 'art.html', 'drawn.html']} },
});
