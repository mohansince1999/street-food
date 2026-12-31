// Pull frames out of the reference video with headless Chrome (no ffmpeg on this machine).
// node extract.mjs <video> <outDir> [--from 0] [--to 1199] [--every 1] [--list 1,2,3] [--crop x,y,w,h] [--scale 1] [--fmt jpg|png|webp] [--q 0.93]
import { createRequire } from 'node:module';
import http from 'node:http';
import fs from 'node:fs';
import path from 'node:path';
const require = createRequire('/var/www/html/selva/agent-deck-study/rebuild/package.json');
const { chromium } = require('playwright-core');
const [video, outDir, ...rest] = process.argv.slice(2);
const opt = {};
for (let i = 0; i < rest.length; i += 2) opt[rest[i].replace(/^--/, '')] = rest[i + 1];
const FPS = 30;
const from = parseInt(opt.from ?? '0', 10);
const to = parseInt(opt.to ?? '1199', 10);
const every = parseInt(opt.every ?? '1', 10);
const scale = parseFloat(opt.scale ?? '1');
const fmt = opt.fmt ?? 'jpg';
const q = parseFloat(opt.q ?? '0.93');
const crop = opt.crop ? opt.crop.split(',').map(Number) : null;
const list = opt.list ? opt.list.split(',').map(Number) : null;
fs.mkdirSync(outDir, { recursive: true });
const size = fs.statSync(video).size;
const server = http.createServer((req, res) => {
  if (req.url.startsWith('/v.mp4')) {
    const m = req.headers.range && /bytes=(\d+)-(\d*)/.exec(req.headers.range);
    const start = m ? parseInt(m[1], 10) : 0;
    const end = m && m[2] ? parseInt(m[2], 10) : size - 1;
    res.writeHead(m ? 206 : 200, {
      'Content-Type': 'video/mp4',
      'Accept-Ranges': 'bytes',
      'Content-Length': end - start + 1,
      ...(m ? { 'Content-Range': `bytes ${start}-${end}/${size}` } : {}),
    });
    fs.createReadStream(video, { start, end }).pipe(res);
  } else {
    res.writeHead(200, { 'Content-Type': 'text/html' });
    res.end('<!doctype html><video id="v" src="/v.mp4" muted preload="auto"></video><canvas id="c"></canvas>');
  }
});
await new Promise((r) => server.listen(0, '127.0.0.1', r));
const browser = await chromium.launch({ executablePath: '/usr/bin/google-chrome', headless: true });
const page = await browser.newPage();
await page.goto(`http://127.0.0.1:${server.address().port}/`);
await page.evaluate(() => new Promise((res) => { const v = document.getElementById('v'); if (v.readyState >= 2) res(); else v.addEventListener('loadeddata', res, { once: true }); }));
const idx = list ?? [];
if (!list) for (let n = from; n <= to; n += every) idx.push(n);
const mime = fmt === 'png' ? 'image/png' : fmt === 'webp' ? 'image/webp' : 'image/jpeg';
let count = 0;
for (const n of idx) {
  const t = (n + 0.5) / FPS;
  const dataUrl = await page.evaluate(async ({ t, scale, mime, q, crop }) => {
    const v = document.getElementById('v');
    const c = document.getElementById('c');
    await new Promise((resolve) => {
      let done = false;
      const fin = () => { if (!done) { done = true; resolve(); } };
      v.addEventListener('seeked', fin, { once: true });
      setTimeout(fin, 4000);
      v.currentTime = t;
    });
    await new Promise((r) => setTimeout(r, 25));
    const [sx, sy, sw, sh] = crop ?? [0, 0, v.videoWidth, v.videoHeight];
    c.width = Math.round(sw * scale);
    c.height = Math.round(sh * scale);
    const ctx = c.getContext('2d');
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(v, sx, sy, sw, sh, 0, 0, c.width, c.height);
    return c.toDataURL(mime, q);
  }, { t, scale, mime, q, crop });
  fs.writeFileSync(path.join(outDir, `f_${String(n).padStart(4, '0')}.${fmt}`), Buffer.from(dataUrl.split(',')[1], 'base64'));
  if (++count % 300 === 0) console.log('done', count);
}
console.log('WROTE', count);
await browser.close();
server.close();
