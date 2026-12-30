#!/usr/bin/env python3
"""BinBin IG series short (世界美食 / 台灣史): spec JSON -> voiced 1080x1920 mp4 + cover.jpg + meta.json.

  python tools/ig_series/build.py <spec.json> <outDir>

Env: FAKE_TTS=1 (no voice, estimated timing), STILLS=1,5.5 (only these seconds as JPGs + the cover), NO_BGM=1.
Exit 2 = the spec is bad. Format and rules: SPEC.md.
"""
import asyncio, json, os, re, shutil, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
spec_p, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
spec = json.load(open(spec_p, encoding="utf-8"))
FAKE = os.environ.get("FAKE_TTS") == "1"
STILLS = os.environ.get("STILLS")
SERIES = {
    "food": {"chip": "世界美食", "voice": "en-IE-EmilyNeural", "rate": "+2%", "music": "pzBossa",
             "outro": {"en": "Follow BinBin, and next time we fly somewhere new!", "zh": "追蹤 BinBin，下一集我們飛去另一個地方！", "art": "(t, L, H) => H.endCard(t)"}},
    "history": {"chip": "台灣史", "voice": "en-IE-ConnorNeural", "rate": "+0%", "music": "pzLofi",
                "outro": {"en": "A little Taiwan history every day. Follow BinBin, see you tomorrow!", "zh": "每天認識一點台灣史，追蹤 BinBin，明天見！", "art": "(t, L, H) => H.endCard(t)"}},
}
S = SERIES[spec["series"]]
lines = list(spec["lines"]) + [spec.get("outro", S["outro"])]
VOICE, RATE = spec.get("voice", S["voice"]), spec.get("rate", S["rate"])


def bad(msg):
    print("SPEC ERROR:", msg, file=sys.stderr); sys.exit(2)


if not 4 <= len(spec["lines"]) <= 14: bad("need 4-14 lines")
for i, l in enumerate(lines):
    for k in ("en", "zh", "art"):
        if not l.get(k): bad(f"line {i} has no {k}")
    if len(l["en"].replace("*", "")) > 150: bad(f"line {i}: English over 150 characters")
    if len(re.sub(r"<[^>]+>", "", l["zh"])) > 40: bad(f"line {i}: Chinese subtitle over 40 characters")
for k in ("cover", "caption", "id"):
    if not spec.get(k): bad(f"spec has no {k}")

AUD = os.path.join(OUT, "audio"); os.makedirs(AUD, exist_ok=True)


async def say(i, text):
    import edge_tts
    for a in range(6):
        try:
            audio = bytearray()
            async for ch in edge_tts.Communicate(text, VOICE, rate=RATE).stream():
                if ch["type"] == "audio": audio += ch["data"]
            if len(audio) > 500:
                open(os.path.join(AUD, f"{i}.mp3"), "wb").write(audio); return
        except Exception as e:
            print("retry", i, e)
        await asyncio.sleep(3 + a * 4)
    sys.exit(f"voice failed line {i}")


def dur(p): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p]))
def spoken(l): return l.get("say") or l["en"].replace("*", "")


if FAKE:
    D = [len(spoken(l).split()) * .36 + .3 for l in lines]
else:
    async def allv():
        for i, l in enumerate(lines): await say(i, spoken(l))
    asyncio.run(allv())
    # cut the silence edge-tts leaves before and after each line, so scenes follow each other quickly (CheChe 12/30)
    trim = "silenceremove=start_periods=1:start_threshold=-50dB:start_silence=0.05"
    for i in range(len(lines)):
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", os.path.join(AUD, f"{i}.mp3"), "-af", f"{trim},areverse,{trim},areverse",
                        "-ar", "48000", os.path.join(AUD, f"{i}.wav")], check=True)
    D = [dur(os.path.join(AUD, f"{i}.wav")) for i in range(len(lines))]

LEAD, GAP, END = .3, .15, 1.6
t, TL, starts = LEAD, [], []
for i, l in enumerate(lines):
    hold = float(l.get("hold", 0))  # extra silent seconds after the line (e.g. let the globe zoom finish)
    TL.append({"start": round(t, 3), "end": round(t + D[i] + GAP + hold, 3), "speak": round(D[i], 3), "cap": l["en"], "zh": l["zh"], "globe": "globeZoom" in l["art"]})
    starts.append(t); t += D[i] + GAP + hold
TL[0]["start"] = 0
TL[-1]["end"] += END; total = t + END
print(f"total {total:.1f} s")
if total > 89: bad(f"video is {total:.1f} s; keep it under 90 s")
json.dump({"lines": TL, "total": total}, open(os.path.join(OUT, "tl.json"), "w"), ensure_ascii=False)
json.dump([l["art"] for l in lines], open(os.path.join(OUT, "arts.json"), "w"), ensure_ascii=False)
json.dump(spec["cover"], open(os.path.join(OUT, "cover-spec.json"), "w"), ensure_ascii=False)

FR = os.path.join(OUT, "frames"); shutil.rmtree(FR, ignore_errors=True)
r = subprocess.run(["node", os.path.join(HERE, "render.js"), os.path.join(OUT, "tl.json"), os.path.join(OUT, "arts.json"), FR,
                    spec.get("chip", S["chip"]), os.path.join(OUT, "cover-spec.json"), os.path.join(OUT, "cover.jpg")])
if r.returncode == 2: bad("render check failed (see above)")
if r.returncode: sys.exit("render failed")
if STILLS: sys.exit(0)

args, fc = [], []
if FAKE:
    voice = os.path.join(OUT, "voice.wav")
    subprocess.run(["ffmpeg", "-y", "-v", "error", "-f", "lavfi", "-i", f"anullsrc=r=48000:cl=stereo", "-t", f"{total:.2f}", voice], check=True)
else:
    for i, s in enumerate(starts):
        args += ["-i", os.path.join(AUD, f"{i}.wav")]; fc.append(f"[{i}]adelay={round(s * 1000)}:all=1[a{i}]")
    voice = os.path.join(OUT, "voice.wav")
    subprocess.run(["ffmpeg", "-y", "-v", "error", *args, "-filter_complex", ";".join(fc) + ";" + "".join(f"[a{i}]" for i in range(len(starts))) +
                    f"amix=inputs={len(starts)}:normalize=0,apad=whole_dur={total:.2f}[a]", "-map", "[a]", "-ar", "48000", "-ac", "2", voice], check=True)
mix = voice
if os.environ.get("NO_BGM") != "1":
    bgm = os.path.join(OUT, "bgm.webm")
    if subprocess.run(["node", os.path.join(HERE, "bgm.js"), ROOT, bgm, str(int(total + 4)), spec.get("music", S["music"])]).returncode == 0:
        mix = os.path.join(OUT, "mix.wav")
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", voice, "-i", bgm, "-filter_complex",
                        f"[1:a]atrim=0.3:{total + .3:.2f},asetpts=N/SR/TB,aresample=48000,volume={spec.get('music_vol', 2.4)},afade=t=in:d=0.4,afade=t=out:st={total - 1.8:.2f}:d=1.8[m];"
                        f"[0:a][m]amix=inputs=2:normalize=0:duration=first[a]", "-map", "[a]", "-ar", "48000", "-ac", "2", mix], check=True)
    else:
        print("::warning::music recording failed, video has voice only")
mp4 = os.path.join(OUT, "video.mp4")
subprocess.run(["ffmpeg", "-y", "-v", "error", "-framerate", "30", "-i", os.path.join(FR, "%05d.jpg"), "-i", mix, "-map", "0:v", "-map", "1:a", "-shortest",
                "-c:v", "libx264", "-preset", "medium", "-crf", "21", "-pix_fmt", "yuv420p", "-r", "30", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", mp4], check=True)
def cap(src): return spec["caption"].strip() + f"\n\n🐶 每天學一點英文 👉 binbindaily.com/?src={src}\n\n" + spec.get("hashtags", "#BinBinDaily")
caption = cap("ig")
yt = {"title": (spec.get("yt_title") or spec["cover"]["title"].replace("*", ""))[:95], "description": cap("yt"), "privacy": "public",
      "tags": spec.get("yt_tags", ["台灣", "美食" if spec["series"] == "food" else "台灣史", "英文", "BinBin"])}
json.dump({"caption": caption, "captions": {"fb": cap("fb")}, "yt": yt}, open(os.path.join(OUT, "meta.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("video", mp4, f"{dur(mp4):.1f} s")
