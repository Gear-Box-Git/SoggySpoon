import * as THREE from 'three';
import type { Game } from '../core/game.ts';
import { TUB } from '../core/tub.ts';
import { RECIPES } from '../core/recipes.ts';
import { ANIMALS, type Animal } from './animals.ts';
import { foodGeo } from './food.ts';
import { Kit, ball, box, cyl, leaf, ring, tube, turned } from './geo.ts';
import { painted, waterSurface, waterU } from './materials.ts';
import { BROW, FESTS, type Fest } from './festival.ts';
import { lookOf, backdrop, hatch, plainMat, worktop, type Backdrop, type Look } from './stage.ts';
import { Puffs } from './puffs.ts';
import { dishGeo } from './dishes.ts';

export interface Rect { x: number; y: number; w: number; h: number; }
export interface PlayLook { stop: number; extra?: string; cabin: string; stripe: string; tubRim?: string; }
type Phase = 'tub' | 'fly' | 'board' | 'cook' | 'gone';
interface Actor { mesh: THREE.Mesh; phase: Phase; t: number; dur: number; from: THREE.Vector3; fq: THREE.Quaternion; to: THREE.Vector3; slot: number; wig: number; fs: number; }
interface Guest { a: Animal; who: number; x: number; t: number; mode: 'in' | 'wait' | 'happy' | 'out'; seed: number; }

const ease = (t: number) => 1 - (1 - t) ** 3;
const TILT = 0.2;
const LEAN = -0.62;

/** The outside of the tub, from its foot up: distance from the middle, then height. */
const TUB_OUT: [number, number][] = [[2.2, -0.2], [2.5, -0.2]];
for (let i = 1; i <= 12; i++) { const y = -0.2 + 2.3 * (i / 12); TUB_OUT.push([Math.sqrt(3.42 ** 2 - (2.3 - y) ** 2) * 0.985, y]); }
const TUB_BACK = 2.4;
/** How far to raise a tub leaning by this angle so its lowest edge rests on the table instead of sinking into it. */
export const tubLift = (angle: number): number => Math.max(...TUB_OUT.map(([r, y]) => r * Math.sin(angle) - y * Math.cos(angle))) - 0.2;
export class PlayScene {
  scene = new THREE.Scene();
  cam = new THREE.PerspectiveCamera(24, 1, 1, 120);
  tubG = new THREE.Group();
  stageG = new THREE.Group();
  boardG = new THREE.Group();
  plates: THREE.Vector3[] = [];
  actors: Actor[] = [];
  guests: (Guest | null)[] = [null, null, null];
  leaving: Guest[] = [];
  puffs = new Puffs();
  look: Look;
  back: Backdrop;
  water: THREE.Mesh<THREE.BufferGeometry, THREE.ShaderMaterial>;
  leaves?: THREE.InstancedMesh;
  iceMeshes: THREE.Mesh[] = [];
  saucers: THREE.Mesh[] = [];
  bowls: { m: THREE.Mesh; t: number; from: THREE.Vector3; to: THREE.Vector3 }[] = [];
  sun: THREE.DirectionalLight;
  time = 0; private rip = 0; private snowT = 0;
  boardZ = 4.75;
  calm = false;
  private fest?: Fest;
  private g: Game;
  private ray = new THREE.Raycaster();

  constructor(game: Game, look: PlayLook, env: THREE.Texture) {
    this.g = game;
    const L = (this.look = lookOf(look.stop, look.extra)); this.fest = look.extra ? FESTS[look.extra] : undefined;
    this.scene.background = new THREE.Color(L.sky); this.scene.environment = env;
    waterU.uNight.value = L.night;
    this.scene.add(new THREE.HemisphereLight(L.amb, L.ambG, L.ambI));
    this.sun = new THREE.DirectionalLight(L.sun, L.sunI);
    this.sun.position.set(-5, 13, 5.5); this.sun.target.position.set(0, 0, 0.6);
    this.sun.castShadow = true; this.sun.shadow.mapSize.set(1024, 1024);
    const sc = this.sun.shadow.camera; sc.left = -7; sc.right = 7; sc.top = 7.5; sc.bottom = -7.5; sc.near = 2; sc.far = 30;
    this.sun.shadow.bias = -0.0006; this.sun.shadow.normalBias = 0.03; this.sun.shadow.radius = 5; this.sun.shadow.intensity = 0.62;
    this.scene.add(this.sun, this.sun.target);
    if (L.night) { const p = new THREE.PointLight('#ffc27a', L.night * 60, 18, 1.7); p.position.set(0, 5.5, -1.6); const f = new THREE.PointLight('#ffb676', L.night * 34, 14, 1.7); f.position.set(0, 4.5, 6.5); this.scene.add(p, f); }

    this.scene.add(worktop(L, look.extra));
    this.stageG.position.set(0, 1.0, -4.15); this.stageG.rotation.x = LEAN;
    this.back = backdrop(look.stop, look.extra);
    this.stageG.add(this.back.group, hatch(look.cabin, '#d8412f', '#f0c04a', look.stripe, L.night > 0, look.stop === 5));
    this.scene.add(this.stageG);

    // tub
    const t = new Kit(), prof: [number, number][] = [[0, 0]];
    for (let i = 0; i <= 14; i++) { const y = (TUB.rimY + 0.04) * (i / 14); prof.push([Math.sqrt(TUB.R ** 2 - (TUB.cy - y) ** 2) + (i ? 0.02 : 0), y - 0.01]); }
    t.add(new THREE.LatheGeometry(prof.map(([a, b]) => new THREE.Vector2(a, b)), 72), '#f3f1e6', {}, 0.3);
    t.add(new THREE.LatheGeometry(TUB_OUT.map(([a, b]) => new THREE.Vector2(a, b)), 72), '#f7f4ea', {}, 0.14);
    const rim = look.tubRim ?? '#1f63c6';
    t.add(ring(3.3, 0.15, 80, 14).rotateX(Math.PI / 2), rim, { at: [0, 2.06, 0] }, 0.13);
    t.add(ring(3.345, 0.03, 72, 8).rotateX(Math.PI / 2), rim, { at: [0, 1.66, 0] }, 0.13);
    for (const s of [-1, 1]) t.add(tube([[s * 3.34, 1.9, -0.55], [s * 3.78, 2.0, -0.5], [s * 3.92, 2.02, 0], [s * 3.78, 2.0, 0.5], [s * 3.34, 1.9, 0.55]], 0.11, 0.11, 24, 12), rim, {}, 0.13);
    const tm = new THREE.Mesh(t.build(), painted('tub', { side: THREE.DoubleSide })); tm.castShadow = tm.receiveShadow = true;
    this.tubG.add(tm);
    const disc = new THREE.RingGeometry(0.001, 1, 72, 1).rotateX(-Math.PI / 2);
    this.water = new THREE.Mesh(disc, waterSurface()); this.water.renderOrder = 5; this.tubG.add(this.water);
    this.scene.add(this.tubG);

    // board
    const b = new Kit();
    for (let i = 0; i < 6; i++) { const x = -3 + i * 1.2; b.add(turned([[0.3, 0], [0.53, 0.05], [0.55, 0.1], [0.5, 0.1], [0.36, 0.04], [0, 0.035]], 28), '#f6f1e4', { at: [x, 0.02, 0] }, 0.2); this.plates.push(new THREE.Vector3(x, 0.44, 0)); }
    const bm = new THREE.Mesh(b.build(), plainMat()); bm.castShadow = bm.receiveShadow = true; this.boardG.add(bm); this.scene.add(this.boardG);
    const plank = new THREE.Mesh(new Kit().add(box(7.5, 0.22, 1.5, 0.1), '#e3c48d', { at: [0, -0.1, 0] }, 0.6).build(), painted('wood')); plank.castShadow = plank.receiveShadow = true; this.boardG.add(plank);
    this.boardG.position.set(0, 0, this.boardZ);

    // food
    const fm = painted('food');
    for (let i = 0; i < game.tub.n; i++) {
      const m = new THREE.Mesh(foodGeo(game.tub.types[i]), fm); m.castShadow = m.receiveShadow = true; m.matrixAutoUpdate = true;
      this.scene.add(m);
      this.actors.push({ mesh: m, phase: game.tub.inTub[i] ? 'tub' : 'gone', t: 0, dur: 1, from: new THREE.Vector3(), fq: new THREE.Quaternion(), to: new THREE.Vector3(), slot: -1, wig: 0, fs: 1 });
      m.visible = !!game.tub.inTub[i];
    }
    if (game.tub.leaves.length) {
      const petals = this.fest?.petals, bloom = new Kit(); if (petals) { for (let i = 0; i < 5; i++) bloom.add(leaf(0.95, 0.46, -0.12, 0.03), '#ffffff', { rot: [0, i * 1.2566, 0] }, 0.7); bloom.add(ball(0.2, 0.09, 0.2, 10, 8), '#ffdf7a', { at: [0, 0.07, 0] }, 0.6); }
      const lg = petals ? bloom.build() : new Kit().add(leaf(1.9, 0.72, -0.05, 0.03), '#ffffff', { at: [-0.95, 0, 0] }, 0.6).add(tube([[-0.9, 0.03, 0], [0, 0.07, 0], [0.85, 0.05, 0]], 0.03, 0.015, 8, 5), '#c9b79a', {}, 0.7).add(tube([[-0.9, 0.02, 0], [-1.25, 0.05, 0.05]], 0.03, 0.02, 3, 5), '#a98a62', {}, 0.7).build();
      const mm = plainMat(); this.leaves = new THREE.InstancedMesh(lg, mm, game.tub.leaves.length); this.leaves.castShadow = true;
      const cs = petals ?? ['#e8892b', '#d8a733', '#c9552a', '#a8a23a'];
      game.tub.leaves.forEach((l, i) => this.leaves!.setColorAt(i, new THREE.Color(cs[l.k])));
      this.leaves.frustumCulled = false; this.tubG.add(this.leaves);
    }
    if (game.tub.ice.length) this.buildIce();
    this.scene.add(this.puffs.mesh);
    for (let s = 0; s < 3; s++) if (game.seats[s]) this.guestIn(s, game.seats[s]!.who, true);
    this.syncBoard();
    if (game.saucerOpen) this.showSaucers(game.board.length - 6, true);
  }

  private buildIce(): void {
    const ice = this.g.tub.ice, mat = () => new THREE.MeshStandardMaterial({ color: '#e4f3fb', roughness: 0.22, transparent: true, opacity: 0.8, envMapIntensity: 1, depthWrite: false });
    const jig = (x: number, z: number): [number, number] => { const kx = Math.round(x * 20), kz = Math.round(z * 20), r = Math.hypot(x, z); const a = Math.sin(kx * 12.98 + kz * 78.23) * 43758.5, b = Math.sin(kx * 39.3 + kz * 11.13) * 24634.6; let px = x + (a - Math.floor(a) - 0.5) * 0.26, pz = z + (b - Math.floor(b) - 0.5) * 0.26; const q = Math.hypot(px, pz); if (r > 2.62 || q > 3) { px *= 3.04 / q; pz *= 3.04 / q; } return [px, pz]; };
    for (const c of ice) {
      const s = new THREE.Shape(), R = 1.02 / Math.sqrt(3);
      for (let i = 0; i < 6; i++) { const a = Math.PI / 6 + (i * Math.PI) / 3, [x, z] = jig(c.x + Math.cos(a) * R, c.z + Math.sin(a) * R), ix = (x - c.x) * 0.985, iz = (z - c.z) * 0.985; i ? s.lineTo(ix, -iz) : s.moveTo(ix, -iz); }
      s.closePath();
      const g = new THREE.ExtrudeGeometry(s, { depth: 0.12, bevelEnabled: true, bevelSize: 0.02, bevelThickness: 0.03, bevelSegments: 1, bevelOffset: -0.02 }).rotateX(-Math.PI / 2);
      const m = new THREE.Mesh(g, mat()); m.position.set(c.x, TUB.waterY, c.z); m.renderOrder = 4; m.receiveShadow = true;
      const pts: THREE.Vector3[] = []; for (let i = 0; i < 5; i++) { const a = i * 1.3 + c.x * 3; pts.push(new THREE.Vector3(0, 0.17, 0), new THREE.Vector3(Math.cos(a) * 0.28, 0.17, Math.sin(a) * 0.28), new THREE.Vector3(Math.cos(a) * 0.28, 0.17, Math.sin(a) * 0.28), new THREE.Vector3(Math.cos(a + 0.3) * 0.52, 0.17, Math.sin(a + 0.3) * 0.52)); }
      const l = new THREE.LineSegments(new THREE.BufferGeometry().setFromPoints(pts), new THREE.LineBasicMaterial({ color: '#5b9ab8', transparent: true, opacity: 0.9 })); l.renderOrder = 6; l.visible = false; m.add(l);
      m.userData.max = c.hp; m.userData.s = 1;
      this.iceMeshes.push(m); this.tubG.add(m);
    }
  }

  // ---- layout --------------------------------------------------------------
  /** Aim the camera so the hatch, tub and board fill the given part of the screen. */
  fit(W: number, H: number, r: Rect): void {
    const place = (gap: number, up: number) => {
      this.boardZ = 4.75 + gap; this.boardG.position.z = this.boardZ;
      this.stageG.position.z = -4.15 - up;
      const pitch = (60 * Math.PI) / 180, D = 27;
      this.cam.position.set(0, 0.6 + Math.sin(pitch) * D, 0.5 + Math.cos(pitch) * D); this.cam.lookAt(0, 0.6, 0.5);
      this.cam.aspect = 1; this.cam.fov = 30; this.cam.updateProjectionMatrix(); this.cam.updateMatrixWorld();
      this.stageG.updateMatrixWorld();
      const p = new THREE.Vector3(), b = { x0: 9, x1: -9, y0: 9, y1: -9 };
      const add = (x: number, y: number, z: number, m?: THREE.Matrix4) => { p.set(x, y, z); if (m) p.applyMatrix4(m); p.project(this.cam); b.x0 = Math.min(b.x0, p.x); b.x1 = Math.max(b.x1, p.x); b.y0 = Math.min(b.y0, p.y); b.y1 = Math.max(b.y1, p.y); };
      add(-3.85, 0.1, this.boardZ + 0.85); add(3.85, 0.1, this.boardZ + 0.85); add(-3.7, 2.1, 0); add(3.7, 2.1, 0);
      add(0, r.h < r.w * 1.12 ? 2.1 : 2.6, 1.2, this.stageG.matrixWorld);
      return b;
    };
    let gap = 0, up = 0, b = place(0, 0);
    const k0 = r.w / (b.x1 - b.x0), spare = r.h - (b.y1 - b.y0) * k0;
    if (spare > 0) { const u = k0 * 0.115; gap = Math.min(0.75, (spare * 0.4) / u); up = Math.min(0.9, (spare * 0.4) / u); b = place(gap, up); }
    const k = Math.min(r.w / (b.x1 - b.x0), r.h / (b.y1 - b.y0));   // pixels per unit of clip space
    const cx = r.x + r.w / 2, cy = r.y + r.h / 2, mx = (b.x0 + b.x1) / 2, my = (b.y0 + b.y1) / 2;
    const sx = (2 * k) / W, sy = (2 * k) / H, ox = (cx / W) * 2 - 1 - mx * sx, oy = 1 - (cy / H) * 2 - my * sy;
    const A = new THREE.Matrix4().set(sx, 0, 0, ox, 0, sy, 0, oy, 0, 0, 1, 0, 0, 0, 0, 1);
    // scale and shift the picture without changing its perspective
    this.cam.projectionMatrix.premultiply(A); this.cam.projectionMatrixInverse.copy(this.cam.projectionMatrix).invert();
    this.g.tub.eye = (() => { const e = this.cam.position.clone().sub(new THREE.Vector3(0, 1, 0)).normalize(); return { x: e.x, y: e.y, z: e.z }; })();
    this.eyeW.copy(this.cam.position).sub(new THREE.Vector3(0, 1, 0)).normalize();
  }
  private eyeW = new THREE.Vector3();
  /** Screen position to a ray in the tub's frame. */
  rayAt(nx: number, ny: number): { o: THREE.Vector3; d: THREE.Vector3 } {
    this.ray.setFromCamera(new THREE.Vector2(nx, ny), this.cam);
    const inv = this.tubG.matrixWorld.clone().invert(), o = this.ray.ray.origin.clone().applyMatrix4(inv), d = this.ray.ray.direction.clone().transformDirection(inv);
    return { o, d };
  }
  /** Where a screen position meets the water, in the tub's frame. */
  waterPoint(nx: number, ny: number, y = 1.5): { x: number; z: number } { const { o, d } = this.rayAt(nx, ny), t = (y - o.y) / d.y; return { x: o.x + d.x * t, z: o.z + d.z * t }; }
  toScreen(v: THREE.Vector3, W: number, H: number): { x: number; y: number } { const p = v.clone().project(this.cam); return { x: ((p.x + 1) / 2) * W, y: ((1 - p.y) / 2) * H }; }
  itemScreen(i: number, W: number, H: number) { return this.toScreen(this.actors[i].mesh.position, W, H); }

  // ---- reactions to the game ---------------------------------------------------
  slotPos(s: number): THREE.Vector3 {
    if (s < 6) return this.plates[s].clone().add(this.boardG.position);
    return new THREE.Vector3(s === 6 ? 3.1 : -3.1, 0.42, 3.35 + (this.boardZ - 4.75) * 0.4);
  }
  showSaucers(n: number, quiet = false): void {
    while (this.saucers.length < n) {
      const k = new Kit().add(turned([[0.3, 0], [0.57, 0.06], [0.6, 0.13], [0.52, 0.12], [0.34, 0.04], [0, 0.035]], 30), (p) => (Math.hypot(p.x, p.z) > 0.52 ? '#1f63c6' : '#fffdf7'), {}, 0.14);
      const m = new THREE.Mesh(k.build(), plainMat()), p = this.slotPos(6 + this.saucers.length); m.castShadow = m.receiveShadow = true;
      m.position.set(p.x, -0.2, p.z); m.userData.t = quiet ? 1 : 0; this.scene.add(m); this.saucers.push(m);
    }
    while (this.saucers.length > n) this.scene.remove(this.saucers.pop()!);
  }
  fly(i: number, slot: number, delay = 0): void {
    const a = this.actors[i];
    a.from.copy(a.mesh.position); a.fq.copy(a.mesh.quaternion); a.fs = a.mesh.scale.x; a.to.copy(this.slotPos(slot)); a.slot = slot; a.phase = 'fly'; a.t = -delay; a.dur = 0.42; a.mesh.visible = true;
    if (a.from.y > 0.2) this.splash(a.from.x, a.from.z, 6);
  }
  splash(x: number, z: number, n: number): void {
    const u = this.water.material.uniforms.uRip.value as THREE.Vector4[]; u[this.rip++ % 4].set(x, z, this.time, Math.min(1, 0.4 + n * 0.08));
    if (!this.calm) this.puffs.burst(new THREE.Vector3(x, 1.6, z), n, { color: '#dff8fb', up: 3.2, spread: 1.6, size: 0.075, life: 0.6, grav: -11 });
  }
  wiggle(i: number): void { this.actors[i].wig = 0.45; }
  serve(items: number[], seat: number, dish: number | undefined): void {
    const c = this.slotPos(2).add(this.slotPos(3)).multiplyScalar(0.5).add(new THREE.Vector3(0, 1.9, -0.9));
    items.forEach((i, n) => { const a = this.actors[i]; const wait = a.phase === 'fly' ? a.dur - a.t : 0; a.phase = 'cook'; a.t = -wait - 0.05 - n * 0.06; a.dur = 0.4; a.to.copy(c); (a as Actor & { late: boolean }).late = true; });
    const kind = dish !== undefined ? RECIPES[dish] : undefined;
    const m = new THREE.Mesh(dishGeo(kind?.kind ?? 'plate', kind?.color ?? '#e9c07a', kind?.items ?? items.map((i) => this.g.tub.types[i])), plainMat());
    m.castShadow = true; m.visible = false; this.scene.add(m);
    const to = new THREE.Vector3((seat - 1) * 2.45, 0.15, 1.0).applyMatrix4(this.stageG.matrixWorld);
    this.bowls.push({ m, t: -0.95, from: c, to });
    const g = this.guests[seat];
    if (g) { g.mode = 'happy'; g.t = -1.5; this.leaving.push(g); this.guests[seat] = null; }
  }
  guestIn(seat: number, who: number, quiet = false, delay = 0): void {
    const a = ANIMALS[who](); if (this.fest) { const k = new Kit(), [hx, hy, hz, hs] = BROW[who]; this.fest.wear(k, who); const m = new THREE.Mesh(k.build(), plainMat()); m.castShadow = true; m.position.set(hx, hy, hz); m.scale.setScalar(hs); a.add(m); }
    a.scale.setScalar(0.98);
    const gst: Guest = { a, who, x: (seat - 1) * 2.45, t: quiet ? 1 : -delay, mode: quiet ? 'wait' : 'in', seed: Math.random() * 10 };
    a.position.set(gst.x, -0.75, -0.55); a.visible = quiet; this.stageG.add(a); this.guests[seat] = gst;
  }
  /** Rebuild guests, board and tub from the game after going back or loading. */
  resync(): void {
    for (const l of this.leaving) this.stageG.remove(l.a); this.leaving = [];
    for (const b of this.bowls) this.scene.remove(b.m); this.bowls = [];
    for (let s = 0; s < 3; s++) { const g = this.guests[s], w = this.g.seats[s]?.who; if (g && g.who !== w) { this.stageG.remove(g.a); this.guests[s] = null; } if (w !== undefined && !this.guests[s]) this.guestIn(s, w); }
    this.g.tub.inTub.forEach((v, i) => { if (v) { this.actors[i].phase = 'tub'; this.actors[i].mesh.visible = true; } });
    this.showSaucers(this.g.board.length - 6, true);
    this.syncBoard();
  }
  private syncBoard(): void {
    const on = new Set(this.g.board.filter((b) => b >= 0));
    this.g.board.forEach((b, s) => { if (b >= 0) { const a = this.actors[b]; if (a.phase === 'gone' || a.phase === 'cook') { a.mesh.position.copy(this.slotPos(s)); a.phase = 'board'; } else if (a.phase !== 'fly') a.phase = 'board'; a.slot = s; a.mesh.visible = true; } });
    this.actors.forEach((a, i) => { if (!this.g.tub.inTub[i] && !on.has(i)) { a.phase = 'gone'; a.mesh.visible = false; } });
  }
  crack(c: number, open: boolean): void {
    const t = this.g.tub.ice[c], p = new THREE.Vector3(t.x, 1.6, t.z);
    this.puffs.burst(p, open ? 12 : 5, { color: '#f2fbff', up: 2.6, spread: 2.2, size: 0.12, life: 0.6, grav: -12 });
  }
  heart(seat: number): void { const p = new THREE.Vector3((seat - 1) * 2.45, 2.4, 0.4).applyMatrix4(this.stageG.matrixWorld); this.puffs.burst(p, 9, { color: '#ffd23e', up: 2.4, spread: 1.7, size: 0.1, life: 0.9, grav: -3 }); }

  update(dt: number): void {
    this.time += dt; waterU.uTime.value = this.time;
    const t = this.g.tub, G = this.tubG;
    G.rotation.set(t.curZ * TILT, 0, -t.curX * TILT);
    G.position.y = tubLift(Math.acos(Math.min(1, Math.cos(G.rotation.x) * Math.cos(G.rotation.z))));
    G.position.z = Math.max(0, -Math.sin(G.rotation.x)) * TUB_BACK;   // leaning back, it slides forward to stay clear of the hatch
    G.updateMatrixWorld();
    const inv = G.quaternion.clone().invert(), e = this.eyeW.clone().applyQuaternion(inv); t.eye = { x: e.x, y: e.y, z: e.z };
    // water
    const slope = 0.11, w = Math.max(t.water, 0.004), rr = Math.min(3.1, Math.sqrt(Math.max(0, TUB.R ** 2 - (TUB.cy - w) ** 2)) + 0.03);
    this.water.position.y = w; this.water.scale.setScalar(rr); this.water.visible = t.water > 0.03;
    this.water.rotation.set(-Math.atan(t.curZ * slope), 0, Math.atan(t.curX * slope));
    const n = new THREE.Vector3(-t.curX * slope, 1, -t.curZ * slope).normalize().applyQuaternion(G.quaternion), o = new THREE.Vector3(0, w, 0).applyMatrix4(G.matrixWorld);
    waterU.uWater.value.set(n.x, n.y, n.z, t.water > 0.03 ? n.dot(o) : -99);
    waterU.uTubPos.value.set(0, G.position.y, G.position.z, 3.25);
    if (this.g.level.rules.dark) { const l = new THREE.Vector3(this.g.light.x, 1, this.g.light.z).applyMatrix4(G.matrixWorld), u = waterU.uLight.value, s = Math.min(1, dt * 14); if (u.w < 0.5) u.set(l.x, l.z, this.g.lightR, 1); u.x += (l.x - u.x) * s; u.y += (l.z - u.y) * s; u.z = this.g.lightR; }
    else waterU.uLight.value.w = 0;
    // food
    const q = new THREE.Quaternion(), p = new THREE.Vector3(), up = new THREE.Quaternion().setFromEuler(new THREE.Euler(0.55, 0, 0));
    for (let i = 0; i < this.actors.length; i++) {
      const a = this.actors[i], m = a.mesh;
      if (a.wig > 0) a.wig -= dt;
      const wg = a.wig > 0 ? Math.sin(a.wig * 42) * a.wig * 0.5 : 0;
      if (a.phase === 'tub') {
        m.position.set(t.px[i], t.py[i], t.pz[i]).applyMatrix4(G.matrixWorld);
        m.quaternion.set(t.q[i * 4], t.q[i * 4 + 1], t.q[i * 4 + 2], t.q[i * 4 + 3]).premultiply(G.quaternion);
        m.scale.setScalar(1); m.position.x += wg * 0.3;
        const s = t.py[i] < 9; if (m.visible !== s) m.visible = s;
      } else if (a.phase === 'fly' || a.phase === 'board') {
        a.t += dt;
        const k = a.phase === 'board' ? 1 : Math.max(0, Math.min(1, a.t / a.dur)), long = this.g.tub.types[i];
        const rest = q.copy(up); if (LONG.has(long)) rest.multiply(TURN);
        if (a.phase === 'board') a.to.copy(this.slotPos(a.slot));
        m.position.lerpVectors(a.from, a.to, a.phase === 'board' ? 1 : ease(k)); m.position.y += Math.sin(Math.PI * k) * 1.7 * (a.phase === 'fly' ? 1 : 0);
        m.position.x += wg * 0.3;
        m.quaternion.slerpQuaternions(a.fq, rest, a.phase === 'board' ? 1 : ease(k));
        const s = LONG.has(long) ? 0.72 : 0.84; m.scale.setScalar(a.fs + (s - a.fs) * k);
        if (a.phase === 'fly' && k >= 1) { a.phase = 'board'; a.t = 0; this.landed?.(); }
        if (a.phase === 'board' && a.t < 0.2 && a.t > 0) m.scale.y *= 1 - Math.sin((a.t / 0.2) * Math.PI) * 0.22;
      } else if (a.phase === 'cook') {
        a.t += dt;
        const late = (a as Actor & { late?: boolean }).late;
        if (a.t < 0) { // finish hopping onto the board first
          if (late && m.position.distanceTo(this.slotPos(a.slot)) > 0.05) { const k = Math.min(1, dt * 14); m.position.lerp(this.slotPos(a.slot), k); m.scale.setScalar(m.scale.x + (0.8 - m.scale.x) * k); }
        } else {
          if (late) { a.from.copy(m.position); a.fs = m.scale.x; (a as Actor & { late?: boolean }).late = false; }
          const k = Math.min(1, a.t / a.dur); m.position.lerpVectors(a.from, a.to, k * k); m.position.y += Math.sin(Math.PI * k) * 0.8; m.rotation.y += dt * 9; m.scale.setScalar(a.fs * (1 - 0.75 * k * k));
          if (k >= 1) { a.phase = 'gone'; m.visible = false; this.puffs.burst(p.copy(a.to), 5, { color: '#ffffff', up: 1.4, spread: 1.1, size: 0.26, life: 0.6, grav: 1.2 }); }
        }
      }
    }
    for (let i = this.bowls.length - 1; i >= 0; i--) {
      const b = this.bowls[i]; b.t += dt; b.m.visible = b.t > -0.3;
      if (b.t < 0) { b.m.position.copy(b.from); b.m.scale.setScalar(Math.min(1.25, (b.t + 0.3) * 5)); b.m.rotation.x = 0.35; }
      else { const k = Math.min(1, b.t / 0.55); b.m.position.lerpVectors(b.from, b.to, ease(k)); b.m.position.y += Math.sin(Math.PI * k) * 1.5; b.m.scale.setScalar(1.25 - k * 0.45); }
      if (b.t > 1.05) { b.m.scale.setScalar(Math.max(0.01, 0.8 - (b.t - 1.05) * 4)); if (b.t > 1.25) { this.scene.remove(b.m); b.m.geometry.dispose(); this.bowls.splice(i, 1); } }
    }
    for (const s of this.saucers) { s.userData.t = Math.min(1, s.userData.t + dt * 3); const k = s.userData.t; s.position.y = -0.2 + (1 - k) ** 2 * 3; s.rotation.y = (1 - k) * 4; }
    if (this.leaves) {
      const m4 = new THREE.Matrix4(), ly = Math.max(t.water, 0.9);
      t.leaves.forEach((l, i) => { const bob = Math.sin(this.time * 1.4 + i) * 0.02; q.setFromEuler(new THREE.Euler(0.05 * Math.sin(i * 3), l.a, 0.05 * Math.cos(i))); m4.compose(p.set(l.x, ly + 0.2 + (i % 5) * 0.035 + bob + (t.waterAt(l.x, l.z) - t.water), l.z), q, new THREE.Vector3(l.r, 1, l.r)); this.leaves!.setMatrixAt(i, m4); });
      this.leaves.instanceMatrix.needsUpdate = true;
    }
    this.iceMeshes.forEach((m, i) => {
      const hp = t.ice[i].hp, want = hp > 0 ? 1 : 0; m.userData.s += (want - m.userData.s) * Math.min(1, dt * (want ? 4 : 16));
      m.visible = m.userData.s > 0.04 && t.water > 0.9; m.scale.setScalar(Math.max(0.01, m.userData.s)); m.position.y = Math.min(TUB.waterY, t.water) + 0.2; (m.children[0] as THREE.LineSegments).visible = hp > 0 && hp < m.userData.max;
    });
    // guests
    const animate = (g: Guest): boolean => {
      g.t += dt; const a = g.a, idle = this.time * 1.7 + g.seed;
      let y = Math.sin(idle) * 0.02, x = g.x, sy = 1 + Math.sin(idle) * 0.012, wave = Math.sin(idle * 0.7) * 0.06;
      if (g.mode === 'in') { const k = Math.max(0, Math.min(1, g.t / 0.6)); a.visible = g.t > 0; y -= (1 - ease(k)) * 2.6; y += Math.sin(Math.PI * k) * 0.15; if (k >= 1) g.mode = 'wait'; }
      if (g.mode === 'happy') { if (g.t > 0) { const k = g.t / 0.8; y += Math.abs(Math.sin(k * Math.PI * 2)) * 0.35; wave = 1.5 + Math.sin(g.t * 20) * 0.3; if (k >= 1) { g.mode = 'out'; g.t = 0; } } }
      if (g.mode === 'out') { const k = g.t / 0.5; y -= k * k * 2.8; if (k >= 1) { this.stageG.remove(a); return false; } }
      a.position.set(x, -0.75 + y, -0.55); a.scale.set(0.98 * (2 - sy), 0.98 * sy, 0.98); a.rotation.y = -g.x * 0.05 + Math.sin(idle * 0.37) * 0.1;
      a.arms.forEach((h, i) => { const r = h.userData.rest as THREE.Euler, s = i ? 1 : -1; h.rotation.set(r.x, r.y, r.z + s * wave); });
      return true;
    };
    for (const g of this.guests) if (g) animate(g);
    this.leaving = this.leaving.filter(animate);
    if (this.back.boat) { const b = this.back.boat; if (this.boatT > 0) { this.boatT -= dt; b.position.x = 17 - (this.boatT / 5) * 34; } else b.position.x = -40; }
    if (this.back.snow && !this.calm && (this.snowT -= dt) < 0) { this.snowT = 0.12; this.puffs.burst(p.set((Math.random() - 0.5) * 12, 7, -5 + Math.random() * 3), 1, { color: '#ffffff', up: 0, spread: 0.5, size: 0.07, life: 4, grav: -0.35 }); }
    const air = this.fest?.air; if (air && !this.calm && (this.snowT -= dt) < 0) { this.snowT = 0.2; const up = air.grav > 0; this.puffs.burst(p.set((Math.random() - 0.5) * 13, up ? 0.5 : 6.5, -5 + Math.random() * 3), 1, { color: air.colors[Math.floor(Math.random() * air.colors.length)], up: up ? 0.25 : 0, spread: 0.7, size: air.size, life: 4.5, grav: air.grav }); }
    this.puffs.update(dt);
  }
  boatT = 0;
  landed?: () => void;
  dispose(): void { this.scene.traverse((o) => { const m = o as THREE.Mesh; if (m.isMesh && !this.actors.some((a) => a.mesh === m)) m.geometry.dispose(); }); this.sun.shadow.map?.dispose(); void ball; void cyl; }
}
const LONG = new Set(['carrot', 'parsnip', 'leek', 'sweetcorn', 'aubergine', 'peas']);
const TURN = new THREE.Quaternion().setFromEuler(new THREE.Euler(0, 0.75, 0));
