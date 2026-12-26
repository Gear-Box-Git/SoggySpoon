// Splits a list of jobs over worker processes and gathers the answers in order.
import { fork } from 'node:child_process';
import { cpus } from 'node:os';
export async function shard<J, R>(file: string, jobs: J[], work: (j: J) => R): Promise<R[]> {
  if (process.env.SHARD) { process.on('message', (m: { i: number; j: J }) => process.send!({ i: m.i, r: work(m.j) })); return new Promise(() => {}); }
  const out: R[] = new Array(jobs.length); let next = 0, done = 0;
  await new Promise<void>((ok, bad) => {
    const kids = Array.from({ length: Math.min(cpus().length, 8) }, () => {
      const c = fork(file, process.argv.slice(2), { env: { ...process.env, SHARD: '1' } });
      const feed = () => { if (next < jobs.length) { const i = next++; c.send({ i, j: jobs[i] }); } };
      c.on('message', (m: { i: number; r: R }) => { out[m.i] = m.r; if (++done === jobs.length) { kids.forEach((k) => k.kill()); ok(); } else feed(); });
      c.on('exit', (code) => { if (code) bad(new Error('worker stopped')); });
      feed(); return c;
    });
  });
  return out;
}
