#!/usr/bin/env python3
"""BinBin 圖解新聞: builds the daily explainer Short from a spec written by the daily explainer task.

python3 tools/explainer/build.py <spec.json> <out_dir>      (needs CAST_DIR = folder with the cast art)
Writes <out_dir>/story.mp4 (9:16, ~45-60 s) and <out_dir>/youtube.json.
Spec format: tools/explainer/SPEC.md.  Exit code 2 = spec is not usable (caller keeps the old video).
"""
import asyncio, hashlib, json, os, re, shutil, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
SPEC, OUT = os.path.abspath(sys.argv[1]), os.path.abspath(sys.argv[2])
CAST = os.environ.get("CAST_DIR", "")
os.makedirs(OUT, exist_ok=True)
TEMPLATES = {"number", "grid", "compare", "trend", "price", "flow", "icon", "list", "quote", "versus", "place", "timeline"}


def bad(msg):
    print("::warning::explainer spec not usable:", msg); sys.exit(2)


try:
    S = json.load(open(SPEC, encoding="utf-8"))
except Exception as e:
    bad(e)
DATE = S.get("date", "")
lines, scenes = S.get("lines") or [], S.get("scenes") or []
if not (5 <= len(lines) <= 14): bad(f"{len(lines)} lines")
if not (2 <= len(scenes) <= 8): bad(f"{len(scenes)} scenes")
if sum(len(l.get("en", "").split()) for l in lines) > 140: bad("script too long")
for i, l in enumerate(lines):
    if l.get("who") not in ("A", "B") or not l.get("en") or not l.get("zh"): bad(f"line {i}")
    if not isinstance(l.get("scene"), int) or not 0 <= l["scene"] < len(scenes): bad(f"line {i} scene")
for i, s in enumerate(scenes):
    if s.get("t") not in TEMPLATES: s["t"] = "icon"
    if not any(l["scene"] == i for l in lines): bad(f"scene {i} has no line")
if [l["scene"] for l in lines] != sorted(l["scene"] for l in lines): bad("scenes out of order")

if os.environ.get("CHECK_ONLY"):
    print("spec OK:", len(lines), "lines,", len(scenes), "scenes,", sum(len(l["en"].split()) for l in lines), "words"); sys.exit(0)

# ---------- hosts: A explains, B asks; one man + one woman ----------
CJ = json.load(open(os.path.join(HERE, "..", "daily_story", "cast.json"), encoding="utf-8"))
FLAG = {"馬來西亞": "🇲🇾", "墨西哥": "🇲🇽", "義大利": "🇮🇹", "印度": "🇮🇳", "奈及利亞": "🇳🇬", "西班牙": "🇪🇸", "台灣": "🇹🇼",
        "南非": "🇿🇦", "哥倫比亞": "🇨🇴", "愛爾蘭": "🇮🇪"}
cast = {}
for k, _, n, c, sx, *_ in CJ:
    c = re.split(r"[（(]", c)[0]
    cast[k] = dict(key=k, name=n.split("（")[0] if k != "ting" else "小婷 Ting", zh=c, flag=FLAG.get(c, "🌍"), g="f" if sx == "女" else "m")
cast["niamh"] = dict(key="niamh", name="Niamh", zh="愛爾蘭", flag="🇮🇪", g="f")
VOICE = {"conor": ("en-IE-ConnorNeural", "+0Hz"), "arjun": ("en-IN-PrabhatNeural", "+0Hz"), "tunde": ("en-NG-AbeoNeural", "+0Hz"),
         "sipho": ("en-ZA-LukeNeural", "+0Hz"), "hafiz": ("en-SG-WayneNeural", "+0Hz"), "jay": ("en-HK-SamNeural", "+0Hz"),
         "javier": ("en-GB-RyanNeural", "-4Hz"), "luca": ("en-GB-RyanNeural", "+6Hz"), "mateo": ("en-US-ChristopherNeural", "+0Hz"),
         "diego": ("en-US-GuyNeural", "+0Hz"),
         "ting": ("en-HK-YanNeural", "+0Hz"), "aisyah": ("en-SG-LunaNeural", "+0Hz"), "priya": ("en-IN-NeerjaNeural", "+0Hz"),
         "amara": ("en-NG-EzinneNeural", "+0Hz"), "zanele": ("en-ZA-LeahNeural", "+0Hz"), "valeria": ("en-US-AriaNeural", "+0Hz"),
         "giulia": ("en-GB-SoniaNeural", "+4Hz"), "carmen": ("en-GB-LibbyNeural", "+0Hz"), "camila": ("en-US-MichelleNeural", "+0Hz"),
         "niamh": ("en-IE-EmilyNeural", "+0Hz")}
FALLBACK = {"m": ("en-IE-ConnorNeural", "+0Hz"), "f": ("en-IE-EmilyNeural", "+0Hz")}
hsh = int(hashlib.sha1(("explain" + DATE).encode()).hexdigest(), 16)
want = [k for k in (S.get("hosts") or []) if k in cast][:2]
if len(want) == 2 and want[0] != want[1]:
    A, B = cast[want[0]], cast[want[1]]
else:
    men = [c for c in cast.values() if c["g"] == "m"]; women = [c for c in cast.values() if c["g"] == "f"]
    m, w = men[hsh % len(men)], women[(hsh // 7) % len(women)]
    A, B = (m, w) if (hsh // 13) % 2 else (w, m)
hosts = {"A": A, "B": B}
for h in hosts.values():
    k = h["key"]
    h["poses"] = ({"talk": "niamh-talk.webp", "think": "niamh-point.webp", "happy": "niamh-cheer.webp"} if k == "niamh"
                  else {p: f"{k}-{p}.webp" for p in ("talk", "think", "happy")})

# ---------- voice with word timings ----------
import edge_tts
AUD = os.path.join(OUT, "audio"); os.makedirs(AUD, exist_ok=True)


async def say(i, text, h):
    cache = os.environ.get("TTS_CACHE")  # testing only: reuse <dir>/<i>.mp3 + words.json
    if cache:
        shutil.copy(os.path.join(cache, f"{i}.mp3"), os.path.join(AUD, f"{i}.mp3"))
        return [dict(w=x["w"], t=x["t"]) for x in json.load(open(os.path.join(cache, "words.json")))[i]]
    for a in range(6):
        v, pitch = VOICE.get(h["key"], FALLBACK[h["g"]]) if a < 3 else FALLBACK[h["g"]]
        try:
            words, audio = [], bytearray()
            async for ch in edge_tts.Communicate(text, v, rate="+2%", pitch=pitch, boundary="WordBoundary").stream():
                if ch["type"] == "audio": audio += ch["data"]
                elif ch["type"] == "WordBoundary": words.append({"w": ch["text"], "t": ch["offset"] / 1e7})
            if len(audio) > 500 and words:
                open(os.path.join(AUD, f"{i}.mp3"), "wb").write(audio); print("voice", i, v); return words
        except Exception as e:
            print("retry", i, e)
        await asyncio.sleep(3 + a * 4)
    sys.exit(f"voice failed line {i}")


async def all_voices():
    return [await say(i, l["en"], hosts[l["who"]]) for i, l in enumerate(lines)]
WB = asyncio.run(all_voices())


def dur(p): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p]))
def norm(w): return re.sub(r"[^\w%€$£']", "", w).lower()


LEAD, GAP, END = 0.6, 0.3, 4.2
# Instagram Stories take at most 60 s of video: if the voices run long, speed every line up (atempo keeps the pitch).
MAX_LEN = float(os.environ.get("MAX_LEN", "58.5"))
speech = sum(dur(os.path.join(AUD, f"{i}.mp3")) for i in range(len(lines)))
fixed = LEAD + GAP * len(lines) + END
SPEED = min(1.4, max(1.0, speech / max(1.0, MAX_LEN - fixed)))
if SPEED > 1.0:
    print(f"script is {speech + fixed:.1f} s; speeding voices up x{SPEED:.2f}")
    for i in range(len(lines)):
        src = os.path.join(AUD, f"{i}.mp3"); os.replace(src, src + ".orig.mp3")
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", src + ".orig.mp3", "-af", f"atempo={SPEED:.4f}", src], check=True)
        WB[i] = [dict(w, t=w["t"] / SPEED) for w in WB[i]]
TMP = os.path.join(OUT, "tmp"); os.makedirs(TMP, exist_ok=True)
def sil(n, s):
    p = os.path.join(TMP, n + ".wav")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", "anullsrc=r=44100:cl=mono", "-t", str(s), p], check=True); return p
t, TLL, parts = LEAD, [], [sil("lead", LEAD)]
for i, l in enumerate(lines):
    mp3 = os.path.join(AUD, f"{i}.mp3"); d = dur(mp3)
    toks, wb = l["en"].split(), WB[i]
    # map each displayed word to a spoken word-boundary (in order); fall back to spreading evenly
    times, j = [], 0
    for k, tk in enumerate(toks):
        n = norm(tk); hit = None
        for q in range(j, min(j + 4, len(wb))):
            if n and (norm(wb[q]["w"]) == n or n.startswith(norm(wb[q]["w"])) or norm(wb[q]["w"]).startswith(n)):
                hit = q; break
        if hit is not None: times.append(wb[hit]["t"]); j = hit + 1
        else: times.append(times[-1] + 0.25 if times else 0.05)
    key = {norm(x) for x in l.get("key", [])}
    TLL.append(dict(start=t, end=t + d + GAP, who=l["who"], scene=l["scene"], zh=l["zh"],
                    en=[dict(w=tk, t=t + tt, k=norm(tk) in key) for tk, tt in zip(toks, times)]))
    w = os.path.join(TMP, f"{i}.wav"); subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", mp3, "-ar", "44100", "-ac", "1", w], check=True)
    parts += [w, sil(f"g{i}", GAP)]; t += d + GAP
parts.append(sil("end", END)); total = t + END


def word_time(si, word, default):
    n = norm(word or "")
    if not n: return default
    for L in TLL:
        if L["scene"] != si: continue
        for w in L["en"]:
            if norm(w["w"]) == n or (len(n) > 3 and norm(w["w"]).startswith(n)): return w["t"]
    return default


for i, s in enumerate(scenes):
    ls = [L for L in TLL if L["scene"] == i]
    s["start"], s["end"] = ls[0]["start"], ls[-1]["end"]
    s["at"] = word_time(i, s.get("at"), s["start"] + 0.6)
    if "at2" in s: s["at2"] = word_time(i, s["at2"], s["at"])
    for it in (s.get("items") or []) + (s.get("points") or []):
        if isinstance(it, dict) and it.get("at"): it["atT"] = word_time(i, it["at"], None)

voc = [v for v in (S.get("vocab") or []) if isinstance(v, list) and len(v) == 2][:4]
timeline = dict(total=total, endStart=t, title=S.get("title", ""), titleZh=S.get("titleZh", ""), chip=S.get("chip"),
                vocab=voc, hosts=hosts, lines=TLL, scenes=scenes)

# ---------- render ----------
WEB = os.path.join(OUT, "web"); os.makedirs(WEB, exist_ok=True)
for f in os.listdir(HERE):
    if f.endswith((".html", ".js", ".webp")): shutil.copy(os.path.join(HERE, f), WEB)
for h in hosts.values():
    for p in h["poses"].values():
        src = os.path.join(CAST, p)
        if not os.path.exists(src): sys.exit("missing cast art " + src)
        shutil.copy(src, WEB)
json.dump(timeline, open(os.path.join(WEB, "timeline.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
FR = os.path.join(OUT, "frames")
if os.environ.get("PREVIEW_TIMES"):  # testing: only a few still frames
    subprocess.run(["node", os.path.join(HERE, "render.js"), WEB, FR, "30", *os.environ["PREVIEW_TIMES"].split()], check=True); sys.exit(0)
subprocess.run(["node", os.path.join(HERE, "render.js"), WEB, FR, "30"], check=True)
open(os.path.join(TMP, "list.txt"), "w").write("".join(f"file '{p}'\n" for p in parts))
subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "concat", "-safe", "0", "-i", os.path.join(TMP, "list.txt"), "-ar", "44100", os.path.join(TMP, "voice.wav")], check=True)
subprocess.run(["ffmpeg", "-y", "-v", "error", "-framerate", "30", "-i", os.path.join(FR, "%05d.jpg"), "-i", os.path.join(TMP, "voice.wav"),
                "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p", "-c:a", "aac", "-b:a", "160k",
                "-af", "loudnorm=I=-16", "-shortest", "-movflags", "+faststart", os.path.join(OUT, "story.mp4")], check=True)
shutil.rmtree(FR, ignore_errors=True)

# ---------- YouTube title + description ----------
y, mo, d = DATE.split("-") if DATE else ("", "", "")
title = f"{S.get('titleZh') or S.get('title')}｜{S.get('title')} #Shorts"[:100]
desc = [f"BinBin 圖解新聞 🍀 {int(mo)}月{int(d)}日" if DATE else "BinBin 圖解新聞 🍀", "",
        S.get("summaryZh", ""), "", "今日單字："] + [f"・{a}（{b}）" for a, b in voc] + \
       ["", f"主播：{A['name']}（{A['zh']}）、{B['name']}（{B['zh']}）", "", "👉 每天一則新聞練英文，來玩：https://binbindaily.com", "",
        "#英文學習 #每日英文 #英文新聞 #BinBin #Shorts"]
json.dump(dict(title=title, description="\n".join(x for x in desc if x is not None), privacy="private",
               tags=["英文學習", "每日英文", "英文新聞", "BinBin", "Shorts"]),
          open(os.path.join(OUT, "youtube.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("explainer built", DATE, round(total, 1), "s, hosts", A["key"], B["key"])
if total > 60: sys.exit(f"video is {total:.1f} s, over the 60 s Story limit")
