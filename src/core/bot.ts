/**
 * Plays levels the way a finger would: it only picks what is showing, tilts, brushes, moves the lantern and cracks ice.
 * The strict bot uses no helper at all, so a level it finishes can be finished by anyone, with everything else in reserve.
 */
import { Game, CLEAR, type Refits } from './game.ts';
import type { Level } from './levels.ts';
import { Rng } from './rng.ts';

export interface BotResult { won: boolean; picks: number; junk: number; tilts: number; fulls: number; backs: number; seconds: number; stuckAt?: number; }
export interface BotOptions { refits?: Refits; helpers?: boolean; /** Chance that a pick is hasty rather than planned. */ scatter?: number; seed?: number; }

export function play(level: Level, opt: BotOptions = {}): BotResult {
  const g = new Game(level, opt.refits ?? {});
  const r = new Rng(opt.seed ?? 7), scatter = opt.scatter ?? 0;
  const res: BotResult = { won: false, picks: 0, junk: 0, tilts: 0, fulls: 0, backs: 0, seconds: 0 };
  const run = (n: number) => { for (let i = 0; i < n; i++) g.step(); };
  run(150);
  let dry = 0, dir = r.range(0, 6.28), tries = 0;
  while (!g.won && tries++ < 2500) {
    g.events.length = 0;
    if (g.full) {
      res.fulls++;
      if (opt.helpers && g.useSaucer()) continue;
      res.backs++;
      if (!g.goBack()) break;
      if (res.backs % 3 === 0) g.goBack();
      run(60);
      continue;
    }
    // Orders that can still be finished with the spaces left, nearest to done first.
    const seats = g.seats.filter((s) => s).map((s) => ({ o: s!.order, m: g.missing(s!.order).length })).sort((a, b) => a.m - b.m);
    let goals = seats.filter((s) => s.m <= g.free);
    if (scatter && r.next() < scatter) {
      // A hasty player: grabs anything anybody wants, and now and then something nobody does.
      const slip = r.next() < 0.07, c: number[] = [];
      for (let i = 0; i < g.tub.n; i++) if (g.tub.inTub[i] && (slip || seats.some((s) => g.wants(s.o).includes(g.tub.types[i]))) && g.heldBy(g.tub.types[i]) < 0 && g.reachable(i)) c.push(i);
      if (c.length) { g.pick(r.pick(c)); res.picks++; run(30); continue; }
    }
    if (!goals.length) goals = seats;
    let got = -1;
    outer: for (const s of goals) for (const t of g.wants(s.o)) for (let i = 0; i < g.tub.n; i++) {
      if (g.tub.types[i] !== t || !g.tub.inTub[i]) continue;
      if (g.reachable(i)) { got = i; break outer; }
    }
    if (got >= 0) { g.pick(got); res.picks++; dry = 0; run(scatter ? 45 : 14); continue; }
    dry++;
    if (level.rules.dark && dry % 6 < 5) { const a = r.range(0, 6.28), d = Math.sqrt(r.next()) * 2.4; g.moveLight(Math.cos(a) * d, Math.sin(a) * d); run(6); continue; }
    if (g.tub.ice.some((c) => c.hp > 0) && dry % 3 !== 2) {
      const shut = g.tub.ice.map((_, i) => i).filter((i) => g.tub.ice[i].hp > 0);
      const c = r.pick(shut); while (g.tub.ice[c].hp > 0) g.crack(c); run(8); continue;
    }
    if (g.tub.leaves.length && dry % 3 !== 2) { for (let k = 0; k < 3; k++) { const a = r.range(0, 6.28), d = r.range(0, 1.6); g.tub.brush(Math.cos(a) * d, Math.sin(a) * d, Math.cos(a) * 7, Math.sin(a) * 7); run(8); } continue; }
    if (opt.helpers && dry === 6 && g.useLadle()) { res.picks++; continue; }
    if (opt.helpers && dry === 14 && g.usePlug()) { run(90); continue; }
    // Tilt the other way and look again.
    res.tilts++; dir += r.range(1.6, 3.6);
    g.tub.setTilt(Math.cos(dir), Math.sin(dir)); run(70);
    // Still hidden: move something out of the way if there is room to spare.
    if (dry > 5 && dry % 4 === 0 && g.free > 2) {
      const c: number[] = []; for (let i = 0; i < g.tub.n; i++) if (g.reachable(i) && g.heldBy(g.tub.types[i]) < 0) c.push(i);
      if (c.length) { g.pick(r.pick(c)); res.junk++; res.picks++; run(20); }
    }
  }
  res.won = g.won; res.seconds = g.elapsed; if (!g.won) res.stuckAt = g.served;
  void CLEAR;
  return res;
}
