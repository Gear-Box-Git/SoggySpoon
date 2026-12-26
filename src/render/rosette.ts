/** Festival rosettes for the front of the boat: a pleated ring, a cream middle with a coloured button, and two tails. */
import * as THREE from 'three';
import { FESTIVALS } from '../core/extras.ts';
import { Kit, ball, box, cyl } from './geo.ts';
import { plainMat } from './stage.ts';

const HEART: Record<string, string> = { blossom: '#f3bd2e', regatta: '#2a6fc4', pumpkin: '#e8761c', lantern: '#ff7a4a', midwinter: '#d8412f' };
/** The rosettes won, in the order of the year, each in its own place. */
export function rosetteRow(won: string[], gap = 0.6, r = 0.2): THREE.Mesh {
  const k = new Kit();
  FESTIVALS.forEach((f, i) => {
    if (!won.includes(f.id)) return;
    const x = (i - (FESTIVALS.length - 1) / 2) * gap;
    for (const s of [-1, 1]) k.add(box(r * 0.5, r * 1.5, 0.03, 0.01), f.rim, { at: [x + s * r * 0.42, -r * 1.25, 0], rot: [0, 0, s * 0.24] }, 0.7);
    for (let j = 0; j < 12; j++) { const a = (j / 12) * Math.PI * 2; k.add(ball(r * 0.34, r * 0.34, 0.035, 10, 6), j % 2 ? '#fff8e6' : f.rim, { at: [x + Math.cos(a) * r * 0.82, Math.sin(a) * r * 0.82, 0.03] }, 0.7); }
    k.add(cyl(r * 0.72, r * 0.72, 0.05, 20).rotateX(Math.PI / 2), '#fff8e6', { at: [x, 0, 0.06] }, 0.6);
    k.add(ball(r * 0.34, r * 0.34, 0.04, 14, 8), HEART[f.id] ?? f.rim, { at: [x, 0, 0.1] }, 0.3);
  });
  const m = new THREE.Mesh(k.build(), plainMat()); m.castShadow = true; return m;
}
