"""Voices tutorial/tts/lines.json with edge-tts (one mp3 per line) into tutorial/tts/out/.
Lines already voiced with the same text/voice are skipped (out/_done.json), and a line that keeps
failing is left for the next push instead of failing the whole run (zh-TW-YunJheNeural is flaky)."""
import asyncio, json, os, edge_tts
D = os.path.dirname(os.path.abspath(__file__))
cfg = json.load(open(os.path.join(D, "lines.json"), encoding="utf-8"))
os.makedirs(os.path.join(D, "out"), exist_ok=True)
DONE_F = os.path.join(D, "out", "_done.json")
done = json.load(open(DONE_F)) if os.path.exists(DONE_F) else {}
async def one(k, text):
    v, r = cfg["voice"], cfg.get("rate", "+0%")
    if isinstance(text, dict): v, r, text = text.get("v", v), text.get("r", r), text["t"]
    sig = f"{v}|{r}|{text}"
    out = os.path.join(D, "out", k + ".mp3")
    if done.get(k) == sig and os.path.exists(out): return True
    for i in range(2):
        try:
            await asyncio.wait_for(edge_tts.Communicate(text, v, rate=r).save(out), 25)
            if os.path.getsize(out) > 1000: done[k] = sig; json.dump(done, open(DONE_F, "w"), ensure_ascii=False, indent=0); return True
        except BaseException as e: print(k, "retry", type(e).__name__, str(e)[:80], flush=True)
        await asyncio.sleep(3)
    return False
async def main():
    bad = [k for k, t in cfg["lines"].items() if not await one(k, t)]
    json.dump(done, open(DONE_F, "w"), ensure_ascii=False, indent=0)
    print("FAILED (push again to retry):", bad) if bad else print("all ok")
asyncio.run(main())
