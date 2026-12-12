// merge the new idea files from the video jobs (parts/) into content/ + index.json + made.txt
const fs = require("fs"), path = require("path"), dir = process.argv[2] || "parts";
const idx = JSON.parse(fs.readFileSync("content/index.json", "utf8")), metas = [];
(function w(d) { if (!fs.existsSync(d)) return; for (const f of fs.readdirSync(d)) { const p = path.join(d, f); fs.statSync(p).isDirectory() ? w(p) : metas.push(p); } })(dir);
const made = new Set(fs.existsSync("made.txt") ? fs.readFileSync("made.txt", "utf8").split("\n").filter(Boolean) : []);
for (const p of metas) {
  const b = path.basename(p);
  if (b.endsWith(".json") && p.includes("/meta/")) fs.copyFileSync(p, "content/" + b);
  if (b.endsWith(".idx")) { const e = JSON.parse(fs.readFileSync(p, "utf8")); if (!idx.find(x => x.file === e.file)) idx.push(e); }
  if (b.endsWith(".made")) made.add(b.replace(/\.made$/, ""));
}
fs.writeFileSync("content/index.json", JSON.stringify(idx, null, 1));
fs.writeFileSync("made.txt", [...made].join("\n") + "\n");
