// node render.js <tl.json> <arts.json> <meta.json> <framesDir>   (env STILLS=1.2,5 renders only those seconds; FPS default 30)
// Draws each frame of page.html with Playwright. Exits 2 when a scene throws or text does not fit.
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const [tlP, artsP, metaP, FR] = process.argv.slice(2); const tl = JSON.parse(fs.readFileSync(tlP)), arts = JSON.parse(fs.readFileSync(artsP)), meta = JSON.parse(fs.readFileSync(metaP));
const FPS = +(process.env.FPS || 30); fs.mkdirSync(FR, { recursive: true });
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.join(__dirname, 'page.html')); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(800);
  try { await p.evaluate(([tl, arts, meta]) => setup(tl, arts, meta), [tl, arts, meta]); } catch (e) { console.error(e.message); process.exit(2); }
  const only = process.env.STILLS ? process.env.STILLS.split(',').map(Number) : null; const N = Math.ceil(tl.total * FPS); const probs = new Set();
  for (let f = 0; f < N; f++) {
    const T = f / FPS; const still = only && only.find(x => Math.abs(x - T) < .5 / FPS); if (only && still === undefined) { if (f % 6) continue; }
    try { await p.evaluate(T => setT(T), T); } catch (e) { console.error('frame', T.toFixed(2), e.message); process.exit(2); }
    (await p.evaluate(() => check())).forEach(x => probs.add(x + ' (line ' + tl.lines.findIndex(l => T < l.end) + ')'));
    if (!only || still !== undefined) await p.screenshot({ path: path.join(FR, (only ? 'still-' + T.toFixed(1) : String(f).padStart(5, '0')) + '.jpg'), type: 'jpeg', quality: 92 });
  }
  await b.close();
  if (errs.length) { console.error('page errors:', errs.slice(0, 5)); process.exit(2); }
  if (probs.size) { console.error('layout problems:', [...probs]); process.exit(2); }
  console.log('frames ok', N);
})();
