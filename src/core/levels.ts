import { INGREDIENTS, ING, type IngredientId } from './ingredients.ts';
import { RECIPES } from './recipes.ts';
import { Rng } from './rng.ts';
import SEEDS from './seeds.json' with { type: 'json' };

export type Mood = 'Calm' | 'Busy' | 'Soggy';
export interface Order { items: IngredientId[]; dish?: number; seq?: boolean; }
export interface Rules {
  leaves?: number;            // how many leaves cover the water
  dark?: boolean;             // only the lantern's pool is lit
  seq?: boolean;              // some orders are collected left to right
  rock?: number;              // strength of passing boats' wash
  ice?: number;               // taps needed per patch of ice
  refreeze?: boolean;         // a hole freezes over after each order
}
export interface Level { id: string; seed: number; mood: Mood; orders: Order[]; rules: Rules; }

export const STOPS = [
  { name: 'Mallow Wharf', rule: 'Find, tilt and serve', blurb: 'Reeds, ducks and a slow start.' },
  { name: 'Withy Bend', rule: 'Swipe the leaves aside', blurb: 'The willows are letting go of their leaves.' },
  { name: 'Lantern Lock', rule: 'Your lantern lights where you touch', blurb: 'After dark, the lock glows and the tub does not.' },
  { name: 'Kiln Basin', rule: 'Numbered orders go left to right', blurb: 'Brick chimneys, warm walls, fussy potters.' },
  { name: 'The Long Tunnel', rule: 'Passing boats rock the tub', blurb: 'Half a mile of dark, and everyone is in a hurry.' },
  { name: 'Frost Fair', rule: 'Tap the ice to crack it', blurb: 'The canal has frozen and the whole valley is on it.' },
] as const;
export const LEVELS_PER_STOP = 20;
export const TOTAL_LEVELS = 120;

/** Levels within a stop where its three new ingredients arrive. */
export const NEW_AT = [1, 4, 7];

export function ingredientsFor(stop: number, k: number): IngredientId[] {
  const out: IngredientId[] = [];
  for (const g of INGREDIENTS) {
    if (g.stop < stop) out.push(g.id);
    else if (g.stop === stop) {
      if (stop === 0) out.push(g.id);
      else { const idx = INGREDIENTS.filter((x) => x.stop === stop).indexOf(g); if (k >= NEW_AT[idx]) out.push(g.id); }
    }
  }
  return out;
}

export interface Spec {
  id: string; seed: number; count: number; kinds: number; mood: Mood; rules: Rules;
  pool: IngredientId[];
  /** Ingredients that must appear. */
  must?: IngredientId[];
  /** Dish that must appear, and dishes that may. */
  dish?: number; dishes: number[];
  /** Share of orders that ask for two things rather than three. */
  twos?: number;
  sinkShare?: number;
  /** How far down the queue to look for a customer who wants different food from those already waiting. Nothing in common means a careless board fills up. */
  apart?: number;
  /** Chance that an order asks for the same thing twice. Repeats are easier to serve. */
  twice?: number;
  /** 0 to 1: how strongly the first customers ask for food that lies under the rest. */
  deep?: number;
}

/** Build a level from its spec. The food in the tub is exactly the food in the orders, so nothing can be left over. */
export function generate(s: Spec): Level {
  const r = new Rng(s.seed);
  const kinds: IngredientId[] = [...new Set([...(s.dish !== undefined ? RECIPES[s.dish].items : []), ...(s.must ?? [])])];
  // Lookalikes travel together when there is room.
  const rest = r.shuffle(s.pool.filter((p) => !kinds.includes(p)));
  const sinkWant = s.sinkShare ?? 0.5;
  while (kinds.length < s.kinds && rest.length) {
    const like = kinds.map((k) => ING[k].like).find((l) => l && rest.includes(l) && r.next() < 0.6);
    let pick = like;
    if (!pick) {
      const sunk = kinds.filter((k) => !ING[k].floats).length / Math.max(1, kinds.length);
      pick = rest.find((p) => ING[p].floats === (sunk > sinkWant)) ?? rest[0];
    }
    rest.splice(rest.indexOf(pick), 1);
    kinds.push(pick);
  }
  const usable = s.dishes.filter((d) => RECIPES[d].items.every((i) => kinds.includes(i)));
  const orders: Order[] = [];
  let left = s.count;
  const put = (o: Order) => { orders.push(o); left -= o.items.length; };
  if (s.dish !== undefined) { put({ items: [...RECIPES[s.dish].items], dish: s.dish }); }
  for (const m of s.must ?? []) if (!orders.some((o) => o.items.includes(m))) put({ items: [m, r.pick(kinds)] });
  const count: Record<string, number> = {};
  const bump = (it: IngredientId[]) => it.forEach((i) => (count[i] = (count[i] ?? 0) + 1));
  orders.forEach((o) => bump(o.items));
  while (left > 0) {
    if (left === 1) { const o = orders.find((x) => x.items.length === 2 && x.dish === undefined); if (o) { const i = r.pick(kinds); o.items.push(i); left--; continue; } }
    let size = left === 2 ? 2 : left === 4 ? 2 : left === 3 ? 3 : r.next() < (s.twos ?? 0.35) ? 2 : 3;
    if (left === 1) size = 1;
    const ds = usable.filter((d) => RECIPES[d].items.length === size && orders.filter((o) => o.dish === d).length < 2);
    if (ds.length && r.next() < 0.45) { const d = r.pick(ds); const it = [...RECIPES[d].items]; bump(it); put({ items: it, dish: d }); continue; }
    const items: IngredientId[] = [];
    while (items.length < size) {
      // favour kinds that have been used least, so every kind in the tub matters
      // (the noise is drawn before sorting: engines compare in different orders, and a level must be the same everywhere)
      const c = kinds.map((k) => ({ k, v: (count[k] ?? 0) + (r.next() - 0.5) * 3 })).sort((a, b) => a.v - b.v).map((x) => x.k);
      const p = c[0];
      if (items.length && r.next() < (s.twice ?? 0.28)) items.push(items[0]); else items.push(p);
      count[items[items.length - 1]] = (count[items[items.length - 1]] ?? 0) + 1;
    }
    put({ items: r.shuffle(items) });
  }
  // Recognise a dish that turned up by chance.
  const key = (a: readonly string[]) => [...a].sort().join();
  for (const o of orders) if (o.dish === undefined) { const d = s.dishes.find((x) => key(RECIPES[x].items) === key(o.items)); if (d !== undefined) o.dish = d; }
  const first = s.dish !== undefined ? orders.shift()! : null;
  r.shuffle(orders);
  if (s.deep) {
    // Sunken food is wanted while the tub is still full, so the player has to look for it.
    const sunk = (o: Order) => o.items.filter((i) => !ING[i].floats).length / o.items.length;
    const place = new Map(orders.map((o, i) => [o, i / orders.length - sunk(o) * s.deep! * 1.5]));
    orders.sort((a, b) => place.get(a)! - place.get(b)!);
  }
  if (s.apart) for (let i = 1; i < orders.length; i++) {
    const near = [...orders.slice(Math.max(0, i - 2), i)].flatMap((o) => o.items), shared = (o: Order) => o.items.filter((x) => near.includes(x)).length;
    let best = i;
    for (let j = i + 1; j < Math.min(orders.length, i + s.apart); j++) if (shared(orders[j]) < shared(orders[best])) best = j;
    orders.splice(i, 0, ...orders.splice(best, 1));
  }
  if (first) orders.splice(Math.min(orders.length, 1 + r.int(3)), 0, first);
  // Two customers at the hatch never ask for exactly the same thing if it can be helped.
  for (let i = 1; i < orders.length; i++) {
    const near = (o: Order, at: number) => [1, 2, 3].some((d) => at - d >= 0 && key(orders[at - d].items) === key(o.items));
    if (near(orders[i], i)) for (let j = i + 1; j < orders.length; j++) if (!near(orders[j], i)) { [orders[i], orders[j]] = [orders[j], orders[i]]; break; }
  }
  if (s.rules.seq) {
    const share = s.mood === 'Calm' ? 0.4 : s.mood === 'Busy' ? 0.75 : 0.95;
    for (const o of orders) if (new Set(o.items).size > 1 && r.next() < share) o.seq = true;
    if (!orders.slice(0, 3).some((o) => o.seq)) { const o = orders.find((x) => new Set(x.items).size > 1); if (o) o.seq = true; }
  }
  return { id: s.id, seed: s.seed, mood: s.mood, orders, rules: s.rules };
}

const DISH_AT = (stop: number, k: number) => RECIPES.find((r) => r.stop === stop && r.from === k)?.id;
const MOODS = 'CCCCBCBSBCBSBBSCBSBS';   // the shape of tension across each stop
/** The plan for a main level, before a seed has been chosen for it. */
export function mainSpec(n: number, seed: number): Spec {
  const stop = Math.floor((n - 1) / 20), k = ((n - 1) % 20) + 1;
  const m = MOODS[k - 1], mood: Mood = m === 'C' ? 'Calm' : m === 'B' ? 'Busy' : 'Soggy';
  const lift = mood === 'Calm' ? 0 : mood === 'Busy' ? 1 : 2;
  let pool = ingredientsFor(stop, k);
  let count = Math.round(36 + k * 0.6 + stop * 1.4 + lift * 5);
  let kinds = Math.min(pool.length, Math.round(6.5 + k * 0.15 + stop * 0.4 + lift * 1.1));
  if (stop === 5) kinds--;   // breaking the ice already slows the search
  let sinkShare = 0.5, deep = 0;
  const must: IngredientId[] = [];
  if (stop > 0) INGREDIENTS.filter((g) => g.stop === stop).forEach((g, i) => { if (NEW_AT[i] === k) must.push(g.id); });
  else if (n <= 5) {
    count = [25, 29, 33, 37, 42][n - 1];
    pool = ([['tomato', 'apple', 'mushroom', 'carrot'], ['tomato', 'apple', 'carrot', 'egg', 'mushroom'], ['lemon', 'tomato', 'potato', 'carrot', 'apple'],
      ['egg', 'mushroom', 'beetroot', 'lemon', 'potato'], ['peas', 'tomato', 'potato', 'beetroot', 'egg', 'apple']] as IngredientId[][])[n - 1];
    kinds = pool.length;
  }
  // Some tunnel levels go dark. The lantern makes those hard enough, so they keep to fewer kinds and simple orders.
  const unlit = stop === 4 && (k === 11 || k === 15 || k === 18 || k === 20);
  if (unlit) kinds -= lift;
  // More kinds means fewer of each, so what a customer wants is less often in plain sight.
  if (n > 5 && stop !== 2 && stop !== 5 && !unlit) { deep = 0.5 + lift * 0.4; count += 1 + lift * 3; sinkShare = 0.4; kinds = Math.min(pool.length, kinds + (stop > 2 ? lift + 2 : lift + 1)); }
  count = Math.min(60, Math.max(25, count));
  const rules: Rules = {};
  const inStop = stop;
  if (inStop === 1) rules.leaves = Math.round(18 + k * 0.4 + lift * 7);
  if (inStop === 2) rules.dark = true;
  if (inStop === 3) rules.seq = true;
  if (inStop === 4) rules.rock = 0.55 + k * 0.012 + lift * 0.12;
  if (inStop === 5) { rules.ice = k > 12 && lift > 0 ? 2 : 1; if (k > 6 && lift > 0) rules.refreeze = true; }
  // Later on, harder levels borrow an earlier trick, so the last level of a stop asks for everything learned so far.
  if (mood === 'Soggy') {
    if (inStop === 2) rules.leaves = 8;
    if (inStop === 3) rules.leaves = 26;
    if (inStop === 4) { if (unlit) rules.dark = true; else { rules.leaves = 20; rules.seq = true; } }
    if (inStop === 5 && k > 14) rules.seq = true;
  } else if (mood === 'Busy' && k > 5) {
    if (inStop === 3) rules.leaves = 18;
    if (inStop === 4) { if (unlit) rules.dark = true; else rules.leaves = 14; }
  }
  const dishes = RECIPES.filter((r) => r.stop < stop || (r.stop === stop && r.from <= k)).map((r) => r.id);
  return { id: String(n), seed, count, kinds, mood, rules, pool, must, dish: DISH_AT(stop, k), dishes, sinkShare, deep, apart: n < 4 || unlit || stop === 5 ? 0 : 4 + lift * 4, twos: n < 3 || stop === 5 ? (mood === 'Calm' ? 0.5 : 0.35) : mood === 'Calm' ? 0.3 : mood === 'Busy' ? 0.15 : 0.05, twice: n < 3 || stop === 5 ? 0.28 : 0.05 };
}

const made = new Map<number, Level>();
/** One of the 120 main levels. */
export function mainLevel(n: number): Level {
  let l = made.get(n);
  if (!l) { l = generate(mainSpec(n, SEEDS[n - 1])); made.set(n, l); }
  return l;
}
