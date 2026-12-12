// Research probe: which free ACE-Step Spaces are up, what their API takes, and how a short HINDI test sounds.
import { Client } from "@gradio/client";
import fs from "fs";
const spaces = (process.env.SPACES || "Reubencf/Kiku-ACE-Step-15,ACE-Music/Ace-Step-v1.5,victor/ace-step-jam,WeReCooking/ACE-Step-CPU").split(",");
fs.mkdirSync("probe", { recursive: true });
for (const s of spaces) {
  try {
    const c = await Client.connect(s);
    const api = await c.view_api();
    const named = Object.entries(api.named_endpoints || {}).map(([k, v]) => `${k}(${(v.parameters || []).map(p => p.parameter_name + (p.parameter_has_default ? "=" + JSON.stringify(p.parameter_default).slice(0, 30) : "")).join(", ")})`);
    console.log(`\n=== ${s}: ${named.length} endpoints`); for (const n of named.slice(0, 60)) console.log("  " + n.slice(0, 600));
  } catch (e) { console.log(`\n=== ${s}: DOWN/ERR ${String(e.message || e).slice(0, 200)}`); }
}
// real Hindi test on Kiku /song
const LY = `[Chorus]
खाली सीट पे तू आती थी
हर सुबह कुछ कह जाती थी
मैं चुप था, ट्रेन चलती रही
बात दिल में ही रह जाती थी

[Verse]
आठ चौदह की लोकल में
भीड़ बहुत थी, तू पास थी
खिड़की से आती धूप में
तेरी हँसी कुछ ख़ास थी`;
const CAP = "emotional Hindi indie pop ballad, soft acoustic guitar, warm piano, gentle strings, light percussion, intimate tender male vocal, clear Hindi pronunciation, heartfelt, modern Bollywood indie production";
if (process.env.TEST !== "0") for (const [s, ep, args] of [
  ["Reubencf/Kiku-ACE-Step-15", "/song", [CAP, LY, 40, 7, JSON.stringify({ bpm: 82, keyscale: "D major" })]],
]) {
  try {
    const c = await Client.connect(s); const t0 = Date.now();
    const r = await c.predict(ep, args);
    console.log(`\n### ${s}${ep} ok in ${Math.round((Date.now() - t0) / 1000)}s`, JSON.stringify(r.data).slice(0, 400));
    const f = (JSON.stringify(r.data).match(/"url":"([^"]+)"/) || [])[1];
    if (f) { const b = Buffer.from(await (await fetch(f)).arrayBuffer()); fs.writeFileSync(`probe/${s.split("/")[1]}.wav`, b); console.log("saved", b.length); }
  } catch (e) { console.log(`\n### ${s}${ep} FAILED: ${String(e.message || e).slice(0, 300)}`); }
}
