# Kids story video renderer (separate from the daily song automation).
#   python3 tools/kids_story.py content/ks01.json <clips_dir> <out.mp4>
# Voices: Microsoft Edge neural Hindi voices (per character pitch/rate), music + rain made here with numpy,
# 3D clips (Wan) played ping-pong with a slow camera push, Hindi subtitles drawn with Pillow (raqm shaping).
import sys, os, json, re, asyncio, subprocess, shutil, random, math
import numpy as np
from PIL import Image, ImageDraw, ImageFont

W, H, FPS, SR = 1080, 1920, 30, 44100
CFGF, CLIPS, OUT = sys.argv[1], sys.argv[2], sys.argv[3]
C = json.load(open(CFGF, encoding="utf8"))
BASE = os.path.splitext(os.path.basename(CFGF))[0]
WORK = os.path.abspath("ks_work"); os.makedirs(WORK, exist_ok=True)
FONT = "assets/fonts/Baloo2.ttf"
FAKE = os.environ.get("FAKE_TTS") == "1"

def run(cmd):
    r = subprocess.run(cmd, capture_output=True, text=True)
    if r.returncode != 0:
        print(" ".join(cmd)[:600]); print(r.stderr[-2500:]); raise SystemExit("ffmpeg failed")
    return r

def dur(f):
    return float(subprocess.run(["ffprobe", "-v", "error", "-show_entries", "format=duration", "-of", "csv=p=0", f], capture_output=True, text=True).stdout.strip())

def font(size, weight="ExtraBold"):
    f = ImageFont.truetype(FONT, size, layout_engine=ImageFont.Layout.RAQM)
    try: f.set_variation_by_name(weight)
    except Exception: pass
    return f

def noemoji(s):
    return re.sub(r"[\U0001F000-\U0001FAFF\u2600-\u27BF\uFE0F]", "", s).strip()

# ---------- 1) voices ----------
async def tts(text, v, out):
    import edge_tts
    for k in range(5):
        try:
            await edge_tts.Communicate(text, v["voice"], rate=f"{v['rate']:+d}%", pitch=f"{v['pitch']:+d}Hz").save(out); return
        except Exception as e:
            print("tts retry", k, e); await asyncio.sleep(2 + 3 * k)
    raise SystemExit("tts failed")

def make_voice(i, who, text):
    out = f"{WORK}/l{i:02d}.wav"
    if FAKE:
        d = 0.9 + 0.07 * len(text) / 2
        run(["ffmpeg", "-v", "error", "-y", "-f", "lavfi", "-i", f"sine=f={220+40*hash(who)%200}:d={d}", "-ar", str(SR), "-ac", "1", out])
    else:
        mp3 = out[:-4] + ".mp3"
        asyncio.run(tts(text, C["voices"][who], mp3))
        # trim edge-tts silence, gentle warmth
        run(["ffmpeg", "-v", "error", "-y", "-i", mp3, "-af", "silenceremove=start_periods=1:start_threshold=-45dB,areverse,silenceremove=start_periods=1:start_threshold=-45dB,areverse,highpass=f=70,acompressor=threshold=-18dB:ratio=2.5", "-ar", str(SR), "-ac", "1", out])
    return out

GAP, PAD0, PAD1 = 0.38, 0.55, 0.75
timeline, t, li = [], 0.0, 0
for si, sc in enumerate(C["story"]):
    start = t
    t += (1.6 if sc.get("title") else PAD0)
    lines = []
    for who, hi, ro in sc["lines"]:
        f = make_voice(li, who, hi); d = dur(f); li += 1
        lines.append(dict(who=who, hi=hi, ro=ro, f=f, a=t - start, d=d))
        t += d + GAP
    t += PAD1 + (3.2 if sc.get("end") else 0)
    timeline.append(dict(i=si, start=start, len=t - start, lines=lines, rain=bool(sc.get("rain")), title=bool(sc.get("title")), end=bool(sc.get("end"))))
TOTAL = t
print(f"story length {TOTAL:.1f}s, {li} voice lines")

# ---------- 2) audio: voice + music + rain ----------
N = int(TOTAL * SR) + SR
voice = np.zeros(N, np.float32)
for sc in timeline:
    for l in sc["lines"]:
        raw = subprocess.run(["ffmpeg", "-v", "error", "-i", l["f"], "-f", "f32le", "-ac", "1", "-ar", str(SR), "-"], capture_output=True).stdout
        x = np.frombuffer(raw, np.float32)
        s = int((sc["start"] + l["a"]) * SR); voice[s:s + len(x)] += x[:max(0, N - s)]

rng = np.random.default_rng(7)
def ks_pluck(freq, n, decay=0.996):
    p = max(2, int(SR / freq)); buf = rng.uniform(-1, 1, p).astype(np.float32); out = np.zeros(n, np.float32)
    for i in range(n):
        out[i] = buf[i % p]; buf[i % p] = decay * 0.5 * (buf[i % p] + buf[(i + 1) % p])
    return out
def note(m): return 440 * 2 ** ((m - 69) / 12)
BPM = 96; beat = 60 / BPM; bar = 4 * beat
chords = [[60, 64, 67], [55, 59, 62], [57, 60, 64], [53, 57, 60]]          # C G Am F
penta = [72, 74, 76, 79, 81, 84]
music = np.zeros(N, np.float32)
tt = np.arange(int(bar * SR)) / SR
nbars = int(TOTAL / bar) + 2
plucks = {}
for b in range(nbars):
    ch = chords[b % 4]; s0 = int(b * bar * SR)
    pad = sum(np.sin(2 * np.pi * note(m) * tt) for m in ch) / 3
    env = np.minimum(1, tt / 0.6) * np.minimum(1, (bar - tt) / 0.6)
    seg = (0.10 * pad * env + 0.16 * np.sin(2 * np.pi * note(ch[0] - 24) * tt) * np.exp(-((tt % (2 * beat)) * 3))).astype(np.float32)
    e = min(N, s0 + len(seg))
    if e > s0: music[s0:e] += seg[:e - s0]
    pos = 2
    for k in range(8):                       # eighth-note melody, simple random walk with rests
        if rng.random() < 0.3: continue
        pos = int(np.clip(pos + rng.integers(-1, 2), 0, len(penta) - 1)); m = penta[pos]
        if m not in plucks: plucks[m] = ks_pluck(note(m), int(0.9 * SR))
        s = s0 + int(k * beat / 2 * SR); x = plucks[m] * 0.22; e = min(N, s + len(x))
        if e > s: music[s:e] += x[:e - s]
    for k in range(8):                       # soft shaker on off-beats
        s = s0 + int((k + 0.5) * beat / 2 * SR); n = int(0.05 * SR)
        x = rng.normal(0, 1, n).astype(np.float32) * np.exp(-np.arange(n) / (0.012 * SR)) * 0.025
        x = np.diff(x, prepend=0); e = min(N, s + n)
        if e > s: music[s:e] += x[:e - s]
music /= max(1e-6, np.abs(music).max()); music *= 0.55
fade = int(1.5 * SR); music[:fade] *= np.linspace(0, 1, fade); music[int(TOTAL * SR) - fade:int(TOTAL * SR)] *= np.linspace(1, 0, fade); music[int(TOTAL * SR):] = 0

rain = np.zeros(N, np.float32)
for sc in timeline:
    if not sc["rain"]: continue
    s, n = int(sc["start"] * SR), int(sc["len"] * SR)
    x = rng.normal(0, 1, n).astype(np.float32); x = np.convolve(x, np.ones(6) / 6, "same")
    drops = (rng.random(n) < 0.0009).astype(np.float32) * rng.uniform(0.3, 1, n).astype(np.float32)
    x = 0.05 * x + 0.12 * np.convolve(drops, np.exp(-np.arange(300) / 40), "same")
    fl = min(int(0.8 * SR), n // 3); x[:fl] *= np.linspace(0, 1, fl); x[-fl:] *= np.linspace(1, 0, fl)
    rain[s:s + n] += x[:max(0, N - s)]

env = np.convolve(np.abs(voice), np.ones(int(0.25 * SR)) / int(0.25 * SR), "same")
duck = np.where(env > 0.01, 0.32, 1.0).astype(np.float32)
duck = np.convolve(duck, np.ones(int(0.3 * SR)) / int(0.3 * SR), "same")
mix = voice + music * duck * 0.55 + rain * (0.6 + 0.4 * duck)
mix = np.clip(mix, -1, 1)
stereo = np.stack([mix, mix], 1).astype(np.float32)
open(f"{WORK}/mix.f32", "wb").write(stereo.tobytes())
run(["ffmpeg", "-v", "error", "-y", "-f", "f32le", "-ar", str(SR), "-ac", "2", "-i", f"{WORK}/mix.f32", "-t", f"{TOTAL:.3f}",
     "-af", "loudnorm=I=-14:TP=-1.5:LRA=11", "-ar", str(SR), f"{WORK}/audio.wav"])

# ---------- 3) captions / cards (transparent PNGs) ----------
def wrap(draw, text, f, maxw):
    words, out, cur = text.split(" "), [], ""
    for w_ in words:
        cand = (cur + " " + w_).strip()
        if draw.textlength(cand, font=f) <= maxw or not cur: cur = cand
        else: out.append(cur); cur = w_
    if cur: out.append(cur)
    return out

def hexrgb(h): h = h.lstrip("#"); return tuple(int(h[i:i + 2], 16) for i in (0, 2, 4))

def caption_png(l, path):
    v = C["voices"][l["who"]]; img = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(img)
    fh, fr, fn = font(68), font(36, "Medium"), font(40)
    hi = wrap(d, l["hi"], fh, W - 160); ro = wrap(d, l["ro"], fr, W - 180)
    lh, rh = 86, 46; boxh = 60 + len(hi) * lh + len(ro) * rh + 30
    y0 = H - 330 - boxh
    d.rounded_rectangle([50, y0, W - 50, y0 + boxh], 38, fill=(10, 14, 40, 165))
    name = v["name"]; nw = d.textlength(name, font=fn) + 56
    d.rounded_rectangle([80, y0 - 34, 80 + nw, y0 + 32], 30, fill=hexrgb(v["color"]) + (255,))
    d.text((80 + 28, y0 - 34 + 6), name, font=fn, fill="white")
    y = y0 + 44
    for s in hi:
        x = (W - d.textlength(s, font=fh)) / 2
        d.text((x, y), s, font=fh, fill="white", stroke_width=4, stroke_fill=(20, 20, 50)); y += lh
    for s in ro:
        x = (W - d.textlength(s, font=fr)) / 2
        d.text((x, y), s, font=fr, fill=(255, 226, 140)); y += rh
    img.save(path)

def title_png(path):
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(img)
    a, b = C.get("storyTitle", [C["title"], ""])
    fa, fb, ft = font(110), font(80), font(38, "SemiBold")
    tag = "Kya Scene Hai? · बच्चों की कहानी"; tw = d.textlength(tag, font=ft)
    d.rounded_rectangle([(W - tw) / 2 - 30, 190, (W + tw) / 2 + 30, 250], 30, fill=(255, 138, 0, 235))
    d.text(((W - tw) / 2, 194), tag, font=ft, fill="white")
    for s, f_, y, col in [(a, fa, 290, (255, 255, 255)), (b, fb, 420, (255, 222, 89))]:
        x = (W - d.textlength(s, font=f_)) / 2
        d.text((x, y), s, font=f_, fill=col, stroke_width=8, stroke_fill=(40, 20, 90))
    img.save(path)

def moral_png(path):
    img = Image.new("RGBA", (W, H), (0, 0, 0, 0)); d = ImageDraw.Draw(img)
    s = noemoji(C.get("moral", "")); f_ = font(64); lines = wrap(d, s, f_, W - 200)
    hgt = 70 + 84 * len(lines); y0 = 300
    d.rounded_rectangle([70, y0, W - 70, y0 + hgt], 44, fill=(255, 196, 0, 240), outline=(255, 255, 255, 255), width=6)
    y = y0 + 32
    for ln in lines:
        d.text(((W - d.textlength(ln, font=f_)) / 2, y), ln, font=f_, fill=(70, 30, 0)); y += 84
    img.save(path)

# ---------- 4) one video file per scene ----------
os.makedirs(f"{WORK}/scenes", exist_ok=True)
def source_for(k):
    clip = os.path.join(CLIPS, f"{k}.mp4")
    if os.path.exists(clip) and os.path.getsize(clip) > 10000:
        pp = f"{WORK}/pp{k}.mp4"
        run(["ffmpeg", "-v", "error", "-y", "-i", clip, "-filter_complex", "[0:v]fps=30,split[a][b];[b]reverse[r];[a][r]concat=n=2:v=1:a=0[v]", "-map", "[v]", "-an", "-c:v", "libx264", "-preset", "veryfast", "-crf", "16", pp])
        return ["-stream_loop", "-1", "-i", pp]
    img = None
    for e in C["img"][k:k + 1]:
        if e.startswith("file:"): img = e[5:]
    if not img or not os.path.exists(img): raise SystemExit(f"no picture for scene {k}")
    return ["-loop", "1", "-framerate", "30", "-i", img]

parts = []
for sc in timeline:
    k, L = sc["i"], sc["len"]; ov = []
    ins = None
    for kk in [k, k - 1, k + 1, k - 2, k + 2]:      # a scene whose picture failed borrows its neighbour's
        if 0 <= kk < len(C["img"]):
            try: ins = source_for(kk); break
            except SystemExit: continue
    if ins is None: raise SystemExit(f"no picture near scene {k}")
    for j, l in enumerate(sc["lines"]):
        p = f"{WORK}/cap{k}_{j}.png"; caption_png(l, p); ov.append((p, l["a"], l["a"] + l["d"] + 0.25))
    if sc["title"]: p = f"{WORK}/title.png"; title_png(p); ov.append((p, 0.2, (sc["lines"][0]["a"] + sc["lines"][0]["d"] + 0.6) if sc["lines"] else 4))
    if sc["end"] and C.get("moral"): p = f"{WORK}/moral.png"; moral_png(p); ov.append((p, max(0, L - 6.5), L))
    args = ["ffmpeg", "-v", "error", "-y"] + ins
    for p, _, _ in ov: args += ["-loop", "1", "-framerate", "30", "-i", p]
    zf = 0.10 / max(1, L * FPS)
    chain = (f"[0:v]scale={int(W*1.12)}:{int(H*1.12)}:force_original_aspect_ratio=increase:flags=lanczos,crop={int(W*1.12)}:{int(H*1.12)},"
             f"zoompan=z='1.0+{zf:.6f}*on':d=1:x='iw/2-(iw/zoom/2)':y='ih/2-(ih/zoom/2)':s={W}x{H}:fps={FPS},"
             f"eq=saturation=1.08:contrast=1.03,vignette=PI/6,format=yuv420p[b0]")
    last = "b0"
    for n, (p, a, b) in enumerate(ov):
        chain += f";[{n+1}:v]format=rgba,fade=t=in:st={a:.2f}:d=0.18:alpha=1,fade=t=out:st={max(a, b-0.18):.2f}:d=0.18:alpha=1[o{n}];[{last}][o{n}]overlay=0:0:enable='between(t,{a:.2f},{b:.2f})'[b{n+1}]"
        last = f"b{n+1}"
    chain += f";[{last}]fade=t=in:st=0:d=0.35,fade=t=out:st={L-0.35:.2f}:d=0.35,format=yuv420p[v]"
    tmp, outp = f"{WORK}/scenes/s{k:02d}.tmp.mp4", f"{WORK}/scenes/s{k:02d}.mp4"
    run(args + ["-filter_complex", chain, "-map", "[v]", "-t", f"{L:.3f}", "-r", str(FPS), "-c:v", "libx264", "-preset", "veryfast", "-crf", "19", "-pix_fmt", "yuv420p", tmp])
    os.replace(tmp, outp); parts.append(outp); print(f"scene {k}: {L:.1f}s")

with open(f"{WORK}/list.txt", "w") as f:
    for p in parts: f.write(f"file '{p}'\n")
run(["ffmpeg", "-v", "error", "-y", "-f", "concat", "-safe", "0", "-i", f"{WORK}/list.txt", "-c", "copy", f"{WORK}/video.mp4"])
run(["ffmpeg", "-v", "error", "-y", "-i", f"{WORK}/video.mp4", "-i", f"{WORK}/audio.wav", "-map", "0:v", "-map", "1:a", "-c:v", "copy", "-c:a", "aac", "-b:a", "192k", "-shortest", "-movflags", "+faststart", OUT + ".tmp.mp4"])
os.replace(OUT + ".tmp.mp4", OUT)
print("done:", OUT, f"{dur(OUT):.1f}s")
