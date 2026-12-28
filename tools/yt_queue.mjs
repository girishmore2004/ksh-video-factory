// Auto-publish queue for YouTube (via Zapier: RSS by Zapier "New Item in Feed" -> YouTube "Upload Video").
//   node tools/yt_queue.mjs add <metaJsonFile>   -> give each new video the next free slot of its lane (see LANES)
//   node tools/yt_queue.mjs post                  -> put every video whose slot has come into yt/feed.xml
import fs from "fs";
const Q = "yt/queue.json", LEAD_MIN = 15; // Zapier checks the feed every ~15 min
// lanes: each kind of video has its own daily reach-time slots (IST) and its own feed (kids → a Zap with "Made for kids = Yes")
const LANES = { main: { slots: ["18:00", "20:00"], feed: "yt/feed.xml" }, kids_song: { slots: ["13:00"], feed: "yt/feed_kids.xml" }, kids_story: { slots: ["17:00"], feed: "yt/feed_kids.xml" } };
const laneOf = x => LANES[x.lane] ? x.lane : "main";
// From 13 Jan 2027 (Zapier free plan, 100 uploads/month): 3 videos a day — 2 yodha + 1 kids video (story/song alternate) at 5 PM
const THREE_A_DAY_FROM = "2027-01-13";
const slotsFor = (lane, day) => (day >= THREE_A_DAY_FROM && lane === "kids_song") ? ["17:00"] : LANES[lane].slots;
const norm = s => String(s || "").toLowerCase().replace(/[^\p{L}\p{N}]+/gu, " ").trim();
const load = () => (fs.existsSync(Q) ? JSON.parse(fs.readFileSync(Q, "utf8")) : []);
const save = q => { fs.mkdirSync("yt", { recursive: true }); fs.writeFileSync(Q, JSON.stringify(q, null, 1)); };
const istDate = (ms) => new Date(ms + 19800e3).toISOString().slice(0, 10);
const slotMs = (day, hm) => Date.parse(`${day}T${hm}:00+05:30`);
const clean = s => String(s || "").replace(/[<>]/g, "").trim();
const esc = s => String(s).replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;");
const PAGES = "https://girishmore2004.github.io/ksh-video-factory/v/";   // GitHub Pages: plain video/mp4, no redirect — Zapier can fetch it
const fileOf = x => x.asset.split("/").pop();
const linkOf = x => PAGES + fileOf(x);
const [cmd, arg] = process.argv.slice(2);
if (cmd === "add") {
  const q = load(), items = JSON.parse(fs.readFileSync(arg, "utf8")), now = Date.now();
  for (const it of items) {
    if (q.find(x => x.asset === it.asset)) continue;
    if (q.find(x => norm(x.title) === norm(it.title))) { console.log(`⛔ same title already uploaded/queued — skipped: "${it.title}"`); continue; }
    const lane = LANES[it.lane] ? it.lane : "main";
    let when = null;
    for (let d = 0; d < 60 && !when; d++) { const day = istDate(now + d * 864e5);
      for (const hm of slotsFor(lane, day)) { const t = slotMs(day, hm); if (t > now + 20 * 60e3 && !q.find(x => x.at === t && LANES[laneOf(x)].feed === LANES[lane].feed)) { when = t; break; } } }
    q.push({ id: it.id, lane, title: clean(it.title).slice(0, 100), description: clean(it.description).slice(0, 4900), tags: (it.tags || []).map(clean).filter(Boolean), asset: it.asset, at: when, atIST: new Date(when + 19800e3).toISOString().slice(0, 16).replace("T", " ") + " IST", posted: null });
    console.log(`📅 YouTube queue: "${it.title}" → ${q[q.length - 1].atIST}`);
  }
  save(q);
} else if (cmd === "post") {
  const q = load(), now = Date.now(); let n = 0;
  for (const x of q) if (!x.posted && x.at - LEAD_MIN * 60e3 <= now) { x.posted = new Date(now).toISOString(); n++; console.log("📤 to feed:", x.title); }
  save(q);
  for (const feed of [...new Set(Object.values(LANES).map(l => l.feed))]) {
  const items = q.filter(x => x.posted && LANES[laneOf(x)].feed === feed).sort((a, b) => b.at - a.at).slice(0, 30).map(x => `  <item>
   <title>${esc(x.title)}</title>
   <link>${esc(linkOf(x))}</link>
   <guid isPermaLink="false">ksh-${esc(x.id)}${x.rev ? "-r" + x.rev : ""}</guid>
   <pubDate>${new Date(Date.parse(x.posted)).toUTCString()}</pubDate>
   <description>${esc(x.description)}</description>
   <enclosure url="${esc(linkOf(x))}" type="video/mp4" length="0"/>
${x.tags.slice(0, 15).map(t => `   <category>${esc(t)}</category>`).join("\n")}
  </item>`).join("\n");
  fs.writeFileSync(feed, `<?xml version="1.0" encoding="UTF-8"?>
<rss version="2.0">
 <channel>
  <title>Kya Scene Hai? — ready to publish${feed.includes("kids") ? " (kids)" : ""}</title>
  <link>https://github.com/girishmore2004/ksh-video-factory</link>
  <description>Each new item = one Short to upload (Zapier → YouTube)</description>
${items}
 </channel>
</rss>
`);
  }
  console.log(`feed: ${n} new, ${q.filter(x => !x.posted).length} waiting`);
}
if (cmd === "site") {   // list videos the Pages site must serve: posted in the last 3 days or due within 1 hour
  const now = Date.now();
  for (const x of load()) if ((x.posted && Date.parse(x.posted) > now - 3 * 864e5) || (!x.posted && x.at - 60 * 60e3 <= now)) console.log(x.asset + " " + fileOf(x));
}
