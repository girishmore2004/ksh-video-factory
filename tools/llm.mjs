// Shared AI writer: GitHub Models (needs `permissions: models: read`), Pollinations as free fallback.
export async function ask (system, user) {
  const tok = process.env.GITHUB_TOKEN; if (!tok) throw new Error("no GITHUB_TOKEN");
  const tries = [["https://models.github.ai/inference/chat/completions", "openai/gpt-4.1"], ["https://models.github.ai/inference/chat/completions", "openai/gpt-4o"],
    ["https://models.inference.ai.azure.com/chat/completions", "gpt-4o"], ["https://models.github.ai/inference/chat/completions", "openai/gpt-4o-mini"],
    ["https://models.inference.ai.azure.com/chat/completions", "gpt-4o-mini"]];
  for (const [url, model] of tries) {
    try {
      const r = await fetch(url, {
        method: "POST", headers: { Authorization: "Bearer " + tok, "Content-Type": "application/json", Accept: "application/json", "X-GitHub-Api-Version": "2022-11-28" },
        body: JSON.stringify({ model, temperature: 0.9, response_format: { type: "json_object" }, messages: [{ role: "system", content: system }, { role: "user", content: user }] }) });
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
