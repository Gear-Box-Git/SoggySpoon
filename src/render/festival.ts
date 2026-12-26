/** What makes each festival its own day: scenery, what is in the air, what lies on the water and what the customers wear. */
import * as THREE from 'three';
import { Kit, ball, blob, box, cyl, leaf, mix, ring, tube, turned } from './geo.ts';
import { flower, type Look } from './stage.ts';

type P3 = [number, number, number];
export interface Fest {
  look: Partial<Look>;
  /** Colours of whatever covers the water, if this festival's tubs have leaves. */
  petals?: string[];
  /** Colours of whatever drifts down, and how fast it falls. */
  air?: { colors: string[]; size: number; grav: number };
  scene(k: Kit): void;
  /** Small things on the worktop, either side of the tub. */
  table(k: Kit): void;
  wear(k: Kit, who: number): void;
}
const PARTY = ['#d8412f', '#2a6fc4', '#f2c53d', '#1f7a56', '#8a4fb0'];
const line = (k: Kit, y: number, z: number, n: number, put: (x: number, y: number, i: number) => void, cord = '#efe6cf') => {
  const pts: P3[] = [];
  for (let i = 0; i <= n; i++) { const x = -13 + (26 * i) / n, yy = y - Math.abs(Math.sin((x / 13) * Math.PI * 1.5)) * -0.22; pts.push([x, yy, z]); if (i && i < n) put(x, yy, i); }
  k.add(tube(pts, 0.025, 0.025, n * 2, 5), cord, {}, 0.8);
};
const lantern = (k: Kit, x: number, y: number, z: number, r: number, c: string, glow = 0.95) => {
  k.add(blob((p) => { const a = Math.atan2(p.z, p.x), q = 1 + Math.cos(a * 10) * 0.045; p.set(p.x * r * q, p.y * r * 1.12, p.z * r * q); }, 40, 12), (p) => mix(c, '#fff2c4', 0.45 - Math.abs(p.y / r) * 0.45), { at: [x, y, z] }, 0.8, glow);
  for (const s of [-1, 1]) k.add(cyl(r * 0.45, r * 0.45, r * 0.16, 14), '#3a2430', { at: [x, y + s * r * 1.1, z] }, 0.6);
};
const pumpkin = (k: Kit, at: P3, r: number, c = '#ee7a1d', smile = false) => {
  k.add(blob((p) => { const a = Math.atan2(p.z, p.x), q = 0.88 + 0.14 * Math.abs(Math.cos(a * 4)); p.set(p.x * r * q, p.y * r * 0.76, p.z * r * q); }, 40, 14), c, { at }, 0.45);
  k.add(tube([[at[0], at[1] + r * 0.68, at[2]], [at[0] + r * 0.06, at[1] + r * 0.95, at[2]], [at[0] + r * 0.26, at[1] + r * 1.05, at[2]]], r * 0.12, r * 0.08, 6, 7), '#5d7a30', {}, 0.8);
  if (smile) {
    const f = at[2] + r * 0.97, y = at[1];
    for (const s of [-1, 1]) k.add(ball(r * 0.11, r * 0.15, r * 0.06, 10, 8), '#ffd77a', { at: [at[0] + s * r * 0.3, y + r * 0.14, f - r * 0.05] }, 0.6, 1);
    k.add(tube([[at[0] - r * 0.36, y - r * 0.12, f - r * 0.1], [at[0], y - r * 0.3, f - r * 0.02], [at[0] + r * 0.36, y - r * 0.12, f - r * 0.1]], r * 0.05, r * 0.05, 10, 6), '#ffd77a', {}, 0.6, 1);
  }
};
const parcel = (k: Kit, at: P3, s: number, c: string, b: string, turn = 0.3) => {
  k.add(box(s, s * 0.8, s, 0.04), c, { at, rot: [0, turn, 0] }, 0.6);
  k.add(box(s * 1.02, s * 0.82, s * 0.18, 0.02), b, { at, rot: [0, turn, 0] }, 0.4); k.add(box(s * 0.18, s * 0.82, s * 1.02, 0.02), b, { at, rot: [0, turn, 0] }, 0.4);
  for (const q of [-1, 1]) k.add(ball(s * 0.2, s * 0.11, s * 0.1, 10, 8), b, { at: [at[0] + q * s * 0.17, at[1] + s * 0.47, at[2]], rot: [0, turn, q * 0.5] }, 0.4);
};
const jar = (k: Kit, x: number, z: number, c: string) => k.add(turned([[0.0, 0], [0.24, 0.02], [0.29, 0.18], [0.27, 0.36], [0.2, 0.46], [0.22, 0.52]], 20), c, { at: [x, -0.2, z] }, 0.15);

export const FESTS: Record<string, Fest> = {
  blossom: {
    look: { ground: '#a6d36b', ground2: '#8fc45a', far: '#bfe08a', sky: '#fbe3ea', leaf: ['#f3a9c0', '#f9c9d6', '#ea8fae'], trunk: '#7a5241', amb: '#fdeef2' },
    petals: ['#f7b3c8', '#ffe3ea', '#ee8fae', '#ffffff'],
    air: { colors: ['#f9c3d3', '#ffffff', '#f3a0ba'], size: 0.085, grav: -0.28 },
    scene(k) {
      for (const [x, z, r] of [[-7.4, -6.6, 1.5], [-3.6, -7.2, 1.0], [3.9, -7.2, 1.05], [7.6, -6.4, 1.6], [12, -6.8, 1.7], [-12, -6.8, 1.7]]) {
        k.add(cyl(0.1, 0.17, 1.6, 8), '#7a5241', { at: [x, -0.5, z] }, 0.9);
        for (let i = 0; i < 6; i++) { const a = i * 1.05; k.add(ball(r * 0.55, r * 0.48, r * 0.5, 14, 10), ['#f3a9c0', '#f9c9d6', '#ea8fae'][i % 3], { at: [x + Math.cos(a) * r * 0.55, 0.75 + Math.sin(a) * r * 0.3, z + (i % 2) * 0.3] }, 0.95); }
      }
      for (let i = 0; i < 90; i++) k.add(ball(0.09, 0.015, 0.07, 7, 5), ['#f9c3d3', '#ffffff', '#ee8fae'][i % 3], { at: [-12 + ((i * 7.13) % 24), -1.03, -1.2 - ((i * 2.9) % 4.6)], rot: [0, i, 0] }, 0.8);
      line(k, 2.0, -5.4, 26, (x, y, i) => { if (i % 2) for (let j = 0; j < 5; j++) k.add(ball(0.13, 0.13, 0.05, 8, 6), i % 4 === 1 ? '#f08eac' : '#ffffff', { at: [x + Math.cos(j * 1.257) * 0.15, y - 0.16 + Math.sin(j * 1.257) * 0.15, -5.35] }, 0.8); });
    },
    table(k) {
      for (const s of [-1, 1]) { jar(k, s * 3.58, -2.95, s < 0 ? '#5fa7c9' : '#f2c53d'); for (let i = 0; i < 3; i++) { const x = s * 3.58 + (i - 1) * 0.24, y = 0.62 + (i % 2) * 0.2; k.add(tube([[s * 3.58, 0.2, -2.95], [x, y, -2.5]], 0.025, 0.02, 4, 5), '#5d9a3f', {}, 0.8); flower(k, x, y + 0.08, -2.42, 0.2, ['#f08eac', '#ffffff', '#e0503a'][i]); } }
    },
    wear(k, who) {
      k.add(ring(0.4, 0.06, 28, 8).rotateX(Math.PI / 2), '#6fa84a', { at: [0, 0.05, 0] }, 0.9);
      for (let i = 0; i < 9; i++) { const a = i * 0.698, x = Math.cos(a) * 0.42, z = Math.sin(a) * 0.42; k.add(ball(0.12, 0.09, 0.12, 9, 7), ['#f08eac', '#ffffff', '#f7c948'][(i + who) % 3], { at: [x, 0.09, z] }, 0.8); k.add(ball(0.045), '#f3bd2e', { at: [x * 1.12, 0.14, z * 1.12] }, 0.7); }
    },
  },
  regatta: {
    look: { sky: '#a9dcf5', canal: '#4aa9d0' },
    air: { colors: ['#d8412f', '#ffffff', '#2a6fc4', '#f2c53d'], size: 0.06, grav: -0.5 },
    scene(k) {
      line(k, 2.05, -5.4, 26, (x, y, i) => k.add(new THREE.ConeGeometry(0.34, 0.62, 3), ['#d8412f', '#ffffff', '#2a6fc4', '#f2c53d'][i % 4], { at: [x, y - 0.3, -5.38], rot: [Math.PI, 0, 0], scale: [1, 1, 0.12] }, 0.9));
      // the finish: a post on each bank with a chequered flag
      for (const s of [-1, 1]) {
        k.add(cyl(0.09, 0.09, 3.4, 10), '#fbf8ef', { at: [s * 3.75, 0.4, -6.1] }, 0.5); k.add(ball(0.15), '#f2c53d', { at: [s * 3.75, 2.15, -6.1] }, 0.3);
        for (let a = 0; a < 5; a++) for (let b = 0; b < 3; b++) k.add(box(0.2, 0.2, 0.05, 0.01), (a + b) % 2 ? '#1c2430' : '#ffffff', { at: [s * 3.75 - s * (0.2 + a * 0.2), 1.0 + b * 0.2 + Math.sin(a) * 0.04, -6.05] }, 0.8);
      }
      for (let i = 0; i < 9; i++) { const x = -10 + i * 2.5; k.add(ball(0.24, 0.24, 0.24, 14, 10), i % 2 ? '#ffffff' : '#e0432f', { at: [x, -1.32, -7.4] }, 0.3); }
      for (const [x, c] of [[-6.6, '#2a6fc4'], [6.7, '#d8412f']] as [number, string][]) { k.add(box(1.5, 0.12, 0.6, 0.04), '#fbf8ef', { at: [x, -0.62, -3.8] }, 0.7); k.add(cyl(0.05, 0.05, 2, 6), '#fbf8ef', { at: [x, 0.1, -4] }, 0.6); for (let i = 0; i < 8; i++) k.add(new THREE.ConeGeometry(1.25, 0.55, 3, 1, false, i * 0.785, 0.785), i % 2 ? '#ffffff' : c, { at: [x, 1.25, -4] }, 0.8); }
    },
    table(k) {
      for (const s of [-1, 1]) { k.add(cyl(0.28, 0.33, 0.14, 20), '#7b4a26', { at: [s * 3.6, -0.13, -2.95] }, 0.5); k.add(turned([[0.06, 0], [0.07, 0.16], [0.24, 0.34], [0.3, 0.62], [0.27, 0.62], [0.05, 0.36]], 22), '#f2c12e', { at: [s * 3.6, -0.06, -2.95] }, 0.12); for (const q of [-1, 1]) k.add(tube([[s * 3.6 + q * 0.26, 0.5, -2.95], [s * 3.6 + q * 0.46, 0.44, -2.95], [s * 3.6 + q * 0.24, 0.26, -2.95]], 0.035, 0.035, 10, 7), '#f2c12e', {}, 0.12); }
    },
    wear(k, who) {
      k.add(turned([[0.42, 0], [0.41, 0.24], [0.34, 0.3], [0, 0.31]], 24), '#f0d48a', {}, 0.9); k.add(turned([[0, 0.05], [0.5, 0.04], [0.72, 0.0], [0.7, -0.03], [0.4, 0]], 28), '#ecca7a', {}, 0.9);
      k.add(turned([[0.435, 0.05], [0.432, 0.15]], 26, 2), PARTY[who], {}, 0.6);
    },
  },
  pumpkin: {
    look: { sky: '#f7cf98' },
    air: { colors: ['#e08a2c', '#c65f2a', '#e8b93a'], size: 0.085, grav: -0.55 },
    scene(k) {
      pumpkin(k, [0, -0.15, -5.7], 1.3, '#f08322'); k.add(ring(0.24, 0.09, 24, 8), '#2a6fc4', { at: [0.55, 0.15, -4.5] }, 0.6); k.add(ball(0.2, 0.2, 0.06), '#fff8e6', { at: [0.55, 0.15, -4.48] }, 0.6);
      for (let i = 0; i < 12; i++) { const x = -11.5 + i * 2.1; if (Math.abs(x) < 1.6) continue; pumpkin(k, [x + Math.sin(i * 5) * 0.4, -0.62, -3.9 - (i % 3) * 0.7], 0.52 + (i % 3) * 0.13, ['#ee7a1d', '#f29a2e', '#e2631a'][i % 3], i % 2 === 0); }
      for (const s of [-1, 1]) for (let i = 0; i < 3; i++) {
        const x = s * (5.4 + (i % 2) * 1.75 + (i > 1 ? 0.85 : 0)), y = i > 1 ? 0.35 : -0.55;
        k.add(box(1.65, 0.86, 0.95, 0.12), (p) => mix('#d9ab45', '#f0cc6a', 0.5 + 0.5 * Math.sin(p.y * 31 + p.x * 5)), { at: [x, y, -5.9] }, 0.95); for (const q of [-0.42, 0.42]) k.add(box(0.06, 0.9, 1.0, 0.02), '#9a5a2c', { at: [x + q, y, -5.9] }, 0.8);
      }
      for (const s of [-1, 1]) for (let i = 0; i < 7; i++) k.add(tube([[s * 3.2 + (i - 3) * 0.05, -1.1, -6.2], [s * 3.2 + (i - 3) * 0.1, 0.3, -6.2], [s * 3.2 + (i - 3) * 0.24, 1.5, -6.15]], 0.05, 0.025, 5, 5), i % 2 ? '#dcb45a' : '#c99a3e', {}, 0.9);
    },
    table(k) { pumpkin(k, [-3.6, 0.12, -2.95], 0.42, '#ee7a1d', true); pumpkin(k, [3.58, 0.08, -2.6], 0.36, '#f3e3bd'); pumpkin(k, [3.86, 0.0, -2.2], 0.22, '#f29a2e'); },
    wear(k) {
      k.add(blob((p) => { const a = Math.atan2(p.z, p.x), q = 0.88 + 0.14 * Math.abs(Math.cos(a * 4)); p.set(p.x * 0.5 * q, Math.max(p.y, -0.08) * 0.34, p.z * 0.5 * q); }, 40, 12), '#ee7a1d', { at: [0, 0.02, 0] }, 0.5);
      k.add(tube([[0, 0.3, 0], [0.03, 0.48, 0], [0.16, 0.56, 0]], 0.065, 0.04, 6, 7), '#5d7a30', {}, 0.8); k.add(leaf(0.4, 0.17, 0.2), '#7ba23c', { at: [0, 0.34, 0.04], rot: [0, 0.6, 0] }, 0.8);
    },
  },
  lantern: {
    look: { ground: '#3a6455', amb: '#9aa6e0', ambI: 0.95, canal: '#2b4a7a' },
    air: { colors: ['#ffcf7a', '#ffb08a', '#ffe9b8'], size: 0.05, grav: 0.12 },
    scene(k) {
      const C = ['#ff7a4a', '#ffd062', '#c98bff', '#7fd4ff', '#ff8fb0'];
      line(k, 2.1, -4.9, 22, (x, y, i) => lantern(k, x, y - 0.42 - (i % 2) * 0.16, -4.8, 0.3, C[i % 5]), '#33405e');
      line(k, 2.7, -7.6, 26, (x, y, i) => lantern(k, x, y - 0.3, -7.6, 0.24, C[(i + 2) % 5]), '#33405e');
      // paper boats with a candle in each, out on the canal
      for (let i = 0; i < 13; i++) { const x = -12 + i * 2 + Math.sin(i * 4) * 0.5, z = -7.4 - (i % 3) * 1.1; k.add(blob((p) => { p.set(p.x * 0.42, Math.min(p.y, 0.1) * 0.2 + Math.abs(p.x) * 0.12, p.z * 0.24); }, 14, 10), '#fff3d6', { at: [x, -1.28, z] }, 0.8, 0.25); k.add(ball(0.13, 0.2, 0.13, 10, 8), C[i % 5], { at: [x, -1.06, z] }, 0.5, 1.1); }
    },
    table(k) { for (const s of [-1, 1]) { lantern(k, s * 3.6, 0.2, -2.95, 0.32, s < 0 ? '#ff7a4a' : '#c98bff', 0.85); } },
    wear(k, who) {
      k.add(ring(0.4, 0.045, 28, 8).rotateX(Math.PI / 2), '#f2c53d', { at: [0, 0.03, 0] }, 0.3);
      for (const s of [-1, 1]) { k.add(tube([[s * 0.2, 0.05, 0.2], [s * 0.27, 0.32, 0.16], [s * 0.32, 0.48, 0.14]], 0.022, 0.016, 6, 6), '#f2c53d', {}, 0.3); lantern(k, s * 0.33, 0.6, 0.14, 0.13, ['#ff7a4a', '#ffd062', '#c98bff', '#7fd4ff', '#ff8fb0'][who], 0.9); }
    },
  },
  midwinter: {
    look: { sky: '#c5dcec' },
    scene(k) {
      for (const [x, z, s] of [[-3.7, -5.6, 1], [3.8, -5.7, 1.05], [-8, -5.8, 1.35], [8.2, -5.8, 1.4], [-12.6, -6, 1.3], [12.8, -6, 1.3]]) {
        k.add(cyl(0.12, 0.14, 0.5, 8), '#6a4a33', { at: [x, -0.9, z] }, 0.9);
        for (let t = 0; t < 4; t++) {
          const r = (0.95 - t * 0.21) * s, y = -0.35 + t * 0.52 * s;
          k.add(new THREE.ConeGeometry(r, 0.86 * s, 16, 2), (p) => mix('#1f6a48', '#e9f4f4', p.y > 0.2 * s ? 0.35 : 0), { at: [x, y, z] }, 0.95);
          for (let i = 0; i < 6 - t; i++) { const a = 0.5 + (i / (6 - t)) * 2.4 + t * 0.4; k.add(ball(0.085 * s), ['#d8412f', '#f2c53d', '#ffffff', '#2a6fc4'][(i + t) % 4], { at: [x + Math.cos(a) * r * 0.94, y - 0.33 * s, z + Math.sin(a) * r * 0.94] }, 0.12, 0.35); }
        }
        k.add(new THREE.OctahedronGeometry(0.2 * s), '#ffd658', { at: [x, -0.35 + 2.08 * s, z] }, 0.3, 0.8);
      }
      [[-1.9, '#d8412f', '#f2c53d', 0.7], [-1.1, '#2a6fc4', '#ffffff', 0.5], [1.4, '#1f7a56', '#f2c53d', 0.62], [2.2, '#f2c53d', '#d8412f', 0.5], [-6, '#8a4fb0', '#ffffff', 0.7], [6.2, '#d8412f', '#ffffff', 0.75]].forEach(([x, c, b, s], i) => parcel(k, [x as number, -1.05 + (s as number) * 0.4, -4.6], s as number, c as string, b as string, i * 0.7));
      line(k, 2.1, -4.9, 26, (x, y, i) => k.add(ball(0.12, 0.16, 0.12, 10, 8), ['#ff6b4a', '#ffd062', '#8fe08a', '#7fc4ff'][i % 4], { at: [x, y - 0.17, -4.85] }, 0.4, 0.8), '#2b5a44');
    },
    table(k) {
      k.add(cyl(0.3, 0.36, 0.1, 20), '#f2c12e', { at: [-3.6, -0.15, -2.95] }, 0.2); k.add(cyl(0.15, 0.16, 0.6, 14), '#fbf3dd', { at: [-3.6, 0.2, -2.95] }, 0.5); k.add(ball(0.07, 0.14, 0.07, 10, 8), '#ffc24a', { at: [-3.6, 0.62, -2.95] }, 0.5, 1.3);
      for (let i = 0; i < 6; i++) k.add(ball(0.14, 0.05, 0.08, 8, 6), '#1f7a56', { at: [-3.6 + Math.cos(i * 1.05) * 0.32, -0.06, -2.95 + Math.sin(i * 1.05) * 0.32], rot: [0, -i * 1.05, 0] }, 0.6);
      parcel(k, [3.6, 0.05, -2.95], 0.56, '#d8412f', '#f2c53d');
    },
    wear(k, who) {
      const N = 9; k.add(turned([[0.42, 0], [0.43, 0.2]], 36, 3), PARTY[(who + 1) % 5], {}, 0.8);
      for (let i = 0; i < N; i++) { const a = (i / N) * Math.PI * 2; k.add(new THREE.ConeGeometry(0.15, 0.24, 4), PARTY[(who + 1) % 5], { at: [Math.cos(a) * 0.425, 0.3, Math.sin(a) * 0.425], rot: [0, -a, 0], scale: [0.35, 1, 1] }, 0.8); }
    },
  },
};
/** Where a hat sits on each customer, and its size: heron, frog, hedgehog, badger, snail. */
export const BROW: [number, number, number, number][] = [[0, 2.4, 0.04, 0.66], [0, 1.76, 0.0, 0.7], [0, 1.52, 0.02, 0.98], [0, 2.1, 0.02, 0.86], [0, 1.72, 0.42, 0.52]];
