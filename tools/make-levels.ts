// Chooses a seed for each of the 120 levels: the one whose measured difficulty best fits the level's place in the plan.
// node tools/make-levels.ts [stop 1-6]   With a stop, only that stop's levels are chosen again.
// Writes src/core/seeds.json. Every seed kept has been finished by the no-helper bot.
import { writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { play } from '../src/core/bot.ts';
import { Game } from '../src/core/game.ts';
import { generate, mainSpec, TOTAL_LEVELS, type Level } from '../src/core/levels.ts';
import { Rng } from '../src/core/rng.ts';
import SEEDS from '../src/core/seeds.json' with { type: 'json' };
import { shard } from './shard.ts';

/**
 * How often a careful player has to stop and search: moments when nothing that finishes an order can be picked.
 * They always see at once what is in plain sight, so this counts food that is truly hidden.
 */
function searches(l: Level): number {
  const g = new Game(l), r = new Rng(l.seed), run = (n: number) => { for (let i = 0; i < n; i++) g.step(); };
  let found = 0, dry = 0, dir = 1; run(150);
  while (!g.won && dry < 90) {
    if (g.full) { g.goBack(); run(60); continue; }
    const want = g.seats.flatMap((s) => (s && g.missing(s.order).length <= g.free ? [s.order] : [])).sort((a, b) => g.missing(a).length - g.missing(b).length).flatMap((o) => g.wants(o));
    let at = -1; for (const t of want) for (let i = 0; i < g.tub.n && at < 0; i++) if (g.tub.types[i] === t && g.reachable(i)) at = i;
    if (at >= 0) { dry = 0; g.pick(at); run(40); continue; }
    if (!dry++) found++;
    const leaves = g.tub.leaves.filter((x) => !x.gone);
    if (leaves.length && dry % 3) { const q = r.pick(leaves), a = r.range(0, 6.28); g.tub.brush(q.x, q.z, Math.cos(a) * 7, Math.sin(a) * 7); run(20); continue; }
    dir += 2.1; g.tub.setTilt(Math.cos(dir), Math.sin(dir)); run(60);
    if (dry % 5 === 4 && g.free > 2) for (let i = 0; i < g.tub.n; i++) if (g.reachable(i) && g.heldBy(g.tub.types[i]) < 0) { g.pick(i); break; }
  }
  return g.won ? found : Infinity;
}

const TRIES = 9, FULLS = { Calm: 0.8, Busy: 2.4, Soggy: 4 }, HIDDEN = { Calm: 2, Busy: 5, Soggy: 7 };
const pick = (n: number) => {
  let best = { seed: 0, miss: Infinity, hard: 0, hid: -1 };
  for (let t = 0; t < TRIES; t++) {
    const seed = n * 1009 + t * 7919 + 13, l = generate(mainSpec(n, seed));
    if (!play(l).won) continue;
    let f = 0; for (let k = 0; k < 3; k++) f += play(l, { scatter: 0.75, seed: k + 1 }).fulls;
    // The lantern and the ice bring searching of their own, so there only the board counts.
    const hard = f / 3, hid = l.rules.dark || l.rules.ice ? -1 : searches(l), miss = Math.abs(hard - FULLS[l.mood]) + (hid < 0 ? 0 : Math.abs(hid - HIDDEN[l.mood]));
    if (miss < best.miss) best = { seed, miss, hard, hid };
  }
  return best;
};
const only = +(process.argv[2] ?? 0), from = only ? (only - 1) * 20 : 0;
const res = await shard(fileURLToPath(import.meta.url), Array.from({ length: only ? 20 : TOTAL_LEVELS }, (_, i) => from + i + 1), pick);
const bad = res.map((r, i) => (r.seed ? 0 : from + i + 1)).filter(Boolean);
if (bad.length) { console.error('No finishable seed for levels', bad.join(' ')); process.exit(1); }
writeFileSync('src/core/seeds.json', JSON.stringify([...SEEDS.slice(0, from), ...res.map((r) => r.seed), ...SEEDS.slice(from + res.length)]));
const by: Record<string, typeof res> = {}; res.forEach((r, i) => (by[`stop ${Math.floor((from + i) / 20) + 1} ${mainSpec(from + i + 1, 1).mood}`] ??= []).push(r));
const avg = (v: number[]) => (v.length ? (v.reduce((a, b) => a + b, 0) / v.length).toFixed(1) : '-');
for (const [m, v] of Object.entries(by)) console.log(m.padEnd(13), 'full boards for a hasty player:', avg(v.map((r) => r.hard)), ' searches for a careful one:', avg(v.filter((r) => r.hid >= 0).map((r) => r.hid)));
