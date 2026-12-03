"""Build assets/dict/ipa.json: phonetic spelling (音標) for every word of the in-app dictionary (assets/dict/en.json:
bases + inflected forms), so players can read how a word sounds when they cannot play audio (player idea 2026-12-03).

Source: tools/ipa/en_US.txt.gz (General American IPA, MIT, see tools/ipa/LICENSE.txt). The raw CMU-style IPA is tidied
into the textbook style Taiwanese/Asian learners know (close to KK): ɹ→r, dark ɫ→l, stressed ə→ʌ, unstressed ɝ→ɚ,
no stress mark on one-syllable words. Phrases ("ice cream") join the words' IPA when every word is known.

usage: python tools/make_ipa_index.py   (runs daily right after make_dict_index.py in the word-audio workflow)
Format: {"v":1,"n":count,"w":{word:"ˈwɔtɚ"}}  (no slashes; the app adds them)
"""
import gzip, json, os, re, unicodedata

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
NUC = re.compile(r"aɪ|aʊ|eɪ|oʊ|ɔɪ|[iɪɛæɑɔʊuəɝʌɚaeo]")
VOW = set("iɪɛæɑɔʊuəɝʌɚaeo")

def tidy(p):
    p = p.strip().strip("/").replace("ɹ", "r").replace("ɫ", "l").replace("ɡ", "g")
    out, stressed, seen_vowel = [], False, True
    for ch in p:
        if ch in "ˈˌ":
            stressed, seen_vowel = True, False
            out.append(ch); continue
        if ch in VOW:
            first = not seen_vowel
            if ch == "ə" and stressed and first: ch = "ʌ"
            elif ch == "ɝ" and not (stressed and first): ch = "ɚ"
            if first: seen_vowel = True
        out.append(ch)
    s = "".join(out)
    s = re.sub(r"ɚ(?=[iɪɛæɑɔʊuəʌaeo])", "ər", s)               # "er" before a vowel: ˈdɪfərəns, not ˈdɪfɚəns
    s = re.sub(r"ɚ([ˈˌ])(?=[iɪɛæɑɔʊuəʌaeo])", r"ə\1r", s)      # əˈraʊnd, not ɚˈaʊnd
    if len(NUC.findall(s.replace("ˈ", "").replace("ˌ", ""))) <= 1: s = s.replace("ˈ", "").replace("ˌ", "")
    elif "ˈ" not in s: s = s.replace("ˌ", "ˈ", 1)
    while s.count("ˈ") > 1: s = s.replace("ˈ", "ˌ", 1)       # one main stress per word: the last one (ˌɛndʒəˈnɪr, ˌnɪrˈbaɪ)
    return s

def bare(v): return v.replace("ˈ", "").replace("ˌ", "")
CLUSTER = [("nt", "nt"), ("nd", "nd"), ("ct", "kt"), ("pt", "pt")]

def first_stressed(v):   # primary stress on the first syllable?
    i = v.find("ˈ"); return i >= 0 and not NUC.search(v[:i].replace("ˌ", ""))

def pick(word, pos, vs):
    """CMU lists variants in no useful order (effect → ˈifɛkt first, county → ˈkaʊni). Score them instead."""
    if len(vs) == 1: return vs[0]
    def score(i, v):
        sc, b = -i * 0.1, bare(v)
        for spell, snd in CLUSTER:     # keep the t/d the spelling shows (no flapped ˈkaʊni, ˈsɛnɚ, ɚˈaʊn)
            if spell in word and snd not in b and any(snd in bare(o) for o in vs): sc -= 3
        if v.count("ˈ") > 1: sc -= 2   # ˈdʒɛnˈjuˌwaɪn, ˈfɪfˈtin
        if word[:1] == "e" and v.startswith("ˈi") and word[1:2] not in "aeiouy" and any(not o.startswith("ˈi") for o in vs): sc -= 4
        fs = [first_stressed(o) for o in vs]
        if any(fs) and not all(fs):    # noun/verb stress pairs: ˈɪnkris (n.) vs ɪnˈkris (v.)
            if pos.startswith("v"): sc += 0 if first_stressed(v) else 2
            elif pos in ("n.", "adj."): sc += 2 if first_stressed(v) else 0
        if b[-1:] in "sz" and any(bare(o)[:-1] == b[:-1] and bare(o)[-1:] in "sz" and o != v for o in vs):
            sc += 1 if (b[-1] == "z") == pos.startswith("v") else 0   # close, use, abuse: verb ends in z
        return sc
    return max(enumerate(vs), key=lambda t: score(*t))[1]

def load_src():
    m = {}
    with gzip.open(os.path.join(ROOT, "tools", "ipa", "en_US.txt.gz"), "rt", encoding="utf-8") as f:
        for line in f:
            w, _, p = line.rstrip("\n").partition("\t")
            w = w.lower()
            if w and p and w not in m: m[w] = [tidy(x) for x in p.split(",") if x.strip()]
    return m

def load_overrides():
    """tools/ipa/overrides.tsv: word<TAB>ipa (no slashes), hand-checked fixes and words the source lacks (Irish names, etc.)."""
    o = {}
    try:
        for line in open(os.path.join(ROOT, "tools", "ipa", "overrides.tsv"), encoding="utf-8"):
            if line.startswith("#") or "\t" not in line: continue
            w, ipa = line.rstrip("\n").split("\t")[:2]
            if w.strip() and ipa.strip(): o[w.strip().lower()] = ipa.strip().strip("/")
    except FileNotFoundError: pass
    return o

UK_US = [(r"isation$", "ization"), (r"isations$", "izations"), (r"ise$", "ize"), (r"ised$", "ized"), (r"ises$", "izes"), (r"ising$", "izing"),
         (r"yse$", "yze"), (r"ysed$", "yzed"), (r"our$", "or"), (r"ours$", "ors"), (r"oured$", "ored"), (r"ourable$", "orable"), (r"ourite$", "orite"),
         (r"tre$", "ter"), (r"tres$", "ters"), (r"bre$", "ber"), (r"llor$", "lor"), (r"llors$", "lors"), (r"lled$", "led"), (r"lling$", "ling"),
         (r"iser$", "izer"), (r"isers$", "izers"), (r"lment$", "llment"), (r"lments$", "llments"), (r"^scep", "skep"), (r"ae", "e"), (r"ageing$", "aging"), (r"enrol$", "enroll"), (r"efact$", "ifact"), (r"efacts$", "ifacts"), (r"ogue$", "og"), (r"ence$", "ense")]

def _direct(k, pos, src):
    if k in src: return pick(k, pos, src[k])
    for a, b in UK_US:                 # British spellings the US source lacks: councillor, organise, centre
        if re.search(a, k):
            u = re.sub(a, b, k)
            if u in src: return pick(u, pos, src[u])
    return ""

VEND = set("iɪɛæɑɔʊuəʌɚɝ")
def _plural(v):
    e = bare(v)[-1:]
    if e in "szʃʒ" or bare(v).endswith(("tʃ", "dʒ")): return v + "ɪz"
    return v + ("s" if e in "ptkfθ" else "z")

def _affix(k, pos, src):
    """inflected / derived forms the source lacks: availing, upskills, unviable, collaboratively"""
    for suf, add in (("ly", "li"), ("ing", "ɪŋ"), ("ness", "nəs"), ("ment", "mənt"), ("er", "ɚ"), ("ers", "ɚz")):
        if k.endswith(suf) and len(k) > len(suf) + 2:
            st = k[:-len(suf)]
            for c in (st, st + "e", st[:-1] if len(st) > 2 and st[-1] == st[-2] else None):
                v = c and _direct(c, "", src)
                if v: return ("" if "ˈ" in v or "ˌ" in v else "ˈ") + v + add
    if k.endswith("ed") and len(k) > 4:
        for c in (k[:-2], k[:-1]):
            v = _direct(c, "", src)
            if v:
                e = bare(v)[-1:]
                if e in "td" and "ˈ" not in v and "ˌ" not in v: v = "ˈ" + v
                return v + ("ɪd" if e in "td" else "t" if e in "pkfsʃθ" or bare(v).endswith("tʃ") else "d")
    if k.endswith("s") and len(k) > 3:
        for c in (k[:-1], k[:-2] if k.endswith("es") else None):
            v = c and (_direct(c, "", src) or _compound(c, src))
            if v: return _plural(v)
    for pre, ipa in (("un", "ˌʌn"), ("re", "ˌri"), ("non", "ˌnɑn")):
        if k.startswith(pre) and len(k) > len(pre) + 3:
            v = _direct(k[len(pre):], pos, src) or _affix(k[len(pre):], pos, src)
            if v: return ipa + ("" if "ˈ" in v else "ˈ") + v
    return ""

COMMON = set()   # filled in main(): the dictionary's own words, so heatwave = heat + wave but handscroll ≠ hands + croll
def _compound(k, src):
    """heatwave = heat + wave: first part keeps the main stress, the second gets the secondary one"""
    best = None
    for i in range(3, len(k) - 2):
        if k[:i] not in COMMON or k[i:] not in COMMON: continue
        a, b = _direct(k[:i], "", src), _direct(k[i:], "", src)
        if a and b and (best is None or min(i, len(k) - i) > best[0]): best = (min(i, len(k) - i), a, b)
    if not best: return ""
    a, b = best[1], best[2].replace("ˈ", "ˌ")
    if "ˈ" not in a: a = "ˈ" + a
    if "ˌ" not in b and len(NUC.findall(b)) >= 1: b = "ˌ" + b
    return a + b

def lookup(k, pos, src, guess=True):
    k = unicodedata.normalize("NFKD", k).encode("ascii", "ignore").decode() or k   # cafés → cafes
    v = _direct(k, pos, src)
    if v: return v
    if k.endswith("'s"):
        v = _direct(k[:-2], pos, src)
        if v: return _plural(v)
    if not guess or "'" in k: return ""   # names: only an exact entry (no Donegal = "dun" + "gal")
    return _affix(k, pos, src) or _compound(k, src)

def main():
    src, ovr = load_src(), load_overrides()
    d = json.load(open(os.path.join(ROOT, "assets", "dict", "en.json"), encoding="utf-8"))
    W, F = d.get("w", {}), d.get("f", {})
    words = set(W) | set(F)
    COMMON.update(k for k, a in W.items() if a[1] != "PN" and len(k) >= 3)
    try:   # saved-word bases from the review word lists too, if any
        for line in open(os.path.join(ROOT, "tools", "review-seen-words.tsv"), encoding="utf-8"):
            w = line.split("\t")[0].split("|")[0].strip().lower()
            if w: words.add(w)
    except Exception: pass
    out, miss = {}, 0
    for w in sorted(words):
        k = w.replace("’", "'")
        ent = W.get(k) or W.get(F.get(k, "")) or ["", ""]
        pos, guess = ent[0] or "", ent[1] != "PN"
        if k in ovr: out[w] = ovr[k]; continue
        if k.endswith("'s") and k[:-2] in ovr: out[w] = _plural(ovr[k[:-2]]); continue
        b = F.get(k)
        if b and b in ovr:
            o = ovr[b]
            if k in (b + "s", b + "es"): out[w] = _plural(o); continue
            if k in (b + "ing", b[:-1] + "ing"): out[w] = ("" if "ˈ" in o or "ˌ" in o else "ˈ") + o + "ɪŋ"; continue
            if k in (b + "d", b + "ed"):
                e = bare(o)[-1:]; out[w] = (("ˈ" + o) if e in "td" and "ˈ" not in o else o) + ("ɪd" if e in "td" else "t" if e in "pkfsʃθ" else "d"); continue
        v = lookup(k, pos, src, guess)
        if not v and "-" in k:
            j = k.replace("-", "")
            v = ovr.get(j) or (lookup(j, pos, src, guess) if j in src else "")
        if not v and guess:
            parts = [x for x in re.split(r"[ -]+", k) if x]
            if len(parts) > 1:
                ps = [ovr.get(x) or lookup(x, "", src, False) for x in parts]
                if all(ps): v = " ".join(ps)
        if v: out[w] = v
        else: miss += 1
    out.update({"the": "ðə", "a": "ə"})   # the common weak forms, as learner dictionaries print them
    path = os.path.join(ROOT, "assets", "dict", "ipa.json")
    json.dump({"v": 1, "n": len(out), "w": out}, open(path, "w", encoding="utf-8"), ensure_ascii=False, separators=(",", ":"))
    print(len(out), "words with IPA,", miss, "without (names etc.),", os.path.getsize(path) // 1024, "KB")

if __name__ == "__main__":
    main()
