/**
 * The tub: a small rigid-body simulation of food in a round enamel tub of water.
 * Everything here is in the tub's own frame (y up through the rim, +z toward the player).
 * It has no drawing code, so the level checker runs exactly what the player gets.
 */
import { ING, type IngredientId } from './ingredients.ts';
import { Rng } from './rng.ts';

export const TUB = {
  /** Centre height and radius of the ball that forms the curved wall. */
  cy: 2.12, R: 3.2,
  floorR: 2.4, rimY: 2.0, rimR: 3.2, waterY: 1.5,
};
const MAXB = 4;
/** Direction from the tub to the player's eye when the tub is level. */
export const VIEW_PITCH = (60 * Math.PI) / 180;

export interface Leaf { x: number; z: number; vx: number; vz: number; a: number; r: number; k: number; gone?: boolean; }
export interface IceCell { x: number; z: number; hp: number; }
export interface Vec3 { x: number; y: number; z: number; }

export class Tub {
  n: number;
  types: IngredientId[];
  px: Float64Array; py: Float64Array; pz: Float64Array;
  vx: Float64Array; vy: Float64Array; vz: Float64Array;
  /** Orientation quaternions, 4 per body: x y z w. */
  q: Float64Array;
  wx: Float64Array; wy: Float64Array; wz: Float64Array;
  inTub: Uint8Array;
  floats: Uint8Array;
  private nb: Uint8Array;
  private bl: Float64Array;   // local balls: x y z r, MAXB per body
  private bw: Float64Array;   // world offsets of balls
  private bound: Float64Array;
  private invI: Float64Array;
  /** Wanted tilt (-1 to 1 on each axis) and the smoothed tilt the water feels. */
  tiltX = 0; tiltZ = 0; curX = 0; curZ = 0;
  water = TUB.waterY; waterTarget = TUB.waterY;
  leaves: Leaf[] = [];
  ice: IceCell[] = [];
  iceR = 0.62;
  rockT = 0; rockAmp = 0; rockDir = 0;
  /** Direction from the food toward the eye, in the tub frame. Set by the renderer or left at the default. */
  eye: Vec3 = { x: 0, y: Math.sin(VIEW_PITCH), z: Math.cos(VIEW_PITCH) };
  time = 0;
  rng: Rng;
  energy = 0;

  constructor(types: IngredientId[], seed: number) {
    const n = (this.n = types.length);
    this.types = types;
    this.rng = new Rng(seed ^ 0x5bd1e995);
    const f = () => new Float64Array(n);
    this.px = f(); this.py = f(); this.pz = f(); this.vx = f(); this.vy = f(); this.vz = f();
    this.wx = f(); this.wy = f(); this.wz = f();
    this.q = new Float64Array(n * 4);
    this.inTub = new Uint8Array(n); this.floats = new Uint8Array(n); this.nb = new Uint8Array(n);
    this.bl = new Float64Array(n * MAXB * 4); this.bw = new Float64Array(n * MAXB * 3);
    this.bound = f(); this.invI = f();
    for (let i = 0; i < n; i++) {
      const g = ING[types[i]];
      this.floats[i] = g.floats ? 1 : 0;
      this.nb[i] = g.balls.length;
      let b = 0, rg = 0;
      g.balls.forEach((s, k) => {
        this.bl.set(s, (i * MAXB + k) * 4);
        const d = Math.hypot(s[0], s[1], s[2]);
        b = Math.max(b, d + s[3]);
        rg += (d * d + 0.4 * s[3] * s[3]) / g.balls.length;
      });
      this.bound[i] = b;
      this.invI[i] = 1 / Math.max(rg, 0.03);
      this.inTub[i] = 1;
      this.place(i, true);
    }
  }

  /** Put an item in a fresh spot. Settled placement starts it near its natural depth. */
  place(i: number, settled: boolean): void {
    const r = this.rng;
    const a = r.range(0, Math.PI * 2), d = Math.sqrt(r.next()) * (this.floats[i] ? 2.4 : 1.9);
    this.px[i] = Math.cos(a) * d; this.pz[i] = Math.sin(a) * d;
    this.py[i] = settled ? (this.floats[i] ? this.water + r.range(0, 0.6) : r.range(0.5, 1.2)) : r.range(3, 5);
    this.vx[i] = this.vz[i] = 0; this.vy[i] = 0;
    this.wx[i] = this.wy[i] = this.wz[i] = 0;
    const yaw = r.range(0, Math.PI * 2);
    this.q.set([0, Math.sin(yaw / 2), 0, Math.cos(yaw / 2)], i * 4);
    this.updateBalls(i);
  }
  /** Spread every item above the tub so it pours in. */
  pour(): void {
    for (let i = 0; i < this.n; i++) if (this.inTub[i]) {
      this.place(i, false);
      this.py[i] = 3 + (i / this.n) * 14 * (this.n / 40) + this.rng.range(0, 0.5);
      this.px[i] *= 0.6; this.pz[i] *= 0.6;
    }
  }
  drop(i: number): void { this.inTub[i] = 1; this.place(i, false); this.px[i] *= 0.7; this.pz[i] *= 0.7; }
  remove(i: number): void { this.inTub[i] = 0; }

  private updateBalls(i: number): void {
    const q = this.q, o = i * 4, x = q[o], y = q[o + 1], z = q[o + 2], w = q[o + 3];
    for (let k = 0; k < this.nb[i]; k++) {
      const l = (i * MAXB + k) * 4, bx = this.bl[l], by = this.bl[l + 1], bz = this.bl[l + 2];
      const tx = 2 * (y * bz - z * by), ty = 2 * (z * bx - x * bz), tz = 2 * (x * by - y * bx);
      const b = (i * MAXB + k) * 3;
      this.bw[b] = bx + w * tx + y * tz - z * ty;
      this.bw[b + 1] = by + w * ty + z * tx - x * tz;
      this.bw[b + 2] = bz + w * tz + x * ty - y * tx;
    }
  }
  private spin(i: number, ax: number, ay: number, az: number): void {
    const q = this.q, o = i * 4, x = q[o], y = q[o + 1], z = q[o + 2], w = q[o + 3];
    let nx = x + 0.5 * (ax * w + ay * z - az * y), ny = y + 0.5 * (ay * w + az * x - ax * z);
    let nz = z + 0.5 * (az * w + ax * y - ay * x), nw = w - 0.5 * (ax * x + ay * y + az * z);
    const l = 1 / Math.hypot(nx, ny, nz, nw);
    q[o] = nx * l; q[o + 1] = ny * l; q[o + 2] = nz * l; q[o + 3] = nw * l;
  }

  setTilt(x: number, z: number): void {
    const l = Math.hypot(x, z), k = l > 1 ? 1 / l : 1;
    this.tiltX = x * k; this.tiltZ = z * k;
  }
  rock(amp: number): void { this.rockT = 3.2; this.rockAmp = amp; this.rockDir = this.rng.range(0, Math.PI * 2); }

  /** Water height at a point: the surface leans less than the tub so nothing spills. */
  waterAt(x: number, z: number): number { return this.water + (this.curX * x + this.curZ * z) * 0.11; }

  step(dt = 1 / 60): void {
    this.time += dt;
    let tx = this.tiltX, tz = this.tiltZ;
    if (this.rockT > 0) {
      this.rockT -= dt;
      const s = Math.sin((3.2 - this.rockT) * 4.2) * this.rockAmp * Math.min(1, this.rockT / 1.2);
      tx += Math.cos(this.rockDir) * s; tz += Math.sin(this.rockDir) * s;
    }
    const ez = Math.min(1, dt * 7);
    this.curX += (tx - this.curX) * ez; this.curZ += (tz - this.curZ) * ez;
    this.water += Math.max(-dt * 1.1, Math.min(dt * 1.1, this.waterTarget - this.water));
    const sub = 2;
    for (let s = 0; s < sub; s++) this.substep(dt / sub);
    this.stepLeaves(dt);
  }

  private ox = new Float64Array(0); private oy = new Float64Array(0); private oz = new Float64Array(0); private oq = new Float64Array(0);
  private live: number[] = [];

  private substep(h: number): void {
    const { n, px, py, pz, vx, vy, vz, wx, wy, wz, q } = this;
    if (this.ox.length !== n) { this.ox = new Float64Array(n); this.oy = new Float64Array(n); this.oz = new Float64Array(n); this.oq = new Float64Array(n * 4); }
    const { ox, oy, oz, oq, live } = this;
    live.length = 0;
    for (let i = 0; i < n; i++) if (this.inTub[i]) live.push(i);
    for (const i of live) {
      const fl = this.floats[i], r = this.bound[i], wl = this.waterAt(px[i], pz[i]);
      const br = this.bl[(i * MAXB) * 4 + 3];
      const depth = Math.max(0, Math.min(1, (wl - (py[i] - br)) / (2 * br)));   // share under water
      let ay = -9.8, drag = 0.4;
      if (depth > 0) {
        ay += 9.8 * depth * (fl ? 1.75 : 0.5);
        drag = 0.4 + 5.5 * depth;
      }
      const push = fl ? -4.2 * Math.min(1, depth * 2) : 6.5;
      let ax = this.curX * (depth > 0 || !fl ? push : 5), az = this.curZ * (depth > 0 || !fl ? push : 5);
      if (depth > 0.02 && this.ice.length && fl && this.iceAt(px[i], pz[i])) { drag = 30; ax = az = 0; }
      const k = Math.exp(-drag * h);
      vx[i] = (vx[i] + ax * h) * k; vy[i] = (vy[i] + ay * h) * k; vz[i] = (vz[i] + az * h) * k;
      // Gently roll each item so its recognisable side faces the player.
      const o = i * 4, x = q[o], y = q[o + 1], z = q[o + 2], w = q[o + 3];
      const yx = 2 * (x * y - w * z), yy = 1 - 2 * (x * x + z * z), yz = 2 * (y * z + w * x);
      // Round food leans back so the player sees its side, stem and point, just as the order card shows it.
      const round = this.nb[i] === 1, lean = round ? -0.62 : 0.18, ty = round ? 0.78 : 0.94;
      const kt = 9 * h;
      wx[i] += (yy * lean - yz * ty) * kt; wy[i] += (yz * 0 - yx * lean) * kt; wz[i] += (yx * ty - yy * 0) * kt;
      const kw = Math.exp(-(2 + 3.5 * depth) * h);
      wx[i] *= kw; wy[i] *= kw; wz[i] *= kw;
      ox[i] = px[i]; oy[i] = py[i]; oz[i] = pz[i];
      oq[o] = x; oq[o + 1] = y; oq[o + 2] = z; oq[o + 3] = w;
      px[i] += vx[i] * h; py[i] += vy[i] * h; pz[i] += vz[i] * h;
      this.spin(i, wx[i] * h, wy[i] * h, wz[i] * h);
      this.updateBalls(i);
      void r;
    }
    for (let it = 0; it < 3; it++) {
      for (let a = 0; a < live.length; a++) {
        const i = live[a];
        for (let b = a + 1; b < live.length; b++) {
          const j = live[b];
          const dx = px[i] - px[j], dy = py[i] - py[j], dz = pz[i] - pz[j], R = this.bound[i] + this.bound[j];
          if (dx > R || dx < -R || dz > R || dz < -R || dx * dx + dy * dy + dz * dz > R * R) continue;
          this.collide(i, j);
        }
        this.wall(i);
      }
    }
    let e = 0;
    const inv = 1 / h;
    for (const i of live) {
      const m = 9;
      vx[i] = clamp((px[i] - ox[i]) * inv, m); vy[i] = clamp((py[i] - oy[i]) * inv, 12); vz[i] = clamp((pz[i] - oz[i]) * inv, m);
      const o = i * 4, ax = -oq[o], ay = -oq[o + 1], az = -oq[o + 2], aw = oq[o + 3];
      const bx = q[o], by = q[o + 1], bz = q[o + 2], bw = q[o + 3];
      let dx = bw * ax + bx * aw + by * az - bz * ay, dy = bw * ay - bx * az + by * aw + bz * ax;
      let dz = bw * az + bx * ay - by * ax + bz * aw, dw = bw * aw - bx * ax - by * ay - bz * az;
      const s = (dw < 0 ? -2 : 2) * inv;
      wx[i] = clamp(dx * s, 9); wy[i] = clamp(dy * s, 9); wz[i] = clamp(dz * s, 9);
      e += vx[i] * vx[i] + vy[i] * vy[i] + vz[i] * vz[i];
    }
    this.energy = live.length ? e / live.length : 0;
  }

  private push(i: number, rx: number, ry: number, rz: number, nx: number, ny: number, nz: number, d: number, im: number): void {
    this.px[i] += nx * d * im; this.py[i] += ny * d * im; this.pz[i] += nz * d * im;
    if (this.nb[i] > 1) {
      const k = d * this.invI[i];
      this.spin(i, (ry * nz - rz * ny) * k, (rz * nx - rx * nz) * k, (rx * ny - ry * nx) * k);
      this.updateBalls(i);
    }
  }
  private angW(i: number, rx: number, ry: number, rz: number, nx: number, ny: number, nz: number): number {
    if (this.nb[i] === 1) return 0;
    const cx = ry * nz - rz * ny, cy = rz * nx - rx * nz, cz = rx * ny - ry * nx;
    return (cx * cx + cy * cy + cz * cz) * this.invI[i];
  }
  private collide(i: number, j: number): void {
    const { px, py, pz, bw, bl } = this;
    for (let a = 0; a < this.nb[i]; a++) for (let b = 0; b < this.nb[j]; b++) {
      const u = (i * MAXB + a) * 3, v = (j * MAXB + b) * 3;
      const R = bl[(i * MAXB + a) * 4 + 3] + bl[(j * MAXB + b) * 4 + 3];
      let dx = px[i] + bw[u] - px[j] - bw[v], dy = py[i] + bw[u + 1] - py[j] - bw[v + 1], dz = pz[i] + bw[u + 2] - pz[j] - bw[v + 2];
      const d2 = dx * dx + dy * dy + dz * dz;
      if (d2 >= R * R) continue;
      const d = Math.sqrt(d2) || 1e-6;
      if (d2 < 1e-9) { dx = 0; dy = 1; dz = 0; } else { dx /= d; dy /= d; dz /= d; }
      const r1x = bw[u] - dx * bl[(i * MAXB + a) * 4 + 3], r1y = bw[u + 1] - dy * bl[(i * MAXB + a) * 4 + 3], r1z = bw[u + 2] - dz * bl[(i * MAXB + a) * 4 + 3];
      const r2x = bw[v] + dx * bl[(j * MAXB + b) * 4 + 3], r2y = bw[v + 1] + dy * bl[(j * MAXB + b) * 4 + 3], r2z = bw[v + 2] + dz * bl[(j * MAXB + b) * 4 + 3];
      const w = 2 + this.angW(i, r1x, r1y, r1z, dx, dy, dz) + this.angW(j, r2x, r2y, r2z, dx, dy, dz);
      const c = Math.min(R - d, 0.12) * 0.8 / w;
      this.push(i, r1x, r1y, r1z, dx, dy, dz, c, 1);
      this.push(j, r2x, r2y, r2z, -dx, -dy, -dz, c, 1);
    }
  }
  private wall(i: number): void {
    const { px, py, pz, bw, bl } = this;
    for (let a = 0; a < this.nb[i]; a++) {
      const u = (i * MAXB + a) * 3, r = bl[(i * MAXB + a) * 4 + 3];
      let y = py[i] + bw[u + 1];
      if (y < r) { this.contact(i, u, r, 0, 1, 0, r - y); y = py[i] + bw[u + 1]; }
      const x = px[i] + bw[u], z = pz[i] + bw[u + 2];
      if (y > TUB.cy) {           // above the bowl: an invisible chimney keeps poured food over the tub
        const d = Math.hypot(x, z), m = TUB.R - r - 0.05;
        if (d > m) this.contact(i, u, r, -x / d, 0, -z / d, d - m);
      } else {
        const dy = y - TUB.cy, d = Math.sqrt(x * x + dy * dy + z * z), m = TUB.R - r;
        if (d > m) this.contact(i, u, r, -x / d, -dy / d, -z / d, d - m);
      }
    }
  }
  private contact(i: number, u: number, r: number, nx: number, ny: number, nz: number, d: number): void {
    const rx = this.bw[u] - nx * r, ry = this.bw[u + 1] - ny * r, rz = this.bw[u + 2] - nz * r;
    this.push(i, rx, ry, rz, nx, ny, nz, d / (1 + this.angW(i, rx, ry, rz, nx, ny, nz)), 1);
  }

  // ---- leaves -------------------------------------------------------------
  addLeaves(count: number): void {
    for (let i = 0; i < count; i++) {
      const a = this.rng.range(0, Math.PI * 2), d = Math.sqrt(this.rng.next()) * 2.6;
      this.leaves.push({ x: Math.cos(a) * d, z: Math.sin(a) * d, vx: 0, vz: 0, a: this.rng.range(0, 6.28), r: this.rng.range(0.42, 0.6), k: this.rng.int(4) });
    }
  }
  private stepLeaves(dt: number): void {
    const L = this.leaves;
    if (!L.length) return;
    const k = Math.exp(-2.6 * dt);
    for (const l of L) {
      if (l.gone && l.r > 0) l.r = Math.max(0, l.r - dt * 0.6);
      // Leaves brushed to the rim drift slowly back over the food, so there is always some sweeping to do.
      const out = Math.hypot(l.x, l.z); if (out > 1.3 && !l.gone) { const p = Math.min(1, out - 1.3) * 0.6 * dt; l.vx -= (l.x / out) * p; l.vz -= (l.z / out) * p; }
      l.x += l.vx * dt; l.z += l.vz * dt; l.vx *= k; l.vz *= k;
      l.a += (l.vx - l.vz) * dt * 0.8;
      const d = Math.hypot(l.x, l.z), m = 2.78;
      if (d > m) { l.x *= m / d; l.z *= m / d; const o = (l.vx * l.x + l.vz * l.z) / (m * m); if (o > 0) { l.vx -= l.x * o; l.vz -= l.z * o; } }
    }
    for (let i = 0; i < L.length; i++) for (let j = i + 1; j < L.length; j++) {
      const a = L[i], b = L[j], dx = a.x - b.x, dz = a.z - b.z, R = (a.r + b.r) * 0.45, d2 = dx * dx + dz * dz;
      if (d2 < R * R && d2 > 1e-8) { const d = Math.sqrt(d2), c = ((R - d) / d) * 0.5 * Math.min(1, dt * 8); a.x += dx * c; a.z += dz * c; b.x -= dx * c; b.z -= dz * c; }
    }
  }
  /** Fewer leaves as the tub empties, so the last few things are never buried. */
  thin(keep: number): void { const L = this.leaves.filter((l) => !l.gone); for (let i = keep; i < L.length; i++) L[i].gone = true; }
  /** Brush the water at a point with a finger moving at (vx, vz). Returns true if a leaf moved. */
  brush(x: number, z: number, vx: number, vz: number): boolean {
    let hit = false;
    for (const l of this.leaves) {
      const d = Math.hypot(l.x - x, l.z - z);
      if (d < 0.95) { const k = 1 - d / 1.3; l.vx += (vx - l.vx) * k * 0.6; l.vz += (vz - l.vz) * k * 0.6; hit = true; }
    }
    return hit;
  }
  /** A tap on a leaf nudges everything there outward. */
  puff(x: number, z: number): boolean {
    let hit = false;
    for (const l of this.leaves) {
      const dx = l.x - x, dz = l.z - z, d = Math.hypot(dx, dz);
      if (d < 0.9) {
        // by the rim there is nowhere to go outward, so leaves there slide back toward the middle
        const k = 3.4 / Math.max(d, 0.2), e = Math.max(0, Math.hypot(x, z) - 1.7) * 3.2; l.vx += dx * k - x * e; l.vz += dz * k - z * e; hit = true;
      }
    }
    return hit;
  }

  // ---- ice ----------------------------------------------------------------
  addIce(hp: number): void {
    const s = 1.02;
    for (let row = -4; row <= 4; row++) for (let col = -4; col <= 4; col++) {
      const x = (col + (row & 1 ? 0.5 : 0)) * s, z = row * s * 0.866;
      if (Math.hypot(x, z) < 2.95) this.ice.push({ x, z, hp });
    }
  }
  iceCellAt(x: number, z: number): number {
    let best = -1, bd = 1.2;
    for (let i = 0; i < this.ice.length; i++) {
      const d = (this.ice[i].x - x) ** 2 + (this.ice[i].z - z) ** 2;
      if (d < bd) { bd = d; best = i; }
    }
    return best;
  }
  iceAt(x: number, z: number): boolean { const c = this.iceCellAt(x, z); return c >= 0 && this.ice[c].hp > 0; }

  // ---- what can the player see and reach ----------------------------------
  /** Where a sight line from a point crosses the water. */
  surfacePoint(x: number, y: number, z: number): [number, number] {
    const w = this.waterAt(x, z);
    if (y >= w) return [x, z];
    const t = (w - y) / this.eye.y;
    return [x + this.eye.x * t, z + this.eye.z * t];
  }
  private static OFF = [[0, 0], [0.62, 0], [-0.62, 0], [0, 0.62], [0, -0.62]];
  /** Share of an item the player can see, from 0 to 1. Leaves and ice count as cover. */
  visible(i: number): number {
    const { eye } = this;
    // two axes across the line of sight
    let ux = eye.z, uz = -eye.x; const ul = Math.hypot(ux, uz) || 1; ux /= ul; uz /= ul;
    const vx = -uz * eye.y, vy = uz * eye.x - ux * eye.z, vz = ux * eye.y;
    let seen = 0, all = 0;
    for (let a = 0; a < this.nb[i]; a++) {
      const u = (i * MAXB + a) * 3, r = this.bl[(i * MAXB + a) * 4 + 3];
      const cx = this.px[i] + this.bw[u], cy = this.py[i] + this.bw[u + 1], cz = this.pz[i] + this.bw[u + 2];
      for (const [p, s] of Tub.OFF) {
        all++;
        if (!this.blocked(i, cx + (ux * p + vx * s) * r, cy + vy * s * r, cz + (uz * p + vz * s) * r)) seen++;
      }
    }
    return seen / all;
  }
  private blocked(i: number, x: number, y: number, z: number): boolean {
    const { eye, px, py, pz } = this;
    for (let j = 0; j < this.n; j++) {
      if (j === i || !this.inTub[j]) continue;
      const dx = px[j] - x, dy = py[j] - y, dz = pz[j] - z, t = dx * eye.x + dy * eye.y + dz * eye.z, B = this.bound[j];
      if (t < 0 || dx * dx + dy * dy + dz * dz - t * t > B * B) continue;
      for (let b = 0; b < this.nb[j]; b++) {
        const v = (j * MAXB + b) * 3, r = this.bl[(j * MAXB + b) * 4 + 3] * 0.92;
        const ex = dx + this.bw[v], ey = dy + this.bw[v + 1], ez = dz + this.bw[v + 2], s = ex * eye.x + ey * eye.y + ez * eye.z;
        if (s > 0.02 && ex * ex + ey * ey + ez * ez - s * s < r * r) return true;
      }
    }
    if (this.leaves.length || this.ice.length) {
      const [sx, sz] = this.surfacePoint(x, y, z);
      for (const l of this.leaves) if ((l.x - sx) ** 2 + (l.z - sz) ** 2 < l.r * l.r * 0.72) return true;
      if (this.ice.length && this.water > 0.5 && !this.onIce(i) && this.iceAt(sx, sz)) return true;
    }
    return false;
  }
  /** In a crowded tub some food rests on top of the ice, where nothing covers it. */
  onIce(i: number): boolean { return this.py[i] > this.waterAt(this.px[i], this.pz[i]) + 0.3; }
  /** First item hit by a ray in the tub frame. fuzz widens every item a little for fingers. */
  hit(o: Vec3, d: Vec3, fuzz = 0): number {
    let best = -1, bt = Infinity;
    for (let j = 0; j < this.n; j++) {
      if (!this.inTub[j]) continue;
      for (let b = 0; b < this.nb[j]; b++) {
        const v = (j * MAXB + b) * 3, r = this.bl[(j * MAXB + b) * 4 + 3] + fuzz;
        const ex = this.px[j] + this.bw[v] - o.x, ey = this.py[j] + this.bw[v + 1] - o.y, ez = this.pz[j] + this.bw[v + 2] - o.z;
        const s = ex * d.x + ey * d.y + ez * d.z, m = ex * ex + ey * ey + ez * ez - s * s;
        if (m < r * r) { const t = s - Math.sqrt(r * r - m) + (fuzz ? m : 0); if (t < bt) { bt = t; best = j; } }
      }
    }
    return best;
  }
}
function clamp(v: number, m: number): number { return v > m ? m : v < -m ? -m : v; }
