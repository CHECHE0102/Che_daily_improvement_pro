#!/usr/bin/env python3
"""BinBin 小知識 explainer short (電子學 etc.): spec JSON -> voiced 1080x1920 mp4 + meta.json.

  python tools/edu_short/build.py <spec.json> <outDir>

Env:
  FAKE_TTS=1     no voice: times estimated from character count (still previews where edge-tts is blocked)
  STILLS=1,5.5   only render these seconds as JPGs into <outDir>/frames
  NO_BGM=1       skip the game-music bed
Exit 2 = the spec is bad (scene throws, text does not fit, too long). Format and rules: SPEC.md.
"""
import asyncio, json, os, shutil, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
spec_p, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
if spec_p.endswith(".js"):  # episode written as a JS module (art as real functions): serialise it
    spec = json.loads(subprocess.check_output(["node", "-e", "const s=require(require('path').resolve(process.argv[1]));"
        "s.lines.forEach(l=>{if(typeof l.art==='function')l.art=l.art.toString()});process.stdout.write(JSON.stringify(s))", spec_p]))
else:
    spec = json.load(open(spec_p, encoding="utf-8"))
FAKE = os.environ.get("FAKE_TTS") == "1"
lines = spec["lines"]
VOICE, RATE = spec.get("voice", "zh-TW-HsiaoChenNeural"), spec.get("rate", "+8%")
MAXLEN = spec.get("max_seconds", 90)


def bad(msg):
    print("SPEC ERROR:", msg, file=sys.stderr); sys.exit(2)


if not 3 <= len(lines) <= 16: bad("need 3-16 lines")
for i, l in enumerate(lines):
    for k in ("say", "sub", "art"):
        if not l.get(k): bad(f"line {i} has no {k}")
    if len(l["say"]) > spec.get("max_say", 220): bad(f"line {i} narration is too long")

AUD = os.path.join(OUT, "audio"); os.makedirs(AUD, exist_ok=True)


async def say(i, text):
    import edge_tts
    for a in range(6):
        try:
            audio, words = bytearray(), []
            async for ch in edge_tts.Communicate(text, VOICE, rate=RATE, boundary="WordBoundary").stream():
                if ch["type"] == "audio": audio += ch["data"]
                elif ch["type"] in ("WordBoundary", "SentenceBoundary"): words.append({"w": ch["text"], "t": ch["offset"] / 1e7, "d": ch["duration"] / 1e7})
            if len(audio) > 500:
                open(os.path.join(AUD, f"{i}.mp3"), "wb").write(audio); return words
        except Exception as e:
            print("retry", i, e)
        await asyncio.sleep(3 + a * 4)
    sys.exit(f"voice failed line {i}")


def dur(p): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p]))


def char_times(text, words, d):
    """time (s, from line start) for every character of the narration: from word boundaries when the voice gives them, else spread evenly."""
    n = len(text); ct = [None] * n; pos = 0
    for w in words:
        j = text.find(w["w"], pos)
        if j < 0 or j - pos > 12: continue
        for k in range(len(w["w"])): ct[j + k] = w["t"] + w["d"] * k / max(1, len(w["w"]))
        pos = j + len(w["w"])
    known = [(k, v) for k, v in enumerate(ct) if v is not None]
    if len(known) < 2: return [round(.05 + (d - .3) * k / max(1, n), 3) for k in range(n)]
    for k in range(n):  # fill gaps (punctuation) by interpolation
        if ct[k] is None:
            a = max((q for q in known if q[0] < k), default=known[0], key=lambda q: q[0]); b = min((q for q in known if q[0] > k), default=known[-1], key=lambda q: q[0])
            ct[k] = a[1] if a[0] == b[0] else a[1] + (b[1] - a[1]) * (k - a[0]) / (b[0] - a[0])
    return [round(x, 3) for x in ct]


if FAKE:
    D = [len(l["say"]) / (14.5 if VOICE.startswith("en") else 4.8) + .3 for l in lines]; WB = [[] for _ in lines]
else:
    async def allv(): return [await say(i, l["say"]) for i, l in enumerate(lines)]
    WB = asyncio.run(allv()); D = [dur(os.path.join(AUD, f"{i}.mp3")) for i in range(len(lines))]

LEAD, GAP, END = .4, .35, 1.2
t, TL, starts = LEAD, [], []
for i, l in enumerate(lines):
    ct = [round(t + x, 3) for x in char_times(l["say"], WB[i], D[i])]
    TL.append({"start": round(t, 3), "end": round(t + D[i] + GAP, 3), "dur": round(D[i], 3), "say": l["say"], "ct": ct, "sub": l["sub"], "zh": l.get("zh", ""),
               "num": l.get("num", ""), "title": l.get("title", ""), "tag": l.get("tag", ""), "eq": l.get("eq", [])})
    starts.append(t); t += D[i] + GAP
TL[-1]["end"] += END; total = t + END
print(f"total {total:.1f} s")
if total > MAXLEN: bad(f"video is {total:.1f} s; keep it under {MAXLEN} s")
json.dump({"lines": TL, "total": total}, open(os.path.join(OUT, "tl.json"), "w"), ensure_ascii=False)
json.dump([l["art"] for l in lines], open(os.path.join(OUT, "arts.json"), "w"), ensure_ascii=False)
json.dump({k: spec.get(k, "") for k in ("series", "ep", "note", "eq", "eqc")}, open(os.path.join(OUT, "pagemeta.json"), "w"), ensure_ascii=False)

FR = os.path.join(OUT, "frames"); shutil.rmtree(FR, ignore_errors=True)
r = subprocess.run(["node", os.path.join(HERE, "render.js"), os.path.join(OUT, "tl.json"), os.path.join(OUT, "arts.json"), os.path.join(OUT, "pagemeta.json"), FR])
if r.returncode == 2: bad("render check failed (see above)")
if r.returncode: sys.exit("render failed")
if os.environ.get("STILLS") or FAKE and os.environ.get("NO_VIDEO") == "1": sys.exit(0)

mix = None
if not FAKE:
    args, fc = [], []
    for i, s in enumerate(starts):
        args += ["-i", os.path.join(AUD, f"{i}.mp3")]; fc.append(f"[{i}]adelay={round(s * 1000)}:all=1[a{i}]")
    mix = os.path.join(OUT, "voice.wav")
    subprocess.run(["ffmpeg", "-y", "-v", "error", *args, "-filter_complex", ";".join(fc) + ";" + "".join(f"[a{i}]" for i in range(len(starts))) +
                    f"amix=inputs={len(starts)}:normalize=0,apad=whole_dur={total:.2f}[a]", "-map", "[a]", "-ar", "48000", "-ac", "2", mix], check=True)
    if os.environ.get("NO_BGM") != "1" and spec.get("music"):
        bgm = os.path.join(OUT, "bgm.webm")
        if subprocess.run(["node", os.path.join(HERE, "bgm.js"), ROOT, bgm, str(int(total + 4)), spec["music"]]).returncode == 0:
            m2 = os.path.join(OUT, "mix.wav")
            subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", mix, "-i", bgm, "-filter_complex",
                            f"[1:a]atrim=0.3:{total + .3:.2f},asetpts=N/SR/TB,aresample=48000,volume={spec.get('music_vol', 1.6)},afade=t=in:d=0.4,afade=t=out:st={total - 1.8:.2f}:d=1.8[m];"
                            f"[0:a][m]amix=inputs=2:normalize=0:duration=first[a]", "-map", "[a]", "-ar", "48000", "-ac", "2", m2], check=True)
            mix = m2
        else:
            print("::warning::music recording failed, video has voice only")
mp4 = os.path.join(OUT, "video.mp4")
aud = ["-i", mix, "-map", "0:v", "-map", "1:a", "-c:a", "aac", "-b:a", "160k", "-shortest"] if mix else []
subprocess.run(["ffmpeg", "-y", "-v", "error", "-framerate", "30", "-i", os.path.join(FR, "%05d.jpg"), *aud,
                "-c:v", "libx264", "-preset", "medium", "-crf", "20", "-pix_fmt", "yuv420p", "-r", "30", "-movflags", "+faststart", mp4], check=True)
caption = spec.get("caption", "").strip() + "\n\n" + spec.get("hashtags", "#電子學 #研究所 #BinBin小知識")
yt = {"title": spec.get("yt_title", "")[:95], "description": caption, "privacy": "public", "tags": spec.get("yt_tags", ["電子學", "研究所", "Microelectronics", "BinBin"])}
json.dump({"caption": caption, "yt": yt}, open(os.path.join(OUT, "meta.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("video", mp4, f"{dur(mp4):.1f} s")
