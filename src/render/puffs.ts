import * as THREE from 'three';
interface P { x: number; y: number; z: number; vx: number; vy: number; vz: number; t: number; life: number; size: number; grav: number; }
export interface PuffOpt { color: string; up: number; spread: number; size: number; life: number; grav: number; }
/** A small pool of round felt specks: splashes, steam, sparkles and snow. */
export class Puffs {
  N = 140;
  mesh: THREE.InstancedMesh;
  private p: (P | null)[] = new Array(this.N).fill(null);
  private at = 0;
  constructor() {
    this.mesh = new THREE.InstancedMesh(new THREE.IcosahedronGeometry(1, 1), new THREE.MeshBasicMaterial({ transparent: true, opacity: 0.92 }), this.N);
    this.mesh.frustumCulled = false; this.mesh.renderOrder = 7;
    const z = new THREE.Matrix4().makeScale(0, 0, 0), c = new THREE.Color('#fff');
    for (let i = 0; i < this.N; i++) { this.mesh.setMatrixAt(i, z); this.mesh.setColorAt(i, c); }
  }
  burst(at: THREE.Vector3, n: number, o: PuffOpt): void {
    const c = new THREE.Color(o.color);
    for (let i = 0; i < n; i++) {
      const k = this.at++ % this.N, a = Math.random() * 6.283, s = Math.sqrt(Math.random()) * o.spread;
      this.p[k] = { x: at.x, y: at.y, z: at.z, vx: Math.cos(a) * s, vz: Math.sin(a) * s, vy: o.up * (0.6 + Math.random() * 0.6), t: 0, life: o.life * (0.7 + Math.random() * 0.5), size: o.size * (0.7 + Math.random() * 0.7), grav: o.grav };
      this.mesh.setColorAt(k, c);
    }
    this.mesh.instanceColor!.needsUpdate = true;
  }
  update(dt: number): void {
    const m = new THREE.Matrix4();
    for (let i = 0; i < this.N; i++) {
      const p = this.p[i]; if (!p) continue;
      p.t += dt; p.vy += p.grav * dt; p.x += p.vx * dt; p.y += p.vy * dt; p.z += p.vz * dt;
      const k = p.t / p.life, s = k >= 1 ? 0 : p.size * Math.min(1, k * 6) * (1 - k * k);
      m.makeScale(s, s, s).setPosition(p.x, p.y, p.z); this.mesh.setMatrixAt(i, m);
      if (k >= 1) this.p[i] = null;
    }
    this.mesh.instanceMatrix.needsUpdate = true;
  }
}
