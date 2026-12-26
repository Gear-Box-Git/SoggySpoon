import * as THREE from 'three';
import { Kit, ball, blob, box, cyl, leaf, mix, ring, tube, turned, wob } from './geo.ts';
import { FESTS } from './festival.ts';
import { painted } from './materials.ts';

export interface Look {
  ground: string; ground2: string; canal: string; far: string; sky: string; leaf: string[]; trunk: string;
  sun: string; sunI: number; amb: string; ambG: string; ambI: number; night: number; wood: [string, string];
}
export const LOOKS: Look[] = [
  { ground: '#93c95f', ground2: '#7fba4e', canal: '#5fb4c6', far: '#a9d47a', sky: '#bfe3ee', leaf: ['#4f9c3a', '#6cb548', '#3d8447'], trunk: '#6d4526', sun: '#fff0d2', sunI: 2.5, amb: '#dff1fb', ambG: '#c9a77a', ambI: 1.05, night: 0, wood: ['#c98a52', '#b87641'] },
  { ground: '#c9b45a', ground2: '#b39a45', canal: '#6aa7a6', far: '#d8bd66', sky: '#f3dfb8', leaf: ['#e08a2c', '#d9a532', '#c65f2a'], trunk: '#5d3d26', sun: '#ffdca0', sunI: 2.5, amb: '#fbeed3', ambG: '#c39a68', ambI: 1.0, night: 0, wood: ['#c08048', '#ad6d3a'] },
  { ground: '#2f5548', ground2: '#27483f', canal: '#223f63', far: '#2a4a55', sky: '#1c2f52', leaf: ['#254d44', '#2e5a4a', '#1f4242'], trunk: '#2c2425', sun: '#a9c2ff', sunI: 0.75, amb: '#7f9bd0', ambG: '#6a5a4a', ambI: 0.75, night: 1, wood: ['#a8683c', '#935730'] },
  { ground: '#cf9f74', ground2: '#c08c60', canal: '#6fa9ab', far: '#d9b083', sky: '#f6d3b0', leaf: ['#7d9a48', '#94aa52', '#6b8a45'], trunk: '#5f4028', sun: '#ffd6a6', sunI: 2.4, amb: '#fde7d0', ambG: '#b98a66', ambI: 1.0, night: 0, wood: ['#b9764a', '#a5653c'] },
  { ground: '#6b625e', ground2: '#5a5350', canal: '#2f5662', far: '#4e4643', sky: '#3a3432', leaf: ['#4e6a4c', '#5b7552', '#435c46'], trunk: '#3b2f29', sun: '#ffd9a3', sunI: 1.35, amb: '#b5b9c6', ambG: '#8a7460', ambI: 0.95, night: 0.35, wood: ['#ae7044', '#9a6038'] },
  { ground: '#f1f5f8', ground2: '#dde8ef', canal: '#b9d9e6', far: '#f7fafc', sky: '#d6e8f1', leaf: ['#e6eff4', '#d3e2ea', '#f4f8fa'], trunk: '#6a5040', sun: '#fff4e4', sunI: 2.2, amb: '#e9f3fb', ambG: '#c5b7ab', ambI: 1.1, night: 0, wood: ['#c18a58', '#ae7645'] },
];

/** A stop's colours, or a festival's version of them. */
export const lookOf = (stop: number, extra?: string): Look => (extra && FESTS[extra] ? { ...LOOKS[stop], ...FESTS[extra].look } : LOOKS[stop]);

const plain = () => painted('plain');
let mat: THREE.Material | undefined;
export const plainMat = () => (mat ??= plain());

export function tree(k: Kit, x: number, z: number, h: number, L: Look, seed: number, y0 = 0): void {
  k.add(cyl(0.16 * h * 0.3, 0.22 * h * 0.3, h * 0.6, 10), L.trunk, { at: [x, y0 + h * 0.3, z] }, 0.95);
  const c = L.leaf[seed % L.leaf.length], c2 = L.leaf[(seed + 1) % L.leaf.length];
  const puff = (dx: number, dy: number, dz: number, r: number, cc: string) => k.add(blob((p) => { p.multiplyScalar(r * (1 + wob(p.x * 1.3 + seed, p.y * 1.4, p.z * 1.2) * 0.06)); }, 18, 14), (p) => mix(cc, '#ffffff', Math.max(0, p.y / r) * 0.12), { at: [x + dx, y0 + dy, z + dz] }, 0.95);
  puff(0, h * 0.86, 0, h * 0.36, c); puff(h * 0.24, h * 0.72, h * 0.08, h * 0.24, c2); puff(-h * 0.25, h * 0.74, h * 0.04, h * 0.23, c2);
}
export function flower(k: Kit, x: number, y: number, z: number, s: number, c: string): void {
  for (let i = 0; i < 5; i++) { const a = i * 1.257; k.add(ball(s * 0.5, s * 0.5, s * 0.22, 8, 6), c, { at: [x + Math.cos(a) * s * 0.62, y + Math.sin(a) * s * 0.62, z] }, 0.7); }
  k.add(ball(s * 0.38, s * 0.38, s * 0.3, 8, 6), '#f3bd2e', { at: [x, y, z + s * 0.12] }, 0.6);
}

export interface Backdrop { group: THREE.Group; glow: THREE.PointLight[]; boat?: THREE.Object3D; snow?: boolean; }
/** What the player sees through the hatch at each stop. Local frame: y up, z toward the player, hatch sill at the origin. */
export function backdrop(stop: number, extra?: string): Backdrop {
  const L = lookOf(stop, extra), k = new Kit(), g = new THREE.Group(), out: Backdrop = { group: g, glow: [] };
  const W = 60;
  k.add(box(W, 1, 6.4, 0.2), (p) => mix(L.ground, L.ground2, 0.5 + wob(p.x * 0.7, 0, p.z * 0.9) * 0.7), { at: [0, -1.55, -3.4] }, 0.95);
  k.add(new THREE.PlaneGeometry(W, 7, 1, 1).rotateX(-Math.PI / 2), L.canal, { at: [0, -1.5, -9.6] }, 0.12);
  k.add(box(W, 1.6, 12, 0.3), (p) => mix(L.far, L.ground2, 0.4 + wob(p.x * 0.4, 0, p.z * 0.5) * 0.7), { at: [0, -1.7, -18.8] }, 0.95);
  if (stop !== 4) for (let i = 0; i < 13; i++) { const x = -26 + i * 4.3 + Math.sin(i * 5.1) * 1.1; tree(k, x, -15 - (i % 3) * 1.7, 5.2 + Math.sin(i * 3.7) * 1.1, L, i, -0.9); }
  const bush = (x: number, z: number, r: number, i: number) => k.add(ball(r, r * 0.75, r, 16, 12), (p) => mix(L.leaf[i % 3], '#ffffff', Math.max(0, p.y / r) * 0.12), { at: [x, -1.0 + r * 0.3, z] }, 0.95);
  switch (stop) {
    case 0:
      for (let i = 0; i < 26; i++) { const x = -14 + i * 1.12 + Math.sin(i * 9) * 0.4; if (Math.abs(x) < 1) continue; const h = 1.2 + Math.sin(i * 4.4) * 0.4; k.add(tube([[x, -1.4, -6.4], [x + 0.1, -1.4 + h * 0.6, -6.4], [x + 0.25, -1.4 + h, -6.35]], 0.05, 0.03, 4, 5), '#6f9c3f', {}, 0.8); if (i % 2) k.add(ball(0.1, 0.27, 0.1, 8, 8), '#7a4b26', { at: [x + 0.25, -1.3 + h, -6.35] }, 0.9); }
      for (const [x, z] of [[-5.5, -9], [-4.4, -9.8], [6.4, -9.2]]) { k.add(ball(0.42, 0.26, 0.3, 14, 10), '#fbf6e6', { at: [x, -1.32, z] }, 0.7); k.add(ball(0.2, 0.2, 0.2, 12, 10), '#2f8a5a', { at: [x + 0.32, -0.95, z] }, 0.5); k.add(ball(0.14, 0.05, 0.08, 8, 6), '#f0a52c', { at: [x + 0.55, -0.98, z] }, 0.5); }
      for (let i = 0; i < 14; i++) flower(k, -9 + i * 1.4, -0.92, -4.6 - (i % 3) * 0.6, 0.16, ['#e0503a', '#ffffff', '#f3a0b5'][i % 3]);
      bush(-8, -5.4, 1.3, 0); bush(8.4, -5.2, 1.5, 1);
      break;
    case 1:
      for (const sx of [-6.6, 6.8]) { k.add(cyl(0.3, 0.45, 5, 10), L.trunk, { at: [sx, 1, -6] }, 0.95); k.add(ball(2.3, 1.3, 1.7), L.leaf[1], { at: [sx, 3.6, -6] }, 0.95); for (let i = 0; i < 16; i++) { const a = (i / 16) * 6.28; k.add(tube([[sx + Math.cos(a) * 1.6, 3.6, -6 + Math.sin(a) * 1.2], [sx + Math.cos(a) * 2.3, 2.4, -6 + Math.sin(a) * 1.7], [sx + Math.cos(a) * 2.4, 0.4 + Math.sin(i * 7) * 0.5, -6 + Math.sin(a) * 1.8]], 0.13, 0.05, 8, 5), L.leaf[i % 3], {}, 0.95); } }
      for (let i = 0; i < 60; i++) k.add(leaf(0.4, 0.13, 0.1), ['#e08a2c', '#c65f2a', '#e8b93a'][i % 3], { at: [-13 + ((i * 7.31) % 26), -1.0, -1.2 - ((i * 3.7) % 4.8)], rot: [0, i, 0.1] }, 0.8);
      break;
    case 2: {
      for (const sx of [-5.4, 5.4]) { k.add(box(3.8, 0.5, 0.5), '#e9e4d6', { at: [sx * 1.15, 0.2, -8] }, 0.7); k.add(box(3.2, 1.9, 0.3), '#1f2a33', { at: [sx * 1.15, -0.8, -8.1] }, 0.8); }
      for (const sx of [-5.2, 5.2, -10, 10]) { k.add(cyl(0.08, 0.1, 3.6, 8), '#1c2430', { at: [sx, 0.6, -4.8] }, 0.4); k.add(box(0.5, 0.65, 0.5, 0.08), '#ffd58a', { at: [sx, 2.6, -4.8] }, 0.4, 1.3); k.add(new THREE.ConeGeometry(0.45, 0.35, 4), '#1c2430', { at: [sx, 3.1, -4.8], rot: [0, 0.785, 0] }, 0.4); }
      k.add(box(4.6, 2.6, 2.4, 0.1), '#3d4c66', { at: [8.5, 0.6, -13] }, 0.9); k.add(new THREE.ConeGeometry(3.4, 1.7, 4), '#28324a', { at: [8.5, 2.7, -13], rot: [0, 0.785, 0] }, 0.9); for (const wx of [7.4, 8.6, 9.7]) k.add(box(0.6, 0.8, 0.1), '#ffcf7a', { at: [wx, 0.7, -11.75] }, 0.5, 1.2);
      const p = new THREE.PointLight('#ffb35c', 26, 14, 1.8); p.position.set(0, 2.4, 0.6); g.add(p); out.glow.push(p);
      break;
    }
    case 3:
      for (const [x, z, s] of [[-6.8, -8, 1.15], [6.9, -8.4, 1.3], [-12.5, -9, 0.9], [12.6, -9, 1]]) {
        k.add(turned([[1.55 * s, -1.4], [1.6 * s, 0.2], [1.15 * s, 1.8 * s], [0.6 * s, 3.2 * s], [0.45 * s, 4.6 * s], [0.52 * s, 4.75 * s]], 22), (p) => mix('#b8573a', '#cf7450', 0.5 + 0.5 * Math.sin(p.y * 13)), { at: [x, 0, z] }, 0.95);
        k.add(ball(0.55 * s, 0.75 * s, 0.2, 14, 12), '#ff9b3d', { at: [x, -0.5, z + 1.5 * s] }, 0.9, 0.9);
      }
      for (let i = 0; i < 9; i++) { const x = -8 + i * 2 + (i > 3 ? 1.4 : 0); k.add(turned([[0.2, 0], [0.34, 0.25], [0.3, 0.5], [0.2, 0.62], [0.24, 0.7]], 16), ['#c56a42', '#3f7f8c', '#e2b65a'][i % 3], { at: [x, -1.05, -4.9] }, 0.35); }
      k.add(box(5, 0.9, 1.1, 0.05), '#b8573a', { at: [-9.5, -0.7, -3.6] }, 0.95);
      break;
    case 4: {
      const br = (i: number) => ['#7d5747', '#8b6250', '#70503f', '#936a55'][i % 4];
      for (let r = 0; r < 5; r++) for (let i = 0; i < 22; i++) { const a = Math.PI * ((i + 0.5 * (r % 2)) / 21.5), R = 8.6 + r * 0.75; k.add(box(0.7, 1.2, 0.9, 0.06), br(i * 3 + r), { at: [Math.cos(a) * R, Math.sin(a) * R * 0.62 - 1.2, -11 + r * 0.05], rot: [0, 0, a] }, 0.95); }
      k.add(new THREE.CircleGeometry(8.5, 32), '#120f10', { at: [0, -1.2, -12.4], scale: [1, 0.62, 1] }, 1);
      k.add(ball(0.9, 0.7, 0.1), '#f7e7b8', { at: [0.6, 0.6, -12.2] }, 1, 0.9);
      for (const sx of [-4.6, 4.6]) { k.add(box(0.12, 0.5, 0.3), '#2a2422', { at: [sx, 1.4, -4.7] }, 0.5); k.add(ball(0.3, 0.38, 0.3), '#ffc06a', { at: [sx, 1.1, -4.5] }, 0.4, 1.3); }
      for (let i = 0; i < 10; i++) k.add(ball(0.5 + (i % 3) * 0.2, 0.35, 0.5), L.leaf[i % 3], { at: [-11 + i * 2.5, -1.0, -5.6] }, 0.95);
      const p = new THREE.PointLight('#ffb35c', 16, 12, 1.8); p.position.set(0, 2.2, 0.8); g.add(p); out.glow.push(p);
      break;
    }
    case 5:
      out.snow = true;
      for (const [x, c] of [[-7.5, '#d8412f'], [-11.4, '#2a6fc4'], [7.6, '#f2c53d'], [11.6, '#1f7a56']] as [number, string][]) {
        k.add(box(2.6, 1.4, 1.6, 0.06), '#a4703f', { at: [x, -0.8, -9.4] }, 0.9);
        for (let i = 0; i < 6; i++) k.add(box(0.5, 0.16, 2.1, 0.05), i % 2 ? '#fbf7ee' : c, { at: [x - 1.25 + i * 0.5, 0.95, -9.2], rot: [0.25, 0, 0] }, 0.8);
        for (const sx of [-1.2, 1.2]) k.add(cyl(0.07, 0.07, 1.6, 6), '#7b5230', { at: [x + sx, 0.2, -8.4] }, 0.9);
      }
      for (let i = 0; i < 7; i++) k.add(ball(0.9 + (i % 3) * 0.4, 0.5, 0.9), '#ffffff', { at: [-10 + i * 3.4, -1.05, -5.6] }, 0.95);
      k.add(ball(0.62), '#ffffff', { at: [5.4, -0.6, -5.4] }, 0.95); k.add(ball(0.42), '#ffffff', { at: [5.4, 0.3, -5.4] }, 0.95); k.add(new THREE.ConeGeometry(0.08, 0.4, 8), '#f58220', { at: [5.4, 0.32, -4.9], rot: [Math.PI / 2, 0, 0] }, 0.6);
      for (const s of [-1, 1]) k.add(ball(0.05), '#1a1512', { at: [5.4 + s * 0.14, 0.42, -5.02] }, 0.4);
      break;
  }
  if (extra) FESTS[extra]?.scene(k);
  const m = new THREE.Mesh(k.build(), plainMat()); m.receiveShadow = true; g.add(m);
  if (stop === 4) {
    const b = new Kit();
    b.add(box(6.4, 0.9, 1.4, 0.2), '#22323b', { at: [0, -1.1, 0] }, 0.6); b.add(box(6.5, 0.16, 1.5, 0.06), '#c8372b', { at: [0, -0.62, 0] }, 0.5);
    b.add(box(3.8, 0.9, 1.1, 0.08), '#2a5f86', { at: [-0.6, -0.1, 0] }, 0.6); b.add(box(4.0, 0.14, 1.3, 0.05), '#f2c53d', { at: [-0.6, 0.4, 0] }, 0.5);
    for (const x of [-1.8, -0.6, 0.6]) b.add(cyl(0.24, 0.24, 0.1, 18).rotateX(Math.PI / 2), '#ffe2a0', { at: [x, -0.1, 0.56] }, 0.4, 0.8);
    b.add(cyl(0.12, 0.12, 0.6, 10), '#16181c', { at: [-1.6, 0.7, 0] }, 0.6); b.add(ball(0.22), '#fff0be', { at: [3.2, -0.3, 0] }, 0.4, 1.2);
    const bm = new THREE.Mesh(b.build(), plainMat()); bm.position.set(-30, 0, -8.6); g.add(bm); out.boat = bm;
  }
  if (extra === 'regatta') {
    // three little racers, neck and neck
    const b = new Kit();
    [['#d8412f', '#ffffff'], ['#2a6fc4', '#f2c53d'], ['#f2c53d', '#1f7a56']].forEach(([hull, sail], i) => {
      const x = (i - 1) * 4.6 + (i % 2) * 0.8, z = (i - 1) * 0.9;
      b.add(blob((p) => { p.set(p.x * 1.5, Math.min(p.y, 0.25) * 0.55 + Math.abs(p.x) ** 3 * 0.18, p.z * 0.45); }, 26, 14), hull, { at: [x, -1.05, z] }, 0.35);
      b.add(cyl(0.05, 0.05, 2.1, 8), '#7b5230', { at: [x, 0, z] }, 0.7); b.add(new THREE.ConeGeometry(0.85, 1.6, 3), sail, { at: [x - 0.42, 0.25, z], scale: [0.95, 1, 0.12] }, 0.85); b.add(new THREE.ConeGeometry(0.2, 0.4, 3), hull, { at: [x + 0.16, 1.05, z], rot: [0, 0, -1.57], scale: [1, 1, 0.15] }, 0.8);
      b.add(ball(0.24, 0.26, 0.24, 14, 10), ['#8a5a3a', '#79c94e', '#f4f7f8'][i], { at: [x + 0.62, -0.62, z] }, 0.95);
    });
    const bm = new THREE.Mesh(b.build(), plainMat()); bm.position.set(-30, 0, -8.8); g.add(bm); out.boat = bm;
  }
  void ring;
  return out;
}

/** The serving hatch: sill, posts and striped awning. */
export function hatch(c1: string, trim: string, sill: string, stripe: string, lamps: boolean, snow: boolean): THREE.Group {
  const k = new Kit(), g = new THREE.Group(), w = 4.35;
  k.add(box(w * 2 + 0.7, 0.42, 0.9, 0.1), sill, { at: [0, -0.35, 0.35] }, 0.35);
  for (const s of [-1, 1]) { k.add(box(12, 5, 0.3, 0.05), c1, { at: [s * (w + 6.1), 1.4, 0.1] }, 0.4); k.add(box(0.2, 4.4, 0.36, 0.05), trim, { at: [s * w, 1.7, 0.2] }, 0.3); }
  const n = 9, sw = (w * 2 + 1.1) / n;
  for (let i = 0; i < n; i++) {
    const x = -w - 0.55 + sw * (i + 0.5), c = i % 2 ? '#fbf8ef' : stripe;
    k.add(box(sw * 0.995, 0.1, 1.9, 0.04), c, { at: [x, 3.42, 0.95], rot: [0.55, 0, 0] }, 0.8);
    k.add(cyl(sw / 2, sw / 2, 0.09, 20).rotateX(Math.PI / 2), c, { at: [x, 2.95, 1.74] }, 0.8);
  }
  if (lamps) for (const x of [-2.9, 0, 2.9]) { k.add(cyl(0.02, 0.02, 0.5, 5), '#2a2420', { at: [x, 2.75, 1.2] }, 0.6); k.add(ball(0.19, 0.24, 0.19), '#ffe0a0', { at: [x, 2.4, 1.2] }, 0.3, 1.1); }
  if (snow) for (let i = 0; i < 9; i++) if (Math.abs(i - 4) > 1) k.add(ball(0.55, 0.2, 0.36), '#ffffff', { at: [-4.2 + i * 1.05, -0.12, 0.3] }, 0.95);
  const m = new THREE.Mesh(k.build(), plainMat()); m.castShadow = m.receiveShadow = true; g.add(m);
  return g;
}

/** The worktop: long planks that run past the edges of any screen. */
export function worktop(L: Look, extra?: string): THREE.Mesh {
  const k = new Kit();
  for (let i = 0; i < 17; i++) k.add(box(46, 0.3, 1.12, 0.05), mix(L.wood[0], L.wood[1], (Math.sin(i * 12.9) + 1) / 2).getStyle(), { at: [Math.sin(i * 7) * 2, -0.37, -4.2 + i * 1.15] }, 0.6);
  const m = new THREE.Mesh(k.build(), painted('wood')); m.receiveShadow = true;
  if (extra && FESTS[extra]) { const t = new Kit(); FESTS[extra].table(t); const tm = new THREE.Mesh(t.build(), plainMat()); tm.castShadow = tm.receiveShadow = true; m.add(tm); }
  return m;
}
