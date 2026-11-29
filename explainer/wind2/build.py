import json, subprocess, os
D = os.path.dirname(os.path.abspath(__file__)); A = os.path.join(D, "audio")
S = json.load(open(os.path.join(D, "script.json"))); Z = json.load(open(os.path.join(D, "zh.json")))
W = json.load(open(os.path.join(A, "words.json")))
LEAD, GAP, END = 0.6, 0.3, 4.2
def dur(p): return float(subprocess.check_output(["ffprobe","-v","error","-show_entries","format=duration","-of","csv=p=0",p]))
t = LEAD; lines = []; parts = []
os.makedirs(os.path.join(D, "tmp"), exist_ok=True)
def sil(n, s):
    p = os.path.join(D, "tmp", n + ".wav"); subprocess.run(["ffmpeg","-y","-v","error","-f","lavfi","-i","anullsrc=r=44100:cl=mono","-t",str(s),p], check=True); return p
parts.append(sil("lead", LEAD))
for i, l in enumerate(S["lines"]):
    d = dur(os.path.join(A, f"{i}.mp3"))
    toks = l["en"].split(); ws = W[i]; assert len(toks) == len(ws), (toks, ws)
    key = set(Z["key"][i])
    words = [{"w": tk, "t": t + w["t"], "k": tk.strip(".,?!'").replace("'s","") in key or tk.strip(".,?!") in key} for tk, w in zip(toks, ws)]
    lines.append({"start": t, "end": t + d + GAP, "en": words, "zh": Z["zh"][i], "who": l["who"], "scene": l["scene"]})
    p = os.path.join(D, "tmp", f"{i}.wav"); subprocess.run(["ffmpeg","-y","-v","error","-i",os.path.join(A,f"{i}.mp3"),"-ar","44100","-ac","1",p], check=True)
    parts.append(p); parts.append(sil(f"g{i}", GAP)); t += d + GAP
parts.append(sil("end", END)); total = t + END
open(os.path.join(D,"tmp","list.txt"),"w").write("".join(f"file '{p}'\n" for p in parts))
subprocess.run(["ffmpeg","-y","-v","error","-f","concat","-safe","0","-i",os.path.join(D,"tmp","list.txt"),"-ar","44100",os.path.join(D,"tmp","voice.wav")], check=True)
json.dump({"total": total, "lines": lines, "title": Z["title"], "titleZh": Z["titleZh"], "vocab": Z["vocab"], "hosts": Z["hosts"], "endStart": t}, open(os.path.join(D, "timeline.json"), "w"), ensure_ascii=False, indent=1)
print("total", round(total, 2))
