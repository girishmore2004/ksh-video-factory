# Lyrics <-> singing sync.
# 1) separate the singer's voice from the music (Demucs, if available) so Whisper hears the words clearly
# 2) Whisper (on this server's CPU) writes down every sung word with its time
# 3a) if the singer sang (almost) our exact lyrics -> our lyric lines, each word at its sung time        (mode "lyrics")
# 3b) otherwise -> show EXACTLY what was sung, when it was sung, spelled like our lyrics where possible  (mode "heard")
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
segs, info = model.transcribe(src, language="hi", word_timestamps=True, beam_size=5, vad_filter=False,
                              condition_on_previous_text=False, initial_prompt=" ".join(lines[:6]))
raw = [(w.word.strip(), w.start, w.end) for s in segs for w in (s.words or []) if norm(w.word)]
print("heard:", " ".join(r[0] for r in raw), file=sys.stderr)
if len(raw) < 4: print("null"); sys.exit()

# ---- 3a) does it follow our lyrics? (global alignment) ----
toks = [(li, norm(w)) for li, l in enumerate(lines) for w in l.split()]
heard = [(norm(w), s) for w, s, e in raw]
n, m = len(toks), len(heard)
G1, G2 = -0.25, -0.12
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

if matched >= 0.85:
    for k in range(n):
        if t[k] is not None: continue
        a = max([q for q in known if q < k], default=None); b = min([q for q in known if q > k], default=None)
        if a is not None and b is not None: t[k] = t[a] + (t[b] - t[a]) * (k - a) / (b - a)
        elif a is not None: t[k] = t[a] + 0.35 * (k - a)
        else: t[k] = max(0, t[b] - 0.35 * (b - k))
    for k in range(1, n): t[k] = max(t[k], t[k - 1] + 0.05)
    out = []; k = 0
    for li, l in enumerate(lines):
        w = [round(t[k + q], 3) for q in range(len(l.split()))]; k += len(w)
        out.append({"t": w[0] if w else (out[-1]["t"] + 2 if out else 0), "w": w})
    print(json.dumps({"mode": "lyrics", "matched": round(matched, 3), "lines": out})); sys.exit()

# ---- 3b) show what was actually sung ----
vocab = {}
for l in lines:
    for w in l.split():
        c = re.sub(r"[,।!?…\.—–\-\"']+$", "", w)
        if norm(c): vocab.setdefault(norm(c), c)
def snap(w):
    nw = norm(w); best, bv = None, 0
    for k, v in vocab.items():
        r = sim(nw, k)
        if r > bv: best, bv = v, r
    return best if bv >= 0.6 else re.sub(r"[^ऀ-ॿ।?!,]", "", w)
words = [(snap(w), s, e) for w, s, e in raw]
groups, cur = [], []
for k, (w, s, e) in enumerate(words):
    if cur and (s - cur[-1][2] > 0.55 or len(cur) >= 6): groups.append(cur); cur = []
    cur.append((w, s, e))
if cur: groups.append(cur)
out = []
for g in groups:
    text = " ".join(x[0] for x in g)
    li = max(range(len(lines)), key=lambda q: sim(norm(text), norm(lines[q])))
    ws = [round(x[1], 3) for x in g]
    L = lines[li].split()
    if sim(norm(text), norm(lines[li])) >= 0.62 and abs(len(L) - len(g)) <= 2:
        # clearly this lyric line, just misheard -> show our clean words, spread over the sung time
        a0, a1 = g[0][1], g[-1][1] if len(g) > 1 else g[0][2]
        text = lines[li]; ws = [round(a0 + (a1 - a0) * q / max(1, len(L) - 1), 3) for q in range(len(L))]
    out.append({"text": text, "t": ws[0], "w": ws, "li": li})
print(json.dumps({"mode": "heard", "matched": round(matched, 3), "lines": out}))
