// Leans an empty tub every way it can go, and further when a passing boat rocks it, and checks from the player's eye that
// nothing outside (table, hatch, board) shows through its inside. node tools/tilt-check.mjs
import { execSync } from 'node:child_process';
import { open } from './browser.mjs';
execSync('node tools/build.mjs --dev', { stdio: 'inherit' });
let bad = 0;
await Promise.all([[360, 640], [412, 915], [800, 1280], [1280, 800]].map(async ([w, h]) => {
  const o = await open({ w, h, dpr: 1, init: 'window.hold=true' });
  await o.page.waitForFunction('window.app&&app.cur');
  const r = await o.page.evaluate(() => {
    app.level(1); for (let i = 0; i < 120; i++) app.cur.update(1 / 60);
    const v = app.cur.view, t = app.cur.g.tub, G = v.tubG, V = G.position.constructor, seen = new Set(); let rays = 0, open = 0;
    const solid = v.scene.children.filter((c) => c !== G && !v.actors.some((a) => a.mesh === c));
    for (const lean of [0, 0.5, 1, 1.4, 1.8]) for (let d = 0; d < 24; d++) {
      const a = (d * Math.PI) / 12; t.curX = t.tiltX = Math.cos(a) * lean; t.curZ = t.tiltZ = Math.sin(a) * lean; v.update(0); v.scene.updateMatrixWorld(true);
      for (let k = 0; k < 7; k++) for (let j = 0; j < 40; j++) {
        // a point just inside the floor or the curved wall
        const y = k < 2 ? 0.02 : (k - 2) * 0.45 + 0.05, r = k < 2 ? 1.1 + k * 1.2 : Math.sqrt(3.2 ** 2 - (2.12 - y) ** 2) - 0.03, b = (j / 40) * Math.PI * 2;
        const p = new V(Math.cos(b) * r, y, Math.sin(b) * r).applyMatrix4(G.matrixWorld), n = p.clone().project(v.cam), R = v.rayAt(n.x, n.y);
        const from = new V(R.o.x, R.o.y, R.o.z).applyMatrix4(G.matrixWorld), dir = p.clone().sub(from), far = dir.length(); dir.normalize();
        v.ray.set(from, dir); v.ray.near = 0; v.ray.far = far - 0.02; rays++;
        const own = v.ray.intersectObject(G.children[0], false).length;   // hidden behind the tub's own near side: nothing to see here
        if (own) continue; open++;
        const hit = v.ray.intersectObjects(solid, true)[0]; if (hit) seen.add(`lean ${lean} toward ${d * 15}: y ${hit.point.y.toFixed(2)} z ${hit.point.z.toFixed(2)}`);
      }
    }
    return { rays: open, seen: [...seen] };
  });
  bad += r.seen.length + o.errors.length; console.log(`${w}x${h}: ${r.rays} clear lines of sight, ${r.seen.length} places show through`, r.seen.slice(0, 6).join(' | '), o.errors.join()); await o.close();
}));
if (bad) process.exit(1);
