// Is sunken food easy to tell apart on a small phone? Renders every ingredient at the bottom of the full tub at
// 360 x 640, then asks a simple colour-and-shape matcher, trained only on food out of the water, to name it.
import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { open } from './browser.mjs';
execSync('node tools/build.mjs --dev', { stdio: 'inherit' });
const { ING_IDS } = await import('../src/core/ingredients.ts');
const dry = [], wet = [];
const run = async (ids) => {
  const o = await open({ w: 360, h: 640, dpr: 1.5 });
  await o.page.waitForTimeout(400);
  await o.page.evaluate('window.hold=true; window.look=clarity()');
  const get = (id, s, wet) => o.page.evaluate(([i, s, w]) => window.look(i, s, w), [id, s, wet]);
  for (const id of ids) { for (let s = 0; s < 6; s++) dry.push({ id, f: await get(id, s, false) }); for (let s = 20; s < 28; s++) wet.push({ id, f: await get(id, s, true) }); }
  await o.close();
};
await Promise.all([0, 1, 2].map((k) => run(ING_IDS.filter((_, i) => i % 3 === k))));
const dist = (a, b) => { let h = 0; for (let i = 0; i < 125; i++) h += Math.abs(a.hist[i] - b.hist[i]); return h * 20 + Math.hypot(...a.mean.map((v, i) => v - b.mean[i])) + Math.abs(a.long - b.long) * 9 + Math.abs(a.w - b.w) * 0.6; };
let ok = 0; const rows = [];
for (const id of ING_IDS) {
  const mine = wet.filter((x) => x.id === id && x.f), wrong = {}; let good = 0;
  for (const x of mine) { const best = dry.filter((d) => d.f).map((d) => [dist(x.f, d.f), d.id]).sort((a, b) => a[0] - b[0])[0][1]; if (best === id) good++; else wrong[best] = (wrong[best] ?? 0) + 1; }
  ok += good; const avg = (k) => mine.reduce((a, x) => a + x.f[k], 0) / mine.length;
  rows.push({ id, named: `${good}/${mine.length}`, contrast: Math.round(avg('dE')), width: Math.round(avg('w')), wrong });
}
console.table(rows.map((r) => ({ ...r, wrong: Object.entries(r.wrong).map(([k, v]) => `${k} x${v}`).join(', ') })));
const total = wet.filter((x) => x.f).length, worst = Math.min(...rows.map((r) => r.contrast)), small = Math.min(...rows.map((r) => r.width));
console.log(`named correctly: ${ok}/${total}, lowest contrast with the tub floor: ${worst} (10 is clearly visible), smallest item: ${small} dp across`);
mkdirSync('docs', { recursive: true });
writeFileSync('docs/clarity.json', JSON.stringify({ screen: '360x640', named: ok, total, worst, small, rows }, null, 1));
if (ok / total < 0.95 || worst < 18) { console.error('Sunken food is not clear enough'); process.exit(1); }
