// node render.js <tl.json> <arts.json> <framesDir> [chip] [cover.json coverOut.jpg]
// Draws each frame of page.html with Playwright (env STILLS=1.2,5 renders only those seconds; FPS default 30),
// then the title cover when cover.json is given. Exits 2 when a scene throws or text does not fit.
// Needs node modules playwright, d3-array, d3-geo, topojson-client, world-atlas (NODE_PATH).
const { chromium } = require('playwright'); const fs = require('fs'), path = require('path');
const [tlP, artsP, FR, chip, coverP, coverOut] = process.argv.slice(2);
const tl = JSON.parse(fs.readFileSync(tlP)), arts = JSON.parse(fs.readFileSync(artsP));
const FPS = +(process.env.FPS || 30); fs.mkdirSync(FR, { recursive: true });
const mod = f => { // find a file inside node_modules (package "exports" blocks require.resolve on dist files)
  const dirs = (process.env.NODE_PATH || '').split(path.delimiter).concat(module.paths);
  for (const d of dirs) if (d && fs.existsSync(path.join(d, f))) return path.join(d, f);
  throw new Error('missing node module file ' + f);
};
(async () => {
  const b = await chromium.launch(); const p = await b.newPage({ viewport: { width: 1080, height: 1920 } });
  const errs = []; p.on('pageerror', e => errs.push(e.message));
  await p.goto('file://' + path.join(__dirname, 'page.html')); await p.evaluate(() => document.fonts.ready); await p.waitForTimeout(500);
  for (const m of ['d3-array/dist/d3-array.min.js', 'd3-geo/dist/d3-geo.min.js', 'topojson-client/dist/topojson-client.min.js']) await p.addScriptTag({ path: mod(m) });
  const topo = JSON.parse(fs.readFileSync(mod('world-atlas/countries-50m.json')));
  try { await p.evaluate(([tl, arts, chip, topo]) => setup(tl, arts, chip, topojson.feature(topo, topo.objects.countries).features), [tl, arts, chip || '', topo]); } catch (e) { console.error(e.message); process.exit(2); }
  const only = process.env.STILLS ? process.env.STILLS.split(',').map(Number) : null; const N = Math.ceil(tl.total * FPS); const probs = new Set();
  for (let f = 0; f < N; f++) {
    const T = f / FPS; const still = only && only.find(x => Math.abs(x - T) < .5 / FPS); if (only && still === undefined) { if (f % 6) continue; }
    try { await p.evaluate(T => setT(T), T); } catch (e) { console.error('frame', T.toFixed(2), e.message); process.exit(2); }
    (await p.evaluate(() => check())).forEach(x => probs.add(x + ' (line ' + tl.lines.findIndex(l => T < l.end) + ')'));
    if (!only || still !== undefined) await p.screenshot({ path: path.join(FR, String(f).padStart(5, '0') + '.jpg'), type: 'jpeg', quality: 92 });
  }
  if (coverP) {
    try { await p.evaluate(c => setCover(c), JSON.parse(fs.readFileSync(coverP))); } catch (e) { console.error('cover', e.message); process.exit(2); }
    await p.screenshot({ path: coverOut, type: 'jpeg', quality: 92 });
  }
  await b.close();
  if (errs.length) { console.error('page errors:', errs.slice(0, 5)); process.exit(2); }
  if (probs.size) { console.error('layout problems:', [...probs]); process.exit(2); }
  console.log('frames ok', N);
})();
