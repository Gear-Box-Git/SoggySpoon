import * as THREE from 'three';
import { Sound } from '../audio/audio.ts';
import { generate, mainSpec } from '../core/levels.ts';
import { makeEnv } from '../render/env.ts';
import { load, store, type Save } from '../save.ts';
import { h } from './dom.ts';
import { PlayScreen } from './play.ts';

export interface Screen { el: HTMLElement; scene?: THREE.Scene; cam?: THREE.Camera; resize?(W: number, H: number): void; update?(dt: number): void; dispose?(): void; back?(): void; }
export class App {
  save: Save = load(); snd = new Sound(); r: THREE.WebGLRenderer; cur?: Screen; private envs = new Map<string, THREE.Texture>(); private last = 0; private again?: () => void;
  root: HTMLElement;
  constructor(root: HTMLElement) {
    this.root = root;
    const c = h('canvas'); root.append(c);
    this.r = new THREE.WebGLRenderer({ canvas: c, antialias: true, powerPreference: 'high-performance' });
    this.r.toneMapping = THREE.NeutralToneMapping; this.r.toneMappingExposure = 0.86; this.r.shadowMap.enabled = true; this.r.shadowMap.type = THREE.PCFShadowMap;
    addEventListener('resize', () => this.size()); addEventListener('pointerdown', () => this.snd.unlock(), true);
    (window as any).app = this;
    requestAnimationFrame((t) => this.loop(t));
  }
  env(stop: number): THREE.Texture { const k = stop === 2 ? 'n' : 'd'; let e = this.envs.get(k); if (!e) { e = makeEnv(this.r, k === 'n'); this.envs.set(k, e); } return e; }
  size(): void { this.r.setPixelRatio(Math.min(devicePixelRatio, 2)); this.r.setSize(innerWidth, innerHeight); this.cur?.resize?.(innerWidth, innerHeight); }
  go(s: Screen): void { this.cur?.el.remove(); this.cur?.dispose?.(); this.cur = s; this.root.append(s.el); this.size(); }
  private loop(t: number): void { const dt = Math.min(0.1, (t - this.last) / 1000); this.last = t; const c = this.cur; if (c && !(window as any).hold) { c.update?.(dt); if (c.scene && c.cam) this.r.render(c.scene, c.cam); } requestAnimationFrame((x) => this.loop(x)); }
  buzz(_ms: number): void {} keep(): void { store(this.save); } toggles(): HTMLElement { return h('div'); } restart(): void { this.again?.(); }
  level(n: number): void { this.again = () => this.level(n); this.go(new PlayScreen(this, { key: String(n), level: generate(mainSpec(n, n * 101)), title: 'Mallow Wharf', sub: 'Level ' + n, look: { stop: Math.floor((n - 1) / 20), cabin: '#1f5b45', stripe: '#d8412f' }, tune: 'wharf', refits: {}, onWin: () => {}, onQuit: () => {} })); }
}
