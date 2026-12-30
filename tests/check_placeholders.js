// No page or script that GradeLoop ships may show a placeholder for words that are still to come.
//     node tests/check_placeholders.js      (from the GradeLoop folder; nothing to install)
// Step: all. A builder puts the sign U+27E8 WORDS n U+27E9 where the coordinator's words go (E107, order 0600 of
// 24 December 2026); this check fails while one is left, so no release can carry it. It must pass before any release.
// Read: every file named in gl_files.json, and every page and document in GradeLoop's own folder.
const fs = require("fs"), path = require("path"), ROOT = path.join(__dirname, "..");
const SIGN = /(?:\u27E8|\\u27E8|&#x27E8;)\s*WORDS/i, text = /\.(html|js|mjs|css|md|json|py|bat|sh|command|txt)$/i;
const listed = JSON.stringify(JSON.parse(fs.readFileSync(path.join(ROOT, "gl_files.json"), "utf8"))).match(/"[^"]+\.[a-z0-9]+"/gi).map(s => JSON.parse(s));
const files = [...new Set([...listed, ...fs.readdirSync(ROOT), ...(fs.existsSync(path.join(ROOT, "prompts")) ? fs.readdirSync(path.join(ROOT, "prompts")).map(f => "prompts/" + f) : [])])].filter(f => text.test(f) && fs.existsSync(path.join(ROOT, f)) && fs.statSync(path.join(ROOT, f)).isFile());
let n = 0, bad = 0; const check = (t, ok, d) => { n++; if (!ok) bad++; console.log((ok ? "PASS  " : "FAIL  ") + t + (ok ? "" : "\n      " + d)); };
check("W0 the sign is recognized, written out or as an escape", ["\u27E8WORDS 5\u27E9", "\\u27E8WORDS ${n}\\u27E9"].every(s => SIGN.test(s)) && !SIGN.test("words"), "");
const left = files.flatMap(f => fs.readFileSync(path.join(ROOT, f), "utf8").split("\n").map((l, i) => SIGN.test(l) ? `${f}:${i + 1}` : null).filter(Boolean));
check(`W1 none of the ${files.length} files holds a placeholder for words still to come`, files.length > 30 && !left.length, `${left.length} lines: ${left.join(", ")}`);
// gl_intake.js keeps its words by key: a key it uses and does not have would stop the gate
{ const g = fs.readFileSync(path.join(ROOT, "gl_intake.js"), "utf8"), say = g.slice(g.indexOf("const SAY = {"), g.indexOf("const WAIT =")), have = [...say.matchAll(/^\s*"(\w+)": "/gm)].map(m => m[1]);
  const used = [...new Set([...g.matchAll(/WAIT\("?(\w+)"?,/g), ...g.matchAll(/stopOn\("[\w-]+", "?(\d\w*)"?,/g), ...g.matchAll(/ \? (\d) : "(\w+)", `/g)].flatMap(m => m.slice(1)).filter(k => k && /^\d/.test(k)))];
  check(`W2 every key gl_intake.js uses has its words (${used.sort().join(", ")})`, used.length >= 9 && used.every(k => have.includes(k)), used.filter(k => !have.includes(k)).join(", ")); }
console.log(bad ? `\nFAIL (${bad} of ${n} checks failed)` : `\nPASS: ${n} checks`); process.exit(bad ? 1 : 0);
