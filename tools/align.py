# Lyrics <-> singing sync.
# 1) separate the singer's voice from the music (Demucs, if available) so Whisper hears the words clearly
# 2) Whisper (on this server's CPU) writes down every sung word with its time
# 3) line-by-line matching: every lyric line the singer actually sang is shown in OUR clean spelling, at the moment it was sung;
#    lines the AI singer skipped are dropped; extra sung bits are shown only if they clearly are our words; mumbles are never shown
# usage: python align.py song.wav lines.json  -> prints JSON or null
import sys, json, re, difflib, os, subprocess, shutil
wav, lf = sys.argv[1], sys.argv[2]
lines = json.load(open(lf))["lines"]

def norm(w):
    w = re.sub(r"[^ऀ-ॿ]", "", w).replace("़", "")
    for a, b in (("ं", "न"), ("ँ", "न"), ("ॉ", "ो"), ("ॅ", "े")): w = w.replace(a, b)
    return w
sim = lambda a, b: difflib.SequenceMatcher(None, a, b).ratio() if a and b else 0

# ---- 1) vocals only ----
src = wav
try:
    out = "/tmp/sep"; shutil.rmtree(out, ignore_errors=True)
    subprocess.run([sys.executable, "-m", "demucs", "--two-stems=vocals", "-n", "htdemucs", "-o", out, wav], check=True, timeout=900,
                   stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL)
    v = os.path.join(out, "htdemucs", os.path.splitext(os.path.basename(wav))[0], "vocals.wav")
    if os.path.exists(v): src = v; print("vocals separated ✓", file=sys.stderr)
except Exception as e:
    print("demucs skipped:", e, file=sys.stderr)

# ---- 2) Whisper ----
from faster_whisper import WhisperModel
model = None
for name in (os.environ.get("WHISPER", "large-v3-turbo"), "medium"):
    try: model = WhisperModel(name, device="cpu", compute_type="int8", cpu_threads=4); print("whisper:", name, file=sys.stderr); break
    except Exception as e: print("whisper load failed", name, e, file=sys.stderr)
raw = []
# faster-whisper sometimes crashes on an empty segment while timing words -> retry with other settings / the full mix
for audio, vad, beam in ((src, False, 5), (src, True, 5), (wav, True, 1), (wav, False, 1)):
    got = []
    try:
        segs, info = model.transcribe(audio, language="hi", word_timestamps=True, beam_size=beam, vad_filter=vad,
                                      condition_on_previous_text=False, initial_prompt=" ".join(lines[:6]))
        for sg in segs:
            for w in (sg.words or []):
                if norm(w.word): got.append((w.word.strip(), w.start, w.end))
        raw = got; break
    except Exception as e:
        print(f"whisper pass failed ({'vocals' if audio == src else 'mix'}, vad={vad}): {str(e)[:120]}", file=sys.stderr)
        if len(got) > len(raw): raw = got
print("heard:", " ".join(r[0] for r in raw), file=sys.stderr)
if len(raw) < 4: print("null"); sys.exit()

# ---- 3) line-level alignment ----
H = [(norm(w), s, e, w) for w, s, e in raw]
LT = [[norm(w) for w in l.split() if norm(w)] for l in lines]
m = len(H)

def fit(li, j, k):
    """align lyric line li to heard words j..k-1 -> (score, matched, {lyric word idx: heard idx})"""
    A, B = LT[li], H[j:k]
    a, b = len(A), len(B)
    if not a or not b: return -9, 0, {}
    S = [[0.0] * (b + 1) for _ in range(a + 1)]; Pp = [[0] * (b + 1) for _ in range(a + 1)]
    for x in range(1, a + 1): S[x][0] = S[x - 1][0] - 0.3; Pp[x][0] = 1
    for y in range(1, b + 1): S[0][y] = S[0][y - 1] - 0.3; Pp[0][y] = 2
    for x in range(1, a + 1):
        for y in range(1, b + 1):
            r = sim(A[x - 1], B[y - 1][0]); v, q = S[x - 1][y - 1] + (r * 1.6 - 0.6 if r >= 0.5 else -0.5), 0
            if S[x - 1][y] - 0.3 > v: v, q = S[x - 1][y] - 0.3, 1
            if S[x][y - 1] - 0.3 > v: v, q = S[x][y - 1] - 0.3, 2
            S[x][y], Pp[x][y] = v, q
    mp = {}; x, y = a, b
    while x > 0 and y > 0:
        if Pp[x][y] == 0:
            if sim(A[x - 1], B[y - 1][0]) >= 0.5: mp[x - 1] = j + y - 1
            x -= 1; y -= 1
        elif Pp[x][y] == 1: x -= 1
        else: y -= 1
    return S[a][b], len(mp), mp

def good(li, mt): return mt >= max(2, round(0.45 * len(LT[li]))) if len(LT[li]) > 2 else mt >= len(LT[li])

n = len(lines); NEG = -1e9
dp = [[NEG] * (m + 1) for _ in range(n + 1)]; bk = [[None] * (m + 1) for _ in range(n + 1)]
dp[0][0] = 0.0
for i in range(n + 1):
    for j in range(m + 1):
        v = dp[i][j]
        if v == NEG: continue
        if i < n and v - 0.25 > dp[i + 1][j]: dp[i + 1][j] = v - 0.25; bk[i + 1][j] = ("skipL", i, j)
        if j < m and v - 0.35 > dp[i][j + 1]: dp[i][j + 1] = v - 0.35; bk[i][j + 1] = ("skipH", i, j)
        if i < n and j < m:
            la = len(LT[i])
            for k in range(j + max(1, la - 3), min(m, j + la + 4) + 1):
                sc, mt, mp = fit(i, j, k)
                if not good(i, mt): continue
                if v + sc + 0.6 > dp[i + 1][k]: dp[i + 1][k] = v + sc + 0.6; bk[i + 1][k] = ("M", i, j, mp)

seq, used = [], [False] * m
i, j = n, m
while i > 0 or j > 0:
    b = bk[i][j]
    if b is None: break
    if b[0] == "M":
        _, li, j0, mp = b; seq.append((li, mp))
        for q in range(j0, j): used[q] = True
        i, j = li, j0
    elif b[0] == "skipL": i = b[1]
    else: i, j = b[1], b[2]
seq.reverse()

def times(li, mp):
    A = LT[li]; words = lines[li].split(); ks = sorted(mp)
    tt = [None] * len(A)
    for x in ks: tt[x] = H[mp[x]][1]
    for x in range(len(A)):
        if tt[x] is not None: continue
        a = max([q for q in ks if q < x], default=None); b = min([q for q in ks if q > x], default=None)
        if a is not None and b is not None: tt[x] = tt[a] + (tt[b] - tt[a]) * (x - a) / (b - a)
        elif a is not None: tt[x] = tt[a] + 0.3 * (x - a)
        else: tt[x] = max(0.0, tt[b] - 0.3 * (b - x))
    for x in range(1, len(tt)): tt[x] = max(tt[x], tt[x - 1] + 0.05)
    # one time per DISPLAYED word (punctuation-only tokens share the previous time)
    out, c = [], 0
    for w in words:
        if norm(w): out.append(round(tt[min(c, len(tt) - 1)], 3)); c += 1
        else: out.append(round(out[-1] if out else tt[0], 3))
    return out

out = [{"text": lines[li], "t": times(li, mp)[0], "w": times(li, mp), "li": li} for li, mp in seq]

# extra sung parts our DP did not explain (e.g. the singer repeated the chorus once more)
runs, cur = [], []
for q in range(m):
    if not used[q]: cur.append(q)
    elif cur: runs.append(cur); cur = []
if cur: runs.append(cur)
vocab = {x for l in LT for x in l}
for r in runs:
    if len(r) < 3: continue
    j0, j1 = r[0], r[-1] + 1
    best = None
    for li in range(n):
        la = len(LT[li])
        for a in range(j0, j1):
            for k in range(a + max(1, la - 2), min(j1, a + la + 3) + 1):
                sc, mt, mp = fit(li, a, k)
                if good(li, mt) and (best is None or sc > best[0]): best = (sc, li, mp)
    if best: out.append({"text": lines[best[1]], "t": times(best[1], best[2])[0], "w": times(best[1], best[2]), "li": best[1]}); continue
    sn = [max(vocab, key=lambda v: sim(H[q][0], v)) for q in r]
    ok = [sim(H[q][0], v) >= 0.75 for q, v in zip(r, sn)]
    if sum(ok) >= 0.7 * len(r):  # clearly our words, just in another order -> show them in our spelling
        disp = {norm(w): re.sub(r"[,।!?…\.—–\-\"']+$", "", w) for l in lines for w in l.split()}
        out.append({"text": " ".join(disp.get(v, v) for v in sn), "t": round(H[r[0]][1], 3), "w": [round(H[q][1], 3) for q in r],
                    "li": max(range(n), key=lambda q: sim(" ".join(sn), " ".join(LT[q])))})

out.sort(key=lambda o: o["t"])
clean = []
for o in out:  # no overlaps: a line that starts too early (its first words were skipped by the singer) is squeezed to start after the previous one
    if clean:
        pe = clean[-1]["w"][-1] + 0.12
        if o["w"][-1] <= pe: continue
        o["w"] = [round(max(x, pe + 0.08 * q), 3) for q, x in enumerate(o["w"])]
        for q in range(1, len(o["w"])): o["w"][q] = max(o["w"][q], o["w"][q - 1] + 0.05)
        o["t"] = o["w"][0]
    clean.append(o)
cov = sum(1 for u in used if u) / max(1, m)
print(f"lines shown {len(clean)} (lyric lines matched {len(seq)}/{n}, sung words explained {cov:.0%})", file=sys.stderr)
print("matched", f"{len(seq)}/{n}", file=sys.stderr)
print(json.dumps({"mode": "heard", "matched": round(len(seq) / max(1, n), 3), "lines": clean}, ensure_ascii=False))
