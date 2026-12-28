// Checks pre-written content before it is committed:  node tools/validate_content.mjs
//  - every pack in tools/packs/packs.json (yodha songs)
//  - every file in tools/kids/inbox/*.json (kids stories st_* / songs sg_*), keyed by seed id in tools/kids/seeds.json
import fs from "fs";
const deva = s => /[\u0900-\u097F]/.test(s || ""); let bad = 0;
const err = (w, m) => { bad++; console.log("✗", w, "—", m); };
const lines2 = (w, o, need) => { for (const [k, n] of Object.entries(need)) { if (!Array.isArray(o[k]) || o[k].length !== n) err(w, `${k} must have ${n} lines`); else o[k].forEach((l, i) => { if (!Array.isArray(l) || l.length !== 2 || !deva(l[0]) || deva(l[1])) err(w, `${k}[${i}] must be [Devanagari, Roman]`); }); } };
const packs = JSON.parse(fs.readFileSync("tools/packs/packs.json", "utf8")); const ids = new Set();
for (const p of packs) { const w = "pack " + p.id; if (ids.has(p.id)) err(w, "duplicate id"); ids.add(p.id);
  lines2(w, p, { hook: 4, intro: 2, v1: 4, build: 2, v2: 4, bridge: 2 });
  if (!Array.isArray(p.scenes) || p.scenes.length !== 8) err(w, "scenes must be 8"); if (!Array.isArray(p.sceneTitles) || p.sceneTitles.length !== 8) err(w, "sceneTitles must be 8");
  for (const k of ["subject", "wiki", "eraLook", "hero", "heroName", "pov", "cta", "caption", "bpm"]) if (!p[k]) err(w, "missing " + k);
  if (typeof p.legend !== "boolean") err(w, "legend must be true/false");
  if (!p.yt || !p.yt.title || !Array.isArray(p.yt.tags) || !Array.isArray(p.yt.hashtags) || !p.yt.desc) err(w, "yt {title,tags[],hashtags[],desc} incomplete"); }
const seeds = JSON.parse(fs.readFileSync("tools/kids/seeds.json", "utf8")); const all = [...seeds.stories, ...seeds.songs];
for (const f of fs.existsSync("tools/kids/inbox") ? fs.readdirSync("tools/kids/inbox").filter(f => f.endsWith(".json")) : []) {
  const id = f.replace(/\.json$/, ""), S = all.find(s => s.id === id), w = "kids " + f; let o;
  try { o = JSON.parse(fs.readFileSync("tools/kids/inbox/" + f, "utf8")); } catch (e) { err(w, "not valid JSON: " + e.message); continue; }
  if (!S) { err(w, "no seed with this id in tools/kids/seeds.json"); continue; }
  const keys = S.cast.map(c => c.key);
  if (!Array.isArray(o.shots) || o.shots.length !== 8) err(w, "shots must be 8");
  if (!o.yt || !o.yt.title || !o.yt.desc || !Array.isArray(o.yt.tags)) err(w, "yt {title,desc,tags[]} incomplete");
  if (id.startsWith("st_")) {
    if (!Array.isArray(o.storyTitle) || o.storyTitle.length !== 2) err(w, "storyTitle must be 2 lines"); if (!o.moral) err(w, "missing moral");
    if (!Array.isArray(o.scenes) || o.scenes.length !== 8) err(w, "scenes must be 8");
    else o.scenes.forEach((s, i) => { if (!Array.isArray(s.lines) || s.lines.length < 1 || s.lines.length > 3) err(w, `scene ${i}: 1-3 lines`);
      else s.lines.forEach(l => { if (!Array.isArray(l) || l.length !== 3 || !deva(l[1]) || deva(l[2]) || !(l[0] === "narrator" || keys.includes(l[0]))) err(w, `scene ${i}: line must be [narrator|${keys.join("|")}, Devanagari, Roman]`); }); });
  } else { lines2(w, o, { hook: 4, intro: 2, v1: 4, build: 2, v2: 4, bridge: 2 }); if (!Array.isArray(o.sceneTitles) || o.sceneTitles.length !== 8) err(w, "sceneTitles must be 8"); }
}
console.log(bad ? `${bad} problem(s)` : "all content OK"); process.exit(bad ? 1 : 0);
