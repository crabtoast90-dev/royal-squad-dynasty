// npm run tune-search: try random tuning sets (numbers only) and print the ones that pass
// every target in BALANCE.md. Used to bring Brian three candidate sets when a target fails.
//   npm run tune-search -- --tries=60 --eras=300 --seed=1
import { DYNASTY } from '../src/dynasty/data.js';
import { runMany, measure } from '../src/dynasty/measure.js';
import { applyTune } from '../src/tune.js';
import { rand } from '../src/dynasty/rng.js';

const arg = (k, d) => Number(process.argv.find((a) => a.startsWith(`--${k}=`))?.slice(k.length + 3) ?? d);
const TRIES = arg('tries', 60);
const ERAS = arg('eras', 300);
const r = { rng: arg('seed', 1) };

// The knobs searched, with ranges. Each is a number in data.js, by name.
const KNOBS = {
  'pairing.childBondPerYear': [0.2, 0.6, 0.1],
  'genes.hiddenOtherChance': [0.05, 0.25, 0.05],
  'genes.dualChance': [0.04, 0.05, 0.01],
  'pairing.anotherChildChance': [0.1, 0.4, 0.05],
  'pairing.anotherChildGap': [3, 5, 1],
  'pairing.bondThreshold': [3, 5, 1],
  'battle.boss.hp': [900, 1100, 50],
  'battle.boss.atk': [36, 44, 2],
  'battle.enemies.hp': [130, 150, 10],
  'battle.enemies.atk': [20, 24, 1],
};
const roll = ([lo, hi, step]) => +(lo + Math.floor(rand(r) * ((hi - lo) / step + 1)) * step).toFixed(3);

const found = [];
for (let i = 0; i < TRIES; i++) {
  const tune = Object.entries(KNOBS).map(([k, range]) => `${k}:${roll(range)}`).join(',');
  const data = applyTune(DYNASTY, tune);
  const m = measure(data, runMany(data, 'sensible', ERAS), runMany(data, 'random', ERAS));
  const fails = m.results.filter((x) => !x.pass).map((x) => `${x.key} ${x.value}`);
  console.log(`${m.passed}/${m.total} ${tune}${fails.length ? `  FAILS: ${fails.join('; ')}` : '  ALL PASS'}`);
  if (!fails.length) found.push(tune);
}
console.log(`\n${found.length} sets passed everything on ${ERAS} eras:\n${found.join('\n')}`);
