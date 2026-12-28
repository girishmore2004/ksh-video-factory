// Builds a finished story-song (lyrics + scene map + look + SEO) from the curated yodha library (tools/packs/packs.json)
// using the exact recipe of the Tanaji video: hook first, 24 lines, one scene per story beat, era-locked look, high-energy vocals.
import fs from "fs";
const [slotArg = "0", noArg] = process.argv.slice(2), slot = +slotArg, n = +(noArg || process.env.VIDEO_NO || 0);
const packs = JSON.parse(fs.readFileSync("tools/packs/packs.json", "utf8"));
const used = fs.existsSync("content/packs_used.txt") ? fs.readFileSync("content/packs_used.txt", "utf8").split(/\s+/).filter(Boolean) : [];
// alternate epic (Mahabharata/Ramayana) and history so every day has both
const epic = packs.filter(p => p.legend && !used.includes(p.id)), hist = packs.filter(p => !p.legend && !used.includes(p.id));
const order = []; for (let i = 0; i < Math.max(epic.length, hist.length); i++) { if (hist[i]) order.push(hist[i]); if (epic[i]) order.push(epic[i]); }
const P = order[slot]; if (!P || !n) { console.error("no curated pack left for slot", slot); process.exit(3); }
const base = JSON.parse(fs.readFileSync("content/v003.json", "utf8"));
for (const k of ["refCard", "refImg", "clipFrames", "clipDir", "motion", "__seed"]) delete base[k];
const V = String(n).padStart(3, "0"), slug = (s) => s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 40);
const S = [["Chorus", "[Chorus - anthemic]", P.hook.slice(0, 2), [4, 4]], ["Intro", "[Intro - spoken]", P.intro, [0, 0]], ["Verse", "[Verse - storytelling]", P.v1, [1, 1, 2, 2]],
  ["Build-up", "[Build - building energy]", P.build, [3, 3]], ["Chorus", "[Chorus - anthemic]", P.hook, [4, 4, 4, 4]], ["Verse", "[Verse - storytelling]", P.v2, [5, 5, 6, 6]],
  ["Bridge", "[Bridge - powerful belting]", P.bridge, [7, 7]], ["Chorus", "[Chorus - anthemic]", P.hook, [4, 4, 4, 4]]];
const blocks = [], lines = [];
for (const [sec, tag, ls, im] of S) { blocks.push(tag + "\n" + ls.map(l => l[0]).join("\n")); ls.forEach((l, i) => lines.push({ hi: l[0], sec, img: im[i], ro: l[1] })); }
const songEn = P.yt.title.split(":")[0].trim();
const c = Object.assign(base, {
  title: `🎬 Video ${n}: ${songEn}`, fileName: `video-${V}-${slug(P.subject)}-itihaas`, songTitle: P.heroName, songEn,
  genre: "itihaas", style: "song", bpm: P.bpm, key: "D minor", duration: 105, vibe: "fast", gender: /female lead/.test(P.caption) ? "female" : "male",
  caption: P.caption, lyrics: blocks.join("\n\n"), lines, imgExplicit: true, hl: P.heroName.split(" ")[0], pov: P.pov, cta: P.cta,
  img: P.scenes.map(s => "commons:" + s), hero: P.hero, heroName: P.heroName, sceneTitles: P.sceneTitles, eraLook: P.eraLook,
  facts: { subject: P.subject, mode: P.legend ? "epic" : "history", source: "https://en.wikipedia.org/wiki/" + P.wiki, ...P.facts },
  yt: { title: P.yt.title, tags: P.yt.tags, hashtags: P.yt.hashtags, playlist: P.legend ? "Mahabharat & Ramayan Ki Kahaniyan" : "Itihaas Ke Yodha",
    description: P.yt.desc + `\n\n📜 ${P.legend ? "ये गाना महाकाव्य (" + (/Ram|Jatayu|Angad|Ayodhya|Lanka|Lakshman|Shabari|Sugriv|Vibhish|Hanuman|Ramayan/.test(P.subject + P.eraLook + (P.wiki || "")) ? "रामायण" : "महाभारत") + ") की कथा पर आधारित रचनात्मक प्रस्तुति है।" : "Historical note: ये इतिहास पर आधारित रचनात्मक प्रस्तुति है; लोककथाएँ 'कहते हैं' से अलग बताई गई हैं।"} Source: Wikipedia – ${P.wiki.replace(/_/g, " ")}\n\nMusic & vocals: AI-generated. Lyrics: Kya Scene Hai? (original).` },
  packId: P.id,
});
fs.writeFileSync(`content/v${V}.json`, JSON.stringify(c, null, 1));
fs.appendFileSync("content/packs_used.txt", P.id + "\n");
console.error(`📚 Curated yodha song: ${P.subject} (${P.legend ? "epic" : "history"}) → v${V}.json`);
console.log(`v${V}.json`);
