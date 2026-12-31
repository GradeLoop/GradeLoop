// Writes gl_agreement_earlier.js: how each earlier release wrote the agreement that an instructor signed (E221, 30 December 2026).
//
//   node tools/freeze_agreements.js <a clone of GradeLoop with its tags>            writes the file
//   node tools/freeze_agreements.js <the clone> --check                             says whether the file is what the tags give
//
// Nothing here is written by hand and nothing is imitated: from the release's own gl_checkin.js the tool takes agreementHTML and every
// declaration it needs, each exactly as shipped, comments included, and the same from gl_record_of_use.js and gl_workspace.js for what
// those two give it. A later release changes nothing in the file; it adds one block, once its agreement's words are old.
"use strict";
const fs = require("fs"), path = require("path"), cp = require("child_process"), crypto = require("crypto");
const RELEASES = ["1.2", "1.3", "1.4", "1.4.1", "1.5", "1.5.1"];      // 1.4.2's gl_checkin.js is 1.4.1's, byte for byte
const OUT = path.join(__dirname, "..", "gl_agreement_earlier.js"), sha = t => crypto.createHash("sha256").update(t).digest("hex");

// One pass over code from i: skips comments, strings, templates and regular expressions, tells each other character to see(c, i, depth), and
// stops where see says true. Gives the place it stopped.
function scan(t, i, see) {
  let depth = 0, last = "";
  const skipTo = q => { i++; while (i < t.length && t[i] !== q) i += t[i] === "\\" ? 2 : 1; i++; };
  const template = () => { i++; while (i < t.length && t[i] !== "`") { if (t[i] === "\\") i += 2; else if (t.startsWith("${", i)) { i += 2; const at = depth; run(() => depth < at); } else i++; } i++; };
  function run(inside) { while (i < t.length) { const c = t[i];
    if (t.startsWith("//", i)) { while (i < t.length && t[i] !== "\n") i++; continue; } if (t.startsWith("/*", i)) { i = t.indexOf("*/", i) + 2; continue; }
    if (c === '"' || c === "'") { skipTo(c); last = c; continue; } if (c === "`") { template(); last = c; continue; }
    if (c === "/" && "(,=:;!&|?{}[\n".includes(last || "\n")) { let set = false; i++; while (i < t.length && (set || t[i] !== "/")) { if (t[i] === "[") set = true; else if (t[i] === "]") set = false; i += t[i] === "\\" ? 2 : 1; } i++; last = "/"; continue; }
    if (")]}".includes(c)) { depth--; if (inside && inside()) { depth++; i++; return; } }
    if (see(c, i, depth)) return true; if ("([{".includes(c)) depth++; if (/\S/.test(c)) last = c; i++; } }
  run(null); return i; }
// the declarations at the top level of a file's one function (two spaces in): name -> its block, the text of the declaration to the end of its last line
function blocks(text) {
  const out = new Map(), head = /^  (?:async )?(function|const|let) ([\w$]+)?/gm; let m, end = 0;
  while ((m = head.exec(text))) { if (m.index < end) continue; const names = []; let e;
    if (m[1] === "function") { names.push(m[2]); let params = false; e = scan(text, m.index, (c, i, d) => { if (c === ")" && !d) params = true; return c === "}" && !d && params; }) + 1; }
    else { let from = m.index + m[0].length - (m[2] || "").length, want = true; e = scan(text, from, (c, i, d) => { if (want && /[\w$]/.test(c) && !d) { const n = /^[\w$]+/.exec(text.slice(i))[0]; names.push(n); want = false; } if (c === "," && !d) want = true; return c === ";" && !d; }) + 1; }
    const nl = text.indexOf("\n", e); end = nl < 0 ? text.length : nl; const block = { at: m.index, text: text.slice(m.index, end) }; for (const n of names) out.set(n, block); head.lastIndex = end; }
  return out;
}
// a block without its comments and its strings' words (what stands in \${...} stays): only its code names other declarations
function code(t) {
  let out = "", i = 0; const until = end => { while (i < t.length) { const c = t[i], two = t.slice(i, i + 2);
    if (end && c === end) { i++; return; } if (two === "//") { while (i < t.length && t[i] !== "\n") i++; continue; } if (two === "/*") { i = t.indexOf("*/", i) + 2; continue; }
    if (c === '"' || c === "'") { i++; while (i < t.length && t[i] !== c) i += t[i] === "\\" ? 2 : 1; i++; out += '""'; continue; }
    if (c === "`") { i++; while (i < t.length && t[i] !== "`") { if (t[i] === "\\") i += 2; else if (t.slice(i, i + 2) === "${") { i += 2; out += " "; until("}"); out += " "; } else i++; } i++; continue; }
    if (c === "/" && /[(,=:;!&|?{}\n]\s*$/.test(out.slice(-3))) { let set = false; i++; while (i < t.length && (set || t[i] !== "/")) { if (t[i] === "[") set = true; else if (t[i] === "]") set = false; i += t[i] === "\\" ? 2 : 1; } i++; continue; }
    out += c; i++; if (c === "{") { until("}"); out += "}"; } } };
  until(""); return out; }
// what a block names: every word of its code that is one of the file's declarations; neither a property (x.name) nor a key (name:)
const words = t => new Set((code(t).match(/(?:\.\.\.|(?<![\w$.]))[A-Za-z_$][\w$]*(?!\w|:)/g) || []).map(w => w.replace(/^\.\.\./, "")));
function closure(all, from, without) {
  const got = new Set(), todo = [...from]; while (todo.length) { const n = todo.pop(), b = all.get(n); if (!b || got.has(b) || without.includes(n)) continue; got.add(b); for (const w of words(b.text)) if (all.has(w)) todo.push(w); }
  return [...got].sort((a, b) => a.at - b.at).map(b => b.text).join("\n");
}
const uses = (text, name) => [...new Set([...code(text).matchAll(new RegExp(`\\b${name}\\.([\\w$]+)`, "g"))].map(m => m[1]))];

function make(clone) {
  const git = (...a) => cp.execFileSync("git", ["-C", clone, ...a], { encoding: "utf8", maxBuffer: 1 << 28 }).replace(/\r\n/g, "\n"), of = [];
  for (const v of RELEASES) { const tag = "v" + v, commit = git("rev-parse", `${tag}^{commit}`).trim(), file = f => git("show", `${tag}:${f}`);
    const C = file("gl_checkin.js"), R = file("gl_record_of_use.js"), W = file("gl_workspace.js");
    const c = closure(blocks(C), ["agreementHTML"], ["GLR", "GLW"]), rAll = blocks(R), rNames = uses(c, "GLR").filter(n => rAll.has(n)), r = closure(rAll, rNames, []), wAll = blocks(W), wNames = [...new Set([...uses(c, "GLW"), ...uses(r, "GLW"), ...[...r.matchAll(/gl_workspace\.js"\)\)\.([\w$]+)/g)].map(m => m[1])])].filter(n => wAll.has(n)), w = closure(wAll, wNames, []);
    const block = `(() => {
const GLW = (() => {
${w}
return { ${wNames.join(", ")} }; })();
const GLR = (() => { const root = { GLW };
${r}
return { ${rNames.join(", ")} }; })();
${c}
return agreementHTML; })()`;
    of.push(`// ---- ${v}: tag ${tag}, commit ${commit}
// gl_checkin.js      SHA-256 ${sha(C)}
// gl_record_of_use.js SHA-256 ${sha(R)}
// gl_workspace.js    SHA-256 ${sha(W)}
// this block         SHA-256 ${sha(block)}
OF[${JSON.stringify(v)}] = ${block};
`); }
  return `// GENERATED by tools/freeze_agreements.js from GradeLoop's released tags. Never edit it by hand.
// How each earlier release wrote the agreement: OF[release](check-in, { signed_by, signed_at }) is the agreement.html it would have made.
// gl_checkin.js compares its fingerprint with the one a signature kept, so that a signature made with an earlier release stands
// while the answers do (E221). Each block is the release's own code, unchanged; its words are not today's and are shown to nobody.
// tests/check_signed_before.js fails when a block is not what its tag gives.
"use strict";
(function (root) {
const OF = {};
${of.join("\n")}
if (typeof module !== "undefined" && module.exports) module.exports = OF; else root.GLE = OF;
})(typeof window !== "undefined" ? window : globalThis);
`;
}
module.exports = { make, RELEASES, OUT };
if (require.main === module) {
  const clone = process.argv[2]; if (!clone) { console.log("usage: node tools/freeze_agreements.js <a clone of GradeLoop with its tags> [--check]"); process.exit(2); }
  const text = make(path.resolve(clone));
  if (process.argv.includes("--check")) { const same = fs.existsSync(OUT) && fs.readFileSync(OUT, "utf8").replace(/\r\n/g, "\n") === text; console.log(same ? "PASS: gl_agreement_earlier.js is what the tags give" : "FAIL: gl_agreement_earlier.js is not what the tags give"); process.exit(same ? 0 : 1); }
  fs.writeFileSync(OUT, text); console.log(`${path.basename(OUT)}: ${text.length} bytes, ${RELEASES.length} releases`);
}
