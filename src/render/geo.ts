import * as THREE from 'three';
import { mergeGeometries, mergeVertices } from 'three/examples/jsm/utils/BufferGeometryUtils.js';

export type Paint = string | ((p: THREE.Vector3, n: THREE.Vector3) => THREE.Color | string);
export const col = (h: string) => new THREE.Color(h);
export const mix = (a: string, b: string, t: number) => col(a).lerp(col(b), Math.max(0, Math.min(1, t)));
/** Cheap repeatable wobble for hand-made surfaces. */
export const wob = (x: number, y: number, z: number) => Math.sin(x * 5.1 + y * 3.7) * Math.cos(z * 4.3 + x * 2.9) * 0.5 + Math.sin(y * 7.3 - z * 6.1) * 0.3;

export interface Tf { at?: [number, number, number]; rot?: [number, number, number]; scale?: number | [number, number, number]; }

/** Collects painted parts and welds them into a single mesh, so a whole vegetable or animal is one draw. */
export class Kit {
  parts: THREE.BufferGeometry[] = [];
  /** rough: 0 glossy to 1 matt. glow: how much it lights itself. */
  add(g: THREE.BufferGeometry, paint: Paint, tf: Tf = {}, rough = 0.5, glow = 0): this {
    let q = g.index ? g : mergeVertices(g);
    q.deleteAttribute('uv'); q.deleteAttribute('uv1');
    const m = new THREE.Matrix4().compose(
      new THREE.Vector3(...(tf.at ?? [0, 0, 0])),
      new THREE.Quaternion().setFromEuler(new THREE.Euler(...(tf.rot ?? [0, 0, 0]))),
      typeof tf.scale === 'number' ? new THREE.Vector3(tf.scale, tf.scale, tf.scale) : new THREE.Vector3(...(tf.scale ?? [1, 1, 1])),
    );
    const n = q.attributes.position.count, c = new Float32Array(n * 3), s = new Float32Array(n * 2);
    const p = new THREE.Vector3(), nn = new THREE.Vector3();
    const flat = typeof paint === 'string' ? col(paint) : null;
    for (let i = 0; i < n; i++) {
      let k = flat;
      if (!k) { p.fromBufferAttribute(q.attributes.position, i); nn.fromBufferAttribute(q.attributes.normal, i); const r = (paint as (p: THREE.Vector3, n: THREE.Vector3) => THREE.Color | string)(p, nn); k = typeof r === 'string' ? col(r) : r; }
      c[i * 3] = k.r; c[i * 3 + 1] = k.g; c[i * 3 + 2] = k.b; s[i * 2] = rough; s[i * 2 + 1] = glow;
    }
    q.setAttribute('color', new THREE.BufferAttribute(c, 3));
    q.setAttribute('aSurf', new THREE.BufferAttribute(s, 2));
    if (m.determinant() < 0) { const x = q.index!.array; for (let i = 0; i < x.length; i += 3) { const t = x[i]; x[i] = x[i + 1]; x[i + 1] = t; } }
    q.applyMatrix4(m);
    this.parts.push(q);
    return this;
  }
  build(scale = 1): THREE.BufferGeometry {
    const g = mergeGeometries(this.parts.map((p) => p))!;
    if (scale !== 1) g.scale(scale, scale, scale);
    g.computeBoundingSphere();
    return g;
  }
}

/** A ball bent into shape: fn moves each point of the unit sphere. */
export function blob(fn: (p: THREE.Vector3) => void, w = 24, h = 16): THREE.BufferGeometry {
  let g: THREE.BufferGeometry = new THREE.SphereGeometry(1, w, h);
  g.deleteAttribute('uv'); g.deleteAttribute('normal');
  g = mergeVertices(g, 1e-4);
  const a = g.attributes.position, p = new THREE.Vector3();
  for (let i = 0; i < a.count; i++) { p.fromBufferAttribute(a, i); fn(p); a.setXYZ(i, p.x, p.y, p.z); }
  g.computeVertexNormals();
  return g;
}
export const ball = (rx: number, ry = rx, rz = rx, w = 20, h = 14) => blob((p) => { p.x *= rx; p.y *= ry; p.z *= rz; }, w, h);
/** Spin a profile of [radius, height] points around the y axis. */
export function lathe(pts: [number, number][], seg = 24): THREE.BufferGeometry {
  let g: THREE.BufferGeometry = new THREE.LatheGeometry(pts.map(([x, y]) => new THREE.Vector2(Math.max(x, 0.0001), y)), seg);
  g.deleteAttribute('uv'); g.deleteAttribute('normal'); g = mergeVertices(g, 1e-4); g.computeVertexNormals();
  return g;
}
/** Smooth profile through a few control points. */
export function turned(pts: [number, number][], seg = 24, steps = 22): THREE.BufferGeometry {
  const c = new THREE.SplineCurve(pts.map(([x, y]) => new THREE.Vector2(x, y)));
  return lathe(c.getPoints(steps).map((p) => [p.x, p.y]), seg);
}
export function tube(pts: [number, number, number][], r: number, rEnd = r, seg = 10, rad = 8): THREE.BufferGeometry {
  const c = new THREE.CatmullRomCurve3(pts.map((p) => new THREE.Vector3(...p)));
  const g = new THREE.TubeGeometry(c, seg, r, rad, false), a = g.attributes.position;
  if (rEnd !== r) {
    const p = new THREE.Vector3(), o = new THREE.Vector3();
    for (let i = 0; i <= seg; i++) { c.getPointAt(i / seg, o); const k = 1 + (rEnd / r - 1) * (i / seg); for (let j = 0; j <= rad; j++) { const v = i * (rad + 1) + j; p.fromBufferAttribute(a, v).sub(o).multiplyScalar(k).add(o); a.setXYZ(v, p.x, p.y, p.z); } }
  }
  g.deleteAttribute('uv'); g.deleteAttribute('normal');
  const m = mergeVertices(g, 1e-4); m.computeVertexNormals();
  return m;
}
/** A cupped leaf along +x. */
export function leaf(len: number, wid: number, bend = 0.3, thick = 0.02): THREE.BufferGeometry {
  return blob((p) => {
    const t = (p.x + 1) / 2, w = Math.sin(Math.PI * Math.min(1, t * 0.92 + 0.06)) ** 0.8;
    const z = p.z * wid * w, y = p.y * thick - bend * t * t * len + Math.abs(z) * 0.35;
    p.set(t * len, y, z);
  }, 10, 8);
}
export function box(w: number, h: number, d: number, r = 0.05): THREE.BufferGeometry {
  r = Math.min(r, w / 2, h / 2, d / 2);
  const s = new THREE.Shape(), a = w / 2 - r, b = h / 2 - r;
  s.absarc(a, b, r, 0, Math.PI / 2, false); s.absarc(-a, b, r, Math.PI / 2, Math.PI, false);
  s.absarc(-a, -b, r, Math.PI, Math.PI * 1.5, false); s.absarc(a, -b, r, Math.PI * 1.5, Math.PI * 2, false);
  const bv = Math.min(r * 0.7, d / 3);
  const g = new THREE.ExtrudeGeometry(s, { depth: d - bv * 2, bevelEnabled: true, bevelSize: bv, bevelThickness: bv, bevelOffset: -bv, bevelSegments: 2, curveSegments: 3 });
  g.translate(0, 0, -(d - bv * 2) / 2);
  return g;
}
export const cyl = (r1: number, r2: number, h: number, seg = 20) => new THREE.CylinderGeometry(r1, r2, h, seg);
export const ring = (R: number, r: number, seg = 40, rad = 10) => new THREE.TorusGeometry(R, r, rad, seg);
