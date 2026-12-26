// Plays a level in the real game and checks who is playing as orders are served: node tools/audio/play-check.mjs (after npm run build)
import { open } from '../browser.mjs';
const { page, errors, close } = await open({ w: 360, h: 640, dpr: 1 });
const bad = [], want = (ok, what) => { console.log((ok ? 'ok   ' : 'FAIL ') + what); if (!ok) bad.push(what); };
await page.evaluate(() => { const S = app.snd, f = S.fx.bind(S); window.heard = {}; S.fx = (n, ...a) => { heard[n] = (heard[n] ?? 0) + 1; f(n, ...a); }; });
const state = () => page.evaluate(async () => {
  const S = app.snd, a = S.ctx.createAnalyser(); a.fftSize = 32768; S.mg.connect(a); await new Promise((r) => setTimeout(r, 900));
  const d = new Float32Array(32768); a.getFloatTimeDomainData(d); S.mg.disconnect(a);
  return { tune: S.tune, ctx: S.ctx.state, sfx: S.sfx.size, band: S.nodes.map((n) => Math.round(n.g.gain.value)).join(''), rms: Math.sqrt(d.reduce((x, y) => x + y * y, 0) / d.length) };
});
const until = (f) => page.waitForFunction(f, null, { timeout: 15000, polling: 100 }).catch(() => {});
await page.mouse.click(180, 200); await until(() => app.snd.nodes.length && app.snd.sfx.size > 28);
let s = await state(); want(s.tune === 'home' && s.band === '10000' && s.rms > 0.005 && s.ctx === 'running', `home: lone bass after the first touch ${JSON.stringify(s)}`); want(s.sfx === 29, 'all 29 effects loaded');
await page.evaluate(() => app.level(3)); await until(() => app.snd.tune === 'wharf' && app.snd.nodes.length);
s = await state(); want(s.tune === 'wharf' && s.band === '10000' && s.rms > 0.005, `level opens with a lone bass ${JSON.stringify(s)}`);
const run = await page.evaluate(async () => {
  const g = app.cur.g, seen = []; let k = 0; const wait = (ms) => new Promise((r) => setTimeout(r, ms));
  while (!g.won && k++ < 120) {
    const t = g.wants(g.seats.find((x) => x).order)[0], i = g.tub.types.findIndex((x, j) => x === t && g.tub.inTub[j]), was = g.served; g.pick(i);
    if (g.served !== was) await wait(g.served < 5 || g.total - g.served < 3 ? 1300 : 150); else await wait(40);
    const b = app.snd.nodes.map((n) => Math.round(n.g.gain.value)).join(''); if (seen.at(-1) !== b) seen.push(b);
  } return { won: g.won, seen };
});
want(run.won, 'level finished'); want(run.seen.join() === '10000,11000,11100,11110,11111', 'players join in order: ' + run.seen.join(' '));
await until(() => heard.win); await page.waitForTimeout(4500); s = await state(); want(s.rms > 0.005, 'music returns after the winning flourish');
await page.evaluate(() => { app.home('set'); }); await until(() => app.snd.tune === 'home' && app.snd.nodes.length);
const flip = (n) => page.evaluate((n) => { [...document.querySelectorAll('.tog')].find((b) => b.textContent.includes(n)).click(); }, n);
await flip('Music'); await page.waitForTimeout(900); s = await state(); want(s.rms < 0.001 && !s.band, 'Music switch silences the band');
await flip('Music'); await until(() => app.snd.nodes.length); await page.waitForTimeout(300); s = await state(); want(s.rms > 0.005 && s.tune === 'home', 'and brings it back');
await flip('Sounds'); await flip('Music'); want(await page.evaluate(() => { const k = Object.keys(localStorage).map((x) => localStorage[x]).join(); return !app.snd.soundOn && /"music":false/.test(k) && /"sound":false/.test(k); }), 'both switches are saved');
console.log('heard', await page.evaluate(() => JSON.stringify(heard))); want(!errors.length, 'no page errors ' + errors.join(' | '));
await page.screenshot({ path: process.env.SHOT || '.tmp/sound.png' }); await close(); process.exit(bad.length ? 1 : 0);
