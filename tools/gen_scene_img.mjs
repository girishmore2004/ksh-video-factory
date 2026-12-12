// One HQ scene image per job (each GitHub runner = fresh IP = fresh free ZeroGPU quota): Z-Image-Turbo on Hugging Face, then safety/match check.
import { Client } from "@gradio/client";
import fs from "fs"; import { spawnSync } from "child_process";
const [file, kStr] = process.argv.slice(2), k = +kStr;
const c = JSON.parse(fs.readFileSync("content/" + file, "utf8")), item = (c.img || [])[k];
if (!item) { console.log("no image", k); process.exit(0); }
const shot = item.slice(item.indexOf(":") + 1);
const fem = /\b(queen|woman|girl|lady|mother|wife|princess|rani|she|her)\b/i.test(shot);
const prompt = `Cinematic historical film still, ${c.eraLook || "India"}. ${shot}. ${c.hero && !/king|queen|cliff|fort in|dawn over|cannon/i.test(shot.slice(0, 40)) ? "" : ""}Realistic faces and natural proportions, everyone fully clothed in era-correct attire${fem ? ", women in high-neck long-sleeve garments with dupatta over head and shoulders" : ""}, 35mm film look, dramatic lighting, highly detailed, no text, no watermark`;
fs.mkdirSync("imgout", { recursive: true });
for (const sp of ["Tongyi-MAI/Z-Image-Turbo", "mrfakename/Z-Image-Turbo"]) {
  for (let t = 0; t < 2; t++) {
    try {
      const cl = await Client.connect(sp);
      const r = await cl.predict("/generate", { prompt, resolution: "1152x2048 ( 9:16 )", seed: Math.floor(Math.random() * 1e9), steps: 9, shift: 3, random_seed: true, gallery_images: [] });
      const urls = [...JSON.stringify(r.data).matchAll(/"url":"([^"]+)"/g)].map(m => m[1]); const url = urls[urls.length - 1];
      if (!url) throw new Error("no image in result");
      const b = Buffer.from(await (await fetch(url)).arrayBuffer()); const out = `imgout/${k}.jpg`; fs.writeFileSync(out, b);
      const v = spawnSync("python3", ["-c", `
import json,sys
sys.argv=['x']
exec(open('tools/img_check.py').read().split('print(json.dumps({"ready": True}), flush=True)')[0])
import io
req={"path":"${out}","shot":${JSON.stringify(JSON.stringify(shot.slice(0, 280)))}}
img=Image.open(req["path"]).convert("RGB")
n={r["label"]:r["score"] for r in nsfw(img)}
probs,_=clip_probs(img,BAD+GOOD); pb=sum(probs[:len(BAD)])
mp,_=clip_probs(img,[req["shot"],"a portrait of a model posing for a fashion shoot","an abstract pattern","a blurry empty image"])
print(json.dumps({"nsfw":n.get("nsfw",0),"bad":pb,"match":mp[0]}))`], { encoding: "utf8" });
      const j = JSON.parse((v.stdout || "{}").trim().split("\n").pop() || "{}");
      console.log(`image ${k} from ${sp}: nsfw ${(j.nsfw ?? -1).toFixed?.(2)} bad ${(j.bad ?? -1).toFixed?.(2)} match ${(j.match ?? -1).toFixed?.(2)}`);
      if (j.nsfw < 0.25 && j.bad < 0.4 && j.match > 0.25) { console.log("✓ accepted"); process.exit(0); }
      fs.unlinkSync(out); console.log("✗ rejected, retry");
    } catch (e) { console.log(`${sp} try ${t + 1}: ${String(e.message || e).slice(0, 160)}`); }
  }
}
console.log("no HQ image for scene", k); process.exit(0);
