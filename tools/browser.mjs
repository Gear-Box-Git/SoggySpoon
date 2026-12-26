// Opens the built game in a headless phone or tablet for screenshots and play-throughs.
import { chromium } from 'playwright-core';
import http from 'node:http';
import { readFileSync, existsSync } from 'node:fs';
import { extname } from 'node:path';
const T = { '.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.png': 'image/png', '.webp': 'image/webp', '.woff2': 'font/woff2', '.ogg': 'audio/ogg', '.json': 'application/json', '.svg': 'image/svg+xml' };
export async function server() {
  const s = http.createServer((q, r) => { const p = 'dist' + decodeURIComponent(q.url.split('?')[0]).replace(/\/$/, '/index.html').replace(/\.\./g, ''); if (!existsSync(p)) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'content-type': T[extname(p)] ?? 'application/octet-stream' }); r.end(readFileSync(p)); });
  await new Promise((k) => s.listen(0, k));
  return { url: 'http://localhost:' + s.address().port + '/', close: () => s.close() };
}
export async function open({ w = 360, h = 740, dpr = 2, path = '', touch = true, init } = {}) {
  const s = await server();
  const b = await chromium.launch({ executablePath: process.env.CHROME || '/usr/bin/google-chrome', args: ['--use-angle=swiftshader', '--enable-unsafe-swiftshader', '--ignore-gpu-blocklist', '--no-sandbox', '--autoplay-policy=no-user-gesture-required'] });
  const ctx = await b.newContext({ viewport: { width: w, height: h }, deviceScaleFactor: dpr, hasTouch: touch, isMobile: touch });
  const page = await ctx.newPage(); const errors = [];
  page.on('pageerror', (e) => { errors.push(String(e)); console.log('PAGE ERROR', e.stack ?? e); });
  page.on('console', (m) => { if (m.type() === 'error' || m.type() === 'warning') { const t = m.text(); if (/GPU stall|swiftshader/i.test(t) || /\.ogg/.test(m.location().url)) return; if (m.type() === 'error') errors.push(t); console.log('console', m.type(), t.slice(0, 600)); } });
  if (init) await page.addInitScript(init);
  await page.goto(s.url + path);
  return { page, ctx, b, errors, close: async () => { await b.close(); s.close(); } };
}
