// Plays the whole game through its real screens: every level, by touch events at screen positions, buying each refit
// from the boatyard as soon as it can, plus a dozen outings. Six phones run at once, one per stop, each starting where the last one ends.
// node tools/playthrough.mjs [stop 1-6]
import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { open } from './browser.mjs';
execSync('node tools/build.mjs --dev', { stdio: 'inherit' });
const inPage = () => {
  window.hold = true;
  const wait = (ms) => new Promise((r) => setTimeout(r, ms)), app = window.app, W = innerWidth, H = innerHeight;
  const adv = (t) => { for (let i = 0; i < t * 60; i++) app.cur.update(1 / 60); };
  const ev = (type, x, y) => { const t = document.elementFromPoint(x, y) ?? app.cur.el; t.dispatchEvent(new PointerEvent(type, { bubbles: true, clientX: x, clientY: y, pointerId: 1, pointerType: 'touch' })); };
  const tap = (x, y) => { ev('pointerdown', x, y); ev('pointerup', x, y); };
  const drag = (x, y, dx, dy, hold = 0) => { ev('pointerdown', x, y); for (let i = 1; i <= 8; i++) { ev('pointermove', x + (dx * i) / 8, y + (dy * i) / 8); adv(0.03); } adv(hold); ev('pointerup', x + dx, y + dy); };
  const btn = (re) => [...document.querySelectorAll('button')].reverse().find((b) => re.test(b.textContent) && b.offsetParent);
  const at = (v, x, y, z) => v.toScreen(v.tubG.position.clone().set(x, y, z).applyMatrix4(v.tubG.matrixWorld), W, H);
  // a part of the item that really shows, as an eye would choose
  const spot = (v, g, i) => { const p = v.itemScreen(i, W, H); for (let r = 0; r < 30; r += 5) for (let a = 0; a < 6.2; a += r ? 0.7 : 9) { const x = p.x + Math.cos(a) * r, y = p.y + Math.sin(a) * r, { o, d } = v.rayAt((x / W) * 2 - 1, 1 - (y / H) * 2); if (g.tub.hit(o, d) !== i) continue; const t = (g.tub.water - o.y) / d.y, X = o.x + d.x * t, Z = o.z + d.z * t; if (g.tub.leaves.some((l) => (l.x - X) ** 2 + (l.z - Z) ** 2 < l.r * l.r * 0.7) || g.tub.iceAt(X, Z)) continue; return { x, y }; } return p; };
  window.playLevel = async () => {
    const S = app.cur, g = S.g, v = S.view, st = { taps: 0, missed: 0, tilts: 0, fulls: 0, sec: 0 }; let dry = 0, k = 0;
    adv(3); const go = btn(/Moor up/); if (go) { go.click(); adv(1); }
    while (!g.won && k++ < 900) {
      if (k % 40 === 0) await wait(0);
      const b = g.full && (btn(/Open the saucer/) ?? btn(/Go back to the last/)); if (g.full) { st.fulls++; await wait(560); (b ?? btn(/Open the saucer/) ?? btn(/Go back to the last/))?.click(); adv(0.6); continue; }
      const seats = g.seats.filter(Boolean).map((s) => [g.missing(s.order).length, s.order]).sort((a, b) => a[0] - b[0]); let i = -1;
      for (const [, o] of seats) { for (const t of g.wants(o)) for (let j = 0; j < g.tub.n; j++) if (i < 0 && g.tub.types[j] === t && g.reachable(j)) i = j; if (i >= 0) break; }
      if (i >= 0) { const p = spot(v, g, i), n = g.left; tap(p.x, p.y); st.taps++; if (g.left === n) { st.missed++; if (++dry % 4 === 0) { const q = at(v, 3.2, 2, 0); drag(q.x, q.y, -60, 40); st.tilts++; adv(0.8); } } else dry = 0; adv(0.25); st.sec += 1.5; continue; }
      dry++; st.sec += 1; const a = k * 2.4, d = ((k * 0.37) % 1) * 2.3, r = g.level.rules, q = at(v, Math.cos(a) * d, 1.5, Math.sin(a) * d);
      if (r.dark && dry % 5) { tap(q.x, q.y); adv(0.1); continue; }
      if (r.ice && dry % 3 && g.tub.ice.some((c) => c.hp)) { const c = g.tub.ice.filter((c) => c.hp)[k % g.tub.ice.filter((c) => c.hp).length], z = at(v, c.x, 1.5, c.z); tap(z.x, z.y); adv(0.1); continue; }
      if (r.leaves && dry % 3) { const w = seats.flatMap((z) => g.wants(z[1])), j = [...g.tub.inTub].findIndex((on, z) => on && w.includes(g.tub.types[z]) && (z + dry) % 3 === 0), c = j >= 0 ? v.itemScreen(j, W, H) : at(v, 0, 1.5, 0), m = at(v, 0, 1.5, 0), q2 = Math.atan2(m.y - c.y, m.x - c.x) + ((dry % 3) - 1); drag(c.x, c.y, Math.cos(q2) * 90, Math.sin(q2) * 70); adv(0.2); continue; }
      if (dry > 12 && g.free > 2) { const c = []; for (let j = 0; j < g.tub.n; j++) if (g.reachable(j) && g.heldBy(g.tub.types[j]) < 0) c.push(j); if (c.length) { const p = v.itemScreen(c[k % c.length], W, H); tap(p.x, p.y); adv(0.3); } }
      const s = at(v, 0, 2, 3.25); drag(s.x, s.y, Math.cos(a) * 90, Math.sin(a) * 60); st.tilts++; st.sec += 1; adv(0.9);
    }
    adv(3); await wait(2600); adv(0.1);
    return { ...st, won: g.won, clean: !g.cleanLost, bank: app.save.buttons, next: !!btn(/^Level \d+/), text: document.querySelector('.panel')?.textContent ?? '' };
  };
  window.yard = async () => { const b = btn(/Fix the boat/); if (!b) return false; b.click(); await wait(30); btn(/Do the work/).click(); await wait(850); adv(4.2); await wait(20); return app.save.refits; };
  window.btn = btn;
};
const runStop = async (s) => {
  const a = s * 20 + 1, log = [], bad = [];
  const save = s ? { v: 1, done: Object.fromEntries(Array.from({ length: s * 20 }, (_, i) => [i + 1, 1])), refits: s, buttons: 0, seen: {}, settings: { calm: false } } : null;
  const o = await open({ w: 412, h: 860, dpr: 1, init: save ? `if(!localStorage.getItem('soggy-spoon'))localStorage.setItem('soggy-spoon',${JSON.stringify(JSON.stringify(save))});window.hold=true` : 'window.hold=true' });
  await o.page.waitForFunction('window.app&&app.cur'); await o.page.evaluate(inPage);
  let bank = 0, refits = s;
  await o.page.evaluate("btn(/^Play/).click()");
  for (let n = a; n < a + 20; n++) {
    const key = await o.page.evaluate('app.cur.g?.level.id'); if (key !== String(n)) { bad.push(`expected level ${n}, got ${key}`); break; }
    const r = await o.page.evaluate('playLevel()'); log.push({ n, ...r, text: undefined });
    bank += r.clean ? 3 : 2; if (!r.won) { bad.push(`level ${n} not finished`); break; } if (r.bank !== bank) bad.push(`level ${n}: ${r.bank} buttons, expected ${bank}`);
    if (bank >= 40 && refits < 6 && (!refits || n >= (refits + 1) * 20)) { const got = await o.page.evaluate('yard()'); bank -= 40; refits++; if (got !== refits) bad.push(`refit after ${n}: ${got}`); if (n < 120) await o.page.evaluate("btn(/^Play/).click()"); }
    else if (n < 120) await o.page.evaluate("btn(/^Level \\d+/).click()");
    if (n === a + 9) { await o.page.reload(); await o.page.waitForFunction('window.app&&app.cur'); await o.page.evaluate(inPage); const b2 = await o.page.evaluate('app.save.buttons'); if (b2 !== bank) bad.push('buttons lost on reload'); await o.page.evaluate("btn(/^Play/).click()"); }
  }
  if (s === 5) { await o.page.evaluate('for(let i=0;i<60;i++)app.cur.update(1/60);app.r.render(app.cur.scene,app.cur.cam)'); await o.page.waitForTimeout(300); mkdirSync('shots', { recursive: true }); await o.page.screenshot({ path: 'shots/finale.png' }); }
  if (refits !== s + 1) bad.push(`stop ${s + 1} ended with ${refits} refits`); if (o.errors.length) bad.push(...o.errors);
  await o.close(); return { log, bad };
};
// Outings: a week of daily tubs and the first tub of every festival, on a small phone.
const runOutings = async () => {
  const bad = [], log = [], save = { v: 1, done: Object.fromEntries(Array.from({ length: 120 }, (_, i) => [i + 1, 1])), refits: 6, buttons: 5, seen: {}, settings: { calm: false } };
  const o = await open({ w: 360, h: 640, dpr: 1, init: `localStorage.setItem('soggy-spoon',${JSON.stringify(JSON.stringify(save))});window.hold=true` });
  await o.page.waitForFunction('window.app&&app.cur'); await o.page.evaluate(inPage);
  const tubs = [...Array.from({ length: 7 }, (_, i) => `app.daily('2026-12-${20 + i}')`), ...[0, 1, 2, 3, 4].map((f) => `app.festival(FESTIVALS[${f}],festivalTubs(FESTIVALS[${f}],'2026-12-26')[0])`)];
  for (const t of tubs) { await o.page.evaluate(`void ${t}`); const r = await o.page.evaluate('playLevel()'); log.push(r); if (!r.won) bad.push(t + ' not finished'); if (r.bank !== 5) bad.push(t + ' changed the buttons'); }
  if (o.errors.length) bad.push(...o.errors);
  await o.close(); console.log(`outings: ${log.filter((r) => r.won).length}/${tubs.length} tubs${bad.length ? '\n  ' + bad.join('\n  ') : ''}`); return bad.length;
};
const only = +process.argv[2], stops = only ? [only - 1] : [0, 1, 2, 3, 4, 5], [all, outBad] = await Promise.all([Promise.all(stops.map(runStop)), only ? 0 : runOutings()]);
all.forEach((r, i) => { const L = r.log, sum = (k) => L.reduce((a, x) => a + x[k], 0); console.log(`stop ${stops[i] + 1}: ${L.filter((x) => x.won).length}/20 levels, ${sum('taps')} picks, ${sum('missed')} taps that didn't land, ${sum('tilts')} tilts, ${sum('fulls')} full boards${r.bad.length ? '\n  ' + r.bad.join('\n  ') : ''}`); });
writeFileSync('shots/playthrough.json', JSON.stringify(all));
if (outBad || all.some((r) => r.bad.length)) process.exit(1);
