// After a run: one GitHub issue per new video = your approval card (watch → comment /approve or /reject)
import fs from "fs"; import { execFileSync } from "child_process";
const tag = process.argv[2], repo = process.env.GITHUB_REPOSITORY;
const gh = (...a) => execFileSync("gh", a, { encoding: "utf8" });
try { gh("label", "create", "review", "--color", "FBCA04", "--force"); gh("label", "create", "approved", "--color", "0E8A16", "--force"); gh("label", "create", "published", "--color", "1D76DB", "--force"); gh("label", "create", "rejected", "--color", "B60205", "--force"); } catch {}
const rel = JSON.parse(gh("api", `repos/${repo}/releases/tags/${tag}`));
const cfgs = fs.readdirSync("content").filter(f => f.endsWith(".json") && f !== "index.json").map(f => { try { return JSON.parse(fs.readFileSync("content/" + f, "utf8")); } catch { return null; } }).filter(Boolean);
for (const a of rel.assets.filter(a => a.name.endsWith(".mp4"))) {
  const base = a.name.replace(/\.mp4$/, ""), c = cfgs.find(x => x.fileName === base) || {};
  const credits = fs.existsSync(`out/${base}-credits.txt`) ? fs.readFileSync(`out/${base}-credits.txt`, "utf8") : "";
  const yt = c.yt || {}, nice = (c.songEn || c.title || base).replace(/^🎵\s*/, "");
  const meta = { title: yt.title || `${nice} 🎵 | Original Hindi Song | Kya Scene Hai?`, description: (yt.description || `${c.title || nice}\nOriginal lyrics by Kya Scene Hai? — comment karke batao kaisa laga! 👇`) + "\n\nMusic & vocals: AI-generated (ACE-Step). Lyrics: Kya Scene Hai? (original).",
    hashtags: yt.hashtags || ["#shorts", "#hindisong", "#originalsong", "#kyascenehai", "#trending"], playlist: yt.playlist || (c.style === "song" ? "Kya Scene Hai? · Songs" : c.style === "cinematic" ? "Kya Scene Hai? · Shayari" : "Kya Scene Hai? · Stories"),
    credits: credits.replace(/-->/g, "→"), asset: a.browser_download_url, asset_api: a.url };
  const body = `### 🎬 Nayi video — approve karoge?\n\n**▶ Video dekho / download:** ${a.browser_download_url}\n\n| | |\n|---|---|\n| **Title** | ${meta.title} |\n| **Category** | ${c.category || c.style || "-"} · ${c.vibe || ""} |\n| **Playlist** | ${meta.playlist} |\n| **Hashtags** | ${meta.hashtags.join(" ")} |\n\n**Description:**\n> ${meta.description.replace(/\n/g, "\n> ")}\n\n---\n✅ Publish karna hai → comment likho: \`/approve\`  (agle khaali 6 PM slot par YouTube par jayegi)\n❌ Nahi chahiye → comment likho: \`/reject\`\n\n<!--META ${JSON.stringify(meta).replace(/-->/g, "→")} META-->`;
  const url = gh("issue", "create", "--title", `🎬 Approve? ${meta.title}`.slice(0, 120), "--body", body, "--label", "review").trim();
  console.log("approval card:", url);
}
