import { ING, type IngredientId } from './ingredients.ts';
import type { Level, Order } from './levels.ts';
import { Rng } from './rng.ts';
import { Tub, TUB, type Vec3 } from './tub.ts';

export const REGULARS = ['Mrs Stilt', 'Bram', 'Teasel', 'Burdock', 'Dawdle'] as const;
export const BOARD = 6;
/** How much of an item must show before it can be picked. */
export const CLEAR = 0.4;

export interface Refits { ladle?: boolean; lantern?: boolean; bell?: boolean; fenders?: boolean; stove?: boolean; saucer?: boolean; }
export interface Seat { who: number; order: Order; }
export type GameEvent =
  | { t: 'pick'; item: number; slot: number; by: 'tap' | 'ladle' }
  | { t: 'covered'; item: number } | { t: 'notyet'; item: number; seat: number }
  | { t: 'leaf'; x: number; z: number } | { t: 'lantern'; x: number; z: number }
  | { t: 'crack'; cell: number; open: boolean } | { t: 'freeze'; cell: number }
  | { t: 'serve'; seat: number; who: number; order: Order; slots: number[]; served: number }
  | { t: 'arrive'; seat: number; who: number; swapped: boolean }
  | { t: 'full' } | { t: 'win' } | { t: 'drain' } | { t: 'refill' } | { t: 'rinse'; items: number[] }
  | { t: 'saucer' } | { t: 'back' } | { t: 'horn' } | { t: 'ladleReady' } | { t: 'miss' };

interface Snap {
  board: number[]; seats: (Seat | null)[]; pending: number[]; served: number; gone: number[];
  plug: boolean; saucer: boolean; saucerUsed: boolean; rinse: boolean; ladle: number; drained: number;
}
export interface Saved extends Snap { v: 1; hist: Snap[]; pos: number[]; cleanLost: boolean; orders: string; ice: number[]; light: [number, number]; elapsed: number; }

export class Game {
  level: Level;
  tub: Tub;
  refits: Refits;
  /** Item index in each space, or -1. Grows when the saucer opens. */
  board: number[] = new Array(BOARD).fill(-1);
  seats: (Seat | null)[] = [null, null, null];
  pending: number[] = [];
  served = 0;
  plugUsed = false; rinseUsed = false; saucerUsed = false; saucerOpen = false;
  /** Orders still to serve before the ladle is ready again. 0 means ready. */
  ladleWait = 0;
  /** Orders still to serve before the tub refills. 0 means it holds water. */
  drained = 0;
  /** True once Rinse or going back has been used: the bonus button is gone. */
  cleanLost = false;
  won = false; full = false;
  light = { x: 0, z: 0 };
  events: GameEvent[] = [];
  hist: Snap[] = [];
  elapsed = 0;
  private nextBoat = 14; private horned = false;
  private rng: Rng;

  constructor(level: Level, refits: Refits = {}, saved?: Saved) {
    this.level = level; this.refits = refits;
    this.rng = new Rng(level.seed ^ 0x9e3779b9);
    const items = this.rng.shuffle(level.orders.flatMap((o) => o.items));
    this.tub = new Tub(items, level.seed);
    if (level.rules.leaves) this.tub.addLeaves(level.rules.leaves);
    if (level.rules.ice) {
      this.tub.addIce(level.rules.ice);
      if (refits.stove) this.meltStove();
    }
    this.pending = level.orders.map((_, i) => i);
    for (let s = 0; s < 3; s++) this.seat(s, true);
    this.events.length = 0;
    if (saved) this.load(saved); else this.hist.push(this.snap());
  }
  private meltStove(): void {
    for (const c of this.tub.ice) if (Math.hypot(c.x - 0.5, c.z - 0.9) < 1.15) c.hp = 0;
  }
  get lightR(): number { return this.refits.lantern ? 1.75 : 1.25; }
  get ladleEvery(): number { return this.refits.ladle ? 2 : 3; }
  get left(): number { let c = 0; for (let i = 0; i < this.tub.n; i++) c += this.tub.inTub[i]; return c; }
  get total(): number { return this.level.orders.length; }
  /** The customer after the three at the hatch, for the queue bell. */
  get nextOrder(): Order | null { return this.pending.length ? this.level.orders[this.pending[0]] : null; }

  // ---- orders ---------------------------------------------------------------
  /** Which parts of an order the board already covers. */
  ticks(o: Order): boolean[] {
    const have: Partial<Record<IngredientId, number>> = {};
    for (const b of this.board) if (b >= 0) { const t = this.tub.types[b]; have[t] = (have[t] ?? 0) + 1; }
    const out: boolean[] = [];
    let open = true;
    for (const t of o.items) {
      const ok = open && (have[t] ?? 0) > 0;
      if (ok) have[t]!--; else if (o.seq) open = false;
      out.push(ok);
    }
    return out;
  }
  missing(o: Order): IngredientId[] {
    // Food waiting on the board for its turn still counts as found.
    const have: Partial<Record<IngredientId, number>> = {};
    for (const b of this.board) if (b >= 0) { const t = this.tub.types[b]; have[t] = (have[t] ?? 0) + 1; }
    return o.items.filter((t) => { if ((have[t] ?? 0) > 0) { have[t]!--; return false; } return true; });
  }
  /** What a customer will take right now: everything missing, or just the next in line. */
  wants(o: Order): IngredientId[] {
    if (!o.seq) return this.missing(o);
    const m = this.missing(o);
    return m.length ? [m[0]] : [];
  }
  get free(): number { return this.board.filter((b) => b < 0).length; }
  /** Seat holding this ingredient back because its turn has not come, or -1. */
  heldBy(t: IngredientId): number {
    let held = -1;
    for (let s = 0; s < 3; s++) {
      const o = this.seats[s]?.order;
      if (!o) continue;
      if (this.wants(o).includes(t)) return -1;
      if (o.seq && this.missing(o).includes(t)) held = s;
    }
    return held;
  }
  private seat(s: number, quiet = false): void {
    if (!this.pending.length) { this.seats[s] = null; return; }
    let at = 0, swapped = false;
    if (!quiet) {
      // Always leave a way through: if no waiting order fits the spaces left, someone further back who can be served goes first.
      const fits = (o: Order) => this.missing(o).length <= this.free;
      const ok = this.seats.some((x, i) => i !== s && x && fits(x.order));
      if (!ok && !fits(this.level.orders[this.pending[0]])) {
        const j = this.pending.findIndex((p) => fits(this.level.orders[p]));
        if (j > 0) { at = j; swapped = true; }
      }
    }
    const [p] = this.pending.splice(at, 1);
    const busy = this.seats.filter((x, i) => x && i !== s).map((x) => x!.who);
    const last = this.seats[s]?.who;
    const who = this.rng.pick([0, 1, 2, 3, 4].filter((w) => !busy.includes(w) && w !== last));
    this.seats[s] = { who, order: this.level.orders[p] };
    this.events.push({ t: 'arrive', seat: s, who, swapped });
  }

  // ---- picking ----------------------------------------------------------------
  /** A tap, as a ray in the tub's frame. */
  tapRay(o: Vec3, d: Vec3): void {
    if (this.won || this.full) return;
    const tub = this.tub;
    const wy = tub.water, tt = (wy - o.y) / d.y, sx = o.x + d.x * tt, sz = o.z + d.z * tt;
    const inWater = Math.hypot(sx, sz) < 3.1;
    if (this.level.rules.dark && inWater && Math.hypot(sx - this.light.x, sz - this.light.z) > this.lightR && !this.litAt(o, d)) { this.moveLight(sx, sz); return; }
    const top = tub.ice.length ? tub.hit(o, d) : -1;
    if (tub.ice.length && wy > 0.5 && inWater && !(top >= 0 && tub.onIce(top))) {
      const c = tub.iceCellAt(sx, sz);
      if (c >= 0 && tub.ice[c].hp > 0) { this.crack(c); return; }
    }
    if (tub.leaves.some((l) => (l.x - sx) ** 2 + (l.z - sz) ** 2 < l.r * l.r * 0.7)) { tub.puff(sx, sz); this.events.push({ t: 'leaf', x: sx, z: sz }); return; }
    let i = tub.hit(o, d);
    if (i < 0) i = tub.hit(o, d, 0.16);
    if (i < 0) { this.events.push({ t: 'miss' }); return; }
    if (tub.visible(i) < CLEAR) {
      this.events.push({ t: 'covered', item: i }); return;
    }
    this.pick(i);
  }
  /** Can this item be picked by a finger right now? */
  reachable(i: number): boolean {
    if (!this.tub.inTub[i]) return false;
    if (this.level.rules.dark && !this.lit(i)) return false;
    return this.tub.visible(i) >= CLEAR;
  }
  /** Is the finger on food the lantern already shows? Then it means the food, not the light. */
  litAt(o: Vec3, d: Vec3): boolean { const i = this.tub.hit(o, d); return i >= 0 && this.lit(i); }
  lit(i: number): boolean {
    const [x, z] = this.tub.surfacePoint(this.tub.px[i], this.tub.py[i], this.tub.pz[i]);
    return Math.hypot(x - this.light.x, z - this.light.z) < this.lightR;
  }
  moveLight(x: number, z: number): void {
    const d = Math.hypot(x, z), k = d > 2.8 ? 2.8 / d : 1;
    this.light.x = x * k; this.light.z = z * k;
    this.events.push({ t: 'lantern', x: this.light.x, z: this.light.z });
  }
  crack(c: number): void {
    const cell = this.tub.ice[c];
    if (!cell || cell.hp <= 0) return;
    cell.hp--;
    this.events.push({ t: 'crack', cell: c, open: cell.hp === 0 });
  }
  pick(i: number, by: 'tap' | 'ladle' = 'tap'): boolean {
    if (this.won || this.full || !this.tub.inTub[i]) return false;
    const held = this.heldBy(this.tub.types[i]);
    if (held >= 0) { this.events.push({ t: 'notyet', item: i, seat: held }); return false; }
    const slot = this.board.indexOf(-1);
    if (slot < 0) return false;
    this.tub.remove(i);
    this.board[slot] = i;
    this.events.push({ t: 'pick', item: i, slot, by });
    this.settle();
    return true;
  }
  private settle(): void {
    for (;;) {
      const s = this.seats.findIndex((x) => x && this.missing(x.order).length === 0);
      if (s < 0) break;
      const seat = this.seats[s]!;
      const slots: number[] = [];
      for (const t of seat.order.items) {
        const k = this.board.findIndex((b, j) => b >= 0 && !slots.includes(j) && this.tub.types[b] === t);
        slots.push(k);
      }
      this.served++;
      this.events.push({ t: 'serve', seat: s, who: seat.who, order: seat.order, slots, served: this.served });
      for (const k of slots) this.board[k] = -1;
      if (this.ladleWait > 0 && --this.ladleWait === 0) this.events.push({ t: 'ladleReady' });
      if (this.drained > 0 && --this.drained === 0) { this.tub.waterTarget = TUB.waterY; this.events.push({ t: 'refill' }); }
      if (this.level.rules.leaves) this.tub.thin(this.leafShare());
      if (this.level.rules.refreeze) this.refreeze();
      this.seat(s);
      this.hist.push(this.snap());
    }
    if (this.served === this.total) { this.won = true; this.events.push({ t: 'win' }); return; }
    if (this.free === 0) { this.full = true; this.events.push({ t: 'full' }); }
  }
  private leafShare(): number { return Math.ceil((this.level.rules.leaves ?? 0) * Math.min(1, 0.15 + 1.1 * (1 - this.served / this.total))); }
  private refreeze(): void {
    const open = this.tub.ice.map((c, i) => [c, i] as const).filter(([c]) => c.hp === 0 && !(this.refits.stove && Math.hypot(c.x - 0.5, c.z - 0.9) < 1.15));
    if (open.length < 4) return;
    const [c, i] = this.rng.pick(open);
    c.hp = 1; this.events.push({ t: 'freeze', cell: i });
  }

  // ---- helpers ------------------------------------------------------------------
  usePlug(): boolean {
    if (this.plugUsed || this.won) return false;
    this.plugUsed = true; this.drained = 2; this.tub.waterTarget = 0;
    for (const c of this.tub.ice) c.hp = 0;
    this.events.push({ t: 'drain' });
    return true;
  }
  /** The ingredient the ladle would fetch: something needed by the order closest to done, the more hidden the better. */
  ladleTarget(): number {
    const seats = this.seats.filter((s): s is Seat => !!s).sort((a, b) => this.missing(a.order).length - this.missing(b.order).length);
    for (const s of seats) {
      let best = -1, bv = 2;
      for (const t of this.wants(s.order)) for (let i = 0; i < this.tub.n; i++) if (this.tub.inTub[i] && this.tub.types[i] === t) {
        const v = this.tub.visible(i);
        if (v < bv) { bv = v; best = i; }
      }
      if (best >= 0) return best;
    }
    return -1;
  }
  useLadle(): boolean {
    if (this.ladleWait > 0 || this.won || this.full) return false;
    const i = this.ladleTarget();
    if (i < 0) return false;
    this.ladleWait = this.ladleEvery;
    return this.pick(i, 'ladle');
  }
  useSaucer(): boolean {
    if (this.saucerUsed || this.won) return false;
    this.saucerUsed = this.saucerOpen = true;
    this.board.push(-1); if (this.refits.saucer) this.board.push(-1);
    this.full = false;
    this.events.push({ t: 'saucer' });
    return true;
  }
  useRinse(): boolean {
    if (this.rinseUsed || this.won || this.board.every((b) => b < 0)) return false;
    this.rinseUsed = true; this.cleanLost = true; this.full = false;
    const items = this.board.filter((b) => b >= 0);
    items.forEach((i) => this.tub.drop(i));
    this.board.fill(-1);
    this.events.push({ t: 'rinse', items });
    return true;
  }
  /** Step back to just after the last order served. Pressing again with nothing new on the board goes one order further. */
  goBack(): boolean {
    if (this.won) return false;
    const cur = this.hist[this.hist.length - 1];
    if (this.sameAs(cur) && this.hist.length > 1) this.hist.pop();
    this.restore(this.hist[this.hist.length - 1]);
    this.cleanLost = true; this.full = false;
    this.events.push({ t: 'back' });
    return true;
  }
  get canGoBack(): boolean { return this.hist.length > 1 || !this.sameAs(this.hist[0]); }
  private sameAs(s: Snap): boolean { return s.board.filter((b) => b >= 0).sort().join() === this.board.filter((b) => b >= 0).sort().join() && s.served === this.served; }

  private snap(): Snap {
    const gone: number[] = [];
    for (let i = 0; i < this.tub.n; i++) if (!this.tub.inTub[i]) gone.push(i);
    return { board: [...this.board], seats: this.seats.map((s) => (s ? { ...s } : null)), pending: [...this.pending], served: this.served, gone, plug: this.plugUsed, saucer: this.saucerOpen, saucerUsed: this.saucerUsed, rinse: this.rinseUsed, ladle: this.ladleWait, drained: this.drained };
  }
  private restore(s: Snap): void {
    const gone = new Set(s.gone);
    for (let i = 0; i < this.tub.n; i++) {
      if (gone.has(i)) this.tub.inTub[i] = 0;
      else if (!this.tub.inTub[i]) this.tub.drop(i);
    }
    this.board = [...s.board]; this.seats = s.seats.map((x) => (x ? { ...x } : null)); this.pending = [...s.pending];
    this.served = s.served; this.plugUsed = s.plug; this.saucerOpen = s.saucer; this.saucerUsed = s.saucerUsed; this.rinseUsed = s.rinse;
    this.ladleWait = s.ladle; this.drained = s.drained;
    this.tub.waterTarget = s.drained > 0 ? 0 : TUB.waterY;
    this.full = false;
  }

  // ---- time -----------------------------------------------------------------------
  step(dt = 1 / 60): void {
    this.elapsed += dt;
    const rock = this.level.rules.rock;
    if (rock && !this.won) {
      if (!this.horned && this.elapsed > this.nextBoat - 1.6) { this.horned = true; this.events.push({ t: 'horn' }); }
      if (this.elapsed > this.nextBoat) { this.tub.rock(rock * (this.refits.fenders ? 0.45 : 1)); this.nextBoat = this.elapsed + this.rng.range(16, 23); this.horned = false; }
    }
    this.tub.step(dt);
  }

  // ---- saving ------------------------------------------------------------------------
  save(): Saved {
    const pos: number[] = [], t = this.tub, r = (v: number) => Math.round(v * 1000) / 1000;
    for (let i = 0; i < t.n; i++) pos.push(r(t.px[i]), r(t.py[i]), r(t.pz[i]), r(t.q[i * 4]), r(t.q[i * 4 + 1]), r(t.q[i * 4 + 2]), r(t.q[i * 4 + 3]));
    return { v: 1, ...this.snap(), hist: this.hist, pos, cleanLost: this.cleanLost, orders: fingerprint(this.level), ice: t.ice.map((c) => c.hp), light: [this.light.x, this.light.z], elapsed: this.elapsed };
  }
  private load(s: Saved): void {
    this.hist = s.hist;
    this.restore(s);
    if (this.level.rules.leaves) this.tub.thin(this.leafShare());
    const t = this.tub;
    for (let i = 0; i < t.n; i++) {
      const o = i * 7, p = s.pos;
      t.px[i] = p[o]; t.py[i] = p[o + 1]; t.pz[i] = p[o + 2];
      t.q.set([p[o + 3], p[o + 4], p[o + 5], p[o + 6]], i * 4); t.vx[i] = t.vy[i] = t.vz[i] = 0;
    }
    t.water = t.waterTarget;
    s.ice.forEach((h, i) => { if (t.ice[i]) t.ice[i].hp = h; });
    this.light = { x: s.light[0], z: s.light[1] };
    this.cleanLost = s.cleanLost; this.elapsed = s.elapsed; this.nextBoat = s.elapsed + 14;
    this.full = this.free === 0;
  }
}
/** Guards a saved game against a level whose contents have changed. */
export function fingerprint(l: Level): string { return l.id + ':' + l.seed + ':' + l.orders.map((o) => o.items.map((i) => ING[i].id.slice(0, 3)).join('')).join('-'); }
