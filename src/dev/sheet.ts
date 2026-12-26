// A page of single renders: used to check models and to make the flat icons.
import * as THREE from 'three';
import { foodGeo } from '../render/food.ts';
import { ING_IDS } from '../core/ingredients.ts';
import { painted, waterU } from '../render/materials.ts';
import { makeEnv } from '../render/env.ts';
const c = document.getElementById('c') as HTMLCanvasElement;
const r = new THREE.WebGLRenderer({ canvas: c, antialias: true, alpha: true, preserveDrawingBuffer: true });
r.toneMapping = THREE.NeutralToneMapping; r.toneMappingExposure = 1.05;
const scene = new THREE.Scene(); scene.environment = makeEnv(r);
const sun = new THREE.DirectionalLight('#fff3dc', 2.4); sun.position.set(-3, 6, 4); scene.add(sun, new THREE.HemisphereLight('#dff0ff', '#c8a878', 0.9));
const cam = new THREE.PerspectiveCamera(18, 1, 0.1, 50);
waterU.uWater.value.set(0, 1, 0, -99);
const mat = painted('food');
export function icon(g: THREE.BufferGeometry, size: number, round: boolean, m: THREE.Material = mat): void {
  const o = new THREE.Mesh(g, m); g.computeBoundingBox();
  const b = g.boundingBox!, mid = b.getCenter(new THREE.Vector3());
  const h = new THREE.Group(); o.position.copy(mid).negate(); h.add(o);
  if (round) h.rotation.set(0.35, 0.3, 0); else h.rotation.set(0.5, -0.1, 0.45);
  scene.add(h); r.setSize(size, size, false); r.setClearColor(0, 0);
  const s = new THREE.Box3().setFromObject(h), w = Math.max(s.max.x - s.min.x, s.max.y - s.min.y);
  cam.position.set(0, 0, (w / 2) / Math.tan((9 * Math.PI) / 180) * 1.12 + 0.4); cam.lookAt(0, 0, 0);
  r.render(scene, cam); scene.remove(h);
}
(window as any).foodIcon = (id: string, size: number) => { const g = foodGeo(id as any); g.computeBoundingBox(); const b = g.boundingBox!; icon(g, size, b.max.x - b.min.x < 1.25); return c.toDataURL('image/png'); };
import * as A from '../render/animals.ts';
(window as any).animal = (i: number, size: number, hatId?: string) => {
  const g = i < 5 ? A.ANIMALS[i]() : A.mole(); if (i >= 5) { const h = A.hat((hatId ?? 'souwester') as any); h.position.set(0, 1.74, 0.04); h.rotation.x = -0.05; g.add(h); }
  const p = new THREE.Group(); p.add(g); p.rotation.y = 0.25; g.position.y = -1.15; scene.add(p); r.setSize(size, size, false); r.setClearColor(0, 0);
  cam.position.set(0, 1.2, 9.5); cam.lookAt(0, 0, 0); r.render(scene, cam); scene.remove(p); return c.toDataURL('image/png');
};
(window as any).ids = ING_IDS;
(window as any).ready = true;
import { dishGeo } from '../render/dishes.ts';
import { RECIPES } from '../core/recipes.ts';
import { plainMat } from '../render/stage.ts';
const url = (q = 0.9) => c.toDataURL('image/webp', q);
(window as any).foodWebp = (id: string, size: number) => { (window as any).foodIcon(id, size); return url(); };
(window as any).dish = (i: number, size: number) => {
  const d = RECIPES[i], m = new THREE.Mesh(dishGeo(d.kind, d.color, d.items), plainMat()); m.rotation.set(0.62, d.kind === 'pan' ? -0.6 : 0.2, 0, 'XYZ'); const g = new THREE.Group(); g.add(m); scene.add(g);
  const b = new THREE.Box3().setFromObject(g), mid = b.getCenter(new THREE.Vector3()); g.position.copy(mid).negate(); r.setSize(size, size, false); r.setClearColor(0, 0);
  const w = Math.max(b.max.x - b.min.x, b.max.y - b.min.y); cam.position.set(0, 0, (w / 2) / Math.tan((9 * Math.PI) / 180) * 1.06 + 0.5); cam.lookAt(0, 0, 0); r.render(scene, cam); scene.remove(g); return url();
};
(window as any).dishes = RECIPES.length;
(window as any).face = (i: number, size: number) => {
  const g = i < 5 ? A.ANIMALS[i]() : A.mole(); if (i >= 5) { const h = A.hat('souwester'); h.position.set(0, 1.74, 0.04); g.add(h); }
  const y = [1.9, 1.35, 0.95, 1.6, 1.62, 1.62][i], w = [1.5, 1.5, 1.7, 1.45, 1.35, 1.7][i]; g.position.y = -y; g.rotation.y = 0.12; scene.add(g);
  r.setSize(size, size, false); r.setClearColor(0, 0); cam.position.set(0, 0.5, (w / 2) / Math.tan((9 * Math.PI) / 180)); cam.lookAt(0, 0, 0); r.render(scene, cam); scene.remove(g); return url();
};
(window as any).hatIcon = (id: string, size: number) => { const g = A.hat(id as any), p = new THREE.Group(); g.rotation.set(0.25, 0.2, 0); g.position.y = -0.25; p.add(g); scene.add(p); r.setSize(size, size, false); r.setClearColor(0, 0); cam.position.set(0, 0, 5.8); cam.lookAt(0, 0, 0); r.render(scene, cam); scene.remove(p); return url(); };
/** Dabs for the Android icon: her face framed for the middle circle, with the rest of her carrying on past it. */
(window as any).appIcon = (size: number) => { const k = size / 864; cam.setViewOffset(560 * k, 560 * k, -152 * k, -172 * k, size, size); const u = (window as any).face(5, size); cam.clearViewOffset(); return u; };
