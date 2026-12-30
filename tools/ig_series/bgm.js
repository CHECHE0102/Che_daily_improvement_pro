// node bgm.js <repoRoot> <out.webm> <seconds> [track]  — records the game's own music (index.html WebAudio synth, effects off)
const { chromium } = require('playwright'); const http = require('http'), fs = require('fs'), path = require('path');
const [ROOT, OUT, SEC, TRACK] = process.argv.slice(2);
const srv = http.createServer((q, r) => { let f = path.join(ROOT, decodeURIComponent(q.url.split('?')[0])); if (f.endsWith('/')) f += 'index.html';
  fs.readFile(f, (e, d) => { if (e) { r.writeHead(404); r.end(); return; } r.writeHead(200, { 'Content-Type': f.endsWith('.html') ? 'text/html' : f.endsWith('.js') ? 'text/javascript' : 'application/octet-stream' }); r.end(d); }); }).listen(0, '127.0.0.1');  // any free port: several builds run at once
(async () => {
  const b = await chromium.launch({ args: ['--autoplay-policy=no-user-gesture-required'] }); const p = await b.newPage();
  await p.goto(`http://127.0.0.1:${srv.address().port}/index.html`, { waitUntil: 'domcontentloaded' }); await p.waitForTimeout(4000);
  await p.evaluate(tr => { SND.opt.sfx = false; SND.opt.music = true; const c = sndInit(); const d = c.createMediaStreamDestination(); SND.master.connect(d);
    window.__ch = []; const r = new MediaRecorder(d.stream, { mimeType: 'audio/webm;codecs=opus', audioBitsPerSecond: 192000 }); r.ondataavailable = e => { if (e.data.size) __ch.push(e.data); }; window.__r = r;
    SND.track = null; musicPlay(tr); r.start(500); }, TRACK || 'town');
  await p.waitForTimeout(+SEC * 1000);
  const b64 = await p.evaluate(() => new Promise(ok => { __r.onstop = async () => { const buf = new Uint8Array(await new Blob(__ch).arrayBuffer()); let s = ''; for (let i = 0; i < buf.length; i += 32768) s += String.fromCharCode.apply(null, buf.subarray(i, i + 32768)); ok(btoa(s)); }; __r.stop(); }));
  fs.writeFileSync(OUT, Buffer.from(b64, 'base64')); await b.close(); srv.close(); process.exit(0);
})().catch(e => { console.error(e); process.exit(1); });
