import * as THREE from 'three';
import type { IngredientId } from '../core/ingredients.ts';
import type { DishKind } from '../core/recipes.ts';
import { foodGeo } from './food.ts';
import { Kit, ball, blob, box, cyl, mix, ring, tube, turned, wob } from './geo.ts';

/** A finished dish, with a little of what went into it on top. */
export function dishGeo(kind: DishKind, color: string, items: readonly IngredientId[]): THREE.BufferGeometry {
  const k = new Kit(), kinds = [...new Set(items)];
  const top = (y: number, r: number, s: number) => kinds.forEach((id, i) => {
    const a = (i / kinds.length) * Math.PI * 2 + 0.6, R = kinds.length === 1 ? 0 : r, g = foodGeo(id).clone(), o = new Kit();
    const c = g.attributes.color, su = g.attributes.aSurf;
    const m = new THREE.Matrix4().compose(new THREE.Vector3(Math.cos(a) * R, y, Math.sin(a) * R), new THREE.Quaternion().setFromEuler(new THREE.Euler(0.35, a * 1.7, 0.1)), new THREE.Vector3(s, s, s));
    g.applyMatrix4(m); void c; void su; void o; k.parts.push(g);
  });
  const wavy = (r: number, y: number, h = 0.03) => k.add(blob((p) => { p.set(p.x * r, p.y * h * (1 + wob(p.x * 3, 0, p.z * 3) * 0.6) + y, p.z * r); }, 26, 10), (p) => mix(color, '#ffffff', Math.max(0, wob(p.x * 7, 0, p.z * 7)) * 0.25), {}, 0.25);
  switch (kind) {
    case 'soup':
      k.add(turned([[0.3, 0], [0.34, 0.03], [0.62, 0.25], [0.74, 0.5], [0.78, 0.54], [0.72, 0.52], [0.6, 0.3], [0, 0.2]], 34), (p) => (p.y > 0.47 ? '#1f63c6' : '#fbf8ef'), {}, 0.14);
      wavy(0.69, 0.43); top(0.5, 0.28, 0.34); break;
    case 'plate':
      k.add(turned([[0.4, 0], [0.45, 0.02], [0.82, 0.1], [0.92, 0.16], [0.86, 0.15], [0.5, 0.06], [0, 0.05]], 36), (p) => (Math.hypot(p.x, p.z) > 0.8 ? '#d8412f' : '#fffdf6'), {}, 0.14);
      k.add(blob((p) => { p.set(p.x * 0.52, Math.max(p.y, -0.1) * 0.27 * (1 + wob(p.x * 4, p.y * 4, p.z * 4) * 0.25) + 0.08, p.z * 0.52); }, 26, 16), (p) => mix(color, '#ffffff', p.y * 0.5), {}, 0.5);
      top(0.36, 0.3, 0.4); break;
    case 'pan':
      k.add(turned([[0.5, 0], [0.56, 0.02], [0.72, 0.2], [0.76, 0.22], [0.7, 0.19], [0.54, 0.06], [0, 0.05]], 34), '#2d3338', {}, 0.3);
      k.add(tube([[0.72, 0.17, 0], [1.05, 0.24, 0], [1.45, 0.26, 0]], 0.075, 0.095, 8, 10), '#a8683c', {}, 0.6);
      wavy(0.6, 0.12, 0.06); top(0.27, 0.28, 0.42); break;
    case 'pie':
      k.add(turned([[0.5, 0], [0.56, 0.02], [0.76, 0.3], [0.84, 0.32], [0.76, 0.34], [0, 0.3]], 34), '#2f7d6c', {}, 0.16);
      k.add(blob((p) => { const a = Math.atan2(p.z, p.x), r = 0.78 * (1 + 0.035 * Math.cos(a * 16)); p.set(p.x * r, Math.max(0, p.y) * 0.26 + 0.31, p.z * r); }, 64, 14), (p) => mix('#c9863c', '#efc277', p.y * 4 - 0.9 + wob(p.x * 6, 0, p.z * 6) * 0.2), {}, 0.55);
      for (let i = 0; i < 4; i++) k.add(box(0.05, 0.03, 0.26, 0.01), color, { at: [Math.sin(i * 1.57) * 0.28, 0.55, Math.cos(i * 1.57) * 0.28], rot: [Math.cos(i * 1.57) * 0.14, i * 1.57, 0] }, 0.6);
      top(0.62, 0.17, 0.3); break;
    case 'jar':
      k.add(turned([[0.3, 0], [0.38, 0.05], [0.42, 0.4], [0.38, 0.74], [0.3, 0.84]], 30), (p) => (p.y > 0.7 ? '#eaf6f4' : mix(color, '#ffffff', p.y > 0.66 ? 0.5 : 0.02)), {}, 0.08);
      k.add(ball(0.3, 0.05, 0.3), mix(color, '#ffffff', 0.35).getStyle(), { at: [0, 0.8, 0] }, 0.3);
      k.add(ring(0.325, 0.045, 30, 8).rotateX(Math.PI / 2), '#f2c53d', { at: [0, 0.84, 0] }, 0.2);
      k.add(box(0.36, 0.26, 0.03, 0.03), '#fffaf0', { at: [0, 0.4, 0.42] }, 0.8);
      top(1.02, 0.18, 0.36); break;
    case 'skewer':
      k.add(turned([[0.4, 0], [0.45, 0.02], [0.82, 0.1], [0.92, 0.16], [0.86, 0.15], [0.5, 0.06], [0, 0.05]], 36), (p) => (Math.hypot(p.x, p.z) > 0.8 ? '#1f63c6' : '#fffdf6'), {}, 0.14);
      for (const z of [-0.22, 0.22]) { k.add(cyl(0.025, 0.025, 1.7, 6).rotateZ(Math.PI / 2), '#c79a5e', { at: [0, 0.27, z] }, 0.8); for (let i = 0; i < 4; i++) { const g = foodGeo(kinds[(i + (z > 0 ? 1 : 0)) % kinds.length]).clone(); g.scale(0.32, 0.32, 0.32); g.rotateX(0.6); g.translate(-0.48 + i * 0.32, 0.29, z); k.parts.push(g); } }
      break;
  }
  return k.build();
}
