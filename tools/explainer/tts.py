"""python tools/explainer/tts.py <dir>  — reads <dir>/script.json lines[].en, writes <dir>/audio/<i>.mp3 + <dir>/audio/words.json (word timings in seconds)."""
import asyncio, json, os, sys
import edge_tts
D = sys.argv[1]; S = json.load(open(os.path.join(D, "script.json")))
os.makedirs(os.path.join(D, "audio"), exist_ok=True)
async def one(i, text, voice):
    for attempt in range(4):
        try:
            c = edge_tts.Communicate(text, voice, rate=S.get("rate", "+0%"), boundary="WordBoundary")
            words, audio = [], bytearray()
            async for ch in c.stream():
                if ch["type"] == "audio": audio += ch["data"]
                elif ch["type"] == "WordBoundary":
                    words.append({"w": ch["text"], "t": ch["offset"] / 1e7, "d": ch["duration"] / 1e7})
            if audio and words:
                open(os.path.join(D, "audio", f"{i}.mp3"), "wb").write(audio); return words
        except Exception as e: print("retry", i, e)
        await asyncio.sleep(3)
    raise SystemExit(f"tts failed line {i}")
async def main():
    out = []
    for i, l in enumerate(S["lines"]): out.append(await one(i, l["en"], l.get("voice") or S.get("voice", "en-IE-EmilyNeural")))
    json.dump(out, open(os.path.join(D, "audio", "words.json"), "w"), ensure_ascii=False, indent=1)
asyncio.run(main())
