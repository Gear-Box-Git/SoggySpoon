// Bundles the game into dist/: one page, one script, one stylesheet and the assets it needs offline.
import { build, context } from 'esbuild';
import { cpSync, mkdirSync, rmSync, writeFileSync, readFileSync } from 'node:fs';
const serve = process.argv.includes('--serve'), dev = serve || process.argv.includes('--dev');
rmSync('dist', { recursive: true, force: true }); mkdirSync('dist', { recursive: true });
cpSync('assets', 'dist/assets', { recursive: true });
cpSync('src/index.html', 'dist/index.html');
cpSync('src/ui/style.css', 'dist/style.css');
const version = JSON.parse(readFileSync('package.json', 'utf8')).version;
const opt = {
  entryPoints: { game: 'src/main.ts', ...(dev ? { sheet: 'src/dev/sheet.ts' } : {}) }, outdir: 'dist', bundle: true, format: 'iife',
  target: ['chrome80'], minify: !dev, sourcemap: dev ? 'inline' : false, legalComments: 'none',
  define: { VERSION: JSON.stringify(version), DEV: JSON.stringify(dev) },
};
if (dev) writeFileSync('dist/sheet.html', '<!doctype html><meta charset=utf8><body style="margin:0"><canvas id=c></canvas><script src=sheet.js></script>');
if (serve) { const c = await context(opt); await c.watch(); const s = await c.serve({ servedir: 'dist', port: 5173 }); console.log('http://localhost:' + s.port); }
else { await build(opt); console.log('built dist/'); }
