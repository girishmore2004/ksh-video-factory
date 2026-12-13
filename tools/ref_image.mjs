// "Asli smarak" end card: finds a FREELY LICENSED real photo/art of the historical subject on Wikimedia Commons
// (statue, memorial, historic painting), downloads it and stores the exact credit line.
import fs from "fs";
const file = process.argv[2], p = "content/" + file, c = JSON.parse(fs.readFileSync(p, "utf8"));
const subject = (c.facts && c.facts.subject) || c.refSubject || "";
if (!subject || c.genre !== "itihaas") { console.log("no subject — no reference card"); process.exit(0); }
const UA = { "User-Agent": "KyaSceneHai-video-factory/1.0 (educational; github actions)" };
const api = (q) => fetch("https://commons.wikimedia.org/w/api.php?format=json&" + q, { headers: UA }).then(r => r.json());
const FREE = /^(public domain|pd|cc0|cc by(-sa)? ?\d|cc-by(-sa)?)/i;
const titles = [];
if (c.refImg) titles.push(c.refImg);
const key = subject.split(" ").filter(w => w.length > 3).pop() || subject;
for (const q of [`${subject} statue`, `${subject} memorial`, `${subject} painting`, subject]) {
  try { const r = await api(`action=query&list=search&srnamespace=6&srlimit=8&srsearch=${encodeURIComponent(q)}`);
    for (const h of (r.query && r.query.search) || []) if (/\.(jpe?g|png)$/i.test(h.title) && h.title.toLowerCase().includes(key.toLowerCase().slice(0, 5)) && !titles.includes(h.title)) titles.push(h.title); } catch {}
}
const strip = (s) => String(s || "").replace(/<[^>]+>/g, "").replace(/\s+/g, " ").trim();
for (const t of titles.slice(0, 8)) {
  try {
    const r = await api(`action=query&prop=imageinfo&iiprop=url|extmetadata|size&iiurlwidth=1600&titles=${encodeURIComponent(t)}`);
    const pg = Object.values(r.query.pages)[0], ii = pg.imageinfo && pg.imageinfo[0]; if (!ii) continue;
    const m = ii.extmetadata || {}, lic = strip(m.LicenseShortName && m.LicenseShortName.value), artist = strip(m.Artist && m.Artist.value) || "Unknown", desc = strip(m.ImageDescription && m.ImageDescription.value).slice(0, 120);
    if (!FREE.test(lic) || ii.height < 500) { console.log("skip (licence/size):", t, lic); continue; }
    const b = Buffer.from(await (await fetch(ii.thumburl || ii.url, { headers: UA })).arrayBuffer());
    const base = file.replace(/\.json$/, ""); fs.mkdirSync(`content/img/${base}`, { recursive: true }); fs.writeFileSync(`content/img/${base}/ref.jpg`, b);
    const credit = `${artist} · ${lic} · Wikimedia Commons`;
    c.refCard = { img: `content/img/${base}/ref.jpg`, credit, title: /statue|bust|memorial|smarak|samadhi/i.test(t + desc) ? `${subject} का स्मारक` : `${subject} — ऐतिहासिक चित्र`, source: ii.descriptionurl || "" };
    if (c.yt && !String(c.yt.description || "").includes(credit)) c.yt.description = (c.yt.description || "") + `\n\n🖼 Asli smarak/chitra: ${t.replace(/^File:/, "")} — ${credit}${/sa/i.test(lic) ? " (licence: " + lic + ", share-alike)" : ""}. ${ii.descriptionurl || ""}`;
    fs.writeFileSync(p, JSON.stringify(c, null, 1)); console.log("🖼 reference card:", t, "|", credit); process.exit(0);
  } catch (e) { console.log("ref err", t, e.message); }
}
console.log("no free reference image found for", subject);
