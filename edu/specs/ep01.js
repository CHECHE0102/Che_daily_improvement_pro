// BinBin 小知識｜電子學 EP01: 放大器的輸入/輸出電阻與負載效應 (Sedra/Smith Ch.1 "Circuit models for amplifiers")
// Numbers check: vi = 10 mV x 40/(10+40) = 8 mV; 100 x 8 = 800 mV; vo = 800 x 4/(1+4) = 640 mV; vo/vs = 64 = 0.8 x 100 x 0.8.
// Ideal values (Sedra/Smith Table 1.1): voltage Ri=inf Ro=0; current Ri=0 Ro=inf; transconductance Ri=inf Ro=inf; transresistance Ri=0 Ro=0.
const TEAL = 'var(--teal)', GOLD = 'var(--gold)', RED = 'var(--red)';
module.exports = {
  series: '電子學', ep: 'EP01', music: 'pzLofi', music_vol: 1.2,
  note: '參考：Sedra/Smith《Microelectronic Circuits》Ch.1 放大器電路模型｜數值為教學示範',
  eq: '<span data-k="lhs"><span class="fr"><span>v<sub>o</sub></span><span>v<sub>s</sub></span></span></span><span class="op">=</span>' +
      '<span data-k="in"><span class="fr"><span>R<sub>i</sub></span><span>R<sub>i</sub>+R<sub>s</sub></span></span></span><span class="op">×</span>' +
      '<span data-k="a">A<sub>vo</sub></span><span class="op">×</span>' +
      '<span data-k="out"><span class="fr"><span>R<sub>L</sub></span><span>R<sub>L</sub>+R<sub>o</sub></span></span></span>',
  eqc: { lhs: 'var(--ink)', in: TEAL, a: GOLD, out: RED },
  lines: [
    { num: '?', title: '增益去哪了', tag: 'Ch.1 放大器', eq: [],
      say: '這顆放大器，規格寫開路增益一百倍。為什麼一接上電路，只剩六十四倍？',
      sub: '規格寫<b>開路增益 100 倍</b>\n接上電路卻只剩 <b>64 倍</b>？',
      art: (t, L, H) => {
        const t100 = H.wt(L, '一百倍'), t64 = H.wt(L, '六十四倍'), shrink = H.ease((t - t64) / .6), amp = H.lerp(130, 84, shrink);
        return H.sine(110, 940, 220, 40, -t * 5, 'var(--teal)') +
          H.at(540, 940, H.pop(t, 0, .45), '<path d="M-170 -190 L-170 190 L190 0Z" fill="var(--card)" stroke="var(--ink)" stroke-width="9" stroke-linejoin="round"/>') +
          H.sine(760, 940, 230, amp, -t * 5, shrink > 0 ? 'var(--red)' : 'var(--gold)') +
          H.chip('開路增益 ×100', 540, 690, H.pop(t, t100), 52, 'var(--gold)', 'var(--ink)') + H.cross(540, 672, 40, (t - t64) / .4, 'var(--ink)') +
          H.chip('實際 ×64 ？', 540, 1250, H.pop(t, t64), 60, 'var(--red)', '#fff');
      } },
    { num: '1', title: '放大器模型', tag: '三個零件', eq: [],
      say: '因為真實的放大器，可以畫成三個零件：輸入電阻 R i、受控電壓源，還有輸出電阻 R o。',
      sub: '真實放大器 = <b>輸入電阻 R<sub>i</sub></b>\n＋ 受控電壓源 ＋ <b>輸出電阻 R<sub>o</sub></b>',
      art: (t, L, H) => {
        const a = H.wt(L, '輸入電阻'), b = H.wt(L, '受控'), c = H.wt(L, '輸出電阻');
        const hi = {}; if (t > a) hi.ri = 'var(--teal)'; if (t > b) hi.dep = 'var(--gold)'; if (t > c) hi.ro = 'var(--red)';
        return H.op(H.fade(t, 0, .4), H.ampChain({ amp: 1, hi, glow: [['ri', 'var(--teal)', H.fade(t, a)], ['dep', 'var(--gold)', H.fade(t, b)], ['ro', 'var(--red)', H.fade(t, c)]] })) +
          H.chip('輸入電阻', 450, 615, H.pop(t, a), 42, 'var(--teal)') + H.chip('受控電壓源', 640, 1300, H.pop(t, b), 42, 'var(--gold)', 'var(--ink)') + H.chip('輸出電阻', 760, 615, H.pop(t, c), 42, 'var(--red)');
      } },
    { num: '1', title: '輸入端分壓', tag: 'Rs 和 Ri', eq: ['in'],
      say: '訊號源自己有內阻 R s，它和 R i 串在一起分壓，放大器只拿到一部分的電壓。',
      sub: '訊號源內阻 R<sub>s</sub> 和 R<sub>i</sub> <b>分壓</b>\n放大器只拿到一部分',
      art: (t, L, H) => {
        const d = H.wt(L, '分壓'), g = H.wt(L, '只拿到');
        return H.ampChain({ amp: 1, src: H.fade(t, 0, .5), hi: { rs: 'var(--teal)', ri: 'var(--teal)', vs: 'var(--teal)' }, glow: [['in', 'var(--teal)', H.fade(t, d)]] }) +
          H.chip('串聯分壓', 360, 615, H.pop(t, d), 44, 'var(--teal)') + H.chip(H.math('v_i') + ' 只有一部分', 640, 1300, H.pop(t, g), 42, 'var(--ink)');
      } },
    { num: '1', title: '輸入端分壓', tag: '算算看', eq: ['in'],
      say: '假設 R s 是十千歐姆，R i 是四十千歐姆，十毫伏的訊號，只剩八毫伏。',
      sub: 'R<sub>s</sub> = 10 kΩ、R<sub>i</sub> = 40 kΩ\n10 mV × <b>40/(10+40)</b> = <b>8 mV</b>',
      art: (t, L, H) => {
        const a = H.wt(L, '十千'), b = H.wt(L, '四十千'), c = H.wt(L, '十毫伏'), d = H.wt(L, '八毫伏');
        const val = {}; if (t > a) val.rs = '10 kΩ'; if (t > b) val.ri = '40 kΩ'; if (t > c) val.vs = '10 mV';
        return H.ampChain({ amp: 1, src: 1, val, hi: { rs: 'var(--teal)', ri: 'var(--teal)', vs: 'var(--teal)' }, glow: [['in', 'var(--teal)', 1]] }) +
          H.chip(H.math('v_i') + ' = ' + (t > d ? H.count(10, 8, (t - d) / .6, 0) : '?') + ' mV', 390, 615, H.pop(t, c), 46, 'var(--teal)') +
          H.chip('× 0.8', 640, 1300, H.pop(t, d), 46, 'var(--teal)');
      } },
    { num: '2', title: '放大，再分壓', tag: 'Ro 和 RL', eq: ['a', 'out'],
      say: '受控電壓源把它放大一百倍，變成八百毫伏，但 R o 又會和負載 R L 再分壓一次。',
      sub: '放大 100 倍 → <b>800 mV</b>\n但 R<sub>o</sub> 和負載 R<sub>L</sub> <b>再分壓一次</b>',
      art: (t, L, H) => {
        const a = H.wt(L, '八百'), l = H.wt(L, '負載'), d = H.wt(L, '再分壓');
        const hi = { dep: 'var(--gold)' }; if (t > l) { hi.ro = 'var(--red)'; hi.rl = 'var(--red)'; }
        return H.ampChain({ amp: 1, src: 1, load: H.fade(t, l, .5), depLabel: '100·v_i', val: { rs: '10 kΩ', ri: '40 kΩ', vs: '10 mV' }, hi,
          glow: [['dep', 'var(--gold)', H.fade(t, 0) * (1 - H.fade(t, d))], ['out', 'var(--red)', H.fade(t, d)]] }) +
          H.chip(H.math('v_i') + ' = 8 mV', 330, 615, 1, 42, 'var(--teal)') +
          H.chip('100 × 8 = 800 mV', 640, 1300, H.pop(t, a), 44, 'var(--gold)', 'var(--ink)') + H.chip('再分壓', 790, 615, H.pop(t, d), 44, 'var(--red)');
      } },
    { num: '2', title: '輸出端分壓', tag: '算算看', eq: ['out'],
      say: 'R o 一千歐姆，R L 四千歐姆，輸出只剩六百四十毫伏，總增益就是六十四倍。',
      sub: 'R<sub>o</sub> = 1 kΩ、R<sub>L</sub> = 4 kΩ → <b>640 mV</b>\n總增益 = 640 ÷ 10 = <b>64 倍</b>',
      art: (t, L, H) => {
        const a = H.wt(L, '一千'), b = H.wt(L, '四千'), c = H.wt(L, '六百四十'), g = H.wt(L, '總增益');
        const val = { rs: '10 kΩ', ri: '40 kΩ', vs: '10 mV' }; if (t > a) val.ro = '1 kΩ'; if (t > b) val.rl = '4 kΩ';
        return H.ampChain({ amp: 1, src: 1, load: 1, depLabel: '100·v_i', val, hi: { ro: 'var(--red)', rl: 'var(--red)' }, glow: [['out', 'var(--red)', 1]] }) +
          H.chip(H.math('v_i') + ' = 8 mV', 330, 615, 1, 42, 'var(--teal)') +
          H.chip(H.math('v_o') + ' = ' + (t > c ? H.count(800, 640, (t - c) / .7, 0) : '800') + ' mV', 800, 615, H.pop(t, a), 44, 'var(--red)') +
          H.chip('總增益 = 64 倍', 640, 1300, H.pop(t, g), 48, 'var(--ink)', 'var(--gorse)');
      } },
    { num: '=', title: '整體增益公式', tag: '兩次分壓', eq: 'all',
      say: '所以整體增益，等於輸入分壓，乘上開路增益，再乘上輸出分壓。',
      sub: '整體增益 = <b>輸入分壓</b> × A<sub>vo</sub> × <b>輸出分壓</b>\n0.8 × 100 × 0.8 = 64',
      art: (t, L, H) => {
        const a = H.wt(L, '輸入分壓'), b = H.wt(L, '開路增益'), c = H.wt(L, '輸出分壓');
        return H.ampChain({ amp: 1, src: 1, load: 1, val: { rs: '10 kΩ', ri: '40 kΩ', ro: '1 kΩ', rl: '4 kΩ', vs: '10 mV' },
          hi: { rs: 'var(--teal)', ri: 'var(--teal)', dep: 'var(--gold)', ro: 'var(--red)', rl: 'var(--red)' },
          glow: [['in', 'var(--teal)', H.fade(t, a)], ['dep', 'var(--gold)', H.fade(t, b)], ['out', 'var(--red)', H.fade(t, c)]] }) +
          H.chip('× 0.8', 300, 615, H.pop(t, a), 48, 'var(--teal)') + H.chip('× 100', 640, 1300, H.pop(t, b), 48, 'var(--gold)', 'var(--ink)') + H.chip('× 0.8', 860, 615, H.pop(t, c), 48, 'var(--red)');
      } },
    { num: '!', title: '理想電壓放大器', tag: '考試重點', eq: ['in', 'out'],
      say: '想要增益不被吃掉，R i 要遠大於 R s，R o 要遠小於 R L。理想就是 R i 無限大，R o 等於零。',
      sub: '<b>R<sub>i</sub> ≫ R<sub>s</sub></b>、<b>R<sub>o</sub> ≪ R<sub>L</sub></b>\n理想：R<sub>i</sub> = ∞、R<sub>o</sub> = 0 → 增益 100 倍',
      art: (t, L, H) => {
        const a = H.wt(L, '遠大於'), b = H.wt(L, '遠小於'), c = H.wt(L, '無限大'), d = H.wt(L, '等於零'), sq = 1 - H.ease((t - d) / .6);
        return H.ampChain({ amp: 1, src: 1, load: 1, roSquash: sq,
          hi: { ri: 'var(--teal)', rs: 'var(--teal)', ro: 'var(--red)', rl: 'var(--red)' }, glow: [['in', 'var(--teal)', H.fade(t, a)], ['out', 'var(--red)', H.fade(t, b)]] }) +
          H.chip(H.math('R_i') + (t > c ? ' → ∞' : ' ≫ ' + H.math('R_s')), 300, 615, H.pop(t, a), 46, 'var(--teal)') + H.chip(H.math('R_o') + (t > d ? ' → 0' : ' ≪ ' + H.math('R_L')), 840, 615, H.pop(t, b), 46, 'var(--red)') +
          H.chip(H.math('v_o') + ' = 1000 mV，增益 100', 600, 1300, H.pop(t, d + .5), 44, 'var(--green)') + H.tick(905, 1288, H.pop(t, d + .8) * .8);
      } },
    { num: '★', title: '四種放大器', tag: '必背表', eq: 'hide',
      say: '考試常考這張表：四種放大器理想的輸入和輸出電阻，記起來就不會錯。',
      sub: '考試常考：<b>四種放大器</b>的理想 R<sub>i</sub>、R<sub>o</sub>',
      art: (t, L, H) => {
        const rows = [['電壓放大器', '∞', '0', 'var(--teal)'], ['電流放大器', '0', '∞', 'var(--red)'], ['轉導放大器', '∞', '∞', 'var(--gold)'], ['轉阻放大器', '0', '0', 'var(--green)']];
        let s = H.op(H.fade(t, 0), `<rect x="70" y="580" width="940" height="100" rx="20" fill="var(--ink)"/>` + H.t('類型', 260, 648, 44, '#fff') + H.mt('理想 R_i', 610, 648, 44, '#fff') + H.mt('理想 R_o', 860, 648, 44, '#fff'));
        rows.forEach((r, k) => { const y = 700 + k * 140, p = H.pop(t, .4 + k * .45);
          s += H.at(540, y + 60, p, `<rect x="-470" y="-60" width="940" height="120" rx="20" fill="var(--card)" stroke="${r[3]}" stroke-width="6"/>` +
            H.t(r[0], -280, 18, 50, r[3]) + H.t(r[1], 70, 24, 66, 'var(--ink)') + H.t(r[2], 320, 24, 66, 'var(--ink)')); });
        return s;
      } },
    { num: '', title: '', tag: '', eq: 'all',
      say: 'BinBin 小知識，一集一個電子學考點，我們下集見！',
      sub: 'BinBin 小知識・電子學\n一集一個考點，<b>下集見！</b>',
      art: (t, L, H) => H.endCard(t, L, '一集一個電子學考點') },
  ],
  caption: '放大器規格寫 100 倍，接上電路卻只剩 64 倍？\n關鍵在輸入電阻 Ri 和輸出電阻 Ro 造成的兩次分壓（負載效應）。\n📌 電壓放大器：Ri ≫ Rs、Ro ≪ RL；理想 Ri = ∞、Ro = 0\n📌 四種放大器的理想 Ri / Ro 是研究所考試常考題',
  yt_title: '放大器增益為什麼變小？Ri、Ro 與負載效應｜電子學 EP01 #Shorts',
  hashtags: '#電子學 #研究所 #研究所考試 #放大器 #Microelectronics #BinBin小知識',
};
