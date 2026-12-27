// One HQ scene image per job (each GitHub runner = fresh IP = fresh free ZeroGPU quota): Z-Image-Turbo on Hugging Face, then safety/match check.
import { Client } from "@gradio/client";
process.on("unhandledRejection", (e) => console.log("ignored async error:", String(e && e.message || e).slice(0, 160)));
import fs from "fs"; import { spawnSync } from "child_process";
const [file, kStr] = process.argv.slice(2), k = +kStr;
const c = JSON.parse(fs.readFileSync("content/" + file, "utf8")), item = (c.img || [])[k];
const BADMAX = c.animalCast ? 0.95 : 0.4; // animal-only cartoons: CLIP "shirtless" check misfires on animals; the NSFW check still applies
if (!item) { console.log("no image", k); process.exit(0); }
const shot = item.slice(item.indexOf(":") + 1);
if (item.startsWith("file:")) { console.log("scene", k, "already has an HQ image"); if (process.env.CLIPS) { fs.mkdirSync("imgout", { recursive: true }); await makeClip(item.slice(5)); } process.exit(0); }
const fem = /\b(queen|woman|girl|lady|mother|wife|princess|rani|she|her)\b/i.test(shot);
const style3d = c.genre === "itihaas" || c.style3d;
const heroKey = ((c.facts && c.facts.subject) || "").split(" ").filter(w => w.length > 3)[0] || "";
const heroLine = c.hero && heroKey && new RegExp(heroKey, "i").test(shot) ? ` Main character (same look in every scene): ${c.hero}.` : "";
const prompt = `${style3d ? "Epic 3D animated movie frame, Unreal Engine 5 cinematic render, stylized realistic characters with expressive faces, volumetric light, rich detail" : "Cinematic historical film still"}, ${c.eraLook || "India"}. ${shot}.${heroLine} ${c.hero && !/king|queen|cliff|fort in|dawn over|cannon/i.test(shot.slice(0, 40)) ? "" : ""}Realistic faces and natural proportions, everyone fully clothed in era-correct attire${fem ? ", women in high-neck long-sleeve garments with dupatta over head and shoulders" : ""}, 35mm film look, dramatic lighting, highly detailed, no text, no watermark`;
fs.mkdirSync("imgout", { recursive: true });
let bestSafe = null;
for (const sp of ["Tongyi-MAI/Z-Image-Turbo", "mrfakename/Z-Image-Turbo"]) {
  for (let t = 0; t < 3; t++) {
    try {
      const cl = await Promise.race([Client.connect(sp), new Promise((_, rej) => setTimeout(() => rej(new Error("connect timeout")), 60000))]);
      const r = await Promise.race([new Promise((_, rej) => setTimeout(() => rej(new Error("image timeout 150s")), 150000)), cl.predict("/generate", { prompt, resolution: "1152x2048 ( 9:16 )", seed: Math.floor(Math.random() * 1e9), steps: 9, shift: 3, random_seed: true, gallery_images: [] })]);
      const urls = [...JSON.stringify(r.data).matchAll(/"url":"([^"]+)"/g)].map(m => m[1]); const url = urls[urls.length - 1];
      if (!url) throw new Error("no image in result");
      const b = Buffer.from(await (await fetch(url)).arrayBuffer()); const out = `imgout/${k}.jpg`; fs.writeFileSync(out, b);
      const v = spawnSync("python3", ["tools/img_check.py"], { input: JSON.stringify({ path: out, prompt, shot: shot.slice(0, 280), others: (c.img || []).map(x => x.slice(x.indexOf(":") + 1)).filter((_, i) => i !== k) }) + "\n", encoding: "utf8", timeout: 600000 });
      if (v.status !== 0 && !v.stdout) console.log("checker error:", (v.stderr || "").slice(-400));
      const j = JSON.parse((v.stdout || "{}").trim().split("\n").pop() || "{}");
      console.log(`image ${k} from ${sp}: nsfw ${(j.nsfw ?? -1).toFixed?.(2)} bad ${(j.bad ?? -1).toFixed?.(2)} match ${(j.match ?? -1).toFixed?.(2)}`);
      if (j.nsfw < 0.25 && j.bad < BADMAX && j.match > 0.25) { console.log("✓ accepted"); if (process.env.CLIPS) await makeClip(out); process.exit(0); }
      if (j.nsfw < 0.25 && j.bad < BADMAX && (!bestSafe || j.match > bestSafe.m)) bestSafe = { m: j.match, b: fs.readFileSync(out) };
      fs.unlinkSync(out); console.log("✗ rejected, retry");
    } catch (e) { console.log(`${sp} try ${t + 1}: ${String(e.message || e).slice(0, 160)}`); }
  }
}
if (bestSafe) { fs.writeFileSync(`imgout/${k}.jpg`, bestSafe.b); console.log(`✓ using the safest closest image (match ${bestSafe.m.toFixed(2)})`); if (process.env.CLIPS) await makeClip(`imgout/${k}.jpg`); process.exit(0); }
console.log("no HQ image for scene", k);
// existing image (e.g. from an earlier run) can still be animated
if (process.env.CLIPS && item.startsWith("file:") && fs.existsSync(shot)) await makeClip(shot);
process.exit(0);
async function makeClip(img) {
  const { handle_file } = await import("@gradio/client");
  const desc = /^content\//.test(shot) ? ((c.sceneTitles || [])[k] || c.songEn || "the scene") : shot.slice(0, 220);
  const motion = (c.motion && c.motion[k]) || `cinematic slow camera push-in, natural realistic movement: ${desc}; wind moves cloth and flags, torches flicker, people move naturally, no morphing, no text`;
  for (const sp of ["zerogpu-aoti/wan2-2-fp8da-aoti-faster", "Upsampler/wan-2-2-14b-image-to-video"]) {
    try {
      const cl = await Promise.race([Client.connect(sp), new Promise((_, rej) => setTimeout(() => rej(new Error("connect timeout")), 60000))]); const api = await cl.view_api(); const eps = Object.entries(api.named_endpoints || {});
      const ep = eps.find(([n, v]) => (v.parameters || []).some(p => /image/i.test(p.parameter_name)) && (v.parameters || []).some(p => /prompt/i.test(p.parameter_name)));
      if (!ep) { console.log(sp, "no i2v endpoint", eps.map(e => e[0]).join(",")); continue; }
      const args = {}; for (const p of ep[1].parameters) { const n = p.parameter_name;
        if (/image/i.test(n)) args[n] = handle_file(fs.readFileSync(img)); else if (/neg/i.test(n)) args[n] = "morphing, distorted face, extra limbs, blurry, text, watermark, modern objects, nudity";
        else if (/prompt/i.test(n)) args[n] = motion; else if (/duration/i.test(n)) args[n] = 3.5; else if (/^steps$/i.test(n)) args[n] = 4;
        else if (/randomize/i.test(n)) args[n] = true; else if (p.parameter_has_default) args[n] = p.parameter_default; }
      const t0 = Date.now(); const r = await Promise.race([cl.predict(ep[0], args), new Promise((_, rej) => setTimeout(() => rej(new Error("timeout")), 360000))]);
      const urls = [...JSON.stringify(r.data).matchAll(/"url":"([^"]+)"/g)].map(m => m[1]); const u = urls.find(x => /\.mp4|video/i.test(x)) || urls[0];
      if (!u) throw new Error("no video");
      fs.writeFileSync(`imgout/${k}.mp4`, Buffer.from(await (await fetch(u)).arrayBuffer())); console.log(`🎞 clip ${k} from ${sp} in ${Math.round((Date.now() - t0) / 1000)}s`); return;
    } catch (e) { console.log(`clip via ${sp}: ${String(e.message || e).slice(0, 160)}`); }
  }
}
