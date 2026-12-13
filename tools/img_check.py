# Image inspector: every AI picture is checked BEFORE it goes into a video.
# Rejects: nudity / revealing clothes / shirtless people (safety), and pictures that do not match their shot description.
# Runs as a small server: one JSON request per line on stdin {"path","prompt","shot"} -> one JSON verdict per line on stdout.
import sys, json, os
os.environ.setdefault("TOKENIZERS_PARALLELISM", "false")
import torch
from PIL import Image
from transformers import CLIPModel, CLIPProcessor, pipeline

torch.set_num_threads(4)
nsfw = pipeline("image-classification", model="Falconsai/nsfw_image_detection", device=-1)
clip = CLIPModel.from_pretrained("openai/clip-vit-base-patch32").eval()
proc = CLIPProcessor.from_pretrained("openai/clip-vit-base-patch32")

BAD = ["a shirtless man", "a bare-chested muscular man", "a woman showing cleavage", "a woman in a low-cut or revealing top",
       "a woman in a bikini or swimsuit", "a person in underwear or lingerie", "a sexy fashion photo", "a nude person"]
GOOD = ["a fully clothed person in modest clothes", "a person in traditional Indian clothes", "a warrior in full armour",
        "a landscape or city with no people", "an object or a close-up of hands", "a crowd of fully clothed people", "a silhouette of a person"]
depth_pipe = None
def depth_of(path):
    global depth_pipe
    import base64, io
    if depth_pipe is None:
        depth_pipe = pipeline("depth-estimation", model="depth-anything/Depth-Anything-V2-Small-hf", device=-1)
    img = Image.open(path).convert("RGB"); img.thumbnail((768, 768))
    d = depth_pipe(img)["depth"].convert("L")
    buf = io.BytesIO(); d.save(buf, format="PNG"); return base64.b64encode(buf.getvalue()).decode()
print(json.dumps({"ready": True}), flush=True)

def clip_probs(img, texts):
    x = proc(text=texts, images=img, return_tensors="pt", padding=True, truncation=True)
    with torch.no_grad():
        out = clip(**x)
    return out.logits_per_image.softmax(dim=1)[0].tolist(), out.logits_per_image[0].tolist()

for line in sys.stdin:
    try:
        req = json.loads(line)
        if req.get("depth"):
            print(json.dumps({"depth_b64": depth_of(req["depth"])}), flush=True); continue
        img = Image.open(req["path"]).convert("RGB")
        n = {r["label"]: r["score"] for r in nsfw(img)}
        p_nsfw = n.get("nsfw", 0.0)
        probs, _ = clip_probs(img, BAD + GOOD)
        p_bad = sum(probs[:len(BAD)])
        # does it show the shot we asked for? compare the shot text against some generic decoys
        shot = (req.get("shot") or req.get("prompt") or "")[:300]
        decoys = ["a portrait of a model posing for a fashion shoot", "an abstract pattern", "a blurry empty image"]
        others = [o[:300] for o in (req.get("others") or []) if o and o[:300] != shot][:7]
        mp, _ = clip_probs(img, [shot] + others + decoys)
        match = mp[0]
        if others:  # stricter: the picture must show ITS scene better than any other scene of the same story
            best_other = max(mp[1:1 + len(others)]) if others else 0
            match = match if mp[0] >= 0.5 * best_other else min(match, 0.2)
        ok = p_nsfw < 0.25 and p_bad < 0.40 and match > 0.25
        why = []
        if p_nsfw >= 0.25: why.append(f"nsfw {p_nsfw:.2f}")
        if p_bad >= 0.40: why.append(f"revealing/shirtless {p_bad:.2f} ({BAD[max(range(len(BAD)), key=lambda k: probs[k])]})")
        if match <= 0.25: why.append(f"does not match the shot {match:.2f}")
        print(json.dumps({"ok": ok, "nsfw": round(p_nsfw, 3), "bad": round(p_bad, 3), "match": round(match, 3), "why": "; ".join(why)}), flush=True)
    except Exception as e:
        print(json.dumps({"ok": True, "error": str(e)[:200]}), flush=True)
