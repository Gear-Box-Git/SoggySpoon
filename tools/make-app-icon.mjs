// Renders Dabs for the Android app icon and splash from the same model the game uses. Transparent, with room for round masks.
import { execSync } from 'node:child_process';
import { writeFileSync } from 'node:fs';
import { open } from './browser.mjs';
execSync('node tools/build.mjs --dev', { stdio: 'inherit' });
const o = await open({ path: 'sheet.html', dpr: 1 });
await o.page.waitForFunction('window.ready');
const [icon, round] = await o.page.evaluate(async () => {
  const S = 864, src = window.appIcon(S), img = new Image(); img.src = src; await img.decode();
  // The splash on Android 11 and earlier has no mask of its own, so it gets a ready-made badge.
  const c = document.createElement('canvas'); c.width = c.height = S; const x = c.getContext('2d');
  x.save(); x.beginPath(); x.arc(S / 2, S / 2, 274, 0, 7); x.clip(); x.fillStyle = '#2b7359'; x.fillRect(0, 0, S, S); x.drawImage(img, 0, 0); x.restore();
  x.beginPath(); x.arc(S / 2, S / 2, 274, 0, 7); x.lineWidth = 14; x.strokeStyle = '#f2c53d'; x.stroke();
  return [src, c.toDataURL('image/webp', 0.92)];
});
for (const [name, u] of [['dabs', icon], ['dabs_badge', round]]) writeFileSync(`android/app/src/main/res/drawable-nodpi/${name}.webp`, Buffer.from(u.split(',')[1], 'base64'));
await o.close();
