/* 單字守城 sound (CheChe 12/30): its own Web Audio context inside the game frame.
   - attack sounds per weapon / hidden hero, hits, deaths, leaks, coins, waves
   - background music made here, one style per difficulty (hell = darkest and fastest); not the town music
   - word recordings decoded into buffers ahead of time, so listening questions play with no wait
   (an <audio> element on iPhone takes a few hundred ms to start, which was the Maynooth delay) */
(function(){
"use strict";
let ac=null, master=null, sfxG=null, musG=null, wordG=null, NOISE=null, opt={music:true,sfx:true}, style="easy", duck=1, wordDuck=1;
function ensure(){
  if(!ac){ const C=window.AudioContext||window.webkitAudioContext; if(!C) return null;
    try{ ac=new C(); }catch(e){ return null; }
    master=ac.createGain(); master.gain.value=.9;
    const comp=ac.createDynamicsCompressor(); comp.threshold.value=-14; comp.ratio.value=4; master.connect(comp); comp.connect(ac.destination);
    sfxG=ac.createGain(); sfxG.gain.value=opt.sfx?.6:0; sfxG.connect(master);
    musG=ac.createGain(); musG.gain.value=0; musG.connect(master);
    wordG=ac.createGain(); wordG.gain.value=1; wordG.connect(master);
    const n=ac.createBuffer(1,ac.sampleRate,ac.sampleRate), d=n.getChannelData(0); for(let i=0;i<d.length;i++) d[i]=Math.random()*2-1; NOISE=n; }
  if(ac.state==="suspended"){ try{ ac.resume(); }catch(e){} }
  return ac;
}
const ok=()=>ac&&ac.state==="running";
/* iPhone only starts audio from a tap */
["pointerdown","touchend","keydown"].forEach(ev=>addEventListener(ev,()=>{ const was=ac; ensure(); if(!was&&ac){ const b=ac.createBuffer(1,1,22050), s=ac.createBufferSource(); s.buffer=b; s.connect(ac.destination); s.start(0); } if(MUS.want) musStart(); },{capture:true,passive:true}));
document.addEventListener("visibilitychange",()=>{ if(!ac) return; if(document.hidden) ac.suspend&&ac.suspend(); else ac.resume&&ac.resume(); });

/* ---------- building blocks ---------- */
function env(g,t,a,peak,d,end){ g.gain.cancelScheduledValues(t); g.gain.setValueAtTime(.0001,t); g.gain.exponentialRampToValueAtTime(Math.max(.0002,peak),t+a); g.gain.exponentialRampToValueAtTime(.0001,t+a+d); if(end) end(t+a+d+.05); }
function tone(dest,t,f0,f1,dur,type,vol,a){ const o=ac.createOscillator(), g=ac.createGain(); o.type=type||"sine"; o.frequency.setValueAtTime(f0,t); if(f1&&f1!==f0) o.frequency.exponentialRampToValueAtTime(f1,t+dur);
  o.connect(g); g.connect(dest); env(g,t,a||.005,vol,dur); o.start(t); o.stop(t+dur+.08); }
function noise(dest,t,dur,ft,f0,f1,q,vol,a){ const s=ac.createBufferSource(), f=ac.createBiquadFilter(), g=ac.createGain(); s.buffer=NOISE; s.loop=true;
  f.type=ft||"bandpass"; f.frequency.setValueAtTime(f0,t); if(f1&&f1!==f0) f.frequency.exponentialRampToValueAtTime(f1,t+dur); f.Q.value=q||1;
  s.connect(f); f.connect(g); g.connect(dest); env(g,t,a||.004,vol,dur); s.start(t,Math.random()*.5); s.stop(t+dur+.08); }

/* ---------- sound effects ---------- */
const SFX={
  sword:t=>{ noise(sfxG,t,.13,"bandpass",2200,6500,1.4,.5); tone(sfxG,t+.04,1900,1750,.12,"sine",.12); },
  hammer:t=>{ tone(sfxG,t,150,48,.22,"sine",.7); noise(sfxG,t,.12,"lowpass",900,200,.7,.45); },
  trident:t=>{ noise(sfxG,t,.2,"bandpass",1400,380,2,.42); tone(sfxG,t+.03,520,260,.12,"sine",.18); tone(sfxG,t+.09,700,330,.1,"sine",.12); },
  staff:t=>{ tone(sfxG,t,520,1040,.16,"triangle",.28); tone(sfxG,t+.05,1560,1560,.2,"sine",.1); noise(sfxG,t,.18,"highpass",3000,6000,.7,.08); },
  bow:t=>{ tone(sfxG,t,240,170,.12,"triangle",.4); noise(sfxG,t+.02,.12,"highpass",2500,5000,.8,.16); },
  aoife:t=>{ noise(sfxG,t,.22,"bandpass",900,3800,3,.4,.05); tone(sfxG,t+.18,2500,2300,.12,"sine",.14); },
  oisin:t=>{ [660,880,1100,1320].forEach((f,i)=>tone(sfxG,t+i*.045,f,f,.32,"triangle",.17)); },
  scathach:t=>{ for(let i=0;i<3;i++) noise(sfxG,t+i*.05,.06,"bandpass",2600+i*600,4200,2,.32); tone(sfxG,t+.12,1400,1100,.15,"square",.06); },
  fionn:t=>{ [820,1235,1660].forEach(f=>tone(sfxG,t,f,f*.99,.32,"sine",.15)); noise(sfxG,t,.1,"bandpass",3000,7000,1.5,.3); },
  hit:t=>{ noise(sfxG,t,.05,"bandpass",1200,600,1,.22); },
  die:t=>{ tone(sfxG,t,420,1250,.09,"sine",.28); noise(sfxG,t+.02,.12,"bandpass",2400,800,1.2,.18); },
  boss:t=>{ tone(sfxG,t,90,40,.6,"sawtooth",.35); noise(sfxG,t,.5,"lowpass",600,100,.6,.4); },
  leak:t=>{ tone(sfxG,t,110,55,.3,"square",.22); tone(sfxG,t+.12,82,41,.3,"square",.2); },
  coin:t=>{ tone(sfxG,t,988,988,.08,"square",.12); tone(sfxG,t+.07,1319,1319,.18,"square",.12); },
  build:t=>{ tone(sfxG,t,330,330,.08,"triangle",.25); tone(sfxG,t+.07,495,495,.08,"triangle",.25); tone(sfxG,t+.14,660,660,.16,"triangle",.25); },
  up:t=>{ [523,659,784,1047].forEach((f,i)=>tone(sfxG,t+i*.06,f,f,.18,"triangle",.22)); },
  wave:t=>{ tone(sfxG,t,220,220,.22,"sawtooth",.13,.03); tone(sfxG,t+.24,330,330,.4,"sawtooth",.14,.03); },
  bolt:t=>{ noise(sfxG,t,.35,"highpass",1500,400,.5,.6); tone(sfxG,t,90,40,.4,"sawtooth",.3); },
  freeze:t=>{ tone(sfxG,t,1800,3200,.25,"sine",.18); for(let i=0;i<4;i++) noise(sfxG,t+.05+i*.04,.03,"highpass",5000,5000,1,.18); },
  thaw:t=>{ noise(sfxG,t,.08,"highpass",3500,6000,1,.3); tone(sfxG,t,2400,1600,.1,"sine",.12); },
  burn:t=>{ noise(sfxG,t,.45,"lowpass",900,2200,.8,.3,.06); },
  douse:t=>{ noise(sfxG,t,.3,"bandpass",3000,700,1,.32); },
  hurtU:t=>{ tone(sfxG,t,300,180,.1,"square",.12); },
  ko:t=>{ tone(sfxG,t,400,90,.4,"triangle",.3); },
  heal:t=>{ [523,784,1047].forEach((f,i)=>tone(sfxG,t+i*.07,f,f*1.01,.25,"sine",.2)); },
  tap:t=>{ tone(sfxG,t,880,880,.05,"triangle",.15); },
  right:t=>{ tone(sfxG,t,784,784,.08,"triangle",.22); tone(sfxG,t+.08,1175,1175,.16,"triangle",.22); },
  wrong:t=>{ tone(sfxG,t,220,200,.18,"square",.12); },
  win:t=>{ [523,659,784,1047,1319].forEach((f,i)=>tone(sfxG,t+i*.11,f,f,.35,"triangle",.24)); },
  lose:t=>{ [392,330,262,196].forEach((f,i)=>tone(sfxG,t+i*.16,f,f*.98,.4,"triangle",.22)); }
};
const LAST={}; let burst=[];
function sfx(name,delay){ if(!opt.sfx||!SFX[name]) return; ensure(); if(!ok()) return; const now=ac.currentTime;
  if(LAST[name]&&now-LAST[name]<.045) return; burst=burst.filter(x=>now-x<.12); if(burst.length>=6) return; LAST[name]=now; burst.push(now);
  try{ SFX[name](now+.005+(delay||0)); }catch(e){} }

/* ---------- music: one generated loop per difficulty ---------- */
const STY={
  easy:  {bpm:96, root:60, sc:[0,2,4,5,7,9,11], prog:[0,5,3,4], lead:"triangle", bass:"triangle", drums:1, dens:.45, vol:.16},
  normal:{bpm:110,root:55, sc:[0,2,4,5,7,9,10], prog:[0,6,3,4], lead:"square",   bass:"triangle", drums:2, dens:.55, vol:.15},
  hard:  {bpm:126,root:57, sc:[0,2,3,5,7,8,10], prog:[0,5,6,4], lead:"square",   bass:"sawtooth", drums:3, dens:.62, vol:.15},
  hell:  {bpm:146,root:52, sc:[0,1,3,5,7,8,10], prog:[0,1,5,6], lead:"sawtooth", bass:"sawtooth", drums:4, dens:.72, vol:.15}};
const MUS={want:false,on:false,timer:null,next:0,step:0,mel:[]};
const mtof=m=>440*Math.pow(2,(m-69)/12);
function rnd(seed){ let s=seed>>>0||1; return ()=>{ s^=s<<13; s^=s>>>17; s^=s<<5; return ((s>>>0)%10000)/10000; }; }
function makeMel(){ const S=STY[style], r=rnd(style.length*977+7); MUS.mel=[];
  for(let b=0;b<2;b++){ const row=[]; for(let i=0;i<16;i++) row.push(r()<S.dens&&(i%2===0||r()<.35)?Math.floor(r()*8):-1); MUS.mel.push(row); } }
function kick(t,v){ tone(musG,t,140,42,.16,"sine",v); }
function snare(t,v){ noise(musG,t,.12,"highpass",1800,1800,.7,v); tone(musG,t,220,160,.06,"triangle",v*.5); }
function hat(t,v){ noise(musG,t,.03,"highpass",7000,7000,1,v); }
function tom(t,v,f){ tone(musG,t,f,f*.6,.18,"sine",v); }
function musStep(t,st){ const S=STY[style], bar=Math.floor(st/16)%4, i=st%16, deg=S.prog[bar], sc=S.sc, note=d=>S.root+sc[((d%7)+7)%7]+12*Math.floor(d/7);
  // bass
  const bOn=style==="hell"?i%2===0:style==="hard"?i%4!==3:i%4===0||(style==="normal"&&i%8===6);
  if(bOn) tone(musG,t,mtof(note(deg)-12),0,.2,S.bass,style==="easy"?.22:.18);
  // pad on the bar
  if(i===0){ [0,2,4].forEach(k=>tone(musG,t,mtof(note(deg+k)),0,60/S.bpm*3.6,"sine",.05,.08)); if(style==="hell") tone(musG,t,mtof(S.root-24),0,60/S.bpm*3.8,"sawtooth",.05,.1); }
  // lead (two motifs, A A B A)
  const row=MUS.mel[bar===2?1:0], n=row&&row[i]; if(n>=0) tone(musG,t,mtof(note(deg+n)+12),0,style==="hell"?.1:.16,S.lead,S.lead==="triangle"?.12:.05);
  // drums
  const d=S.drums;
  if(i%8===0) kick(t,d>=3?.5:.35); if(d>=3&&i%8===6) kick(t,.3); if(d>=4&&(i===3||i===11)) kick(t,.28);
  if(d>=2&&i%8===4) snare(t,d>=3?.22:.14);
  if(d>=2&&i%2===0) hat(t,i%4===2?.06:.035); if(d>=4&&i%2===1) hat(t,.03);
  if(d>=4&&bar===3&&i>=12) tom(t,.25,180-(i-12)*25);
}
function musStart(){ MUS.want=true; if(!opt.music) return; ensure(); if(!ok()||MUS.on) return; MUS.on=true; makeMel(); MUS.step=0; MUS.next=ac.currentTime+.1; setMusVol(.6);
  MUS.timer=setInterval(()=>{ if(!ok()) return; const sp=60/STY[style].bpm/4; while(MUS.next<ac.currentTime+.25){ try{ musStep(MUS.next,MUS.step); }catch(e){} MUS.next+=sp; MUS.step++; } },60); }
function musStop(){ MUS.want=false; if(!MUS.on) return; MUS.on=false; clearInterval(MUS.timer); if(ok()) setMusVol(0,.3); }
function setMusVol(f,ramp){ if(!musG) return; const v=opt.music?STY[style].vol*duck*wordDuck*(f==null?1:f):0; musG.gain.cancelScheduledValues(ac.currentTime); musG.gain.setTargetAtTime(v,ac.currentTime,ramp||.15); }
function setStyle(s){ if(!STY[s]||s===style) return; style=s; makeMel(); if(MUS.on){ MUS.step=Math.ceil(MUS.step/16)*16; setMusVol(); } }

/* ---------- word recordings ---------- */
const BUF=new Map();   // url → AudioBuffer | Promise | null (failed)
function load(url){ if(!url) return Promise.resolve(null); if(BUF.has(url)){ const v=BUF.get(url); return v instanceof Promise?v:Promise.resolve(v); }
  ensure(); if(!ac) return Promise.resolve(null);
  const p=fetch(url).then(r=>r.ok?r.arrayBuffer():null).then(a=>a?new Promise((res,rej)=>ac.decodeAudioData(a,res,rej)):null).then(b=>{ BUF.set(url,b); return b; }).catch(()=>{ BUF.set(url,null); return null; });
  BUF.set(url,p); if(BUF.size>60){ const k=BUF.keys().next().value; BUF.delete(k); } return p; }
let wordSrc=null;
function playBuf(b){ if(!b||!ok()) return false; try{ if(wordSrc) wordSrc.stop(); }catch(e){}
  const s=ac.createBufferSource(); s.buffer=b; s.connect(wordG); wordSrc=s; wordDuck=.25; setMusVol(null,.05);
  s.onended=()=>{ if(wordSrc===s){ wordSrc=null; wordDuck=1; setMusVol(null,.3); } }; s.start(ac.currentTime+.01); return true; }
/* plays at once if ready; otherwise waits up to `wait` ms for it, then gives up (caller falls back) */
function word(url,wait){ ensure(); const v=BUF.get(url); if(v&&!(v instanceof Promise)) return Promise.resolve(playBuf(v));
  return Promise.race([load(url).then(b=>b),new Promise(r=>setTimeout(()=>r(undefined),wait||1200))]).then(b=>b?playBuf(b):false); }

window.TDS={sfx, musStart, musStop, setStyle, load, word, ensure,
  duck(f){ duck=f; if(MUS.on) setMusVol(); },
  opts(o){ opt={...opt,...o}; if(sfxG) sfxG.gain.value=opt.sfx?.6:0; if(!opt.music&&MUS.on){ const w=MUS.want; musStop(); MUS.want=w; } else if(opt.music&&MUS.want) musStart(); },
  get style(){ return style; }};
})();
