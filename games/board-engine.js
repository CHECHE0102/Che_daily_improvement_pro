/* BinBin classic board games: rules + computer players (no DOM). Loaded by games/board.js; also runs in node for tests.
   Every game has the same shape:
     init(o) → state · turn(s) → seat to move · moves(s) → legal move strings · play(s,m) → new state (s is never changed)
     over(s) → null | {w: winning seat (-1 = draw), why} · ai(s, level 0|1|2) → move string
   Move strings are what online rooms store, so a game is rebuilt by replaying them.  "x<seat>" = that seat resigns. */
(function(){
"use strict";
const rnd=a=>a[Math.floor(Math.random()*a.length)];
const now=()=>Date.now();

/* ================= 西洋棋 chess ================= */
const CS=(()=>{
  const KN=[[-2,-1],[-2,1],[-1,-2],[-1,2],[1,-2],[1,2],[2,-1],[2,1]], KG=[[-1,-1],[-1,0],[-1,1],[0,-1],[0,1],[1,-1],[1,0],[1,1]];
  const DI=[[-1,-1],[-1,1],[1,-1],[1,1]], OR=[[-1,0],[1,0],[0,-1],[0,1]];
  const at=(r,c)=>r>=0&&r<8&&c>=0&&c<8?r*8+c:-1;
  const side=p=>!p?-1:p===p.toUpperCase()?0:1;
  const sq=i=>"abcdefgh"[i&7]+(8-(i>>3)), unsq=s=>(8-(+s[1]))*8+"abcdefgh".indexOf(s[0]);
  function init(){ const b=[..."rnbqkbnr","pppppppp",...Array(32).fill(""),"PPPPPPPP","RNBQKBNR"].flatMap(x=>x.length>1?[...x]:[x]);
    const s={b, t:0, cr:"KQkq", ep:-1, h:0, n:0, last:null, rep:{}, res:[]}; s.rep[key(s)]=1; return s; }
  const key=s=>s.b.map(p=>p||".").join("")+s.t+s.cr+s.ep;
  function attacked(b,i,by){ const r=i>>3, c=i&7;
    const pr=by===0?r+1:r-1, P=by===0?"P":"p"; for(const dc of [-1,1]){ const j=at(pr,c+dc); if(j>=0&&b[j]===P) return true; }
    const n=by===0?"N":"n"; for(const [dr,dc] of KN){ const j=at(r+dr,c+dc); if(j>=0&&b[j]===n) return true; }
    const k=by===0?"K":"k"; for(const [dr,dc] of KG){ const j=at(r+dr,c+dc); if(j>=0&&b[j]===k) return true; }
    const BQ=by===0?"BQ":"bq", RQ=by===0?"RQ":"rq";
    for(const [D,set] of [[DI,BQ],[OR,RQ]]) for(const [dr,dc] of D){ let rr=r+dr, cc=c+dc; while(rr>=0&&rr<8&&cc>=0&&cc<8){ const p=b[rr*8+cc]; if(p){ if(set.includes(p)) return true; break; } rr+=dr; cc+=dc; } }
    return false; }
  const kingAt=(b,t)=>b.indexOf(t===0?"K":"k");
  const inCheck=(s,t=s.t)=>attacked(s.b,kingAt(s.b,t),1-t);
  function pseudo(s){ const b=s.b, t=s.t, out=[];
    for(let i=0;i<64;i++){ const p=b[i]; if(!p||side(p)!==t) continue; const r=i>>3, c=i&7, u=p.toUpperCase();
      const add=(j,pr)=>out.push({f:i,t:j,pr:pr||""});
      if(u==="P"){ const d=t===0?-1:1, st=t===0?6:1, last=t===0?0:7, j=at(r+d,c);
        const push=j2=>{ if((j2>>3)===last) for(const q of "qrbn") add(j2,q); else add(j2); };
        if(j>=0&&!b[j]){ push(j); const j2=at(r+2*d,c); if(r===st&&!b[j2]) add(j2); }
        for(const dc of [-1,1]){ const k=at(r+d,c+dc); if(k<0) continue; if((b[k]&&side(b[k])!==t)||k===s.ep) push(k); } continue; }
      if(u==="N"||u==="K"){ for(const [dr,dc] of (u==="N"?KN:KG)){ const j=at(r+dr,c+dc); if(j>=0&&side(b[j])!==t) add(j); }
        if(u==="K"){ const home=t===0?60:4, R=t===0?"R":"r", cK=t===0?"K":"k", cQ=t===0?"Q":"q";
          if(i===home&&!attacked(b,home,1-t)){
            if(s.cr.includes(cK)&&b[home+3]===R&&!b[home+1]&&!b[home+2]&&!attacked(b,home+1,1-t)&&!attacked(b,home+2,1-t)) add(home+2);
            if(s.cr.includes(cQ)&&b[home-4]===R&&!b[home-1]&&!b[home-2]&&!b[home-3]&&!attacked(b,home-1,1-t)&&!attacked(b,home-2,1-t)) add(home-2); } }
        continue; }
      const dirs=u==="B"?DI:u==="R"?OR:[...DI,...OR];
      for(const [dr,dc] of dirs){ let rr=r+dr, cc=c+dc; while(rr>=0&&rr<8&&cc>=0&&cc<8){ const j=rr*8+cc; if(b[j]){ if(side(b[j])!==t) add(j); break; } add(j); rr+=dr; cc+=dc; } } }
    return out; }
  // fast=true: for the computer's search (no repetition table, no history)
  function make(s,m,fast){ const b=s.b.slice(), p=b[m.f], u=p.toUpperCase(), t=s.t; let cap=b[m.t];
    b[m.t]=m.pr?(t===0?m.pr.toUpperCase():m.pr):p; b[m.f]="";
    if(u==="P"&&m.t===s.ep&&!cap){ const k=m.t+(t===0?8:-8); cap=b[k]; b[k]=""; }
    if(u==="K"&&Math.abs(m.t-m.f)===2){ if(m.t>m.f){ b[m.f+1]=b[m.f+3]; b[m.f+3]=""; } else { b[m.f-1]=b[m.f-4]; b[m.f-4]=""; } }
    let cr=s.cr; if(cr){ const drop=x=>{ cr=cr.replace(x,""); };
      if(p==="K"){ drop("K"); drop("Q"); } if(p==="k"){ drop("k"); drop("q"); }
      for(const [i,x] of [[63,"K"],[56,"Q"],[7,"k"],[0,"q"]]) if(m.f===i||m.t===i) drop(x); }
    const ns={b, t:1-t, cr, ep:u==="P"&&Math.abs(m.t-m.f)===16?(m.t+m.f)/2:-1, h:u==="P"||cap?0:s.h+1, n:s.n+1, last:[m.f,m.t], cap:!!cap, res:s.res};
    if(!fast){ ns.rep={...s.rep}; const k=key(ns); ns.rep[k]=(ns.rep[k]||0)+1; } return ns; }
  function legal(s){ return pseudo(s).filter(m=>{ const n=make(s,m,true); return !attacked(n.b,kingAt(n.b,s.t),1-s.t); }); }
  const mstr=m=>sq(m.f)+sq(m.t)+(m.pr||"");
  const moves=s=>s.res.length?[]:legal(s).map(mstr);
  function play(s,str){ if(str[0]==="x") return {...s, res:[...s.res,+str.slice(1)]};
    const m=legal(s).find(x=>mstr(x)===str); if(!m) throw new Error("illegal "+str); return make(s,m); }
  function insufficient(b){ const ps=b.filter(p=>p&&p.toUpperCase()!=="K"); if(!ps.length) return true;
    if(ps.length===1&&"NBnb".includes(ps[0])) return true; return false; }
  function over(s){ if(s.res.length) return {w:1-s.res[0], why:"resign"};
    if(!legal(s).length) return inCheck(s)?{w:1-s.t, why:"mate"}:{w:-1, why:"stalemate"};
    if(s.h>=100) return {w:-1, why:"fifty"}; if(insufficient(s.b)) return {w:-1, why:"material"};
    if(Object.values(s.rep).some(v=>v>=3)) return {w:-1, why:"repeat"}; return null; }
  /* ----- computer: alpha-beta + piece-square tables ----- */
  const V={P:100,N:320,B:330,R:500,Q:900,K:0};
  const PST={ // white's view, index 0 = a8
    P:[0,0,0,0,0,0,0,0,50,50,50,50,50,50,50,50,10,10,20,30,30,20,10,10,5,5,10,25,25,10,5,5,0,0,0,20,20,0,0,0,5,-5,-10,0,0,-10,-5,5,5,10,10,-20,-20,10,10,5,0,0,0,0,0,0,0,0],
    N:[-50,-40,-30,-30,-30,-30,-40,-50,-40,-20,0,0,0,0,-20,-40,-30,0,10,15,15,10,0,-30,-30,5,15,20,20,15,5,-30,-30,0,15,20,20,15,0,-30,-30,5,10,15,15,10,5,-30,-40,-20,0,5,5,0,-20,-40,-50,-40,-30,-30,-30,-30,-40,-50],
    B:[-20,-10,-10,-10,-10,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,10,10,5,0,-10,-10,5,5,10,10,5,5,-10,-10,0,10,10,10,10,0,-10,-10,10,10,10,10,10,10,-10,-10,5,0,0,0,0,5,-10,-20,-10,-10,-10,-10,-10,-10,-20],
    R:[0,0,0,0,0,0,0,0,5,10,10,10,10,10,10,5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,-5,0,0,0,0,0,0,-5,0,0,0,5,5,0,0,0],
    Q:[-20,-10,-10,-5,-5,-10,-10,-20,-10,0,0,0,0,0,0,-10,-10,0,5,5,5,5,0,-10,-5,0,5,5,5,5,0,-5,0,0,5,5,5,5,0,-5,-10,5,5,5,5,5,0,-10,-10,0,5,0,0,0,0,-10,-20,-10,-10,-5,-5,-10,-10,-20],
    K:[-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-30,-40,-40,-50,-50,-40,-40,-30,-20,-30,-30,-40,-40,-30,-30,-20,-10,-20,-20,-20,-20,-20,-20,-10,20,20,0,0,0,0,20,20,20,30,10,0,0,10,30,20]};
  function evalW(b){ let v=0; for(let i=0;i<64;i++){ const p=b[i]; if(!p) continue; const u=p.toUpperCase(); if(p===u) v+=V[u]+PST[u][i]; else v-=V[u]+PST[u][(7-(i>>3))*8+(i&7)]; } return v; }
  const MATE=1e6;
  function search(s,depth,a,bb,ply,T){ if(++T.n%512===0&&now()>T.end) T.stop=true; if(T.stop) return 0;
    const ms=legal(s); if(!ms.length) return inCheck(s)?-MATE+ply:0; if(s.h>=100) return 0;
    if(depth<=0) return quies(s,a,bb,T,0);
    order(s,ms); let best=-Infinity;
    for(const m of ms){ const n=make(s,m,true); let v=-search(n,depth-1,-bb,-a,ply+1,T); if(T.stop) return 0; if(ply===0&&T.rep&&T.rep[key(n)]&&v>-200) v-=40; if(v>best){ best=v; if(ply===0) T.best=m; } if(v>a) a=v; if(a>=bb) break; }
    return best; }
  function quies(s,a,bb,T,d){ const sv=(s.t===0?1:-1)*evalW(s.b); if(sv>=bb) return sv; if(sv>a) a=sv; if(d>=4) return sv;
    const ms=pseudo(s).filter(m=>s.b[m.t]||m.pr); order(s,ms);
    for(const m of ms){ const n=make(s,m,true); if(attacked(n.b,kingAt(n.b,s.t),1-s.t)) continue; const v=-quies(n,-bb,-a,T,d+1); if(v>=bb) return v; if(v>a) a=v; } return a; }
  function order(s,ms){ const val=m=>(s.b[m.t]?10*V[s.b[m.t].toUpperCase()]-V[s.b[m.f].toUpperCase()]/10:0)+(m.pr==="q"?800:0)+(T0.pv&&mstr(m)===T0.pv?1e5:0); ms.sort((x,y)=>val(y)-val(x)); }
  const T0={pv:null};
  function ai(s,level){ const ms=legal(s); if(!ms.length) return null; if(ms.length===1) return mstr(ms[0]);
    if(level===0){ // easy: one move deep, often a so-so move
      const sc=ms.map(m=>({m, v:-(s.t===0?-1:1)*-evalW(make(s,m,true).b)*(s.t===0?1:-1)+Math.random()*120}));
      sc.forEach(o=>{ const n=make(s,o.m,true); o.v=(s.t===0?1:-1)*evalW(n.b)+Math.random()*160; if(!legal(n).length&&inCheck(n)) o.v+=MATE; });
      sc.sort((x,y)=>y.v-x.v); return mstr(rnd(sc.slice(0,Math.min(3,sc.length))).m); }
    const T={n:0, end:now()+(level===1?500:1500), stop:false, best:null, rep:s.rep}; let pick=null; T0.pv=null;
    for(let d=1; d<=(level===1?3:6); d++){ T.stop=false; T.best=null; search(s,d,-Infinity,Infinity,0,T); if(T.stop&&!T.best) break; if(T.best){ pick=T.best; T0.pv=mstr(pick); } if(T.stop||now()>T.end) break; }
    return mstr(pick||rnd(ms)); }
  function fen(f){ const [pos,t,cr,ep]=f.split(" "), b=[]; for(const ch of pos.replace(/\//g,"")) if(/\d/.test(ch)) for(let k=0;k<+ch;k++) b.push(""); else b.push(ch);
    const s={b, t:t==="w"?0:1, cr:cr==="-"?"":cr, ep:ep==="-"?-1:unsq(ep), h:0, n:0, last:null, rep:{}, res:[]}; s.rep[key(s)]=1; return s; }
  function perft(s,d){ if(d===0) return 1; let n=0; for(const m of legal(s)) n+=perft(make(s,m,true),d-1); return n; }
  return {init, turn:s=>s.t, moves, play, over, ai, inCheck, sq, unsq, seats:2, legalFrom:(s,i)=>s.res.length?[]:legal(s).filter(m=>m.f===i), mstr, fen, perft};
})();

/* ================= 象棋 xiangqi ================= */
const XQ=(()=>{
  // 9 files × 10 ranks, index r*9+c, r=0 = black's back rank (top). Red (side 0, uppercase) moves first.
  const at=(r,c)=>r>=0&&r<10&&c>=0&&c<9?r*9+c:-1, side=p=>!p?-1:p===p.toUpperCase()?0:1;
  const inPal=(r,c,t)=>c>=3&&c<=5&&(t===0?r>=7:r<=2), ownHalf=(r,t)=>t===0?r>=5:r<=4, crossed=(r,t)=>t===0?r<=4:r>=5;
  const OR=[[-1,0],[1,0],[0,-1],[0,1]], DI=[[-1,-1],[-1,1],[1,-1],[1,1]];
  const key=s=>s.b.map(p=>p||".").join("")+s.t;
  function init(){ const b=Array(90).fill(""), put=(r,row)=>[...row].forEach((p,c)=>{ if(p!==".") b[r*9+c]=p; });
    put(0,"rnbakabnr"); put(2,".c.....c."); put(3,"p.p.p.p.p"); put(6,"P.P.P.P.P"); put(7,".C.....C."); put(9,"RNBAKABNR");
    const s={b, t:0, h:0, n:0, last:null, rep:{}, res:[]}; s.rep[key(s)]=1; return s; }
  const kingAt=(b,t)=>b.indexOf(t===0?"K":"k");
  function attacked(b,i,by){ const r=Math.floor(i/9), c=i%9;   // is square i attacked by side `by` (includes the flying-general rule)
    const R=by===0?"R":"r", C=by===0?"C":"c", K=by===0?"K":"k", N=by===0?"N":"n", P=by===0?"P":"p";
    for(const [dr,dc] of OR){ let rr=r+dr, cc=c+dc, screen=false;
      while(rr>=0&&rr<10&&cc>=0&&cc<9){ const p=b[rr*9+cc]; if(p){ if(!screen){ if(p===R||(p===K&&dc===0)) return true; screen=true; } else { if(p===C) return true; break; } } rr+=dr; cc+=dc; } }
    for(const [dr,dc] of [[-2,-1],[-2,1],[2,-1],[2,1],[-1,-2],[1,-2],[-1,2],[1,2]]){ const j=at(r+dr,c+dc); if(j<0||b[j]!==N) continue;
      const leg=Math.abs(dr)===2?at(r+dr-Math.sign(dr),c+dc):at(r+dr,c+dc-Math.sign(dc)); if(!b[leg]) return true; }
    const fw=by===0?1:-1; // an enemy pawn attacks from the square "behind" us in its forward direction
    { const j=at(r+fw,c); if(j>=0&&b[j]===P) return true; }
    for(const dc of [-1,1]){ const j=at(r,c+dc); if(j>=0&&b[j]===P&&crossed(r,by)) return true; }
    return false; }
  function pseudo(s){ const b=s.b, t=s.t, out=[];
    for(let i=0;i<90;i++){ const p=b[i]; if(!p||side(p)!==t) continue; const r=Math.floor(i/9), c=i%9, u=p.toUpperCase();
      const add=j=>{ if(j>=0&&side(b[j])!==t) out.push({f:i,t:j}); };
      if(u==="R"||u==="C"){ for(const [dr,dc] of OR){ let rr=r+dr, cc=c+dc, screen=false;
          while(rr>=0&&rr<10&&cc>=0&&cc<9){ const j=rr*9+cc;
            if(!screen){ if(b[j]){ if(u==="R") add(j); else screen=true; if(u==="R") break; } else add(j); }
            else if(b[j]){ if(side(b[j])!==t) add(j); break; }
            rr+=dr; cc+=dc; } } }
      else if(u==="N"){ for(const [dr,dc] of OR){ if(!b[at(r+dr,c+dc)]&&at(r+dr,c+dc)>=0){ if(dr) for(const x of [-1,1]) add(at(r+2*dr,c+x)); else for(const x of [-1,1]) add(at(r+x,c+2*dc)); } } }
      else if(u==="B"){ for(const [dr,dc] of DI){ const e=at(r+dr,c+dc), j=at(r+2*dr,c+2*dc); if(j>=0&&!b[e]&&ownHalf(r+2*dr,t)) add(j); } }
      else if(u==="A"){ for(const [dr,dc] of DI) if(inPal(r+dr,c+dc,t)) add(at(r+dr,c+dc)); }
      else if(u==="K"){ for(const [dr,dc] of OR) if(inPal(r+dr,c+dc,t)) add(at(r+dr,c+dc)); }
      else if(u==="P"){ add(at(r+(t===0?-1:1),c)); if(crossed(r,t)){ add(at(r,c-1)); add(at(r,c+1)); } } }
    return out; }
  function make(s,m,fast){ const b=s.b.slice(), cap=b[m.t]; b[m.t]=b[m.f]; b[m.f]="";
    const ns={b, t:1-s.t, h:cap?0:s.h+1, n:s.n+1, last:[m.f,m.t], cap:!!cap, res:s.res};
    if(!fast){ ns.rep={...s.rep}; const k=key(ns); ns.rep[k]=(ns.rep[k]||0)+1; } return ns; }
  const inCheck=(s,t=s.t)=>attacked(s.b,kingAt(s.b,t),1-t);
  function legal(s){ return pseudo(s).filter(m=>{ const n=make(s,m,true); return !attacked(n.b,kingAt(n.b,s.t),1-s.t); }); }
  const sq=i=>"abcdefghi"[i%9]+(9-Math.floor(i/9)), mstr=m=>sq(m.f)+sq(m.t), unsq=x=>(9-(+x[1]))*9+"abcdefghi".indexOf(x[0]);
  const moves=s=>s.res.length?[]:legal(s).map(mstr);
  function play(s,str){ if(str[0]==="x") return {...s, res:[...s.res,+str.slice(1)]};
    const m=legal(s).find(x=>mstr(x)===str); if(!m) throw new Error("illegal "+str); return make(s,m); }
  const canWin=b=>b.some(p=>p&&"RNCPrncp".includes(p));
  function over(s){ if(s.res.length) return {w:1-s.res[0], why:"resign"};
    if(!legal(s).length) return {w:1-s.t, why:inCheck(s)?"mate":"stuck"};   // in xiangqi a side with no legal move loses, even when not in check
    if(s.h>=120) return {w:-1, why:"fifty"}; if(!canWin(s.b)) return {w:-1, why:"material"};
    if(Object.values(s.rep).some(v=>v>=3)) return {w:-1, why:"repeat"}; return null; }
  /* computer */
  const V={R:900,C:450,N:400,B:200,A:200,P:100,K:0};
  function pval(u,r,c,t){ let v=V[u]; const fr=t===0?9-r:r;   // fr = how far forward (0 = own back rank)
    if(u==="P"){ if(fr>=5) v+=80+(c>=2&&c<=6?30:0)+(fr<9?10*(fr-5):-40); }
    else if(u==="N"||u==="C"){ v+=(c>=2&&c<=6?15:0)+(u==="N"?fr*4:0); }
    else if(u==="R"){ v+=fr>=4?20:0; }
    return v; }
  function evalR(b){ let v=0; for(let i=0;i<90;i++){ const p=b[i]; if(!p) continue; const u=p.toUpperCase(), t=p===u?0:1; const x=pval(u,Math.floor(i/9),i%9,t); v+=t===0?x:-x; } return v; }
  const MATE=1e6;
  function search(s,depth,a,bb,ply,T){ if(++T.n%512===0&&now()>T.end) T.stop=true; if(T.stop) return 0;
    const ms=legal(s); if(!ms.length) return -MATE+ply; if(s.h>=120) return 0;
    if(depth<=0) return quies(s,a,bb,T,0);
    order(s,ms); let best=-Infinity;
    for(const m of ms){ const n=make(s,m,true); let v=-search(n,depth-1,-bb,-a,ply+1,T); if(T.stop) return 0; if(ply===0&&T.rep&&T.rep[key(n)]&&v>-200) v-=40; if(v>best){ best=v; if(ply===0) T.best=m; } if(v>a) a=v; if(a>=bb) break; }
    return best; }
  function quies(s,a,bb,T,d){ const sv=(s.t===0?1:-1)*evalR(s.b); if(sv>=bb) return sv; if(sv>a) a=sv; if(d>=4) return sv;
    const ms=pseudo(s).filter(m=>s.b[m.t]); order(s,ms);
    for(const m of ms){ const n=make(s,m,true); if(attacked(n.b,kingAt(n.b,s.t),1-s.t)) continue; const v=-quies(n,-bb,-a,T,d+1); if(v>=bb) return v; if(v>a) a=v; } return a; }
  const T0={pv:null};
  function order(s,ms){ const val=m=>(s.b[m.t]?10*(V[s.b[m.t].toUpperCase()]||5000)-V[s.b[m.f].toUpperCase()]/10:0)+(T0.pv&&mstr(m)===T0.pv?1e6:0); ms.sort((x,y)=>val(y)-val(x)); }
  function ai(s,level){ const ms=legal(s); if(!ms.length) return null; if(ms.length===1) return mstr(ms[0]);
    if(level===0){ const sc=ms.map(m=>{ const n=make(s,m,true); let v=(s.t===0?1:-1)*evalR(n.b)+Math.random()*150; if(!legal(n).length) v+=MATE; return {m,v}; });
      sc.sort((x,y)=>y.v-x.v); return mstr(rnd(sc.slice(0,Math.min(3,sc.length))).m); }
    const T={n:0, end:now()+(level===1?600:1600), stop:false, best:null, rep:s.rep}; let pick=null; T0.pv=null;
    for(let d=1; d<=(level===1?3:6); d++){ T.stop=false; T.best=null; search(s,d,-Infinity,Infinity,0,T); if(T.stop&&!T.best) break; if(T.best){ pick=T.best; T0.pv=mstr(pick); } if(T.stop||now()>T.end) break; }
    return mstr(pick||rnd(ms)); }
  function perft(s,d){ if(d===0) return 1; let n=0; for(const m of legal(s)) n+=perft(make(s,m,true),d-1); return n; }
  return {init, turn:s=>s.t, moves, play, over, ai, inCheck, sq, unsq, seats:2, legalFrom:(s,i)=>s.res.length?[]:legal(s).filter(m=>m.f===i), mstr, perft};
})();

/* ================= 五子棋 gomoku (15×15, free style: 5 or more in a row wins, black first) ================= */
const GM=(()=>{
  const N=15, D=[[0,1],[1,0],[1,1],[1,-1]];
  const init=()=>({b:Array(N*N).fill(0), t:0, n:0, last:null, res:[], win:null});
  function line(b,i,v){ let best=null; const r=Math.floor(i/N), c=i%N;
    for(const [dr,dc] of D){ const cells=[i]; for(const k of [1,-1]){ let rr=r+dr*k, cc=c+dc*k; while(rr>=0&&rr<N&&cc>=0&&cc<N&&b[rr*N+cc]===v){ cells.push(rr*N+cc); rr+=dr*k; cc+=dc*k; } }
      if(cells.length>=5&&(!best||cells.length>best.length)) best=cells; }
    return best; }
  const moves=s=>s.res.length||s.win?[]:s.b.map((v,i)=>v?null:String(i)).filter(x=>x!==null);
  function play(s,m){ if(m[0]==="x") return {...s, res:[...s.res,+m.slice(1)]}; const i=+m; if(s.b[i]||s.win) throw new Error("illegal "+m);
    const b=s.b.slice(); b[i]=s.t+1; const w=line(b,i,s.t+1); return {b, t:1-s.t, n:s.n+1, last:i, res:s.res, win:w?{seat:s.t, cells:w}:null}; }
  function over(s){ if(s.res.length) return {w:1-s.res[0], why:"resign"}; if(s.win) return {w:s.win.seat, why:"five", cells:s.win.cells}; if(s.n>=N*N) return {w:-1, why:"full"}; return null; }
  /* computer: score every empty point near the stones by the lines it would make for both sides */
  function runInfo(b,r,c,dr,dc,v){ let n=1, open=0, gap=0, cont=1;
    for(const k of [1,-1]){ let rr=r+dr*k, cc=c+dc*k, used=false;
      while(true){ if(rr<0||rr>=N||cc<0||cc>=N) break; const x=b[rr*N+cc];
        if(x===v){ n++; if(!used) cont++; rr+=dr*k; cc+=dc*k; continue; }
        if(x===0){ // one gap allowed: _X counts as a broken run
          const r2=rr+dr*k, c2=cc+dc*k; if(!used&&r2>=0&&r2<N&&c2>=0&&c2<N&&b[r2*N+c2]===v){ used=true; gap++; rr=r2; cc=c2; continue; } open++; }
        break; } }
    return {n, open, gap, cont}; }
  function shape({n,open,gap,cont}){ if(cont>=5) return 1e7; if(n>=5) n=4;
    if(n===4) return open===2&&!gap?1e6:open>=1?gap?9e4:1e5:0;
    if(n===3) return open===2?(gap?8e3:1e4):open===1?900:0;
    if(n===2) return open===2?(gap?400:500):open===1?60:0;
    return open===2?10:open?2:0; }
  function pointScore(b,i,v){ const r=Math.floor(i/N), c=i%N; let s=0, fours=0, threes=0;
    for(const [dr,dc] of D){ const x=shape(runInfo(b,r,c,dr,dc,v)); s+=x; if(x>=9e4&&x<1e7) fours++; else if(x>=8e3&&x<9e4) threes++; }
    if(fours>=2||(fours&&threes)) s+=5e5; else if(threes>=2) s+=5e4; return s; }
  function cands(b){ const out=[]; for(let i=0;i<N*N;i++){ if(b[i]) continue; const r=Math.floor(i/N), c=i%N; let near=false;
      for(let dr=-2;dr<=2&&!near;dr++) for(let dc=-2;dc<=2;dc++){ const rr=r+dr, cc=c+dc; if(rr>=0&&rr<N&&cc>=0&&cc<N&&b[rr*N+cc]){ near=true; break; } }
      if(near) out.push(i); } return out; }
  const five=(bb,i,v)=>D.some(([dr,dc])=>runInfo(bb,Math.floor(i/N),i%N,dr,dc,v).cont>=5);
  // empty points near i (same lines, ≤4 away) where v would make five
  function fivePts(bb,i,v){ const r=Math.floor(i/N), c=i%N, out=[]; for(const [dr,dc] of D) for(let k=-4;k<=4;k++){ if(!k) continue; const rr=r+dr*k, cc=c+dc*k; if(rr<0||rr>=N||cc<0||cc>=N) continue; const j=rr*N+cc; if(!bb[j]&&!out.includes(j)&&five(bb,j,v)) out.push(j); } return out; }
  function vcf(bb,me,op,d,seen){ if(d<=0) return null; const mine=[]; for(let i=0;i<N*N;i++) if(bb[i]===me) mine.push(i);
    const tried=new Set();
    for(const x of mine){ const r=Math.floor(x/N), c=x%N; for(const [dr,dc] of D) for(let k=-4;k<=4;k++){ const rr=r+dr*k, cc=c+dc*k; if(rr<0||rr>=N||cc<0||cc>=N) continue; const i=rr*N+cc; if(bb[i]||tried.has(i)) continue; tried.add(i);
        const nb=bb.slice(); nb[i]=me; const fp=fivePts(nb,i,me); if(!fp.length) continue; if(fp.length>=2) return i;
        const j=fp[0]; nb[j]=op; if(five(nb,j,op)) continue;   // the block itself wins for them
        let theyThreat=false; for(let q=0;q<N*N&&!theyThreat;q++) if(nb[q]===op&&fivePts(nb,q,op).length) theyThreat=true; if(theyThreat) continue;
        if(vcf(nb,me,op,d-1)!=null) return i; } }
    return null; }
  const PRM=[[0.6,0.45,600,0.5],[1,0.85,150,0.12],[1,0.85,3,0]];
  function ai(s,level){ const b=s.b, me=s.t+1, op=2-s.t; if(!s.n) return String(7*N+7);
    const cs=cands(b); if(!cs.length) return moves(s)[0];
    let [att,def,noise]=PRM[level]; if(level===0&&Math.random()<0.4) def=0.05;   // easy: often doesn't see your threats
    const sc=cs.map(i=>({i, v:pointScore(b,i,me)*att+pointScore(b,i,op)*def+Math.random()*noise})).sort((x,y)=>y.v-x.v);
    { const w=cs.find(i=>five(b,i,me)); if(w!=null) return String(w); }                       // win now
    { const bl=cs.filter(i=>five(b,i,op)); if(bl.length&&(level||Math.random()<0.8)) return String(bl[0]); }   // must block (easy misses some)
    if(level>=1){ // win by a chain of fours the opponent must keep blocking
      const w=vcf(b,me,op,level===2?12:4); if(w!=null) return String(w);
 }
    const loose=PRM[level][3];   // sometimes a so-so move, but never when a four is on the board
    if(sc[0].v<9e4&&Math.random()<loose) return String(rnd(sc.slice(0,level?2:5)).i);
    return String(sc[0].i); }
  return {init, turn:s=>s.t, moves, play, over, ai, N, seats:2, pointScore, runInfo, PRM};
})();

/* ================= 跳棋 Chinese checkers (star board, 2–6 players) ================= */
const CC=(()=>{
  // cube coords (q,r,s), q+r+s=0. Star = two big triangles; each corner triangle has 10 holes.
  const P=[], idx={};
  for(let q=-8;q<=8;q++) for(let r=-8;r<=8;r++){ const s=-q-r; const t1=q<=4&&r<=4&&s<=4, t2=q>=-4&&r>=-4&&s>=-4; if((t1||t2)&&Math.abs(s)<=8){ idx[q+","+r]=P.length; P.push([q,r,s]); } }
  // corners clockwise from the top: 0 top, 1 upper right, 2 lower right, 3 bottom, 4 lower left, 5 upper left
  const CORNER=[p=>p[1]<-4, p=>p[0]>4, p=>p[2]<-4, p=>p[1]>4, p=>p[0]<-4, p=>p[2]>4];
  const OPP=[3,4,5,0,1,2];
  const AX=[[1,-1],[0,1],[2,-1],[1,1],[0,-1],[2,1]];   // for each corner: which coordinate grows toward its tip, and the sign
  const zone=P.map(p=>CORNER.findIndex(f=>f(p)));
  const DIRS=[[1,-1,0],[1,0,-1],[0,1,-1],[-1,1,0],[-1,0,1],[0,-1,1]];
  const nb=(i,d,k=1)=>{ const p=P[i], j=idx[(p[0]+d[0]*k)+","+(p[1]+d[1]*k)]; return j===undefined?-1:j; };
  const LAYOUT={2:[3,0],3:[3,5,1],4:[3,4,0,1],5:[3,4,5,0,1],6:[3,4,5,0,1,2]};
  function init(o){ const n=(o&&o.n)||2, home=LAYOUT[n], b=Array(P.length).fill(-1);
    home.forEach((h,seat)=>P.forEach((p,i)=>{ if(zone[i]===h) b[i]=seat; }));
    return {b, n, home, t:0, turns:0, last:null, res:[], win:null}; }
  const target=(s,seat)=>OPP[s.home[seat]];
  // depth toward the tip of a corner: 0 at the tip, bigger = farther
  function depth(i,c){ const [ax,sg]=AX[c], v=P[i][ax]*sg; return 8-v; }
  function reach(b,i){ const out=new Map();   // destination → path
    for(const d of DIRS){ const j=nb(i,d); if(j>=0&&b[j]<0) out.set(j,[i,j]); }
    const seen=new Set([i]), q=[[i,[i]]];
    while(q.length){ const [x,path]=q.shift(); for(const d of DIRS){ const m=nb(x,d), j=nb(x,d,2); if(m<0||j<0||b[m]<0||b[j]>=0||seen.has(j)) continue; seen.add(j); const np=[...path,j]; if(!out.has(j)) out.set(j,np); q.push([j,np]); } }
    return out; }
  const alive=(s,seat)=>!s.res.includes(seat);
  function moves(s){ if(s.win!=null||over(s)) return []; const out=[];
    s.b.forEach((v,i)=>{ if(v!==s.t) return; for(const j of reach(s.b,i).keys()) out.push(i+"-"+j); }); return out; }
  function nextSeat(s,from){ for(let k=1;k<=s.n;k++){ const x=(from+k)%s.n; if(alive(s,x)) return x; } return from; }
  function done(b,s,seat){ const T=target(s,seat); let mine=0; for(let i=0;i<P.length;i++) if(zone[i]===T){ if(b[i]<0) return false; if(b[i]===seat) mine++; } return mine>0; }
  function play(s,m){ if(m[0]==="x"){ const seat=+m.slice(1), ns={...s, res:[...s.res,seat]}; if(ns.t===seat) ns.t=nextSeat(ns,seat); return ns; }
    const [f,t]=m.split("-").map(Number); if(s.b[f]!==s.t||s.b[t]>=0) throw new Error("illegal "+m); const path=reach(s.b,f).get(t); if(!path) throw new Error("illegal "+m);
    const b=s.b.slice(); b[t]=s.t; b[f]=-1; const win=done(b,s,s.t)?s.t:null;
    const ns={...s, b, last:path, turns:s.turns+1, win, lm:{...(s.lm||{}), [s.t]:m}}; ns.t=nextSeat(ns,s.t); return ns; }
  function over(s){ if(s.win!=null) return {w:s.win, why:"home"}; const left=[...Array(s.n).keys()].filter(x=>alive(s,x)); if(left.length===1) return {w:left[0], why:"resign"}; if(s.turns>=s.n*220) return {w:-1, why:"long"}; return null; }
  // how far a piece is off to the side of the lane into the corner (the lane is 4 holes wide, then the triangle narrows)
  function side(i,c,d){ const ax=AX[c][0], o=[0,1,2].filter(x=>x!==ax), lat=Math.abs(P[i][o[0]]-P[i][o[1]]); return Math.max(0,lat-Math.min(d,3)); }
  const hd=(i,j)=>Math.max(Math.abs(P[i][0]-P[j][0]),Math.abs(P[i][1]-P[j][1]),Math.abs(P[i][2]-P[j][2]));
  // lower = better. Endgame: the last few pieces outside also count their distance to the nearest empty hole of the target
  function score(s,seat,b){ const T=target(s,seat); let v=0; const out=[], holes=[];
    for(let i=0;i<P.length;i++){ if(b[i]===seat){ const d=depth(i,T); v+=d*d+4*side(i,T,d); if(zone[i]!==T) out.push(i); } else if(zone[i]===T&&b[i]<0) holes.push(i); }
    if(out.length&&out.length<=3&&holes.length) for(const i of out) v+=3*Math.min(...holes.map(h=>hd(i,h)));
    return v; }
  function ai(s,level){ const seat=s.t, T=target(s,seat), ms=moves(s); if(!ms.length) return null;
    const base=score(s,seat,s.b);
    const evalMove=m=>{ const [f,t]=m.split("-").map(Number); const b=s.b.slice(); b[t]=seat; b[f]=-1;
      if(done(b,s,seat)) return 1e9;
      let v=base-score(s,seat,b);
      if(zone[f]===T&&zone[t]!==T) v-=60;                      // don't leave the target corner
      if(zone[t]!==T&&zone[t]>=0&&zone[t]!==s.home[seat]) v-=8;  // don't park in someone else's corner
      if(level>=1){ // my best follow-up move after this one (ignoring the others): favours building jump ladders
        let best=0; const b2=b, c=i=>{ const d=depth(i,T); return d*d+4*side(i,T,d); }; for(let i=0;i<P.length;i++){ if(b2[i]!==seat) continue; const ci=c(i); for(const j of reach(b2,i).keys()){ const g=ci-c(j); if(g>best) best=g; } }
        v+=best*(level===2?0.5:0.3); }
      // pull up stragglers a little
      v+=depth(f,T)*0.5;
      if(s.lm&&s.lm[seat]===t+"-"+f) v-=25;                     // don't just undo my last move
      return v+Math.random()*(level===0?18:level===1?3:0.5); };
    const sc=ms.map(m=>({m, v:evalMove(m)})).sort((a,b)=>b.v-a.v);
    if(level===0&&Math.random()<0.3) return rnd(sc.slice(0,3)).m;
    return sc[0].m; }
  return {init, turn:s=>s.t, moves, play, over, ai, P, zone, reach, target, depth, LAYOUT, seats:6};
})();

const BDE={cs:CS, xq:XQ, gm:GM, cc:CC};
if(typeof window!=="undefined") window.BDE=BDE;
if(typeof module!=="undefined") module.exports=BDE;
})();
