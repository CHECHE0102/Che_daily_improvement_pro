# voices flatshort/tts/lines.json with word timings -> flatshort/tts/out/<i>.mp3 + words.json
import asyncio, json, os, edge_tts
D = os.path.dirname(os.path.abspath(__file__)); OUT = os.path.join(D, "out"); os.makedirs(OUT, exist_ok=True)
cfg = json.load(open(os.path.join(D, "lines.json"), encoding="utf-8"))
async def one(i, text):
    for a in range(6):
        try:
            audio, words = bytearray(), []
            async for ch in edge_tts.Communicate(text, cfg["voice"], rate=cfg["rate"], boundary="WordBoundary").stream():
                if ch["type"] == "audio": audio += ch["data"]
                elif ch["type"] == "WordBoundary": words.append({"w": ch["text"], "t": ch["offset"] / 1e7, "d": ch["duration"] / 1e7})
            if len(audio) > 500 and words:
                open(os.path.join(OUT, f"{i}.mp3"), "wb").write(audio); return words
        except Exception as e: print("retry", i, e)
        await asyncio.sleep(3 + a * 4)
    raise SystemExit(f"failed {i}")
async def main():
    W = [await one(i, t) for i, t in enumerate(cfg["lines"])]
    json.dump(W, open(os.path.join(OUT, "words.json"), "w"), ensure_ascii=False, indent=0)
asyncio.run(main())
