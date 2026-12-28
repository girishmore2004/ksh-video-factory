// Writes one NEW kids video from the next unused seed (tools/kids/seeds.json) — never repeats a seed or a title.
//   node tools/kids/kids_write.mjs story   -> content/ksNN.json  (narrated 3D story, rendered by kids_story.yml)
//   node tools/kids/kids_write.mjs song    -> content/kNN.json   (3D kids song, rendered by make.yml as a prefab)
// Prints the file name. Records the seed in content/kids_used.txt.
import fs from "fs";
import { ask } from "../llm.mjs";
const kind = process.argv[2] === "song" ? "song" : "story";
const seeds = JSON.parse(fs.readFileSync("tools/kids/seeds.json", "utf8"))[kind === "song" ? "songs" : "stories"];
const usedF = "content/kids_used.txt";
const used = new Set((fs.existsSync(usedF) ? fs.readFileSync(usedF, "utf8") : "").split(/\s+/).filter(Boolean));
// also count seeds already used by any made video (safety net if kids_used.txt was not saved)
for (const f of fs.readdirSync("content").filter(f => /^(ks|k)\d+\.json$/.test(f))) { try { const x = JSON.parse(fs.readFileSync("content/" + f, "utf8")).seed; if (x) used.add(x); } catch {} }
let S = seeds.find(s => !used.has(s.id));

const VOICES = { narrator: { voice: "hi-IN-SwaraNeural", rate: -6, pitch: 0 }, boy: { voice: "hi-IN-MadhurNeural", rate: 0, pitch: 32 }, girl: { voice: "hi-IN-SwaraNeural", rate: 4, pitch: 38 },
  tiny: { voice: "hi-IN-SwaraNeural", rate: 8, pitch: 85 }, squeaky: { voice: "hi-IN-SwaraNeural", rate: 14, pitch: 50 }, oldman: { voice: "hi-IN-MadhurNeural", rate: -22, pitch: -12 },
  oldwoman: { voice: "hi-IN-SwaraNeural", rate: -15, pitch: -12 }, deep: { voice: "hi-IN-MadhurNeural", rate: -6, pitch: -22 } };
const COLORS = ["#2E9BFF", "#FF5DA2", "#FF8A00", "#2BB673", "#E53935", "#00ACC1"];
const deva = s => /[\u0900-\u097F]/.test(s || "");
const titleNorm = s => String(s || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const usedTitles = new Set(fs.readdirSync("content").filter(f => /^(ks|k)\d+\.json$/.test(f)).map(f => { try { return titleNorm(JSON.parse(fs.readFileSync("content/" + f, "utf8")).yt.title); } catch { return ""; } }));

// seed list finished → invent a brand-new seed (different from every idea used so far)
if (!S) {
  const all = JSON.parse(fs.readFileSync("tools/kids/seeds.json", "utf8"));
  const ideas = [...all.stories, ...all.songs].map(s => s.idea).concat(fs.existsSync("tools/kids/extra_ideas.txt") ? fs.readFileSync("tools/kids/extra_ideas.txt", "utf8").split("\n") : []).filter(Boolean);
  const o = await ask("You invent ORIGINAL Hindi kids cartoon ideas for 3-8 year olds (Indian setting, cute characters, never copy any existing cartoon or character). Output JSON only.",
    `Ideas already used (do not repeat or closely resemble): ${ideas.join(" | ")}\nGive ONE new ${kind} idea as JSON: {"id":"${kind === "song" ? "sg" : "st"}_<short_snake_id>","idea":"<title in Hinglish>","setting":"<English>","${kind === "song" ? "theme" : "moral"}":"<Hinglish>","animal":true|false,"cast":[{"key":"<english lowercase>","name":"<Hindi Devanagari name>","look":"<English: species/age, colours, clothes — very specific>","voice":"boy|girl|tiny|squeaky|oldman|oldwoman|deep"}${kind === "song" ? "" : ",{...second character}"}]}`);
  S = Object.assign(o, { kind });
  fs.appendFileSync("tools/kids/extra_ideas.txt", (S.idea || "") + "\n");
}
const cast = S.cast;
const castTxt = cast.map(c => `- ${c.key} ("${c.name}"): ${c.look}; voice ${c.voice}`).join("\n");
const SYS = `You write ORIGINAL Hindi content for little children (3-8 years) for the YouTube channel "Kya Scene Hai? Kids": warm, funny, gentle, simple words every Indian child understands, short sentences, lots of sound words (tap-tap, chham-chham), a clear lesson, nothing scary, no violence, no brands, never copy any existing cartoon, character or song. Output ONLY JSON.`;
const shotRule = `"shots": 8 English image prompts for a cute 3D animated cartoon (one per scene, in story order). Refer to characters ONLY by their key (${cast.map(c => c.key).join(", ")}). Each prompt: who is in frame, what they do, their expression, background (${S.setting}), camera angle (vary: wide, close-up, low angle, over-the-shoulder). No text in images.`;
let user, need;
if (kind === "story") {
  user = `Story idea: ${S.idea}\nSetting: ${S.setting}\nLesson: ${S.moral}\nCharacters:\n${castTxt}\n
Write a 80-110 second narrated story with dialogue. JSON:
{"storyTitle":["<line1 Hindi, 2-4 words>","<line2 Hindi>"],
 "scenes":[ 8 items: {"lines":[["narrator"|<character key>,"<Hindi Devanagari line, max 16 words>","<same line in Hinglish Roman>"], ... 2 or 3 lines ], "rain":false} ],
 ${shotRule},
 "moral":"सीख: <short Hindi lesson>",
 "yt":{"title":"<Hindi + English, emojis, <= 90 chars, include 'Hindi Kids Story'>","desc":"<3 short lines Hindi, last line asks kids a question>","tags":[10 search phrases]}}
Rules: scene 1 starts with the narrator introducing the main character; characters talk in their own style; scene 8 ends with the narrator telling the lesson and asking children a question. Total 17-22 lines.`;
  need = o => { const e = []; if (!Array.isArray(o.scenes) || o.scenes.length !== 8) e.push("scenes must be 8");
    else o.scenes.forEach((s, i) => { if (!Array.isArray(s.lines) || s.lines.length < 1 || s.lines.length > 3) e.push(`scene ${i} needs 1-3 lines`);
      else s.lines.forEach(l => { if (!Array.isArray(l) || l.length !== 3 || !deva(l[1]) || deva(l[2]) || !(l[0] === "narrator" || cast.find(c => c.key === l[0]))) e.push(`scene ${i} line must be [speaker key, Devanagari, Roman]`); }); });
    if (!Array.isArray(o.shots) || o.shots.length !== 8) e.push("shots must be 8"); if (!Array.isArray(o.storyTitle) || o.storyTitle.length !== 2) e.push("storyTitle must be 2 lines");
    if (!o.yt || !o.yt.title || !Array.isArray(o.yt.tags)) e.push("yt incomplete"); return e; };
} else {
  user = `Song idea: ${S.idea}\nSetting: ${S.setting}\nWhat kids learn: ${S.theme}\nMain character:\n${castTxt}\n
Write a catchy nursery-rhyme style Hindi kids song (like the songs kids sing at school), very repetitive hook, action words kids can copy. JSON:
{"hook":[4 lines],"intro":[2 lines],"v1":[4 lines],"build":[2 lines],"v2":[4 lines],"bridge":[2 lines] — every line is ["<Hindi Devanagari, 5-10 words>","<same line Hinglish Roman>"]; hook line 1 and 4 are the same and contain the main character's Hindi name,
 ${shotRule} Order of shots: [intro, verse1 A, verse1 B, build, chorus BIG happy shot, verse2 A, verse2 B, bridge/ending],
 "sceneTitles":[8 short Hindi titles],
 "yt":{"title":"<Hindi + English, emojis, <= 90 chars, include 'Hindi Kids Song'>","desc":"<3 short lines Hindi>","tags":[10 search phrases]}}`;
  need = o => { const e = [], n = { hook: 4, intro: 2, v1: 4, build: 2, v2: 4, bridge: 2 };
    for (const [k, c] of Object.entries(n)) { if (!Array.isArray(o[k]) || o[k].length !== c) e.push(`${k} must have ${c} lines`); else o[k].forEach((l, i) => { if (!Array.isArray(l) || l.length !== 2 || !deva(l[0]) || deva(l[1])) e.push(`${k}[${i}] must be [Devanagari, Roman]`); }); }
    if (!Array.isArray(o.shots) || o.shots.length !== 8) e.push("shots must be 8"); if (!Array.isArray(o.sceneTitles) || o.sceneTitles.length !== 8) e.push("sceneTitles must be 8");
    if (!o.yt || !o.yt.title || !Array.isArray(o.yt.tags)) e.push("yt incomplete"); return e; };
}
let O = null, note = "";
// 1st choice: text written in advance by Claude (tools/kids/inbox/<seed id>.json, same JSON as the AI is asked for)
const inboxF = `tools/kids/inbox/${S.id}.json`;
if (fs.existsSync(inboxF)) { const o = JSON.parse(fs.readFileSync(inboxF, "utf8")); const e = need(o); if (!e.length) { O = o; console.error("✍ using pre-written", inboxF); } else console.error("inbox file has problems:", e.slice(0, 5)); }
for (let k = 0; k < (O ? 0 : 4) && !O; k++) {
  try { const o = await ask(SYS, user + note); const e = need(o);
    if (!e.length && usedTitles.has(titleNorm(o.yt.title))) e.push("this title was already used, write a different title");
    if (e.length) { console.error("try", k, e.slice(0, 6)); note = "\n\nFix these problems: " + e.slice(0, 8).join("; "); continue; } O = o;
  } catch (e) { console.error("try", k, e.message); }
}
if (!O) { console.error("kids writer failed"); process.exit(4); }

// every shot: add the fixed look of each character that appears in it (keeps characters the same in all 8 pictures)
const withLooks = s => s + " " + cast.filter(c => new RegExp("\\b" + c.key + "\\b", "i").test(s)).map(c => `(${c.key}: ${c.look})`).join(" ");
const shots = O.shots.map(withLooks);
const main = cast[0], heroWord = main.key.charAt(0).toUpperCase() + main.key.slice(1);
const look = `cute preschool 3D cartoon animation, Pixar-like rounded shapes, big expressive eyes, bright cheerful colours, soft cinematic lighting, depth of field, ${S.setting}, Indian setting, nothing scary, all characters fully clothed or animal characters`;
const nf = (p, w) => { const ns = fs.readdirSync("content").map(f => (f.match(new RegExp(`^${p}(\\d+)\\.json$`)) || [])[1]).filter(Boolean).map(Number); return p + String(Math.max(w, ...ns) + 1).padStart(2, "0"); };
const ytDesc = `${O.yt.desc}\n\n${kind === "story" ? "Hindi kids story | Bachchon ki kahani" : "Hindi kids song | Bachchon ke gaane"} | Original characters & ${kind} by Kya Scene Hai?`;
const ytTags = O.yt.tags.slice(0, 12);
const hashtags = kind === "story" ? ["#HindiKahani", "#KidsStory", "#BachonKiKahani", "#MoralStory"] : ["#KidsSong", "#HindiRhymes", "#BachonKeGaane", "#NurseryRhymes"];
let file, c;
if (kind === "story") {
  const B = nf("ks", 1); file = B + ".json";
  const voices = { narrator: { ...VOICES.narrator, name: "कहानी", emoji: "📖", color: "#7C4DFF" } };
  cast.forEach((m, i) => voices[m.key] = { ...(VOICES[m.voice] || VOICES.boy), name: m.name, color: COLORS[i % COLORS.length] });
  const scenes = O.scenes.map((s, i) => ({ lines: s.lines, ...(s.rain ? { rain: true } : {}), ...(i === 0 ? { title: true } : {}), ...(i === 7 ? { end: true } : {}) }));
  c = { title: "🧒 Kids story: " + S.idea, fileName: `kids-story-${B.slice(2)}-${S.id.replace(/^st_/, "").replace(/_/g, "-")}`, style: "kidsstory", genre: "family", category: "family", style3d: true, animalCast: !!S.animal,
    hero: main.look, heroName: main.name, eraLook: look, imgLook: look, facts: { subject: heroWord, mode: "fiction" }, img: shots.map(s => "commons:" + s),
    story: scenes, voices, moral: O.moral, storyTitle: O.storyTitle, madeForKids: true, ytLane: "kids_story", seed: S.id,
    yt: { title: O.yt.title, description: ytDesc + "\n\n" + hashtags.join(" "), tags: ytTags } };
} else {
  const B = nf("k", 1); file = B + ".json";
  const base = JSON.parse(fs.readFileSync("content/k01.json", "utf8"));
  const Sx = [["Chorus", "[Chorus - happy singalong]", O.hook.slice(0, 2), [4, 4]], ["Intro", "[Intro]", O.intro, [0, 0]], ["Verse", "[Verse]", O.v1, [1, 1, 2, 2]],
    ["Build-up", "[Build]", O.build, [3, 3]], ["Chorus", "[Chorus - happy singalong]", O.hook, [4, 4, 4, 4]], ["Verse", "[Verse]", O.v2, [5, 5, 6, 6]],
    ["Bridge", "[Bridge]", O.bridge, [7, 7]], ["Chorus", "[Chorus - happy singalong]", O.hook, [4, 4, 4, 4]]];
  const blocks = [], lines = [];
  for (const [sec, tag, ls, im] of Sx) { blocks.push(tag + "\n" + ls.map(l => l[0]).join("\n")); ls.forEach((l, i) => lines.push({ hi: l[0], sec, img: im[i], ro: l[1] })); }
  const female = /girl|oldwoman/.test(main.voice);
  c = Object.assign(base, { title: "🧒 Kids song: " + S.idea, fileName: `kids-song-${B.slice(1)}-${S.id.replace(/^sg_/, "").replace(/_/g, "-")}`, songTitle: main.name, songEn: S.idea,
    genre: "family", category: "family", style: "song", style3d: true, animalCast: !!S.animal, bpm: 100 + Math.floor(Math.random() * 16), duration: 80, vibe: "normal", gender: female ? "female" : "female",
    caption: "cheerful Hindi nursery-rhyme kids song, bright ukulele, xylophone, claps, light dholak, playful flute, simple catchy melody, warm sweet female lead singing slowly with very clear Hindi diction, happy kids chorus repeating the hook",
    lyrics: blocks.join("\n\n"), lines, imgExplicit: true, hl: main.name.split(" ")[0], img: shots.map(s => "commons:" + s), hero: main.look, heroName: main.name,
    sceneTitles: O.sceneTitles, eraLook: look, imgLook: look, facts: { subject: heroWord, mode: "fiction" }, madeForKids: true, ytLane: "kids_song", seed: S.id,
    pov: O.yt.title.split("|")[0].trim(), cta: "गाना पसंद आया? कमेंट में बताओ 👇",
    yt: { title: O.yt.title, tags: ytTags, hashtags, playlist: "Kids Songs – Kya Scene Hai?", description: ytDesc } });
  c.fx = Object.assign({}, c.fx, { particles: "kidsemoji", grain: 0, bright: 1.08, sat: 1.15 });
  for (const k of ["packId", "refCard", "refImg", "clipFrames", "clipDir", "songFile"]) delete c[k];
}
fs.writeFileSync("content/" + file, JSON.stringify(c, null, 1));
fs.appendFileSync(usedF, S.id + "\n");
console.error(`🧒 New kids ${kind}: ${S.idea} → ${file}`);
console.log(file);
