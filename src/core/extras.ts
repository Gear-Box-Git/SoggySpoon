import { ING_IDS, type IngredientId } from './ingredients.ts';
import { generate, type Level, type Mood, type Rules } from './levels.ts';
import { RECIPES } from './recipes.ts';
import { hashString } from './rng.ts';

const ALL = RECIPES.map((r) => r.id);
/** First day that has a daily tub. */
export const EPOCH = '2026-12-01';
export const dayNumber = (d: string) => Math.round((Date.UTC(+d.slice(0, 4), +d.slice(5, 7) - 1, +d.slice(8, 10)) - Date.UTC(2026, 11, 1)) / 864e5);
export const dayString = (n: number) => new Date(Date.UTC(2026, 11, 1) + n * 864e5).toISOString().slice(0, 10);

export interface Twist { name: string; rules: Rules; stop: number; }
/** Each weekday has its own trick, Sunday first. */
export const TWISTS: Twist[] = [
  { name: 'Big Sunday tub', rules: {}, stop: 0 }, { name: 'Clear Monday', rules: {}, stop: 0 }, { name: 'Leafy Tuesday', rules: { leaves: 18 }, stop: 1 },
  { name: 'Lantern Wednesday', rules: { dark: true }, stop: 2 }, { name: 'Numbered Thursday', rules: { seq: true }, stop: 3 },
  { name: 'Wobbly Friday', rules: { rock: 0.75 }, stop: 4 }, { name: 'Frosty Saturday', rules: { ice: 1 }, stop: 5 },
];
export const twistFor = (date: string) => TWISTS[new Date(date + 'T00:00:00Z').getUTCDay()];
/** The same tub for everyone on a given date, made on the phone with no connection. */
export function dailyLevel(date: string): Level {
  const seed = hashString('daily ' + date), t = twistFor(date), big = t === TWISTS[0], mood: Mood = big ? 'Soggy' : 'Busy';
  return generate({ id: 'day ' + date, seed, count: (big ? 52 : 36) + (seed % 6), kinds: (big ? 12 : 9) + (seed % 2), mood, rules: { ...t.rules }, pool: [...ING_IDS], dishes: ALL, dish: ALL[seed % ALL.length], twos: 0.35 });
}

export interface Festival { id: string; name: string; from: [number, number]; to: [number, number]; blurb: string; prize: string; stop: number; extra: string; rim: string; stripe: string; rules: Rules; must: IngredientId[]; /** The dish of the day, one for each of the first three tubs. */ dishes: [number, number, number]; }
export const FESTIVALS: readonly Festival[] = [
  { id: 'blossom', name: 'Blossom Morning', from: [3, 20], to: [4, 20], blurb: 'Petals on the water and a queue in its best scarves.', prize: 'Blossom rosette', stop: 0, extra: 'blossom', rim: '#e0708f', stripe: '#e0708f', rules: { leaves: 14 }, must: ['peas', 'radish', 'egg'], dishes: [2, 20, 23] },
  { id: 'regatta', name: 'Regatta Day', from: [7, 1], to: [7, 31], blurb: 'Every boat on the canal is racing past, very slowly.', prize: 'Regatta rosette', stop: 0, extra: 'regatta', rim: '#d8412f', stripe: '#2a6fc4', rules: { rock: 0.8 }, must: ['lemon', 'tomato', 'lime'], dishes: [4, 26, 8] },
  { id: 'pumpkin', name: 'Pumpkin Week', from: [10, 20], to: [11, 3], blurb: 'The towpath is orange from end to end.', prize: 'Pumpkin rosette', stop: 1, extra: 'pumpkin', rim: '#e8761c', stripe: '#e8761c', rules: { leaves: 16 }, must: ['pumpkin', 'onion'], dishes: [32, 34, 9] },
  { id: 'lantern', name: 'Night of Lanterns', from: [11, 10], to: [11, 30], blurb: 'Paper lanterns overhead, and yours in the tub.', prize: 'Lantern rosette', stop: 2, extra: 'lantern', rim: '#7a4fb0', stripe: '#7a4fb0', rules: { dark: true }, must: ['plum', 'garlic', 'aubergine'], dishes: [14, 12, 16] },
  { id: 'midwinter', name: 'Midwinter Feast', from: [12, 10], to: [1, 6], blurb: 'Snow on the roof, a pot on the stove, room for one more.', prize: 'Midwinter rosette', stop: 5, extra: 'midwinter', rim: '#1f7a56', stripe: '#1f7a56', rules: { ice: 1, refreeze: true }, must: ['sprout', 'parsnip', 'potato'], dishes: [31, 33, 30] },
];
export const FIRST_YEAR = 2026;
export interface FestivalTub { key: string; label: string; year: number; n: number; }
/** The tubs a festival has by a given day: three to begin with, then a new one each year when its season comes round. They never go away. */
export function festivalTubs(f: Festival, today: string): FestivalTub[] {
  const out: FestivalTub[] = [1, 2, 3].map((n) => ({ key: `${f.id} ${FIRST_YEAR} ${n}`, label: `Tub ${n}`, year: FIRST_YEAR, n }));
  for (let y = FIRST_YEAR + 1; y <= +today.slice(0, 4); y++) {
    const start = `${y}-${String(f.from[0]).padStart(2, '0')}-${String(f.from[1]).padStart(2, '0')}`;
    if (today >= start) out.push({ key: `${f.id} ${y} 1`, label: String(y), year: y, n: 1 });
  }
  return out;
}
export function inSeason(f: Festival, today: string): boolean {
  const md = +today.slice(5, 7) * 100 + +today.slice(8, 10), a = f.from[0] * 100 + f.from[1], b = f.to[0] * 100 + f.to[1];
  return a <= b ? md >= a && md <= b : md >= a || md <= b;
}
export function festivalLevel(f: Festival, t: FestivalTub): Level {
  const seed = hashString(t.key), k = t.year > FIRST_YEAR ? 2 : t.n;
  return generate({ id: t.key, seed, count: 30 + k * 7, kinds: 7 + k, mood: k === 1 ? 'Calm' : k === 2 ? 'Busy' : 'Soggy', rules: { ...f.rules, ...(k < 3 ? { refreeze: undefined } : {}) }, pool: [...ING_IDS], must: [...f.must], dish: f.dishes[t.year > FIRST_YEAR ? t.year % 3 : t.n - 1], dishes: ALL, twos: 0.35 });
}

/** The rosette is for the first three tubs. Later years are a bonus. */
export const firstThree = (f: Festival) => [1, 2, 3].map((n) => `${f.id} ${FIRST_YEAR} ${n}`);
export const wonRosette = (f: Festival, events: Record<string, unknown>) => firstThree(f).every((k) => events[k]);

export interface RushTub { key: string; stop: number; n: number; }
export const RUSH: readonly RushTub[] = Array.from({ length: 18 }, (_, i) => ({ key: `rush ${i + 1}`, stop: Math.floor(i / 3), n: (i % 3) + 1 }));
const RUSH_RULES: Rules[] = [{}, { leaves: 12 }, { dark: true }, { seq: true }, { rock: 0.6 }, { ice: 1 }];
export function rushLevel(t: RushTub): Level {
  const seed = hashString(t.key + ' tub'), pool = ING_IDS.slice(0, 9 + t.stop * 3);
  return generate({ id: t.key, seed, count: 24 + t.n * 3 + t.stop, kinds: Math.min(pool.length, 6 + t.n), mood: 'Busy', rules: { ...RUSH_RULES[t.stop] }, pool, dishes: RECIPES.filter((r) => r.stop <= t.stop).map((r) => r.id), twos: 0.4 });
}
/**
 * Seconds on the clock. The main game is paced at about five seconds an item, so a first try at an easy Rush tub allows a little over four.
 * Gold leaves about two and a half. Rules that take extra touches get extra time.
 */
export function rushTime(t: RushTub, l: Level): number {
  const items = l.orders.reduce((a, o) => a + o.items.length, 0);
  return Math.round((items * (4.6 - t.n * 0.4) + [0, 14, 34, 10, 5, 32][t.stop]) / 5) * 5;
}
/** The least time left that earns each medal: any, a fifth, two fifths. */
export const MEDAL_AT = [0, 0, 0.2, 0.4];
/** 1 bronze for finishing, 2 silver with a fifth of the time left, 3 gold with two fifths. */
export const medal = (left: number, total: number) => (left >= total * MEDAL_AT[3] ? 3 : left >= total * MEDAL_AT[2] ? 2 : 1);
