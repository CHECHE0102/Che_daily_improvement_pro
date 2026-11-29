// node render.js <outdir> [fps] [t1 t2 ...]  — frames via window.render(t)
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const dir=__dirname,out=process.argv[2],fps=+(process.argv[3]||30),only=process.argv.slice(4).map(Number);
const T={".html":"text/html",".json":"application/json",".webp":"image/webp"};
const srv=http.createServer((q,r)=>{const f=path.join(dir,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':T[path.extname(f)]||'application/octet-stream'});r.end(b)})}).listen(8811,async()=>{
 fs.mkdirSync(out,{recursive:true});const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});
 await p.goto('http://localhost:8811/page.html');await p.waitForSelector('body[data-ready]',{timeout:60000});
 const TL=JSON.parse(fs.readFileSync(path.join(dir,'timeline.json')));const n=Math.ceil(TL.total*fps);
 const ts=only.length?only:[...Array(n).keys()].map(i=>i/fps);
 for(let i=0;i<ts.length;i++){await p.evaluate(t=>render(t),ts[i]);await p.screenshot({path:path.join(out,(only.length?'t'+ts[i]:String(i).padStart(5,'0'))+'.jpg'),type:'jpeg',quality:92})}
 await b.close();srv.close();console.log('frames',ts.length)});
