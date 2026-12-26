import { dailyLevel, dayString, FESTIVALS, festivalLevel, festivalTubs, RUSH, rushLevel } from './core/extras.ts';
import { fingerprint } from './core/game.ts';
import { mainLevel } from './core/levels.ts';
import { App } from './ui/app.ts';
import { clarity } from './dev/clarity.ts';
declare const DEV: boolean;
const boot = async () => {
  try { await Promise.all([document.fonts.load('40px Holtwood'), document.fonts.load('16px Cabin'), document.fonts.load('700 16px Cabin')]); } catch { /* fall back to system type */ }
  const a = new App(document.getElementById('app')!);
  if (DEV) (window as unknown as { clarity: () => unknown }).clarity = () => clarity(a);
  if (DEV) Object.assign(window, { FESTIVALS, festivalTubs, RUSH });
  if (DEV) Object.assign(window, { FESTIVALS, festivalTubs, RUSH });
  if (DEV) (window as unknown as { prints: () => string[] }).prints = () => [...Array.from({ length: 120 }, (_, i) => fingerprint(mainLevel(i + 1))), ...Array.from({ length: 60 }, (_, i) => fingerprint(dailyLevel(dayString(i)))), ...FESTIVALS.flatMap((f) => festivalTubs(f, '2028-12-31').map((t) => fingerprint(festivalLevel(f, t)))), ...RUSH.map((t) => fingerprint(rushLevel(t)))];
  a.home();
  document.getElementById('hello')?.remove();
};
void boot();
