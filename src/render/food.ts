import * as THREE from 'three';
import { SCALE, type IngredientId } from '../core/ingredients.ts';
import { Kit, ball, blob, col, leaf, lathe, mix, tube, turned, wob } from './geo.ts';

/** Every ingredient, modelled from scratch. Long things lie along x; round things have their stalk up y. */
const G = '#3f9b35', GD = '#2f7d2c';
const ang = (p: THREE.Vector3) => Math.atan2(p.z, p.x);
const along = (g: THREE.BufferGeometry) => g.rotateZ(-Math.PI / 2);   // y-up lathe laid along +x

const MAKE: Record<IngredientId, (k: Kit) => void> = {
  tomato(k) {
    k.add(blob((p) => { const a = ang(p), rib = 1 + 0.035 * Math.cos(a * 6) * Math.max(0, p.y + 0.2), dip = p.y > 0.75 ? (p.y - 0.75) * 0.55 : 0; p.x *= 0.47 * rib; p.z *= 0.47 * rib; p.y = p.y * 0.41 - dip * 0.45; }, 26, 18), (p) => mix('#ea3a1a', '#f65f2c', p.y * 1.2 + 0.1), {}, 0.22);
    for (let i = 0; i < 6; i++) k.add(leaf(0.27, 0.06, 0.28, 0.018), G, { at: [0, 0.35, 0], rot: [0, (i * Math.PI) / 3 + 0.2, 0] }, 0.6);
    k.add(tube([[0, 0.32, 0], [0.01, 0.42, 0], [0.05, 0.49, 0.02]], 0.035, 0.03), GD, {}, 0.7);
  },
  apple(k) {
    k.add(blob((p) => { const y = p.y, r = 0.46 * (1 + 0.07 * y - 0.05 * y * y), t = Math.exp(-(1 - Math.abs(y)) * 9); p.x *= r; p.z *= r; p.y = y * 0.44 - Math.sign(y) * t * 0.15; }, 26, 20), (p) => mix('#7fc22a', '#b6dc4a', 0.5 + wob(p.x * 3, p.y * 2, p.z * 3) * 0.6), {}, 0.24);
    k.add(tube([[0, 0.24, 0], [0.02, 0.42, 0], [0.09, 0.54, 0]], 0.028, 0.036), '#6b4423', {}, 0.8);
    k.add(leaf(0.32, 0.1, 0.15), '#3c9130', { at: [0.03, 0.42, 0], rot: [0.2, -0.5, 0.25] }, 0.5);
  },
  mushroom(k) {
    k.add(turned([[0, -0.03], [0.12, -0.03], [0.3, -0.05], [0.44, -0.06], [0.47, 0.04], [0.38, 0.24], [0.2, 0.39], [0.0, 0.42]], 26), (p) => (p.y < -0.02 ? col('#b98e6c') : mix('#d8a878', '#f3dfc2', (Math.hypot(p.x, p.z) - 0.02) * 1.6)), {}, 0.6);
    for (const [a, r, s] of [[0.4, 0.2, 0.06], [2.2, 0.27, 0.05], [3.6, 0.16, 0.045], [4.9, 0.3, 0.06], [5.7, 0.12, 0.04]]) k.add(ball(s, s * 0.35, s, 8, 6), '#a87549', { at: [Math.cos(a) * r, 0.43 - r * r * 1.25, Math.sin(a) * r], rot: [Math.sin(a) * r * 1.6, 0, -Math.cos(a) * r * 1.6] }, 0.7);
    k.add(turned([[0.0, -0.4], [0.17, -0.38], [0.16, -0.2], [0.13, -0.03]], 16, 10), '#f2e3cc', {}, 0.7);
  },
  lemon(k) {
    k.add(blob((p) => { const x = p.x, t = Math.max(0, Math.abs(x) - 0.82) * 1.0; const n = 1 + wob(p.x * 7, p.y * 7, p.z * 7) * 0.012; p.y *= 0.37 * n; p.z *= 0.37 * n; p.x = x * 0.47 + Math.sign(x) * t * 0.5; }, 24, 18), (p) => mix('#f7cf1f', '#ffe45c', p.y * 1.5 + 0.4), {}, 0.38);
    k.add(ball(0.045, 0.04, 0.045, 8, 6), '#7d9a2c', { at: [-0.55, 0, 0] }, 0.7);
  },
  peas(k) {
    k.add(blob((p) => { const x = p.x, w = Math.pow(Math.max(0, 1 - x * x), 0.42); const up = p.y > 0 ? 0.35 : 1; p.set(x * 0.64, p.y * 0.2 * up * w + x * x * 0.07 - 0.02, p.z * 0.2 * w); }, 24, 12), '#46b52c', {}, 0.4);
    for (let i = -2; i <= 2; i++) k.add(ball(0.125 - Math.abs(i) * 0.012, undefined, undefined, 14, 10), '#9adf4e', { at: [i * 0.205, 0.06 + i * i * 0.008, 0] }, 0.25);
    k.add(tube([[0.6, 0.05, 0], [0.7, 0.1, 0], [0.77, 0.17, 0]], 0.022, 0.03, 6, 6), GD, {}, 0.7);
  },
  potato(k) {
    k.add(blob((p) => { const n = 1 + wob(p.x * 1.1, p.y * 1.3, p.z) * 0.09; p.set(p.x * 0.54 * n, p.y * 0.37 * n, p.z * 0.4 * n); }, 26, 18), (p) => mix('#c08a4e', '#e0b072', 0.55 + wob(p.x * 4, p.y * 4, p.z * 5) * 0.5), {}, 0.75);
    for (const [x, y, z] of [[0.2, 0.31, 0.12], [-0.22, 0.3, 0.1], [0.02, 0.34, -0.12], [0.38, 0.15, 0.2], [-0.3, 0.12, 0.3], [0.05, 0.16, 0.38]]) k.add(ball(0.035, 0.02, 0.022, 8, 6), '#7a4f27', { at: [x, y, z] }, 0.9);
  },
  carrot(k) {
    k.add(along(blob((p) => { const y = p.y, t = (y + 1) / 2, r = (0.09 + 0.2 * Math.pow(t, 0.8)) * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(y), 6))) * (1 + 0.035 * Math.sin(y * 26)); const q = Math.hypot(p.x, p.z) || 1; p.x = (p.x / q) * r * Math.min(1, q * 3); p.z = (p.z / q) * r * Math.min(1, q * 3); p.y = y * 0.58; }, 18, 30)), (p) => (Math.sin(p.x * 47) > 0.86 ? col('#e06a12') : mix('#ff8b1f', '#f7731a', p.y * 2)), { at: [-0.04, 0, 0] }, 0.45);
    for (let i = 0; i < 6; i++) k.add(tube([[0.5, 0, 0], [0.66, 0.05 + 0.03 * Math.sin(i * 2), Math.sin(i * 1.05) * 0.07], [0.86, 0.12 * Math.cos(i * 1.7) + 0.06, Math.sin(i * 1.05) * 0.2]], 0.024, 0.045, 6, 6), i % 2 ? '#43a536' : '#5bbd3f', {}, 0.6);
  },
  beetroot(k) {
    k.add(turned([[0.0, -0.62], [0.02, -0.5], [0.09, -0.38], [0.3, -0.22], [0.42, 0.0], [0.38, 0.2], [0.2, 0.34], [0.06, 0.37], [0, 0.37]], 24), (p) => mix('#7d1246', '#b3215f', p.y + 0.55), { at: [0, 0.02, 0] }, 0.4);
    for (let i = 0; i < 5; i++) { const a = i * 1.26; k.add(tube([[0, 0.34, 0], [Math.cos(a) * 0.08, 0.5, Math.sin(a) * 0.08], [Math.cos(a) * 0.2, 0.66, Math.sin(a) * 0.2]], 0.035, 0.022, 6, 6), '#e0417f', {}, 0.5); }
    for (let i = 0; i < 3; i++) { const a = i * 2.1 + 0.4; k.add(leaf(0.24, 0.09, 0.1), '#4a9a35', { at: [Math.cos(a) * 0.13, 0.58, Math.sin(a) * 0.13], rot: [0, -a, 0.6] }, 0.5); }
  },
  egg(k) {
    k.add(blob((p) => { const t = 1 - p.x * 0.16; p.set(p.x * 0.45, p.y * 0.35 * t, p.z * 0.35 * t); }, 24, 18), (p) => mix('#f3d9b4', '#fff6e6', p.y * 1.6 + 0.45), {}, 0.4);
  },
  onion(k) {
    k.add(blob((p) => { const y = p.y, r = 0.46 * (1 + 0.012 * Math.cos(ang(p) * 14)), tip = y > 0.72 ? (y - 0.72) * 0.95 : 0; const s = y > 0.72 ? 1 - (y - 0.72) * 1.7 : 1; p.set(p.x * r * s, y * 0.38 + tip * 0.7, p.z * r * s); }, 28, 20), (p) => { const s = Math.cos(ang(p) * 14); return mix(p.y > 0.3 ? '#f2cf86' : '#cf8a34', '#f6c76a', 0.55 + s * 0.4); }, {}, 0.3);
    for (let i = 0; i < 3; i++) k.add(tube([[0, 0.44, 0], [0.01, 0.55, 0.01], [Math.cos(i * 2.1) * 0.09, 0.66, Math.sin(i * 2.1) * 0.09]], 0.04, 0.012, 5, 6), '#f0d394', {}, 0.8);
    for (let i = 0; i < 6; i++) k.add(tube([[0, -0.36, 0], [Math.cos(i) * 0.07, -0.43, Math.sin(i) * 0.07]], 0.015, 0.006, 3, 5), '#efe0b5', {}, 0.9);
  },
  turnip(k) {
    k.add(turned([[0.0, -0.62], [0.02, -0.5], [0.1, -0.36], [0.34, -0.2], [0.47, 0.03], [0.4, 0.22], [0.2, 0.32], [0, 0.32]], 26), (p) => mix('#fbf6ea', '#b04a9f', (p.y - 0.06 + wob(p.x * 4, 0, p.z * 4) * 0.05) * 9), {}, 0.38);
    for (let i = 0; i < 6; i++) { const a = i * 1.05; k.add(tube([[Math.cos(a) * 0.05, 0.28, Math.sin(a) * 0.05], [Math.cos(a) * 0.1, 0.46, Math.sin(a) * 0.1], [Math.cos(a) * 0.17, 0.56, Math.sin(a) * 0.17]], 0.036, 0.03, 5, 6), '#a7d45e', {}, 0.6); }
  },
  pear(k) {
    k.add(along(turned([[0.0, -0.52], [0.22, -0.5], [0.39, -0.3], [0.38, -0.08], [0.25, 0.14], [0.2, 0.32], [0.13, 0.44], [0, 0.46]], 24)), (p) => (wob(p.x * 15, p.y * 15, p.z * 15) > 0.62 ? col('#a58f3a') : mix('#c9cf3c', '#e8d65a', 0.4 + p.y * 1.4)), {}, 0.42);
    k.add(tube([[0.43, 0, 0], [0.55, 0.02, 0], [0.64, 0.08, 0]], 0.026, 0.034, 5, 6), '#6b4423', {}, 0.8);
    k.add(leaf(0.24, 0.08, 0.1), '#4d9a35', { at: [0.5, 0.03, 0], rot: [0.3, 1.0, 0.3] }, 0.5);
  },
  aubergine(k) {
    k.add(along(turned([[0.0, -0.64], [0.2, -0.6], [0.32, -0.4], [0.31, -0.18], [0.24, 0.08], [0.2, 0.3], [0.15, 0.44], [0, 0.47]], 24)), (p) => mix('#4a1f66', '#7a3b9c', p.y * 1.6 + 0.35), {}, 0.12);
    for (let i = 0; i < 5; i++) { const a = i * 1.257; k.add(leaf(0.26, 0.09, 0.12, 0.02), G, { at: [0.47, Math.cos(a) * 0.1, Math.sin(a) * 0.1], rot: [a, 0, 0], scale: [-1, 1, 1] }, 0.6); }
    k.add(ball(0.13, 0.17, 0.17, 12, 10), G, { at: [0.43, 0, 0] }, 0.6);
    k.add(tube([[0.5, 0, 0], [0.64, 0.02, 0], [0.74, 0.08, 0]], 0.05, 0.06, 5, 8), GD, {}, 0.7);
  },
  garlic(k) {
    k.add(blob((p) => { const a = ang(p), y = p.y, c = 1 + 0.1 * Math.abs(Math.cos(a * 3)) * (1 - Math.abs(y)); const s = y > 0.5 ? 1 - (y - 0.5) * 1.55 : 1; p.set(p.x * 0.38 * c * s, y * 0.32 + (y > 0.6 ? (y - 0.6) * 0.65 : 0), p.z * 0.38 * c * s); }, 36, 20), (p) => { const s = Math.abs(Math.sin(ang(p) * 3)); return mix('#c98fc0', '#fffaf0', 0.15 + s * 2.2); }, {}, 0.5);
    k.add(tube([[0, 0.46, 0], [0.01, 0.6, 0], [0.05, 0.68, 0]], 0.065, 0.05, 6, 8), '#eadfc4', {}, 0.8);
  },
  plum(k) {
    k.add(blob((p) => { const crease = p.y > 0 && Math.abs(p.z) < 0.3 ? (0.3 - Math.abs(p.z)) * 0.16 * p.y : 0; p.set(p.x * 0.45, p.y * 0.36 - crease, p.z * 0.37); }, 26, 20), (p) => mix('#51258c', '#8a55c7', p.y * 1.7 + 0.25 + wob(p.x * 3, p.y * 3, p.z * 3) * 0.2), {}, 0.32);
    k.add(tube([[0.38, 0.05, 0], [0.5, 0.1, 0], [0.56, 0.17, 0]], 0.022, 0.028, 5, 6), '#7b5a2c', {}, 0.8);
    k.add(leaf(0.24, 0.085, 0.12), '#66b03c', { at: [0.42, 0.08, 0], rot: [0.2, 0.8, 0.35] }, 0.5);
  },
  pepper(k) {
    k.add(blob((p) => { const a = ang(p), y = p.y, lobe = 0.86 + 0.16 * Math.abs(Math.cos(a * 1.5 + 0.4)), r = 0.46 * lobe * (1 - 0.13 * (0.5 - y * 0.5)); const q = 1 / Math.pow(Math.pow(Math.hypot(p.x, p.z), 4) + Math.pow(Math.abs(y), 4), 0.25); p.set(p.x * q * r, y * q * 0.53 - (y > 0.8 ? (y - 0.8) * 0.6 : 0), p.z * q * r); }, 30, 20), (p) => mix('#8f0c1c', '#cf1626', 0.35 + Math.hypot(p.x, p.z) * 1.3 + p.y * 0.2), {}, 0.14);
    k.add(ball(0.17, 0.06, 0.17, 14, 8), G, { at: [0, 0.45, 0] }, 0.5);
    k.add(tube([[0, 0.45, 0], [0.02, 0.6, 0], [0.1, 0.73, 0.02]], 0.055, 0.07, 6, 8), GD, {}, 0.6);
  },
  sweetcorn(k) {
    const kern = (x: number, a: number) => { const row = x * 13.5, r = Math.floor(row), u = row - r, v = ((a / (Math.PI * 2)) * 11 + (r % 2) * 0.5 + 20) % 1; return Math.pow(Math.sin(Math.PI * u), 0.55) * Math.pow(Math.sin(Math.PI * v), 0.55); };
    k.add(blob((p) => { const x = p.x, a = Math.atan2(p.z, p.y), w = Math.pow(Math.max(0, 1 - Math.pow(Math.abs(x), 3.2)), 0.5), R = 0.235 * w * (0.86 + 0.18 * kern(x * 0.6 + 2, a)); p.set(x * 0.6 - 0.05, Math.cos(a) * R * (Math.hypot(p.y, p.z) > 1e-4 ? 1 : 0), Math.sin(a) * R * (Math.hypot(p.y, p.z) > 1e-4 ? 1 : 0)); }, 56, 48), (p) => mix('#d9940c', '#ffd83a', kern(p.x + 0.05 + 2, Math.atan2(p.z, p.y)) * 1.3), {}, 0.32);
    for (let i = 0; i < 5; i++) { const a = i * 1.257 + 0.5; k.add(leaf(0.62, 0.17, -0.12, 0.02), i % 2 ? '#7cc14b' : '#5aa93a', { at: [0.62, Math.cos(a) * 0.1, Math.sin(a) * 0.1], rot: [a, 0, 0], scale: [-1, 1, 1] }, 0.6); }
    k.add(ball(0.12, 0.12, 0.12, 10, 8), '#a9cf6c', { at: [0.58, 0, 0] }, 0.7);
  },
  radish(k) {
    k.add(turned([[0.0, -0.66], [0.015, -0.5], [0.05, -0.36], [0.24, -0.22], [0.34, 0.0], [0.28, 0.2], [0.12, 0.29], [0, 0.29]], 22), (p) => mix('#ffffff', '#f0386f', (p.y + 0.2) * 7), { at: [0, 0.04, 0] }, 0.25);
    for (let i = 0; i < 4; i++) { const a = i * 1.57 + 0.3; k.add(leaf(0.36, 0.13, 0.15), i % 2 ? '#4fae3c' : '#6cc24a', { at: [0, 0.3, 0], rot: [0, -a, 0.85] }, 0.5); }
  },
  broccoli(k) {
    k.add(tube([[0, -0.5, 0], [0, -0.25, 0], [0, 0.05, 0]], 0.15, 0.2, 6, 10), '#a5cf6c', {}, 0.6);
    const pts: [number, number, number, number][] = [[0, 0.24, 0, 0.27], [0.27, 0.12, 0.05, 0.21], [-0.26, 0.13, 0.08, 0.21], [0.06, 0.1, 0.28, 0.21], [-0.05, 0.12, -0.27, 0.21], [0.2, 0.05, -0.22, 0.17], [-0.2, 0.05, -0.2, 0.17], [0.22, 0.03, 0.25, 0.17], [-0.2, 0.03, 0.26, 0.17]];
    for (const [x, y, z, r] of pts) k.add(blob((p) => { const n = 1 + 0.13 * Math.sin(p.x * 11) * Math.sin(p.y * 11 + 1) * Math.sin(p.z * 11 + 2) + 0.05 * wob(p.x * 6, p.y * 6, p.z * 6); p.multiplyScalar(r * n); }, 18, 14), (p) => mix('#14572f', '#2f8f45', p.length() * 14 - r * 14 + 0.5 + p.y), { at: [x, y, z] }, 0.85);
  },
  leek(k) {
    k.add(along(lathe([[0.0, -0.66], [0.15, -0.64], [0.17, -0.55], [0.145, -0.3], [0.15, 0.2], [0.17, 0.42], [0.1, 0.5]], 18)), (p) => (Math.sin(ang(new THREE.Vector3(p.y, 0, p.z)) * 9) > 0.75 ? mix('#e6ecd0', '#4f9a62', (p.x + 0.12) * 2.6) : mix('#fffdf0', '#6fb57c', (p.x + 0.12) * 2.6)), {}, 0.4);
    for (let i = 0; i < 6; i++) { const a = i * 1.05; k.add(leaf(0.46, 0.13, 0.05, 0.022), i % 2 ? '#2b7a57' : '#4b9a6c', { at: [0.36, Math.cos(a) * 0.09, Math.sin(a) * 0.09], rot: [a, 0, 0.12] }, 0.5); }
    for (let i = 0; i < 9; i++) k.add(tube([[-0.64, Math.cos(i * 0.7) * 0.08, Math.sin(i * 0.7) * 0.08], [-0.78, Math.cos(i * 0.7) * 0.15, Math.sin(i * 0.7) * 0.15]], 0.014, 0.006, 3, 4), '#ead9ac', {}, 0.9);
  },
  lime(k) {
    k.add(blob((p) => { const x = p.x, t = Math.max(0, Math.abs(x) - 0.88) * 0.9, n = 1 + wob(p.x * 8, p.y * 8, p.z * 8) * 0.012; p.set(x * 0.42 + Math.sign(x) * t * 0.5, p.y * 0.36 * n, p.z * 0.36 * n); }, 24, 18), (p) => mix('#3fa81c', '#7ddb2e', p.y * 1.6 + 0.45), {}, 0.3);
    k.add(ball(0.04, 0.05, 0.05, 8, 6), '#c7d67a', { at: [-0.44, 0, 0] }, 0.7);
  },
  parsnip(k) {
    k.add(along(blob((p) => { const y = p.y, t = (y + 1) / 2, r = (0.05 + 0.26 * Math.pow(t, 1.3)) * Math.sqrt(Math.max(0, 1 - Math.pow(Math.abs(y), 7))) * (1 + 0.03 * Math.sin(y * 22)); const q = Math.hypot(p.x, p.z) || 1; p.x = (p.x / q) * r * Math.min(1, q * 3); p.z = (p.z / q) * r * Math.min(1, q * 3); p.y = y * 0.62; }, 18, 30)), (p) => (Math.sin(p.x * 40) > 0.88 ? col('#c79f5b') : mix('#ecd39a', '#fff0c9', p.y * 2 + 0.45)), { at: [-0.04, 0, 0] }, 0.6);
    for (let i = 0; i < 5; i++) { const a = i * 1.257; k.add(tube([[0.52, Math.cos(a) * 0.05, Math.sin(a) * 0.05], [0.66, Math.cos(a) * 0.08, Math.sin(a) * 0.08]], 0.035, 0.03, 4, 6), '#8fbf52', {}, 0.6); }
  },
  sprout(k) {
    k.add(ball(0.33, 0.33, 0.33, 18, 14), '#a8d158', {}, 0.5);
    for (let l = 0; l < 3; l++) for (let i = 0; i < 5; i++) { const a = i * 1.257 + l * 0.6, th = 0.35 + l * 0.55; k.add(blob((p) => { p.set(p.x * 0.2, p.y * 0.05 + 0.33 - (p.x * p.x + p.z * p.z) * 0.07, p.z * 0.23); }, 12, 8), (p) => (Math.abs(p.z) < 0.02 ? col('#dff0a8') : mix('#6fb23a', '#94cc4c', 0.5 - l * 0.3 + p.x)), { rot: [Math.sin(a) * th, 0, -Math.cos(a) * th] }, 0.45); }
    k.add(ball(0.09, 0.08, 0.09, 10, 6), '#e9efc4', { at: [0, -0.35, 0] }, 0.7);
  },
  pumpkin(k) {
    k.add(blob((p) => { const a = ang(p), y = p.y, rib = 0.9 + 0.13 * Math.pow(Math.abs(Math.cos(a * 4)), 0.7), t = Math.exp(-(1 - Math.abs(y)) * 7); p.set(p.x * 0.53 * rib, y * 0.4 - Math.sign(y) * t * 0.13, p.z * 0.53 * rib); }, 48, 18), (p) => mix('#d9600f', '#ff9a2b', Math.pow(Math.abs(Math.cos(ang(p) * 4)), 0.8)), {}, 0.38);
    k.add(tube([[0, 0.24, 0], [0.01, 0.42, 0], [0.1, 0.56, 0.02]], 0.085, 0.06, 6, 7), '#6f8b34', {}, 0.8);
    k.add(tube([[0.02, 0.36, 0], [0.2, 0.42, 0.12], [0.3, 0.32, 0.22], [0.26, 0.4, 0.3]], 0.02, 0.012, 10, 5), '#4c9a38', {}, 0.7);
  },
};

const cache = new Map<IngredientId, THREE.BufferGeometry>();
/** Food shapes are shared by every scene, so nobody may free them. */
export const isFood = (g: THREE.BufferGeometry): boolean => { for (const c of cache.values()) if (c === g) return true; return false; };
export function foodGeo(id: IngredientId): THREE.BufferGeometry {
  let g = cache.get(id);
  if (!g) { const k = new Kit(); MAKE[id](k); g = k.build(SCALE); cache.set(id, g); }
  return g;
}
