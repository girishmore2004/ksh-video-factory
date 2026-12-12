// Kya Scene Hai? video factory: picks NEW content of the chosen type, opens the HF video maker in Chrome on this server, saves the videos to out/
import { chromium } from "playwright";
import fs from "fs";
const [type = "song", countArg = "1", custom = ""] = process.argv.slice(2);
const BASE = "https://girish2004-ksh-video-maker.static.hf.space/";
const bank = JSON.parse(fs.readFileSync("content/index.json", "utf8"));
const made = fs.existsSync("made.txt") ? fs.readFileSync("made.txt", "utf8").split(/\s+/).filter(Boolean) : [];
let pick;
if (custom.trim()) pick = custom.split(",").map(s => s.trim()).filter(Boolean).map(s => s.replace(/\.json$/, "") + ".json");
else {
  const pool = bank.filter(b => b.type === type);
  let fresh = pool.filter(b => !made.includes(b.file));
  if (!fresh.length) { console.log(`⚠ '${type}' ka naya content khatam — purana dobara banega (nayi music/photos ke saath). Naye ideas ke liye Claude se aur likhwao.`); fresh = [...pool].sort((a, b) => made.lastIndexOf(a.file) - made.lastIndexOf(b.file)); }
  pick = fresh.slice(0, Math.max(1, +countArg || 1)).map(b => b.file);
}
console.log("Is baar banegi:", pick.join(", "));
fs.mkdirSync("out", { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--autoplay-policy=no-user-gesture-required"] });
const ctx = await browser.newContext({ acceptDownloads: true, viewport: { width: 1280, height: 900 } });
// latest video-maker code lives in this repo (app/index.html) — served in place of the Space page
await ctx.route(/static\.hf\.space\/(index\.html)?(\?.*)?$/, route => route.fulfill({ status: 200, contentType: "text/html; charset=utf-8", body: fs.readFileSync("app/index.html", "utf8") }));
await ctx.route(/static\.hf\.space\/[^/?]+\.json/, async route => {
  const name = new URL(route.request().url()).pathname.split("/").pop();
  const local = "content/" + name;
  if (name === "videos.json") {
    const res = await route.fetch(); const list = await res.json();
    const extra = bank.filter(b => pick.includes(b.file)).map(b => ({ file: b.file, title: b.title }));
    return route.fulfill({ response: res, json: [...extra, ...list] });
  }
  if (fs.existsSync(local)) return route.fulfill({ status: 200, contentType: "application/json", body: fs.readFileSync(local, "utf8") });
  return route.continue();
});
const page = await ctx.newPage();
let finished = false; const saving = [];
page.on("console", m => { const t = m.text(); console.log(t); if (/One-link mode done/.test(t)) finished = true; });
page.on("download", d => { const n = d.suggestedFilename(); console.log("⬇ saving " + n); saving.push(d.saveAs("out/" + n)); });
await page.goto(BASE + "?make=" + encodeURIComponent(pick.join(",")), { waitUntil: "load", timeout: 120000 });
const deadline = Date.now() + 320 * 60 * 1000;
while (!finished && Date.now() < deadline) await page.waitForTimeout(5000);
await Promise.allSettled(saving);
await browser.close();
const outs = fs.readdirSync("out"); console.log("Files:", outs);
// remember what was made, so next run picks NEW ideas
const done = pick.filter(f => { try { const c = JSON.parse(fs.readFileSync("content/" + f, "utf8")); return outs.includes(c.fileName + ".mp4"); } catch { return false; } });
if (done.length) fs.appendFileSync("made.txt", done.join("\n") + "\n");
if (!outs.some(f => f.endsWith(".mp4"))) { console.error("Koi video nahi bani — upar ka log dekho"); process.exit(1); }
