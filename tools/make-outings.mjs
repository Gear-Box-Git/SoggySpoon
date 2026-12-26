// Takes the picture on each festival's card from the festival itself: the view through its hatch, without the words.
import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { open } from './browser.mjs';
execSync('node tools/build.mjs --dev', { stdio: 'inherit' });
mkdirSync('assets/outings', { recursive: true });
const o = await open({ w: 1280, h: 800, dpr: 1, touch: false });
await o.page.waitForFunction('window.app && app.cur && window.FESTIVALS');
for (let i = 0; i < await o.page.evaluate('FESTIVALS.length'); i++) {
  const { id, data } = await o.page.evaluate((i) => {
    window.hold = true; const f = FESTIVALS[i]; app.festival(f, { key: `${f.id} 2026 1`, label: 'Tub 1', year: 2026, n: 1 });
    const s = app.cur, v = s.view; for (let k = 0; k < 90; k++) s.update(0.05);
    // aim at the three customers and the canal behind them
    const at = v.stageG.position.clone(); v.cam.fov = 7.9; v.cam.aspect = 640 / 250; const y = at.y + 0.85, z = at.z - 0.8; v.cam.position.set(0, y + 15.8, z + 18); v.cam.lookAt(0, y, z); v.cam.updateProjectionMatrix(); v.cam.updateMatrixWorld();
    v.tubG.visible = false; v.puffs.mesh.visible = false; v.actors.forEach((a) => { a.mesh.visible = false; }); if (v.back.boat) v.back.boat.position.x = 0.8;
    app.r.setPixelRatio(1); app.r.setSize(640, 250); app.r.render(v.scene, v.cam);
    return { id: f.id, data: app.r.domElement.toDataURL('image/webp', 0.84) };
  }, i);
  writeFileSync(`assets/outings/${id}.webp`, Buffer.from(data.split(',')[1], 'base64'));
}
await o.close();
