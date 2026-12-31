# BinBin IG series shorts: 世界美食 / 台灣史

CheChe (2026-12-29): posted to IG + FB + YouTube. Pause game-feature videos on IG; two new series instead.
1. 世界美食 (`series: "food"`): one place per episode, alternating Taiwan / abroad. Opening = globe spins and zooms
   into the country (pin on the city/region), then the food: what it is, history, how to eat it, plus 1-3 English words.
2. 台灣史 (`series: "history"`): from the very beginning, a little each episode, in the order of the Taiwan junior/senior
   high school history textbooks (史前 → 原住民族 → 大航海時代 → 荷西 → 鄭氏 → 清領 → 日治 → 戰後). Neutral, textbook facts only.
Every episode is checked back and forth with Dot (CheChe's ChatGPT) before it is queued. Every video has a title cover
(cover.jpg) that becomes the IG grid thumbnail (`cover` on the social schedule item → Graph API cover_url).

Narration is ALL ENGLISH (CheChe 2026-12-30: no switching between Chinese and English), Irish voices
(food en-IE-EmilyNeural, history en-IE-ConnorNeural); Chinese only as the subtitle under the art.

Spec: `igs/specs/<ID>.json` (FOOD001, HIST001 ...). Build: `python tools/ig_series/build.py <spec> <outDir>`
(edge-tts, Playwright, ffmpeg; node modules playwright d3-array d3-geo topojson-client world-atlas on NODE_PATH).
Preview without voice: `FAKE_TTS=1 STILLS=1,5 ...` → frames/*.jpg + cover.jpg.
Push to `claude/ig-series` = build + queue (needs `when`); any other claude/** branch = preview on branch `ig-preview`.

```json
{"id": "FOOD001", "series": "food" | "history", "when": "2027-01-02 18:30", "to": ["ig", "fb", "yt"], "yt_title": "繁中 title + #Shorts",
 "sources": ["https://..."],
 "lines": [{"en": "Spoken English line (voice + big caption), *word* = gold", "say": "optional text for the voice only",
            "zh": "繁中 subtitle under the art (≤40 chars, <b>詞</b> = gold)", "hold": 0.8, "art": "(t, L, H) => svg"}],   // 4-14 lines
 "cover": {"tag": "台灣美食 #1", "title": "珍珠奶茶", "sub": "bubble tea", "hint": "one short line", "art": "(t, L, H) => svg"},
 "caption": "IG caption 繁中 (hook, short story, 📌 今天學到 English words, question)", "hashtags": "#BinBinDaily ..."}
```
Whole video under 90 s. Outro line + end card are added by the builder. Art helpers: everything in tools/sci_short/SPEC.md,
plus `H.globeZoom(t, {lon, lat, zoom, id, label, D})` (first line; `id` = ISO numeric country id as a string, Taiwan '158'),
`H.mapSpot(t, {lon, lat, zoom, hi, pins:[{lon, lat, label, at, size, below}]})`, `H.map(...)`, `H.cup`, `H.shop(name, col)`,
`H.gavel`, `H.waves(t, y)`, `H.mountain(h)`, `H.elephant(t)`, `H.bowl(s, foodSvg)`, `H.steam(t, x, y)`.
Canvas 1080x1920: English caption y 190..450, art y 470..1440 (centre 540, 960), Chinese subtitle box y 1455.. (2 lines max). The cover keeps its
content inside y 300..1620 so the 3:4 grid crop shows it all.

## Parts (CheChe 2026-12-30)
Every episode is cut into 3 parts posted at 3 times of the day. Spec field
`"parts": [{"lines": [0,1,2], "recap": {"en", "zh"}, "recap_title": "...", "next": {"en", "zh"}, "next_title": "..."}, ...]`:
each part = ~5 s recap of the previous part (part 1: previous episode) + its lines + ~5 s teaser of the next part
(part 3: next episode). Parts are built into <out>/p1..p3 with ids <ID>-1..3; `"when"` may be a list of 3 times. All `when` times are Taiwan time (Asia/Taipei) since 2026-12-31.
Length (CheChe 2026-12-30): every part must be at least 1 minute of real content (no padding pauses); a part ends with
an "ask" question for the comments, then the teaser. Voices run at -4%. FAKE_TTS timing ≈ 1.07× the real voiced length.
The workflow builds 3 episodes in parallel (job limit 170 min); 6 episodes x 3 one-minute parts take ~70 min.
