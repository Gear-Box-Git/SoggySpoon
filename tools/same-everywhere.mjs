// The checked levels must be the levels players get: builds every level in Chrome and in Node and compares them.
import { execSync } from 'node:child_process';
import { open } from './browser.mjs';
execSync('node tools/build.mjs --dev', { stdio: 'inherit' });
const { mainLevel } = await import('../src/core/levels.ts'), { fingerprint } = await import('../src/core/game.ts');
const { dailyLevel, dayString, FESTIVALS, festivalLevel, festivalTubs, RUSH, rushLevel } = await import('../src/core/extras.ts');
const here = [...Array.from({ length: 120 }, (_, i) => fingerprint(mainLevel(i + 1))), ...Array.from({ length: 60 }, (_, i) => fingerprint(dailyLevel(dayString(i)))), ...FESTIVALS.flatMap((f) => festivalTubs(f, '2028-12-31').map((t) => fingerprint(festivalLevel(f, t)))), ...RUSH.map((t) => fingerprint(rushLevel(t)))];
const o = await open(); await o.page.waitForFunction('window.prints'); const there = await o.page.evaluate('prints()'); await o.close();
const bad = here.filter((x, i) => x !== there[i]);
console.log(`${here.length - bad.length} of ${here.length} levels are the same in Chrome and Node`);
if (bad.length || here.length !== there.length) process.exit(1);
