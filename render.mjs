// Opens the Kya Scene Hai? video maker in Chrome on the GitHub server, lets it build the videos, saves every download into out/
import { chromium } from "playwright";
import fs from "fs";
const spec = process.argv[2] || "ep44";
const URL = "https://girish2004-ksh-video-maker.static.hf.space/?make=" + encodeURIComponent(spec);
fs.mkdirSync("out", { recursive: true });
const browser = await chromium.launch({ channel: "chrome", headless: true, args: ["--autoplay-policy=no-user-gesture-required"] });
const ctx = await browser.newContext({ acceptDownloads: true, viewport: { width: 1280, height: 900 } });
const page = await ctx.newPage();
let finished = false, saving = [];
page.on("console", m => { const t = m.text(); console.log(t); if (/One-link mode done/.test(t)) finished = true; });
page.on("download", d => { const name = d.suggestedFilename(); console.log("⬇ saving " + name); saving.push(d.saveAs("out/" + name)); });
console.log("Opening " + URL);
await page.goto(URL, { waitUntil: "load", timeout: 120000 });
const deadline = Date.now() + 320 * 60 * 1000;
while (!finished && Date.now() < deadline) await page.waitForTimeout(5000);
await Promise.allSettled(saving);
console.log("Files:", fs.readdirSync("out"));
await browser.close();
if (!fs.readdirSync("out").some(f => f.endsWith(".mp4"))) { console.error("Koi video nahi bani — upar ka log dekho"); process.exit(1); }
