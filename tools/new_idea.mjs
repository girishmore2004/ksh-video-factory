// Writes a brand-new video idea with GitHub Models (free with the workflow's GITHUB_TOKEN). Falls back to the content bank.
// usage: node tools/new_idea.mjs <song|shayari|other> <random|slow|normal|fast>  -> prints the new content file name
import fs from "fs";
import { GENRES, ORDER } from "./genres.mjs";
import { pickStory, CRAFT, COMEDY, RAP, EPIC } from "./stories.mjs";
import { HS_SYSTEM, HS_STEPS, MODE, pickSubject, research } from "./historical_soul.mjs";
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
// each of the 5 daily videos gets a DIFFERENT seasonal hook (or none) — so not every song is about the same fog/winter
const SEAS = SEASON.split(/,\s*/).filter(Boolean), SL = +(process.env.SLOT || Math.floor(Math.random() * 8));
const SEASON_ONE = SL % 2 === 1 ? "" : SEAS[(Math.floor(Date.now() / 86400000) + SL) % Math.max(1, SEAS.length)] || "";
const TREND_NOTE = `It is ${MONTH} in India.${SEASON_ONE ? ` Optional seasonal touch (use lightly, max one line): ${SEASON_ONE}.` : " Do NOT build it around weather or season."} Avoid overused motifs: fog/kohra/dhundh, rain on window, 2 AM, chai — unless they are the actual story. Today's top Google searches in India: ${TRENDS.join(", ") || "n/a"} (only borrow a mood/moment if it naturally fits). NEVER use real people's names, brands, team names, or news claims.`;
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
  for (let k = 0; k < 12; k++) {
    try {
      const r = await fetch("https://text.pollinations.ai/openai", { method: "POST", headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ model: "openai", seed: Math.floor(Math.random() * 1e9), response_format: { type: "json_object" }, messages: [{ role: "system", content: system }, { role: "user", content: user }] }) });
      const txt = await r.text();
      if (!r.ok) { const w = +((txt.match(/after (\d+)s/) || [])[1] || 30) + 3; console.error(`pollinations ${r.status} — ${w}s ruk ke dobara`); await new Promise(z => setTimeout(z, w * 1000)); continue; }
      const j = JSON.parse(txt); const c = j.choices[0].message.content.trim().replace(/^```(json)?|```$/g, "");
      const o = JSON.parse(c.slice(c.indexOf("{"), c.lastIndexOf("}") + 1)); // the model sometimes adds a sentence around the JSON
      console.error("idea by pollinations"); return o;
    } catch (e) { console.error("pollinations", e.message); await new Promise(z => setTimeout(z, 30000 + k * 5000)); }
  }
  throw new Error("AI writer not reachable");
}
const SYS = "Write content that feels TRENDING on Indian YouTube Shorts/Instagram Reels right now and that every kind of viewer (students, parents, office-goers, village and city, all ages) instantly relates to — everyday situations, universal feelings, catchy hooks in the first second. You are a top Hindi lyricist, shayar and YouTube Shorts script writer for the channel 'Kya Scene Hai?'. Write 100% ORIGINAL text (never copy or closely paraphrase any existing song, poem or shayari). Natural spoken Hindi/Urdu in Devanagari, simple words that every Indian understands, strong emotion, rhyme and rhythm. Output only valid JSON.";
const MOODS = ["love", "sad", "maa", "dosti", "zindagi", "yaad", "sufi"];
const slug = (s) => s.toLowerCase().normalize("NFKD").replace(/[^a-z0-9]+/g, "-").replace(/^-|-$/g, "").slice(0, 30) || "naya";
const nextNum = (prefix, start) => { if (process.env.SLOT && process.env.RUN_NO) return +process.env.RUN_NO * 10 + +process.env.SLOT; let n = start; while (fs.existsSync(`content/${prefix}${String(n).padStart(2, "0")}.json`)) n++; return n; };

// song categories: every day 5 different ones (rotates daily), or the one the user picked
const CATS = {
  motivational: { mood: "zindagi", speed: ["normal", "fast"], playlist: "Motivational Songs", styles: [["Hindi cinematic motivational anthem, powerful emotional vocals, piano build, huge drums, choir, strings, goosebumps chorus", 90, 104]],
    brief: "a motivational journey song inspired by the REAL struggle-to-success journeys of famous Indians (sport, science, business, army, small-town heroes) — tell the journey universally (poverty, rejection, night study, first win) WITHOUT naming any real person" },
  sports: { mood: "zindagi", speed: ["fast"], playlist: "Sports Anthems", styles: [["Hindi stadium sports anthem, chanting crowd vocals, stomps and claps, dhol, big drums, electric guitar riff, victory energy", 116, 128]],
    brief: "a sports anthem for the team spirit of Indian fans and players (cricket, kabaddi, hockey, athletics) — last over, comeback, tiranga in the stands; no real team or player names" },
  romance: { mood: "love", speed: ["slow", "normal"], playlist: "Romantic Songs", styles: [["Hindi romantic Bollywood ballad, tender male and female duet vocals, acoustic guitar, strings, soft piano, dreamy", 80, 94]],
    brief: "a fresh romantic song about a very specific modern Indian love moment" },
  horror: { mood: "sad", speed: ["slow", "normal"], playlist: "Horror Songs", styles: [["Hindi dark horror folk, eerie whispery female vocals, haunting lullaby melody, creaking strings, low drones, ghostly choir, suspense hits", 70, 84]],
    brief: "a spooky, goosebumps horror song (haunted haveli, midnight highway, old well, purani doll) — scary but fun, no gore" },
  funny: { mood: "dosti", speed: ["fast", "normal"], playlist: "Funny Songs", styles: [["Hindi comedy desi pop, playful expressive vocals, quirky brass, ukulele, bouncy drums, funny sound effects feel", 100, 116]],
    brief: "a hilarious desi comedy song about a super-relatable situation (mummy ki chappal, slow WiFi, Monday office, shaadi ke rishtedaar, exam night) — clean family humour" },
  dj: { mood: "dosti", speed: ["fast"], playlist: "DJ Night & Party", styles: [["Hindi Punjabi DJ party anthem, rockstar energetic vocals, heavy bass drops, EDM synths, dhol, hype crowd shouts, club banger", 122, 128],
                                                                    ["Hindi rockstar party rock, raspy powerful vocals, distorted guitars, live drums, crowd chant, stage energy", 124, 136]],
    brief: "a DJ-night / rockstar party anthem everyone dances to at weddings and college fests" },
  heartbreak: { mood: "sad", speed: ["slow"], playlist: "Sad Songs", styles: [["Hindi sad heartbreak ballad, raw emotional vocals, piano, cello, slow strings, rain", 64, 74]], brief: "a heartbreak song about a specific modern situation" },
  family: { mood: "maa", speed: ["slow", "normal"], playlist: "Family Songs", styles: [["Hindi emotional family song, warm vocals, acoustic guitar, bansuri, soft strings", 74, 88]], brief: "an emotional song about maa, papa, bhai-behen or dadi" },
};

const DAY = Math.floor(Date.now() / 86400000), SLOTN = +(process.env.SLOT || Math.floor(Math.random() * 8));
let catKey = GENRES[process.env.CATEGORY] ? process.env.CATEGORY : ORDER[(DAY * 5 + SLOTN) % ORDER.length];
async function makeSong() {
  const G = GENRES[catKey];
  // ---- Historical Soul: choose a real subject, research it live, decide its story MODE (war / sacrifice / romance / devotion / legacy) ----
  const HSUB = catKey === "itihaas" ? pickSubject(used, DAY * 7 + SLOTN * 3) : null, HM = HSUB ? MODE[HSUB.mode] : null;
  const ranges = HSUB && /romance|devotion/.test(HSUB.mode) ? [[72, 88]] : HSUB && HSUB.mode === "legacy" ? [[88, 100]] : HSUB && /war|sacrifice/.test(HSUB.mode) ? [[126, 142]] : G.bpm;
  const range = vibeIn === "slow" ? ranges[0] : vibeIn === "fast" ? ranges[ranges.length - 1] : pickR(ranges);
  const bpm = rnd(range[0], range[1]), key = pickR(G.keys), style = HM ? pickR(HM.captions) : pickR(G.captions), mood = G.mood;
  if (HSUB) console.error(`🏛 Historical Soul: ${HSUB.name} · mode ${HSUB.mode}`);
  const sp = bpm < 90 ? "slow" : bpm < 115 ? "normal" : "fast";
  console.error(`🎼 Genre: ${catKey} · ${bpm} BPM · ${key}`);
  const singer = /female/i.test(style) && !/male vocal/i.test(style.replace(/female/gi, '')) ? 'female' : /male/i.test(style) ? 'male' : 'any';
  // ---- writers' room, step 1: a real-feeling story with a meaning (not a topic) ----
  const [world, seed] = pickStory(catKey, DAY * 7 + SLOTN * 3 + Math.floor(Math.random() * 50));
  let brief = null, facts = null;
  if (HSUB) { // research → fact sheet → emotional map (replaces the generic story step)
    const text = await research(HSUB); console.error(`📚 Research: ${text.length} chars from Wikipedia`);
    try { facts = await ask(HS_SYSTEM, HS_STEPS.factSheet(HSUB, text)); console.error(`🧾 Fact sheet: ${(facts.confirmed || []).length} facts, ${(facts.legends || []).length} legends, ${(facts.do_not_use || []).length} avoid · emotion: ${facts.emotion_map && facts.emotion_map.main_emotion}`); }
    catch (e) { console.error("fact sheet skipped:", e.message); }
    brief = facts ? { subject: HSUB.name, mode: HSUB.mode, depict: HSUB.depict || "", era_look_hint: HSUB.look, ...facts } : { subject: HSUB.name, mode: HSUB.mode, era_look_hint: HSUB.look, note: HSUB.note || "" };
  }
  if (!HSUB) try {
    brief = await ask(SYS, `You are developing the STORY for an original Hindi ${catKey} song (60-second YouTube Short). Singer: ${singer}.
${IDEA ? `The user's topic (must be the story): "${IDEA}"` : `Story seed from the "${world}" world (use it as inspiration, invent your own people and details): ${seed}`}
Avoid these already-used ideas: ${used.slice(-40).join(" | ") || "none"}.
${catKey === "itihaas" ? "Retell this legendary story faithfully (widely known version only); name the hero; find the most cinematic, emotional moment." : "Make it feel like a TRUE story from an ordinary Indian life that millions have lived in some form. No real names or real events."}
Return JSON: {"who": "the main person (age, work/study, where they live, one habit)", "moment": "the exact moment the song happens (time, place, what is in their hands)",
"details": [4 concrete sensory details from that life], "conflict": "what hurts / what is at stake", "turn": "the twist or realisation near the end",
"truth": "the one universal truth of this story in one simple Hindi sentence (this becomes the chorus meaning)", "hook": "a fresh 3-5 word Hindi hook phrase, never used in any famous song",
"comment_question": "a question that makes viewers share their own version in comments"}`);
    console.error(`📖 Story: ${brief.who} | ${brief.moment} | truth: ${brief.truth} | hook: ${brief.hook}`);
  } catch (e) { console.error("story step skipped:", e.message); }
  const BRIEF = HSUB ? `HISTORICAL FACT SHEET + EMOTION MAP (the song must follow it; do_not_use items are forbidden): ${JSON.stringify(brief)}` : brief ? `STORY BRIEF (write the song from this; keep the hook): ${JSON.stringify(brief)}` : `Story seed: ${IDEA || seed}`;
  // ---- step 2: the song ----
  const j = await ask(HSUB ? HS_SYSTEM : SYS, `Write a NEW original Hindi song for a 60-second YouTube Short in the genre: ${catKey.toUpperCase()}.
Genre brief: ${G.brief}
Music: ${style}, ${bpm} BPM, ${key}. Singer voice: ${/female/i.test(style) && !/male vocal/i.test(style.replace(/female/gi, '')) ? 'female' : /male/i.test(style) ? 'male' : 'any'} (write the lyrics from this singer's point of view; the hero in the images must be the same gender). Song sections in order: ${G.scaffold.join(" → ")}. The first 3 seconds must already carry the hook / genre signature.
Avoid these already-used titles/themes: ${used.join(" | ") || "none"}. ${TREND_NOTE}
${BRIEF}
${CRAFT}
${catKey === "funny" ? COMEDY : catKey === "rap" ? RAP : catKey === "itihaas" ? (HSUB ? HS_STEPS.rules + (HSUB.depict ? "\nIMAGES: " + HSUB.depict : "") + "\nStory mode: " + HSUB.mode + " — do not force romance into war/devotion stories." : EPIC) : ""}
LYRIC RULES (very important — an AI singer will sing this, it skips lines that are long or awkward):
- simple everyday spoken Hindi (light Hinglish ok), grammatically correct, natural word order, every line makes sense on its own
- every line 6-10 syllables (rap bars 10-14), lines in the same position of a section have the SAME syllable count (±1) so the melody repeats; AABB rhyme ending on an open vowel (aa, ee, oo, e, o) that is nice to hold
- PRONUNCIATION: never use digits (write numbers as Hindi words); use common Hindi spellings (no Marathi-only letters like ळ, no rare Sanskrit or Persian words that an AI singer will mispronounce); keep names short and repeat a hard name only where it lands on a beat
- SIMPLE words a 12-year-old and a 60-year-old both understand; one core image/metaphor for the whole song; no adjective stacking
- the chorus repeats: line 1 = the hook (3-5 words), line 3 = the hook again (exact repeat); viewers must be able to sing it after one listen
- you may add one short echo in parentheses at the end of a chorus line, e.g. "(ओ हो)", sung as backing vocal
- NO stage directions, labels, speaker names, quotes, brackets, emojis or English words like "deadpan" inside any line
${userAsk} (chorus = user lines 1-4, verse = lines 5-8 if given)
Return JSON: {"title_hi": "1-3 word Hindi title (the hook word)", "title_en": "same in Roman", "gender": "male|female",
"intro": [1-2 very short opening lines for the first section (whisper / spoken / chant / hook teaser as the section tag says)],
"verse": [${catKey === "rap" ? "8 rap bars, 10-14 syllables each (verse 1)" : "4 short lines, 5-8 words, vivid specific details"}], ${catKey === "rap" ? '"verse2": [8 more rap bars, 10-14 syllables each — verse 2, the turn of the story],' : ""}, "chorus": [4 short rhyming singable lines, the hook repeated], "buildup": [2 short hype lines],
"bridge": [2 short lines, a twist or realisation], "break_line": "one short spoken/whispered line for the break (or empty)",
"pov": "first-frame text in Hinglish, max 9 words, starting with 'POV:' or 'Jab' or a time like 'Raat 3 baje…'",
"hl": "the hook word from the chorus", "cta": "short Hindi call-to-action for comments",
"hero": "${catKey === "itihaas" ? "the hero as a respectful SILHOUETTE in traditional ancient Indian attire/armour, e.g. young warrior silhouette, saffron dhoti, bronze armour, long hair, holding a bow — never a face close-up. " : ""}ONE main character in English, fixed look for every image: age, gender (match the singer), skin tone, hair, exact clothing colours — e.g. '22-year-old Indian man, short curly hair, light stubble, mustard hoodie, black jeans'",
"img": [8 different English shots${catKey === "itihaas" ? " (EPIC & RESPECTFUL: wide battlefield/landscape/fort/ocean shots, symbolic objects like a broken chariot wheel, bow, flag, torch, a ring; historical film stills with era-correct costume & architecture from the fact sheet; consistent characters; women only in fully covering era-correct attire, dignified poses; never depict gods or gurus as figures (use symbols); no gore; everyone fully clothed)" : ""} ${catKey === "sports" ? " (ACTION: real sports action at the peak moment — mid-swing, mid-air, sweat, motion blur, mud/dust flying, floodlights, crowd behind; correct kit and equipment for the sport; low angles)" : catKey === "romance" ? " (ROMANCE: soft natural light, two people framed with space between them, small gestures — hands almost touching, a shared earphone, a glance; consistent two characters; tasteful, fully clothed)" : ""} that tell the story line by line in order (what the hero is DOING + where + light + emotion; vary framing: wide, close-up, over-shoulder, detail of an object; keep the same hero; no real people, no text)],
${catKey === "itihaas" ? '"hero_name": "the hero\'s name in Devanagari, 1-3 words, as shown big on screen (e.g. संभाजी महाराज)", "scene_titles": [8 very short Hindi captions (1-3 words) one per image, e.g. place/moment like "चक्रव्यूह", "13वाँ दिन", "आख़िरी वार"; NO dates or numbers unless they are famous and certain],' : ""}
"yt_title": "YouTube Shorts title, 45-65 characters: start with the MAIN SEARCH KEYWORD (${catKey === "itihaas" ? "the hero's name in English letters, e.g. 'Tanaji Malusare'" : "the topic"}), then an emotional curiosity hook in Hinglish, 1 emoji max, no clickbait lies, no hashtags in the title (style: ${G.titleFormat})",
"yt_description": "line 1 = the hook sentence repeating the hero/topic name + main keyword (shows in search); lines 2-3 = the story in 2 short Hinglish sentences with 2-3 natural search phrases people type (e.g. '<hero> ki kahani', '<battle> history in hindi'); line 4 = this comment question: ${G.bait}",
"yt_tags": [12 YouTube tags people actually search, Hindi + English mix, e.g. '<hero> history', '<hero> ki kahani', '<battle> 1670', 'maratha history hindi', 'itihaas shorts'],
"hashtags": [exactly 6 hashtags without spaces: #shorts first, then 2 specific ones (the hero/topic name, the place/battle), then 3 broader ones from ${G.tags.slice(0, 4).join(" ")}]}`);
  // ---- step 3: tough editor — score and rewrite weak lines (keeps the JSON shape) ----
  if (!ownLines) try {
    const pick = (o) => ({ title_hi: o.title_hi, title_en: o.title_en, intro: o.intro, verse: o.verse, verse2: o.verse2, chorus: o.chorus, buildup: o.buildup, bridge: o.bridge, break_line: o.break_line, hl: o.hl });
    const ed = await ask(SYS, `You are a strict senior Hindi lyric editor. Judge these lyrics for a ${catKey} song (${bpm} BPM, singer ${singer}).
${BRIEF}
${CRAFT}
LYRICS JSON: ${JSON.stringify(pick(j))}
${catKey === "funny" ? COMEDY : catKey === "rap" ? RAP : catKey === "itihaas" ? EPIC : ""}
${HSUB ? HS_STEPS.qc + "\n" : ""}Score 1-10 each: story (concrete & real), depth (meaning that stays), hook (catchy & fresh), singability (6-10 syllables, rhyme, flow), language (correct, natural), originality (not like any existing song).
Then REWRITE every line that is generic, clichéd, grammatically wrong, too long, or does not move the story — keep the same JSON keys and the same number of lines per key. Keep the hook as the first chorus line.
Return JSON: {"scores": {...}, "notes": "one line", "lyrics": {same keys as LYRICS JSON}}`);
    const apply = (ed, tag) => { if (ed && ed.lyrics && Array.isArray(ed.lyrics.chorus) && ed.lyrics.chorus.length >= 2) {
      for (const k of ["title_hi", "title_en", "intro", "verse", "verse2", "chorus", "buildup", "bridge", "break_line", "hl"]) if (ed.lyrics[k] != null && (typeof ed.lyrics[k] === "string" ? ed.lyrics[k] : ed.lyrics[k].length)) j[k] = ed.lyrics[k];
      console.error(`✍ ${tag} scores: ${JSON.stringify(ed.scores || {})} — ${ed.notes || ""}`); return true; } return false; };
    if (apply(ed, "Editor draft-1") && Math.min(...Object.values(ed.scores || { a: 0 }).map(Number).filter(x => !isNaN(x))) < 8) {
      // second polish round on the rewritten lyrics
      try { const ed2 = await ask(SYS, `Second round. You are the same strict editor. These lyrics were already rewritten once; make them truly great (target 9/10 on every score; anything below 8 must change) while keeping the story, the hook and the same JSON keys/line counts.
${BRIEF}
${CRAFT}
${catKey === "funny" ? COMEDY : catKey === "rap" ? RAP : catKey === "itihaas" ? EPIC : ""}
LYRICS JSON: ${JSON.stringify(pick(j))}
Return JSON: {"scores": {...scores of YOUR final version...}, "notes": "one line", "lyrics": {same keys}}`); apply(ed2, "Editor final"); } catch (e) { console.error("editor round 2 skipped:", e.message); }
    }
  } catch (e) { console.error("editor step skipped:", e.message); }
  if (brief && brief.comment_question && !j.cta) j.cta = brief.comment_question;
  if (ownLines) { j.chorus = ownLines.slice(0, 4); j.verse = ownLines.length >= 8 ? ownLines.slice(4, 8) : j.chorus; }
  // clean lines: no stage directions / labels / quotes / brackets / emojis — the singer would sing them and the screen would show them
  const clean = (l) => String(l || "").replace(/\[[^\]]*\]|\([^)]*\)/g, " ").replace(/^\s*[^\s:]{1,14}\s*:\s*/u, "").replace(/["“”'‘’*_#]/g, "").replace(/[\u{1F300}-\u{1FAFF}\u{2600}-\u{27BF}]/gu, "").replace(/\s+/g, " ").trim();
  for (const k of ["intro", "verse", "verse2", "chorus", "buildup", "bridge"]) j[k] = (j[k] || []).map(clean).filter(Boolean);
  j.break_line = clean(j.break_line);
  let vn = 0;
  const kind = (tag) => (tag.match(/^\[\s*([a-z-]+)/i) || [, ""])[1].toLowerCase();
  const sec = (tag) => {
    const t = tag.toLowerCase();
    const k = kind(tag);
    if (k === "intro") return ["Intro", (j.intro || []).slice(0, 2)];
    if (k === "hook") return ["Chorus", (j.chorus || []).slice(0, 2)];
    if (k === "verse") { vn = (vn || 0) + 1; return ["Verse", vn === 2 && j.verse2 && j.verse2.length ? j.verse2 : j.verse]; }
    if (k === "chorus" || k === "drop") return [k === "drop" ? "Drop" : "Chorus", j.chorus];
    if (k === "build" || k === "build-up") return ["Build-up", (j.buildup || []).slice(0, 2)];
    if (k === "bridge") return ["Bridge", (j.bridge || []).slice(0, 2)];
    if (k === "break") return ["Break", !j.break_line ? [] : [j.break_line]];
    return ["Outro", []];
  };
  // line budget: an AI singer needs ~1.6 bars per line on slow songs, ~1.2 bars on fast ones — too many lines and it skips/rushes them
  const bar = 240 / bpm, budget = Math.round(60 / (bar * (catKey === "rap" ? (bpm > 120 ? 2 : 1) : bpm < 95 ? 1.6 : bpm < 115 ? 1.35 : 1.2)));
  let parts = (HM ? HM.scaffold : G.scaffold).map(tag => [tag, ...sec(tag)]);
  const count = () => parts.reduce((a, p) => a + p[2].length, 0);
  const drop = (re) => { for (let k = parts.length - 1; k > 0; k--) if (re.test(parts[k][0])) { parts.splice(k, 1); return true; } return false; };
  while (catKey !== "itihaas" && count() > budget + 1) {
    const choruses = parts.filter(p => /^\[(chorus|drop)/i.test(p[0])).length;
    if (drop(/^\[build/i) || drop(/^\[break/i)) continue;
    if (catKey === "rap") { const v6 = parts.find(p => /^\[verse/i.test(p[0]) && p[2].length > 6); if (v6) { v6[2] = v6[2].slice(0, 6); continue; } }
    if (choruses >= 3 && drop(/^\[(chorus|drop)/i)) continue;
    const vt = catKey === "rap" ? 4 : 2, v = parts.find(p => /^\[verse/i.test(p[0]) && p[2].length > vt); if (v) { v[2] = v[2].slice(0, vt); continue; }
    if (drop(/^\[bridge/i)) continue;
    break;
  }
  console.error(`📏 Line budget ${budget} for ${bpm} BPM → ${count()} lines`);
  const lyrics = parts.map(([tag, , ls]) => tag + (ls.length ? "\n" + ls.join("\n") : "")).join("\n\n");
  const imgs = (j.img || []).slice(0, 8), n = process.env.VIDEO_NO ? +process.env.VIDEO_NO : nextNum("song", 13), V = process.env.VIDEO_NO ? String(n).padStart(3, "0") : null;
  let li = 0; const lines = parts.flatMap(([, name, ls]) => ls.map(l => ({ hi: l, sec: name, img: Math.min(imgs.length - 1, Math.floor((li++) / 3)) })));
  console.error(`📝 ${lines.length} sung lines · hero: ${j.hero || '-'}`);
  // Hinglish (Roman) version of every line, shown under the Hindi so every viewer can read & sing along
  try {
    const uniq = [...new Set(lines.map(l => l.hi))];
    const tr = await ask("You transliterate Hindi song lyrics from Devanagari into natural casual Hinglish (Roman script) exactly as Indians type on WhatsApp/Instagram (e.g. 'Tere bina adhoori si lagti hai'). Do not translate. Output only valid JSON.",
      `Transliterate each line. Return JSON: {"ro": [same number of items, same order]}\nLINES: ${JSON.stringify(uniq)}`);
    if (tr && Array.isArray(tr.ro) && tr.ro.length === uniq.length) { const m = new Map(uniq.map((h, k) => [h, String(tr.ro[k] || "").trim()])); lines.forEach(l => l.ro = m.get(l.hi) || ""); console.error("🔤 Hinglish lines ✓ e.g. " + lines[0].ro); }
  } catch (e) { console.error("hinglish step skipped:", e.message); }
  return [V ? `v${V}.json` : `song${n}.json`, { title: V ? `🎬 Video ${n}: ${j.title_en} (${j.title_hi})` : `🎵 Song ${n}: ${j.title_en} (${j.title_hi})`, style: "song", mood, gender: j.gender === "female" ? "female" : "male",
    fileName: V ? `video-${V}-${slug(j.title_en)}-${catKey}` : `song-${n}-${slug(j.title_en)}-${catKey}`, songTitle: j.title_hi, songEn: j.title_en, takhallus: "Kya Scene Hai? · Original Song",
    bpm, key, duration: catKey === "itihaas" ? Math.max(60, Math.min(110, Math.round(lines.length * (240 / bpm) * (bpm < 95 ? 1.6 : 1.3) + 8))) : 60, lang: "hi", vibe: sp, genre: catKey, caption: style, captionFull: true, lyrics, lines, hl: j.hl, pov: j.pov,
    img: imgs.map(q => "commons:" + q), hero: facts && facts.characters && facts.characters.length && !(HSUB && HSUB.depict) ? facts.characters.slice(0, 2).map(c => `${c.name}: ${c.look}`).join("; ") + ", fully clothed in era-correct attire" : j.hero ? j.hero + (catKey === "itihaas" ? ", fully dressed in traditional upper-body garment and armour" : ", fully clothed") : "", heroName: j.hero_name || "", depictSymbols: !!(HSUB && HSUB.depict), eraLook: HSUB ? HSUB.look : "", facts: facts ? { subject: HSUB.name, mode: HSUB.mode, confirmed: facts.confirmed || [], legends: facts.legends || [], avoid: facts.do_not_use || [], source: "https://en.wikipedia.org/wiki/" + HSUB.wiki } : null, sceneTitles: Array.isArray(j.scene_titles) ? j.scene_titles.slice(0, 8).map(x => String(x).slice(0, 24)) : [], imgLook: G.look, fx: G.fx.scoreboard && !/cricket|क्रिकेट|ओवर|छक्का|विकेट|गेंद|बल्ला|over|wicket|six/i.test(JSON.stringify(j) + lyrics) ? Object.assign({}, G.fx, { scoreboard: false }) : G.fx, cta: j.cta, theme, category: catKey, scenes: [],
    yt: { tags: Array.isArray(j.yt_tags) ? j.yt_tags.slice(0, 15) : [], title: j.yt_title, description: (j.yt_description || "") + (HSUB ? `\n\n📜 Historical note: ye gaana ${HSUB.name} ki itihaas-par-aadharit kalpanatmak (creative) prastuti hai. ${HSUB.legend ? "Ye mahakavya/paramparik katha par aadharit hai." : ""}${HSUB.note ? " " + HSUB.note.replace(/^./, c => c.toUpperCase()) + "." : ""} Source: Wikipedia – ${HSUB.wiki.replace(/_/g, " ")}` : ""), hashtags: j.hashtags, playlist: "Kya Scene Hai? · " + G.playlist } }];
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
  const make = () => type === "song" ? makeSong() : type === "shayari" ? makeShayari() : makeOther();
  let made1; try { made1 = await make(); } catch (e1) { console.error("✍ writer busy (" + e1.message + ") — 90s ruk ke poora gaana dobara likh raha hoon"); await new Promise(z => setTimeout(z, 90000)); made1 = await make(); }
  const [file, cfg] = made1;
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
