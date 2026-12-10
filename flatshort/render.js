// node flatshort/render.js  -> flatshort/out/goodbye.mp4
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path'), cp = require('child_process');
const D = __dirname, OUT = path.join(D, 'out'), FR = path.join(OUT, 'frames'); fs.rmSync(FR, { recursive: true, force: true }); fs.mkdirSync(FR, { recursive: true });
const cfg = JSON.parse(fs.readFileSync(path.join(D, 'tts/lines.json'))), W = JSON.parse(fs.readFileSync(path.join(D, 'tts/out/words.json')));
const ZH = ['每天你都會說 <b>goodbye</b>（再見）。', '但它其實跟 <b>good</b>（好）沒有關係。', '四百多年前，大家說的是 <b>God be with you</b>。',
  "寫得太匆忙，就縮成一個字：<b>God b'wye</b>。", '大家也很愛說 <b>good day</b>、<b>good night</b>。', '於是 <b>God</b> 慢慢變成了 <b>good</b>。', '這就是 <b>goodbye</b> 的由來！', '每天學一個新單字，就在 BinBin。'];
const KEY = [['goodbye'], ['good'], ['god'], ['shrank'], ['good', 'day', 'night'], ['god', 'good'], ['goodbye'], ['binbin']];
const dur = p => +cp.execFileSync('ffprobe', ['-v', 'error', '-show_entries', 'format=duration', '-of', 'csv=p=0', p]).toString();
const norm = w => w.toLowerCase().replace(/[^a-z']/g, '');
const LEAD = .5, GAP = .25, END = 1.6; let t = LEAD; const lines = [], parts = [];
cfg.lines.forEach((txt, i) => {
  const mp3 = path.join(D, 'tts/out', i + '.mp3'), d = dur(mp3), toks = txt.split(' '), wb = W[i]; let j = 0;
  const words = toks.map(tk => { let q = wb.findIndex((x, k) => k >= j && norm(x.w) === norm(tk)); if (q < 0) q = Math.min(j, wb.length - 1); j = q + 1; return { w: tk, t: t + wb[q].t, k: KEY[i].includes(norm(tk)) }; });
  lines.push({ start: t, end: t + d + GAP, words, zh: ZH[i], scene: i }); parts.push([mp3, t]); t += d + GAP;
});
lines[lines.length - 1].end += END; const total = t + END; const FPS = 30;
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  await p.goto('file://' + path.join(D, 'page.html')); await p.evaluate(() => document.fonts.ready);
  await p.evaluate(tl => { TL = tl; }, { lines, total });
  const only = process.env.STILLS ? process.env.STILLS.split(',').map(Number) : null;
  const N = Math.ceil(total * FPS);
  for (let f = 0; f < N; f++) {
    const T = f / FPS; if (only && !only.some(x => Math.abs(x - T) < .5 / FPS)) continue;
    await p.evaluate(T => setT(T), T);
    await p.screenshot({ path: path.join(FR, String(f).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 92 });
  }
  await b.close(); if (only) return;
  const inputs = parts.flatMap(([m]) => ['-i', m]); const delays = parts.map(([, s], i) => `[${i + 1}]adelay=${Math.round(s * 1000)}:all=1[a${i}]`).join(';');
  cp.execFileSync('ffmpeg', ['-y', '-v', 'error', '-framerate', String(FPS), '-i', path.join(FR, '%05d.jpg'), ...inputs, '-filter_complex',
    delays + ';' + parts.map((_, i) => `[a${i}]`).join('') + `amix=inputs=${parts.length}:normalize=0,apad[a]`, '-map', '0:v', '-map', '[a]', '-shortest',
    '-c:v', 'libx264', '-pix_fmt', 'yuv420p', '-crf', '20', '-c:a', 'aac', '-b:a', '160k', path.join(OUT, 'goodbye.mp4')], { stdio: 'inherit' });
  console.log('total', total.toFixed(1));
})();
