import * as THREE from 'three';
import { Kit, ball, blob, box, col, cyl, lathe, leaf, mix, ring, tube, turned, wob, type Paint } from './geo.ts';
import { painted } from './materials.ts';

export interface Animal extends THREE.Group { arms: THREE.Object3D[]; tall: number; }
let felt: THREE.Material;
const FELT = 0.95, GLOSS = 0.12;

function finish(k: Kit, tall: number, arms: { kit: Kit; at: [number, number, number]; rot: [number, number, number] }[] = []): Animal {
  felt ??= painted('felt');
  const g = new THREE.Group() as Animal;
  const m = new THREE.Mesh(k.build(), felt); m.castShadow = m.receiveShadow = true; g.add(m);
  g.arms = arms.map((a) => {
    const h = new THREE.Mesh(a.kit.build(), felt); h.castShadow = true;
    h.position.set(...a.at); h.rotation.set(...a.rot); h.userData.rest = h.rotation.clone(); g.add(h);
    return h;
  });
  g.tall = tall;
  return g;
}
function eye(k: Kit, x: number, y: number, z: number, r: number, look = 0.1, white = '#ffffff', pup = 0.55): void {
  k.add(ball(r), white, { at: [x, y, z] }, GLOSS);
  const d = new THREE.Vector3(look * -Math.sign(x), -0.05, 1).normalize();
  k.add(ball(r * pup, r * pup, r * pup * 0.6, 14, 10), '#15100c', { at: [x + d.x * r * 0.72, y + d.y * r * 0.72, z + d.z * r * 0.72] }, GLOSS);
  k.add(ball(r * 0.16), '#ffffff', { at: [x + d.x * r * 0.9 + r * 0.17, y + d.y * r * 0.72 + r * 0.24, z + r * 0.98] }, GLOSS, 0.5);
}
const arm = (c: string, len: number, r: number, hand = c, hr = r * 1.35) => new Kit().add(tube([[0, 0, 0], [0.04, -len * 0.5, 0.05], [0, -len, 0.12]], r, r * 0.95, 8, 10), c, {}, FELT).add(ball(r, r, r, 12, 8), c, {}, FELT).add(ball(hr, hr, hr, 14, 10), hand, { at: [0, -len - r * 0.3, 0.13] }, FELT);

export function badger(): Animal {
  const k = new Kit(), grey = '#5d5e66';
  k.add(blob((p) => { const y = p.y, w = 0.68 * (1 - 0.16 * y); p.set(p.x * w, y * 0.78 + 0.76, p.z * w * 0.92); }, 28, 20), (p) => (p.z > 0.3 && p.y < 0.95 && Math.abs(p.x) < 0.33 ? '#7b7d86' : grey), {}, FELT);
  k.add(ball(0.52, 0.49, 0.47, 28, 20), '#fbf7ee', { at: [0, 1.72, 0.05] }, FELT);
  for (const s of [-1, 1]) {
    k.add(blob((p) => { p.set(p.x * 0.11, p.y * 0.35, p.z * 0.06 + 0.45 - p.y * p.y * 0.1); }, 14, 12), '#2b2a2f', { at: [0, 1.76, 0.05], rot: [0, s * 0.47, -s * 0.05] }, FELT);
    k.add(ball(0.17, 0.17, 0.1, 16, 12), '#2b2a2f', { at: [s * 0.4, 2.13, -0.05] }, FELT);
    k.add(ball(0.09, 0.09, 0.05, 12, 8), '#e6b9ab', { at: [s * 0.4, 2.12, 0.04] }, FELT);
    k.add(ball(0.075), '#120d0a', { at: [s * 0.215, 1.74, 0.49] }, GLOSS);
    k.add(ball(0.026), '#ffffff', { at: [s * 0.215 + 0.025, 1.775, 0.555] }, GLOSS, 0.6);
    k.add(ball(0.2, 0.12, 0.26, 14, 10), '#47484f', { at: [s * 0.3, 0.07, 0.25] }, FELT);
  }
  k.add(ball(0.2, 0.15, 0.2, 16, 12), '#ffffff', { at: [0, 1.56, 0.46] }, FELT);
  k.add(ball(0.095, 0.075, 0.07, 14, 10), '#17120f', { at: [0, 1.62, 0.64] }, GLOSS);
  k.add(ring(0.44, 0.1, 30, 10), '#2a6fc4', { at: [0, 1.29, 0.02], rot: [Math.PI / 2, 0, 0], scale: [1, 1, 1.1] }, FELT);
  k.add(box(0.16, 0.36, 0.07, 0.05), '#2a6fc4', { at: [0.2, 1.1, 0.5], rot: [-0.2, 0.2, 0.2] }, FELT);
  return finish(k, 2.3, [{ kit: arm(grey, 0.55, 0.12, '#3c3d44'), at: [-0.56, 1.05, 0.08], rot: [0, 0, -0.45] }, { kit: arm(grey, 0.55, 0.12, '#3c3d44'), at: [0.56, 1.05, 0.08], rot: [0, 0, 0.45] }]);
}
export function frog(): Animal {
  const k = new Kit(), g1 = '#58ad3a', g2 = '#79c94e';
  k.add(blob((p) => { const y = p.y, w = 0.74 * (1 - 0.1 * y); p.set(p.x * w, y * 0.62 + 0.62, p.z * w * 0.85); }, 28, 20), (p) => mix(g1, g2, p.y * 0.6), {}, FELT);
  k.add(ball(0.5, 0.45, 0.3, 24, 16), '#dcecb0', { at: [0, 0.6, 0.42] }, FELT);
  k.add(blob((p) => { p.set(p.x * 0.72, p.y * 0.42, p.z * 0.6); }, 28, 20), (p) => mix(g1, g2, p.y + 0.6), { at: [0, 1.32, 0.05] }, FELT);
  k.add(tube([[-0.42, 1.27, 0.5], [-0.22, 1.18, 0.62], [0, 1.155, 0.665], [0.22, 1.18, 0.62], [0.42, 1.27, 0.5]], 0.022, 0.022, 18, 6), '#26521c', {}, 0.7);
  for (const s of [-1, 1]) {
    k.add(ball(0.25, 0.25, 0.24, 18, 14), g2, { at: [s * 0.36, 1.68, 0.1] }, FELT);
    eye(k, s * 0.36, 1.71, 0.21, 0.175, 0.25);
    k.add(ball(0.03, 0.02, 0.02, 8, 6), '#26521c', { at: [s * 0.09, 1.42, 0.62] }, 0.6);
    k.add(ball(0.07, 0.045, 0.03, 10, 8), '#f0978d', { at: [s * 0.47, 1.33, 0.49], rot: [0, s * 0.6, 0] }, FELT);
    for (let t = -1; t <= 1; t++) k.add(ball(0.09, 0.05, 0.22, 10, 8), g1, { at: [s * 0.42 + t * 0.11, 0.05, 0.48], rot: [0, t * 0.35, 0] }, FELT);
  }
  return finish(k, 1.95, [{ kit: arm(g1, 0.5, 0.1, g2, 0.14), at: [-0.6, 0.95, 0.12], rot: [0, 0, -0.7] }, { kit: arm(g1, 0.5, 0.1, g2, 0.14), at: [0.6, 0.95, 0.12], rot: [0, 0, 0.7] }]);
}
export function heron(): Animal {
  const k = new Kit(), b1 = '#7fa6c4', b2 = '#5d86a8';
  k.add(blob((p) => { const y = p.y; const w = 0.5 * (1 - 0.18 * y); p.set(p.x * w, y * 0.62 + 0.78, p.z * w); }, 26, 18), (p) => mix('#eef3f5', b1, p.z > 0.15 ? 1.2 - p.z * 1.6 : 1), {}, FELT);
  k.add(tube([[0, 1.25, 0], [0, 1.6, 0.02], [0, 1.98, 0.05]], 0.17, 0.155, 10, 14), '#eef3f5', {}, FELT);
  k.add(ring(0.24, 0.1, 28, 12), '#d8412f', { at: [0, 1.36, 0.01], rot: [Math.PI / 2, 0, 0] }, FELT);
  k.add(box(0.13, 0.32, 0.06, 0.05), '#d8412f', { at: [-0.12, 1.15, 0.36], rot: [-0.35, 0, -0.15] }, FELT);
  k.add(ball(0.31, 0.3, 0.3, 22, 16), '#f4f7f8', { at: [0, 2.18, 0.06] }, FELT);
  k.add(lathe([[0, -0.52], [0.035, -0.44], [0.085, -0.12], [0.1, 0]], 14), (p) => mix('#e08a1e', '#f6b13c', p.y + 0.9), { at: [0, 2.12, 0.32], rot: [-0.95, 0, 0] }, 0.35);
  for (const s of [-1, 1]) {
    k.add(ball(0.07), '#14100d', { at: [s * 0.185, 2.24, 0.29] }, GLOSS); k.add(ball(0.024), '#ffffff', { at: [s * 0.185 + 0.02, 2.27, 0.353] }, GLOSS, 0.6);
    k.add(tube([[s * 0.09, 2.44, -0.02], [s * 0.1, 2.54, -0.16], [s * 0.08, 2.52, -0.36]], 0.045, 0.012, 8, 8), '#33506b', {}, FELT);
    k.add(tube([[s * 0.17, 0.25, 0], [s * 0.18, 0.02, 0.02]], 0.035, 0.035, 4, 8), '#e0912c', {}, 0.6);
    for (let t = -1; t <= 1; t++) k.add(tube([[s * 0.18, 0.03, 0.02], [s * 0.18 + t * 0.09, 0.02, 0.2]], 0.03, 0.02, 4, 6), '#e0912c', {}, 0.6);
  }
  const wing = (s: number) => new Kit().add(blob((p) => { p.set(p.x * 0.12 + s * 0.02, p.y * 0.48 - 0.36, p.z * 0.3 * (1 - p.y * 0.2)); }, 18, 14), (p) => mix(b2, b1, p.y * 1.4 + 0.9), {}, FELT);
  return finish(k, 2.6, [{ kit: wing(-1), at: [-0.46, 1.16, -0.02], rot: [0, 0, -0.12] }, { kit: wing(1), at: [0.46, 1.16, -0.02], rot: [0, 0, 0.12] }]);
}
export function hedgehog(): Animal {
  const k = new Kit(), cream = '#f2dcb8', br = '#6d4630';
  k.add(ball(0.72, 0.76, 0.6, 26, 18), br, { at: [0, 0.82, -0.12] }, FELT);
  k.add(blob((p) => { p.set(p.x * 0.56, p.y * 0.62, p.z * 0.5); }, 26, 18), (p) => mix(cream, '#fbeed4', p.y + 0.4), { at: [0, 0.76, 0.16] }, FELT);
  // spines: a spiral of cones over the back
  const N = 190, up = new THREE.Vector3(0, 1, 0);
  for (let i = 0; i < N; i++) {
    const y = 1 - (2 * (i + 0.5)) / N, r = Math.sqrt(1 - y * y), a = i * 2.39996;
    const n = new THREE.Vector3(Math.cos(a) * r, y, Math.sin(a) * r);
    if (n.y < -0.72) continue;
    const front = n.z * 0.95 - Math.max(0, n.y - 0.35) * 0.5; if (front > 0.3) continue;
    const e = new THREE.Euler().setFromQuaternion(new THREE.Quaternion().setFromUnitVectors(up, n));
    k.add(new THREE.ConeGeometry(0.052, 0.4, 5), (p) => mix(i % 3 ? '#4a2d1c' : '#7a4f30', '#e2b27a', (p.y + 0.02) * 3.2), { at: [n.x * 0.82, 0.82 + n.y * 0.88, -0.12 + n.z * 0.7], rot: [e.x, e.y, e.z] }, 0.6);
  }
  k.add(ball(0.15, 0.13, 0.17, 14, 10), cream, { at: [0, 0.84, 0.66] }, FELT);
  k.add(ball(0.09, 0.08, 0.075, 14, 10), '#17120f', { at: [0, 0.89, 0.81] }, GLOSS);
  k.add(tube([[-0.13, 0.65, 0.63], [0, 0.6, 0.655], [0.13, 0.65, 0.63]], 0.014, 0.014, 10, 6), '#6b4028', {}, 0.7);
  for (const s of [-1, 1]) {
    k.add(ball(0.068), '#14100d', { at: [s * 0.2, 1.03, 0.58] }, GLOSS); k.add(ball(0.023), '#ffffff', { at: [s * 0.2 + 0.02, 1.057, 0.64] }, GLOSS, 0.6);
    k.add(ball(0.12, 0.12, 0.06, 12, 10), '#c98e68', { at: [s * 0.42, 1.27, 0.36] }, FELT);
    k.add(ball(0.17, 0.09, 0.22, 12, 8), '#e5c294', { at: [s * 0.25, 0.07, 0.35] }, FELT);
    k.add(ball(0.065, 0.04, 0.025, 10, 8), '#ef9d86', { at: [s * 0.33, 0.83, 0.6], rot: [0, s * 0.5, 0] }, FELT);
  }
  return finish(k, 1.85, [{ kit: arm(cream, 0.34, 0.085), at: [-0.5, 0.72, 0.3], rot: [0, 0, -0.6] }, { kit: arm(cream, 0.34, 0.085), at: [0.5, 0.72, 0.3], rot: [0, 0, 0.6] }]);
}
export function snail(): Animal {
  const k = new Kit(), sk = '#e9c79b';
  k.add(blob((p) => { const t = p.z; p.set(p.x * 0.34 * (1 - 0.25 * Math.max(0, -t)), Math.max(p.y, -0.55) * 0.2 + 0.11, p.z * 0.85 - 0.05); }, 22, 16), sk, {}, FELT);
  k.add(tube([[0, 0.12, 0.42], [0, 0.55, 0.52], [0, 1.05, 0.46], [0, 1.35, 0.44]], 0.25, 0.22, 12, 16), (p) => (p.z > 0.6 ? mix(sk, '#f8e4c2', 0.8) : col(sk)), {}, FELT);
  k.add(ball(0.33, 0.3, 0.31, 20, 16), sk, { at: [0, 1.46, 0.47] }, FELT);
  k.add(tube([[-0.13, 1.4, 0.74], [0, 1.345, 0.77], [0.13, 1.4, 0.74]], 0.018, 0.018, 10, 6), '#8a4a34', {}, 0.7);
  for (const s of [-1, 1]) {
    k.add(tube([[s * 0.12, 1.65, 0.48], [s * 0.18, 1.88, 0.5], [s * 0.24, 2.05, 0.54]], 0.055, 0.045, 6, 10), sk, {}, FELT);
    eye(k, s * 0.25, 2.12, 0.56, 0.135, 0.15);
    k.add(ball(0.06, 0.04, 0.025, 10, 8), '#ec9a80', { at: [s * 0.21, 1.42, 0.71], rot: [0, s * 0.5, 0] }, FELT);
  }
  // shell: a coil that shrinks as it winds, seen from the side and front
  const pts: [number, number, number][] = []; const turns = 2.6;
  for (let i = 0; i <= 60; i++) { const t = i / 60, a = t * turns * Math.PI * 2 - 1.3, r = 0.5 * Math.pow(1 - t, 0.9); pts.push([0.28 * t, 0.86 + Math.sin(a) * r, -0.22 - Math.cos(a) * r]); }
  const shell: Paint = (p) => mix('#c8402e', '#f08a62', 0.5 + 0.5 * Math.sin(Math.atan2(p.y - 0.86, p.z + 0.22) * 9));
  k.add(tube(pts, 0.3, 0.06, 90, 16), shell, {}, 0.28);
  k.add(tube(pts.map(([x, y, z]) => [-x, y, z] as [number, number, number]), 0.3, 0.06, 90, 16), shell, {}, 0.28);
  k.add(ball(0.34, 0.6, 0.6, 20, 16), '#d9553c', { at: [0, 0.86, -0.22] }, 0.28);
  return finish(k, 2.25);
}
/** Dabs, without her hat: see hats.ts. */
export function mole(): Animal {
  const k = new Kit(), fur = '#4a4450';
  k.add(blob((p) => { const y = p.y, w = 0.62 * (1 - 0.12 * y); p.set(p.x * w, y * 0.8 + 0.8, p.z * w * 0.9); }, 28, 20), (p) => mix('#3a3540', fur, p.y), {}, FELT);
  k.add(blob((p) => { p.set(p.x * 0.44, p.y * 0.56, p.z * 0.12); }, 36, 30), (p) => (Math.hypot(p.x / 0.44, p.y / 0.56) > 0.8 ? '#f6efe0' : '#c8372b'), { at: [0, 0.55, 0.5], rot: [-0.12, 0, 0] }, FELT);
  k.add(ball(0.5, 0.44, 0.46, 26, 18), fur, { at: [0, 1.55, 0.05] }, FELT);
  k.add(blob((p) => { p.set(p.x * 0.21, p.y * 0.17, p.z * 0.26); }, 18, 12), '#6b6070', { at: [0, 1.47, 0.46] }, FELT);
  k.add(ball(0.12, 0.1, 0.09, 16, 12), '#ff8fa0', { at: [0, 1.5, 0.72] }, 0.25);
  k.add(tube([[-0.1, 1.33, 0.58], [0, 1.3, 0.62], [0.1, 1.33, 0.58]], 0.016, 0.016, 8, 6), '#241f29', {}, 0.7);
  for (const s of [-1, 1]) {
    k.add(tube([[s * 0.25, 1.62, 0.43], [s * 0.19, 1.645, 0.475], [s * 0.13, 1.62, 0.49]], 0.018, 0.018, 8, 6), '#1b171f', {}, 0.5);  // happily shut eyes
    k.add(ball(0.06, 0.035, 0.02, 10, 8), '#d98b93', { at: [s * 0.27, 1.48, 0.44], rot: [0, s * 0.5, 0] }, FELT);
    for (let w = 0; w < 2; w++) k.add(tube([[s * 0.14, 1.46 - w * 0.05, 0.62], [s * 0.36, 1.49 - w * 0.1, 0.66]], 0.008, 0.004, 4, 5), '#d9d2dd', {}, 0.5);
    k.add(ball(0.19, 0.1, 0.24, 12, 8), '#e59aa0', { at: [s * 0.26, 0.07, 0.32] }, FELT);
  }
  return finish(k, 2.0, [{ kit: arm(fur, 0.42, 0.115, '#f0a5aa', 0.17), at: [-0.54, 1.05, 0.12], rot: [0, 0, -0.5] }, { kit: arm(fur, 0.42, 0.115, '#f0a5aa', 0.17), at: [0.54, 1.05, 0.12], rot: [0, 0, 0.5] }]);
}
export const ANIMALS = [heron, frog, hedgehog, badger, snail] as const;

/** Hats for Dabs. Index 0 is the yellow one she always starts with. y = 0 sits on her brow. */
export type HatId = 'souwester' | 'captain' | 'straw' | 'bobble' | 'chef' | 'pirate' | 'crown' | 'teapot';
export function hat(id: HatId): THREE.Group {
  const k = new Kit();
  const brim = (r: number, c: string, dip = 0.08) => k.add(turned([[0, 0.06], [r * 0.5, 0.05], [r * 0.85, 0.0], [r, -dip], [r * 0.97, -dip - 0.03], [r * 0.8, -0.05], [0, 0]], 30), c, {}, 0.3);
  switch (id) {
    case 'souwester': k.add(turned([[0.5, 0], [0.47, 0.17], [0.32, 0.36], [0, 0.43]], 28), '#f7bd1c', {}, 0.28); k.add(turned([[0.44, 0.07], [0.62, 0.0], [0.78, -0.1], [0.76, -0.14], [0.6, -0.06], [0.42, 0]], 32), '#f2b012', { scale: [1, 1, 1.05] }, 0.28); break;
    case 'captain': k.add(turned([[0.44, 0], [0.45, 0.16], [0.6, 0.3], [0.5, 0.4], [0, 0.42]], 28), (p) => (p.y < 0.17 ? '#1d2b4f' : '#fbf8f0'), {}, 0.6); k.add(blob((p) => { p.set(p.x * 0.42, p.y * 0.03 - 0.02 - Math.max(0, p.z) * 0.08, p.z * 0.3 + 0.38); }, 18, 8), '#141a2c', {}, 0.15); k.add(ball(0.08, 0.09, 0.03, 12, 8), '#f2c53d', { at: [0, 0.14, 0.45] }, 0.2); break;
    case 'straw': k.add(turned([[0.44, 0], [0.43, 0.26], [0.36, 0.33], [0, 0.34]], 26), (p) => mix('#e2bb68', '#f3d891', 0.5 + Math.sin(p.y * 90) * 0.5), {}, 0.9); brim(0.86, '#ecca7a', 0.02); k.add(turned([[0.455, 0.05], [0.455, 0.14]], 26, 2), '#c8372b', {}, 0.6); break;
    case 'bobble': k.add(turned([[0.52, -0.05], [0.53, 0.06], [0.47, 0.25], [0.3, 0.43], [0, 0.5]], 28), (p) => (Math.sin(p.y * 28) > 0 ? '#2a6fc4' : '#f6efe0'), {}, 0.95); k.add(turned([[0.55, -0.08], [0.57, 0.0], [0.54, 0.08], [0.5, 0.0]], 28), '#c8372b', {}, 0.95); k.add(blob((p) => { p.multiplyScalar(0.16 * (1 + wob(p.x * 6, p.y * 6, p.z * 6) * 0.15)); }, 16, 12), '#ffffff', { at: [0, 0.58, 0] }, 0.95); break;
    case 'chef': k.add(turned([[0.44, 0], [0.43, 0.28]], 26, 3), '#ffffff', {}, 0.7); for (let i = 0; i < 7; i++) { const a = i * 0.9; k.add(ball(0.25, 0.23, 0.25, 14, 12), '#fffdf6', { at: [Math.cos(a) * 0.29, 0.44, Math.sin(a) * 0.29] }, 0.8); } k.add(ball(0.32, 0.26, 0.32), '#ffffff', { at: [0, 0.54, 0] }, 0.8); break;
    case 'pirate': k.add(blob((p) => { p.set(p.x * 0.72, p.y * 0.36 * (1 - 0.35 * p.x * p.x) + 0.18 + p.x * p.x * 0.1, p.z * 0.34); }, 26, 16), '#26232b', {}, 0.7); k.add(tube([[-0.68, 0.3, 0.12], [-0.3, 0.46, 0.27], [0, 0.55, 0.3], [0.3, 0.46, 0.27], [0.68, 0.3, 0.12]], 0.022, 0.022, 16, 6), '#f2c53d', {}, 0.3); k.add(ball(0.1, 0.13, 0.04, 14, 10), '#e9e3d2', { at: [0, 0.24, 0.35], rot: [-0.1, 0, 0] }, 0.6); k.add(tube([[-0.13, 0.12, 0.35], [0.13, 0.3, 0.37]], 0.022, 0.022, 4, 6), '#e9e3d2', {}, 0.6); break;
    case 'crown': k.add(turned([[0.43, 0], [0.45, 0.2]], 30, 3), '#f2b91f', {}, 0.15); for (let i = 0; i < 8; i++) { const a = (i / 8) * Math.PI * 2; k.add(new THREE.ConeGeometry(0.1, 0.26, 8), '#f2b91f', { at: [Math.cos(a) * 0.44, 0.28, Math.sin(a) * 0.44] }, 0.15); k.add(ball(0.05), i % 2 ? '#d8412f' : '#2a6fc4', { at: [Math.cos(a) * 0.44, 0.43, Math.sin(a) * 0.44] }, 0.1); } k.add(ball(0.42, 0.26, 0.42), '#8a2335', { at: [0, 0.1, 0] }, 0.9); break;
    case 'teapot': k.add(ball(0.42, 0.34, 0.42, 26, 18), '#2f7d6c', { at: [0, 0.26, 0] }, 0.12); k.add(ball(0.2, 0.07, 0.2, 18, 10), '#f6efe0', { at: [0, 0.58, 0] }, 0.12); k.add(ball(0.06), '#f2c53d', { at: [0, 0.67, 0] }, 0.12); k.add(tube([[0.36, 0.2, 0], [0.56, 0.3, 0], [0.66, 0.5, 0]], 0.08, 0.05, 8, 10), '#2f7d6c', {}, 0.12); k.add(tube([[-0.36, 0.42, 0], [-0.62, 0.4, 0], [-0.6, 0.16, 0], [-0.38, 0.12, 0]], 0.045, 0.045, 14, 8), '#2f7d6c', {}, 0.12); for (let i = 0; i < 5; i++) k.add(ball(0.05, 0.05, 0.02, 10, 6), '#f6efe0', { at: [Math.cos(i * 1.257) * 0.1, 0.28 + Math.sin(i * 1.257) * 0.1, 0.42] }, 0.12); break;
  }
  void leaf; void cyl;
  felt ??= painted('felt');
  const g = new THREE.Group(), m = new THREE.Mesh(k.build(), felt); m.castShadow = true; g.add(m);
  return g;
}
