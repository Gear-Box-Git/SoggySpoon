import type { Saved } from './core/game.ts';
import type { Mark, Purse } from './core/economy.ts';
export interface Settings { music: boolean; sound: boolean; buzz: boolean; calm: boolean; }
export interface Save extends Purse {
  v: 1; settings: Settings; dishes: number[]; seen: Record<string, 1>;
  wear: { hat: string; flag: string; paint: string };
  daily: Record<string, Mark>; events: Record<string, Mark>; rush: Record<string, number>;
  /** A tub left half finished. */
  current?: { key: string; saved: Saved };
  /** Daily and festival tubs left half finished, newest last. */
  half: Record<string, Saved>;
  /** Fastest time in seconds for each Rush tub. */
  best: Record<string, number>;
  since: string;
}
const KEY = 'soggy-spoon';
declare global { interface Window { Shelf?: { load(): string; save(s: string): void; buzz(ms: number): void; ready?(): void; dragArea?(left: number, top: number, right: number, bottom: number): void; }; } }

const today = () => { const d = new Date(); return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`; };
export const fresh = (): Save => ({ v: 1, settings: { music: true, sound: true, buzz: true, calm: false }, done: {}, buttons: 0, refits: 0, extras: [], dishes: [], seen: {}, wear: { hat: '', flag: '', paint: '' }, daily: {}, events: {}, rush: {}, half: {}, best: {}, since: today() });

function parse(s: string | null | undefined): Save | null {
  if (!s) return null;
  try { const o = JSON.parse(s); if (o?.v !== 1) return null; const f = fresh(); return { ...f, ...o, settings: { ...f.settings, ...o.settings }, wear: { ...f.wear, ...o.wear } }; } catch { return null; }
}
/** On Android the save lives in the app's own files; in a browser it lives in local storage. */
export function load(): Save {
  let s: Save | null = null;
  try { s = parse(window.Shelf?.load()); } catch { /* fall through */ }
  if (!s) try { s = parse(localStorage.getItem(KEY)); } catch { /* storage blocked */ }
  return s ?? fresh();
}
export function store(s: Save): void {
  const t = JSON.stringify(s);
  try { window.Shelf?.save(t); } catch { /* keep playing */ }
  try { localStorage.setItem(KEY, t); } catch { /* keep playing */ }
}
export { today };
