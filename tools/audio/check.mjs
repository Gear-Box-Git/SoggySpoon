// Listens to the finished files the way the game plays them, in Chrome: every name present, stems equal in length, no click where a loop
// joins, and no clipping with the whole band and a burst of effects. Run after `npm run audio && npm run build`: node tools/audio/check.mjs [tune ...]
import { chromium } from 'playwright-core';
import { server } from '../browser.mjs';
import { readFileSync } from 'node:fs';
const src = readFileSync('src/audio/audio.ts', 'utf8'), t = readFileSync('src/audio/tunes.ts', 'utf8');
const names = [...src.match(/const NAMES = \[([\s\S]*?)\]/)[1].matchAll(/'(\w+)'/g)].map((m) => m[1]);
const only = process.argv.slice(2), tunes = [...t.matchAll(/^ {2}(\w+): \{ secs: ([\d.]+)/gm)].map((m) => [m[1], +m[2]]).filter((x) => !only.length || only.includes(x[0])), PAD = +t.match(/PAD = ([\d.]+)/)[1];
const s = await server(), b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--no-sandbox'] });
const page = await b.newPage(); await page.addInitScript(() => { window.hold = true; }); // no drawing while it listens
await page.goto(s.url);
const out = await page.evaluate(async ({ names, tunes, PAD }) => {
  const bad = [], rows = [], STEMS = ['bass', 'spoons', 'accordion', 'clarinet', 'full'];
  const load = async (n, sr) => { const r = await fetch(`assets/audio/${n}.ogg`); if (!r.ok) { bad.push('missing ' + n); return null; } return new OfflineAudioContext(1, 1, sr).decodeAudioData(await r.arrayBuffer()); };
  const fx = await Promise.all(names.map((n) => load('sfx/' + n, 48000)));
  for (const [i, f] of fx.entries()) if (f) { const d = f.getChannelData(0); let p = 0, at = 0; for (const v of d) p = Math.max(p, Math.abs(v)); while (Math.abs(d[at]) < p * 0.05) at++; if (p > 1 || p < 0.03) bad.push(`${names[i]} peaks at ${p.toFixed(2)}`); if (at / 48000 > 0.06) bad.push(`${names[i]} starts late, ${Math.round(at / 48)} ms`); }
  for (const [name, secs] of tunes) for (const sr of [48000, 44100]) {
    const st = await Promise.all(STEMS.map((k) => load(`music/${name}-${k}`, sr))); let join = 0;
    for (const [i, x] of st.entries()) {
      if (Math.abs(x.duration - secs - 2 * PAD) > 0.001) bad.push(`${name}-${STEMS[i]} lasts ${x.duration}`);
      const raw = x.getChannelData(0), P = Math.round(PAD * sr), q = (i) => Math.abs(raw[i] - 3 * raw[i - 1] + 3 * raw[i - 2] - raw[i - 3]); let own = 0; for (let i = P - 40; i < P + 40; i++) own = Math.max(own, q(i));
      window.app.snd.constructor.join(x, secs);
      const o = new OfflineAudioContext(1, Math.round(sr * 0.4), sr), n = o.createBufferSource(); n.buffer = x; n.loop = true; n.loopStart = PAD; n.loopEnd = Math.round((PAD + secs) * sr) / sr; n.connect(o.destination); n.start(0, PAD + secs - 0.2);
      const d = (await o.startRendering()).getChannelData(0), J = Math.round(0.2 * sr), k = (i) => Math.abs(d[i] - 3 * d[i - 1] + 3 * d[i - 2] - d[i - 3]); let near = 0, far = 1e-4;
      for (let i = 3; i < d.length; i++) if (Math.abs(i - J) < 40) near = Math.max(near, k(i)); else far = Math.max(far, k(i));
      far = Math.max(far, own); // a note may truly begin here
      join = Math.max(join, near / far);
      if (near / far > 1.3 && near > 0.002) bad.push(`${name}-${STEMS[i]} clicks at the join, ${(near / far).toFixed(1)}x at ${sr}`);
    }
    if (sr === 44100) continue;
    const o = new OfflineAudioContext(2, sr * secs, sr), c = o.createDynamicsCompressor(); c.threshold.value = -7; c.knee.value = 5; c.ratio.value = 14; c.attack.value = 0.002; c.release.value = 0.14; c.connect(o.destination);
    const put = (x, at, g, pan) => { const n = o.createBufferSource(), v = o.createGain(), p = o.createStereoPanner(); n.buffer = x; v.gain.value = g; p.pan.value = pan; n.connect(v).connect(p).connect(c); n.start(at); };
    st.forEach((x, i) => put(x, 0, 0.6, [0, 0.35, -0.4, 0.12, -0.15][i])); fx.forEach((x, i) => { put(x, 2 + i * 0.35, 0.8, 0); });
    const r = await o.startRendering(); let pk = 0, over = 0; for (const ch of [0, 1]) for (const v of r.getChannelData(ch)) { pk = Math.max(pk, Math.abs(v)); if (Math.abs(v) > 1) over++; }
    if (over > 20) bad.push(`${name} clips: ${over} samples, peak ${pk.toFixed(2)}`); rows.push(`${name.padEnd(7)} ${secs.toFixed(1)}s  worst join ${join.toFixed(2)}x its surroundings  loudest ${pk.toFixed(2)}`);
  }
  return { bad, rows };
}, { names, tunes, PAD });
await b.close(); s.close(); console.log(out.rows.join('\n')); console.log(`${names.length} effects, ${tunes.length} tunes`);
if (out.bad.length) { console.log('PROBLEMS\n' + out.bad.join('\n')); process.exit(1); } console.log('all sound checks pass');
