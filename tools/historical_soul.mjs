// "HISTORICAL SOUL" — the studio brief for our history songs, turned into prompts the AI writer follows.
// Research first (Wikipedia, fetched live on the server), then an emotional map, then lyrics, then a scene map, then a strict QC gate.

export const HS_SYSTEM = `You are "Historical Soul", an award-level Hindi lyricist, music director, historian and film director in one.
You make ORIGINAL, emotionally powerful, historically grounded Hindi/Hinglish story-songs for YouTube Shorts.
Non-negotiable:
- History first: use ONLY facts present in the provided research text or universally known. Never invent conversations, letters, quotes, dates, numbers, battle details or relationships. Popular legends must be treated as legends ("कहते हैं…") and never stated as fact.
- Respect: no hatred or mockery of any religion, caste, region or community; villains are never a whole community; dignified portrayal of every historical person.
- Originality: never reuse or imitate lines, hooks or melodies of existing songs, films or poems; never imitate a real singer.
- Craft: lyrics sound natural when sung (not like a textbook), excellent but simple Hindi vocabulary, natural rhyme + internal rhyme, strong imagery, a memorable hook, every line moves the story, no filler, no repetition just to fill time.
Output only valid JSON.`;

// Subjects: name, Wikipedia page, story mode, period look (costume / architecture / weapons) so visuals never mix eras.
export const HISTORY = [
  { name: "Tanaji Malusare", wiki: "Tanaji_Malusare", mode: "sacrifice", look: "17th-century Maratha: white/saffron angarkha, pheta turban, dhal-talwar, Sahyadri hill fort cliffs at night, rope ladders, torches", note: "the monitor-lizard rope story is a legend" },
  { name: "Chhatrapati Shivaji Maharaj", wiki: "Shivaji", mode: "war", look: "17th-century Maratha: jire-top / pagadi, angarkha, bhagwa flag, Raigad & Sahyadri forts, horses, hill passes" },
  { name: "Chhatrapati Sambhaji Maharaj", wiki: "Sambhaji", mode: "sacrifice", look: "17th-century Maratha royal attire, pagadi, talwar, Sahyadri forts, monsoon clouds; captivity shown only symbolically (chains, dark sky) — no gore" },
  { name: "Maharana Pratap", wiki: "Maharana_Pratap", mode: "war", look: "16th-century Rajput Mewar: chainmail, steel helmet, bhala (spear), horse Chetak, Aravalli hills, Haldighati yellow soil", note: "Chetak's leap details are partly legend" },
  { name: "Rani Lakshmibai", wiki: "Rani_of_Jhansi", mode: "war", look: "1857 Jhansi: queen in fully covering riding attire (angrakha/pyjama, turban), sword, horse, Jhansi fort walls, cannons, smoke" },
  { name: "Baji Prabhu Deshpande", wiki: "Baji_Prabhu_Deshpande", mode: "sacrifice", look: "17th-century Maratha infantry, dandpatta swords, narrow rainy mountain pass (Ghod Khind), cannon smoke on a distant fort" },
  { name: "Lachit Borphukan", wiki: "Lachit_Borphukan", mode: "war", look: "17th-century Ahom: Assamese warrior attire, boats on the wide Brahmaputra, Saraighat hills, mist" },
  { name: "Rani Durgavati", wiki: "Rani_Durgavati", mode: "sacrifice", look: "16th-century Gondwana: queen in fully covering armour and saree, war elephant, forest hills of Garha-Mandla" },
  { name: "Ahilyabai Holkar", wiki: "Ahilyabai_Holkar", mode: "legacy", look: "18th-century Malwa: white saree, Maheshwar ghats on the Narmada, temples, handloom, lamps" },
  { name: "Chand Bibi", wiki: "Chand_Bibi", mode: "war", look: "16th-century Deccan: Ahmednagar fort walls, dignified queen in fully covering armour/robes, cannons, breached wall repaired at night" },
  { name: "Guru Gobind Singh Ji", wiki: "Guru_Gobind_Singh", mode: "devotion", depict: "symbols only (Khanda, Nishan Sahib flag, a white falcon, a horse, Anandpur fort, a burning diya) — NEVER depict the Guru's face or figure", look: "late-17th-century Punjab: Anandpur hills, forts, Nishan Sahib" },
  { name: "Mirabai", wiki: "Meera", mode: "devotion", look: "16th-century Rajasthan: woman in modest Rajasthani poshak and odhni, ektara, Chittor/Mewar palaces, temple courtyard, peacocks", note: "many episodes of her life are legend" },
  { name: "Bajirao and Mastani", wiki: "Mastani", mode: "romance", look: "18th-century Maratha court: Peshwa pagadi and angarkha; Mastani in modest Bundelkhandi attire and dupatta; Shaniwar Wada, Pune, horses, swords", note: "much of their love story is romanticised" },
  { name: "Shah Jahan and Mumtaz Mahal", wiki: "Mumtaz_Mahal", mode: "romance", look: "17th-century Mughal: jama and turbans, fully covering Mughal robes and odhni, Agra fort, Yamuna, white marble Taj Mahal construction" },
  { name: "Abhimanyu", wiki: "Abhimanyu", mode: "sacrifice", legend: true, look: "Mahabharata epic: bronze armour, chariot with a broken wheel, Kurukshetra dust, chakravyuh formation of soldiers" },
  { name: "Karna", wiki: "Karna", mode: "sacrifice", legend: true, look: "Mahabharata epic: golden kavach-kundal, bow, river bank at dawn, chariot sinking in mud" },
  { name: "Eklavya", wiki: "Ekalavya", mode: "sacrifice", legend: true, look: "Mahabharata epic: forest tribal boy in simple dhoti and upper cloth, bow, clay statue of a teacher in the jungle" },
  { name: "Shaheed Bhagat Singh", wiki: "Bhagat_Singh", mode: "sacrifice", look: "1920s Punjab/Lahore: hat or turban, kurta, printing press, jail bars, morning light; no violence shown" },
];

export const MODE = {
  war: { scaffold: ["[Hook - anthemic]", "[Intro - spoken]", "[Verse - storytelling]", "[Build - building energy]", "[Chorus - anthemic]", "[Bridge - powerful belting]", "[Chorus - anthemic]"],
    captions: ["high-energy epic Indian war anthem, fast and aggressive, explosive dhol-tasha and nagada, pounding taiko, cinematic orchestral hybrid, deep cinematic bass, brass and strings, conch blasts, male choir chants, powerful shouting male lead full of fire and adrenaline, gang vocal war cries, fast storytelling rap-singing in the verse, dramatic pauses, massive beat drop into a stadium-sized chorus",
      "modern bass-heavy cinematic war trap anthem, 140 BPM energy, war drums, distorted 808, sitar riff, crowd gang chants, gritty roaring male vocal, triumphant explosive chorus, hard-hitting drop"] },
  sacrifice: { scaffold: ["[Hook - powerful]", "[Intro - soft]", "[Verse - storytelling]", "[Build - building energy]", "[Chorus - powerful belting]", "[Break - spoken]", "[Chorus - powerful belting]"],
    captions: ["emotional cinematic Indian ballad that builds from restrained piano and sarangi to massive drums and choir, expressive heartfelt male vocal, goosebumps climax, soft emotional outro",
      "veer ras epic, bansuri and strings intro, pakhawaj and nagada build, choir swells, intense expressive male vocal declaiming like a bard, tragic yet proud"] },
  romance: { scaffold: ["[Chorus - tender]", "[Verse]", "[Chorus - tender]", "[Bridge - soft]", "[Chorus - tender]"],
    captions: ["romantic Sufi fusion, harmonium, rubab, soft tabla, warm strings, soulful expressive male and female duet vocals, gentle percussion, beautiful melodic build",
      "soft cinematic Indian love ballad, piano, bansuri, santoor, strings, intimate breathy female vocal answered by a warm male vocal, emotional chorus"] },
  devotion: { scaffold: ["[Hook - devotional]", "[Intro - spoken]", "[Verse - soft]", "[Chorus - devotional]", "[Bridge - powerful]", "[Chorus - devotional]"],
    captions: ["devotional Indian folk fusion, ektara, harmonium, manjira, tanpura drone, soulful female vocal, rising choir, peaceful yet powerful",
      "spiritual cinematic anthem, tanpura, deep drums, strings, choir, strong reverent male vocal, uplifting climax"] },
  legacy: { scaffold: ["[Hook - anthemic]", "[Intro - spoken]", "[Verse]", "[Chorus - anthemic]", "[Bridge - soft]", "[Chorus - anthemic]"],
    captions: ["inspiring Indian folk-orchestral anthem, shehnai, dholak, strings, warm powerful female vocal, uplifting chorus, grand ending"] },
};

// pick a subject not yet used (by name in earlier titles), rotating by day/slot
export function pickSubject(usedTitles, n) {
  const fresh = HISTORY.filter(h => !usedTitles.some(t => t.includes(h.name.split(" ")[0])));
  const pool = fresh.length ? fresh : HISTORY;
  return pool[((n % pool.length) + pool.length) % pool.length];
}

// live research: Wikipedia text of the subject (free, no key), trimmed
export async function research(h) {
  const out = [];
  for (const [lang, page] of [["en", h.wiki]]) {
    try {
      const u = `https://${lang}.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1&exsectionformat=plain&redirects=1&format=json&titles=${encodeURIComponent(page)}`;
      const j = await (await fetch(u, { headers: { "User-Agent": "KyaSceneHai-research/1.0 (educational)" }, signal: AbortSignal.timeout(20000) })).json();
      const pg = Object.values(j.query.pages)[0]; if (pg && pg.extract) out.push(pg.extract.replace(/\n{2,}/g, "\n").slice(0, 7000));
    } catch (e) { console.error("research skipped:", e.message); }
  }
  return out.join("\n");
}

export const HS_STEPS = {
  factSheet: (h, text) => `RESEARCH TASK. Subject: ${h.name}. ${h.legend ? "This is from an EPIC/MYTHOLOGICAL tradition (label it so)." : ""} ${h.note ? "Note: " + h.note + "." : ""}
Source text (Wikipedia, use ONLY this plus universally known facts):
"""${text || "(not available — use only the most widely known, uncontroversial facts)"}"""
Return JSON: {"period": "", "place": "", "characters": [{"name": "", "who": "", "look": "era-correct clothing/appearance for images"}],
"confirmed": [6-10 short confirmed facts usable in the song], "legends": [popular legends that may be used ONLY as legend], "do_not_use": [disputed or unsupported claims to avoid],
"emotion_map": {"main_emotion": "", "central_conflict": "", "turning_point": "", "most_memorable_moment": "", "musical_climax": "", "final_message": ""},
"era_look": {"costume": "", "architecture": "", "weapons_objects": "", "landscape": ""}, "hook_idea": "a fresh 2-5 word Hindi hook, never used in a famous song"}`,
  rules: `HISTORICAL SOUL SONG RULES:
- The lyrics NARRATE the real story in order (scene → conflict → turning point → climax → legacy), using only the fact sheet; legends phrased as legend.
- Use historical names correctly in Devanagari; one name/place per line at most so it is singable.
- Every line 6-10 syllables (verse rap lines up to 14), matching syllable counts in matching lines, natural word stress, no forced rhyme, no filler.
- Chorus: the hook + the story's universal emotion; it must be memorable after one listen and must NOT just repeat facts.
- Each image prompt is a SCENE MAP entry for that exact moment of the lyrics: character (with era-correct costume from the fact sheet), action, expression, location, lighting, camera. Never mix Mughal/Rajput/Maratha/other costumes or architecture. Women always in fully covering era-correct attire, dignified; no gore.`,
  qc: `QC GATE (be strict, 1-10 each): history (accurate, legends labelled, respectful), lyrics (every line meaningful, story progresses, natural rhyme, singable), hook (memorable & emotional), visuals (each image prompt matches its lyric moment & era), originality. Anything below 8 must be rewritten.`,
};
