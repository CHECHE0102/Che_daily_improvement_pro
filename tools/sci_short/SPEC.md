# BinBin 冷知識 short: spec format and rules

One short a day, posted 12:30 Dublin as an IG + FB Reel and a YouTube Short.
Style (CheChe liked it, 2026-12-10): flat vector animation on BinBin dark green, big word-by-word
English captions at the top (key words in a yellow pill), Chinese subtitle at the bottom,
one scene per spoken line, Irish female voice, the game's own music underneath.

Spec file: `sci/specs/<YYYY-MM-DD>.json` on branch `claude/sci-specs`.
Build: `python tools/sci_short/build.py <spec> <outDir>` (needs edge-tts, Playwright, ffmpeg).
Preview where edge-tts is blocked: `FAKE_TTS=1 STILLS=1,4,7 python tools/sci_short/build.py <spec> /tmp/x`
then look at `/tmp/x/frames/*.jpg`. Exit 2 = the spec is wrong (message says why).

## Fields

```json
{
 "date": "2026-12-11",
 "topic": "Why Christmas is written Xmas",       // one line, English; also goes in sci/topics.md
 "kind": "holiday" | "english" | "health",
 "chip": "聖誕冷知識",                            // label under the logo: 英文冷知識 / 健康冷知識 / 聖誕冷知識 / 新年冷知識 ...
 "music": "town",                                 // game track name in index.html TRACKS (town, pzJingle, pzSilent, pzCarol, pzLofi, pzJazz, pzBossa, pzReel ...)
 "time": "12:30",                                 // optional, Dublin posting time
 "sources": ["https://..."],                      // 1-3 reliable pages you checked the facts on
 "lines": [ { "en": "...", "zh": "...", "key": ["word"], "art": "(t, L, H) => ..." } ],   // 6-9 lines
 "caption": "IG/FB caption in 繁體中文 (hook, 2-3 sentence explanation, 📌 今天學到 with 1-3 English words)",
 "yt_title": "繁中 title with the English word, ends with #Shorts (max 95 chars)",
 "hashtags": "#... (6-9 tags, English + 中文, always #LearnEnglish #BinBinDaily)"
}
```

The builder appends the outro line itself ("Learn a little English every day, on BinBin." + end card).

## Lines

- `en`: what the voice says and the caption shows. 5-12 words, max 16. Plain spoken English (A2-B1),
  no abbreviations the voice would misread (write "four hundred", not "400"; avoid "e.g.", "vs").
- `zh`: 繁體中文 subtitle, one line if possible (max 2 lines; it shrinks, then fails). `<b>word</b>` = yellow.
- `key`: words in `en` to show in the yellow pill (1-2 per line, lowercase, no punctuation).
- Whole video must stay under 58 s (about 9 lines of ~9 words).
- First line = the hook question. Last spec line = the payoff. Facts must be true and checked;
  for health: well-established science only, no medical advice, no miracle claims, no fear.

## Art

`art` is a JavaScript arrow function `(t, L, H) => svgString`, drawn every frame:
- `t` = seconds since this line started; `L.words[i].t` absolute word times; `H.wt(L, 'word')` = local time the word is spoken (use it to sync pops).
- Canvas is 1080 x 1920. Keep art inside y 450..1560 (captions are above, Chinese subtitle below). Centre `H.C, H.CY` = 540, 1010.
- Start each scene with `H.spot(1)` (the round spotlight) unless you fill the area another way.
- Animate: things pop in on their word (`H.pop`), fade, slide (`H.lerp`), wave, twinkle. Every scene should move.
- Colours: use the CSS variables `var(--gorse)` yellow, `var(--red)`, `var(--sky)`, `var(--pine)`, `var(--mint)`, `var(--paper)`, `var(--snow)`, `var(--ink)`, `#fff`.
  Flat shapes, no gradients, no emoji, no photos, nobody else's characters or logos.
- Write your own SVG for topic objects (an ear, a turkey, a firework...). Keep it simple: circles, rounded rects, paths.

Helpers (`H.`):
`ease(x) back(x) cl(x,a,b) lerp(a,b,u)`, `pop(t, at, d=.35)` 0→1 with overshoot, `fade(t, at, d=.3)`,
`g(inner, transform, opacity)`, `at(x, y, scale, inner)` (draws nothing at scale ≤ 0),
`spot(s, fill)`, `text(txt, x, y, size, fill, extra)`, `hand(txt, x, y, size, fill)` handwriting,
`pill(txt, x, y, s, size, bg, fg)`, `bubble(txt, x, y, s, size)` speech bubble, `sparkle(x, y, s)`,
`twinkles(t, start, [[x,y,delay],...])`, `arrow(x1,y1,x2,y2,u,col)`, `cross(x,y,r,u)` red X, `tick(x,y,s)` green tick,
`person(t, {shirt, hair, skin, long:false, hat:'santa', wave:true, mouth:'o'|'flat'})` (draw with `H.at(x, y, .85, ...)`; about 600 px tall at scale 1, origin at the face centre-ish),
`parchment(u)`, `quill(x,y,rot)`, `sun(t,s)`, `moon(s)`, `snow(t, n, seed)`, `tree(s, lights 0..1, t)`, `gift(s, col, ribbon)`,
`phone(s, innerSvg)`, `heart(s, col)`, `clock(t, s, spin)`, `drop(s, col)`, `zzz(t, x, y)`, `endCard(t)`.

## Topic plan

- A holiday within the next ~2 weeks → topics about it (Christmas until 26 Dec, then New Year until 1 Jan,
  then Chinese New Year, Valentine's, St Patrick's, Easter, Halloween ...). Chip = 聖誕冷知識 / 新年冷知識 / ...
- Otherwise alternate 英文冷知識 (word origins, odd spellings, idioms, Irish English) and 健康冷知識.
- Never repeat a topic in `sci/topics.md` (append `date | kind | topic` after each new spec).
