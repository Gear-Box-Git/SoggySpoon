// Chooses a seed for each of the 120 levels: the one whose measured difficulty best fits the level's place in the plan.
// Writes src/core/seeds.json. Every seed kept has been finished by the no-helper bot.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { play } from '../src/core/bot.ts';
import { generate, mainSpec, TOTAL_LEVELS } from '../src/core/levels.ts';
import { shard } from './shard.ts';

const TRIES = 7, want = { Calm: 0.3, Busy: 1.6, Soggy: 3.2 };
const pick = (n: number) => {
  let best = { seed: 0, miss: Infinity, hard: 0 };
  for (let t = 0; t < TRIES; t++) {
    const seed = n * 1009 + t * 7919 + 13, l = generate(mainSpec(n, seed));
    if (!play(l).won) continue;
    let f = 0; for (let k = 0; k < 3; k++) f += play(l, { scatter: 0.75, seed: k + 1 }).fulls;
    const hard = f / 3, miss = Math.abs(hard - want[l.mood]);
    if (miss < best.miss) best = { seed, miss, hard };
  }
  return best;
};
const res = await shard(fileURLToPath(import.meta.url), Array.from({ length: TOTAL_LEVELS }, (_, i) => i + 1), pick);
const bad = res.map((r, i) => (r.seed ? 0 : i + 1)).filter(Boolean);
if (bad.length) { console.error('No finishable seed for levels', bad.join(' ')); process.exit(1); }
writeFileSync('src/core/seeds.json', JSON.stringify(res.map((r) => r.seed)));
const by: Record<string, number[]> = {}; res.forEach((r, i) => (by[mainSpec(i + 1, 1).mood] ??= []).push(r.hard));
for (const [m, v] of Object.entries(by)) console.log(m, 'levels:', v.length, 'full boards for a hasty player:', (v.reduce((a, b) => a + b, 0) / v.length).toFixed(2));
