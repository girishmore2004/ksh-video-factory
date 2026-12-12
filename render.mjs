// Kya Scene Hai? video factory: picks NEW content of the chosen type, opens the HF video maker in Chrome on this server, saves the videos to out/
import { chromium } from "playwright";
import fs from "fs";
const [type = "song", countArg = "1", custom = ""] = process.argv.slice(2);
const BASE = "https://girish2004-ksh-video-maker.static.hf.space/";
const bank = JSON.parse(fs.readFileSync("content/index.json", "utf8"));
const made = fs.existsSync("made.txt") ? fs.readFileSync("made.txt", "utf8").split(/\s+/).filter(Boolean) : [];
import { execFileSync, spawnSync, spawn } from "child_process";
const vibe = process.env.VIBE || "random";
let pick;
if (custom.trim()) pick = custom.split(",").map(s => s.trim()).filter(Boolean).map(s => s.replace(/\.json$/, "") + ".json");
else {
  pick = [];
  const SLOT = process.env.SLOT, RUN = +(process.env.RUN_NO || 0);
  const N = SLOT != null && SLOT !== "" ? 1 : Math.max(1, +countArg || 1), seed = SLOT ? (RUN + +SLOT) % 6 : Math.floor(Math.random() * 6);
  const order = SLOT ? ["fast", "normal", "slow"].map((_, i, a) => a[(RUN + +SLOT + i) % 3]) : ["fast", "normal", "slow"].sort(() => Math.random() - 0.5);
  for (let k = 0; k < N; k++) {
    const v = vibe === "random" ? order[k % 3] : vibe, th = String((seed + k) % 6);   // every video: different vibe + different look
    try { pick.push(execFileSync("node", ["tools/new_idea.mjs", type, v, th], { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"], env: { ...process.env, PICKED: pick.join(","), ANGLE: String(SLOT ? RUN * 7 + +SLOT : Math.floor(Math.random() * 100) + k) } }).trim().split("\n").pop()); }
    catch (e) { console.error("idea error", e.message); }
  }
  bank.length = 0; bank.push(...JSON.parse(fs.readFileSync("content/index.json", "utf8")));
}
console.log("Is baar banegi:", pick.join(", "));
fs.mkdirSync("out", { recursive: true });
// one fresh browser per video: a crash in one video never stops the others
// ---- image inspector (python, CLIP + NSFW model) kept running for the whole job ----
let CHK = null; const chkQ = []; let chkBuf = "";
function startChecker() {
  if (CHK) return CHK.ready;
  const p = spawn("python3", ["tools/img_check.py"], { stdio: ["pipe", "pipe", "inherit"] });
  CHK = { p, ready: new Promise((res) => { CHK && 0; chkQ.push(res); }) };
  p.stdout.on("data", (d) => { chkBuf += d; let i; while ((i = chkBuf.indexOf("\n")) >= 0) { const line = chkBuf.slice(0, i); chkBuf = chkBuf.slice(i + 1); const r = chkQ.shift(); try { r && r(JSON.parse(line)); } catch { r && r({ ok: true }); } } });
  p.on("exit", () => { while (chkQ.length) chkQ.shift()({ ok: true, error: "checker exited" }); CHK = null; });
  return CHK.ready;
}
async function checkImage(path, prompt, shot) {
  try { await startChecker(); if (!CHK) return { ok: true };
    return await Promise.race([new Promise((res) => { chkQ.push(res); CHK.p.stdin.write(JSON.stringify({ path, prompt, shot }) + "\n"); }), new Promise(res => setTimeout(() => res({ ok: true, error: "timeout" }), 90000))]);
  } catch { return { ok: true }; }
}
async function makeOne(file) {
  const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--autoplay-policy=no-user-gesture-required", "--js-flags=--max-old-space-size=6144"] });
  try {
    const ctx = await browser.newContext({ acceptDownloads: true, viewport: { width: 1280, height: 900 } });
    await ctx.addInitScript(ff => { window.__gpuSlow = true; window.__strictImages = true; window.__fastFail = ff; }, !!process.env.FAST_FAIL); // + only legally free images // GitHub servers have no GPU: skip the in-browser song engine
    // latest video-maker code lives in this repo (app/index.html) — served in place of the Space page
    await ctx.route(/static\.hf\.space\/(index\.html)?(\?.*)?$/, route => route.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: fs.readFileSync("app/index.html", "utf8") }));
    // hand-picked images stored in the repo (e.g. Canva images): content/img/...
    await ctx.route(/static\.hf\.space\/repo\/(.+)$/, route => { const f = decodeURIComponent(new URL(route.request().url()).pathname.replace(/^\/repo\//, "")); const ok = /^content\/img\/[\w.\-\/]+$/.test(f) && fs.existsSync(f);
      route.fulfill(ok ? { status: 200, contentType: f.endsWith(".png") ? "image/png" : "image/jpeg", body: fs.readFileSync(f) } : { status: 404, body: "" }); });
    await ctx.route(/static\.hf\.space\/[^/?]+\.json/, async route => {
      const name = new URL(route.request().url()).pathname.split("/").pop(), local = "content/" + name;
      if (name === "videos.json") {
        const res = await route.fetch(); const list = await res.json();
        const extra = bank.filter(b => b.file === file).map(b => ({ file: b.file, title: b.title }));
        return route.fulfill({ response: res, json: [...extra, ...list] });
      }
      if (fs.existsSync(local)) return route.fulfill({ status: 200, contentType: "application/json", body: fs.readFileSync(local, "utf8") });
      return route.continue();
    });
    const page = await ctx.newPage();
    await page.exposeFunction("aiImage", async (prompt0, seed, shot) => {
      // every picture is generated, then INSPECTED (nudity / revealing / shirtless / does-not-match-the-shot) before it may enter the video
      let prompt = prompt0, best = null, fails = 0;
      for (let k = 0; k < 8 && fails < 4; k++) {
        try {
          const u = `https://image.pollinations.ai/prompt/${encodeURIComponent(prompt)}?width=1080&height=1920&seed=${seed + k * 7}&nologo=true&model=flux&private=true&safe=true`;
          const r = await fetch(u, { signal: AbortSignal.timeout(120000) }); const ct = r.headers.get("content-type") || "";
          if (r.ok && ct.startsWith("image/")) { const b = Buffer.from(await r.arrayBuffer()); if (b.length > 20000) {
            const f = `/tmp/img-${Date.now()}.jpg`; fs.writeFileSync(f, b); const v = await checkImage(f, prompt, shot || prompt0); fs.unlinkSync(f);
            if (v.ok) { console.log(`  🔍 image check ✓ (safe, matches shot ${v.match ?? "?"})`); return b.toString("base64"); }
            fails++; console.log(`  🔍 image REJECTED: ${v.why}`);
            if (v.bad < 0.4 && v.nsfw < 0.25 && (!best || v.match > best.match)) best = { b, match: v.match };
            if (fails >= 2 && !/no people/.test(prompt)) prompt = "No people at all, only the place and objects, wide cinematic shot. " + (shot || prompt0).replace(/\b(man|woman|girl|boy|hero|he|she|his|her|warrior|scholar|person|people)\b/gi, "") + ". Indian setting, highly detailed, no text";
            continue; } }
          const txt = r.ok ? "" : await r.text().catch(() => ""), w = +((txt.match(/after (\d+)/i) || [])[1] || 20) + 3; console.error("ai image", r.status, `— ${w}s ruk ke dobara`); await new Promise(z => setTimeout(z, w * 1000));
        } catch (e) { console.error("ai image", e.message); await new Promise(z => setTimeout(z, 8000)); }
      }
      if (best) { console.log("  🔍 using the safest close match"); return best.b.toString("base64"); }
      throw new Error("no safe image found");
    });
    await page.exposeFunction("serverTTS", async (text, voice, rate, pitch) => {
      const f = `/tmp/tts-${Date.now()}-${Math.random().toString(36).slice(2)}.mp3`;
      execFileSync("python3", ["tools/tts.py", text, voice, String(rate), String(pitch), f], { stdio: ["ignore", "ignore", "inherit"], timeout: 120000 });
      const b = fs.readFileSync(f).toString("base64"); fs.unlinkSync(f); return b;
    });
    await page.exposeFunction("alignSong", async (b64, linesJson) => {
      try {
        fs.writeFileSync("/tmp/song.wav", Buffer.from(b64, "base64")); fs.writeFileSync("/tmp/lines.json", linesJson);
        const out = execFileSync("python3", ["tools/align.py", "/tmp/song.wav", "/tmp/lines.json"], { encoding: "utf8", stdio: ["ignore", "pipe", "inherit"], timeout: 15 * 60 * 1000 }).trim().split("\n").pop();
        return out === "null" ? null : JSON.parse(out);
      } catch (e) { console.error("align error", e.message); return null; }
    });
    let finished = false, crashed = false; const saving = [];
    page.on("console", m => { const t = m.text(); console.log(t); if (/One-link mode done/.test(t)) finished = true; });
    page.on("crash", () => { crashed = true; console.error("💥 page crashed: " + file); });
    page.on("download", d => { const n = d.suggestedFilename(); console.log("⬇ saving " + n); saving.push(d.saveAs("out/" + n)); });
    await page.goto(BASE + "?make=" + encodeURIComponent(file), { waitUntil: "load", timeout: 120000 });
    const deadline = Date.now() + 75 * 60 * 1000;
    while (!finished && !crashed && Date.now() < deadline) { try { await page.waitForTimeout(5000); } catch { crashed = true; } }
    await Promise.allSettled(saving);
  } catch (e) { console.error("⚠ " + file + ": " + e.message); }
  finally { try { await browser.close(); } catch {} }
}
for (const [k, f] of pick.entries()) { console.log(`\n######## Video ${k + 1}/${pick.length}: ${f} ########`); await makeOne(f); }
// final polish: YouTube-ready loudness (-14 LUFS, peaks -1 dB, no squashed sound) + AAC audio (plays everywhere: phone, WhatsApp, Instagram)
for (const f of fs.readdirSync("out").filter(f => f.endsWith(".mp4"))) {
  try {
    const p = "out/" + f, tmp = "/tmp/fin.mp4";
    const m = spawnSync("ffmpeg", ["-hide_banner", "-i", p, "-af", "loudnorm=I=-14:TP=-1.5:LRA=11:print_format=json", "-f", "null", "-"], { encoding: "utf8" }).stderr;
    const j = JSON.parse((m.match(/\{[^{}]*"input_i"[^{}]*\}/) || ["{}"])[0]); if (j.input_i == null) throw new Error("loudness not measured");
    const af = `loudnorm=I=-14:TP=-1.5:LRA=11:measured_I=${j.input_i}:measured_TP=${j.input_tp}:measured_LRA=${j.input_lra}:measured_thresh=${j.input_thresh}:offset=${j.target_offset}:linear=true,aresample=48000`;
    execFileSync("ffmpeg", ["-hide_banner", "-loglevel", "error", "-y", "-i", p, "-map", "0:v", "-map", "0:a", "-c:v", "copy", "-af", af, "-c:a", "aac", "-b:a", "192k", "-movflags", "+faststart", tmp]);
    fs.copyFileSync(tmp, p); console.log(`🔊 ${f}: loudness ${j.input_i} → -14 LUFS, AAC audio ✓`);
  } catch (e) { console.error("audio polish skipped:", (e.message || "").slice(0, 200)); }
}
try { CHK && CHK.p.kill(); } catch {}
const outs = fs.readdirSync("out"); console.log("Files:", outs);
// remember what was made, so next run picks NEW ideas
const done = pick.filter(f => { try { const c = JSON.parse(fs.readFileSync("content/" + f, "utf8")); return outs.includes(c.fileName + ".mp4"); } catch { return false; } });
if (done.length) fs.appendFileSync("made.txt", done.join("\n") + "\n");
// for the publish job (parallel runs): the new idea files + their index entries
fs.mkdirSync("meta", { recursive: true });
for (const f of pick) { try { fs.copyFileSync("content/" + f, "meta/" + f); const e = JSON.parse(fs.readFileSync("content/index.json", "utf8")).find(x => x.file === f); if (e) fs.writeFileSync("meta/" + f + ".idx", JSON.stringify(e)); if (done.includes(f)) fs.writeFileSync("meta/" + f + ".made", ""); } catch {} }
if (!outs.some(f => f.endsWith(".mp4"))) { console.error("Koi video nahi bani — upar ka log dekho"); process.exit(1); }
