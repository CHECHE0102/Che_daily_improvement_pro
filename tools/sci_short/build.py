#!/usr/bin/env python3
"""BinBin 冷知識 flat-animation short: spec JSON -> voiced 1080x1920 mp4 + meta.json.

  python tools/sci_short/build.py <spec.json> <outDir>

Env:
  FAKE_TTS=1     no voice: word times are estimated (for quick still previews where edge-tts is blocked)
  STILLS=1,5.5   only render these seconds as JPGs into <outDir>/frames (checks still run on every 6th frame)
  NO_BGM=1       skip the game-music bed
Exit 2 = the spec is bad (scene throws, text does not fit, too long). Format and rules: SPEC.md.
"""
import asyncio, json, os, re, shutil, subprocess, sys

HERE = os.path.dirname(os.path.abspath(__file__))
ROOT = os.path.abspath(os.path.join(HERE, "..", ".."))
spec_p, OUT = sys.argv[1], sys.argv[2]
os.makedirs(OUT, exist_ok=True)
spec = json.load(open(spec_p, encoding="utf-8"))
FAKE = os.environ.get("FAKE_TTS") == "1"
STILLS = os.environ.get("STILLS")

OUTRO = {"en": "Learn a little English every day, on BinBin.", "zh": "每天學一點英文，就在 BinBin。",
         "key": ["binbin"], "art": "(t, L, H) => H.endCard(t)"}
lines = list(spec["lines"]) + [spec.get("outro", OUTRO)]
VOICE, RATE = spec.get("voice", "en-IE-EmilyNeural"), spec.get("rate", "+4%")


def bad(msg):
    print("SPEC ERROR:", msg, file=sys.stderr); sys.exit(2)


if not 4 <= len(spec["lines"]) <= 12: bad("need 4-12 lines")
for i, l in enumerate(lines):
    for k in ("en", "zh", "art"):
        if not l.get(k): bad(f"line {i} has no {k}")
    if len(l["en"].split()) > 16: bad(f"line {i} is over 16 words")

AUD = os.path.join(OUT, "audio"); os.makedirs(AUD, exist_ok=True)


async def say(i, text):
    import edge_tts
    for a in range(6):
        try:
            audio, words = bytearray(), []
            async for ch in edge_tts.Communicate(text, VOICE, rate=RATE, boundary="WordBoundary").stream():
                if ch["type"] == "audio": audio += ch["data"]
                elif ch["type"] == "WordBoundary": words.append({"w": ch["text"], "t": ch["offset"] / 1e7})
            if len(audio) > 500 and words:
                open(os.path.join(AUD, f"{i}.mp3"), "wb").write(audio); return words
        except Exception as e:
            print("retry", i, e)
        await asyncio.sleep(3 + a * 4)
    sys.exit(f"voice failed line {i}")


def dur(p): return float(subprocess.check_output(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", p]))
def norm(w): return re.sub(r"[^a-z0-9']", "", w.lower())


if FAKE:
    WB = [[{"w": w, "t": .1 + k * .36} for k, w in enumerate(l["en"].split())] for l in lines]
    D = [.1 + len(l["en"].split()) * .36 + .3 for l in lines]
else:
    async def allv(): return [await say(i, l["en"]) for i, l in enumerate(lines)]
    WB = asyncio.run(allv()); D = [dur(os.path.join(AUD, f"{i}.mp3")) for i in range(len(lines))]

LEAD, GAP, END = .5, .25, 1.6
t, TL, starts = LEAD, [], []
for i, l in enumerate(lines):
    toks, wb, j, words = l["en"].split(), WB[i], 0, []
    key = {norm(k) for k in l.get("key", [])}
    for tk in toks:
        q = next((k for k in range(j, min(j + 4, len(wb))) if norm(wb[k]["w"]) == norm(tk) or norm(tk).startswith(norm(wb[k]["w"]) or "#")), None)
        tt = wb[q]["t"] if q is not None else ((words[-1]["t"] - t + .25) if words else .05)
        if q is not None: j = q + 1
        words.append({"w": tk, "t": round(t + tt, 3), "k": norm(tk) in key})
    TL.append({"start": round(t, 3), "end": round(t + D[i] + GAP, 3), "words": words, "zh": l["zh"]})
    starts.append(t); t += D[i] + GAP
TL[-1]["end"] += END; total = t + END
print(f"total {total:.1f} s")
if total > 58.5: bad(f"video is {total:.1f} s; keep it under 58 s (shorter lines)")
json.dump({"lines": TL, "total": total}, open(os.path.join(OUT, "tl.json"), "w"), ensure_ascii=False)
json.dump([l["art"] for l in lines], open(os.path.join(OUT, "arts.json"), "w"), ensure_ascii=False)

FR = os.path.join(OUT, "frames"); shutil.rmtree(FR, ignore_errors=True)
r = subprocess.run(["node", os.path.join(HERE, "render.js"), os.path.join(OUT, "tl.json"), os.path.join(OUT, "arts.json"), FR, spec.get("chip", "英文冷知識")])
if r.returncode == 2: bad("render check failed (see above)")
if r.returncode: sys.exit("render failed")
if STILLS: sys.exit(0)

# voice track
args, fc = [], []
for i, s in enumerate(starts):
    args += ["-i", os.path.join(AUD, f"{i}.mp3")]; fc.append(f"[{i}]adelay={round(s * 1000)}:all=1[a{i}]")
voice = os.path.join(OUT, "voice.wav")
subprocess.run(["ffmpeg", "-y", "-v", "error", *args, "-filter_complex", ";".join(fc) + ";" + "".join(f"[a{i}]" for i in range(len(starts))) +
                f"amix=inputs={len(starts)}:normalize=0,apad=whole_dur={total:.2f}[a]", "-map", "[a]", "-ar", "48000", "-ac", "2", voice], check=True)
mix = voice
if os.environ.get("NO_BGM") != "1":
    bgm = os.path.join(OUT, "bgm.webm")
    if subprocess.run(["node", os.path.join(HERE, "bgm.js"), ROOT, bgm, str(int(total + 4)), spec.get("music", "town")]).returncode == 0:
        mix = os.path.join(OUT, "mix.wav")
        subprocess.run(["ffmpeg", "-y", "-v", "error", "-i", voice, "-i", bgm, "-filter_complex",
                        f"[1:a]atrim=0.3:{total + .3:.2f},asetpts=N/SR/TB,aresample=48000,volume={spec.get('music_vol', 3.0)},afade=t=in:d=0.4,afade=t=out:st={total - 1.8:.2f}:d=1.8[m];"
                        f"[0:a][m]amix=inputs=2:normalize=0:duration=first[a]", "-map", "[a]", "-ar", "48000", "-ac", "2", mix], check=True)
    else:
        print("::warning::music recording failed, video has voice only")
mp4 = os.path.join(OUT, "video.mp4")
subprocess.run(["ffmpeg", "-y", "-v", "error", "-framerate", "30", "-i", os.path.join(FR, "%05d.jpg"), "-i", mix, "-map", "0:v", "-map", "1:a", "-shortest",
                "-c:v", "libx264", "-preset", "medium", "-crf", "21", "-pix_fmt", "yuv420p", "-r", "30", "-c:a", "aac", "-b:a", "160k", "-movflags", "+faststart", mp4], check=True)
tags = spec.get("hashtags", "#LearnEnglish #英文 #英文學習 #冷知識 #BinBinDaily")
caption = spec["caption"].strip() + "\n\n每天學一點英文 👉 binbindaily.com 🐶\n\n" + tags
yt = {"title": spec["yt_title"][:95], "description": caption, "privacy": "public", "tags": spec.get("yt_tags", ["English", "learn English", "英文", "冷知識", "BinBin"])}
json.dump({"caption": caption, "yt": yt}, open(os.path.join(OUT, "meta.json"), "w", encoding="utf-8"), ensure_ascii=False, indent=1)
print("video", mp4, f"{dur(mp4):.1f} s")
