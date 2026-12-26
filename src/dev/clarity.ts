// Dev only: puts one ingredient at a time in the real tub so tools/clarity.mjs can measure how well it reads.
import { ING_IDS, ING } from '../core/ingredients.ts';
import type { App } from '../ui/app.ts';
import { PlayScreen } from '../ui/play.ts';
import { Rng } from '../core/rng.ts';
import type { Level } from '../core/levels.ts';
export function clarity(app: App) {
  const orders = ING_IDS.map((i) => ({ items: [i] }));
  const level: Level = { id: 'x', seed: 1, mood: 'Calm', orders: [...orders], rules: {} };
  const s = new PlayScreen(app, { key: 'x', level, title: 'x', sub: '', look: { stop: 0, cabin: '#1f5b45', stripe: '#d8412f' }, tune: '', refits: {}, onWin() {}, onQuit() {} });
  app.go(s); const g = s.g, t = g.tub, gl = app.r.getContext();
  const grab = () => { s.view.actors.forEach((a, k) => { a.phase = t.inTub[k] ? 'tub' : 'gone'; a.mesh.visible = !!t.inTub[k]; }); s.view.update(0); app.r.render(s.view.scene, s.view.cam); const w = gl.drawingBufferWidth, h = gl.drawingBufferHeight, b = new Uint8Array(w * h * 4); gl.readPixels(0, 0, w, h, gl.RGBA, gl.UNSIGNED_BYTE, b); return { b, w, h }; };
  t.inTub.fill(0); const bgWet = grab(); t.water = t.waterTarget = 0; const bgDry = grab();
  const F = (b: Uint8Array, i: number) => { const f = (v: number) => { v /= 255; return v <= 0.04045 ? v / 12.92 : ((v + 0.055) / 1.055) ** 2.4; }; const r = f(b[i]), g = f(b[i + 1]), l = f(b[i + 2]); const q = (v: number) => (v > 0.008856 ? Math.cbrt(v) : 7.787 * v + 16 / 116); const X = q((0.4124 * r + 0.3576 * g + 0.1805 * l) / 0.9505), Y = q(0.2126 * r + 0.7152 * g + 0.0722 * l), Z = q((0.0193 * r + 0.1192 * g + 0.9505 * l) / 1.089); return [116 * Y - 16, 500 * (X - Y), 200 * (Y - Z)]; };
  return (id: string, seed: number, wet: boolean) => {
    const i = t.types.indexOf(id as never), r = new Rng(seed * 77 + 5); t.inTub.fill(0); t.inTub[i] = 1; t.water = t.waterTarget = wet ? 1.5 : 0; t.rng = r;
    t.place(i, true); if (wet) t.floats[i] = 0;     // hold everything under, floating kinds too
    for (let k = 0; k < 200; k++) t.step();
    t.floats[i] = ING[t.types[i]].floats ? 1 : 0;
    const bg = wet ? bgWet : bgDry, { b, w, h } = grab(); let n = 0, sx = 0, sy = 0, sxx = 0, syy = 0, sxy = 0; const hist = new Array(125).fill(0), m = [0, 0, 0], under = [0, 0, 0], ds: number[] = [];
    for (let y = 0; y < h; y++) for (let x = 0; x < w; x++) { const p = (y * w + x) * 4, d = Math.abs(b[p] - bg.b[p]) + Math.abs(b[p + 1] - bg.b[p + 1]) + Math.abs(b[p + 2] - bg.b[p + 2]); if (d < 40) continue; const L = F(b, p), U = F(bg.b, p), dark = L[0] < U[0] * 0.92 && Math.hypot(L[1] - U[1], L[2] - U[2]) < 9; if (dark) continue; n++; sx += x; sy += y; sxx += x * x; syy += y * y; sxy += x * y; for (let c = 0; c < 3; c++) { m[c] += L[c]; under[c] += U[c]; } ds.push(Math.hypot(L[0] - U[0], L[1] - U[1], L[2] - U[2])); const q = (v: number, a: number, z: number) => Math.max(0, Math.min(4, Math.floor(((v - a) / (z - a)) * 5))); hist[q(L[0], 15, 100) * 25 + q(L[1], -55, 70) * 5 + q(L[2], -45, 80)]++; }
    if (!n) return null;
    const cx = sx / n, cy = sy / n, a = sxx / n - cx * cx, c = syy / n - cy * cy, d = sxy / n - cx * cy, q = Math.sqrt((a - c) ** 2 / 4 + d * d), long = Math.sqrt((a + c) / 2 + q) / Math.sqrt(Math.max(1, (a + c) / 2 - q));
    ds.sort((x, y) => x - y);
    return { n, mean: m.map((v) => v / n), dE: ds[ds.length >> 1], hist: hist.map((v) => v / n), long, w: Math.sqrt(n) / app.r.getPixelRatio() };
  };
}
