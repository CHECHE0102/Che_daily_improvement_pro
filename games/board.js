/* ♟️ 經典棋類 (CheChe 2026-12-30): 象棋 xq · 西洋棋 cs · 五子棋 gm · 跳棋 cc (Chinese checkers)
   Loaded on demand by index.html (bdLoad). Rules + computer players are in games/board-engine.js (window.BDE).
   Three ways to play:
     ai  – against the computer on this phone (簡單/普通/困難)
     hot – two (跳棋: 2–6) people take turns on one phone
     online – a normal party room (pgCreate) with game key xq/cs/gm/cc; the party doc holds bd:{seats:[uid…], n, mv:[move strings]}
   A game is always rebuilt by replaying its move list, so the online doc only ever grows by one short string per move. */
(function(){
"use strict";
const E=window.BDE, KS=["xq","cs","gm","cc"];
const LS="che-pro-bd";

/* ---------- strings (zh, en, hi, es, ja, ko, pt) ---------- */
const L={
zh:{bdZoomIn:"🔍 放大",bdZoomOut:"🔍 縮小",bdCpuN:"電腦玩家",bdCpuNn:"{n} 個電腦",bdCpu0:"不要電腦", bdVsAi:"🤖 對電腦", bdHot:"👥 同一支手機", bdLv:"電腦強度", bdLv0:"簡單", bdLv1:"普通", bdLv2:"困難", bdSide:"你先下還是後下", bdFirst:"我先", bdSecond:"電腦先", bdRand:"隨機", bdN:"幾個人玩", bdNn:"{n} 人", bdGo:"開始下棋", bdCancel:"取消", bdResume:"繼續上一盤", bdResumeSub:"{g}・已下 {n} 手", bdYourTurn:"輪到你", bdTurnOf:"輪到 {n}", bdThink:"電腦思考中…", bdWaitOpp:"等對手下…", bdUndo:"↩ 悔棋", bdResign:"🏳 認輸", bdResignQ:"確定要認輸嗎？", bdYes:"認輸", bdNo:"繼續下", bdAgain:"再來一盤", bdMenu:"換設定", bdExit:"離開", bdWin:"你贏了！", bdLose:"你輸了", bdDraw:"和局", bdWinOf:"{n} 獲勝！", bdWhy_mate:"將死", bdWhy_stuck:"困斃（沒有棋可以走）", bdWhy_stalemate:"逼和（沒有棋可以走，但沒被將軍）", bdWhy_fifty:"太久沒有吃子", bdWhy_material:"雙方都沒有足夠的棋子將死對方", bdWhy_repeat:"同一個局面出現 3 次", bdWhy_resign:"認輸", bdWhy_five:"五子連線", bdWhy_full:"棋盤下滿了", bdWhy_home:"全部棋子跳進對面的角", bdWhy_long:"下太久了", bdCheck:"將軍！", bdTapAgain:"再點一次同一格就下在這裡", bdPromo:"兵升變成：", bdRed:"紅方", bdBlack:"黑方", bdWhite:"白方", bdBlackC:"黑方", bdYou:"你", bdCpu:"電腦", bdP:"玩家 {n}", bdMoves:"第 {n} 手", bdEn:"英文", bdRecord:"戰績：贏 {w}・輸 {l}・和 {d}", bdOnline:"🌐 開房間跟朋友下", bdNeed2:"要 2 個人才能開始", bdLeft:"{n} 離開了這盤", bdNoReward:"對電腦和同一支手機的對局不給金幣，跟朋友開房間對下才有。",
 rl_xq:"紅方先走，輪流各走一步，吃掉對方的棋子就把它拿走。\n帥/將、仕/士只能在九宮裡走；相/象走田字、不能過河，田字中間有棋子就不能走（塞象眼）。\n傌/馬走日字，前進方向緊鄰有棋子就不能走（蹩馬腿）；俥/車直走不限格。\n炮/砲直走，但吃子時中間一定要隔一個棋子。兵/卒過河前只能往前，過河後可以左右走。\n兩邊的帥和將不能在同一直線上直接面對面。\n讓對方的帥/將沒有棋可以逃就贏了；輪到你卻沒有棋可以走，也算輸。",
 rl_cs:"白方先走。目標是將死對方的國王：國王被攻擊（將軍）而且怎麼走都逃不掉。\n國王走一格、皇后直斜都不限格、城堡直走、主教斜走、騎士走 L 形可以跳過棋子、兵往前走一格（第一步可以走兩格），斜前方吃子。\n兵走到底線可以升變成皇后、城堡、主教或騎士。\n王車易位：國王和城堡都沒動過、中間沒有棋子、國王沒被將軍時，國王往城堡方向走兩格，城堡跳到另一邊。\n吃過路兵：對方的兵一次走兩格停在你的兵旁邊，下一步你可以斜走把它吃掉。\n沒被將軍卻沒有棋可以走算和局（逼和）。",
 rl_gm:"黑子先下，兩人輪流在交叉點上放一顆棋子，放下就不能移動。\n先讓自己的 5 顆（或更多）棋子連成一直線（橫、直、斜都可以）就贏。\n這裡用自由規則，黑子沒有禁手。\n手機上點一下會先出現預覽，再點同一格一次才會真的下下去，避免點錯。",
 rl_cc:"每個人的 10 顆彈珠從自己的角出發，目標是全部移到正對面的角。\n每一步可以走到旁邊相鄰的空格，或是跳過旁邊的一顆棋子（自己或別人的都可以）到後面的空格。\n跳過去之後如果還能跳，可以一直連跳，一步跳得越遠越好；但「走一格」和「跳」不能混在同一步。\n點自己的棋子會標出所有能到的位置，點目的地就會走過去。\n第一個把對面的角全部填滿的人贏（角裡卡著別人的棋子也算填滿）。"},
en:{bdZoomIn:"🔍 Zoom in",bdZoomOut:"🔍 Zoom out",bdCpuN:"Computer players",bdCpuNn:"{n} computer(s)",bdCpu0:"None", bdVsAi:"🤖 vs computer", bdHot:"👥 Pass and play", bdLv:"Computer level", bdLv0:"Easy", bdLv1:"Normal", bdLv2:"Hard", bdSide:"Who moves first?", bdFirst:"Me", bdSecond:"Computer", bdRand:"Random", bdN:"Players", bdNn:"{n} players", bdGo:"Start", bdCancel:"Cancel", bdResume:"Continue last game", bdResumeSub:"{g} · {n} moves played", bdYourTurn:"Your move", bdTurnOf:"{n} to move", bdThink:"Computer is thinking…", bdWaitOpp:"Waiting for your opponent…", bdUndo:"↩ Undo", bdResign:"🏳 Resign", bdResignQ:"Resign this game?", bdYes:"Resign", bdNo:"Keep playing", bdAgain:"Play again", bdMenu:"Settings", bdExit:"Leave", bdWin:"You win!", bdLose:"You lose", bdDraw:"Draw", bdWinOf:"{n} wins!", bdWhy_mate:"Checkmate", bdWhy_stuck:"No legal move left", bdWhy_stalemate:"Stalemate (no legal move, not in check)", bdWhy_fifty:"Too long without a capture", bdWhy_material:"Not enough pieces left to checkmate", bdWhy_repeat:"Same position three times", bdWhy_resign:"Resigned", bdWhy_five:"Five in a row", bdWhy_full:"The board is full", bdWhy_home:"All pieces reached the far corner", bdWhy_long:"The game went on too long", bdCheck:"Check!", bdTapAgain:"Tap the same point again to place it", bdPromo:"Promote to:", bdRed:"Red", bdBlack:"Black", bdWhite:"White", bdBlackC:"Black", bdYou:"You", bdCpu:"Computer", bdP:"Player {n}", bdMoves:"Move {n}", bdEn:"English", bdRecord:"Record: {w} W · {l} L · {d} D", bdOnline:"🌐 Room with friends", bdNeed2:"Needs 2 players to start", bdLeft:"{n} left the game", bdNoReward:"Games against the computer or on one phone give no coins. Play a friend in a room to earn them.",
 rl_xq:"Red moves first. Take turns moving one piece; capture by moving onto an enemy piece.\nThe General and Advisors stay inside the palace. Elephants move two points diagonally, can't cross the river, and are blocked by a piece in between.\nHorses move one straight then one diagonal, and are blocked by a piece right next to them. Chariots move any distance in a straight line.\nCannons move like chariots but capture by jumping over exactly one piece. Soldiers move forward; after crossing the river they may also move sideways.\nThe two Generals may never face each other on an open file.\nWin by leaving the enemy General no escape. If it's your turn and you have no legal move, you lose.",
 rl_cs:"White moves first. The goal is checkmate: the king is attacked (check) and no move can save it.\nKing: one square. Queen: any distance straight or diagonal. Rook: straight. Bishop: diagonal. Knight: an L-shape, jumping over pieces. Pawn: one square forward (two on its first move), captures diagonally forward.\nA pawn reaching the last rank promotes to a queen, rook, bishop or knight.\nCastling: if king and rook haven't moved, the squares between are empty and the king isn't in check, the king moves two squares toward the rook and the rook jumps over.\nEn passant: if an enemy pawn moves two squares and lands next to your pawn, you may capture it diagonally on the next move.\nNo legal move while not in check is a draw (stalemate).",
 rl_gm:"Black goes first. Take turns placing one stone on an empty point; stones never move.\nFirst to get 5 (or more) stones in a straight line (across, down or diagonal) wins.\nFree-style rules: no restrictions for Black.\nTap once to preview, tap the same point again to place it, so a slip of the finger doesn't cost you.",
 rl_cc:"Each player's 10 marbles start in their own corner. Move them all into the opposite corner.\nEach move: step to an empty neighbouring hole, or jump over one neighbouring piece (anyone's) into the empty hole behind it.\nAfter a jump you may keep jumping as long as you can, so long chains go far. You can't mix a step and jumps in one move.\nTap your piece to see everywhere it can reach, then tap where to go.\nThe first player to fill the opposite corner wins (an opponent's piece stuck there still counts as filled)."},
hi:{bdZoomIn:"🔍 बड़ा करें",bdZoomOut:"🔍 छोटा करें",bdCpuN:"कंप्यूटर खिलाड़ी",bdCpuNn:"{n} कंप्यूटर",bdCpu0:"कोई नहीं", bdVsAi:"🤖 कंप्यूटर से", bdHot:"👥 एक फ़ोन पर दो लोग", bdLv:"कंप्यूटर का स्तर", bdLv0:"आसान", bdLv1:"सामान्य", bdLv2:"कठिन", bdSide:"पहली चाल कौन चलेगा?", bdFirst:"मैं", bdSecond:"कंप्यूटर", bdRand:"कोई भी", bdN:"खिलाड़ी", bdNn:"{n} खिलाड़ी", bdGo:"शुरू करें", bdCancel:"रद्द करें", bdResume:"पिछला गेम जारी रखें", bdResumeSub:"{g} · {n} चालें", bdYourTurn:"आपकी चाल", bdTurnOf:"{n} की चाल", bdThink:"कंप्यूटर सोच रहा है…", bdWaitOpp:"सामने वाले की चाल का इंतज़ार…", bdUndo:"↩ वापस लें", bdResign:"🏳 हार मानें", bdResignQ:"क्या हार मान लें?", bdYes:"हार मानें", bdNo:"खेलते रहें", bdAgain:"फिर खेलें", bdMenu:"सेटिंग", bdExit:"बाहर निकलें", bdWin:"आप जीत गए!", bdLose:"आप हार गए", bdDraw:"बराबरी", bdWinOf:"{n} जीता!", bdWhy_mate:"शह-मात", bdWhy_stuck:"कोई चाल नहीं बची", bdWhy_stalemate:"स्टेलमेट (कोई चाल नहीं, पर शह भी नहीं)", bdWhy_fifty:"बहुत देर से कोई मोहरा नहीं मारा गया", bdWhy_material:"मात देने लायक मोहरे नहीं बचे", bdWhy_repeat:"एक ही स्थिति तीन बार", bdWhy_resign:"हार मान ली", bdWhy_five:"पाँच एक लाइन में", bdWhy_full:"बोर्ड भर गया", bdWhy_home:"सारे मोहरे सामने वाले कोने में", bdWhy_long:"गेम बहुत लंबा चला", bdCheck:"शह!", bdTapAgain:"रखने के लिए उसी जगह फिर टैप करें", bdPromo:"प्यादा बनेगा:", bdRed:"लाल", bdBlack:"काला", bdWhite:"सफ़ेद", bdBlackC:"काला", bdYou:"आप", bdCpu:"कंप्यूटर", bdP:"खिलाड़ी {n}", bdMoves:"चाल {n}", bdEn:"अंग्रेज़ी", bdRecord:"रिकॉर्ड: जीत {w} · हार {l} · बराबर {d}", bdOnline:"🌐 दोस्तों के साथ रूम", bdNeed2:"शुरू करने के लिए 2 खिलाड़ी चाहिए", bdLeft:"{n} गेम छोड़ गया", bdNoReward:"कंप्यूटर या एक फ़ोन वाले गेम में सिक्के नहीं मिलते। दोस्त के साथ रूम में खेलें।"},
es:{bdZoomIn:"🔍 Ampliar",bdZoomOut:"🔍 Reducir",bdCpuN:"Jugadores máquina",bdCpuNn:"{n} máquina(s)",bdCpu0:"Ninguno", bdVsAi:"🤖 Contra la máquina", bdHot:"👥 Dos en un móvil", bdLv:"Nivel", bdLv0:"Fácil", bdLv1:"Normal", bdLv2:"Difícil", bdSide:"¿Quién empieza?", bdFirst:"Yo", bdSecond:"La máquina", bdRand:"Al azar", bdN:"Jugadores", bdNn:"{n} jugadores", bdGo:"Empezar", bdCancel:"Cancelar", bdResume:"Seguir la última partida", bdResumeSub:"{g} · {n} jugadas", bdYourTurn:"Te toca", bdTurnOf:"Le toca a {n}", bdThink:"La máquina está pensando…", bdWaitOpp:"Esperando a tu rival…", bdUndo:"↩ Deshacer", bdResign:"🏳 Rendirse", bdResignQ:"¿Te rindes?", bdYes:"Rendirme", bdNo:"Seguir", bdAgain:"Otra partida", bdMenu:"Ajustes", bdExit:"Salir", bdWin:"¡Has ganado!", bdLose:"Has perdido", bdDraw:"Tablas", bdWinOf:"¡Gana {n}!", bdWhy_mate:"Jaque mate", bdWhy_stuck:"Sin jugadas posibles", bdWhy_stalemate:"Ahogado (sin jugadas y sin jaque)", bdWhy_fifty:"Demasiado tiempo sin capturas", bdWhy_material:"No quedan piezas para dar mate", bdWhy_repeat:"La misma posición tres veces", bdWhy_resign:"Rendición", bdWhy_five:"Cinco en línea", bdWhy_full:"El tablero está lleno", bdWhy_home:"Todas las piezas llegaron a la punta contraria", bdWhy_long:"La partida se alargó demasiado", bdCheck:"¡Jaque!", bdTapAgain:"Toca el mismo punto otra vez para colocarla", bdPromo:"Coronar como:", bdRed:"Rojas", bdBlack:"Negras", bdWhite:"Blancas", bdBlackC:"Negras", bdYou:"Tú", bdCpu:"Máquina", bdP:"Jugador {n}", bdMoves:"Jugada {n}", bdEn:"Inglés", bdRecord:"Récord: {w} G · {l} P · {d} T", bdOnline:"🌐 Sala con amigos", bdNeed2:"Hacen falta 2 jugadores", bdLeft:"{n} dejó la partida", bdNoReward:"Las partidas contra la máquina o en un solo móvil no dan monedas. Juega con un amigo en una sala para ganarlas."},
ja:{bdZoomIn:"🔍 拡大",bdZoomOut:"🔍 縮小",bdCpuN:"コンピューター",bdCpuNn:"{n}人",bdCpu0:"なし", bdVsAi:"🤖 コンピューターと", bdHot:"👥 1台で2人", bdLv:"強さ", bdLv0:"やさしい", bdLv1:"ふつう", bdLv2:"むずかしい", bdSide:"先手はどっち？", bdFirst:"自分", bdSecond:"コンピューター", bdRand:"ランダム", bdN:"人数", bdNn:"{n}人", bdGo:"スタート", bdCancel:"キャンセル", bdResume:"前の対局を続ける", bdResumeSub:"{g}・{n}手", bdYourTurn:"あなたの番", bdTurnOf:"{n}の番", bdThink:"コンピューターが考え中…", bdWaitOpp:"相手を待っています…", bdUndo:"↩ 待った", bdResign:"🏳 投了", bdResignQ:"投了しますか？", bdYes:"投了する", bdNo:"続ける", bdAgain:"もう一局", bdMenu:"設定を変える", bdExit:"やめる", bdWin:"あなたの勝ち！", bdLose:"あなたの負け", bdDraw:"引き分け", bdWinOf:"{n}の勝ち！", bdWhy_mate:"詰み", bdWhy_stuck:"動かせる駒がない", bdWhy_stalemate:"ステイルメイト（王手ではないが動けない）", bdWhy_fifty:"長いあいだ駒を取っていない", bdWhy_material:"詰ませるだけの駒がない", bdWhy_repeat:"同じ局面が3回", bdWhy_resign:"投了", bdWhy_five:"五目並べ完成", bdWhy_full:"盤が埋まった", bdWhy_home:"全部の駒が向かいの角に入った", bdWhy_long:"対局が長すぎた", bdCheck:"王手！", bdTapAgain:"同じ場所をもう一度タップすると置きます", bdPromo:"昇格先：", bdRed:"赤", bdBlack:"黒", bdWhite:"白", bdBlackC:"黒", bdYou:"あなた", bdCpu:"コンピューター", bdP:"プレイヤー{n}", bdMoves:"{n}手目", bdEn:"英語", bdRecord:"戦績：{w}勝 {l}敗 {d}分", bdOnline:"🌐 友だちとルームで", bdNeed2:"2人そろうと始められます", bdLeft:"{n}が対局を抜けました", bdNoReward:"コンピューター戦と1台対局ではコインはもらえません。ルームで友だちと対戦するともらえます。"},
ko:{bdZoomIn:"🔍 확대",bdZoomOut:"🔍 축소",bdCpuN:"컴퓨터 플레이어",bdCpuNn:"{n}명",bdCpu0:"없음", bdVsAi:"🤖 컴퓨터와", bdHot:"👥 한 폰으로 둘이", bdLv:"난이도", bdLv0:"쉬움", bdLv1:"보통", bdLv2:"어려움", bdSide:"누가 먼저 둘까요?", bdFirst:"나", bdSecond:"컴퓨터", bdRand:"랜덤", bdN:"인원", bdNn:"{n}명", bdGo:"시작", bdCancel:"취소", bdResume:"지난 판 이어서", bdResumeSub:"{g} · {n}수", bdYourTurn:"내 차례", bdTurnOf:"{n} 차례", bdThink:"컴퓨터가 생각 중…", bdWaitOpp:"상대를 기다리는 중…", bdUndo:"↩ 무르기", bdResign:"🏳 기권", bdResignQ:"기권할까요?", bdYes:"기권", bdNo:"계속하기", bdAgain:"한 판 더", bdMenu:"설정 바꾸기", bdExit:"나가기", bdWin:"이겼어요!", bdLose:"졌어요", bdDraw:"무승부", bdWinOf:"{n} 승리!", bdWhy_mate:"외통", bdWhy_stuck:"둘 수 있는 수가 없음", bdWhy_stalemate:"스테일메이트 (체크는 아니지만 둘 곳이 없음)", bdWhy_fifty:"오랫동안 잡은 말이 없음", bdWhy_material:"체크메이트할 말이 부족함", bdWhy_repeat:"같은 국면 3번", bdWhy_resign:"기권", bdWhy_five:"오목 완성", bdWhy_full:"판이 가득 참", bdWhy_home:"모든 말이 맞은편 꼭짓점에 도착", bdWhy_long:"게임이 너무 길어짐", bdCheck:"장군!", bdTapAgain:"같은 자리를 한 번 더 누르면 둡니다", bdPromo:"승진:", bdRed:"홍", bdBlack:"흑", bdWhite:"백", bdBlackC:"흑", bdYou:"나", bdCpu:"컴퓨터", bdP:"플레이어 {n}", bdMoves:"{n}수째", bdEn:"영어", bdRecord:"전적: {w}승 {l}패 {d}무", bdOnline:"🌐 친구와 방 만들기", bdNeed2:"2명이 있어야 시작할 수 있어요", bdLeft:"{n} 님이 나갔어요", bdNoReward:"컴퓨터전과 한 폰 대국은 코인이 없어요. 방에서 친구와 두면 받을 수 있어요."},
pt:{bdZoomIn:"🔍 Ampliar",bdZoomOut:"🔍 Reduzir",bdCpuN:"Jogadores computador",bdCpuNn:"{n} computador(es)",bdCpu0:"Nenhum", bdVsAi:"🤖 Contra o computador", bdHot:"👥 Dois no mesmo celular", bdLv:"Nível", bdLv0:"Fácil", bdLv1:"Normal", bdLv2:"Difícil", bdSide:"Quem começa?", bdFirst:"Eu", bdSecond:"Computador", bdRand:"Sorteio", bdN:"Jogadores", bdNn:"{n} jogadores", bdGo:"Começar", bdCancel:"Cancelar", bdResume:"Continuar a última partida", bdResumeSub:"{g} · {n} lances", bdYourTurn:"Sua vez", bdTurnOf:"Vez de {n}", bdThink:"O computador está pensando…", bdWaitOpp:"Esperando o adversário…", bdUndo:"↩ Desfazer", bdResign:"🏳 Desistir", bdResignQ:"Desistir desta partida?", bdYes:"Desistir", bdNo:"Continuar", bdAgain:"Jogar de novo", bdMenu:"Ajustes", bdExit:"Sair", bdWin:"Você venceu!", bdLose:"Você perdeu", bdDraw:"Empate", bdWinOf:"{n} venceu!", bdWhy_mate:"Xeque-mate", bdWhy_stuck:"Sem lances possíveis", bdWhy_stalemate:"Afogamento (sem lances e sem xeque)", bdWhy_fifty:"Muito tempo sem capturas", bdWhy_material:"Peças insuficientes para dar mate", bdWhy_repeat:"Mesma posição três vezes", bdWhy_resign:"Desistência", bdWhy_five:"Cinco em linha", bdWhy_full:"O tabuleiro encheu", bdWhy_home:"Todas as peças chegaram à ponta oposta", bdWhy_long:"A partida ficou longa demais", bdCheck:"Xeque!", bdTapAgain:"Toque no mesmo ponto de novo para jogar", bdPromo:"Promover a:", bdRed:"Vermelhas", bdBlack:"Pretas", bdWhite:"Brancas", bdBlackC:"Pretas", bdYou:"Você", bdCpu:"Computador", bdP:"Jogador {n}", bdMoves:"Lance {n}", bdEn:"Inglês", bdRecord:"Placar: {w} V · {l} D · {d} E", bdOnline:"🌐 Sala com amigos", bdNeed2:"Precisa de 2 jogadores", bdLeft:"{n} saiu da partida", bdNoReward:"Partidas contra o computador ou no mesmo celular não dão moedas. Jogue com um amigo numa sala para ganhar."}};
for(const [k,v] of Object.entries(L)) if(STR[k]) Object.assign(STR[k],v);

/* ---------- names ---------- */
const CS_EN={k:"King",q:"Queen",r:"Rook",b:"Bishop",n:"Knight",p:"Pawn"};
const CS_GLYPH={k:"♚",q:"♛",r:"♜",b:"♝",n:"♞",p:"♟"};
const XQ_CH={K:"帥",A:"仕",B:"相",N:"傌",R:"俥",C:"炮",P:"兵",k:"將",a:"士",b:"象",n:"馬",r:"車",c:"砲",p:"卒"};
const XQ_EN={k:"General",a:"Advisor",b:"Elephant",n:"Horse",r:"Chariot",c:"Cannon",p:"Soldier"};
const CC_COL=["#E0457B","#2563C9","#2E8B57","#E3A016","#7B3FC4","#E36A2B"];
const CC_EMO=["🔴","🔵","🟢","🟡","🟣","🟠"];

/* ---------- helpers ---------- */
const G=k=>E[k];
function replay(k,o,mv){ let s=G(k).init(o); for(const m of mv) s=G(k).play(s,m); return s; }
function seatLabel(k,i){ if(k==="xq") return T(i?"bdBlack":"bdRed"); if(k==="cs") return T(i?"bdBlackC":"bdWhite"); if(k==="gm") return T(i?"bdWhite":"bdBlack"); return CC_EMO[i]; }
const gameName=k=>T("bdName_"+k);
function saveLocal(){ try{ if(S.bd&&!S.bd.end) localStorage.setItem(LS,JSON.stringify({k:S.bd.k, mode:S.bd.mode, lv:S.bd.lv, hs:S.bd.hs, n:S.bd.n, cpu:S.bd.cpu||0, mv:S.bd.mv, at:Date.now()})); else localStorage.removeItem(LS); }catch(e){} }
function lastLocal(){ try{ const o=JSON.parse(localStorage.getItem(LS)||"null"); return o&&KS.includes(o.k)&&o.mv&&o.mv.length&&Date.now()-o.at<14*864e5?o:null; }catch(e){ return null; } }
function rec(k){ const g=game(); g.bdRec=g.bdRec||{}; return g.bdRec[k]=g.bdRec[k]||{w:0,l:0,d:0}; }

/* ---------- context: one object the board view reads, for local and online games ---------- */
function ctx(){
  if(S.bd){ const b=S.bd; if(!b.s||b.sn!==b.mv.length){ b.s=replay(b.k,{n:b.n},b.mv); b.sn=b.mv.length; }
    const turn=G(b.k).turn(b.s), human=i=>b.hs.includes(i), nS=b.k==="cc"?b.n:2, cpus=[...Array(nS).keys()].filter(i=>!human(i));
    const names=[...Array(nS).keys()].map(i=>human(i)?(b.hs.length>1?(b.k==="cc"?T("bdP",{n:i+1}):seatLabel(b.k,i)):T("bdYou")):"🤖 "+T("bdCpu")+(cpus.length>1?" "+(cpus.indexOf(i)+1):""));
    return {k:b.k, s:b.s, local:true, mode:b.mode, names, turn, canAct:human(turn)&&!b.busy, view:b.mode==="ai"?b.hs[0]:b.k==="cc"?0:0, mine:b.mode==="hot"?null:b.hs, mvN:b.mv.length}; }
  const pg=S.pg, P=pg&&pg.party; if(!P||!P.bd) return null;
  const B=P.bd; if(!pg.bdS||pg.bdN!==B.mv.length||pg.bdK!==P.game){ try{ pg.bdS=replay(P.game,{n:B.n},B.mv); }catch(e){ pg.bdS=replay(P.game,{n:B.n},[]); } pg.bdN=B.mv.length; pg.bdK=P.game; }
  const me=B.seats.indexOf(pgMe()), turn=G(P.game).turn(pg.bdS);
  return {k:P.game, s:pg.bdS, local:false, names:B.seats.map(u=>u===pgMe()?T("bdYou"):(P.players||{})[u]||"?"), turn, canAct:me>=0&&turn===me&&!pg.bdBusy, view:Math.max(0,me), mine:me>=0?[me]:[], mvN:B.mv.length}; }

/* ---------- boards (SVG) ---------- */
const tapR=(x,y,w,h,i)=>`<rect x="${x}" y="${y}" width="${w}" height="${h}" fill="transparent" data-act="pgbdtap" data-k="${i}"/>`;
function svgCs(c,sel,tg){ const s=c.s, flip=c.view===1, last=s.last||[], chk=E.cs.inCheck(s)?s.b.indexOf(s.t===0?"K":"k"):-1; let o="";
  for(let i=0;i<64;i++){ const r=i>>3, f=i&7, R=flip?7-r:r, F=flip?7-f:f, x=F*100, y=R*100, dark=(r+f)%2===1;
    o+=`<rect x="${x}" y="${y}" width="100" height="100" fill="${dark?"#B58863":"#F0D9B5"}"/>`;
    if(last.includes(i)) o+=`<rect x="${x}" y="${y}" width="100" height="100" fill="#F6E05E" opacity=".45"/>`;
    if(i===sel) o+=`<rect x="${x}" y="${y}" width="100" height="100" fill="#2E8B57" opacity=".45"/>`;
    if(i===chk) o+=`<circle cx="${x+50}" cy="${y+50}" r="48" fill="#E53E3E" opacity=".55"/>`;
    if(F===0) o+=`<text x="${x+5}" y="${y+20}" font-size="17" fill="${dark?"#F0D9B5":"#B58863"}" font-weight="700">${8-r}</text>`;
    if(R===7) o+=`<text x="${x+86}" y="${y+95}" font-size="17" fill="${dark?"#F0D9B5":"#B58863"}" font-weight="700">${"abcdefgh"[f]}</text>`;
    const p=s.b[i]; if(p){ const w=p===p.toUpperCase(); o+=`<text x="${x+50}" y="${y+53}" font-size="80" text-anchor="middle" dominant-baseline="central" class="bd-cs ${w?"w":"b"}">${CS_GLYPH[p.toLowerCase()]}\uFE0E</text>`; }
    if(tg.has(i)) o+=p?`<circle cx="${x+50}" cy="${y+50}" r="45" fill="none" stroke="#1D6A5A" stroke-width="8" opacity=".7"/>`:`<circle cx="${x+50}" cy="${y+50}" r="16" fill="#1D6A5A" opacity=".6"/>`;
    o+=tapR(x,y,100,100,i); }
  return `<svg class="bd-svg" viewBox="0 0 800 800">${o}</svg>`; }
function svgXq(c,sel,tg){ const s=c.s, flip=c.view===1, M=50, C=90, X=f=>M+(flip?8-f:f)*C, Y=r=>M+(flip?9-r:r)*C, last=s.last||[], chk=E.xq.inCheck(s)?s.b.indexOf(s.t===0?"K":"k"):-1; let o=`<rect x="0" y="0" width="820" height="910" rx="18" fill="#E9C98B"/>`;
  const ln=(x1,y1,x2,y2)=>`<line x1="${x1}" y1="${y1}" x2="${x2}" y2="${y2}" stroke="#6B4423" stroke-width="3"/>`;
  for(let r=0;r<10;r++) o+=ln(X(0),Y(r),X(8),Y(r));
  for(let f=0;f<9;f++){ if(f===0||f===8) o+=ln(X(f),Y(0),X(f),Y(9)); else { o+=ln(X(f),Y(0),X(f),Y(4)); o+=ln(X(f),Y(5),X(f),Y(9)); } }
  o+=ln(X(3),Y(0),X(5),Y(2))+ln(X(5),Y(0),X(3),Y(2))+ln(X(3),Y(7),X(5),Y(9))+ln(X(5),Y(7),X(3),Y(9));
  o+=`<rect x="${M-8}" y="${M-8}" width="${8*C+16}" height="${9*C+16}" fill="none" stroke="#6B4423" stroke-width="5"/>`;
  const ry=(Y(4)+Y(5))/2; o+=`<text x="${M+2*C}" y="${ry}" font-size="44" text-anchor="middle" dominant-baseline="central" fill="#6B4423" font-weight="700" class="bd-river">楚 河</text><text x="${M+6*C}" y="${ry}" font-size="44" text-anchor="middle" dominant-baseline="central" fill="#6B4423" font-weight="700" class="bd-river">漢 界</text>`;
  for(let i=0;i<90;i++){ const r=Math.floor(i/9), f=i%9, x=X(f), y=Y(r), p=s.b[i];
    if(last.includes(i)) o+=`<circle cx="${x}" cy="${y}" r="44" fill="none" stroke="#2563C9" stroke-width="5" stroke-dasharray="10 7"/>`;
    if(p){ const red=p===p.toUpperCase(); o+=`<circle cx="${x}" cy="${y}" r="39" fill="${i===sel?"#BFE3D3":"#FFF6E0"}" stroke="${red?"#C53030":"#1B2421"}" stroke-width="5"/><circle cx="${x}" cy="${y}" r="31" fill="none" stroke="${red?"#C53030":"#1B2421"}" stroke-width="2"/><text x="${x}" y="${y+2}" font-size="44" text-anchor="middle" dominant-baseline="central" fill="${red?"#C53030":"#1B2421"}" font-weight="700" class="bd-xqc">${XQ_CH[p]}</text>`;
      if(i===chk) o+=`<circle cx="${x}" cy="${y}" r="44" fill="none" stroke="#E53E3E" stroke-width="7"/>`; }
    if(tg.has(i)) o+=p?`<circle cx="${x}" cy="${y}" r="44" fill="none" stroke="#1D6A5A" stroke-width="7" opacity=".85"/>`:`<circle cx="${x}" cy="${y}" r="14" fill="#1D6A5A" opacity=".75"/>`;
    o+=tapR(x-45,y-45,90,90,i); }
  return `<svg class="bd-svg" viewBox="0 0 820 910">${o}</svg>`; }
function svgGm(c,ghost){ const s=c.s, N=15, M=30, C=50, X=f=>M+f*C, ov=E.gm.over(s), win=new Set(ov&&ov.cells||[]); let o=`<rect x="0" y="0" width="760" height="760" rx="16" fill="#E2B864"/>`;
  for(let k=0;k<N;k++) o+=`<line x1="${X(0)}" y1="${X(k)}" x2="${X(14)}" y2="${X(k)}" stroke="#5C3D1E" stroke-width="2"/><line x1="${X(k)}" y1="${X(0)}" x2="${X(k)}" y2="${X(14)}" stroke="#5C3D1E" stroke-width="2"/>`;
  for(const [a,b] of [[3,3],[3,11],[11,3],[11,11],[7,7]]) o+=`<circle cx="${X(b)}" cy="${X(a)}" r="6" fill="#5C3D1E"/>`;
  for(let i=0;i<N*N;i++){ const r=Math.floor(i/N), f=i%N, x=X(f), y=X(r), v=s.b[i];
    if(v) o+=`<circle cx="${x}" cy="${y}" r="22" fill="${v===1?"#1B2421":"#FAFAF7"}" stroke="${v===1?"#000":"#8A7F6A"}" stroke-width="2"/>`;
    if(v&&i===s.last) o+=`<circle cx="${x}" cy="${y}" r="6" fill="#E53E3E"/>`;
    if(win.has(i)) o+=`<circle cx="${x}" cy="${y}" r="25" fill="none" stroke="#E53E3E" stroke-width="5"/>`;
    if(i===ghost) o+=`<circle cx="${x}" cy="${y}" r="22" fill="${s.t===0?"#1B2421":"#FAFAF7"}" opacity=".5" stroke="#1D6A5A" stroke-width="4"/>`;
    o+=tapR(x-25,y-25,50,50,i); }
  return `<svg class="bd-svg" viewBox="0 0 760 760">${o}</svg>`; }
function svgCc(c,sel,tg){ const s=c.s, P=E.cc.P, K=40, rot=-60*((s.home[c.view]-3+6)%6);   // turn the star so my corner sits at the bottom
  const a=rot*Math.PI/180, pos=i=>{ const [q,r]=P[i], x=(q+r/2)*K, y=r*K*0.866; return [x*Math.cos(a)-y*Math.sin(a)+360, x*Math.sin(a)+y*Math.cos(a)+370]; };
  const owner={}; s.home.forEach((h,seat)=>owner[h]=seat);
  const path=new Set(s.last||[]); let o=`<rect x="92" y="65" width="536" height="610" rx="24" fill="#F3E8D2"/>`;
  if(s.last&&s.last.length>1){ o+=`<polyline points="${s.last.map(i=>pos(i).join(",")).join(" ")}" fill="none" stroke="#1D6A5A" stroke-width="4" stroke-dasharray="8 6" opacity=".7"/>`; }
  for(let i=0;i<P.length;i++){ const [x,y]=pos(i), z=E.cc.zone[i], hs=owner[z], tz=hs!=null?CC_COL[hs]:z>=0&&owner[(z+3)%6]!=null?CC_COL[owner[(z+3)%6]]:null, v=s.b[i];
    o+=`<circle cx="${x}" cy="${y}" r="15" fill="${tz?tz:"#CDBFA3"}" opacity="${tz?0.3:0.85}"/>`;
    if(v>=0) o+=`<circle cx="${x}" cy="${y}" r="18.5" fill="${CC_COL[v]}" stroke="${i===sel?"#1B2421":"#fff"}" stroke-width="${i===sel?5:2}"/><circle cx="${x-6}" cy="${y-6}" r="4.5" fill="#fff" opacity=".55"/>`;
    if(path.size&&i===s.last[s.last.length-1]&&v>=0) o+=`<circle cx="${x}" cy="${y}" r="21" fill="none" stroke="#1D6A5A" stroke-width="3"/>`;
    if(tg.has(i)) o+=`<circle cx="${x}" cy="${y}" r="17" fill="none" stroke="#1D6A5A" stroke-width="4"/><circle cx="${x}" cy="${y}" r="7" fill="#1D6A5A"/>`;
    o+=`<circle cx="${x}" cy="${y}" r="20" fill="transparent" data-act="pgbdtap" data-k="${i}"/>`; }
  return `<svg class="bd-svg" viewBox="92 65 536 610">${o}</svg>`; }

/* ---------- view ---------- */
function resultTxt(c,ov){ if(ov.w<0) return T("bdDraw"); if(c.mine&&c.mine.length) return c.mine.includes(ov.w)?T("bdWin"):T("bdLose"); return T("bdWinOf",{n:esc(c.names[ov.w]||seatLabel(c.k,ov.w))}); }
const enWhy={mate:"Checkmate!", stuck:"No moves left", stalemate:"Stalemate", fifty:"Draw", material:"Draw", repeat:"Draw by repetition", resign:"Resigned", five:"Five in a row!", full:"Draw", home:"Home!", long:"Draw"};
function selInfo(c,i){ if(i==null||i<0) return ""; const p=c.s.b[i];
  if(c.k==="cs"&&p){ const l=p.toLowerCase(); return `<span class="chip bd-en">${CS_GLYPH[l]}\uFE0E ${T("bdEn")}: <b>${CS_EN[l]}</b></span>`; }
  if(c.k==="xq"&&p){ const l=p.toLowerCase(); return `<span class="chip bd-en">${XQ_CH[p]} ${T("bdEn")}: <b>${XQ_EN[l]}</b></span>`; }
  return ""; }
function sections(){
  const c=ctx(); if(!c) return [["pgMain",`<p class="muted">${T("loading")}</p>`]];
  const st=S.bdUi=S.bdUi||{}, ov=G(c.k).over(c.s);
  if(st.key!==c.k+":"+c.mvN){ st.key=c.k+":"+c.mvN; st.sel=null; st.ghost=null; st.promo=null; }
  if(!c.canAct){ st.sel=null; st.ghost=null; st.promo=null; }
  let tg=new Set(); if(st.sel!=null){ if(c.k==="cs"||c.k==="xq") tg=new Set(G(c.k).legalFrom(c.s,st.sel).map(m=>m.t)); if(c.k==="cc") tg=new Set(E.cc.reach(c.s.b,st.sel).keys()); }
  const svg=c.k==="cs"?svgCs(c,st.sel,tg):c.k==="xq"?svgXq(c,st.sel,tg):c.k==="gm"?svgGm(c,st.ghost):svgCc(c,st.sel,tg);
  const n=c.names.length, seatsOrder=c.k==="cc"?[...Array(n).keys()]:[c.view===0?1:0, c.view];
  const chip=i=>`<div class="bd-pl${!ov&&c.turn===i?" on":""}${c.k==="cc"&&c.s.res.includes(i)?" out":""}"><span class="bd-dot" style="${c.k==="cc"?`background:${CC_COL[i]}`:""}">${c.k==="cc"?"":c.k==="cs"?(i?"♚\uFE0E":"♔\uFE0E"):c.k==="xq"?(i?"將":"帥"):(i?"⚪":"⚫")}</span><b>${esc(c.names[i])}</b><span class="muted sm-t">${seatLabel(c.k,i)}</span></div>`;
  const bar=`<div class="bd-pls${c.k==="cc"?" cc":""}">${seatsOrder.map(chip).join("")}</div>`;
  let status;
  if(ov) status=`<b>${resultTxt(c,ov)}</b> <span class="muted">· ${T("bdWhy_"+ov.why)} · <i>${enWhy[ov.why]||""}</i></span>`;
  else { const inChk=(c.k==="cs"||c.k==="xq")&&G(c.k).inCheck(c.s);
    const who=c.canAct?(c.mode==="hot"&&S.bd.hs.length>1?T("bdTurnOf",{n:esc(c.names[c.turn])}):T("bdYourTurn")):c.local?(S.bd.busy||!S.bd.hs.includes(c.turn)?T("bdThink"):""):T("bdWaitOpp");
    status=`<b>${who}</b>${inChk?` <span class="bd-chk">${T("bdCheck")} <i>Check!</i></span>`:""} <span class="muted sm-t">· ${T("bdMoves",{n:c.mvN+1})}</span>`; }
  const hint=st.promo?`<div class="bd-promo"><span>${T("bdPromo")}</span>${"qrbn".split("").map(p=>`<button class="btn sm ghost" data-act="pgbdpromo" data-k="${p}">${CS_GLYPH[p]}\uFE0E ${CS_EN[p]}</button>`).join("")}</div>`:st.ghost!=null?`<p class="muted sm-t bd-hint">${T("bdTapAgain")}</p>`:selInfo(c,st.sel);
  const canUndo=c.local&&!ov&&S.bd.mv.length&&!S.bd.busy;
  const tools=ov?`<div class="bd-tools">${c.local?`<button class="btn" data-act="pgbdagain">${T("bdAgain")}</button><button class="btn ghost" data-act="pgbdmenu">${T("bdMenu")}</button>`:""}<button class="btn ghost" data-act="${c.local?"pgbdexit":"pgleave"}">${T("bdExit")}</button></div>`
    :st.resign?`<div class="ie-exitask"><b>${T("bdResignQ")}</b><div class="row"><button class="btn danger sm" data-act="pgbdresign">${T("bdYes")}</button><button class="btn ghost sm" data-act="pgbdresno">${T("bdNo")}</button></div></div>`
    :`<div class="bd-tools">${ZOOMK.has(c.k)?`<button class="btn ghost sm" data-act="pgbdzoom">${T(zoomOn(c.k)?"bdZoomOut":"bdZoomIn")}</button>`:""}${c.local?`<button class="btn ghost sm" data-act="pgbdundo" ${canUndo?"":"disabled"}>${T("bdUndo")}</button>`:""}${(c.mine&&c.mine.length)||c.mode==="hot"?`<button class="btn ghost sm" data-act="pgbdresask">${T("bdResign")}</button>`:""}${c.local?`<button class="btn ghost sm" data-act="pgbdexit">${T("bdExit")}</button>`:""}</div>`;
  const head=`<div class="row" style="justify-content:space-between"><b>${gameName(c.k)}${c.local&&(c.mode==="ai"||S.bd.cpu)?` <span class="muted sm-t">· ${T("bdLv"+S.bd.lv)}</span>`:""}</b>${c.local?"":`<button class="btn ghost sm" data-act="pgquit">${T("pgLeave")}</button>`}</div>${!c.local&&S.pgQuitAsk?`<div class="ie-exitask"><b>${T("pgQuitQ")}</b><div class="row"><button class="btn danger sm" data-act="pgleave">${T("pgLeave")}</button><button class="btn ghost sm" data-act="pgquitno">${T("ieExitNo")}</button></div></div>`:""}`;
  const done=ov&&!c.local?(()=>{ const rw=S.pg.reward; return rw?(rw.none?`<p class="muted sm-t">${T(rw.free?"pgNoRes":"pgRewardNone")}</p>`:`<div class="reward win"><div class="rw-row"><span>${T("gold")}</span><b>+${rw.gold}</b></div><div class="rw-row"><span>${T("exp")}</span><b>+${rw.exp}</b></div></div>`):""; })():"";
  return [["pgHead",head],["pgBdBar",bar],["pgBdSt",`<div class="bd-st">${status}</div><div class="bd-hintrow">${hint}</div>${done}`],["pgBdBoard",`<div class="bd-wrap bd-${c.k}${zoomOn(c.k)?" bd-zoom":""}">${svg}</div>`],["pgBdTools",tools]]; }

/* setup panel for 🤖 / 👥 */
function setup(){ const u=S.bdSetup, k=u.k, isCc=k==="cc";
  const seg=(key,vals,lab)=>`<div class="seg">${vals.map(v=>`<button data-act="pgbdset" data-f="${key}" data-k="${v}" aria-pressed="${String(u[key])===String(v)}">${lab(v)}</button>`).join("")}</div>`;
  const r=rec(k);
  return [["pgMain",`<div class="card bd-setup"><div class="row" style="gap:10px;align-items:center"><span class="pg-ic">${BD_IC[k]}</span><div><b>${gameName(k)}</b><p class="muted sm-t" style="margin:2px 0 0">${u.mode==="ai"?T("bdVsAi"):T("bdHot")}${u.mode==="ai"&&(r.w+r.l+r.d)?" · "+T("bdRecord",r):""}</p></div></div>
    ${u.mode==="ai"?`<p class="sm-t bd-lab">${T("bdLv")}</p>${seg("lv",[0,1,2],v=>T("bdLv"+v))}${isCc?"":`<p class="sm-t bd-lab">${T("bdSide")}</p>${seg("side",["me","cpu","rnd"],v=>T(v==="me"?"bdFirst":v==="cpu"?"bdSecond":"bdRand"))}`}`:""}
    ${isCc?`<p class="sm-t bd-lab">${T("bdN")}</p>${seg("n",[2,3,4,6],v=>T("bdNn",{n:v}))}`:""}
    ${isCc&&u.mode==="hot"?`<p class="sm-t bd-lab">${T("bdCpuN")}</p>${seg("cpu",[...Array(u.n-1).keys()],v=>v?T("bdCpuNn",{n:v}):T("bdCpu0"))}${u.cpu?`<p class="sm-t bd-lab">${T("bdLv")}</p>${seg("lv",[0,1,2],v=>T("bdLv"+v))}`:""}`:""}
    <div class="row" style="margin-top:12px"><button class="btn" data-act="pgbdgo">${T("bdGo")}</button><button class="btn ghost" data-act="pgbdcancel">${T("bdCancel")}</button></div>
    ${pgRulesHtml(k).replace("<details class=\"fe-rules pg-rules\" open>","<details class=\"fe-rules pg-rules\">")}</div>`]]; }
const BD_IC={xq:"帥", cs:"♞\uFE0E", gm:"⚫", cc:"🔵"};

function start(o){ const hs=o.mode==="hot"?[...Array(o.k==="cc"?o.n-Math.min(o.cpu||0,o.n-2):2).keys()]:o.k==="cc"?[0]:[o.side==="cpu"?1:o.side==="rnd"?(Math.random()<0.5?0:1):0];
  S.bd={k:o.k, mode:o.mode, lv:o.lv??1, hs, n:o.k==="cc"?(o.n||2):2, mv:[], busy:false, cpu:o.cpu||0}; S.bdSetup=null; S.bdUi={}; trackPlay("bd_"+o.k); saveLocal(); pgRender(true); aiKick(); }
/* the computer moves on a timer so the board shows the player's move first */
function aiKick(){ const b=S.bd; if(!b) return; const c=ctx(); if(G(b.k).over(c.s)||b.hs.includes(c.turn)) return;
  b.busy=true; pgRender(); const my=b, n=b.mv.length;
  setTimeout(()=>{ if(S.bd!==my||my.mv.length!==n) return; let m=null; try{ m=G(my.k).ai(ctx().s,my.lv); }catch(e){ errReport&&errReport({message:"bd ai "+e.message},"bd"); }
    if(S.bd!==my) return; my.busy=false; if(m) push(m); else pgRender(); }, my.k==="gm"?350:my.k==="cc"?450:250); }
function push(m){ const b=S.bd; if(b){ const s=G(b.k).play(ctx().s,m); b.mv.push(m); b.s=s; b.sn=b.mv.length; sfx(s.cap?"hit":"tap"); afterMove(); return; } onlinePush(m); }
function afterMove(){ const b=S.bd, c=ctx(), ov=G(b.k).over(c.s);
  if(ov&&!b.end){ b.end=true; if(b.mode==="ai"){ const r=rec(b.k); if(ov.w<0) r.d++; else if(b.hs.includes(ov.w)) r.w++; else r.l++; saveGame(); sfx(ov.w<0?"tap":b.hs.includes(ov.w)?"win":"lose"); } else sfx("win"); }
  saveLocal(); pgRender(); if(!ov) aiKick(); }
async function onlinePush(m){ const pg=S.pg, P=pg&&pg.party; if(!P||!P.bd||pg.bdBusy) return; const n=P.bd.mv.length, c=ctx(); let ns;
  try{ ns=G(P.game).play(c.s,m); }catch(e){ return; }
  // show it at once; the room doc follows
  pg.bdBusy=true; P.bd={...P.bd, mv:[...P.bd.mv,m]}; pg.bdS=ns; pg.bdN=n+1; sfx(ns.cap?"hit":"tap"); pgRender();
  const ov=G(P.game).over(ns), fsM=pgFs(), ref=pgRef(pg.code);
  try{ const up=x=>({"bd.mv":[...x.bd.mv,m], "bd.at":Date.now(), ...(ov?{state:"done", end:Date.now(), "bd.ov":ov}:{})});
    if(fsM.runTransaction&&!pg.local) await netTO(fsM.runTransaction(CLOUD.fb.db, async tx=>{ const sn=await tx.get(ref); const x=sn.exists()?sn.data():null; if(!x||x.state!=="play"||!x.bd||x.bd.mv.length!==n) throw {code:"stale"}; tx.update(ref,up(x)); }));
    else await fsM.updateDoc(ref,up({bd:{mv:P.bd.mv.slice(0,n)}}));
  }catch(e){ if(e&&e.code!=="stale") toast(T("syncFail")); pg.bdS=null; }
  pg.bdBusy=false; pgRender(); }
function online(){ return !S.bd&&S.pg&&S.pg.party&&KS.includes(S.pg.party.game); }
function act(a,t){
  if(a==="pgbdai"||a==="pgbdhot"){ const k=t.dataset.k, o=S.bdPref&&S.bdPref[k]||{}; S.bdSetup={k, mode:a==="pgbdai"?"ai":"hot", lv:o.lv??1, side:o.side||"me", n:o.n||2, cpu:o.cpu||0}; pgRender(true); window.scrollTo(0,0); return; }
  if(a==="pgbdset"){ const u=S.bdSetup; if(!u) return; const f=t.dataset.f, v=t.dataset.k; u[f]=f==="lv"||f==="n"||f==="cpu"?+v:v; u.cpu=Math.min(u.cpu||0,u.n-2); S.bdPref=S.bdPref||{}; S.bdPref[u.k]={lv:u.lv, side:u.side, n:u.n, cpu:u.cpu}; sfx("tap"); return pgRender(); }
  if(a==="pgbdgo"){ const u=S.bdSetup; if(u) start(u); return; }
  if(a==="pgbdcancel"){ S.bdSetup=null; return pgRender(true); }
  if(a==="pgbdresume"){ const o=lastLocal(); if(!o) return pgRender(true); try{ replay(o.k,{n:o.n},o.mv); }catch(e){ try{ localStorage.removeItem(LS); }catch(x){} return pgRender(true); }
    S.bd={k:o.k, mode:o.mode, lv:o.lv??1, hs:o.hs, n:o.n||2, mv:o.mv, busy:false, cpu:o.cpu||0}; S.bdUi={}; pgRender(true); aiKick(); return; }
  if(a==="pgbdexit"){ const b=S.bd; if(b&&!b.end) saveLocal(); S.bd=null; S.bdUi={}; return pgRender(true); }
  if(a==="pgbdagain"){ const b=S.bd; if(!b) return; const side=b.mode==="ai"&&b.k!=="cc"?(b.hs[0]===0?"cpu":"me"):"me";   // swap who starts
    return start({k:b.k, mode:b.mode, lv:b.lv, n:b.n, side, cpu:b.cpu}); }
  if(a==="pgbdmenu"){ const b=S.bd; if(!b) return; S.bd=null; S.bdSetup={k:b.k, mode:b.mode, lv:b.lv, side:"me", n:b.n, cpu:b.cpu||0}; return pgRender(true); }
  if(a==="pgbdundo"){ const b=S.bd; if(!b||b.busy||b.end) return; if(b.hs.length===(b.k==="cc"?b.n:2)) b.mv.pop(); else { do{ b.mv.pop(); b.sn=-1; }while(b.mv.length&&!b.hs.includes(G(b.k).turn(replay(b.k,{n:b.n},b.mv)))); }
    b.sn=-1; S.bdUi={}; saveLocal(); sfx("tap"); pgRender(); aiKick(); return; }
  if(a==="pgbdresask"){ (S.bdUi=S.bdUi||{}).resign=true; return pgRender(); }
  if(a==="pgbdresno"){ S.bdUi.resign=false; return pgRender(); }
  if(a==="pgbdresign"){ S.bdUi.resign=false; const c=ctx(); if(!c) return; const seat=c.mode==="hot"?c.turn:c.mine[0]; if(seat==null) return;
    if(S.bd){ const b=S.bd; b.mv.push("x"+seat); b.sn=-1; return afterMove(); } return onlinePush("x"+seat); }
  if(a==="pgbdpromo"){ const st=S.bdUi; if(!st||!st.promo) return; const m=st.promo+t.dataset.k; st.promo=null; st.sel=null; return push(m); }
  if(a==="pgbdtap") return tap(+t.dataset.k);
  if(a==="pgbdzoom"){ const c=ctx(); if(!c) return; S.bdZoom=S.bdZoom||{}; S.bdZoom[c.k]=!S.bdZoom[c.k]; ZS.fresh=true; try{ localStorage.setItem(LS+"-zoom",JSON.stringify(S.bdZoom)); }catch(e){} sfx("tap"); return pgRender(); }
  if(a==="pgbdaddbot"||a==="pgbdrmbot"){ const pg=S.pg, P=pg&&pg.party; if(!P||P.host!==pgMe()||P.state!=="wait") return; const ids=Object.keys(P.players||{}), bots=ids.filter(feIsBot);
    if(a==="pgbdaddbot"){ if(ids.length>=6) return toast(T("pgFull")); let k=1, id; do{ id=k===1?"bot":"bot"+k; k++; }while(ids.includes(id)); pgFs().updateDoc(pgRef(pg.code),{["players."+id]:T("feBotN",{n:bots.length+1})}).catch(()=>toast(T("syncFail"))); }
    else if(bots.length) pgFs().updateDoc(pgRef(pg.code),{["players."+bots[bots.length-1]]:pgFs().deleteField()}).catch(()=>toast(T("syncFail")));
    return; }
}
function tap(i){ const c=ctx(); if(!c||!c.canAct||G(c.k).over(c.s)) return; const st=S.bdUi=S.bdUi||{}, s=c.s;
  if(c.k==="gm"){ if(s.b[i]) return; if(st.ghost===i){ st.ghost=null; return push(String(i)); } st.ghost=i; sfx("tap"); return pgRender(); }
  if(c.k==="cc"){ if(s.b[i]===c.turn){ st.sel=st.sel===i?null:i; sfx("tap"); return pgRender(); } if(st.sel!=null&&s.b[i]<0&&E.cc.reach(s.b,st.sel).has(i)){ const m=st.sel+"-"+i; st.sel=null; return push(m); } st.sel=null; return pgRender(); }
  const g=G(c.k), own=p=>p&&(p===p.toUpperCase()?0:1)===c.turn;
  if(st.sel!=null){ const ms=g.legalFrom(s,st.sel).filter(m=>m.t===i);
    if(ms.length){ if(ms.length>1&&ms[0].pr){ st.promo=g.mstr({f:st.sel,t:i}); return pgRender(); } const m=g.mstr(ms[0]); st.sel=null; return push(m); } }
  st.promo=null; st.sel=own(s.b[i])&&st.sel!==i?i:null; if(st.sel!=null) sfx("tap"); pgRender(); }

/* the magnifier makes the board wider than the screen; drag to look around. Scroll position survives re-renders. */
const ZOOMK=new Set(["cc","gm"]), ZS={l:null, t:null, fresh:true};
try{ S.bdZoom=S.bdZoom||JSON.parse(localStorage.getItem(LS+"-zoom")||"{}"); }catch(e){ S.bdZoom=S.bdZoom||{}; }
const zoomOn=k=>ZOOMK.has(k)&&!!(S.bdZoom&&S.bdZoom[k]);
document.addEventListener("scroll",e=>{ const el=e.target; if(el&&el.classList&&el.classList.contains("bd-zoom")){ ZS.l=el.scrollLeft; ZS.t=el.scrollTop; } },true);
new MutationObserver(()=>{ const el=document.querySelector(".bd-zoom"); if(!el||el._zs) return; el._zs=1;
  if(ZS.fresh||ZS.l==null){ ZS.fresh=false; const c=ctx(), my=c&&c.k==="cc"?1:0.5, go=()=>{ el.scrollLeft=(el.scrollWidth-el.clientWidth)/2; el.scrollTop=(el.scrollHeight-el.clientHeight)*my; ZS.l=el.scrollLeft; ZS.t=el.scrollTop; }; go(); requestAnimationFrame(go); }
  else { el.scrollLeft=ZS.l; el.scrollTop=ZS.t; } }).observe(document.body,{childList:true,subtree:true});
/* online: the computer players' moves are made by the first person still in the game (normally the host) */
function tick(){ const pg=S.pg, P=pg&&pg.party; if(!P||P.state!=="play"||!P.bd||pg.bdBusy) return; const c=ctx(); if(!c||G(c.k).over(c.s)) return;
  if(!feIsBot(P.bd.seats[c.turn])){ pg.botAt=0; return; }
  const drivers=P.bd.seats.filter((u,i)=>!feIsBot(u)&&!(c.s.res||[]).includes(i)); if(drivers[0]!==pgMe()) return;
  if(!pg.botAt){ pg.botAt=Date.now()+700; return; } if(Date.now()<pg.botAt) return; pg.botAt=0;
  let m=null; try{ m=G(c.k).ai(c.s,1); }catch(e){} if(m) onlinePush(m); }

/* ---------- online room hooks (called from index.html) ---------- */
function initRoom(P){ const ids=Object.keys(P.players||{}), seats=pgShuffle([...ids]); return {bd:{seats, n:seats.length, mv:[], at:Date.now()}}; }
function rows(){ const P=S.pg.party, B=P.bd||{seats:[]}, ov=(B.mv&&B.mv.length?G(P.game).over(replay(P.game,{n:B.n},B.mv)):null)||B.ov||null;
  return B.seats.map((u,i)=>({u, win:!!ov&&ov.w===i, draw:!!ov&&ov.w<0, score:ov?(ov.w===i?60:ov.w<0?30:0):0})).sort((a,b)=>b.score-a.score); }
// a player who leaves a running online game resigns, so nobody is left waiting for a move that never comes
function onLeave(pg){ const P=pg&&pg.party; if(!P||!P.bd||P.state!=="play") return; const seat=P.bd.seats.indexOf(pgMe()); if(seat<0) return;
  try{ const s=replay(P.game,{n:P.bd.n},P.bd.mv); if(G(P.game).over(s)) return; const m="x"+seat, ns=G(P.game).play(s,m), ov=G(P.game).over(ns);
    pgFs().updateDoc(pgRef(pg.code),{"bd.mv":[...P.bd.mv,m], ...(ov?{state:"done", end:Date.now(), "bd.ov":ov}:{})}).catch(()=>{}); }catch(e){} }
function cardExtra(k){ const o=lastLocal(); return o&&o.k===k?`<button class="btn ghost sm bd-resume" data-act="pgbdresume">▶ ${T("bdResume")} <span class="muted sm-t">${T("bdResumeSub",{g:gameName(o.k),n:o.mv.length})}</span></button>`:""; }

/* ---------- styles ---------- */
const css=document.createElement("style"); css.textContent=`
.bd-wrap{display:flex;justify-content:center;align-items:center;min-height:0}
.bd-svg{width:100%;max-width:min(100%,560px);height:auto;display:block;touch-action:manipulation;-webkit-tap-highlight-color:transparent;border-radius:14px}
.pg-full>#pgBdBoard{flex:1 1 auto!important;display:flex;min-height:0!important;align-items:flex-start;overflow:hidden}
.pg-full #pgBdBoard .bd-wrap{flex:1;min-height:0;max-height:100%;align-items:flex-start}
.pg-full #pgBdBoard .bd-svg{max-height:100%;width:auto;max-width:100%}
.bd-cs{font-family:"Segoe UI Symbol","Apple Symbols","DejaVu Sans","Noto Sans Symbols2",serif}
.bd-cs.w{fill:#FFFDF7;stroke:#1B2421;stroke-width:3;paint-order:stroke}
.bd-cs.b{fill:#1B2421;stroke:#1B2421;stroke-width:1}
.bd-xqc,.bd-river{font-family:"Kaiti TC","STKaiti","BiauKai","Noto Serif TC","PingFang TC",serif}
.bd-pls{display:flex;gap:6px;justify-content:space-between}
.bd-pls.cc{flex-wrap:wrap;justify-content:flex-start}
.bd-pl{display:flex;align-items:center;gap:6px;padding:5px 10px;border-radius:999px;border:1px solid var(--line);background:var(--card);font-size:13px;min-width:0;transition:box-shadow .15s}
.bd-pl b{white-space:nowrap;overflow:hidden;text-overflow:ellipsis;max-width:9em}
.bd-pl.on{box-shadow:0 0 0 3px var(--accent);border-color:var(--accent)}
.bd-pl.out{opacity:.45;text-decoration:line-through}
.bd-dot{width:22px;height:22px;border-radius:50%;display:grid;place-items:center;font-size:14px;flex:none;background:var(--accent-soft)}
.bd-st{font-size:15px;text-align:center}
.bd-chk{color:#E53E3E;font-weight:700}
.bd-hintrow{min-height:30px;display:flex;justify-content:center;align-items:center;margin-top:4px}
.bd-hint{margin:0}
.bd-en{font-size:13px}
.bd-promo{display:flex;gap:6px;flex-wrap:wrap;align-items:center;justify-content:center}
.bd-tools{display:flex;gap:8px;justify-content:center;flex-wrap:wrap}
.bd-setup .seg{margin-top:4px}
.bd-lab{margin:12px 0 0;font-weight:600}
.bd-resume{display:block;margin-top:6px;text-align:left}
.pg-board-row{display:flex;gap:6px;flex-wrap:wrap}
.bd-wrap.bd-zoom{overflow:auto;-webkit-overflow-scrolling:touch;overscroll-behavior:contain;justify-content:flex-start;align-items:flex-start;border-radius:14px}
.bd-wrap.bd-zoom .bd-svg,.pg-full #pgBdBoard .bd-zoom .bd-svg{width:175%;max-width:none;max-height:none;flex:none}
.pg-full>#pgBdBoard>.bd-zoom{height:100%;max-height:100%}
`; document.head.appendChild(css);

window.BGAME={sections, setup, act, initRoom, rows, onLeave, cardExtra, online, lastLocal, tick};
})();
