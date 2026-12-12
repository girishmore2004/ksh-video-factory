# Lyrics <-> singing sync: Whisper (on this GitHub server's CPU) hears the song, then each lyric word is matched to the heard word.
# usage: python align.py song.wav lines.json  -> prints {"matched": 0..1, "lines": [{"t": start, "w": [word starts]}]} or null
import sys, json, re, difflib, os
from faster_whisper import WhisperModel
wav, lf = sys.argv[1], sys.argv[2]
lines = json.load(open(lf))["lines"]
def norm(w):
    w = re.sub(r"[^ऀ-ॿ]", "", w).replace("़", "")
    return w.replace("ं", "न").replace("ँ", "न")
model = WhisperModel(os.environ.get("WHISPER", "medium"), device="cpu", compute_type="int8", cpu_threads=4)
segs, info = model.transcribe(wav, language="hi", word_timestamps=True, beam_size=5, vad_filter=False,
                              condition_on_previous_text=False, initial_prompt=" ".join(lines[:4]))
heard = [(norm(w.word), w.start) for s in segs for w in (s.words or []) if norm(w.word)]
print("heard:", " ".join(h for h, _ in heard), file=sys.stderr)
toks = [(li, norm(w)) for li, l in enumerate(lines) for w in l.split()]
n, m = len(toks), len(heard)
if n == 0 or m < 4: print("null"); sys.exit()
sim = lambda a, b: difflib.SequenceMatcher(None, a, b).ratio() if a and b else 0
G1, G2 = -0.25, -0.12  # skip lyric word / skip heard word
D = [[0.0] * (m + 1) for _ in range(n + 1)]; P = [[0] * (m + 1) for _ in range(n + 1)]
for i in range(1, n + 1): D[i][0] = D[i - 1][0] + G1; P[i][0] = 1
for j in range(1, m + 1): D[0][j] = D[0][j - 1] + G2; P[0][j] = 2
for i in range(1, n + 1):
    for j in range(1, m + 1):
        s = sim(toks[i - 1][1], heard[j - 1][0])
        best, p = D[i - 1][j - 1] + (s - 0.5) * 2, 0
        if D[i - 1][j] + G1 > best: best, p = D[i - 1][j] + G1, 1
        if D[i][j - 1] + G2 > best: best, p = D[i][j - 1] + G2, 2
        D[i][j], P[i][j] = best, p
t = [None] * n; i, j = n, m
while i > 0 and j > 0:
    if P[i][j] == 0:
        if sim(toks[i - 1][1], heard[j - 1][0]) >= 0.5: t[i - 1] = heard[j - 1][1]
        i -= 1; j -= 1
    elif P[i][j] == 1: i -= 1
    else: j -= 1
known = [k for k in range(n) if t[k] is not None]
matched = len(known) / n
print(f"matched {len(known)}/{n}", file=sys.stderr)
if matched < 0.3: print("null"); sys.exit()
# fill gaps by interpolation (0.35 s/word outside the known range), keep it increasing
for k in range(n):
    if t[k] is not None: continue
    a = max([q for q in known if q < k], default=None); b = min([q for q in known if q > k], default=None)
    if a is not None and b is not None: t[k] = t[a] + (t[b] - t[a]) * (k - a) / (b - a)
    elif a is not None: t[k] = t[a] + 0.35 * (k - a)
    else: t[k] = max(0, t[b] - 0.35 * (b - k))
for k in range(1, n): t[k] = max(t[k], t[k - 1] + 0.05)
out = []; k = 0
for li, l in enumerate(lines):
    w = [round(t[k + q], 3) for q in range(len(l.split()))]; k += len(w); out.append({"t": w[0] if w else (out[-1]["t"] + 2 if out else 0), "w": w})
print(json.dumps({"matched": round(matched, 3), "lines": out}))
