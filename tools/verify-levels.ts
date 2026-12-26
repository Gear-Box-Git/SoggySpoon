// Plays every level with a bot that uses no helper at all, from several starts. Any failure stops the build.
// node tools/verify-levels.ts [days]   days = how many daily tubs to check (default 400)
import { fileURLToPath } from 'node:url';
import { play } from '../src/core/bot.ts';
import { dailyLevel, dayString, festivalLevel, FESTIVALS, festivalTubs, medal, RUSH, rushLevel, rushTime } from '../src/core/extras.ts';
import { mainLevel, TOTAL_LEVELS, type Level } from '../src/core/levels.ts';
import { shard } from './shard.ts';
type Job = { kind: 'main' | 'daily' | 'festival' | 'rush'; at: string; runs: number };
const days = +(process.argv[2] ?? 400), jobs: Job[] = [];
for (let n = 1; n <= TOTAL_LEVELS; n++) jobs.push({ kind: 'main', at: String(n), runs: 3 });
for (let d = 0; d < days; d++) jobs.push({ kind: 'daily', at: dayString(d), runs: 1 });
FESTIVALS.forEach((f, i) => festivalTubs(f, '2040-12-31').forEach((_, k) => jobs.push({ kind: 'festival', at: `${i} ${k}`, runs: 2 })));
RUSH.forEach((_, i) => jobs.push({ kind: 'rush', at: String(i), runs: 3 }));
const levelOf = (j: Job): Level => {
  if (j.kind === 'main') return mainLevel(+j.at);
  if (j.kind === 'daily') return dailyLevel(j.at);
  if (j.kind === 'rush') return rushLevel(RUSH[+j.at]);
  const [i, k] = j.at.split(' ').map(Number); return festivalLevel(FESTIVALS[i], festivalTubs(FESTIVALS[i], '2040-12-31')[k]);
};
const res = await shard(fileURLToPath(import.meta.url), jobs, (j: Job) => {
  const l = levelOf(j), need = l.orders.reduce((a, o) => a + o.items.length, 0);
  let won = 0, stuck = -1, slow = 0, backs = 0;
  for (let s = 0; s < j.runs; s++) { const r = play(l, { seed: 11 + s * 17 }); if (r.won) won++; else stuck = r.stuckAt ?? -1; backs += r.backs; slow = Math.max(slow, r.picks * 1.45 + r.tilts * 1.6); }
  // Rush: a practised player (1.45 seconds a pick, 1.6 a tilt) must be able to win gold on every tub.
  const total = j.kind === 'rush' ? rushTime(RUSH[+j.at], l) : 0, late = total && medal(total - slow, total) < 3 ? Math.round(slow) : 0;
  return { won, stuck, backs, late, need };
});
const bad: string[] = [];
for (const kind of ['main', 'daily', 'festival', 'rush'] as const) {
  let n = 0, ok = 0, backs = 0;
  jobs.forEach((j, i) => { if (j.kind !== kind) return; n++; backs += res[i].backs; if (res[i].won === j.runs && !res[i].late) ok++; else bad.push(`${kind} ${j.at}: won ${res[i].won}/${j.runs}, stopped after ${res[i].stuck} orders${res[i].late ? ', gold out of reach at ' + res[i].late + 's' : ''}`); });
  console.log(`${kind}: ${ok} of ${n} finished with no helpers (went back ${backs} times)`);
}
if (bad.length) { console.error(bad.join('\n')); process.exit(1); }
