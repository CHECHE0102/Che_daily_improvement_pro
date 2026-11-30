// node render.js <web_dir> <frames_dir> [fps] [t1 t2 ...]  — serves web_dir, renders page.html frame by frame via window.render(t)
const {chromium}=require('playwright'),http=require('http'),fs=require('fs'),path=require('path');
const [dir,out]=[process.argv[2],process.argv[3]],fps=+(process.argv[4]||30),only=process.argv.slice(5).map(Number);
const T={'.html':'text/html','.json':'application/json','.js':'text/javascript','.webp':'image/webp'};
const srv=http.createServer((q,r)=>{const f=path.join(dir,decodeURIComponent(q.url.split('?')[0]));fs.readFile(f,(e,b)=>{if(e){r.writeHead(404);return r.end()}r.writeHead(200,{'content-type':T[path.extname(f)]||'application/octet-stream'});r.end(b)})}).listen(0,async()=>{
 const port=srv.address().port;fs.mkdirSync(out,{recursive:true});const b=await chromium.launch();const p=await b.newPage({viewport:{width:1080,height:1920}});
 p.on('pageerror',e=>{console.error('page error',e.message);process.exit(1)});
 await p.goto(`http://localhost:${port}/page.html`);await p.waitForSelector('body[data-ready]',{timeout:90000});
 const TL=JSON.parse(fs.readFileSync(path.join(dir,'timeline.json')));const n=Math.ceil(TL.total*fps);
 const ts=only.length?only:[...Array(n).keys()].map(i=>i/fps);
 for(let i=0;i<ts.length;i++){await p.evaluate(t=>render(t),ts[i]);await p.screenshot({path:path.join(out,(only.length?'t'+ts[i]:String(i).padStart(5,'0'))+'.jpg'),type:'jpeg',quality:90})}
 await b.close();srv.close();console.log('frames',ts.length)});
