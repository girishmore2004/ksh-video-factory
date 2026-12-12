// Story worlds for "Kya Scene Hai?" songs — real-life Indian situations (composites, no real names).
// Each seed is a starting point only: the AI must invent its own characters, details and twist.
export const STORY_WORLDS = {
  city: [
    "a delivery rider in a big city who delivers birthday cakes all evening but nobody remembers his own birthday",
    "two strangers who take the same 8:14 local train for a year and never speak, until one day one seat stays empty",
    "a girl from a small town sharing a 1-BHK with three roommates in a metro city, eating Maggi on the floor, sending home photos that look happy",
    "an auto driver who keeps a notebook of every passenger who said thank you",
    "a security guard of a fancy mall who has never bought anything inside it",
    "a call-centre night shift worker whose day starts when his family's ends",
  ],
  college: [
    "a hostel room on the last night before everyone leaves, four mattresses, one cheap speaker, nobody sleeping",
    "a back-bencher who failed the same subject twice and topped it the third time while working at a tea stall",
    "a college canteen uncle who knows every batch's love stories and remembers names long after they forget him",
    "first-generation college student whose mother cannot read his degree but frames it anyway",
    "the friend who always lent his notes and was never invited to the trip photo",
  ],
  dosti: [
    "two school friends — one went abroad, one stayed in the town — and their video calls getting shorter every year",
    "a friend who sold his bike to pay for the other's exam fee and never told him",
    "the gully cricket team that grew up; the same ground, now a parking lot",
    "a best friend's wedding where you give the speech while hiding that you are moving away next week",
  ],
  family: [
    "a father who learns to use video call only to see his daughter in another city",
    "a mother who eats last every day and says she is not hungry",
    "an elder brother who left studies to run the shop so the younger one could become an engineer",
    "grandparents waiting with sweets every Sunday for a son who sends money instead of coming",
    "a son seeing his father's cracked phone screen while his own phone is the latest model",
  ],
  love: [
    "a love that started over borrowed earphones on a bus and ended because of two different cities",
    "writing a message at 2 a.m., deleting it, and the 'typing…' on her side that also disappears",
    "a couple from two different states whose parents say no, and the small daily ways they still choose each other",
    "meeting your first love years later at a railway station, both married, one smile, train leaves",
  ],
  struggle: [
    "a Kota/coaching student calling home before the result and pretending everything is fine",
    "a girl from a village who becomes the first in her district to clear a big exam, the same people who taunted now bring sweets",
    "a 35-year-old starting over after his shop closed, learning a new skill from YouTube at night",
    "a gym boy from a poor family training on a terrace with water-filled cans as weights",
    "a small-town girl who plays cricket with boys' bats and is told to stop",
  ],
  fun: [
    "the WhatsApp family group where an uncle forwards 'good morning' images and the whole family's drama plays out",
    "the Indian mother's 'bas ek minute' that turns into a full day of chores",
    "the friend who says 'paanch minute mein aa raha hoon' and is still at home",
    "a wedding where the DJ only knows three songs and every uncle wants the mic",
    "friends at a roadside tea stall solving India's economy, cricket team selection and each other's love life with one cutting chai and zero money",
    "the hostel friend who 'just checks the fridge' and every snack in the room disappears",
    "a 'quick' family photo that takes 45 minutes because one aunty's eyes are always closed",
    "the engineering friend who explains crypto, stocks and startups but borrows 20 rupees for the auto",
    "a gym that is full on 1st January and empty by the 10th, the narrator being one of them",
    "the online class where your mic was ON while you complained about the teacher",
    "the relative who asks marks, salary and shaadi date in one breath at every function",
  ],
  horror: [
    "an old PG building where the lift stops at a floor that does not exist on the board",
    "a night-shift guard at a closed factory who hears the 6 p.m. siren at 3 a.m.",
    "a voice note from a number that was deactivated years ago",
    "a highway dhaba that is open only after midnight and the old man who serves tea knows your name",
  ],
};
// which worlds fit which genre
export const WORLDS_FOR = {
  horror: ["horror"], rap: ["city", "struggle", "dosti", "college"], dj: ["fun", "college", "dosti", "city"], romance: ["love", "city", "college"],
  motivational: ["struggle", "city", "college"], funny: ["fun", "family", "college"], sports: ["struggle", "dosti"],
  heartbreak: ["love", "dosti", "city"], family: ["family", "college", "city"],
};
// extra rules for comedy songs (observational, deadpan, original — never copy any comedian's song or catchphrase)
export const COMEDY = `COMEDY SONG RULES:
- observational humour from ordinary desi life: the funnier because it is TRUE; the singer roasts himself and his friends, never a community, gender, religion, body or caste.
- structure: setup in plain words → escalate with 3 absurd-but-real details (rule of three, the third is the funniest) → deadpan spoken punchline in the break that flips it.
- the hook is a silly repeatable chant of 2-4 words that friends would shout together (invent a NEW one), repeated 2-3 times in the chorus.
- dry, sarcastic, sing-talk delivery; short lines; at least one line that people will quote in comments.
- never reuse any existing viral comedy song, comedian's catchphrase or show name.`;
// extra rules for rap (original desi hip-hop — never copy or imitate any real rapper's lines, flows, names or disses)
export const RAP = `RAP WRITING RULES (these override the 4-7 words rule for verses):
- verses: 8 lines each, 8-12 words per line, dense with specific detail (prices, times, streets-without-real-names, objects, smells, sounds) that build ONE story with a beginning, a problem and a turn.
- rhyme craft: multi-syllable end rhymes (2-3 syllables match), internal rhymes inside lines, alliteration, at least 2 punchlines with wordplay/double meaning, one callback to an earlier line.
- logic: every bar must follow from the previous one; verse 1 = where I come from / what it cost, verse 2 = what I did about it / what changed.
- hook (chorus): 4 short lines, 3-6 words, chantable, the crowd shouts the last word.
- confident, witty and clean: no violence, drugs, abuse, slurs, or disses; never mention or imitate any real rapper, crew, label, song or catchphrase.`;
export function pickStory(genre, n) {
  const ws = WORLDS_FOR[genre] || Object.keys(STORY_WORLDS), all = ws.flatMap(w => STORY_WORLDS[w].map(s => [w, s]));
  return all[((n % all.length) + all.length) % all.length];
}

// Songwriting craft rules (our "style bible" for lyrics)
export const CRAFT = `SONGWRITING CRAFT — follow every rule:
1. STORY FIRST: one real-feeling person, one place, one moment. Show it with 3-4 concrete details (objects, sounds, times, small actions) — never generic words like "zindagi", "dard", "sapne" alone.
2. CHORUS = the universal truth of the story in simple words. A stranger who never lived this story must still feel "ye toh meri baat hai". The first chorus line is the hook: short (3-5 words), repeatable, starts the song.
3. VERSE moves the story forward (what happened). BRIDGE / BREAK = the twist or realisation that changes how we hear the last chorus.
4. Meaning in layers: line 1 literal, deeper line 2. At least one line that people will want to put in their status / comment.
5. Sound: 4-7 words per line, similar syllable count inside a section, end rhyme (AABB) + some internal rhyme or alliteration. Words that are easy to sing on a long vowel at the end.
6. Language: natural spoken Hindustani in Devanagari (light Hinglish only if a real person would say it), correct grammar, no forced rhyme that breaks meaning.
7. 100% ORIGINAL: never use or paraphrase lines/hooks from existing songs, films, poems or shayari; no famous catchphrases; no real names, brands, places of real tragedies, or news events.
8. BANNED clichés: "dil toota", "tere bina jeena", "zindagi ek safar", "sapne sach honge", "kohra/dhundh", "baarish ki boondein", "chai aur tum", "2 baje", "maa ki dua" as a plain line.`;
