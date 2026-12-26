// Renders the flat pictures used on cards and in the cookbook from the same models the game uses.
import { execSync } from 'node:child_process';
import { mkdirSync, writeFileSync } from 'node:fs';
import { open } from './browser.mjs';
execSync('node tools/build.mjs --dev', { stdio: 'inherit' });
const o = await open({ path: 'sheet.html', dpr: 1 });
await o.page.waitForFunction('window.ready');
mkdirSync('assets/icons', { recursive: true });
const save = async (name, js) => writeFileSync(`assets/icons/${name}.webp`, Buffer.from((await o.page.evaluate(js)).split(',')[1], 'base64'));
for (const id of await o.page.evaluate('ids')) await save(id, `foodWebp('${id}',144)`);
for (let i = 0; i < 6; i++) await save('face' + i, `face(${i},160)`);
for (let i = 0; i < await o.page.evaluate('dishes'); i++) await save('dish' + i, `dish(${i},256)`);
for (const h of ['souwester', 'captain', 'straw', 'bobble', 'chef', 'pirate', 'crown', 'teapot']) await save('hat-' + h, `hatIcon('${h}',144)`);
await o.close();
