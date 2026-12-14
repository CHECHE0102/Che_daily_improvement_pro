# BinBin 圖解新聞 — daily explainer spec

Every day one spec file `explainer/specs/<YYYY-MM-DD>.json` is pushed to branch `claude/explainer-specs`
(by the scheduled task "BinBin 每日圖解新聞腳本"). The 09:07 Dublin run of `.github/workflows/daily-news-story.yml`
turns it into the voiced 9:16 video with `tools/explainer/build.py` and posts it instead of the old 3-story video
(IG + FB Story, private YouTube Short). No spec, or a bad spec → the old video is used, so nothing is ever skipped.

Check a spec without building: `CHECK_ONLY=1 python3 tools/explainer/build.py spec.json /tmp/x`

## Format

```json
{
 "date": "2026-11-29",
 "article": "2026-11-29",              // id of the article it explains (articles/<id>.json)
 "region": "IE",                        // region of that article ("IE", "TW", "IE-galway", ...)
 "hosts": ["conor", "ting"],            // [explainer A, asker B]: one man + one woman, keys below
 "title": "WHY WASTE WIND?",            // short English hook question, ≤ 22 characters, CAPITALS
 "titleZh": "愛爾蘭為什麼要浪費風電？",     // Chinese title, ≤ 16 characters
 "summaryZh": "電網受限、儲能不足，愛爾蘭逾13%風能與太陽能遭浪費。",
 "lines": [
  {"who": "A", "scene": 0, "en": "Ireland makes a lot of wind power. But more than thirteen percent of it is simply thrown away.",
   "zh": "愛爾蘭有很多風力發電，但超過 13% 的電直接被丟掉了。", "key": ["thirteen", "percent", "thrown", "away"]},
  {"who": "B", "scene": 1, "en": "Thirteen percent? How much is that?", "zh": "13%？那是多少啊？", "key": ["Thirteen", "percent"]}
 ],
 "scenes": [
  {"t": "number", "icon": "turbine", "value": "13%", "label": "WIND & SOLAR WASTED", "at": "thirteen"},
  {"t": "grid", "icon": "house", "label": "≈ 500,000 HOMES", "at": "homes"}
 ],
 "vocab": [["thrown away", "丟掉、浪費掉"], ["the grid", "電網"], ["fossil fuels", "化石燃料"], ["store", "儲存"]]
}
```

### Script rules
- 8–11 lines, 90–115 English words in total (≈ 45–55 s). The video must stay under 60 s (Instagram Story limit), so keep it short. A = explains (most lines), B = asks the questions a learner would ask
  ("Wait, why?", "How much is that?", "So what happens next?"). Natural spoken B1 English, short sentences.
- Write numbers the way they are said (`thirteen percent`, `half a million`, `two point three billion euro`), never digits, so the voice reads them right.
- `zh`: natural Traditional Chinese (Taiwan) translation of that line. `key`: 1–4 words of THAT line to highlight (exact words as written, no punctuation).
- Lines are in scene order; every scene has at least one line; a scene usually covers 1–3 lines.
- Facts only from the article. Explain the "why" / what it means for people; end with what happens next.
- `vocab`: exactly 4 useful words or phrases from the script with short Chinese meanings.

### No repeated topics (CheChe, 2026-12-14)
Before picking today's story, list EVERY past spec on `claude/explainer-specs` (all dates, not only the last 7 days) with its
title, titleZh and summaryZh:

```sh
for f in $(git ls-tree --name-only origin/claude/explainer-specs explainer/specs/); do
  git show origin/claude/explainer-specs:$f | python3 -c "import json,sys;d=json.load(sys.stdin);print(d['date'],d['article'],d['title'],d['titleZh'],d['summaryZh'])"; done
```

Compare TOPICS, not article ids. A follow-up about the same policy, bill, dispute, strike, scandal or event that a past spec
already explained (a new survey, reaction or number about the same bill) is a repeat: pick another important story instead.
This rule is stricter than "avoid the last 3 days" and wins over it. 2026-12-14 wrongly repeated the 2026-12-09 citizenship
5 → 8 years topic.
Only exception: a major new turning point (the bill becomes law, the strike actually starts, the minister resigns) that is a top
headline today, when the last spec on that topic is at least 14 days old. Then explain the new development and use a new title.
When unsure, treat it as a repeat.

### Scenes (5–7 per video). `at` = a word in that scene's lines; the main thing stamps in when it is spoken
| t | fields | use for |
|---|---|---|
| `number` | icon, value ("13%", "€2.2bn", "1 in 20"), label | one striking figure |
| `grid` | icon, label, n (default 18) | "enough for X homes / people" |
| `compare` | items [{label, value (number), text}] 2–4, highlight (index) | comparing places / years |
| `trend` | from, to, fromLabel, toLabel, dir ("up"/"down") | rises and falls, targets |
| `price` | icon, amount ("€0.38"), unit ("/kWh"), note (short, may be Chinese) | prices, fares, wages, rent |
| `flow` | from (icon), to (icon), item (icon, default bolt), label, blocked (bool), stamp ("JAM!") | cause → effect, supply, bottlenecks |
| `icon` | icon, stamp (short word or "?"), note, anim ("pulse"/"spin"/"shake"), fill (battery only), at2 | one idea / a question |
| `list` | items [{icon, text (≤ 24 chars), at}] up to 3 | reasons, steps, who is affected |
| `quote` | text (≤ 90 chars, from the article), who, icon | what an official or expert said |
| `versus` | left {icon, label}, right {icon, label} | two sides, old vs new |
| `place` | flag (emoji), name, nameZh | where it happens (good first scene for non-Irish stories) |
| `timeline` | points [{when, text (≤ 18 chars), at}] up to 4 | what happens when |

Short labels in CAPITALS read best (Anton font). Keep every on-screen text short.

### Icons
house building government person people baby euro money chart up down bolt battery turbine factory fire leaf tree drop
sun cloud rain storm wind thermometer car bus train plane ship hospital pill school briefcase cart food ballot law police
warning clock calendar heart globe phone key bed water star check cross question

### Hosts (one man + one woman; prefer a host from the story's country as A when there is one)
Men: conor (Ireland), jay (Taiwan), arjun (India), tunde (Nigeria), sipho (South Africa), hafiz (Malaysia), javier (Spain),
luca (Italy), mateo (Colombia), diego (Mexico).
Women: niamh (Ireland), ting (Taiwan), priya (India), amara (Nigeria), zanele (South Africa), aisyah (Malaysia),
carmen (Spain), giulia (Italy), camila (Colombia), valeria (Mexico).
Each speaks English with their own accent voice. Don't reuse the same pair within 7 days.
