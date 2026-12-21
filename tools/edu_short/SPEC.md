# BinBin 小知識 explainer short (電子學 first)

Chinese-narrated (zh-TW voice) flat explainer, 1080x1920, cream paper look: formula bar on top (terms light up
per line), section title, animated circuit/graph in the middle, subtitle bar, small source note.
Style reference: CheChe's screen recording 2026-12-21 (PID explainer). Original drawings and wording only:
never copy textbook text or figures; cite the chapter in `note`.

Episode file: `edu/specs/epNN.js` (a CommonJS module, so `art` can be a real function).
Build: `python tools/edu_short/build.py edu/specs/ep01.js out` (needs edge-tts, Playwright, ffmpeg).
Stills where edge-tts is blocked: `FAKE_TTS=1 STILLS=2,9,16 python tools/edu_short/build.py edu/specs/ep01.js /tmp/x`
-> `/tmp/x/frames/still-*.jpg`. Exit 2 = spec problem (scene throws, subtitle over 3 lines, title/formula too wide, too long).
Voiced preview: push the episode to a `claude/**` branch -> workflow edu-short.yml -> branch `edu-preview/<name>.mp4`.

## Fields
series, ep, note, eq (HTML; parts with `data-k` light up), eqc ({k: colour}), music (game track, optional), music_vol,
voice (default zh-TW-HsiaoChenNeural), rate (+8%), max_seconds (90), caption, yt_title, hashtags,
lines: [{ say, sub, art, num, title, tag, eq }]
- `say`: what the voice reads (<= 70 chars). Spell symbols so the voice reads them: "R i", "十千歐姆", "八毫伏".
- `sub`: subtitle HTML, max 3 lines; `<b>` = yellow, `<sub>` ok.
- `eq`: keys of the formula to light up, 'all', or 'hide'.
- `art(t, L, H)` returns SVG. `H.wt(L, '詞')` = seconds into the line when that phrase is spoken.
  Diagram area y 560..1320. Helpers: pop fade ease lerp at op chip t mt math wire dot res vsrc dep gnd box glow
  arrow cross tick sine count endCard ampChain (see page.html).

## Correctness rule (CheChe 2026-12-21)
Every statement and number must be 100% right. Put the arithmetic check in a comment at the top of the episode,
check against the textbook model, and keep conventions standard (Sedra/Smith symbols).
