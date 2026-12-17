/* 單字守城 Word Fort — tower defense mini-game.
   Runs inside an <iframe> opened from the 遊戲 tab (index.html: tdOpen). It borrows the game's own parts rig,
   hidden characters and word list through parent.TD_BRIDGE(), so the attacks are exactly the battle-screen moves.
   Flow per wave: 20 s word quiz (easy → hard, harder pays more) → build on stone pads → fight (no questions) → summary. */
"use strict";
(function(){
const BR=(()=>{ try{ return parent!==window&&parent.TD_BRIDGE?parent.TD_BRIDGE():null; }catch(e){ return null; } })();
if(!BR){ document.getElementById("load").textContent="Open this from the BinBin game."; return; }
const SAY=BR.say||(()=>{}), PRE=w=>(BR.pre&&BR.pre(w))||Promise.resolve(); const {RIG,rigFrame,rigPaint,rigFx,rigAura,rigAttack,rigMove,rigImg,rigReady,rigLoad,WKIND,KIND_GRIP,RIG_KIND,HC_BY,HC_RW,MON_FLIP}=BR;
const A="../../";   // asset root (this page lives in games/td/)

/* ================= text ================= */
const LANG=BR.lang==="cn"?"zh":BR.lang, TR=BR.tr||(s=>s);
const STR={
 zh:{wave:"第 {n}/{m} 波",bolt:"⚡ 雷擊 {n}",go:"開戰 ▶",qTitle:"📝 開戰前答題：答對拿 💰",loading:"載入角色中…",
  el_metal:"金",el_wood:"木",el_water:"水",el_fire:"火",el_earth:"土",
  j_sword:"見習劍士|劍士|騎士|劍聖",j_hammer:"見習戰士|戰士|狂戰士|戰神",j_trident:"見習槍兵|槍兵|龍騎士|槍聖",j_staff:"見習法師|法師|魔導士|大賢者",j_bow:"見習弓手|弓箭手|遊俠|神射手",
  r_sword:"擋在路邊砍，單體傷害最高",r_hammer:"近戰範圍重擊，打中會暈",r_trident:"中距離戳刺，被打到的怪變慢",r_staff:"遠程魔法，一次打一群",r_bow:"射程最遠，一隻一隻射",
  j_aoife:"月輪見習|月輪舞者|月影術士|月神",j_oisin:"吟遊詩人|戰琴師|詠嘆賢者",j_scathach:"蛇腹劍士|影之女王",j_fionn:"神諭騎士",
  t_aoife:"月輪：遠程連擊",t_oisin:"戰琴：音波範圍",t_scathach:"蛇腹劍：中距離連鞭",t_fionn:"浮刃齊射：全能",
  rescT:"🆘 救場題：上一輪答錯的字，答對變成戰鬥魔法",rescSub:"選填進空格的字（{z}）",lvPay:"{l}・答對 +💰{p}",right:"答對 {n} 題",boltHint:"（每 {n} 題送 1 次雷擊）",
  pickZh:"選中文意思",pickEn:"選英文單字",saved:"✨ 救回 {w}！開戰後按 🪄 {w} 讓怪物變慢",quizDone:"答對 {n} 題，+💰{g}",
  next:"第 {n} 波：{boss}{c} 隻・屬性",nextTip:"點石台派角色・點角色轉職",waveB:"👑 第 {n} 波・頭目來了",waveN:"第 {n} 波",
  beat:"剋!",weak:"弱",bossDown:"👑 {n} 倒下！",sumT:"✅ 第 {n} 波守住了",sKill:"打倒",sLeak:"漏掉",sBonus:"過關獎勵",sMiss:"剛才答錯",sNext:"下一波",
  nUnits:"{n} 隻",leak:"{n} 隻（❤️ −{h}）",perfect:"0 隻，完美！",bonus:"+💰{b}（現在 💰{m}）",nextW:"第 {n} 波・{c} 隻{boss}",
  rescNote:"🆘 答錯的字會先用例句再考一次，答對變成戰鬥魔法 🪄",startQ:"開始答題 ▶（{s} 秒）",magicLater:"開戰後才能用魔法",magic:"🪄 {w}！全場變慢",
  recHere:"👇 先點這裡派第一位夥伴",beats:"{a}剋{b}",hasEl:"這波有{e}屬性怪 ✓",fears:"怕{e}",free:"免費",rec:"推薦",pickJob:"點一個職業看射程和用途，再按「派出」",
  autoEl:"自動挑剋制的屬性打",range:"射程 {n}",sendFree:"派出（免費）",short:"還差 💰{n}",send:"派出 💰{n}",dmgUp:"轉職後傷害 ×{x}",up:"⬆ 轉職：{j} 💰{c}",maxed:"已是最高階",sell:"撤退 +💰{n}",
  shortQ:"還差 💰{n}，答題賺錢",boltLater:"開戰後才能用雷擊",boltAim:"點怪物身邊劈下去！",
  title:"🏰 單字守城",
  how1:"每一波開打前有 <b>{s} 秒答題</b>：從簡單的字開始，連續答對會越來越難，越難的字給越多 💰。每答對 {n} 題送 1 次 ⚡雷擊。",
  how2:"答完題後點路邊的<b>石台</b>派夥伴，點夥伴可以<b>轉職</b>（換裝、換武器、招式變強）。準備好按「開戰」。",
  how3:"上一輪<b>答錯的字</b>，下一輪會先用例句再考一次（🆘 救場題），答對就變成戰鬥魔法 🪄：開戰後按下去，全場怪物變慢。",
  how4:"開戰後不出題，專心守城。怪物走到城門會扣 ❤️。屬性相剋多打 50%：金剋木、木剋土、土剋水、水剋火、火剋金。",
  pickHero:"選一位隱藏角色當英雄（每場派一次，免費試用）",startBtn:"開始守城",rotate:"手機直拿畫面會自動轉橫。",best:"最佳紀錄：第 {n} 波",
  win:"🏆 守住城門了！",lose:"💥 城門被攻破",reached:"撐到第 {n} 波",stat:"答題 {a}・答對 {r}（{p}%）・最難答到 {l}・打倒 {k} 隻",
  rwd:"獎勵：💰 +{g}・經驗 +{e}",rwdNone:"今天的小遊戲獎勵次數用完了（每天 {n} 場），一樣可以練習",lvUp:"升級！",
  missT:"答錯的字（{n}）",allRight:"全部答對！",again:"再玩一次",exit:"離開",quitQ:"要離開這一局嗎？",closeQ:"要離開單字守城嗎？",quitQ2:"離開這一局，回到鐵路地圖？",quitYes:"離開",quitNo:"繼續玩",noHero:"更新到有隱藏角色的版本後就能選英雄",
  tr_swift:"🌊 海風：怪物跑得比較快",tr_armor:"🛡 鐵甲：怪物只怕相剋的屬性，其他攻擊打得比較少",tr_swarm:"🐾 成群：怪物數量多、血比較少",
  md_classic:"🏰 經典守城",md_move:"🔀 英雄可以移動：點夥伴 →「移動」→ 點空石台",md_shard:"💎 打怪掉碎片，轉職用碎片不用錢",
  qk_choice:"📝 四選一",qk_spell:"🔤 拼字：點字母拼出英文",qk_listen:"🎧 聽力：聽發音選意思",
  ln_north:"DART 北線",ln_south:"DART 南線",ln_west:"西線 Maynooth",railT:"🚆 都柏林鐵路守城",railSub:"從 Connolly 出發，每一站都是一關。越遠越難，每條線的怪物和玩法都不一樣。",
  tutSt:"新手關",locked:"🔒 先打過前一站",go2:"出發 ▶",waves:"{n} 波",bossW:"最後一波有頭目",replayTut:"重玩新手關",toRail:"🚆 回路線圖",retry:"再挑戰",
  trainT:"🚆 列車進站！",trainSub:"Connolly 總站守住了。三條路線的車站都需要你，越遠的站怪物越強。",trainGo:"看路線圖 ▶",trainBoard:"🚆 在 Connolly 上車 ▶",help:"❓ 玩法",helpT:"❓ 怎麼玩",helpLine:"這一站",helpOk:"知道了，繼續 ▶",noAns:"這局沒有作答",up2:"⬆ 轉職：{j} {c}",tutTitle:"🏰 新手關：Connolly 總站",
  move:"🔀 移動",moveCd:"移動冷卻 {s} 秒",moveTap:"點一個空的石台",shortS:"還差 💎{n}，打怪拿碎片",shardHud:"碎片",
  sAtk:"攻擊",pickSpell:"看中文，照順序點字母拼出英文",pickListen:"聽發音，選中文意思（可以再按 🔊）",sRng:"射程",sAoe:"範圍",sGrow:"成長",n_aoife:"單體，轉職 3 次後最強",n_oisin:"打一群，攻擊偏低",n_scathach:"一開始就很痛，只能轉職 1 次",n_fionn:"每招都剋屬性，但攻擊普通、不能轉職"},
 en:{wave:"Wave {n}/{m}",bolt:"⚡ Bolt {n}",go:"Fight ▶",qTitle:"📝 Quiz before the wave: answers earn 💰",loading:"Loading heroes…",
  el_metal:"Metal",el_wood:"Wood",el_water:"Water",el_fire:"Fire",el_earth:"Earth",
  j_sword:"Squire|Swordsman|Knight|Sword Saint",j_hammer:"Recruit|Warrior|Berserker|War God",j_trident:"Cadet|Lancer|Dragoon|Spear Saint",j_staff:"Apprentice|Mage|Sorcerer|Archmage",j_bow:"Novice Archer|Archer|Ranger|Sharpshooter",
  r_sword:"Blocks the road, strongest single hits",r_hammer:"Melee area smash that stuns",r_trident:"Mid-range thrusts that slow monsters",r_staff:"Long-range magic that hits a group",r_bow:"Longest range, one target at a time",
  j_aoife:"Moon Novice|Moon Dancer|Moonshade Mage|Moon Goddess",j_oisin:"Bard|War Harpist|Song Sage",j_scathach:"Chain Blade|Shadow Queen",j_fionn:"Oracle Knight",
  t_aoife:"Chakram: long-range combo",t_oisin:"Harp: sound-wave area",t_scathach:"Chain blade: mid-range lashes",t_fionn:"Floating blades: all-round",
  rescT:"🆘 Rescue word: you missed it last round, get it right for a battle spell",rescSub:"Pick the word for the gap ({z})",lvPay:"{l} · correct +💰{p}",right:"{n} correct",boltHint:" (1 bolt every {n})",
  pickZh:"Pick the meaning",pickEn:"Pick the English word",saved:"✨ {w} rescued! Tap 🪄 {w} in battle to slow monsters",quizDone:"{n} correct, +💰{g}",
  next:"Wave {n}: {boss}{c} monsters · elements",nextTip:"Tap a stone pad to send a hero · tap a hero to upgrade",waveB:"👑 Wave {n} · boss incoming",waveN:"Wave {n}",
  beat:"Strong!",weak:"Weak",bossDown:"👑 {n} defeated!",sumT:"✅ Wave {n} held",sKill:"Defeated",sLeak:"Got through",sBonus:"Wave bonus",sMiss:"Just missed",sNext:"Next",
  nUnits:"{n}",leak:"{n} (❤️ −{h})",perfect:"0, perfect!",bonus:"+💰{b} (now 💰{m})",nextW:"Wave {n} · {c} monsters{boss}",
  rescNote:"🆘 Missed words come back in an example sentence; get them right for a battle spell 🪄",startQ:"Start quiz ▶ ({s} s)",magicLater:"Spells work once the fight starts",magic:"🪄 {w}! Everything slows",
  recHere:"👇 Tap here for your first hero",beats:"{a} beats {b}",hasEl:"{e} monsters this wave ✓",fears:"weak to {e}",free:"Free",rec:"Best",pickJob:"Tap a class to see its range and role, then Send",
  autoEl:"Picks the element that beats each monster",range:"range {n}",sendFree:"Send (free)",short:"Need 💰{n} more",send:"Send 💰{n}",dmgUp:"damage ×{x} after upgrade",up:"⬆ Upgrade: {j} 💰{c}",maxed:"Top rank",sell:"Withdraw +💰{n}",
  shortQ:"Need 💰{n} more, answer words to earn",boltLater:"Bolts work once the fight starts",boltAim:"Tap near the monsters!",
  title:"🏰 Word Fort",
  how1:"Before each wave you get a <b>{s}-second word quiz</b>: it starts easy and gets harder as you answer, and harder words pay more 💰. Every {n} correct answers give 1 ⚡ bolt.",
  how2:"Then tap a <b>stone pad</b> by the road to send a hero, and tap a hero to <b>upgrade</b> (new outfit, weapon and moves). Press Fight when ready.",
  how3:"Words you <b>missed</b> come back next round in an example sentence (🆘 rescue). Get them right and they become a battle spell 🪄 that slows every monster.",
  how4:"No questions during the fight. Monsters that reach the gate cost ❤️. Elements: Metal beats Wood, Wood beats Earth, Earth beats Water, Water beats Fire, Fire beats Metal (+50%).",
  pickHero:"Pick a hidden character as your hero (one free trial per game)",startBtn:"Defend the fort",rotate:"Holding the phone upright turns the map sideways.",best:"Best: wave {n}",
  win:"🏆 The gate held!",lose:"💥 The gate fell",reached:"Reached wave {n}",stat:"{a} questions · {r} correct ({p}%) · hardest {l} · {k} defeated",
  rwd:"Reward: 💰 +{g} · EXP +{e}",rwdNone:"Today's mini-game rewards are used up ({n} a day). Practice still counts.",lvUp:"Level up!",
  missT:"Missed words ({n})",allRight:"All correct!",again:"Play again",exit:"Exit",quitQ:"Leave this game?",closeQ:"Leave Word Fort?",quitQ2:"Leave this game and go back to the rail map?",quitYes:"Leave",quitNo:"Keep playing",noHero:"Hidden-character heroes arrive with the next update",
  tr_swift:"🌊 Sea wind: monsters run faster",tr_armor:"🛡 Armour: only the winning element hurts fully",tr_swarm:"🐾 Swarm: many more monsters, less health each",
  md_classic:"🏰 Classic defence",md_move:"🔀 Heroes can move: tap a hero → Move → tap an empty pad",md_shard:"💎 Monsters drop shards; upgrades cost shards, not coins",
  qk_choice:"📝 Multiple choice",qk_spell:"🔤 Spelling: tap the letters",qk_listen:"🎧 Listening: hear it, pick the meaning",
  ln_north:"DART North",ln_south:"DART South",ln_west:"Maynooth Line",railT:"🚆 Dublin Rail Defence",railSub:"Start at Connolly. Every station is a stage; further out is harder, and every line has its own monsters and rules.",
  tutSt:"Tutorial",locked:"🔒 Clear the station before",go2:"Go ▶",waves:"{n} waves",bossW:"Boss on the last wave",replayTut:"Replay tutorial",toRail:"🚆 Rail map",retry:"Try again",
  trainT:"🚆 The train is in!",trainSub:"Connolly is safe. Stations on three lines need you, and monsters get stronger further out.",trainGo:"See the rail map ▶",trainBoard:"🚆 Board at Connolly ▶",help:"❓ How to play",helpT:"❓ How to play",helpLine:"This station",helpOk:"Got it, continue ▶",noAns:"No questions answered this game",up2:"⬆ Upgrade: {j} {c}",tutTitle:"🏰 Tutorial: Connolly Station",
  move:"🔀 Move",moveCd:"Move ready in {s} s",moveTap:"Tap an empty pad",shortS:"Need 💎{n} more, defeat monsters for shards",shardHud:"Shards",
  sAtk:"ATK",pickSpell:"Read the meaning, tap the letters in order",pickListen:"Listen, then pick the meaning (tap 🔊 again)",sRng:"Range",sAoe:"Area",sGrow:"Growth",n_aoife:"Single target, strongest after 3 upgrades",n_oisin:"Hits groups, low attack",n_scathach:"Hard-hitting from the start, only 1 upgrade",n_fionn:"Always uses the winning element, but average attack and no upgrades"}
};
const t=(k,v)=>{ let s=(STR[LANG]&&STR[LANG][k])||STR.en[k]||k; if(v) s=s.replace(/\{(\w+)\}/g,(m,x)=>v[x]!==undefined?v[x]:m); return BR.lang==="cn"?TR(s):s; };
const jobs=k=>t("j_"+k).split("|");
const ZH_UI=LANG==="zh";

/* ================= config ================= */
const LW=960, LH=540;
const ELS=["metal","wood","water","fire","earth"], elN=e=>t("el_"+e);
const BEATS={metal:"wood",wood:"earth",earth:"water",water:"fire",fire:"metal"};
const KINDS={  // dps = damage per second at rank 0; the per-attack hit is dps × the real length of that rank's move
  sword:  {gen:"m",el:"metal",cost:70, dps:26,range:95},
  hammer: {gen:"m",el:"earth",cost:110,dps:20,range:95, aoe:70,stun:.6},
  trident:{gen:"f",el:"water",cost:80, dps:14,range:130,slow:1},
  staff:  {gen:"a",el:"wood", cost:100,dps:14,range:170,aoe:60},
  bow:    {gen:"f",el:"fire", cost:70, dps:15,range:230},
};
const KORDER=["sword","bow","staff","trident","hammer"];
const UP_COST=[0,1,1.4,1.9], DPS_MUL=[1,1.6,2.4,3.5];
const HEROES_ALL={
  // balance: rarer = stronger at the start but fewer upgrades; Fionn always hits with the counter element (×1.5) but cannot upgrade
  aoife:   {name:"Aoife",   r:"S-",ranks:4,dps:28,range:210,aoe:0},
  oisin:   {name:"Oisín",   r:"S", ranks:3,dps:22,range:190,aoe:75},
  scathach:{name:"Scáthach",r:"S+",ranks:2,dps:40,range:150,aoe:55},
  fionn:   {name:"Fionn",   r:"O", ranks:1,dps:26,range:200,aoe:50},
};
const HEROES=Object.fromEntries(Object.entries(HEROES_ALL).filter(([id])=>HC_BY&&HC_BY[id]&&HC_RW));
const HERO_UP=[0,160,260,380];
const SPEC={hare:{spd:52,hp:60},fox:{spd:44,hp:95},wolf:{spd:40,hp:140},badger:{spd:32,hp:200},stag:{spd:38,hp:190},boar:{spd:30,hp:280},bear:{spd:24,hp:480},golem:{spd:18,hp:820}};
const WAVES=[[["hare","fox"],8],[["hare","fox","wolf"],10],[["fox","wolf","badger"],12],[["wolf","badger","stag"],13],[["wolf","stag"],8,"leprechaun"],
  [["badger","boar","stag"],15],[["boar","stag","bear"],16],[["boar","bear","wolf"],18],[["bear","golem","hare"],19],[["bear","golem","boar"],12,"balor"]];
const BOSS={leprechaun:{hp:3200,spd:15,el:"earth",name:"Leprechaun",lives:5},balor:{hp:7000,spd:11,el:"fire",name:"Balor",lives:20}};
const LVN=["A2","B1","B2","C1"], LV_PAY=[10,15,22,30];
/* 都柏林鐵路 (CheChe 2026-12-16): Connolly = the tutorial stage; three lines leave from it, every station is a stage, further = harder.
   Each line has its own monster trait and its own way to play. */
const LINES=[
  {k:"north",col:"#2a9d4b",mode:"classic",trait:"swift",qk:"choice",st:["Clontarf Road","Killester","Howth Junction","Sutton","Howth"]},
  {k:"south",col:"#1e7fd0",mode:"move",trait:"armor",qk:"spell",st:["Tara Street","Grand Canal Dock","Lansdowne Road","Blackrock","Dún Laoghaire"]},
  {k:"west",col:"#e08a1e",mode:"shard",trait:"swarm",qk:"listen",st:["Drumcondra","Broombridge","Ashtown","Clonsilla","Maynooth"]}];
const SP_TIER=[["hare","fox"],["fox","wolf"],["wolf","badger"],["badger","stag"],["stag","boar"],["boar","bear"],["bear","golem"]];
function level(id){
  if(id==="tut") return {id,name:"Connolly",waves:WAVES.slice(0,5),mode:"classic",trait:null,qk:"choice",i:0,hpK:1,layout:2,flip:false};
  const [lk,si]=id.split("-"), li=LINES.findIndex(l=>l.k===lk), L=LINES[li], i=+si, n=6+i, waves=[];
  for(let w=0;w<n;w++){ const tier=Math.min(6,Math.floor((w+i*1.6)/1.5)), cnt=Math.round((8+w*1.1+i)*(L.trait==="swarm"?1.5:1));
    waves.push([SP_TIER[tier],cnt, w===n-1&&i>=2?(i===4?"balor":"leprechaun"):null]); }
  return {id,name:L.st[i],line:L,waves,mode:L.mode,trait:L.trait,qk:L.qk,i,hpK:1+i*.12,layout:ST_LAY[id]??(li+i)%2,flip:false}; }   // no mirroring: each road has its own painted map (Dot)
const TUNE={hp0:.85,hpN:.09,quiz:20,startMoney:90,lives:20,boltEvery:4};
const MONS=new Set(["wild-hare-metal","wild-hare-wood","wild-hare-water","wild-hare-fire","wild-hare-earth","wild-fox-metal","wild-fox-wood","wild-fox-water","wild-fox-fire","wild-fox-earth","wild-wolf-metal","wild-wolf-wood","wild-wolf-water","wild-wolf-fire","wild-wolf-earth","wild-badger-metal","wild-badger-wood","wild-badger-water","wild-badger-fire","wild-badger-earth","wild-boar-metal","wild-boar-wood","wild-boar-water","wild-boar-fire","wild-boar-earth","wild-stag-metal","wild-stag-wood","wild-stag-fire","wild-stag-earth","wild-bear-metal","wild-bear-wood","wild-bear-water","wild-bear-fire","wild-bear-earth","wild-golem-metal","wild-golem-wood","wild-golem-water","wild-golem-fire","wild-golem-earth"]);
const FLIP=MON_FLIP;
/* words: {w, z = meaning in the player's language, l = CEFR level, c = example sentence with the word blanked} */
function cloze(w,x){ if(!x||/\s/.test(w)) return null; for(const st of [w, w.length>4?w.slice(0,-1):null, w.length>5?w.slice(0,-2):null]){ if(!st) continue;
  const m=new RegExp("\\b"+st.replace(/[.*+?^${}()|[\]\\]/g,"\\$&")+"[a-z]*\\b","i").exec(x); if(m&&m[0].length<=w.length+4) return x.slice(0,m.index)+"____"+x.slice(m.index+m[0].length); } return null; }
/* a meaning must never show the answer: drop a leading "tend to：" style English label, then skip words whose meaning still contains the word */
const cleanZ=(w,z)=>{ z=String(z||"").replace(/^\s*[A-Za-z][A-Za-z '.\-]*[：:]\s*/,"").replace(/\s*[（(][^）)]*[A-Za-z][^）)]*[）)]/g,"").trim(); return z&&!z.toLowerCase().includes(w.toLowerCase())?z:null; };
const WORDS=LVN.map(l=>BR.words().filter(o=>o.l===l&&o.z).map(o=>({w:o.w,z:ZH_UI||/[^\x00-\x7f]/.test(o.z)?cleanZ(o.w,o.z):(o.z.toLowerCase().includes(o.w.toLowerCase())?null:o.z),l:o.l,c:cloze(o.w,o.x)})).filter(o=>o.z&&o.z.length<=(ZH_UI?12:28)));
const SW=82;   // rig "host width" of one figure in stage px (figure ≈ 0.87·SW tall)
/* ================= map ================= */
/* road layouts: monsters come from the portal (first point) and walk to the gate (last point). Stations pick one, maybe mirrored top↔bottom. */
/* painted map per road. map-3 (autumn) = tutorial only. Each station gets its own map st-<id> (ChatGPT, 2026-12):
   add its file to MAPS, its traced road to LAYOUTS at the same index, and ST_LAY[id]=index. Until then stations share map-1/map-2. */
const MAPS=["map-1","map-2","map-3"], ST_LAY={};
const LAYOUTS=[
  [[1010,120],[915,119],[835,120],[795,125],[758,140],[730,169],[722,208],[722,248],[718,288],[701,323],[675,354],[645,381],[609,397],[570,405],[530,407],[490,405],[451,396],[418,375],[391,345],[379,307],[390,268],[406,231],[407,191],[385,158],[354,132],[318,117],[278,111],[238,112],[199,121],[165,142],[139,172],[118,207],[109,246],[122,284],[139,320],[150,359],[137,396],[113,428],[77,444],[34,444],[-40,444]],   // traced from Dot's map-1
  [[1010,434],[915,435],[875,435],[836,425],[803,403],[778,371],[768,333],[776,293],[787,255],[790,215],[773,179],[744,151],[709,133],[670,125],[630,127],[591,137],[559,161],[542,197],[533,237],[530,277],[538,315],[556,352],[570,391],[555,428],[520,449],[482,460],[442,465],[402,461],[364,450],[327,434],[300,405],[289,366],[287,326],[290,286],[304,249],[322,213],[328,170],[299,143],[262,127],[223,120],[184,125],[148,144],[117,169],[95,202],[90,241],[90,282],[78,321],[43,338],[-40,340]],   // traced from map-2
  [[1010,157],[929,156],[875,153],[835,151],[795,150],[755,149],[715,150],[675,154],[636,166],[602,190],[582,228],[587,271],[616,303],[654,319],[695,325],[735,328],[774,332],[808,346],[833,370],[843,400],[834,428],[810,450],[777,465],[739,472],[699,475],[659,476],[619,477],[579,477],[539,476],[498,474],[458,472],[418,469],[378,464],[338,457],[300,442],[271,414],[267,376],[288,342],[321,320],[359,307],[398,293],[425,268],[428,234],[407,202],[375,181],[337,169],[298,162],[258,160],[218,164],[181,177],[149,200],[126,231],[116,268],[117,308],[111,346],[86,374],[36,389],[-40,398]]];   // traced from map-3
function catmull(P,n){ const out=[]; for(let i=0;i<P.length-1;i++){ const p0=P[Math.max(0,i-1)],p1=P[i],p2=P[i+1],p3=P[Math.min(P.length-1,i+2)];
  for(let j=0;j<n;j++){ const s=j/n,s2=s*s,s3=s2*s; out.push([0,1].map(k=>.5*((2*p1[k])+(-p0[k]+p2[k])*s+(2*p0[k]-5*p1[k]+4*p2[k]-p3[k])*s2+(-p0[k]+3*p1[k]-3*p2[k]+p3[k])*s3))); } }
  out.push(P[P.length-1]); return out; }
let PATH=[], SEG=[], PLEN=0, SPOTS=[], REC=null, LAYOUT=-1;
function pathAt(s){ s=Math.max(0,Math.min(PLEN-.01,s)); let lo=0,hi=SEG.length-1; while(lo<hi){ const m=(lo+hi+1)>>1; if(SEG[m].s<=s) lo=m; else hi=m-1; }
  const g=SEG[lo], f=(s-g.s)/g.l; return [g.a[0]+(g.b[0]-g.a[0])*f, g.a[1]+(g.b[1]-g.a[1])*f, g.b[0]-g.a[0]]; }
function distToPath(x,y){ let d=1e9; for(const g of SEG){ const vx=g.b[0]-g.a[0],vy=g.b[1]-g.a[1],f=Math.max(0,Math.min(1,((x-g.a[0])*vx+(y-g.a[1])*vy)/(g.l*g.l||1))); d=Math.min(d,Math.hypot(x-g.a[0]-vx*f,y-g.a[1]-vy*f)); } return d; }
function cover(x,y,r){ let n=0; for(let s=0;s<PLEN;s+=10){ const p=pathAt(s); if(Math.hypot(p[0]-x,(p[1]-y)*1.25)<=r) n++; } return n; }
const AVOID={0:[[845,388,80],[578,478,50]],2:[[865,205,50],[665,292,45],[180,262,40]],4:[[180,55,70],[480,55,70],[780,55,70],[600,95,40],[110,130,45],[30,230,55],[110,480,90],[920,400,70],[860,515,60]]};   // painted ponds/stones/houses no pad may sit on (layout*2+flip)
function setLayout(i,flip){ const key=i*2+(flip?1:0); if(key===LAYOUT){ SPOTS.forEach(p=>p.u=null); return; } LAYOUT=key;
  PATH=catmull(LAYOUTS[i].map(([x,y])=>[x,flip?600-y:y]),4); SEG=[]; PLEN=0;
  for(let k=0;k<PATH.length-1;k++){ const a=PATH[k],b=PATH[k+1],l=Math.hypot(b[0]-a[0],b[1]-a[1]); SEG.push({a,b,l,s:PLEN}); PLEN+=l; }
  SPOTS=[]; let side=1; for(let s=90;s<PLEN-60;s+=48){ const [x,y]=pathAt(s), [x2,y2]=pathAt(s+4), dx=x2-x, dy=y2-y, L=Math.hypot(dx,dy)||1;
    for(const sd of [side,-side]){ const px=x-dy/L*72*sd, py=y+dx/L*72*sd;
      if(px<70||px>900||py<95||py>505) continue; if(px<130&&Math.abs(py-PATH[PATH.length-1][1])<150) continue; if(px>820&&Math.abs(py-PATH[0][1])<115) continue; if((AVOID[key]||[]).some(([ax,ay,ar])=>Math.hypot(px-ax,py-ay)<ar)) continue; if(distToPath(px,py)<58) continue; if(SPOTS.some(p=>Math.hypot(p.x-px,p.y-py)<92)) continue;
      SPOTS.push({x:Math.round(px),y:Math.round(py)}); break; } side=-side; }
  REC=SPOTS.reduce((b,p)=>cover(p.x,p.y,150)>cover(b.x,b.y,150)?p:b,SPOTS[0]);
  drawMap(); }
/* finished art (Dot): assets/art/td/map-1.webp etc. Until it arrives the map is drawn here. */
const ART={maps:MAPS.map(n=>A+"assets/art/td/"+n+".webp"),pad:A+"assets/art/td/pad.webp",gate:A+"assets/art/td/gate.webp",portal:A+"assets/art/td/portal.webp"};
const loadImg=src=>new Promise(r=>{ const i=new Image(); i.onload=()=>r(i); i.onerror=()=>r(null); i.src=src; });
async function drawMap(){
  const lay=LAYOUT, [mp0,pad,gate,portal]=await Promise.all([LAYOUT%2?"":ART.maps[LAYOUT>>1],ART.pad,(LAYOUT>>1)<3&&ART.gate,(LAYOUT>>1)<3&&ART.portal].map(s=>s?loadImg(s):null)); if(lay!==LAYOUT) return;
  const mp=mp0;   // painted map for this road (map-1/2/3); if it is missing the road is drawn here
  const P0=PATH[0], PE=PATH[PATH.length-1], gy=Math.max(150,Math.min(LH-90,PE[1]));
  const q=2, c=document.createElement("canvas"); c.width=LW*q; c.height=LH*q; const x=c.getContext("2d"); x.scale(q,q);
  let sd=7; const rnd=()=>{ sd=(sd*9301+49297)%233280; return sd/233280; };
  if(mp) x.drawImage(mp,0,0,LW,LH);
  else {
    const g=x.createLinearGradient(0,0,0,LH); g.addColorStop(0,"#79b956"); g.addColorStop(1,"#5f9e45"); x.fillStyle=g; x.fillRect(0,0,LW,LH);
    for(let i=0;i<520;i++){ x.fillStyle=rnd()<.5?"rgba(255,255,255,.07)":"rgba(0,60,0,.08)"; const px=rnd()*LW,py=rnd()*LH; x.beginPath(); x.ellipse(px,py,6+rnd()*10,3+rnd()*4,0,0,7); x.fill(); }
    const road=(w,col)=>{ x.strokeStyle=col; x.lineWidth=w; x.lineCap="round"; x.lineJoin="round"; x.beginPath(); PATH.forEach((p,i)=>i?x.lineTo(p[0],p[1]):x.moveTo(p[0],p[1])); x.stroke(); };
    road(66,"#1B2421"); road(60,"#a8834f"); road(50,"#d9bd86");
    for(let i=0;i<160;i++){ const [px,py]=pathAt(rnd()*PLEN); x.fillStyle="rgba(120,90,50,.25)"; x.beginPath(); x.arc(px+(rnd()-.5)*36,py+(rnd()-.5)*36,1.5+rnd()*2.5,0,7); x.fill(); }
    const tree=(tx,ty,s)=>{ x.fillStyle="#6b4a2b"; x.strokeStyle="#1B2421"; x.lineWidth=2.5; x.fillRect(tx-4*s,ty-6*s,8*s,16*s); x.strokeRect(tx-4*s,ty-6*s,8*s,16*s);
      for(const [ox,oy,r,cl] of [[0,-22,18,"#3f8a3a"],[-12,-12,14,"#4c9a44"],[12,-12,14,"#4c9a44"],[0,-14,15,"#58a84d"]]){ x.fillStyle=cl; x.beginPath(); x.arc(tx+ox*s,ty+oy*s,r*s,0,7); x.fill(); x.stroke(); } };
    for(let i=0;i<70;i++){ const tx=rnd()*LW, ty=40+rnd()*(LH-40); if(distToPath(tx,ty)<60||SPOTS.some(p=>Math.hypot(p.x-tx,p.y-ty)<58)||tx<70&&Math.abs(ty-gy)<110||tx>860&&Math.abs(ty-P0[1])<150) continue; tree(tx,ty,.7+rnd()*.5); }
    for(let i=0;i<26;i++){ const tx=rnd()*LW, ty=rnd()*LH; if(distToPath(tx,ty)<45) continue; x.fillStyle="#9aa3a0"; x.strokeStyle="#1B2421"; x.lineWidth=2; x.beginPath(); x.ellipse(tx,ty,7+rnd()*6,5+rnd()*3,0,0,7); x.fill(); x.stroke(); }
  }
  const py=P0[1];
  if(portal) x.drawImage(portal,815,py-124,170,145);   // stone arch: opening floor lands on the road start
  else { const pg=x.createRadialGradient(960,py,10,960,py,140); pg.addColorStop(0,"rgba(220,180,255,.95)"); pg.addColorStop(.5,"rgba(120,60,190,.55)"); pg.addColorStop(1,"rgba(60,20,120,0)"); x.fillStyle=pg; x.fillRect(800,py-140,160,280); }
  const g0=gy-85;
  if(gate) x.drawImage(gate,-29,gy-129,150,147);   // tower: the door path ends on the road
  else { x.fillStyle="#8d8a83"; x.strokeStyle="#1B2421"; x.lineWidth=3; x.fillRect(0,g0,52,180); x.strokeRect(-3,g0,55,183);
    for(let i=0;i<6;i++) x.strokeRect(0,g0+i*30,26+(i%2)*26,30);
    for(let i=0;i<3;i++){ x.fillStyle="#8d8a83"; x.fillRect(4+i*16,g0-14,12,16); x.strokeRect(4+i*16,g0-14,12,16); }
    x.fillStyle="#5a3a22"; x.beginPath(); x.moveTo(52,g0+110); x.lineTo(52,g0+60); x.arc(30,g0+60,22,0,Math.PI,true); x.lineTo(8,g0+110); x.fill(); x.stroke(); }
  for(const p of SPOTS){
    if(pad){ x.drawImage(pad,p.x-40,p.y-40,80,80); continue; }
    x.fillStyle="rgba(0,0,0,.18)"; x.beginPath(); x.ellipse(p.x,p.y+4,34,14,0,0,7); x.fill();
    x.fillStyle="#b9b2a3"; x.strokeStyle="#1B2421"; x.lineWidth=2.5; x.beginPath(); x.ellipse(p.x,p.y,32,13,0,0,7); x.fill(); x.stroke();
    x.fillStyle="#d4cdbd"; x.beginPath(); x.ellipse(p.x,p.y-2,24,8,0,0,7); x.fill(); }
  document.getElementById("bg").src=c.toDataURL("image/jpeg",.86); c.width=c.height=0;
}
/* ================= layout ================= */
const $=id=>document.getElementById(id), stage=$("stage"), cv=$("cv"); let FIT={s:1,rot:0}, Q=1;
/* The map keeps still relative to the phone: when the phone turns and the browser turns the page, the stage turns back
   by the same angle (iPhone web pages can't lock orientation). Base angle = how the phone was held when the game opened. */
const devAngle=()=>{ const o=screen.orientation&&typeof screen.orientation.angle==="number"?screen.orientation.angle:(typeof window.orientation==="number"?window.orientation:0); return ((o%360)+360)%360; };
const A0=devAngle(), R0=innerHeight>innerWidth*1.05?90:0;
function fit(){ const vw=innerWidth, vh=innerHeight, port=vh>vw*1.05;
  let deg=(((R0-(devAngle()-A0))%360)+360)%360; if((deg%180!==0)!==port) deg=port?90:0;   // angle not updated yet / unknown: plain fit
  const side=deg%180!==0, s=side?Math.min(vh/LW,vw/LH):Math.min(vw/LW,vh/LH);
  FIT={s,deg}; stage.style.transform=`translate(-50%,-50%) rotate(${deg}deg) scale(${s})`;
  Q=Math.min(2.4,s*(devicePixelRatio||1)); cv.width=Math.round(LW*Q); cv.height=Math.round(LH*Q); }
function toStage(cx,cy){ const x=(cx-innerWidth/2)/FIT.s, y=(cy-innerHeight/2)/FIT.s, r=FIT.deg*Math.PI/180, c=Math.round(Math.cos(r)), n=Math.round(Math.sin(r));
  return [x*c+y*n+LW/2, -x*n+y*c+LH/2]; }
/* ================= state ================= */
let G=null, HERO=Object.keys(HEROES)[0]||null;
/* opening shot (CheChe 12/16): zoom in on the portal, follow the road to the castle, pull back to the whole map. Tap to skip.
   It also gives the first listening word time to load; the quiz waits for it at most 2.5 s more. */
function intro(done){
  const els=[$("bg"),$("cv")], P=PATH, n=P.length, S=2, cam=(x,y,s)=>{ const tx=Math.min(0,Math.max(LW-LW*s,LW/2-x*s)), ty=Math.min(0,Math.max(LH-LH*s,LH/2-y*s)); return `translate(${tx}px,${ty}px) scale(${s})`; };
  const pts=[0,.25,.5,.75,.99].map(f=>P[Math.min(n-1,Math.floor(f*(n-1)))]), kf=[...pts.map((p,i)=>({transform:cam(p[0],p[1],S),offset:i/(pts.length)*.8})),{transform:cam(480,270,1),offset:1}];
  els.forEach(e=>e.style.transformOrigin="0 0"); const an=els.map(e=>e.animate(kf,{duration:3400,easing:"ease-in-out"}));
  banner(G.L.id==="tut"?"Connolly":G.L.name);
  let fin=false; const finish=()=>{ if(fin) return; fin=true; an.forEach(a=>a.cancel()); stage.removeEventListener("pointerdown",skip,true);
    Promise.race([LWAIT,new Promise(r=>setTimeout(r,2500))]).then(done); };
  const skip=e=>{ e.stopPropagation(); finish(); }; stage.addEventListener("pointerdown",skip,true); an[0].onfinish=finish; }
function newGame(id){
  const L=level(id||"tut"); setLayout(L.layout,L.flip);
  closeMenu(); $("banner").classList.remove("show"); G={L,shards:0,clock:0,money:TUNE.startMoney,lives:TUNE.lives,wave:0,units:[],mons:[],queue:[],fx:[],speed:1,paused:false,over:false,phase:"quiz",
    heroUsed:!HERO,bolts:0,boltArm:false,asked:0,right:0,miss:[],kills:0,bestLv:0,lastMiss:[],cards:[],saved:[],wl:0,wk:0,wlh:0,sel:null,slowAll:0};
  $("help").textContent=t("help"); $("spd").textContent="1×"; $("pause").textContent="⏸"; $("shardp").style.display=L.mode==="shard"?"":"none"; updHud(); listenPre(); intro(()=>{ if(G&&G.L===L) startQuiz(); });
}
function updHud(){ $("cards").innerHTML=G.cards.map((c,i)=>`<button data-card="${i}">🪄 ${c.w}</button>`).join(""); $("money").textContent=G.money; $("hp").textContent=G.lives;
  $("wv").textContent=t("wave",{n:Math.min(G.L.waves.length,G.wave+1),m:G.L.waves.length}); $("shard").textContent=G.shards; $("bolt").textContent=t("bolt",{n:G.bolts}); $("bolt").classList.toggle("on",G.boltArm);
  // an open build/upgrade sheet follows the money: buttons light up as soon as the coins or shards are enough (CheChe 12/16)
  if(MENU.u||MENU.spot){ const k=G.money+"/"+G.shards; if(k!==MENU.k){ if(MENU.u) openUnit(MENU.u); else renderSpot(showRec()&&MENU.spot===REC?recKind():null); MENU.k=k; } } }
/* ================= quiz phase ================= */
let QZ=null;
const qSec=()=>G&&G.L.qk==="spell"?30:TUNE.quiz;   // spelling needs more time than picking (Dot 12/16)
function startQuiz(){
  G.phase="quiz"; closeMenu(); $("go").style.display="none"; $("nextinfo").style.display="none";
  const qs=qSec(); QZ={max:qs,left:qs,lv:0,streakLv:0,right:0,gain:0,q:null,lock:false,resc:G.lastMiss.filter(w=>w.c).slice(0,2),miss:[]}; $("quiz").style.display="flex"; nextQ(); qLast=0; qTick();
}
function lvTag(li){ const lv=$("qlv"); lv.textContent=t("lvPay",{l:LVN[li],p:LV_PAY[li]}); lv.className="lv"+li; }
function qFoot(){ $("qstat").textContent=t("right",{n:QZ.right})+(QZ.right?t("boltHint",{n:TUNE.boltEvery}):""); $("qgain").textContent=`+💰${QZ.gain}`; }
/* listening: the next word of each level is picked early and its recording fetched, so the sound plays without a wait */
const LPRE=[];
let LWAIT=Promise.resolve();
function listenPre(qk){ if((qk||(G&&G.L.qk))!=="listen") return; for(let l=0;l<LVN.length;l++) if(!LPRE[l]&&WORDS[l].length){ const fr=WORDS[l].filter(o=>!(G.seen&&G.seen.has(o.w))), src=fr.length?fr:WORDS[l]; LPRE[l]=src[Math.random()*src.length|0]; const pr=PRE(LPRE[l].w); if(l===0) LWAIT=pr; } }
/* wrong options must really be wrong: no option may share a meaning (or a 2-character piece of one) or a word stem with the answer (CheChe 12/16) */
const zSeg=z=>String(z).split(/[；;，,、\/]/).map(x=>x.trim()).filter(Boolean);
const zBi=z=>{ const b=new Set(); for(const seg of zSeg(z)){ const c=seg.replace(/[^\u3400-\u9fff]/g,""); for(let i=0;i<c.length-1;i++) b.add(c.slice(i,i+2)); if(c.length===1) b.add(c); } return b; };
const DEGREE=new Set("well much far very so too quite still just even really pretty rather fairly almost nearly".split(" "));   // these fit the same blanks ("___ above our budget")
function clash(a,b){ if(a.w===b.w||a.z===b.z) return true; if(DEGREE.has(a.w)&&DEGREE.has(b.w)) return true; const n=Math.min(4,a.w.length,b.w.length); if(n>=3&&a.w.slice(0,n)===b.w.slice(0,n)) return true;
  const sa=zSeg(a.z), sb=new Set(zSeg(b.z)); if(sa.some(x=>sb.has(x))) return true; const ba=zBi(a.z), bb=zBi(b.z); for(const x of ba) if(bb.has(x)) return true; return false; }
function pickOpts(w,src){ const opts=[w]; let tries=0; while(opts.length<4&&tries++<400){ const o=src[Math.random()*src.length|0]; if(!opts.some(p=>clash(p,o))) opts.push(o); }
  while(opts.length<4){ const o=src[Math.random()*src.length|0]; if(!opts.some(p=>p.w===o.w||p.z===o.z)) opts.push(o); } return opts.sort(()=>Math.random()-.5); }
/* fewer repeats: a word is not asked again in the same game until its level's pool has been used up */
function pickW(pool){ G.seen=G.seen||new Set(); let left=pool.filter(o=>!G.seen.has(o.w)); if(!left.length){ pool.forEach(o=>G.seen.delete(o.w)); left=pool; } const w=left[Math.random()*left.length|0]; G.seen.add(w.w); return w; }
function nextQ(){
  if(QZ.resc.length){ // 救場題: last quiz's wrong word, asked again inside its example sentence
    const w=QZ.resc.shift(), li=Math.max(0,LVN.indexOf(w.l)), opts=pickOpts(w,WORDS[li]);
    QZ.q={w,zh:false,opts,resc:true}; QZ.lock=false; $("qresc").style.display="block"; $("qresc").textContent=t("rescT");
    $("qw").className="sent"; $("qw").textContent=w.c; $("qsub").textContent=t("rescSub",{z:w.z}); lvTag(li); qFoot();
    $("opts").className=""; $("opts").innerHTML=opts.map((o,i)=>`<button class="op" data-i="${i}">${o.w}</button>`).join(""); return; }
  $("qresc").style.display="none"; $("qw").className="";
  const qk=G.L.qk;
  if(qk==="spell"){ // 拼字: meaning shown, tap the letters in order (a few spare letters mixed in)
    const pool=WORDS[QZ.lv].filter(o=>/^[a-z]{3,8}$/.test(o.w)); const w=pickW(pool);
    const extra="etaoinsrhl".split("").sort(()=>Math.random()-.5).slice(0,w.w.length>6?1:2);
    const n=w.w.length, giv=new Set(); while(giv.size<Math.max(1,Math.round(n*.3))) giv.add(Math.random()*n|0);
    const miss=[...Array(n).keys()].filter(i=>!giv.has(i)), tiles=[...miss.map(i=>w.w[i]),...extra].sort(()=>Math.random()-.5);
    QZ.q={w,spell:true,giv,miss,fill:Array(n).fill(null),used:[],tiles,hn:0,el:0,next:HINT_GAP[0]}; QZ.lock=false; $("qsub").textContent=t("pickSpell"); lvTag(QZ.lv); spellDraw(); qFoot(); return; }
  if(qk==="listen"){ // 聽力: hear the word, pick its meaning
    const pool=WORDS[QZ.lv]; let w=LPRE[QZ.lv]&&!(G.seen&&G.seen.has(LPRE[QZ.lv].w))?LPRE[QZ.lv]:pickW(pool); (G.seen=G.seen||new Set()).add(w.w); LPRE[QZ.lv]=null; listenPre(); const opts=pickOpts(w,pool);
    QZ.q={w,zh:true,opts,listen:true}; QZ.lock=false; $("qw").innerHTML=`<button class="op" id="qsay" style="font-size:30px;padding:6px 26px">🔊</button>`; $("qsub").textContent=t("pickListen"); lvTag(QZ.lv);
    $("opts").className=""; $("opts").innerHTML=opts.map((o,i)=>`<button class="op" data-i="${i}">${o.z}</button>`).join(""); qFoot(); SAY(w.w); return; }
  const pool=WORDS[QZ.lv]; let w=pickW(pool);
  const zh=Math.random()<.5, opts=pickOpts(w,pool);
  QZ.q={w,zh,opts}; QZ.lock=false; $("qw").textContent=zh?w.w:w.z; $("qsub").textContent=zh?t("pickZh"):t("pickEn"); lvTag(QZ.lv);
  $("opts").className=""; $("opts").innerHTML=opts.map((o,i)=>`<button class="op" data-i="${i}">${zh?o.z:o.w}</button>`).join(""); qFoot();
}
const HINT_GAP=[2.5,1.5,1.2,1];
const row=(cells,st)=>`<div style="display:flex;justify-content:center;gap:4px;${st}">${cells.map(c=>`<span style="display:inline-block;width:30px;text-align:center">${c||"&nbsp;"}</span>`).join("")}</div>`;   // seconds before the first hint letter, then between hints (CheChe 12/16: 1.5 → 1.2 → 1 s)
function spellDraw(hintOnly){ const q=QZ.q, hs=new Set(q.miss.slice(0,q.hn));
  $("qw").innerHTML=`<div style="font-size:24px;color:#555">${q.w.z}</div>`
   +row(q.w.w.split("").map((c,i)=>hs.has(i)?c:""),"font-size:20px;color:#e08a1e;min-height:24px")   // hint letters sit right above their blanks
   +row(q.w.w.split("").map((c,i)=>q.giv.has(i)?`<span style="color:#7a8a84">${c}</span>`:(q.fill[i]||"_")),"");
  if(hintOnly) return;
  $("opts").className="spell"; $("opts").innerHTML=q.tiles.map((c,i)=>`<button class="op${q.used.some(u=>u.t===i)?" used":""}" data-l="${i}">${c}</button>`).join("")+`<button class="op" data-back="1">⌫</button>`; }
function qLetter(i){ const q=QZ&&QZ.q; if(!q||!q.spell||QZ.lock||q.used.some(u=>u.t===i)) return; const pos=q.miss.find(p=>!q.fill[p]); if(pos==null) return;
  q.used.push({t:i,p:pos}); q.fill[pos]=q.tiles[i]; spellDraw();
  if(q.miss.every(p=>q.fill[p])){ QZ.lock=true; const typed=q.w.w.split("").map((c,j)=>q.giv.has(j)?c:q.fill[j]).join(""), ok=typed===q.w.w; G.asked++; $("opts").className="spell lock";
    $("qw").innerHTML=`<div style="font-size:24px;color:#555">${q.w.z}</div><div style="letter-spacing:4px">${q.w.w.split("").join(" ")}</div>`; $("qw").style.color=ok?"#1f8a3a":"#c0392b"; setTimeout(()=>{ $("qw").style.color=""; },ok?250:1100);
    if(ok){ G.right++; QZ.right++; const pay=LV_PAY[QZ.lv]; QZ.gain+=pay; G.money+=pay; G.bestLv=Math.max(G.bestLv,QZ.lv); if(QZ.right%TUNE.boltEvery===0) G.bolts++;
      if(++QZ.streakLv>=2&&QZ.lv<3){ QZ.lv++; QZ.streakLv=0; } updHud(); setTimeout(()=>{ if(QZ&&G.phase==="quiz") nextQ(); },350); }
    else { QZ.streakLv=0; if(!G.miss.some(m=>m.w===q.w.w)) G.miss.push(q.w); if(!QZ.miss.some(m=>m.w===q.w.w)) QZ.miss.push(q.w); setTimeout(()=>{ if(QZ&&G.phase==="quiz") nextQ(); },1200); } } }
function qBack(){ const q=QZ&&QZ.q; if(!q||!q.spell||QZ.lock||!q.used.length) return; const u=q.used.pop(); q.fill[u.p]=null; spellDraw(); }
function qAnswer(i){
  if(!QZ||QZ.lock||G.phase!=="quiz"||!QZ.q.opts) return; QZ.lock=true; const q=QZ.q, ok=q.opts[i].w===q.w.w, btn=$("opts").children[i]; $("opts").className="lock"; G.asked++;
  if(q.listen) $("qw").innerHTML=`<span style="font-size:34px">${q.w.w}</span>`;
  if(ok&&q.resc){ G.right++; QZ.right++; const pay=LV_PAY[Math.max(0,LVN.indexOf(q.w.l))]; QZ.gain+=pay; G.money+=pay; btn.classList.add("ok");
    if(G.cards.length<3) G.cards.push({w:q.w.w,z:q.w.z}); if(!G.saved.includes(q.w.w)) G.saved.push(q.w.w); $("qresc").textContent=t("saved",{w:q.w.w});
    updHud(); qFoot(); setTimeout(()=>{ if(QZ&&G.phase==="quiz") nextQ(); },900); return; }
  if(ok){ G.right++; QZ.right++; const pay=LV_PAY[QZ.lv]; QZ.gain+=pay; G.money+=pay; btn.classList.add("ok"); G.bestLv=Math.max(G.bestLv,QZ.lv);
    if(QZ.right%TUNE.boltEvery===0) G.bolts++;
    if(++QZ.streakLv>=2&&QZ.lv<3){ QZ.lv++; QZ.streakLv=0; }
    updHud(); setTimeout(()=>{ if(QZ&&G.phase==="quiz") nextQ(); },250);
  } else { btn.classList.add("no"); const r=q.opts.findIndex(p=>p.w===q.w.w); $("opts").children[r].classList.add("ok"); QZ.streakLv=0;
    if(!G.miss.some(m=>m.w===q.w.w)) G.miss.push(q.w); if(!q.resc&&!QZ.miss.some(m=>m.w===q.w.w)) QZ.miss.push(q.w); setTimeout(()=>{ if(QZ&&G.phase==="quiz") nextQ(); },1100); }
}
let qLast=0;
function qTick(){ if(!QZ||!G||G.phase!=="quiz") return; const n=performance.now(); if(!qLast) qLast=n; const dt=G.paused?0:(n-qLast)/1000; if(!(QZ.q&&QZ.q.resc)) QZ.left-=dt; qLast=n;   // 🆘 rescue questions are outside the countdown (CheChe 12/16)
  const sq=QZ.q; if(sq&&sq.spell&&!QZ.lock&&sq.hn<sq.miss.length){ sq.el+=dt; if(sq.el>=sq.next){ sq.hn++; sq.next+=HINT_GAP[Math.min(sq.hn,HINT_GAP.length-1)]; spellDraw(true); } }
  $("qbar").firstElementChild.style.width=Math.max(0,QZ.left/QZ.max*100)+"%";
  if(QZ.left<=0){ qLast=0; endQuiz(); return; } requestAnimationFrame(qTick); }
function endQuiz(){ if(!QZ) return; G.lastMiss=QZ.miss; $("quiz").style.display="none"; G.phase="build"; prepWave(); banner(t("quizDone",{n:QZ.right,g:QZ.gain})); QZ=null; updHud(); }
/* ================= build / waves ================= */
function waveEls(n){ const s=[...ELS].sort(()=>Math.random()-.5); return n<2?s.slice(0,2):n<6?s.slice(0,3):s; }
function prepWave(){ const def=G.L.waves[G.wave]; G.next={els:waveEls(G.wave),def};
  const ni=$("nextinfo"); ni.style.display="block"; ni.innerHTML=(G.L.trait?`<b style="color:#7b4bd0">${t("tr_"+G.L.trait)}</b><br>`:"")+t("next",{n:G.wave+1,boss:def[2]?"👑 "+BOSS[def[2]].name+" + ":"",c:def[1]})+G.next.els.map(e=>`<span class="elb el-${e}"></span>${elN(e)}`).join("")+`<br>${t("nextTip")}`;
  $("go").style.display="block"; }
function startWave(){ if(!G||G.phase!=="build") return; closeMenu(); const def=G.next.def; $("go").style.display="none"; $("nextinfo").style.display="none";
  const q=[]; for(let i=0;i<def[1];i++) q.push({sp:def[0][Math.random()*def[0].length|0],el:G.next.els[Math.random()*G.next.els.length|0]});
  if(def[2]) q.splice(Math.floor(q.length*.6),0,{boss:def[2]});
  G.queue=q; G.spawnT=.5; G.phase="fight"; G.wl=0; G.wk=0; G.wlh=0; banner(def[2]?t("waveB",{n:G.wave+1}):t("waveN",{n:G.wave+1})); updHud(); }
function spawn(s){ const n=G.wave; let m;
  const L=G.L, tk=L.trait==="swift"?[1.3,.85]:L.trait==="swarm"?[1,.6]:[1,1];
  if(s.boss){ const B=BOSS[s.boss], hp=B.hp*(1+L.i*.15); m={boss:1,pk:"town-"+s.boss,hp,max:hp,spd:B.spd*tk[0],el:B.el,lives:B.lives,size:1.7,name:B.name}; }
  else { const S=SPEC[s.sp]; let pk=`wild-${s.sp}-${s.el}`, el=s.el; if(!MONS.has(pk)){ el=ELS.find(e=>MONS.has(`wild-${s.sp}-${e}`)); pk=`wild-${s.sp}-${el}`; }
    const hm=(TUNE.hp0+(n+L.i*2)*TUNE.hpN)*L.hpK*tk[1]; m={pk,hp:S.hp*hm,max:S.hp*hm,spd:S.spd*tk[0]*(.95+Math.random()*.12),el,lives:1,size:s.sp==="golem"||s.sp==="bear"?1.2:1}; }
  Object.assign(m,{s:0,off:(Math.random()-.5)*18,slow:G.slowAll>0?G.slowAll:0,stun:0,flash:0,face:-1,img:img(`${A}assets/art/${m.pk}.webp`)}); G.mons.push(m); }
/* ================= units (the game's own parts rig, one shared canvas) ================= */
const IMGS={}; function img(src){ return IMGS[src]||(IMGS[src]=Object.assign(new Image(),{src})); }
const RKEYS=["act","t0","impactDone","impactCb","hitCb","hitI","shI","trail","fxs","tgt","tgtT","hp","tipP","fistP","shP","cur"];
function swapIn(u){ for(const k of RKEYS) RIG[k]=u.rs[k]; }
function swapOut(u){ for(const k of RKEYS) u.rs[k]=RIG[k]; }
function unitObj(u){
  if(u.hero){ const c=HC_BY[u.hero], r=u.r, key=`${c.id}-${r}`, W=HC_RW[c.wpn], gp=Array.isArray(W.grip[0])?W.grip[r]:W.grip, lv=Math.min(3,1+Math.floor((c.fx+2*r)/3)), P="assets/art/rig/w/";
    return {key,hc:c.id,kind:c.wpn,rank:r,tier:lv-1,vr:lv,el:c.els[0],els:c.els,wimg:`${P}${W.img(r)}.webp`,grip:gp,seg:W.seg?`${P}${W.seg(r)}.webp`:null,simg:W.shield?`${P}${W.shield}.webp`:null,sgrip:W.sgrip,paint:null,masks:new Set()}; }
  const K=KINDS[u.k], kind=WKIND[K.el][u.r];
  return {key:`${K.gen}-${K.el}${u.r+1}`,tier:u.r,el:K.el,rank:u.r,vr:0,kind:RIG_KIND[kind]||u.k,wimg:`assets/art/weapon-${K.el}-${u.r+1}.webp`,grip:KIND_GRIP[kind]||[.24,.76,.42]};
}
function preloadUnit(o){ const h=RIG.man&&RIG.man.h[o.key]; if(h) Object.keys(h).forEach(n=>rigImg(`assets/art/rig/h/${o.key}/${n}.webp`)); [o.wimg,o.seg,o.simg].forEach(s=>s&&rigImg(s)); }
function moveLen(o){ const R=rigMove(o); return Math.max(R.hand[R.hand.length-1][0],R.dur||0)+80; }
function stats(u){ if(u.hero){ const H=HEROES[u.hero]; return {dps:H.dps*(1+u.r*.55),range:H.range,aoe:H.aoe,el:null}; }
  const K=KINDS[u.k]; return {dps:K.dps*DPS_MUL[u.r],range:K.range*(1+u.r*.06),aoe:K.aoe||0,el:K.el,slow:K.slow,stun:K.stun}; }
function placeUnit(spot,k,hero){
  const u={spot,x:spot.x,y:spot.y+6,k,hero,r:0,cd:0,face:spot.x<480?1:-1,rs:{act:null,t0:0,impactDone:true,hitI:0,shI:0,trail:[],fxs:{}},spent:0,tgtM:null};
  u.o=unitObj(u); preloadUnit(u.o); u.rs.cur=u.o; spot.u=u; G.units.push(u); return u; }
function upgradeUnit(u){ u.r++; u.o=unitObj(u); u.rs.cur=u.o; u.rs.act=null; preloadUnit(u.o); fxText(u.x,u.y-80,"⬆ "+jobName(u),"#ffe680",16); }
const jobName=u=>(u.hero?jobs(u.hero):jobs(u.k))[u.r];
function bestEl(u,m){ const els=HC_BY[u.hero].els; return els.find(e=>BEATS[e]===m.el)||els.find(e=>BEATS[m.el]!==e)||els[0]; }
function monPos(m){ const p=pathAt(m.s); return [p[0],p[1]+m.off]; }
function inRange(u,m,range){ const [mx,my]=monPos(m); return Math.hypot(mx-u.x,(my-u.y)*1.25)<=range; }
function unitAttack(u){
  const st=stats(u); let tgt=G.mons.filter(m=>!m.dead&&m.s>0&&inRange(u,m,st.range)).sort((a,b)=>b.s-a.s)[0]; if(!tgt) return;
  const len=moveLen(u.o)/1000, per=st.dps*Math.max(1.05,len+.25);
  u.tgtM=tgt; const [mx]=monPos(tgt); u.face=mx>=u.x?1:-1;
  swapIn(u);
  rigAttack(null,(i,n)=>{ if(!G||G.over) return; let m=u.tgtM; if(!m||m.dead){ m=G.mons.filter(x=>!x.dead&&inRange(u,x,st.range+30)).sort((a,b)=>b.s-a.s)[0]; u.tgtM=m; } if(!m) return;
    const el=u.hero?bestEl(u,m):st.el, d=per/n;
    if(st.aoe){ const [tx,ty]=monPos(m); G.mons.filter(x=>!x.dead&&Math.hypot(monPos(x)[0]-tx,monPos(x)[1]-ty)<=st.aoe).forEach(x=>hurt(x,x===m?d:d*.6,el,st)); }
    else hurt(m,d,el,st); });
  RIG.t0=G.clock; swapOut(u); u.cd=Math.max(1.05,len+.25);
}
/* ================= combat ================= */
const mult=(a,d)=>BEATS[a]===d?1.5:BEATS[d]===a?.7:1;
function hurt(m,dmg,el,st){ if(m.dead) return; const mu=mult(el,m.el); m.hp-=dmg*mu*(G.L.trait==="armor"&&mu<=1?.65:1); m.flash=.12;
  if(st&&st.slow) m.slow=Math.max(m.slow,2.2); if(st&&st.stun&&!m.boss) m.stun=Math.max(m.stun,st.stun);
  if(mu!==1&&Math.random()<.5){ const [x,y]=monPos(m); fxText(x,y-50*m.size,mu>1?t("beat"):t("weak"),mu>1?"#fff":"#ffc9c9",13); }
  if(m.hp<=0) kill(m); }
function kill(m){ m.dead=1; m.dieT=.35; G.kills++; G.wk++;
  if(G.L.mode==="shard"){ const n=m.boss?8:1; G.shards+=n; const [x,y]=monPos(m); fxText(x,y-40,"💎+"+n,"#9fe7ff",13); updHud(); } if(m.boss) banner(t("bossDown",{n:m.name})); }
function fxText(x,y,s,col,size){ G.fx.push({k:"txt",x,y,t:s,col,size:size||14,life:.8,max:.8}); }
function boltAt(x,y){ G.bolts--; G.boltArm=false; updHud(); G.fx.push({k:"bolt",x,y,life:.4,max:.4});
  G.mons.filter(m=>!m.dead&&Math.hypot(monPos(m)[0]-x,monPos(m)[1]-y)<85).forEach(m=>{ m.hp-=m.boss?m.max*.1:260+G.wave*60; m.flash=.2; m.stun=Math.max(m.stun,m.boss?.5:1.2); if(m.hp<=0) kill(m); }); }
/* ================= loop ================= */
let last=0;
function tick(dt){
  G.clock+=dt*1000; if(G.slowAll>0) G.slowAll-=dt;
  for(const m of G.mons) if(m.dead) m.dieT-=dt;   // fade-outs run in every phase, so the last monster of a wave doesn't stay as a ghost
  if(G.phase==="fight"){
    G.spawnT-=dt; if(G.queue.length&&G.spawnT<=0){ spawn(G.queue.shift()); G.spawnT=Math.max(.75,2.1-G.wave*.12)*(.7+Math.random()*.6); }
    for(const m of G.mons){ if(m.dead) continue; m.flash=Math.max(0,m.flash-dt);
      if(m.stun>0){ m.stun-=dt; continue; } if(m.slow>0) m.slow-=dt;
      const p0=pathAt(m.s); m.s+=m.spd*dt*(m.slow>0?.5:1); const p1=pathAt(m.s); if(Math.abs(p1[0]-p0[0])>.01) m.face=p1[0]<p0[0]?-1:1;
      if(m.s>=PLEN-25){ m.dead=1; m.dieT=0; G.wl++; G.wlh+=Math.min(G.lives,m.lives); G.lives=Math.max(0,G.lives-m.lives); updHud(); shake(); if(G.lives<=0) return end(false); } }
    for(const u of G.units){ u.cd-=dt; if(u.cd<=0&&!u.rs.act) unitAttack(u); }
    if(!G.queue.length&&!G.mons.some(m=>!m.dead)){ G.wave++; G.units.forEach(u=>{ u.rs.act=null; });
      if(G.wave>=G.L.waves.length) return end(true);
      const bonus=25+G.wave*5; G.money+=bonus; updHud(); G.phase="wait"; setTimeout(()=>{ if(G&&!G.over) showSum(bonus); },700); }
  }
  G.mons=G.mons.filter(m=>!m.dead||m.dieT>0);
  for(const f of G.fx) f.life-=dt; G.fx=G.fx.filter(f=>f.life>0);
}
function showSum(bonus){
  const def=G.L.waves[G.wave], s=document.createElement("div"); s.className="scr"; s.id="sum";
  s.innerHTML=`<div class="card"><h1>${t("sumT",{n:G.wave})}</h1>
   <div class="rows"><b>${t("sKill")}</b><span>${t("nUnits",{n:G.wk})}</span><b>${t("sLeak")}</b><span>${G.wl?t("leak",{n:G.wl,h:G.wlh}):t("perfect")}</span><b>${t("sBonus")}</b><span>${t("bonus",{b:bonus,m:G.money})}</span>
   ${G.lastMiss.length?`<b>${t("sMiss")}</b><span>${G.lastMiss.map(w=>`<b style="text-align:left">${w.w}</b> ${w.z}`).join(", ")}</span>`:""}
   <b>${t("sNext")}</b><span>${t("nextW",{n:G.wave+1,c:def[1],boss:def[2]?" + 👑 "+BOSS[def[2]].name:""})}</span></div>
   ${G.lastMiss.some(w=>w.c)?`<p style="font-weight:800;color:#7b4bd0">${t("rescNote")}</p>`:""}
   <button class="big" id="qGo">${t("startQ",{s:qSec()})}</button></div>`;
  stage.appendChild(s); s.querySelector("#qGo").addEventListener("pointerdown",e=>{ e.stopPropagation(); s.remove(); startQuiz(); });
}
function useCard(i){ const c=G.cards[i]; if(!c||G.phase!=="fight"){ fxText(480,300,t("magicLater"),"#fff",18); return; } G.cards.splice(i,1);
  for(const m of G.mons){ if(m.dead) continue; m.slow=Math.max(m.slow,5); const [x,y]=monPos(m); fxText(x,y-50,c.w.toUpperCase()+"!","#d9b8ff",15); }
  G.slowAll=5; banner(t("magic",{w:c.w.toUpperCase()})); updHud(); }
function shake(){ stage.animate([{marginLeft:"-5px"},{marginLeft:"5px"},{marginLeft:"0"}],{duration:200}); }
function draw(){
  const c=cv.getContext("2d"); c.setTransform(1,0,0,1,0,0); c.clearRect(0,0,cv.width,cv.height);
  if(!G) return; const S=Q, tm=G.clock;
  c.setTransform(S,0,0,S,0,0);
  if(showRec()&&!MENU.spot){ const p=REC, k=(Date.now()%1200)/1200; c.strokeStyle=`rgba(255,230,80,${1-k})`; c.lineWidth=4; c.beginPath(); c.ellipse(p.x,p.y,30+k*26,12+k*10,0,0,7); c.stroke();
    c.font="900 15px system-ui,sans-serif"; c.textAlign="center"; c.lineWidth=4; c.strokeStyle="#1B2421"; c.strokeText(t("recHere"),p.x,p.y-30); c.fillStyle="#ffe680"; c.fillText(t("recHere"),p.x,p.y-30); }
  if(MOVING){ c.strokeStyle="rgba(120,220,255,.9)"; c.lineWidth=3; for(const p of SPOTS) if(!p.u){ c.beginPath(); c.ellipse(p.x,p.y,36,15,0,0,7); c.stroke(); } }
  const rr=MENU.spot&&G.sel?(G.sel==="hero"?HEROES[HERO].range:KINDS[G.sel].range):MENU.u?stats(MENU.u).range:0, rp=MENU.spot||MENU.u;
  if(rp){ c.fillStyle="rgba(255,255,255,.35)"; c.beginPath(); c.ellipse(rp.x,rp.y,34,14,0,0,7); c.fill(); }
  if(rr){ c.fillStyle="rgba(255,240,120,.16)"; c.strokeStyle="rgba(255,255,255,.9)"; c.lineWidth=3; c.setLineDash([10,7]); c.beginPath(); c.ellipse(rp.x,rp.y,rr,rr/1.25,0,0,7); c.fill(); c.stroke(); c.setLineDash([]); }
  const list=[...G.units.map(u=>({y:u.y,u})),...G.mons.map(m=>({y:monPos(m)[1],m}))].sort((a,b)=>a.y-b.y);
  for(const e of list){ if(e.u) drawUnit(c,e.u,tm,S); else drawMon(c,e.m); c.setTransform(S,0,0,S,0,0); }
  c.setTransform(S,0,0,S,0,0);
  for(const f of G.fx){ const a=f.life/f.max;
    if(f.k==="txt"){ c.globalAlpha=Math.min(1,a*1.5); c.font=`900 ${f.size}px system-ui,sans-serif`; c.textAlign="center"; c.lineWidth=4; c.strokeStyle="#1B2421"; const y=f.y-(1-a)*22; c.strokeText(f.t,f.x,y); c.fillStyle=f.col; c.fillText(f.t,f.x,y); c.globalAlpha=1; }
    if(f.k==="bolt"){ c.globalAlpha=a; c.strokeStyle="#fff7a0"; c.lineWidth=8; c.shadowColor="#fff36b"; c.shadowBlur=20; c.beginPath(); c.moveTo(f.x+10,0); c.lineTo(f.x-14,f.y*.45); c.lineTo(f.x+12,f.y*.65); c.lineTo(f.x,f.y); c.stroke(); c.shadowBlur=0;
      c.fillStyle="rgba(255,250,180,.5)"; c.beginPath(); c.ellipse(f.x,f.y,85*(1.2-a*.2),34,0,0,7); c.fill(); c.globalAlpha=1; } }
  if(G.boltArm){ c.fillStyle="rgba(255,240,120,.12)"; c.fillRect(0,0,LW,LH); }
}
function flipCtx(c,F){ const Fi=F.inverse(); return new Proxy(c,{ get(o,p){ if(p==="setTransform") return (a,...r)=>o.setTransform(F.multiply(typeof a==="object"?DOMMatrix.fromMatrix(a):new DOMMatrix([a,...r])));
  if(p==="getTransform") return ()=>Fi.multiply(o.getTransform()); const v=o[p]; return typeof v==="function"?v.bind(o):v; }, set(o,p,v){ o[p]=v; return true; } }); }
function drawUnit(c,u,tm,S){
  const o=u.o; if(!rigReady(o.key)) return;
  swapIn(u);
  try{
    if(o.els&&o.els.length>1) o.el=RIG.act==="atk"?o.els[Math.floor((tm-RIG.t0)/260)%o.els.length]:o.els[0];
    const R=rigMove(o), f=rigFrame(R,tm), m=u.tgtM;
    let dist=SW*1.75; if(m&&!m.dead){ const [mx,my]=monPos(m); dist=Math.abs(mx-u.x); RIG.tgt={x:(u.face>0?mx:2*u.x-mx)*S, y:(my-30*m.size)*S, gy:my*S}; RIG.tgtT=RIG.t0; }
    const lunge=Math.max(.12,Math.min(1,dist/(SW*1.75)));
    const G2={SW,DPR:S,W:0,Hh:0,k:SW*.871/841,Wd:SW*.871/.30*lunge,ox:u.x-SW*.45,oy:u.y-SW*.963};
    const cc=u.face>0?c:flipCtx(c,new DOMMatrix().translate(2*u.x*S,0).scale(-1,1));
    if(f.glow>0) rigAura(cc,o,f,G2);
    rigPaint(cc,o,R,f,G2,true);
    if(RIG.act==="atk") rigFx(cc,o,R,f,G2);
  }catch(e){ console.warn(e); }
  swapOut(u);
  c.setTransform(S,0,0,S,0,0);
  c.font="800 10px system-ui,sans-serif"; c.textAlign="center"; const lab=jobName(u), w=c.measureText(lab).width+8;
  c.fillStyle=u.hero?"rgba(150,100,0,.9)":"rgba(27,36,33,.85)"; c.fillRect(u.x-w/2,u.y+6,w,13); c.fillStyle="#fff"; c.fillText(lab,u.x,u.y+16);
  if(u.mvT>G.clock){ const cd="🔀"+Math.ceil((u.mvT-G.clock)/1000)+"s"; c.font="900 12px system-ui,sans-serif"; c.lineWidth=3; c.strokeStyle="#1B2421"; c.strokeText(cd,u.x,u.y+32); c.fillStyle="#9fe7ff"; c.fillText(cd,u.x,u.y+32); }
}
function drawMon(c,m){
  const im=m.img; if(!im.naturalWidth) return; const [x,y]=monPos(m), sz=58*m.size, ts=G.clock/1000;
  const bob=m.stun>0?0:Math.abs(Math.sin(ts*9+m.off))*3, a=m.dead?Math.max(0,m.dieT/.35):1;
  c.globalAlpha=a; c.fillStyle="rgba(0,0,0,.22)"; c.beginPath(); c.ellipse(x,y,sz*.38,sz*.12,0,0,7); c.fill();
  const flip=(m.face<0)===FLIP.has(m.pk);   // pictures face left unless listed in MON_FLIP (same rule as the battle screen)
  c.save(); c.translate(x,y-bob); if(flip) c.scale(-1,1); if(m.stun>0) c.rotate(.12);
  if(m.flash>0) c.filter="brightness(2.2)"; else if(m.slow>0) c.filter="hue-rotate(170deg) saturate(1.4)";
  c.drawImage(im,-sz/2,-sz*.95,sz,sz); c.restore(); c.filter="none";
  if(!m.dead){ const w=sz*.6; c.fillStyle="rgba(0,0,0,.45)"; c.fillRect(x-w/2,y-sz-6,w,5); c.fillStyle=m.boss?"#ff3b6b":"#ff5a4f"; c.fillRect(x-w/2,y-sz-6,w*Math.max(0,m.hp/m.max),5);
    c.fillStyle=({metal:"#c9ccd6",wood:"#5cb85c",water:"#3a8ee6",fire:"#ef5a3c",earth:"#b48a4a"})[m.el]; c.strokeStyle="#fff"; c.lineWidth=1.5; c.beginPath(); c.arc(x+w/2+6,y-sz-4,5,0,7); c.fill(); c.stroke(); }
  c.globalAlpha=1;
}
function loop(ts){ if(closed) return; requestAnimationFrame(loop); const dt=Math.min(.05,(ts-(last||ts))/1000); last=ts; if(G&&!G.over&&!G.paused&&G.phase!=="quiz") tick(dt*G.speed); draw(); }
/* ================= build sheet ================= */
const MENU={spot:null,u:null};
function recKind(){ const els=G.next?G.next.els:[]; const ok=KORDER.filter(k=>KINDS[k].cost<=G.money);
  const beat=ok.filter(k=>els.includes(BEATS[KINDS[k].el])).sort((a,b)=>KINDS[b].range-KINDS[a].range);
  return beat[0]||(ok.includes("bow")?"bow":ok[0]); }
const showRec=()=>G&&G.L.id==="tut"&&G.phase==="build"&&!G.units.length;
function elLine(el){ const nx=G.next?G.next.els:[], hit=nx.includes(BEATS[el]), weak=nx.find(e=>BEATS[e]===el);
  return t("beats",{a:elN(el),b:elN(BEATS[el])})+(hit?`・<span style="color:#1f8a3a">${t("hasEl",{e:elN(BEATS[el])})}</span>`:"")+(weak?`・<span style="color:#c0392b">${t("fears",{e:elN(weak)})}</span>`:""); }
function sheetPos(y){ const sh=$("sheet"); sh.className=y>LH-230?"top":"bot"; sh.style.display="block"; $("go").style.display="none"; $("nextinfo").style.display="none"; }
function closeSheet(){ $("sheet").style.display="none"; if(G&&G.phase==="build"){ $("go").style.display="block"; $("nextinfo").style.display="block"; } }
function closeMenu(){ MENU.spot=null; MENU.u=null; MENU.k=null; if(G) G.sel=null; closeSheet(); }
function openSpot(sp){ closeMenu(); MENU.spot=sp; const rk=showRec()&&sp===REC?recKind():null; G.sel=rk||null; renderSpot(rk); sheetPos(sp.y); }
function renderSpot(rk){
  const items=[...KORDER, ...(!G.heroUsed?["hero"]:[])], sel=G.sel;
  let h=`<div class="row">`+items.map(k=>{ if(k==="hero"){ const H=HEROES[HERO]; return `<button class="jb hero${sel==="hero"?" sel":""}" data-j="hero"><span class="tag" style="background:#b07800">${H.r}</span><img src="${A}${BR.heroPic(HERO)}" alt="">${H.name}<br><span class="c">${t("free")}</span></button>`; }
    const K=KINDS[k]; return `<button class="jb${G.money<K.cost?" poor":""}${sel===k?" sel":""}" data-j="${k}">${rk===k?`<span class="rec">${t("rec")}</span>`:""}<span class="tag el-${K.el}">${elN(K.el)}</span><img src="${A}assets/art/job-${k}-0.webp" alt="">${jobs(k)[1]}<br><span class="c">💰${K.cost}</span></button>`; }).join("")+`</div>`;
  if(!sel) h+=`<div class="inf"><span class="t">${t("pickJob")}</span><button class="x" data-x="1">✕</button></div>`;
  else if(sel==="hero"){ const H=HEROES[HERO]; h+=`<div class="inf"><span class="t"><b>${H.name} (${H.r})</b>・${t("t_"+HERO)}・${t("autoEl")}・${t("range",{n:H.range})}</span><button class="act" data-buy="hero">${t("sendFree")}</button><button class="x" data-x="1">✕</button></div>`; }
  else { const K=KINDS[sel], poor=G.money<K.cost; h+=`<div class="inf"><span class="t"><b>${jobs(sel)[1]}</b>・${t("r_"+sel)}・${t("range",{n:K.range})}<br>${elLine(K.el)}</span><button class="act${poor?" no":""}" data-buy="${sel}">${poor?t("short",{n:K.cost-G.money}):t("send",{n:K.cost})}</button><button class="x" data-x="1">✕</button></div>`; }
  $("sheet").innerHTML=h;
}
const SHARD_UP=[0,4,9,15], SHARD_HERO=[0,6,12,18];
const upCost=u=>G.L.mode==="shard"?(u.hero?SHARD_HERO:SHARD_UP)[u.r+1]:(u.hero?HERO_UP[u.r+1]:Math.round(KINDS[u.k].cost*UP_COST[u.r+1]));
const cur=()=>G.L.mode==="shard"?"💎":"💰", have=()=>G.L.mode==="shard"?G.shards:G.money;
function openUnit(u){
  closeMenu(); MENU.u=u; const maxR=u.hero?HEROES[u.hero].ranks-1:3, cost=u.r<maxR?upCost(u):0, refund=Math.floor(u.spent*.6);
  const nxt=u.r<maxR?(u.hero?jobs(u.hero):jobs(u.k))[u.r+1]:"", st=stats(u), el=u.hero?null:KINDS[u.k].el;
  const mul=u.r<maxR?((u.hero?1+(u.r+1)*.55:DPS_MUL[u.r+1])/(u.hero?1+u.r*.55:DPS_MUL[u.r])).toFixed(1):0;
  $("sheet").innerHTML=`<div class="inf" style="margin-top:0"><span class="t"><b>${jobName(u)}</b>・${u.hero?t("t_"+u.hero):t("r_"+u.k)}・${t("range",{n:Math.round(st.range)})}<br>${el?elLine(el):t("autoEl")}${mul?"・"+t("dmgUp",{x:mul}):""}</span>
    ${u.r<maxR?`<button class="act${have()<cost?" no":""}" data-up="${cost}">${t("up2",{j:nxt,c:cur()+cost})}</button>`:`<span class="act no">${t("maxed")}</span>`}
    ${G.L.mode==="move"?`<button class="act alt${u.mvT>G.clock?" no":""}" data-mv="1">${u.mvT>G.clock?t("moveCd",{s:Math.ceil((u.mvT-G.clock)/1000)}):t("move")}</button>`:""}
    ${u.hero?"":`<button class="act alt" data-sell="1">${t("sell",{n:refund})}</button>`}<button class="x" data-x="1">✕</button></div>`;
  sheetPos(u.y);
}
$("sheet").addEventListener("pointerdown",e=>{ e.stopPropagation(); const b=e.target.closest("button"); if(!b||!G) return;
  if(b.dataset.x){ closeMenu(); return; }
  if(b.dataset.j){ G.sel=b.dataset.j; renderSpot(showRec()&&MENU.spot===REC?recKind():null); return; }
  if(b.dataset.buy){ const k=b.dataset.buy, sp=MENU.spot;
    if(k==="hero"){ placeUnit(sp,null,HERO); G.heroUsed=true; }
    else { const K=KINDS[k]; if(G.money<K.cost){ fxText(sp.x,sp.y-40,t("shortQ",{n:K.cost-G.money}),"#ffd0d0",14); return; } G.money-=K.cost; const u=placeUnit(sp,k); u.spent=K.cost; }
    updHud(); closeMenu(); return; }
  if(b.dataset.up){ const c=+b.dataset.up, u=MENU.u; if(have()<c){ fxText(u.x,u.y-90,G.L.mode==="shard"?t("shortS",{n:c-G.shards}):t("short",{n:c-G.money}),"#ffd0d0",14); return; }
    if(G.L.mode==="shard") G.shards-=c; else { G.money-=c; u.spent+=c; } upgradeUnit(u); updHud(); closeMenu(); return; }
  if(b.dataset.mv){ const u=MENU.u; if(u.mvT>G.clock) return; closeMenu(); MOVING=u; banner(t("moveTap")); return; }
  if(b.dataset.sell){ const u=MENU.u; G.money+=Math.floor(u.spent*.6); u.spot.u=null; G.units=G.units.filter(x=>x!==u); updHud(); closeMenu(); return; }
});
$("cards").addEventListener("pointerdown",e=>{ e.stopPropagation(); const b=e.target.closest("button"); if(b&&G) useCard(+b.dataset.card); });
let MOVING=null;
stage.addEventListener("pointerdown",e=>{ if(!G||G.over||G.phase==="quiz"||e.target.closest("button")||e.target.closest(".scr")) return;
  const [x,y]=toStage(e.clientX,e.clientY);
  if(MOVING){ const u=MOVING; MOVING=null; const sp=SPOTS.find(p=>!p.u&&Math.hypot(p.x-x,(p.y-y)*1.6)<46);
    if(sp){ fxText(u.x,u.y-50,"💨","#fff",22); u.spot.u=null; u.spot=sp; sp.u=u; u.x=sp.x; u.y=sp.y+6; u.face=sp.x<480?1:-1; u.rs.act=null; u.tgtM=null; if(G.phase==="fight") u.mvT=G.clock+8000; fxText(u.x,u.y-80,"✨","#fff",22); }
    return; }
  if(G.boltArm){ if(G.phase==="fight") boltAt(x,y); else { G.boltArm=false; updHud(); } return; }
  const sp=SPOTS.find(p=>Math.hypot(p.x-x,(p.y-y)*1.6)<42||(p.u&&Math.abs(p.x-x)<30&&y<p.y+16&&y>p.y-80));
  if(!sp){ closeMenu(); return; } if(sp.u) openUnit(sp.u); else openSpot(sp); });
$("opts").addEventListener("pointerdown",e=>{ const b=e.target.closest(".op"); if(!b) return; if(b.dataset.l) qLetter(+b.dataset.l); else if(b.dataset.back) qBack(); else qAnswer(+b.dataset.i); });
$("qw").addEventListener("pointerdown",e=>{ if(e.target.closest("#qsay")&&QZ&&QZ.q) SAY(QZ.q.w.w); });
$("go").addEventListener("pointerdown",e=>{ e.stopPropagation(); startWave(); });
$("bolt").addEventListener("pointerdown",e=>{ e.stopPropagation(); if(!G||!G.bolts) return; if(G.phase!=="fight"){ fxText(480,300,t("boltLater"),"#fff",18); return; } G.boltArm=!G.boltArm; updHud(); if(G.boltArm) fxText(480,280,t("boltAim"),"#fff36b",18); });
$("spd").addEventListener("pointerdown",e=>{ e.stopPropagation(); if(!G) return; G.speed=G.speed===1?2:1; $("spd").textContent=G.speed+"×"; });
/* ❓ how-to-play box any time (CheChe 12/16: some players only look for the rules once the game has started); pauses the game while open */
function showHelp(){ if(!G||G.over||document.querySelector(".scr.help")) return; const was=G.paused; G.paused=true; closeMenu(); const L=G.L;
  const s=document.createElement("div"); s.className="scr help"; s.style.zIndex="30";
  s.innerHTML=`<div class="card"><h1>${t("helpT")}</h1>
   <ul><li>${t("how1",{n:TUNE.boltEvery,s:qSec()})}</li><li>${t("how2")}</li><li>${t("how3")}</li><li>${t("how4")}</li></ul>
   ${L.id!=="tut"?`<p style="font-weight:800;margin:6px 0 2px">${t("helpLine")}</p><ul><li>${t("qk_"+L.qk)}</li><li>${t("md_"+L.mode)}</li>${L.trait?`<li>${t("tr_"+L.trait)}</li>`:""}</ul>`:""}
   <button class="big" id="helpOk">${t("helpOk")}</button></div>`;
  stage.appendChild(s);
  s.addEventListener("pointerdown",e=>e.stopPropagation());
  s.querySelector("#helpOk").addEventListener("pointerdown",e=>{ e.stopPropagation(); s.remove(); if(G) G.paused=was; });
}
$("help").addEventListener("pointerdown",e=>{ e.stopPropagation(); showHelp(); });
$("pause").addEventListener("pointerdown",e=>{ e.stopPropagation(); if(!G||G.over) return; G.paused=!G.paused; $("pause").textContent=G.paused?"▶":"⏸"; });
/* leaving the whole game always asks first (CheChe 12/16) */
function askClose(){ if(document.querySelector(".scr.ask")) return; const s=document.createElement("div"); s.className="scr ask"; s.style.zIndex="40";
  s.innerHTML=`<div class="card" style="width:420px;text-align:center"><h1 style="font-size:22px">${t("closeQ")}</h1><button class="big" id="cy">${t("quitYes")}</button><button class="big" id="cn" style="background:#fff">${t("quitNo")}</button></div>`;
  stage.appendChild(s); s.addEventListener("pointerdown",e=>e.stopPropagation());
  s.querySelector("#cy").addEventListener("pointerdown",e=>{ e.stopPropagation(); BR.close(); });
  s.querySelector("#cn").addEventListener("pointerdown",e=>{ e.stopPropagation(); s.remove(); }); }
$("quit").addEventListener("pointerdown",e=>{ e.stopPropagation(); if(!G||G.over){ askClose(); return; }
  const was=G.paused; G.paused=true; const s=document.createElement("div"); s.className="scr";
  s.innerHTML=`<div class="card" style="width:420px;text-align:center"><h1 style="font-size:22px">${t(PROG.tut?"quitQ2":"quitQ")}</h1><button class="big" id="qy">${t("quitYes")}</button><button class="big" id="qn" style="background:#fff">${t("quitNo")}</button></div>`;
  stage.appendChild(s); s.querySelector("#qy").addEventListener("pointerdown",ev=>{ ev.stopPropagation(); s.remove(); leaveGame(); });
  s.querySelector("#qn").addEventListener("pointerdown",ev=>{ ev.stopPropagation(); s.remove(); G.paused=was; }); });
function leaveGame(){ $("quiz").style.display="none"; closeMenu(); $("go").style.display="none"; $("nextinfo").style.display="none"; $("sheet").style.display="none";
  MOVING=null; QZ=null; G=null; document.querySelectorAll(".scr").forEach(x=>x.remove()); if(PROG.tut) showRail(); else showStart(); }
function banner(s){ const b=$("banner"); b.onanimationend=()=>b.classList.remove("show"); b.textContent=s; b.classList.remove("show"); void b.offsetWidth; b.classList.add("show"); }
/* ================= screens ================= */
const bar=n=>"●".repeat(n)+"○".repeat(5-n);
function heroStats(id){ const H=HEROES[id], atk=Math.max(1,Math.min(5,Math.round(H.dps/9))), rng=Math.max(1,Math.min(5,Math.round((H.range-110)/25))), area=H.aoe?Math.max(2,Math.min(5,Math.round(H.aoe/15))):1, grow=H.ranks+1;
  return `<span class="hst"><i>${t("sAtk")}</i>${bar(atk)}<i>${t("sRng")}</i>${bar(rng)}<i>${t("sAoe")}</i>${bar(area)}<i>${t("sGrow")}</i>${bar(Math.min(5,grow))}</span><em class="hnote">${t("n_"+id)}</em>`; }
let PROG=BR.prog?BR.prog():{}; PROG.st=PROG.st||{};
const saveProg=()=>BR.progSave&&BR.progSave(PROG);
function heroPicker(){ return HERO?`<p style="font-weight:800;margin-top:8px">${t("pickHero")}</p>
   <div class="heroes">${Object.entries(HEROES).map(([id,H])=>`<button data-h="${id}" class="${id===HERO?"on":""}"><img src="${A}${BR.heroPic(id)}" alt="">${H.name}・${H.r}<small>${t("t_"+id)}</small>${heroStats(id)}</button>`).join("")}</div>`:`<p class="muted" style="font-size:13px">${t("noHero")}</p>`; }
function bindHeroes(s){ s.querySelectorAll(".heroes button").forEach(b=>b.addEventListener("pointerdown",e=>{ e.stopPropagation(); HERO=b.dataset.h; s.querySelectorAll(".heroes button").forEach(x=>x.classList.toggle("on",x===b)); })); }
function showStart(){
  const s=document.createElement("div"); s.className="scr"; const best=BR.best();
  s.innerHTML=`<div class="card"><h1>${t("tutTitle")}</h1>
   <ul><li>${t("how1",{n:TUNE.boltEvery,s:qSec()})}</li><li>${t("how2")}</li><li>${t("how3")}</li><li>${t("how4")}</li></ul>
   ${heroPicker()}
   <button class="big" id="startBtn">${t("startBtn")}</button>
   ${PROG.tut?`<button class="big" id="railBtn" style="background:#fff">${t("toRail")}</button>`:""}
   <p style="font-size:12px;color:#777;text-align:center;margin-top:6px">${t("rotate")}</p></div>`;
  stage.appendChild(s); bindHeroes(s);
  s.querySelector("#startBtn").addEventListener("pointerdown",e=>{ e.stopPropagation(); s.remove(); newGame("tut"); });
  const rb=s.querySelector("#railBtn"); if(rb) rb.addEventListener("pointerdown",e=>{ e.stopPropagation(); s.remove(); showRail(); });
}
/* ----- rail map ----- */
/* real station lat/lon projected around Connolly (centre magnified, suburbs compressed) */
const RAIL_C=[556,264], RAIL_PTS={north:[[628,192],[672,152],[750,125],[824,137],[882,157]],south:[[511,322],[581,357],[622,384],[718,456],[795,461]],west:[[506,184],[413,169],[352,167],[243,167],[87,192]]};   // = platforms painted in rail-map-v2
/* station label placement [dx,dy,anchor] where the default (above / below for the south line) would overlap */
const RAIL_LBL={"south-0":[-16,5,"end"],"north-3":[0,30,"middle"],"south-1":[-16,5,"end"],"south-2":[16,5,"start"],"south-3":[-16,5,"end"],"west-1":[0,30,"middle"]};
const stOpen=(li,i)=>PROG.tut&&(i===0||(PROG.st[`${LINES[li].k}-${i-1}`]||0)>0);
function showRail(sel){
  if(G){ G=null; } closeMenu();
  const s=document.createElement("div"); s.className="scr rail"; s.style.background="#dfeee0"; s.style.padding="0";
  const st=(id,li,i,[x,y])=>{ const L=LINES[li], open=stOpen(li,i), stars=PROG.st[id]||0;
    return `<g class="rst${open?"":" lk"}" data-id="${id}" transform="translate(${x},${y})"><circle r="${i===4?15:12}" fill="#fff" stroke="${open?L.col:"#aab"}" stroke-width="5"/>${open?"":`<text y="5" text-anchor="middle" font-size="12">🔒</text>`}
      ${(()=>{ const [lx,ly,la]=RAIL_LBL[id]||[0,li===1?32:-20,"middle"], sy=ly>0?ly+15:ly-14;
      return `<text x="${lx}" y="${ly}" text-anchor="${la}" font-size="12.5" font-weight="800" fill="#1B2421" paint-order="stroke" stroke="#dfeee0" stroke-width="4">${L.st[i]}</text>
      ${stars?`<text x="${lx}" y="${sy}" text-anchor="${la}" font-size="11">${"⭐".repeat(stars)}</text>`:""}`; })()}</g>`; };
  let svg=`<svg viewBox="0 0 960 540" width="960" height="540" style="position:absolute;inset:0">
    <g class="rbg"><path d="M656 -245 L727 -6 L775 69 L795 124 L816 151 L849 156 L871 163 L895 189 L901 222 L893 250 L868 236 L839 215 L812 192 L783 170 L757 201 L716 234 L675 236 L655 282 L690 302 L726 307 L771 310 L765 326 L705 332 L672 353 L652 389 L665 425 L689 448 L707 459 L740 464 L769 459 L799 466 L816 485 L822 502 L783 556 L773 646 L1200 900 L1200 -200 Z" fill="#9fd3ef" stroke="#7fb8d8" stroke-width="2"/>
      <ellipse cx="358" cy="264" rx="40" ry="24" fill="#b9dca5"/><text x="358" y="268" font-size="11" fill="#4a7a3a" font-weight="700" text-anchor="middle">Phoenix Park</text>
      <polyline points="91,214 241,189 365,190 414,190 473,209 567,239 616,310" stroke="#a9cfe4" stroke-width="3" fill="none"/>
      <polyline points="0,262 269,269 317,279 358,291 406,309 445,315 497,321 538,327 613,324 656,319 690,307" stroke="#7fb8d8" stroke-width="8" fill="none" stroke-linecap="round"/><text x="200" y="290" font-size="12" fill="#3a7ca5" font-weight="700">River Liffey</text></g>
    <image href="${A}assets/art/td/rail-map-v2.webp" x="0" y="0" width="960" height="540" preserveAspectRatio="none" onload="this.parentNode.querySelectorAll('.rbg').forEach(e=>e.remove())"/><text x="880" y="330" font-size="15" fill="#fff" font-weight="900" text-anchor="middle" paint-order="stroke" stroke="#2f7fa8" stroke-width="4">Dublin Bay</text>`;
  LINES.forEach((L,li)=>{ const P=[RAIL_C,...RAIL_PTS[L.k]]; svg+=`<polyline points="${P.map(p=>p.join(",")).join(" ")}" fill="none" stroke="${L.col}" stroke-width="9" stroke-linecap="round" stroke-linejoin="round"/>`;
    const e=P[P.length-1]; svg+=`<text x="${e[0]+(li===2?-6:8)}" y="${e[1]+(li===0?44:li===1?62:-46)}" font-size="14" font-weight="900" fill="${L.col}" paint-order="stroke" stroke="#fff" stroke-width="4" text-anchor="${li===2?"start":"end"}">${t("ln_"+L.k)}</text>`; });
  LINES.forEach((L,li)=>RAIL_PTS[L.k].forEach((p,i)=>{ svg+=st(`${L.k}-${i}`,li,i,p); }));
  svg+=`<g class="rst" data-id="tut" transform="translate(${RAIL_C[0]},${RAIL_C[1]})"><rect x="-26" y="-18" width="52" height="36" rx="10" fill="#1B2421"/><text y="6" text-anchor="middle" font-size="18">🚉</text>
    <text y="38" text-anchor="middle" font-size="14" font-weight="900" fill="#1B2421" paint-order="stroke" stroke="#dfeee0" stroke-width="4">Connolly</text></g></svg>`;
  s.innerHTML=svg+`<div style="position:absolute;left:10px;top:8px;max-width:420px;background:rgba(255,253,245,.9);border:2px solid #1B2421;border-radius:12px;padding:6px 12px"><b style="font-size:22px">${t("railT")}</b><p style="margin:2px 0 0;font-size:13px;font-weight:600;color:#355">${t("railSub")}</p></div>
    <button class="big" id="rExit" style="position:absolute;right:12px;top:10px;width:auto;padding:6px 14px;font-size:15px;margin:0;background:#fff">✕</button><div id="rCard"></div>`;
  stage.appendChild(s);
  s.querySelector("#rExit").addEventListener("pointerdown",e=>{ e.stopPropagation(); askClose(); });
  s.querySelectorAll(".rst").forEach(g=>g.addEventListener("pointerdown",e=>{ e.stopPropagation(); railCard(s,g.dataset.id); }));
  if(sel) railCard(s,sel);
}
function railCard(s,id){
  const box=s.querySelector("#rCard"); let li=-1,i=0; if(id!=="tut"){ const [lk,si]=id.split("-"); li=LINES.findIndex(l=>l.k===lk); i=+si; }
  if(li>=0&&!stOpen(li,i)){ box.innerHTML=`<div class="card" style="position:absolute;left:50%;bottom:12px;transform:translateX(-50%);width:420px;text-align:center;font-weight:800">${LINES[li].st[i]}<br>${t("locked")}</div>`; return; }
  const L=level(id), stars=PROG.st[id]||0;
  box.innerHTML=`<div class="card rc" style="position:absolute;left:50%;top:64px;bottom:8px;transform:translateX(-50%);width:780px;max-height:none;overflow:auto;padding:10px 16px"><button class="x" id="rX" style="float:right;border:0;background:none;font-size:22px;font-weight:900;color:#777">✕</button>
    <div style="display:flex;justify-content:space-between;align-items:center"><b style="font-size:20px">${id==="tut"?"🚉 Connolly・"+t("tutSt"):`${L.name}・<span style="color:${L.line.col}">${t("ln_"+L.line.k)}</span>`}</b><span>${"⭐".repeat(stars)}${"☆".repeat(3-stars)}</span></div>
    <p style="margin:4px 0;font-size:14px;font-weight:700">${t("waves",{n:L.waves.length})}${L.waves[L.waves.length-1][2]?"・"+t("bossW"):""}・${t("qk_"+L.qk)}・${t("md_"+L.mode)}${L.trait?"<br>"+t("tr_"+L.trait):""}</p>
    ${heroPicker()}<button class="big" id="rGo" style="margin-top:4px">${t("go2")}</button></div>`;
  bindHeroes(box); box.querySelector("#rX").addEventListener("pointerdown",e=>{ e.stopPropagation(); box.innerHTML=""; });
  listenPre(LINES[li]&&LINES[li].qk);
  box.querySelector("#rGo").addEventListener("pointerdown",e=>{ e.stopPropagation(); s.remove(); newGame(id); });
}
/* ----- after the tutorial: the train pulls into Connolly, then the rail map ----- */
function showTrain(){
  const s=document.createElement("div"); s.className="scr train";
  s.innerHTML=`<div class="tr-sky"></div><div class="tr-sign">Connolly<small>Conghaile</small></div><div class="tr-plat"></div>
    <div class="tr-train"><img class="tr-img" src="${A}assets/art/td/train.webp" alt="" onerror="this.parentNode.classList.add('css')"><div class="tr-car">${"<i></i>".repeat(6)}</div><div class="tr-car">${"<i></i>".repeat(6)}</div><div class="tr-nose"></div></div>
    <div class="tr-txt"><b>${t("trainT")}</b><p>${t("trainSub")}</p><button class="big" id="trGo">${t("trainGo")}</button></div>`;
  stage.appendChild(s);
  s.querySelector("#trGo").addEventListener("pointerdown",e=>{ e.stopPropagation(); s.remove(); showRail(); });
}
function end(win){
  G.over=true; closeMenu(); const L=G.L, n=L.waves.length, acc=G.asked?Math.round(G.right/G.asked*100):0, stars=win?(G.lives>=16?3:G.lives>=8?2:1):0, reached=win?n:G.wave+1;
  const first=win&&L.id==="tut"&&!PROG.tut; if(win){ if(L.id==="tut") PROG.tut=1; PROG.st[L.id]=Math.max(PROG.st[L.id]||0,stars); saveProg(); }
  const rw=BR.end({win,wave:reached,level:L.id,right:G.right,asked:G.asked,bestLv:G.bestLv,stars,miss:G.miss.map(w=>w.w),saved:G.saved})||{};
  const s=document.createElement("div"); s.className="scr"+(win?" won":"");
  s.innerHTML=`<div class="card"><h1>${win?t("win"):t("lose")}</h1>
   <p style="text-align:center;font-size:15px;font-weight:800;margin:0">${L.id==="tut"?"Connolly・"+t("tutSt"):L.name}</p>
   ${win?`<div class="stamps">${[0,1,2].map(i=>`<span class="stamp${i<stars?" on":""}" style="animation-delay:${.35+i*.45}s">${i<stars?"⭐":"☆"}</span>`).join("")}</div>`:`<p style="text-align:center;font-size:26px">${t("reached",{n:reached})}</p>`}
   <p style="text-align:center">${t("stat",{a:G.asked,r:G.right,p:acc,l:LVN[G.bestLv],k:G.kills})}</p>
   <div class="rwd">${rw.paid?t("rwd",{g:rw.gold,e:rw.exp})+(rw.lvUp?` ・ ${t("lvUp")}`:""):t("rwdNone",{n:rw.daily||5})}</div>
   ${G.miss.length?`<p style="font-weight:800;margin-top:6px">${t("missT",{n:G.miss.length})}</p><div class="miss">${G.miss.map(w=>`<b>${w.w}</b><span>${w.z}</span>`).join("")}</div>`:`<p style="font-weight:800;text-align:center">${G.asked?t("allRight"):t("noAns")}</p>`}
   ${first?`<button class="big" id="trainBtn">${t("trainBoard")}</button>`:PROG.tut?`<button class="big" id="railBtn">${t("toRail")}</button>`:""}
   <button class="big" id="againBtn" style="${first||PROG.tut?"background:#fff":""}">${t("retry")}</button><button class="big" id="exitBtn" style="background:#fff">${t("exit")}</button></div>`;
  stage.appendChild(s); const id=L.id;
  const tb=s.querySelector("#trainBtn"); if(tb) tb.addEventListener("pointerdown",e=>{ e.stopPropagation(); s.remove(); G=null; showTrain(); });
  const rb=s.querySelector("#railBtn"); if(rb) rb.addEventListener("pointerdown",e=>{ e.stopPropagation(); s.remove(); G=null; showRail(); });
  s.querySelector("#againBtn").addEventListener("pointerdown",e=>{ e.stopPropagation(); s.remove(); G=null; newGame(id); });
  s.querySelector("#exitBtn").addEventListener("pointerdown",e=>{ e.stopPropagation(); askClose(); });
}
/* ================= boot ================= */
let closed=false; addEventListener("pagehide",()=>{ closed=true; });
document.documentElement.lang=BR.htmlLang||"en";
$("qtitle").textContent=t("qTitle"); $("go").textContent=t("go"); $("load").textContent=t("loading");
addEventListener("resize",fit); addEventListener("orientationchange",()=>setTimeout(fit,60)); if(screen.orientation) screen.orientation.addEventListener("change",fit); fit();
setLayout(2,false);
rigLoad().then(()=>{ $("load").remove(); if(PROG.tut) showRail(); else showStart(); requestAnimationFrame(loop);
  for(const k of KORDER) for(let r=0;r<4;r++) preloadUnit(unitObj({k,r}));
  for(const h in HEROES) for(let r=0;r<HEROES[h].ranks;r++) preloadUnit(unitObj({hero:h,r}));
});
window.TD={get G(){return G}, get PATH(){return PATH}, toStage, fit, get SPOTS(){return SPOTS}, get REC(){return REC}, showRail, showTrain, level, get PROG(){return PROG}, KINDS, HEROES, newGame, startWave, qAnswer, placeUnit, upgradeUnit, useCard, TUNE, get QZ(){return QZ}, endQuiz, showHelp, updHud, end, nextQ:()=>nextQ(), clash, setHero:h=>HERO=h};
})();
