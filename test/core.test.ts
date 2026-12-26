import assert from 'node:assert/strict';
import { test } from 'node:test';
import { play } from '../src/core/bot.ts';
import { canExtra, canRefit, EXTRA_PRICE, EXTRAS, REFIT_PRICE, REFITS, reward, spare, type Purse } from '../src/core/economy.ts';
import { dailyLevel, dayNumber, dayString, FESTIVALS, festivalLevel, festivalTubs, firstThree, inSeason, medal, RUSH, rushLevel, rushTime, wonRosette } from '../src/core/extras.ts';
import { Game } from '../src/core/game.ts';
import { ING_IDS, INGREDIENTS } from '../src/core/ingredients.ts';
import { ingredientsFor, mainLevel, mainSpec, STOPS, TOTAL_LEVELS, type Level, type Order } from '../src/core/levels.ts';
import { RECIPES } from '../src/core/recipes.ts';
import { Rng } from '../src/core/rng.ts';

const L = (orders: string[], rules = {}, seq = false): Level => ({ id: 't', seed: 3, mood: 'Calm', rules, orders: orders.map((o) => ({ items: o.split(' ') as Order['items'], seq })) });
const take = (g: Game, t: string) => { const i = g.tub.types.findIndex((x, k) => x === t && g.tub.inTub[k]); assert.ok(i >= 0, 'no ' + t); return g.pick(i); };
const all = Array.from({ length: TOTAL_LEVELS }, (_, i) => mainLevel(i + 1));

test('the design numbers hold', () => {
  assert.equal(all.length, 120); assert.equal(STOPS.length, 6); assert.equal(INGREDIENTS.length, 24); assert.equal(ingredientsFor(0, 1).length, 9);
  assert.equal(RECIPES.length, 36); for (let s = 0; s < 6; s++) assert.equal(RECIPES.filter((r) => r.stop === s).length, 6);
  assert.equal(EXTRAS.length, 20); assert.equal(REFITS.length, 6);
  assert.equal(REFITS.length * REFIT_PRICE, 240); assert.equal(EXTRAS.length * EXTRA_PRICE, 120);
  assert.equal(INGREDIENTS.filter((i) => i.floats).length, 12);
});
test('every level holds 25 to 60 ingredients in orders of two or three', () => {
  for (const l of all) { const n = l.orders.flatMap((o) => o.items).length; assert.ok(n >= 25 && n <= 60, `${l.id}: ${n}`); for (const o of l.orders) assert.ok(o.items.length === 2 || o.items.length === 3, l.id); }
});
test('no level asks for food the player has not met', () => {
  all.forEach((l, i) => { const ok = ingredientsFor(Math.floor(i / 20), (i % 20) + 1); for (const o of l.orders) for (const t of o.items) assert.ok(ok.includes(t), `${l.id} ${t}`); });
});
test('every dish and every ingredient turns up on time', () => {
  for (const r of RECIPES) assert.ok(mainLevel(r.stop * 20 + r.from).orders.some((o) => o.dish === r.id), r.name);
  const seen = new Set(all.flatMap((l) => l.orders.flatMap((o) => o.items))); assert.equal(seen.size, 24);
  const key = (a: readonly string[]) => [...a].sort().join(); assert.equal(new Set(RECIPES.map((r) => key(r.items))).size, 36);
});
test('levels are all different', () => { assert.equal(new Set(all.map((l) => l.orders.map((o) => o.items.join()).join('|'))).size, 120); });
test('each stop brings its rule', () => {
  const has = (s: number, k: string) => all.slice(s * 20, s * 20 + 20).every((l) => (l.rules as Record<string, unknown>)[k]);
  assert.ok(has(1, 'leaves') && has(2, 'dark') && has(3, 'seq') && has(4, 'rock') && has(5, 'ice')); assert.ok(all.slice(0, 20).every((l) => !Object.keys(l.rules).length));
  for (const l of all.slice(60, 80)) assert.ok(l.orders.some((o) => o.seq), l.id);
});

test('three customers from the start, and serving frees the board', () => {
  const g = new Game(L(['tomato egg', 'apple apple', 'carrot egg', 'lemon lemon'])); assert.equal(g.seats.filter(Boolean).length, 3);
  take(g, 'tomato'); assert.deepEqual(g.ticks(g.seats[0]!.order), [true, false]); take(g, 'egg');
  assert.equal(g.served, 1); assert.equal(g.free, 6); assert.equal(g.left, 6);
});
test('a full board stops picking until the saucer, rinse or going back', () => {
  const mk = () => { const g = new Game(L(['tomato tomato egg', 'apple apple egg', 'carrot carrot egg', 'lemon lemon lemon'])); for (const t of ['tomato', 'tomato', 'apple', 'apple', 'carrot', 'carrot']) take(g, t); assert.ok(g.full); return g; };
  let g = mk(); assert.equal(take(g, 'egg'), false); assert.ok(g.useSaucer()); assert.equal(g.board.length, 7); take(g, 'egg'); assert.equal(g.served, 1); assert.ok(!g.full); assert.ok(!g.cleanLost, 'the saucer is not a rinse'); assert.ok(!g.useSaucer());
  g = mk(); assert.ok(g.useRinse()); assert.equal(g.left, 12); assert.ok(g.cleanLost); assert.ok(!g.useRinse());
  g = mk(); assert.ok(g.goBack()); assert.equal(g.left, 12); assert.equal(g.free, 6); assert.ok(g.cleanLost);
  const h = new Game(L(['tomato tomato egg', 'apple apple egg', 'carrot carrot egg']), { saucer: true }); h.useSaucer(); assert.equal(h.board.length, 8);
});
test('going back lands on the last order served, then further', () => {
  const g = new Game(L(['tomato egg', 'apple apple', 'carrot egg', 'lemon lemon', 'potato potato']));
  take(g, 'tomato'); take(g, 'egg'); take(g, 'apple'); take(g, 'apple'); take(g, 'lemon'); assert.equal(g.served, 2);
  g.goBack(); assert.equal(g.served, 2); assert.equal(g.free, 6); g.goBack(); assert.equal(g.served, 1); g.goBack(); assert.equal(g.served, 0); assert.equal(g.left, 10); g.goBack(); assert.equal(g.served, 0);
});
test('numbered orders hold food back until its turn', () => {
  const g = new Game(L(['tomato egg carrot'], {}, true)); assert.equal(take(g, 'carrot'), false); assert.equal(take(g, 'egg'), false);
  assert.ok(take(g, 'tomato')); assert.equal(take(g, 'carrot'), false); assert.ok(take(g, 'egg')); assert.ok(take(g, 'carrot')); assert.ok(g.won);
});
test('the ladle fetches something wanted and recharges after three orders, or two with fresh paint', () => {
  for (const [refit, wait] of [[false, 3], [true, 2]] as const) {
    const g = new Game(L(['tomato egg', 'apple egg', 'carrot egg', 'lemon egg', 'potato egg']), { ladle: refit }); assert.ok(g.useLadle()); assert.equal(g.ladleWait, wait); assert.ok(!g.useLadle());
    for (let k = 0; k < wait; k++) { const o = g.seats.find((s) => s)!.order; for (const t of g.missing(o)) take(g, t); } assert.equal(g.ladleWait, 0);
  }
});
test('the plug works once, clears ice, and the water comes back', () => {
  const g = new Game(L(['tomato egg', 'apple egg', 'carrot egg', 'lemon egg'], { ice: 2 })); assert.ok(g.tub.ice.some((c) => c.hp)); assert.ok(g.usePlug()); for (let i = 0; i < 240; i++) g.step();
  assert.ok(g.tub.water < 0.01); assert.ok(g.tub.ice.every((c) => !c.hp)); for (let i = 0; i < g.tub.n; i++) assert.ok(g.tub.py[i] < 1.7, 'food should lie low'); assert.ok(!g.usePlug());
  take(g, 'tomato'); take(g, 'egg'); take(g, 'apple'); take(g, 'egg'); for (let i = 0; i < 240; i++) g.step(); assert.ok(g.tub.water > 1.4);
});
test('tilting sends heavy food low and floating food high', () => {
  const g = new Game(mainLevel(12)); for (let i = 0; i < 200; i++) g.step(); g.tub.setTilt(1, 0); for (let i = 0; i < 240; i++) g.step();
  const m = (f: number) => { let s = 0, c = 0; for (let i = 0; i < g.tub.n; i++) if (g.tub.floats[i] === f) { s += g.tub.px[i]; c++; } return s / c; }; assert.ok(m(0) > 0.5 && m(1) < -0.3, `${m(0)} ${m(1)}`);
});
test('food never leaves the tub or turns to nonsense', () => {
  const g = new Game(mainLevel(120)), r = new Rng(5); g.tub.pour();
  for (let i = 0; i < 3000; i++) { if (i % 90 === 0) g.tub.setTilt(r.range(-1, 1), r.range(-1, 1)); if (i % 400 === 0) g.tub.rock(1); g.step(); }
  for (let i = 0; i < g.tub.n; i++) { assert.ok(Number.isFinite(g.tub.px[i])); assert.ok(Math.hypot(g.tub.px[i], g.tub.pz[i]) < 3.2 && g.tub.py[i] > 0 && g.tub.py[i] < 3.4, `${i} ${g.tub.px[i]} ${g.tub.py[i]} ${g.tub.pz[i]}`); }
});
test('after every order served there is always one that fits the spaces left', () => {
  const r = new Rng(9);
  for (let n = 1; n <= 120; n += 7) {
    const g = new Game(mainLevel(n)); let last = 0;
    for (let k = 0; k < 400 && !g.won; k++) {
      if (g.full) { g.goBack(); if (r.next() < 0.3) g.goBack(); last = g.served; }
      const c: number[] = []; for (let i = 0; i < g.tub.n; i++) if (g.tub.inTub[i] && g.heldBy(g.tub.types[i]) < 0) c.push(i);
      g.pick(r.pick(c));
      if (g.served !== last && !g.won) { last = g.served; assert.ok(g.seats.some((s) => s && g.missing(s.order).length <= g.free), `level ${n} jammed after ${g.served}`); }
    }
  }
});
test('a careless player can still finish, using what is on offer', () => { for (const n of [18, 40, 58, 79, 99, 119]) assert.ok(play(mainLevel(n), { scatter: 0.9, helpers: true, seed: 4 }).won, String(n)); });
test('a half-finished tub is saved and comes back the same', () => {
  const g = new Game(mainLevel(105)); for (let i = 0; i < 60; i++) g.step(); g.crack(3); g.useLadle(); const o = g.seats[1]!.order; for (const t of g.missing(o)) { while (g.heldBy(t) >= 0) take(g, g.wants(o)[0]); take(g, t); } g.useSaucer();
  const s = JSON.parse(JSON.stringify(g.save())), h = new Game(mainLevel(105), {}, s);
  assert.equal(h.served, g.served); assert.equal(h.left, g.left); assert.deepEqual(h.board, g.board); assert.deepEqual(h.seats, g.seats); assert.deepEqual(h.tub.ice.map((c) => c.hp), g.tub.ice.map((c) => c.hp)); assert.equal(h.ladleWait, g.ladleWait); assert.equal(h.hist.length, g.hist.length);
});

test('finishing pays for the whole boat, whatever is spent on extras', () => {
  assert.equal(reward(undefined, false), 2); assert.equal(reward(undefined, true), 3); assert.equal(reward(1, true), 1); assert.equal(reward(1, false), 0); assert.equal(reward(2, true), 0);
  const r = new Rng(2);
  for (let run = 0; run < 60; run++) {
    const p: Purse = { buttons: 0, done: {}, refits: 0, extras: [] }, skill = r.next();
    for (let n = 1; n <= 120; n++) {
      const clean = r.next() < skill; p.buttons += reward(undefined, clean); p.done[n] = clean ? 2 : 1;
      for (const e of r.shuffle([...EXTRAS])) if (canExtra(p, e.id) === 'yes') { p.buttons -= EXTRA_PRICE; p.extras.push(e.id); }   // spends on looks at every chance
      if (canRefit(p) && r.next() < 0.5) { p.buttons -= REFIT_PRICE; p.refits++; }
      assert.ok(spare(p) >= 0);
    }
    while (canRefit(p)) { p.buttons -= REFIT_PRICE; p.refits++; } assert.equal(p.refits, 6);
  }
  const p: Purse = { buttons: 0, done: {}, refits: 0, extras: [] }; for (let n = 1; n <= 120; n++) { p.buttons += 3; p.done[n] = 2; } assert.equal(p.buttons, 360);
});
test('each refit arrives by the end of its stop, and only the first can come early, even for the best and the thriftless', () => {
  for (const pay of [2, 3]) for (const spend of [true, false]) {
    const p: Purse = { buttons: 0, done: {}, refits: 0, extras: [] }, at: number[] = [];
    for (let n = 1; n <= 120; n++) {
      p.buttons += pay; p.done[n] = pay === 3 ? 2 : 1;
      if (canRefit(p)) { p.buttons -= REFIT_PRICE; p.refits++; at.push(n); }
      if (spend) for (const e of EXTRAS) if (canExtra(p, e.id) === 'yes') { p.buttons -= EXTRA_PRICE; p.extras.push(e.id); }
    }
    assert.deepEqual(at.slice(1), [40, 60, 80, 100, 120]); assert.ok(at[0] <= 20);
  }
});
test('daily tubs are the same for everyone and never lost', () => {
  assert.deepEqual(dailyLevel('2027-02-14'), dailyLevel('2027-02-14')); assert.notDeepEqual(dailyLevel('2027-02-14').orders, dailyLevel('2027-02-21').orders); assert.equal(dayString(dayNumber('2028-02-29')), '2028-02-29');
});
test('festivals stay open and gain a tub each year', () => {
  const f = FESTIVALS[1]; assert.equal(festivalTubs(f, '2026-12-26').length, 3); assert.equal(festivalTubs(f, '2027-06-30').length, 3); assert.equal(festivalTubs(f, '2027-07-01').length, 4); assert.equal(festivalTubs(f, '2029-01-01').length, 5);
  assert.ok(inSeason(FESTIVALS[4], '2026-12-26') && inSeason(FESTIVALS[4], '2027-01-03') && !inSeason(FESTIVALS[4], '2027-02-01')); assert.equal(medal(10, 100), 1); assert.equal(medal(20, 100), 2); assert.equal(medal(40, 100), 3);
});
test('every festival tub brings its season’s food and its dish of the day', () => {
  for (const f of FESTIVALS) for (const t of festivalTubs(f, '2030-12-31')) {
    const l = festivalLevel(f, t), food = new Set(l.orders.flatMap((o) => o.items)); for (const m of f.must) assert.ok(food.has(m), `${t.key} ${m}`);
    if (t.year === 2026) assert.ok(l.orders.some((o) => o.dish === f.dishes[t.n - 1]), t.key);
    assert.deepEqual(festivalLevel(f, t), l);
  }
});
test('a rosette needs the first three tubs and nothing else', () => {
  const f = FESTIVALS[2], e: Record<string, 1> = {}; for (const k of firstThree(f)) { assert.ok(!wonRosette(f, e)); e[k] = 1; } assert.ok(wonRosette(f, e)); assert.ok(!wonRosette(f, { [`${f.id} 2027 1`]: 1, [firstThree(f)[0]]: 1, [firstThree(f)[1]]: 1 }));
});
test('Rush leaves time to finish at an easy pace and gets tighter within each stop', () => {
  RUSH.forEach((t, i) => { const l = rushLevel(t), n = l.orders.flatMap((o) => o.items).length, per = rushTime(t, l) / n; assert.ok(per > 3.3 && per < 6.5, `${t.key} ${per}`); if (t.n > 1) assert.ok(per < rushTime(RUSH[i - 1], rushLevel(RUSH[i - 1])) / rushLevel(RUSH[i - 1]).orders.flatMap((o) => o.items).length); });
});
void mainSpec; void ING_IDS;
