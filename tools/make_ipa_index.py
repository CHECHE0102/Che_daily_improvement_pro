"""Build assets/dict/ipa.json: phonetic spelling (音標) for every word of the in-app dictionary (assets/dict/en.json:
bases + inflected forms), so players can read how a word sounds when they cannot play audio (player idea 2026-12-03).

Source: tools/ipa/en_US.txt.gz (General American IPA, MIT, see tools/ipa/LICENSE.txt). The raw CMU-style IPA is tidied
into the textbook style Taiwanese/Asian learners know (close to KK): ɹ→r, dark ɫ→l, stressed ə→ʌ, unstressed ɝ→ɚ,
no stress mark on one-syllable words. Phrases ("ice cream") join the words' IPA when every word is known.

usage: python tools/make_ipa_index.py   (runs daily right after make_dict_index.py in the word-audio workflow)
Format: {"v":1,"n":count,"w":{word:"ˈwɔtɚ"}}  (no slashes; the app adds them)
"""
import gzip, json, os, re

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NUC = re.compile(r"aɪ|aʊ|eɪ|oʊ|ɔɪ|[iɪɛæɑɔʊuəɝʌɚaeo]")
VOW = set("iɪɛæɑɔʊuəɝʌɚaeo")

def tidy(p):
    p = p.strip().strip("/").replace("ɹ", "r").replace("ɫ", "l").replace("ɡ", "g")
    out, stressed, seen_vowel = [], False, True
    for ch in p:
        if ch in "ˈˌ":
            stressed, seen_vowel = ch == "ˈ" or ch == "ˌ", False
            out.append(ch); continue
        if ch in VOW:
            first = not seen_vowel
            if ch == "ə" and stressed and first and (out and out[-1] not in "aeoɔ"): ch = "ʌ"
            elif ch == "ɝ" and not (stressed and first): ch = "ɚ"
            if first: seen_vowel = True
            if not first or not stressed: pass
        out.append(ch)
    s = "".join(out)
    if len(NUC.findall(s.replace("ˈ", "").replace("ˌ", ""))) <= 1: s = s.replace("ˈ", "").replace("ˌ", "")
    return s

def load_src():
    m = {}
    with gzip.open(os.path.join(ROOT, "tools", "ipa", "en_US.txt.gz"), "rt", encoding="utf-8") as f:
        for line in f:
            w, _, p = line.rstrip("\n").partition("\t")
            if w and p and w not in m: m[w.lower()] = tidy(p.split(",")[0])
    m.update({"the": "ðə", "a": "ə"})   # the common weak forms, as learner dictionaries print them
    return m

def main():
    src = load_src()
    d = json.load(open(os.path.join(ROOT, "assets", "dict", "en.json"), encoding="utf-8"))
    words = set(d.get("w", {})) | set(d.get("f", {}))
    try:   # saved-word bases from the review word lists too, if any
        for line in open(os.path.join(ROOT, "tools", "review-seen-words.tsv"), encoding="utf-8"):
            w = line.split("\t")[0].split("|")[0].strip().lower()
            if w: words.add(w)
    except Exception: pass
    out, miss = {}, 0
    for w in sorted(words):
        k = w.replace("’", "'")
        if k in src: out[w] = src[k]; continue
        parts = [x for x in re.split(r"[ -]+", k) if x]
        if len(parts) > 1 and all(x in src for x in parts): out[w] = " ".join(src[x] for x in parts); continue
        miss += 1
    path = os.path.join(ROOT, "assets", "dict", "ipa.json")
    json.dump({"v": 1, "n": len(out), "w": out}, open(path, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print(len(out), "words with IPA,", miss, "without (names etc.),", os.path.getsize(path) // 1024, "KB")

if __name__ == "__main__":
    main()
