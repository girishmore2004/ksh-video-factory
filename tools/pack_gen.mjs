// When the hand-written yodha library runs out: write ONE new pack (same recipe as Tanaji/Bhishma packs)
// for the next unused hero from tools/packs/subjects.json, from live Wikipedia facts, and add it to packs.json
// (in this runner only — packs_used.txt records the hero so it is never repeated).
//   node tools/pack_gen.mjs <slot>        slot 0 = history hero, slot 1 = Mahabharat/Ramayan/Puran hero
import fs from "fs";
import { ask } from "./llm.mjs";
const slot = +(process.argv[2] || 0);
const subjects = JSON.parse(fs.readFileSync("tools/packs/subjects.json", "utf8"));
const packs = JSON.parse(fs.readFileSync("tools/packs/packs.json", "utf8"));
const used = new Set((fs.existsSync("content/packs_used.txt") ? fs.readFileSync("content/packs_used.txt", "utf8") : "").split(/\s+/).filter(Boolean));
packs.forEach(p => used.add(p.id));
const wantEpic = slot % 2 === 1;
let pool = subjects.filter(s => !used.has(s.id) && s.legend === wantEpic);
if (!pool.length) pool = subjects.filter(s => !used.has(s.id));
if (!pool.length) { console.error("all subjects used — add more to tools/packs/subjects.json"); process.exit(3); }
const S = pool[0];

async function wiki(title) {
  try {
    const r = await fetch("https://en.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&exsectionformat=plain&format=json&redirects=1&titles=" + encodeURIComponent(title), { headers: { "User-Agent": "ksh-video-factory/1.0" }, signal: AbortSignal.timeout(20000) });
    const j = await r.json(); const p = Object.values(j.query.pages)[0]; return (p.extract || "").slice(0, 9000);
  } catch (e) { console.error("wiki", e.message); return ""; }
}
const facts = await wiki(S.wiki);
const ex = packs.find(p => p.legend === S.legend && p.id !== "hanuman") || packs[0];
const example = JSON.stringify(Object.fromEntries(Object.entries(ex).filter(([k]) => !["facts"].includes(k))), null, 0);

const SYS = `You are the head writer of the Hindi YouTube Shorts channel "Kya Scene Hai?". You write powada-style, high-energy story songs about Indian heroes from history and from the Mahabharat/Ramayan/Puranas.
Rules:
- 100% original lyrics in simple, singable Hindi (Devanagari), strong rhyme, 7-12 words per line. Each lyric line is a pair [Hindi in Devanagari, the same line in Hinglish Roman].
- Tell the REAL story in order (use only the facts given; legends must be clearly legend-style, never invented history). Respectful to every religion and community — no hate, no insults, no glorifying cruelty.
- The hook is 4 short punchy lines that contain the hero's name; line 1 and line 4 are the same chant.
- "scenes" are 8 English image prompts that follow the story beats in this order: [setting/intro, verse1 part A, verse1 part B, build-up, BIG action hero shot (chorus), verse2 part A, verse2 part B, bridge/legacy]. Each prompt names the hero by name, describes action, camera angle and period-accurate look. Modest clothing; women fully covered. No blood or gore.
- "eraLook": one line that locks the period look (clothes, weapons, buildings) and says what must NOT appear (e.g. no guns, no modern objects) for that era.
- "hero": one line fixed look of the hero (age, face, hair, clothes, weapon) used in every image.
- yt.title <= 90 chars, hooky, Hindi+English; yt.tags 10-12 search phrases; yt.hashtags 6 including #shorts; yt.desc 3 short lines ending with a comment question.
Output ONLY JSON with exactly the same keys and shapes as the example pack.`;
const USER = `Example pack (copy its structure, not its words):\n${example}\n\nNew hero: ${S.name} (id "${S.id}", wiki "${S.wiki}", ${S.legend ? "epic/purana" : "history"}${S.female ? ", female lead — use a powerful fierce female lead in caption" : ""}).\nFacts (Wikipedia):\n${facts || "(no extract — use only well-known, certain facts)"}\n\nWrite the pack JSON for ${S.name}. id must be "${S.id}", subject "${S.name}", wiki "${S.wiki}", legend ${S.legend}. bpm between 126 and 140.`;

const deva = s => /[\u0900-\u097F]/.test(s || "");
function valid(p) {
  const need = { hook: 4, intro: 2, v1: 4, build: 2, v2: 4, bridge: 2 }, errs = [];
  for (const [k, n] of Object.entries(need)) {
    if (!Array.isArray(p[k]) || p[k].length !== n) errs.push(`${k} must have ${n} lines`);
    else p[k].forEach((l, i) => { if (!Array.isArray(l) || l.length !== 2 || !deva(l[0]) || deva(l[1])) errs.push(`${k}[${i}] must be [Devanagari, Roman]`); });
  }
  if (!Array.isArray(p.scenes) || p.scenes.length !== 8) errs.push("scenes must have 8 prompts");
  if (!Array.isArray(p.sceneTitles) || p.sceneTitles.length !== 8) errs.push("sceneTitles must have 8");
  for (const k of ["eraLook", "hero", "heroName", "pov", "cta", "caption"]) if (!p[k]) errs.push("missing " + k);
  if (!p.yt || !p.yt.title || !Array.isArray(p.yt.tags) || !Array.isArray(p.yt.hashtags) || !p.yt.desc) errs.push("yt incomplete");
  return errs;
}
let pack = null, note = "";
for (let k = 0; k < 4 && !pack; k++) {
  try {
    const p = await ask(SYS, USER + note);
    const errs = valid(p);
    if (errs.length) { console.error("pack try", k, errs.slice(0, 5)); note = "\n\nYour last answer had problems, fix them: " + errs.slice(0, 8).join("; "); continue; }
    Object.assign(p, { id: S.id, subject: S.name, wiki: S.wiki, legend: S.legend });
    p.bpm = Math.min(140, Math.max(126, +p.bpm || 132));
    if (!/clear Hindi diction/.test(p.caption)) p.caption += ", clear Hindi diction";
    p.facts = p.facts && typeof p.facts === "object" ? p.facts : { confirmed: [], legends: [], avoid: [] };
    pack = p;
  } catch (e) { console.error("pack try", k, e.message); }
}
if (!pack) { console.error("could not write a pack for", S.name); process.exit(4); }
packs.push(pack);
fs.writeFileSync("tools/packs/packs.json", JSON.stringify(packs, null, 1));
console.error(`🆕 New yodha pack written: ${S.name} (${S.legend ? "epic" : "history"})`);
console.log(S.id);
