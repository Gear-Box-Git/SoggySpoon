import * as THREE from 'three';
import { EXTRAS } from '../core/economy.ts';
import { ANIMALS, hat, mole, type Animal, type HatId } from './animals.ts';
import { foodGeo, isFood } from './food.ts';
import { Kit, ball, box, cyl, mix, ring, tube, turned } from './geo.ts';
import { painted, waterU } from './materials.ts';
import { Puffs } from './puffs.ts';
import { rosetteRow } from './rosette.ts';
import { LOOKS, backdrop, flower, plainMat } from './stage.ts';

export interface Wear { hat: string; flag: string; paint: string; }
export function cabinColour(refits: number, paint: string): string { const e = EXTRAS.find((x) => x.id === paint); return e?.a ?? (refits > 0 ? '#1f7a56' : '#8b9c90'); }

/** Paints a small picture for the sign or flag. */
/**
 * A painted picture as plain bytes. On an Android emulator the whole picture stayed blank when the game opened on a painted
 * boat, whose sign was then handed to WebGL as a canvas. Plain bytes take the same simple route on every device.
 */
function sheet(w: number, h: number, draw: (c: CanvasRenderingContext2D) => void): THREE.DataTexture {
  const e = document.createElement('canvas'); e.width = w; e.height = h; const c = e.getContext('2d', { willReadFrequently: true })!; draw(c);
  const from = c.getImageData(0, 0, w, h).data, to = new Uint8Array(from.length), row = w * 4;
  for (let y = 0; y < h; y++) to.set(from.subarray(y * row, (y + 1) * row), (h - 1 - y) * row);   // WebGL counts rows from the bottom
  const t = new THREE.DataTexture(to, w, h); t.colorSpace = THREE.SRGBColorSpace; t.anisotropy = 4;
  t.magFilter = THREE.LinearFilter; t.minFilter = THREE.LinearMipmapLinearFilter; t.generateMipmaps = true; t.needsUpdate = true; return t;
}
export function drawFlag(c: CanvasRenderingContext2D, id: string, w: number, h: number): void {
  const e = EXTRAS.find((x) => x.id === id); if (!e) return;
  c.fillStyle = e.a!; c.fillRect(0, 0, w, h); c.fillStyle = c.strokeStyle = e.b!; c.save(); c.translate(w / 2, h / 2); const s = h / 100; c.scale(s, s); c.lineCap = 'round'; c.lineJoin = 'round';
  switch (id) {
    case 'flag-spoon': for (const k of [-1, 1]) { c.save(); c.rotate(k * 0.75); c.beginPath(); c.ellipse(0, -24, 11, 15, 0, 0, 7); c.fill(); c.fillRect(-3, -14, 6, 48); c.restore(); } break;
    case 'flag-fish': c.beginPath(); c.ellipse(-6, 0, 36, 20, 0, 0, 7); c.fill(); c.beginPath(); c.moveTo(22, 0); c.lineTo(48, -20); c.lineTo(48, 20); c.fill(); c.fillStyle = e.a!; c.beginPath(); c.arc(-24, -5, 4, 0, 7); c.fill(); break;
    case 'flag-star': c.beginPath(); for (let i = 0; i < 10; i++) { const a = -Math.PI / 2 + (i * Math.PI) / 5, r = i % 2 ? 15 : 36; c.lineTo(Math.cos(a) * r, Math.sin(a) * r); } c.fill(); break;
    case 'flag-moon': c.beginPath(); c.arc(0, 0, 32, 0, 7); c.fill(); c.fillStyle = e.a!; c.beginPath(); c.arc(14, -8, 27, 0, 7); c.fill(); break;
    case 'flag-heart': c.beginPath(); c.moveTo(0, 32); c.bezierCurveTo(-54, -6, -26, -44, 0, -16); c.bezierCurveTo(26, -44, 54, -6, 0, 32); c.fill(); break;
    case 'flag-carrot': c.rotate(0.6); c.beginPath(); c.moveTo(0, 40); c.quadraticCurveTo(-22, -4, -13, -14); c.quadraticCurveTo(0, -22, 13, -14); c.quadraticCurveTo(22, -4, 0, 40); c.fill(); c.strokeStyle = '#3f8f35'; c.lineWidth = 7; for (const k of [-10, 0, 10]) { c.beginPath(); c.moveTo(0, -18); c.lineTo(k * 1.3, -40); c.stroke(); } break;
  }
  c.restore();
}
/** Boat outline seen from above: round stern on the left, pointed bow on the right. */
function outline(grow: number): THREE.Shape {
  const s = new THREE.Shape(), w = 1.75 + grow, l = -7 - grow;
  s.moveTo(l + 0.9, -w); s.lineTo(4.8, -w); s.quadraticCurveTo(7.4, -w * 0.8, 8.6 + grow * 1.5, 0); s.quadraticCurveTo(7.4, w * 0.8, 4.8, w); s.lineTo(l + 0.9, w); s.quadraticCurveTo(l, w, l, 0); s.quadraticCurveTo(l, -w, l + 0.9, -w);
  return s;
}
const slab = (grow: number, h: number, y: number) => { const g = new THREE.ExtrudeGeometry(outline(grow), { depth: h, bevelEnabled: true, bevelSize: 0.04, bevelThickness: 0.04, bevelSegments: 1, curveSegments: 10 }); g.rotateX(-Math.PI / 2); g.translate(0, y, 0); return g; };

export class BoatScene {
  scene = new THREE.Scene(); cam = new THREE.PerspectiveCamera(24, 1, 1, 140);
  private boat = new THREE.Group(); private dabs?: Animal; private queue: { a: Animal; x: number; seed: number }[] = [];
  private flagM?: THREE.Mesh; private smoke = 0; private snow = 0; private puffs = new Puffs(); private time = 0; private bunt: THREE.Mesh[] = [];
  private bd: ReturnType<typeof backdrop>; calm = false; private pan = 0; private panTo = 0; private wide = 1; cheer = 0;
  refits = 0;
  constructor(stop: number, refits: number, wear: Wear, env: THREE.Texture) {
    const L = LOOKS[stop]; this.scene.background = new THREE.Color(L.sky); this.scene.environment = env; waterU.uNight.value = L.night; waterU.uLight.value.w = 0; waterU.uWater.value.set(0, 1, 0, -99);
    this.scene.fog = new THREE.Fog(L.sky, 38, 75);
    const amb = new THREE.HemisphereLight(L.amb, L.ambG, L.ambI * 1.05), sun = new THREE.DirectionalLight(L.sun, L.sunI * 1.05);
    sun.position.set(-7, 13, 12); sun.castShadow = true; sun.shadow.mapSize.set(1024, 1024); const c = sun.shadow.camera; c.left = -11; c.right = 11; c.top = 9; c.bottom = -7; c.near = 2; c.far = 40; sun.shadow.bias = -0.0008; sun.shadow.normalBias = 0.04; sun.shadow.radius = 4; sun.shadow.intensity = 0.6;
    this.scene.add(amb, sun);
    this.bd = backdrop(stop); this.bd.group.position.set(0, 1.4, -1.9); this.scene.add(this.bd.group);
    // canal, towpath and verge
    const k = new Kit();
    k.add(new THREE.PlaneGeometry(90, 12).rotateX(-Math.PI / 2), L.canal, { at: [0, 0, 0] }, 0.1);
    k.add(box(90, 0.9, 3.4, 0.1), mix(stop === 5 ? '#f2f5f7' : '#dcc39a', L.ground, 0.12).getStyle(), { at: [0, -0.1, 4.5] }, 0.9);
    for (let i = 0; i < 30; i++) k.add(box(1.5, 0.22, 0.5, 0.06), i % 2 ? '#e9dcc2' : '#dfd0b2', { at: [-22 + i * 1.55, 0.33, 2.95] }, 0.8);
    k.add(box(90, 1, 14, 0.2), L.ground, { at: [0, -0.12, 13] }, 0.95);
    if (stop !== 5 && stop !== 4) for (let i = 0; i < 26; i++) flower(k, -11 + ((i * 3.77) % 22), 0.55, 6.6 + ((i * 1.31) % 5), 0.13, ['#e0503a', '#fff6e8', '#f3a0b5', '#f2c53d'][i % 4]);
    // the near verge: tussocks, stones and a mooring post, so tall screens have something to look at
    if (stop !== 4) for (let i = 0; i < 34; i++) { const x = -9 + ((i * 5.17) % 18), z = 6.7 + ((i * 2.39) % 8.5), c = stop === 5 ? '#ffffff' : L.leaf[i % 3]; for (let j = 0; j < 4; j++) k.add(new THREE.ConeGeometry(0.07, 0.42 + (j % 2) * 0.16, 5), c, { at: [x + (j - 1.5) * 0.12, 0.52, z + (j % 2) * 0.1], rot: [0, 0, (1.5 - j) * 0.28] }, 0.9); }
    for (const [x, z, r] of [[-4.4, 8.6, 0.42], [-3.7, 8.9, 0.28], [4.9, 9.6, 0.5], [2.4, 11.6, 0.34], [-1.6, 12.4, 0.4]]) k.add(ball(r, r * 0.62, r * 0.8, 14, 10), stop === 5 ? '#eef4f8' : '#b9b3a6', { at: [x, 0.42, z] }, 0.95);
    for (const x of [-6.6, 5.4]) { k.add(cyl(0.17, 0.2, 0.8, 14), '#3a3f45', { at: [x, 0.7, 3.4] }, 0.5); k.add(ball(0.22, 0.12, 0.22, 14, 8), '#f4f0e4', { at: [x, 1.12, 3.4] }, 0.5); k.add(ring(0.24, 0.05, 20, 8).rotateX(Math.PI / 2), '#e6d5ae', { at: [x, 0.62, 3.4] }, 0.9); }
    const m = new THREE.Mesh(k.build(), plainMat()); m.receiveShadow = true; this.scene.add(m);
    this.scene.add(this.boat, this.puffs.mesh);
    this.build(refits, wear);
  }
  private prizes: string[] = [];
  /** Pin the festival rosettes won along the front of the counter. */
  pin(won: string[]): void { this.prizes = won; if (won.length) { const m = rosetteRow(won); m.position.set(1.2, 1.79, 1.33); this.boat.add(m); } }
  /** Rebuild the boat with this many refits done. */
  build(refits: number, wear: Wear): void {
    this.refits = refits; this.boat.clear(); this.bunt = []; this.pin(this.prizes);
    const has = (n: number) => refits >= n, k = new Kit(), glow = has(2) ? 0.75 : 0;
    const paint = EXTRAS.find((e) => e.id === wear.paint), cab = cabinColour(refits, wear.paint), trim = has(1) ? (paint?.b ?? '#d2261b') : '#8f7269', roof = has(1) ? (paint ? mix(paint.b!, '#fff3d0', 0.25).getStyle() : '#f0c23f') : '#cfc9b4';
    const hull = has(1) ? '#15243c' : '#34424a', post = has(1) ? '#f0c23f' : '#c9bfa6';
    k.add(slab(0, 1.5, -0.35), hull, {}, 0.35); k.add(slab(0.09, 0.26, 1.12), trim, {}, 0.3); k.add(slab(-0.25, 0.1, 1.32), has(1) ? '#b9763f' : '#7d7368', {}, 0.7);
    // cabin, built in two halves around the hatch
    const W0 = -5.4, W1 = 4.4, H0 = -0.4, H1 = 2.8, y = 2.5;
    k.add(box(H0 - W0, 2.35, 2.5, 0.06), cab, { at: [(W0 + H0) / 2, y, 0] }, 0.35); k.add(box(W1 - H1, 2.35, 2.5, 0.06), cab, { at: [(W1 + H1) / 2, y, 0] }, 0.35);
    k.add(box(H1 - H0 + 0.1, 0.85, 2.5, 0.04), cab, { at: [(H0 + H1) / 2, 1.72, 0] }, 0.35); k.add(box(H1 - H0 + 0.1, 1.7, 0.2), has(2) ? '#6b4a34' : '#3a3330', { at: [(H0 + H1) / 2, 2.8, -1.1] }, 0.9);
    const lite = mix(cab, '#ffffff', has(1) ? 0.045 : 0.12).getStyle();
    k.add(box(4.35, 1.7, 0.08, 0.05), lite, { at: [-2.9, 2.5, 1.25] }, 0.35); k.add(box(1.3, 1.7, 0.08, 0.05), lite, { at: [3.6, 2.5, 1.25] }, 0.35);
    k.add(box(W1 - W0 + 0.7, 0.24, 3.1, 0.09), roof, { at: [(W0 + W1) / 2, 3.78, 0] }, 0.3);
    for (const x of [H0, H1]) k.add(box(0.18, 1.75, 0.18, 0.05), post, { at: [x, 2.85, 1.25] }, 0.4);
    k.add(box(H1 - H0 + 0.5, 0.16, 0.9, 0.05), '#b9763f', { at: [(H0 + H1) / 2, 2.14, 1.5] }, 0.55);
    for (const x of [-4.45, 3.6]) { k.add(ring(0.47, 0.09, 36, 10), has(1) ? '#e3ab2c' : '#a98c4a', { at: [x, 2.55, 1.3] }, 0.15); k.add(cyl(0.43, 0.43, 0.05, 28).rotateX(Math.PI / 2), has(2) ? '#ffe9b8' : '#5d7280', { at: [x, 2.55, 1.3] }, 0.12, glow); }
    if (!has(1)) { // the leaky first day
      for (const [x, yy, r] of [[-3.7, 3.05, 0.28], [-2.0, 2.0, 0.34], [3.9, 1.95, 0.25], [-1.1, 3.1, 0.17]]) k.add(ball(r, r * 0.42, 0.03, 16, 8), '#8f4a2a', { at: [x, yy, 1.3] }, 0.95);
      for (const [x, yy, a, w] of [[-2.5, 2.7, 0.12, 1.5], [-2.45, 2.42, -0.06, 1.35], [3.3, 3.1, -0.2, 0.9]]) k.add(box(w, 0.26, 0.09, 0.03), '#b98a55', { at: [x, yy, 1.35], rot: [0, 0, a] }, 0.9);
      k.add(box(0.9, 0.7, 0.08, 0.02), '#9a8f80', { at: [1.4, 3.93, 0.3], rot: [Math.PI / 2, 0, 0.3] }, 0.9);
      k.add(turned([[0.22, 0], [0.3, 0.4], [0.28, 0.4], [0.2, 0.05]], 16), '#8d99a0', { at: [5.5, 1.42, 0.6] }, 0.3);
    }
    if (has(2)) { for (let i = 0; i < 8; i++) { const x = W0 + 0.35 + i * 1.32; if (has(3) && x > H0 - 0.6 && x < H1 + 0.6) continue; k.add(cyl(0.015, 0.015, 0.2, 5), '#2a2420', { at: [x, 3.6, 1.42] }, 0.6); k.add(ball(0.13, 0.16, 0.13, 14, 10), '#ffdf9a', { at: [x, 3.42, 1.42] }, 0.3, 1); } for (const x of [H0 + 0.5, H1 - 0.5]) k.add(ball(0.13, 0.17, 0.13, 14, 10), '#ffe6ac', { at: [x, 3.3, 0.9] }, 0.3, 1.1); }
    if (has(3)) {
      const n = 9, w = (H1 - H0 + 0.7) / n; for (let i = 0; i < n; i++) { const x = H0 - 0.35 + w * (i + 0.5), c = i % 2 ? '#fbf8ef' : trim; k.add(box(w * 0.99, 0.07, 1.05, 0.03), c, { at: [x, 3.6, 1.72], rot: [0.42, 0, 0] }, 0.8); k.add(cyl(w / 2, w / 2, 0.06, 18).rotateX(Math.PI / 2), c, { at: [x, 3.36, 2.2] }, 0.8); }
      const bx = W1 + 0.1, by = 0.38; k.add(box(0.08, 0.08, 0.5, 0.02), '#e3ab2c', { at: [bx, 3.1 + by, 1.45] }, 0.2); k.add(turned([[0.26, 0], [0.24, 0.05], [0.16, 0.22], [0.1, 0.33], [0, 0.35]], 20), '#f0b92e', { at: [bx, 2.72 + by, 1.65] }, 0.12); k.add(ball(0.06), '#c98f1c', { at: [bx, 2.68 + by, 1.65] }, 0.2); k.add(tube([[bx, 2.68 + by, 1.65], [bx + 0.02, 2.4 + by, 1.68]], 0.02, 0.03, 4, 6), '#fbf0d5', {}, 0.8);
    }
    if (has(4)) {
      for (const x of [-5.6, -3.2, -0.8, 1.6, 4]) { k.add(tube([[x, 1.25, 1.85], [x, 0.9, 1.98]], 0.03, 0.03, 3, 6), '#e6d5ae', {}, 0.9); k.add(ball(0.21, 0.4, 0.2, 16, 14), (p) => (Math.sin(p.y * 38) > 0 ? '#e8d6ab' : '#c9b27f'), { at: [x, 0.56, 1.98] }, 0.95); }
      k.add(turned([[0.3, 0], [0.42, 0.12], [0.44, 0.34], [0.26, 0.62], [0.3, 0.74], [0.24, 0.74]], 24), '#d92c1e', { at: [1.5, 3.9, 0.3] }, 0.14); k.add(tube([[1.88, 4.1, 0.3], [2.15, 4.3, 0.3], [2.25, 4.52, 0.3]], 0.09, 0.06, 6, 8), '#d92c1e', {}, 0.14); k.add(tube([[1.12, 4.5, 0.3], [0.82, 4.45, 0.3], [0.9, 4.05, 0.3], [1.1, 4.0, 0.3]], 0.045, 0.045, 10, 8), '#f0c23f', {}, 0.2);
      k.add(box(1.2, 0.5, 0.85, 0.04), '#b9763f', { at: [3.35, 4.15, 0.2] }, 0.85); for (let i = 0; i < 2; i++) k.add(box(1.24, 0.05, 0.02), '#8a5529', { at: [3.35, 4.05 + i * 0.18, 0.64] }, 0.9);
    }
    k.add(cyl(0.2, 0.22, has(5) ? 1.15 : 0.55, 16), has(5) ? '#1b1f26' : '#5a5f61', { at: [4.05 - (has(4) ? 0 : 0.3), has(5) ? 4.4 : 4.15, -0.75], rot: has(5) ? [0, 0, 0] : [0, 0, 0.16] }, 0.4);
    if (has(5)) { k.add(cyl(0.225, 0.225, 0.1, 18), '#e3ab2c', { at: [4.05, 4.7, -0.75] }, 0.15); k.add(new THREE.ConeGeometry(0.36, 0.24, 18), '#e3ab2c', { at: [4.05, 5.12, -0.75] }, 0.2); k.add(ball(0.34, 0.4, 0.3, 18, 14), '#2a2f36', { at: [2.25, 2.55, -0.55] }, 0.35); k.add(box(0.26, 0.2, 0.06, 0.02), '#ff9638', { at: [2.25, 2.5, -0.24] }, 0.5, 1.1); k.add(cyl(0.08, 0.08, 1.1, 10), '#2a2f36', { at: [2.3, 3.2, -0.6] }, 0.4); }
    if (has(6)) {
      k.add(box(4.4, 0.36, 0.6, 0.06), '#1f4fa8', { at: [-2.95, 4.07, 0.85] }, 0.3); for (let i = 0; i < 9; i++) { const x = -4.85 + i * 0.475; k.add(ball(0.25, 0.22, 0.24, 12, 8), i % 2 ? '#3f8f35' : '#54a944', { at: [x, 4.32, 0.8] }, 0.9); flower(k, x, 4.45, 1.05, 0.15, ['#e0402e', '#f59bb3', '#ffffff', '#e0402e', '#f7c33a'][i % 5]); }
      for (const x of [-5.3, 5.6]) k.add(cyl(0.06, 0.07, x < 0 ? 2.2 : 4.2, 10), '#d49a28', { at: [x, x < 0 ? 4.9 : 3.5, -0.2] }, 0.25);
    }
    const m = new THREE.Mesh(k.build(), plainMat()); m.castShadow = m.receiveShadow = true; this.boat.add(m);
    // sign
    if (has(1)) {
      const t = sheet(1024, 400, (c) => { c.textAlign = 'center'; c.font = '118px Holtwood'; const w = (s: string, y: number) => { c.fillStyle = '#0c2f22aa'; c.fillText(s, 516, y + 9); c.fillStyle = '#b98d3a'; c.fillText(s, 512, y + 4); c.fillStyle = '#fdeec2'; c.fillText(s, 512, y); }; w('The Soggy', 165); w('Spoon', 318); });
      const s = new THREE.Mesh(new THREE.PlaneGeometry(3.2, 1.25), new THREE.MeshStandardMaterial({ map: t, transparent: true, roughness: 0.5 })); s.position.set(-2.3, 2.5, 1.32); this.boat.add(s);
    }
    // bowl of food on the counter
    const bowl = new Kit(); bowl.add(turned([[0.35, 0], [0.42, 0.03], [0.72, 0.32], [0.8, 0.5], [0.76, 0.5], [0.6, 0.3]], 32), (p) => (p.y > 0.44 ? '#1f63c6' : '#fbf8ef'), { at: [1.95, 2.22, 1.5] }, 0.14); this.boat.add(new THREE.Mesh(bowl.build(), plainMat()));
    const fm = painted('food'), put = (id: Parameters<typeof foodGeo>[0], x: number, yy: number, z: number, s: number, r = 0) => { const f = new THREE.Mesh(foodGeo(id), fm); f.position.set(x, yy, z); f.scale.setScalar(s); f.rotation.set(0.3, r, 0.2); f.castShadow = true; this.boat.add(f); };
    if (has(1)) { put('tomato', 1.7, 2.75, 1.72, 0.42); put('apple', 2.1, 2.78, 1.75, 0.42, 1); put('beetroot', 2.35, 2.76, 1.45, 0.42); put('lemon', 1.95, 2.86, 1.4, 0.42); put('carrot', 1.62, 2.84, 1.4, 0.42, 0.6); } else { put('carrot', 1.8, 2.66, 1.5, 0.4, 0.5); put('potato', 2.15, 2.62, 1.55, 0.4); }
    if (has(4)) { put('apple', 3.0, 4.5, 0.3, 0.5); put('carrot', 3.4, 4.55, 0.15, 0.5, 0.8); put('beetroot', 3.75, 4.5, 0.35, 0.5); }
    // Dabs at the hatch
    this.dabs = mole(); const ht = hat((wear.hat ? wear.hat.slice(4) : 'souwester') as HatId); ht.position.set(0, 1.74, 0.04); ht.rotation.x = -0.06; this.dabs.add(ht);
    this.dabs.position.set(0.55, 1.35, 0.55); this.dabs.scale.setScalar(0.82); this.boat.add(this.dabs);
    if (wear.flag) {
      const p = new THREE.Mesh(new Kit().add(cyl(0.05, 0.06, 2.6, 10), '#d49a28', { at: [0, 1.3, 0] }, 0.25).add(ball(0.1), '#f0c23f', { at: [0, 2.65, 0] }, 0.2).build(), plainMat()); p.position.set(-0.55, 3.85, -0.9); p.castShadow = true; this.boat.add(p);
      const g = new THREE.PlaneGeometry(1.7, 1.1, 14, 4).translate(0.85, 0, 0), t = sheet(384, 248, (c) => drawFlag(c, wear.flag, 384, 248));
      this.flagM = new THREE.Mesh(g, new THREE.MeshStandardMaterial({ map: t, side: THREE.DoubleSide, roughness: 0.9 })); this.flagM.position.set(-0.51, 5.85, -0.9); this.flagM.castShadow = true; this.flagM.userData.base = Float32Array.from(g.attributes.position.array); this.boat.add(this.flagM);
    } else this.flagM = undefined;
    if (has(6)) {
      const cs = ['#d8412f', '#ffffff', '#2a6fc4', '#f2c53d'], a = new THREE.Vector3(-5.3, 5.95, -0.1), b = new THREE.Vector3(5.6, 5.55, -0.1), tri = new Kit(), line: [number, number, number][] = [];
      for (let i = 0; i <= 20; i++) { const t = i / 20, p = a.clone().lerp(b, t); p.y -= Math.sin(Math.PI * t) * 0.8; line.push([p.x, p.y, p.z]); if (i > 0 && i < 20) tri.add(new THREE.ConeGeometry(0.24, 0.5, 3), cs[i % 4], { at: [p.x, p.y - 0.25, p.z], rot: [Math.PI, 0, 0], scale: [1, 1, 0.12] }, 0.9); }
      for (let i = 1; i < 7; i++) { const t = i / 7, p = b.clone().lerp(new THREE.Vector3(8.6, 1.6, 0), t); p.y -= Math.sin(Math.PI * t) * 0.3; tri.add(new THREE.ConeGeometry(0.2, 0.42, 3), cs[(i + 1) % 4], { at: [p.x, p.y - 0.2, p.z], rot: [Math.PI, 0, 0], scale: [1, 1, 0.12] }, 0.9); }
      tri.add(tube(line, 0.018, 0.018, 40, 5), '#efe3c4', {}, 0.9); const bm = new THREE.Mesh(tri.build(), plainMat()); bm.castShadow = true; this.boat.add(bm); this.bunt.push(bm);
    }
    this.guests();
  }
  private guests(): void {
    const n = Math.min(5, 1 + this.refits), xs = [[3.1], [-2.6, 3.1], [-3.0, 0.4, 3.3], [-4.6, -2.2, 0.8, 3.4], [-4.9, -2.7, 0.0, 2.3, 4.5], [-4.9, -2.7, 0.0, 2.3, 4.5]][Math.min(n, 5) - 1], who = [0, 1, 4, 3, 2];
    for (const q of this.queue) this.scene.remove(q.a);
    this.queue = xs.map((x, i) => { const a = ANIMALS[who[i]](); a.scale.setScalar(0.78); a.position.set(x, 0.36, 4.1 + (i % 2) * 0.4); a.rotation.y = -x * 0.04 + (who[i] === 4 ? -0.5 : 0); this.scene.add(a); return { a, x, seed: i * 2.1 }; });
  }
  /** Sparkle and dust as a refit goes on. */
  celebrate(): void { this.cheer = 2.2; for (let i = 0; i < 7; i++) this.puffs.burst(new THREE.Vector3(-5 + i * 1.7, 2 + (i % 2) * 1.6, 1.8), 12, { color: ['#ffffff', '#ffd23e', '#ffe9b0'][i % 3], up: 3, spread: 2.2, size: 0.17, life: 1.1, grav: -5 }); }
  fit(W: number, H: number, cx: number, cy: number, w: number): void {
    this.wide = W / H; const half = this.wide > 1.1 ? 8.8 : this.wide > 0.68 ? 7.6 : 5.35;
    this.cam.fov = 24; this.cam.aspect = W / H; const D = (half / Math.tan((12 * Math.PI) / 180)) / this.cam.aspect * (W / w), e = 0.2;
    this.cam.position.set(0, 2 + Math.sin(e) * D, Math.cos(e) * D); this.cam.lookAt(0, 2, 0); this.cam.far = D + 90; this.cam.near = Math.max(1, D - 25);
    const f = this.scene.fog as THREE.Fog; f.near = D + 14; f.far = D + 55;
    this.cam.setViewOffset(W, H, W / 2 - cx, H / 2 - cy, W, H); this.cam.updateProjectionMatrix();
  }
  drag(dx: number): void { if (this.wide < 1.1) this.panTo = Math.max(-2.6, Math.min(3.0, this.panTo - dx)); }
  update(dt: number): void {
    this.time += dt; const t = this.time; waterU.uTime.value = t;
    this.pan += (this.panTo - this.pan) * Math.min(1, dt * 8); this.cam.position.x = this.pan;
    this.boat.position.y = Math.sin(t * 0.9) * 0.035; this.boat.rotation.x = Math.sin(t * 0.7) * 0.006; this.boat.rotation.z = Math.sin(t * 0.55) * 0.003;
    if (this.cheer > 0) this.cheer -= dt;
    const c = this.cheer > 0 ? 1 : 0;
    for (const q of this.queue) { const i = t * 1.6 + q.seed; q.a.position.y = 0.36 + (c ? Math.abs(Math.sin(t * 9 + q.seed)) * 0.4 : 0); const s = 1 + Math.sin(i) * 0.012; q.a.scale.set(0.78 * (2 - s), 0.78 * s, 0.78); q.a.arms.forEach((h, k) => { const r = h.userData.rest as THREE.Euler; h.rotation.z = r.z + (k ? 1 : -1) * (Math.sin(i * 0.8) * 0.06 + c * 1.6); }); }
    if (this.dabs) { const w = c || t % 9 < 1.4; this.dabs.rotation.y = Math.sin(t * 0.5) * 0.15; this.dabs.position.y = 1.35 + Math.sin(t * 1.5) * 0.02; const h = this.dabs.arms[0], r = h.userData.rest as THREE.Euler; const want = w ? -2.6 + Math.sin(t * 11) * 0.25 : r.z; h.rotation.z += (want - h.rotation.z) * Math.min(1, dt * 9); }
    if (this.flagM) { const a = this.flagM.geometry.attributes.position, b = this.flagM.userData.base as Float32Array; for (let i = 0; i < a.count; i++) { const x = b[i * 3]; a.setZ(i, Math.sin(x * 3.2 - t * 5) * 0.12 * x); a.setY(i, b[i * 3 + 1] + Math.sin(x * 2 - t * 4) * 0.03 * x); } a.needsUpdate = true; this.flagM.geometry.computeVertexNormals(); }
    for (const m of this.bunt) m.rotation.x = Math.sin(t * 1.3) * 0.012;
    if (!this.calm) {
      if (this.refits >= 5 && (this.smoke -= dt) < 0) { this.smoke = 0.45; this.puffs.burst(new THREE.Vector3(4.05, 5.3, -0.75), 1, { color: '#ffffff', up: 0.85, spread: 0.12, size: 0.36, life: 2.6, grav: 0.1 }); }
      if (this.bd.snow && (this.snow -= dt) < 0) { this.snow = 0.09; this.puffs.burst(new THREE.Vector3((Math.random() - 0.5) * 16, 9, Math.random() * 7), 1, { color: '#ffffff', up: 0, spread: 0.6, size: 0.075, life: 4.5, grav: -0.4 }); }
    }
    this.puffs.update(dt);
  }
  dispose(): void {
    this.scene.traverse((o) => { const m = o as THREE.Mesh; if (!m.isMesh) return; (m.material as THREE.MeshStandardMaterial).map?.dispose(); if (!isFood(m.geometry)) m.geometry.dispose(); });
    this.scene.traverse((o) => { if ((o as THREE.DirectionalLight).isDirectionalLight) (o as THREE.DirectionalLight).shadow.map?.dispose(); });
  }
}
