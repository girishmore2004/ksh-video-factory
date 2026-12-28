# Writing guide (for the morning Claude run)

The free AI writer is unreliable, so Claude writes the content ahead of time. Keep **at least 3 days** in stock:

| Stock | Where | Need per day | Check |
|---|---|---|---|
| Yodha songs (history + Mahabharat/Ramayan/Puran) | `tools/packs/packs.json` — packs whose `id` is NOT in `content/packs_used.txt` | 2 (1 history `legend:false`, 1 epic `legend:true`) | keep ≥ 3 of each |
| Kids stories | `tools/kids/inbox/<seed id>.json` for the next unused `st_*` seeds in `tools/kids/seeds.json` (used = `content/kids_used.txt`) | 1 | next 3 unused story seeds have an inbox file |
| Kids songs | `tools/kids/inbox/<seed id>.json` for the next unused `sg_*` seeds | 1 | next 3 unused song seeds have an inbox file |

New yodha: take the next subjects from `tools/packs/subjects.json` whose `id` is not in packs.json or packs_used.txt (alternate history / epic). Use the subject's `id`, `wiki`, `legend`. Look at the existing packs `sambhaji`, `bajirao`, `lakshman`, `shabari` for the exact shape and quality.

Kids: follow the existing inbox files (`st_chiku_titli.json` for stories, `sg_gappu_snan.json` for songs). Speakers in stories must be `narrator` or the seed's cast `key`s. Shots refer to characters by their `key` (the renderer adds their fixed look).

## Quality rules
- Hindi in Devanagari + the same line in Roman (Hinglish). Simple words, rhyme, singable. Yodha lines 7–12 words; kids lines short.
- History: only true facts (use Wikipedia), legends clearly as legends; respectful to every religion and community — no hate, no insults, no gore.
- Kids: original characters only (never existing cartoons), gentle, funny, one clear lesson, ends with a question to children.
- Images: modest clothing, women fully covered, period-accurate looks, no text in images.
- Every title must be new (never reuse a title).

## Before committing
`node tools/validate_content.mjs` must print `all content OK`. Then commit and push to `main`.
