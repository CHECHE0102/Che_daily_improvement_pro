// BinBin 小知識｜電子學 EP01: 放大器的輸入/輸出電阻與負載效應 (Sedra/Smith Ch.1 "Circuit models for amplifiers")
// Numbers check: vi = 10 mV x 40/(10+40) = 8 mV; 100 x 8 = 800 mV; vo = 800 x 4/(1+4) = 640 mV; vo/vs = 64 = 0.8 x 100 x 0.8.
// Ideal values (Sedra/Smith Table 1.1): voltage Ri=inf Ro=0; current Ri=0 Ro=inf; transconductance Ri=inf Ro=inf; transresistance Ri=0 Ro=0.
const TEAL = 'var(--teal)', GOLD = 'var(--gold)', RED = 'var(--red)';
module.exports = {
  series: 'Electronics', ep: 'EP01', voice: 'en-US-AvaMultilingualNeural', rate: '+0%', music: 'pzLofi', music_vol: 1.2,
  note: 'Ref: Sedra/Smith, Microelectronic Circuits, Ch.1 (amplifier models) · example values',
  eq: '<span data-k="lhs"><span class="fr"><span>v<sub>o</sub></span><span>v<sub>s</sub></span></span></span><span class="op">=</span>' +
      '<span data-k="in"><span class="fr"><span>R<sub>i</sub></span><span>R<sub>i</sub>+R<sub>s</sub></span></span></span><span class="op">×</span>' +
      '<span data-k="a">A<sub>vo</sub></span><span class="op">×</span>' +
      '<span data-k="out"><span class="fr"><span>R<sub>L</sub></span><span>R<sub>L</sub>+R<sub>o</sub></span></span></span>',
  eqc: { lhs: 'var(--ink)', in: TEAL, a: GOLD, out: RED },
  lines: [
    { num: '?', title: 'Where did the gain go?', tag: 'Ch.1', eq: [],
      say: "This amplifier's datasheet says its open-circuit gain is one hundred. So why do we only get sixty-four?",
      sub: 'Datasheet: <b>open-circuit gain = 100</b>\nIn the circuit: only <b>64</b>?', zh: '規格寫開路增益 100 倍，接上電路卻只剩 64 倍？',
      art: (t, L, H) => {
        const t100 = H.wt(L, 'one hundred'), t64 = H.wt(L, 'sixty-four'), shrink = H.ease((t - t64) / .6), amp = H.lerp(130, 84, shrink);
        return H.sine(110, 940, 220, 40, -t * 5, 'var(--teal)') +
          H.at(540, 940, H.pop(t, 0, .45), '<path d="M-170 -190 L-170 190 L190 0Z" fill="var(--card)" stroke="var(--ink)" stroke-width="9" stroke-linejoin="round"/>') +
          H.sine(760, 940, 230, amp, -t * 5, shrink > 0 ? 'var(--red)' : 'var(--gold)') +
          H.chip('open-circuit gain ×100', 540, 690, H.pop(t, t100), 52, 'var(--gold)', 'var(--ink)') + H.cross(540, 672, 40, (t - t64) / .4, 'var(--ink)') +
          H.chip('actual ×64 ?', 540, 1250, H.pop(t, t64), 60, 'var(--red)', '#fff');
      } },
    { num: '1', title: 'Amplifier model', tag: '3 parts', eq: [],
      say: 'A real amplifier can be modelled with three parts: an input resistance R i, a controlled voltage source, and an output resistance R o.',
      sub: '<b>R<sub>i</sub></b> input resistance + source\n+ <b>R<sub>o</sub></b> output resistance', zh: '真實放大器 = 輸入電阻 + 受控電壓源 + 輸出電阻',
      art: (t, L, H) => {
        const a = H.wt(L, 'input resistance'), b = H.wt(L, 'controlled'), c = H.wt(L, 'output resistance');
        const hi = {}; if (t > a) hi.ri = 'var(--teal)'; if (t > b) hi.dep = 'var(--gold)'; if (t > c) hi.ro = 'var(--red)';
        return H.op(H.fade(t, 0, .4), H.ampChain({ amp: 1, hi, glow: [['ri', 'var(--teal)', H.fade(t, a)], ['dep', 'var(--gold)', H.fade(t, b)], ['ro', 'var(--red)', H.fade(t, c)]] })) +
          H.chip('input resistance', 330, 615, H.pop(t, a), 42, 'var(--teal)') + H.chip('controlled source', 640, 1272, H.pop(t, b), 42, 'var(--gold)', 'var(--ink)') + H.chip('output resistance', 790, 615, H.pop(t, c), 42, 'var(--red)');
      } },
    { num: '1', title: 'Input divider', tag: 'Rs & Ri', eq: ['in'],
      say: 'The source has its own resistance, R s. Together with R i it forms a voltage divider, so the amplifier only gets part of the signal.',
      sub: 'R<sub>s</sub> and R<sub>i</sub> form a <b>voltage divider</b>\nThe amplifier gets only part of v<sub>s</sub>', zh: '訊號源內阻 Rs 和 Ri 分壓，放大器只拿到一部分',
      art: (t, L, H) => {
        const d = H.wt(L, 'voltage divider'), g = H.wt(L, 'only gets');
        return H.ampChain({ amp: 1, src: H.fade(t, 0, .5), hi: { rs: 'var(--teal)', ri: 'var(--teal)', vs: 'var(--teal)' }, glow: [['in', 'var(--teal)', H.fade(t, d)]] }) +
          H.chip('voltage divider', 360, 615, H.pop(t, d), 44, 'var(--teal)') + H.chip(H.math('v_i') + ' is only part of ' + H.math('v_s'), 640, 1272, H.pop(t, g), 42, 'var(--ink)');
      } },
    { num: '1', title: 'Input divider', tag: 'Try numbers', eq: ['in'],
      say: 'Say R s is ten kilo-ohms and R i is forty kilo-ohms. Ten millivolts becomes just eight millivolts.',
      sub: 'R<sub>s</sub> = 10 kΩ, R<sub>i</sub> = 40 kΩ\n10 mV × <b>40/(10+40)</b> = <b>8 mV</b>', zh: '輸入端分壓：10 mV 只剩 8 mV',
      art: (t, L, H) => {
        const a = H.wt(L, 'ten kilo'), b = H.wt(L, 'forty kilo'), c = H.wt(L, 'Ten milli'), d = H.wt(L, 'eight milli');
        const val = {}; if (t > a) val.rs = '10 kΩ'; if (t > b) val.ri = '40 kΩ'; if (t > c) val.vs = '10 mV';
        return H.ampChain({ amp: 1, src: 1, val, hi: { rs: 'var(--teal)', ri: 'var(--teal)', vs: 'var(--teal)' }, glow: [['in', 'var(--teal)', 1]] }) +
          H.chip(H.math('v_i') + ' = ' + (t > d ? H.count(10, 8, (t - d) / .6, 0) : '?') + ' mV', 390, 615, H.pop(t, c), 46, 'var(--teal)') +
          H.chip('× 0.8', 640, 1272, H.pop(t, d), 46, 'var(--teal)');
      } },
    { num: '2', title: 'Amplify, then divide', tag: 'Ro & RL', eq: ['a', 'out'],
      say: 'The controlled source multiplies it by one hundred: eight hundred millivolts. But R o and the load, R L, divide it again.',
      sub: '× 100 → <b>800 mV</b>\nBut R<sub>o</sub> and the load R<sub>L</sub> <b>divide it again</b>', zh: '放大 100 倍，但 Ro 和負載 RL 再分壓一次',
      art: (t, L, H) => {
        const a = H.wt(L, 'eight hundred'), l = H.wt(L, 'the load'), d = H.wt(L, 'divide it again');
        const hi = { dep: 'var(--gold)' }; if (t > l) { hi.ro = 'var(--red)'; hi.rl = 'var(--red)'; }
        return H.ampChain({ amp: 1, src: 1, load: H.fade(t, l, .5), depLabel: '100·v_i', val: { rs: '10 kΩ', ri: '40 kΩ', vs: '10 mV' }, hi,
          glow: [['dep', 'var(--gold)', H.fade(t, 0) * (1 - H.fade(t, d))], ['out', 'var(--red)', H.fade(t, d)]] }) +
          H.chip(H.math('v_i') + ' = 8 mV', 330, 615, 1, 42, 'var(--teal)') +
          H.chip('100 × 8 = 800 mV', 640, 1272, H.pop(t, a), 44, 'var(--gold)', 'var(--ink)') + H.chip('divide again', 790, 615, H.pop(t, d), 44, 'var(--red)');
      } },
    { num: '2', title: 'Output divider', tag: 'Try numbers', eq: ['out'],
      say: 'With R o at one kilo-ohm and R L at four kilo-ohms, the output is six hundred forty millivolts. Overall gain: sixty-four.',
      sub: 'R<sub>o</sub> = 1 kΩ, R<sub>L</sub> = 4 kΩ → <b>640 mV</b>\nOverall gain = 640 ÷ 10 = <b>64</b>', zh: '輸出只剩 640 mV，總增益 64 倍',
      art: (t, L, H) => {
        const a = H.wt(L, 'one kilo'), b = H.wt(L, 'four kilo'), c = H.wt(L, 'six hundred'), g = H.wt(L, 'Overall gain');
        const val = { rs: '10 kΩ', ri: '40 kΩ', vs: '10 mV' }; if (t > a) val.ro = '1 kΩ'; if (t > b) val.rl = '4 kΩ';
        return H.ampChain({ amp: 1, src: 1, load: 1, depLabel: '100·v_i', val, hi: { ro: 'var(--red)', rl: 'var(--red)' }, glow: [['out', 'var(--red)', 1]] }) +
          H.chip(H.math('v_i') + ' = 8 mV', 330, 615, 1, 42, 'var(--teal)') +
          (t < c ? H.chip(H.math('v_o') + ' = ?', 800, 615, H.pop(t, a), 44, 'var(--red)') : H.chip(H.math('v_o') + ' = 640 mV', 800, 615, H.pop(t, c), 44, 'var(--red)')) +
          H.chip('overall gain = 64', 640, 1272, H.pop(t, g), 48, 'var(--ink)', 'var(--gorse)');
      } },
    { num: '=', title: 'Overall gain', tag: 'two dividers', eq: 'all',
      say: 'So the overall gain is the input divider, times the open-circuit gain, times the output divider.',
      sub: '<b>input divider</b> × A<sub>vo</sub> × <b>output divider</b>\n= 0.8 × 100 × 0.8 = 64', zh: '整體增益 = 輸入分壓 × 開路增益 × 輸出分壓',
      art: (t, L, H) => {
        const a = H.wt(L, 'input divider'), b = H.wt(L, 'open-circuit gain'), c = H.wt(L, 'output divider');
        return H.ampChain({ amp: 1, src: 1, load: 1, val: { rs: '10 kΩ', ri: '40 kΩ', ro: '1 kΩ', rl: '4 kΩ', vs: '10 mV' },
          hi: { rs: 'var(--teal)', ri: 'var(--teal)', dep: 'var(--gold)', ro: 'var(--red)', rl: 'var(--red)' },
          glow: [['in', 'var(--teal)', H.fade(t, a)], ['dep', 'var(--gold)', H.fade(t, b)], ['out', 'var(--red)', H.fade(t, c)]] }) +
          H.chip('× 0.8', 300, 615, H.pop(t, a), 48, 'var(--teal)') + H.chip('× 100', 640, 1272, H.pop(t, b), 48, 'var(--gold)', 'var(--ink)') + H.chip('× 0.8', 860, 615, H.pop(t, c), 48, 'var(--red)');
      } },
    { num: '!', title: 'Ideal voltage amp', tag: 'Exam point', eq: ['in', 'out'],
      say: 'To keep the gain, make R i much larger than R s, and R o much smaller than R L. Ideally, R i is infinite and R o is zero.',
      sub: '<b>R<sub>i</sub> ≫ R<sub>s</sub></b>, <b>R<sub>o</sub> ≪ R<sub>L</sub></b>\nIdeal: R<sub>i</sub> = ∞, R<sub>o</sub> = 0 → gain 100', zh: '理想電壓放大器：Ri 無限大、Ro 等於零',
      art: (t, L, H) => {
        const a = H.wt(L, 'much larger'), b = H.wt(L, 'much smaller'), c = H.wt(L, 'infinite'), d = H.wt(L, 'is zero'), sq = 1 - H.ease((t - d) / .6);
        return H.ampChain({ amp: 1, src: 1, load: 1, roSquash: sq,
          hi: { ri: 'var(--teal)', rs: 'var(--teal)', ro: 'var(--red)', rl: 'var(--red)' }, glow: [['in', 'var(--teal)', H.fade(t, a)], ['out', 'var(--red)', H.fade(t, b)]] }) +
          H.chip(H.math('R_i') + (t > c ? ' → ∞' : ' ≫ ' + H.math('R_s')), 300, 615, H.pop(t, a), 46, 'var(--teal)') + H.chip(H.math('R_o') + (t > d ? ' → 0' : ' ≪ ' + H.math('R_L')), 840, 615, H.pop(t, b), 46, 'var(--red)') +
          H.chip(H.math('v_o') + ' = 1000 mV, gain 100', 600, 1272, H.pop(t, d + .5), 44, 'var(--green)') + H.tick(905, 1260, H.pop(t, d + .8) * .8);
      } },
    { num: '★', title: 'Four amplifiers', tag: 'Must know', eq: 'hide',
      say: 'A classic exam question: the ideal input and output resistances of the four amplifier types. Learn this table.',
      sub: 'Exam favourite: <b>four amplifier types</b>\nideal R<sub>i</sub> and R<sub>o</sub>', zh: '考試常考：四種放大器的理想 Ri、Ro',
      art: (t, L, H) => {
        const rows = [['Voltage', '∞', '0', 'var(--teal)', '電壓放大器'], ['Current', '0', '∞', 'var(--red)', '電流放大器'], ['Transconductance', '∞', '∞', 'var(--gold)', '轉導放大器'], ['Transresistance', '0', '0', 'var(--green)', '轉阻放大器']];
        let s = H.op(H.fade(t, 0), `<rect x="70" y="580" width="940" height="100" rx="20" fill="var(--ink)"/>` + H.t('Amplifier', 260, 648, 44, '#fff') + H.mt('ideal R_i', 610, 648, 44, '#fff') + H.mt('ideal R_o', 860, 648, 44, '#fff'));
        rows.forEach((r, k) => { const y = 700 + k * 140, p = H.pop(t, .4 + k * .45);
          s += H.at(540, y + 60, p, `<rect x="-470" y="-60" width="940" height="120" rx="20" fill="var(--card)" stroke="${r[3]}" stroke-width="6"/>` +
            H.t(r[0], -230, 6, 44, r[3]) + H.t(r[4], -230, 46, 28, 'var(--ink2)') + H.t(r[1], 70, 24, 66, 'var(--ink)') + H.t(r[2], 320, 24, 66, 'var(--ink)')); });
        return s;
      } },
    { num: '', title: '', tag: '', eq: 'all',
      say: "That's BinBin Electronics: one exam point at a time. See you next time!",
      sub: 'One exam point at a time.\n<b>See you next time!</b>', zh: '一集一個考點，下集見！',
      art: (t, L, H) => H.endCard(t, L, 'One exam point at a time') },
  ],
  caption: 'Datasheet says gain 100, but you only get 64? 放大器規格寫 100 倍，接上電路卻只剩 64 倍？\n關鍵在輸入電阻 Ri 和輸出電阻 Ro 造成的兩次分壓（負載效應）。\n📌 電壓放大器：Ri ≫ Rs、Ro ≪ RL；理想 Ri = ∞、Ro = 0\n📌 四種放大器的理想 Ri / Ro 是研究所考試常考題',
  yt_title: 'Why does amplifier gain drop? Ri, Ro & loading｜電子學 EP01 #Shorts',
  hashtags: '#電子學 #研究所 #研究所考試 #放大器 #Microelectronics #BinBin小知識',
};
