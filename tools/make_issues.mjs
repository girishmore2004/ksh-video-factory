// After a run: one GitHub issue per new video = your approval card (watch → comment /approve or /reject)
import fs from "fs"; import { execFileSync } from "child_process";
const tag = process.argv[2], repo = process.env.GITHUB_REPOSITORY;
const gh = (...a) => execFileSync("gh", a, { encoding: "utf8" });
try { gh("label", "create", "review", "--color", "FBCA04", "--force"); gh("label", "create", "approved", "--color", "0E8A16", "--force"); gh("label", "create", "published", "--color", "1D76DB", "--force"); gh("label", "create", "rejected", "--color", "B60205", "--force"); } catch {}
const rel = JSON.parse(gh("api", `repos/${repo}/releases/tags/${tag}`));
const cfgs = fs.readdirSync("content").filter(f => f.endsWith(".json") && f !== "index.json").map(f => { try { return JSON.parse(fs.readFileSync("content/" + f, "utf8")); } catch { return null; } }).filter(Boolean);
const ytItems = [];
for (const a of rel.assets.filter(a => a.name.endsWith(".mp4"))) {
  const base = a.name.replace(/\.mp4$/, ""), c = cfgs.find(x => x.fileName === base) || {};
  const credits = fs.existsSync(`out/${base}-credits.txt`) ? fs.readFileSync(`out/${base}-credits.txt`, "utf8") : "";
  const yt = c.yt || {}, nice = (c.songEn || c.title || base).replace(/^🎵\s*/, "");
  const meta = { title: yt.title || `${nice} 🎵 | Original Hindi Song | Kya Scene Hai?`, description: ((yt.description || `${c.title || nice}\nOriginal lyrics by Kya Scene Hai? — comment karke batao kaisa laga! 👇`) ).replace(/\n*$/, "") + (/Music & vocals/.test(yt.description || "") ? "" : "\n\nMusic & vocals: AI-generated (ACE-Step). Lyrics: Kya Scene Hai? (original)."),
    hashtags: yt.hashtags || ["#shorts", "#hindisong", "#originalsong", "#kyascenehai", "#trending"], playlist: yt.playlist || (c.style === "song" ? "Kya Scene Hai? · Songs" : c.style === "cinematic" ? "Kya Scene Hai? · Shayari" : "Kya Scene Hai? · Stories"),
    credits: credits.replace(/-->/g, "→"), asset: a.browser_download_url, asset_api: a.url };
  const full = meta.description + "\n\n" + meta.hashtags.join(" ") + (credits ? "\n\nCredits:\n" + credits.trim() : "");
  const body = `### 🎬 Upload kit — ready for YouTube Shorts\n\n**1. Video download karo:** ${a.browser_download_url}\n\n**2. Title (copy):**\n\`\`\`\n${meta.title}\n\`\`\`\n**3. Description + hashtags (copy):**\n\`\`\`\n${full}\n\`\`\`\n**4. Tags (YouTube Studio → Show more → Tags, copy):**\n\`\`\`\n${((c.yt && c.yt.tags) || []).join(", ")}\n\`\`\`\n**5. Playlist:** ${meta.playlist}\n\n**6. YouTube app:** Upload → title/description paste → playlist chuno → "Altered or synthetic content" = **Yes** (AI music) → Schedule **6:00 PM** (pehli video) / **8:00 PM** (doosri).\n\n${c.facts ? `**📜 Fact check (${c.facts.subject}, mode: ${c.facts.mode})** — source: ${c.facts.source}\n- ✅ Facts used: ${(c.facts.confirmed || []).slice(0, 8).join(" · ")}\n- 🌀 Legends (shown as legend): ${(c.facts.legends || []).join(" · ") || "—"}\n- ⛔ Avoided: ${(c.facts.avoid || []).join(" · ") || "—"}\n\n**🎵 Lyrics:**\n\`\`\`\n${c.lyrics || ""}\n\`\`\`\n\n` : ""}Category: ${c.category || c.style || "-"} · ${c.vibe || ""}  |  Upload ho gaya to issue **Close** kar do.\n\n<!--META ${JSON.stringify(meta).replace(/-->/g, "→")} META-->`;
  ytItems.push({ id: base + "-" + rel.id, lane: c.ytLane || "main", title: meta.title, description: full, tags: (c.yt && c.yt.tags) || [], asset: a.browser_download_url });
  const url = gh("issue", "create", "--title", `🎬 Upload: ${meta.title}`.slice(0, 120), "--body", body, "--label", "review").trim();
  console.log("approval card:", url);
}

fs.writeFileSync("yt_items.json", JSON.stringify(ytItems));
