// Puts the channel's kids videos into the right playlists through the YouTube Data API (runs in GitHub Actions, no laptop).
// Needs repo secrets YT_CLIENT_ID, YT_CLIENT_SECRET, YT_REFRESH_TOKEN (one-time Google OAuth setup by the owner).
// Adding to a playlist is allowed for unverified apps (only video *uploads* are locked private), so this works for free.
const { YT_CLIENT_ID: id, YT_CLIENT_SECRET: secret, YT_REFRESH_TOKEN: refresh } = process.env;
if (!id || !secret || !refresh) { console.log("YouTube API secrets not set yet — skipping playlist step"); process.exit(0); }
const RULES = [ // [title test, playlist title test]
  [t => /kids\s*song/i.test(t), p => /bachchon ke gaane/i.test(p)],
  [t => /kids\s*story/i.test(t), p => /bachchon ki kahaniyan/i.test(p)],
];
const tok = await (await fetch("https://oauth2.googleapis.com/token", { method: "POST", headers: { "content-type": "application/x-www-form-urlencoded" },
  body: new URLSearchParams({ client_id: id, client_secret: secret, refresh_token: refresh, grant_type: "refresh_token" }) })).json();
if (!tok.access_token) { console.log("::error::Google token refresh failed:", tok.error, tok.error_description || ""); process.exit(1); }
const api = async (path, opt = {}) => { const r = await fetch("https://www.googleapis.com/youtube/v3/" + path, { ...opt, headers: { authorization: "Bearer " + tok.access_token, "content-type": "application/json", ...(opt.headers || {}) } });
  const j = await r.json(); if (!r.ok) throw new Error(path.split("?")[0] + " " + r.status + " " + JSON.stringify(j.error && j.error.message)); return j; };
const ch = await api("channels?part=contentDetails,snippet&mine=true");
const channel = ch.items[0]; console.log("channel:", channel.snippet.title);
const uploads = channel.contentDetails.relatedPlaylists.uploads;
const recent = (await api(`playlistItems?part=snippet&maxResults=50&playlistId=${uploads}`)).items.map(i => ({ id: i.snippet.resourceId.videoId, title: i.snippet.title }));
const lists = (await api("playlists?part=snippet&mine=true&maxResults=50")).items;
let added = 0;
for (const [isVideo, isList] of RULES) {
  const pl = lists.find(p => isList(p.snippet.title)); if (!pl) { console.log("playlist not found for rule"); continue; }
  const have = new Set((await api(`playlistItems?part=snippet&maxResults=50&playlistId=${pl.id}`)).items.map(i => i.snippet.resourceId.videoId));
  for (const v of recent.filter(v => isVideo(v.title) && !have.has(v.id))) {
    await api("playlistItems?part=snippet", { method: "POST", body: JSON.stringify({ snippet: { playlistId: pl.id, resourceId: { kind: "youtube#video", videoId: v.id } } }) });
    console.log(`➕ "${v.title}" → ${pl.snippet.title}`); added++;
  }
}
console.log(added ? `${added} video(s) added to playlists` : "all kids videos already in their playlists");
