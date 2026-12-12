// Writes a brand-new video idea with GitHub Models (free with the workflow's GITHUB_TOKEN). Falls back to the content bank.
// usage: node tools/new_idea.mjs <song|shayari|other> <random|slow|normal|fast>  -> prints the new content file name
import fs from "fs";
const [type = "song", vibeIn = "random", themeArg = ""] = process.argv.slice(2);
const theme = themeArg === "" ? Math.floor(Math.random() * 6) : +themeArg;
const pickR = (a) => a[Math.floor(Math.random() * a.length)], rnd = (a, b) => a + Math.floor(Math.random() * (b - a + 1));
const speed = vibeIn === "random" ? pickR(["slow", "normal", "fast"]) : vibeIn;
const index = JSON.parse(fs.readFileSync("content/index.json", "utf8"));
const used = index.filter(x => x.type === type).map(x => x.title);

// ---- vibes: every run picks a different sound / pace ----
const SONG_VIBES = {
  slow: [["Hindi lofi chill, soft breathy vocals, Rhodes piano, dusty lofi drums, vinyl crackle, rain ambience, mellow", 70, 80],
         ["Hindi sad piano ballad, emotional vocals, grand piano, cello, soft strings, cinematic reverb", 62, 72],
         ["Hindi sufi soul, soulful vocals, harmonium, tabla, soft strings, spiritual, slow build", 72, 84],
         ["Hindi acoustic unplugged, intimate vocals, fingerpicked guitar, soft bansuri, warm", 74, 86]],
  normal: [["Hindi romantic pop, sweet vocals, acoustic guitar, soft synths, clean pop drums, catchy melody", 88, 100],
           ["Hindi indie folk pop, warm vocals, strummed guitar, claps, ukulele, light percussion, feel-good", 90, 104],
           ["Hindi ghazal pop fusion, smooth vocals, piano, sitar touches, soft beat, elegant", 84, 96],
           ["Hindi R&B pop, smooth vocals, groovy bass, finger snaps, modern drums, warm pads", 88, 98]],
  fast: [["Punjabi bhangra pop, energetic vocals, dhol, tumbi, punchy drums, party vibe, hype ad-libs", 100, 112],
         ["Hindi dance pop EDM, powerful vocals, four-on-the-floor kick, big synth drops, festival energy", 120, 128],
         ["Hindi hip-hop, confident rap verses with sung hook, hard 808s, trap hi-hats, street vibe", 88, 96],
         ["Gujarati garba dance pop, festive vocals, dhol, shehnai, fast claps, celebratory", 112, 124],
         ["Hindi rock anthem, powerful vocals, electric guitars, live drums, stadium energy", 118, 132]],
};
const IDEA = (process.env.IDEA || "").trim();
const OWN = IDEA.split(/\s*(?:\/|\n|\|)\s*/).filter(Boolean), ownLines = OWN.length >= 4 ? OWN : null;
const ANGLES = ["college / hostel life", "family and ghar", "first love and crushes", "office hustle and Monday mood", "festivals and shaadi season", "travel, trains and bus journeys",
  "friendship and yaari", "small-town dreams", "monsoon and chai", "phone, social media and modern love", "mother and father", "self-belief and comeback"];
const angle = process.env.ANGLE ? ANGLES[+process.env.ANGLE % ANGLES.length] : pickR(ANGLES);
// what India is searching TODAY (Google Trends RSS) + season — so ideas feel current, not generic
let TRENDS = [];
try { const x = await (await fetch("https://trends.google.com/trending/rss?geo=IN", { signal: AbortSignal.timeout(15000) })).text(); TRENDS = [...x.matchAll(/<item>\s*<title>([^<]+)<\/title>/g)].map(m => m[1]).slice(0, 20); } catch {}
const MONTH = new Date().toLocaleString("en-IN", { month: "long", timeZone: "Asia/Kolkata" });
const SEASON = { December: "winter, shaadi season, New Year countdown, Christmas, foggy mornings, exam prep", January: "winter, Makar Sankranti kites, new-year resolutions, board exam pressure",
  February: "Valentine week, spring, exam season", March: "Holi, exams ending, summer starting", April: "summer heat, results, IPL", May: "summer vacation, mango season, IPL finals",
  June: "first monsoon rain, college admissions", July: "monsoon, chai and pakode", August: "Independence Day, Raksha Bandhan, monsoon", September: "Ganesh Chaturthi, teachers day",
  October: "Navratri garba, Dussehra, festive shopping", November: "Diwali, chhath, wedding season starts" }[MONTH] || "";
const TREND_NOTE = `It is ${MONTH} in India (${SEASON}). Today's top Google searches in India: ${TRENDS.join(", ") || "n/a"}. Make it feel like THIS week: borrow the mood/moment of one trend or the season, but NEVER use real people's names, brands, team names, or news claims.`;
if (TRENDS.length) console.error("📈 Trending aaj:", TRENDS.slice(0, 8).join(" | "));
const userAsk = ownLines ? `IMPORTANT: the user wrote their own lines — use them EXACTLY, word for word, in this order: ${ownLines.join(" / ")}`
  : IDEA ? `IMPORTANT: the user asked for this topic/idea — the whole piece must be about it: "${IDEA}"` : "";
if (IDEA) console.error(ownLines ? `✍ Aapki apni ${ownLines.length} lines use hongi` : `✍ Aapka topic: ${IDEA}`);
const KEYS = ["C major", "D major", "E minor", "A minor", "G major", "F major", "B minor", "D minor"];

let ask = async function (system, user) {
  const tok = process.env.GITHUB_TOKEN; if (!tok) throw new Error("no GITHUB_TOKEN");
  const tries = [["https://models.github.ai/inference/chat/completions", "openai/gpt-4.1"], ["https://models.github.ai/inference/chat/completions", "openai/gpt-4o"],
    ["https://models.inference.ai.azure.com/chat/completions", "gpt-4o"], ["https://models.github.ai/inference/chat/completions", "openai/gpt-4o-mini"],
    ["https://models.inference.ai.azure.com/chat/completions", "gpt-4o-mini"]];
  for (const [url, model] of tries) {
    try {
      const r = await fetch(url, {
        method: "POST", headers: { Authorization: "Bearer " + tok, "Content-Type": "application/json", Accept: "application/json", "X-GitHub-Api-Version": "2022-11-28" },
        body: JSON.stringify({ model, temperature: 1.0, response_format: { type: "json_object" }, messages: [{ role: "system", content: system }, { role: "user", content: user }] }) });
      const txt = await r.text();
      if (!r.ok) { console.error(model, url, r.status, txt.slice(0, 200)); continue; }
      let j; try { j = JSON.parse(txt); } catch { console.error(model, url, "non-JSON reply:", r.status, r.headers.get("content-type"), txt.slice(0, 200)); continue; }
      let c = j.choices[0].message.content.trim().replace(/^```(json)?|```$/g, "");
      console.error("idea by", model); return JSON.parse(c);
    } catch (e) { console.error(model, url, e.message); }
  }
  // free public fallback (no key): Pollinations OpenAI-compatible endpoint (limit: 1 reply / 45 s per server)
  for (let k = 0; k < 4; k++) {
    try {
      const r = await fetch("https://text.pollinations.ai/openai", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: "openai", seed: Math.floor(Math.random() * 1e9), response_format: { type: "json_object" }, messages: [{ role: "system", content: system }, { role: "user", content: user }] }) });
      const txt = await r.text();
      if (!r.ok) { const w = +((txt.match(/after (\d+)s/) || [])[1] || 30) + 3; console.error(`pollinations ${r.status} — ${w}s ruk ke dobara`); await new Promise(z => setTimeout(z, w * 1000)); continue; }
      const j = JSON.parse(txt); const c = j.choices[0].message.content.trim().replace(/^```(json)?|```$/g, "");
      console.error("idea by pollinations"); return JSON.parse(c);
    } catch (e) { console.error("pollinations", e.message); await new Promise(z => setTimeout(z, 20000)); }
  }
  throw new Error("AI writer not reachable");
}
const SYS = "Write content that feels TRENDING on Indian YouTube Shorts/Instagram Reels right now and that every kind of viewer (students, parents, office-goers, village and city, all ages) instantly relates to — everyday situations, universal feelings, catchy hooks in the first second. You are a top Hindi lyricist, shayar and YouTube Shorts script writer for the channel 'Kya Scene Hai?'. Write 100% ORIGINAL text (never copy or closely paraphrase any existing song, poem or shayari). Natural spoken Hindi/Urdu in Devanagari, simple words that every Indian understands, strong emotion, rhyme and rhythm. Output only valid JSON.";
const MOODS = ["love", "sad", "maa", "dosti", "zindagi", "yaad", "sufi"];
const slug = (s) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30) || "naya";
const nextNum = (prefix, start) => { if (process.env.SLOT && process.env.RUN_NO) return +process.env.RUN_NO * 10 + +process.env.SLOT; let n = start; while (fs.existsSync(`content/${prefix}${String(n).padStart(2, "0")}.json`)) n++; return n; };

async function makeSong() {
  const [style, lo, hi] = pickR(SONG_VIBES[speed]), bpm = rnd(lo, hi), key = pickR(KEYS);
  const mood = speed === "fast" ? pickR(["love", "dosti", "zindagi"]) : pickR(MOODS);
  const j = await ask(SYS, `Write a NEW original Hindi song for a 60-second YouTube Short.
Mood/theme: ${mood}. Music: ${style}, ${bpm} BPM (${speed} pace). The singer starts at second 0 with the chorus, so the chorus must be an instant, catchy hook.
Avoid these already-used titles/themes: ${used.join(" | ") || "none"}. ${TREND_NOTE}\nPick a fresh, specific everyday Indian situation from this world: ${angle}.
${userAsk} (chorus = user lines 1-4, verse = lines 5-8 if given)
Return JSON: {"title_hi": "2-3 word Hindi title", "title_en": "same in Roman", "gender": "male|female", "chorus": [4 short lines, 5-8 words each, rhyming, singable],
"verse": [4 short lines, vivid images], "hl": "one key word from the chorus", "cta": "short Hindi call-to-action for comments",
"img": [6 vivid English scene descriptions for cinematic AI images matching each part of the lyrics (setting, light, emotion; Indian everyday life; no real people, no text)]}`);
  if (ownLines) { j.chorus = ownLines.slice(0, 4); j.verse = ownLines.length >= 8 ? ownLines.slice(4, 8) : j.chorus; }
  const n = nextNum("song", 13), parts = [["Chorus", j.chorus], ["Verse", j.verse], ["Chorus", j.chorus]];
  const lyrics = parts.map(([p, ls]) => `[${p}]\n` + ls.join("\n")).join("\n\n") + "\n\n[Outro]";
  const imgs = (j.img || []).slice(0, 8);
  const lines = parts.flatMap(([p, ls], si) => ls.map((l, k) => ({ hi: l, sec: p, img: (si * 2 + Math.floor(k / 2)) % Math.max(1, imgs.length) })));
  return [`song${n}.json`, { title: `🎵 Song ${n}: ${j.title_en} (${j.title_hi})`, style: "song", mood, gender: j.gender === "female" ? "female" : "male",
    fileName: `song-${n}-${slug(j.title_en)}-${speed}`, songTitle: j.title_hi, songEn: j.title_en, takhallus: "Kya Scene Hai? · Original Song",
    bpm, key, duration: 60, lang: "hi", vibe: speed, caption: `${style}, ${bpm} BPM, ${key}`, lyrics, lines, hl: j.hl, img: imgs.map(q => "commons:" + q),
    cta: j.cta, theme, scenes: [] }];
}
const tts = (hi) => hi.includes(",") ? hi.replace(/,\s*/, "... ") : hi.split(" ").map((w, i) => i === 2 ? w + "..." : w).join(" ");
async function makeShayari() {
  const mood = pickR(MOODS.filter(m => m !== "sufi")), gender = pickR(["male", "female"]);
  const j = await ask(SYS, `Write a NEW original 2-sher Hindi/Urdu shayari for a 40-second YouTube Short. Mood: ${mood}. Pace: ${speed}.
Avoid these already-used ideas: ${used.join(" | ") || "none"}. ${TREND_NOTE}\nUse a fresh, specific, relatable image (not generic) from this world: ${angle}.
${userAsk} (sher1 = user lines 1-2, sher2 = lines 3-4 if given)
Return JSON: {"title_en": "3-4 word Roman title", "tag": "one word Roman tag like dard/mohabbat/maa/dosti/zindagi/yaad",
"hook": {"hi": "one curious question line in Devanagari", "ro": "Roman"},
"sher1": [{"hi": "misra 1", "ro": "Roman", "hl": "key word from misra"}, {"hi": "misra 2 (rhymes)", "ro": "Roman", "hl": "key word"}],
"sher2": [same shape, punchline sher], "outro": {"big": "short Hindi question for comments with 1 emoji", "sub": "Roman sub-line", "tts": "Hindi line to speak"},
"img": [[2 English photo search phrases] x 6 — for hook, misra1, misra2, misra3, misra4, outro]}`);
  const I = j.img || [], g = (k) => (I[k] && I[k].length ? I[k] : I[0] || ["night sky"]).slice(0, 2).map(q => "commons:" + q);
  const H = { type: "cHook", img: g(0), data: { tag: j.tag, text: j.hook.hi, ro: j.hook.ro }, tts: tts(j.hook.hi), caption: j.hook.ro, pause: 0.6 };
  const M = (img, ls, p) => ({ type: "cSher", img, data: { lines: ls.map(l => ({ hi: l.hi, ro: l.ro, hl: l.hl })) }, tts: tts(ls[ls.length - 1].hi), caption: ls[ls.length - 1].ro, pause: p });
  if (ownLines) { const own = (k, x) => Object.assign({}, x || {}, { hi: ownLines[k], ro: (x && x.ro) || ownLines[k], hl: (x && x.hl) || ownLines[k].split(" ")[0] }); j.sher1 = [own(0, j.sher1[0]), own(1, j.sher1[1])]; j.sher2 = [own(2, j.sher2[0]), own(3, j.sher2[1])]; }
  const [a, b] = j.sher1, [c, d] = j.sher2, n = nextNum("sh", 13);
  const rate = { slow: -9, normal: -3, fast: 3 }[speed], sbpm = { slow: 54, normal: 66, fast: 80 }[speed];
  return [`sh${n}.json`, { title: `Shayari ${n}: ${j.title_en}`, fileName: `shayari-${n}-${slug(j.title_en)}-${speed}`, style: "cinematic", mood, gender,
    takhallus: "Kya Scene Hai?", theme, reciteRate: rate, scoreBpm: sbpm, vibe: speed, edgePitchM: -3, edgePitchF: 0, tag: "#" + j.tag + "shayari",
    scenes: [H, M(g(1), [a], 0.9), M(g(2), [a, b], 1.3), M(g(3), [c], 0.9), M(g(4), [c, d], 1.4),
      { type: "cOutro", img: g(5), data: { big: j.outro.big, sub: j.outro.sub }, tts: j.outro.tts, caption: j.outro.big, pause: 1.0 }] }];
}
async function makeOther() {
  const j = await ask(SYS + " For business case studies use ONLY well-established, widely reported facts; avoid exact numbers unless you are certain; no rumours.",
`Write a NEW 60-second Hindi YouTube Short "Case Study" about a famous, well-documented business success or failure (India or world). Pace: ${speed}.
Do not repeat these: ${used.join(" | ")}.
${userAsk}
Return JSON: {"title": "Roman title", "hook": {"l1": "Roman 3-5 words", "l2": "BIG Roman 2-4 words", "l3": "Roman subtitle", "tts": "Devanagari spoken hook (curiosity)", "ro": "Roman of tts"},
"scenes": [5 items: {"year": "year or short label", "head": "Roman headline 3-6 words", "sub": "Roman sub-line", "tts": "Devanagari narration 1-2 sentences", "ro": "Roman of tts", "img": [2 English photo search phrases]}],
"lesson": {"items": [[ "Roman word", "Roman 2-4 words"] x3], "tts": "Devanagari lesson", "ro": "Roman"}, "cta": {"tts": "Devanagari question + follow ask", "ro": "Roman"},
"hook_img": [2 English photo search phrases]}`);
  const n = nextNum("cs", 22), c = (q) => (q || []).slice(0, 2).map(x => "commons:" + x);
  const sc = [{ type: "storyTitle", light: true, img: c(j.hook_img), data: { ep: `CASE ${n}`, series: "CASE STUDY ANALYSIS", l1: j.hook.l1, l2: j.hook.l2, l3: j.hook.l3 }, tts: j.hook.tts, caption: j.hook.ro },
    ...j.scenes.slice(0, 5).map(s => ({ type: "story", light: true, img: c(s.img), data: { year: s.year, head: s.head, sub: s.sub, hl: true }, tts: s.tts, caption: s.ro })),
    { type: "points", img: c(j.hook_img), data: { title: "Sabak", items: j.lesson.items.slice(0, 3) }, tts: j.lesson.tts, caption: j.lesson.ro },
    { type: "cta", img: c(j.hook_img), data: { t1: "Aisi kahaniyan", t2: "ROZ NAYI", t3: "Case Study Series", btn: "FOLLOW KARO", sub: "Comment: aapka sabak?" }, tts: j.cta.tts, caption: j.cta.ro }];
  return [`cs${n}.json`, { title: `Case Study ${n}: ${j.title}`, fileName: `case-study-${n}-${slug(j.title)}-${speed}`, gapSec: 0.25, kokoroSpeed: 1.12, fx3d: true, theme,
    paceRate: { slow: 10, normal: 20, fast: 28 }[speed], vibe: speed, scenes: sc }];
}
try {
  const [file, cfg] = await (type === "song" ? makeSong() : type === "shayari" ? makeShayari() : makeOther());
  fs.writeFileSync("content/" + file, JSON.stringify(cfg, null, 1));
  index.push({ file, type, title: cfg.title, vibe: speed, ai: true }); fs.writeFileSync("content/index.json", JSON.stringify(index, null, 1));
  console.error(`✨ Naya idea (${speed}): ${cfg.title}`); console.log(file);
} catch (e) {
  if (ownLines && (type === "song" || type === "shayari")) {
    const asJ = type === "song" ? { title_hi: ownLines[0].split(/[ ,]/).slice(0, 2).join(" "), title_en: "Meri Kahani", gender: "male", chorus: ownLines.slice(0, 4), verse: ownLines.length >= 8 ? ownLines.slice(4, 8) : ownLines.slice(0, 4), hl: ownLines[0].split(" ")[0], cta: "कमेंट में बताओ, कैसा लगा?", img: ["Indian city night", "sunset India", "rain window", "village road India", "tea cup", "sky clouds"] }
      : { title_en: "Meri Shayari", tag: "dil", hook: { hi: ownLines[0], ro: ownLines[0] }, sher1: [{ hi: ownLines[0] }, { hi: ownLines[1] }], sher2: [{ hi: ownLines[2] }, { hi: ownLines[3] }], outro: { big: "कैसी लगी? 👇", sub: "Comment karo", tts: "कैसी लगी? कमेंट करो।" }, img: [["night sky"], ["rain window"], ["empty road"], ["city lights"], ["sunset"], ["night sky"]] };
    globalThis.__offline = asJ;
  }
  if (globalThis.__offline) { try { ask = async () => globalThis.__offline; const [file, cfg] = await (type === "song" ? makeSong() : makeShayari()); fs.writeFileSync("content/" + file, JSON.stringify(cfg, null, 1)); index.push({ file, type, title: cfg.title, vibe: speed }); fs.writeFileSync("content/index.json", JSON.stringify(index, null, 1)); console.error("✍ Aapki lines se video (AI ke bina)"); console.log(file); process.exit(0); } catch (e2) { console.error(e2.message); } }
  console.error("⚠ Naya idea nahi likh paya (" + e.message + ") — content bank se agla idea");
  const made = fs.existsSync("made.txt") ? fs.readFileSync("made.txt", "utf8").split(/\s+/) : [];
  const taken = (process.env.PICKED || "").split(",");
  const pool = index.filter(x => x.type === type && !taken.includes(x.file));
  const f = pool.filter(x => !made.includes(x.file))[0] || pool.sort((a, b) => made.lastIndexOf(a.file) - made.lastIndexOf(b.file))[0] || index.filter(x => x.type === type)[0];
  console.log(f.file);
}
