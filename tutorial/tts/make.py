"""Voices promo/tts/lines.json with edge-tts (one mp3 per line) into promo/tts/out/."""
import asyncio, json, os, edge_tts
D = os.path.dirname(os.path.abspath(__file__))
cfg = json.load(open(os.path.join(D, "lines.json"), encoding="utf-8"))
os.makedirs(os.path.join(D, "out"), exist_ok=True)
async def one(k, text):
    v, r = cfg["voice"], cfg.get("rate", "+0%")
    if isinstance(text, dict): v, r, text = text.get("v", v), text.get("r", r), text["t"]
    out = os.path.join(D, "out", k + ".mp3")
    for i in range(5):
        try:
            await edge_tts.Communicate(text, v, rate=r).save(out)
            if os.path.getsize(out) > 1000: return
        except Exception as e: print(k, "retry", e)
        await asyncio.sleep(5 * (i + 1))
    raise SystemExit("failed " + k)
async def main():
    for k, t in cfg["lines"].items(): await one(k, t); print("ok", k)
asyncio.run(main())
