// GradeLoop: nothing runs in a page but GradeLoop's own files and the libraries THIRD_PARTY_NOTICES.md lists.
//
//   node tests/check_outside_code.js
//
// Step: every page. Invariant 5 (each page connects only to the computer itself), and the security points of 1.2:
// the outside code a page runs is one known list. The pages' Content-Security-Policy already allows scripts from
// GradeLoop's own folder only ('self'); this test makes sure that, inside that folder, every file a page loads to run
// is either GradeLoop's own (a file in this repository) or a file that lib_sources.json downloads for a library listed,
// with the same version, in THIRD_PARTY_NOTICES.md ("Libraries the pages run on"). What it reads: every page's
// <script src>; in the pages' own scripts and GradeLoop's own .js files, every import, importScripts, new Worker,
// WebAssembly path and other "lib/..." path; and the packages Pyodide is asked to load. It runs no browser.
"use strict";
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "..");
const results = [], check = (name, ok, detail = "") => results.push({ name, ok: !!ok, detail });
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");

// the libraries, as listed: lib_sources.json (what is downloaded, file by file) and THIRD_PARTY_NOTICES.md (what is declared)
const SOURCES = JSON.parse(read("lib_sources.json"));
const notices = read("THIRD_PARTY_NOTICES.md").split("## Libraries the pages run on")[1].split("\n## ")[0];
const rows = notices.split("\n").filter(l => /^\| (?!Library|---)/.test(l)).map(l => l.split("|").map(c => c.trim()));
const declared = s => { const m = s.name.match(/^(.*?)\s+(\d+\.\d+[.\d]*)\b/); if (!m) return null;
  const lib = m[1].replace(/^@[^/]+\//, "").toLowerCase(), version = m[2];
  return rows.some(r => r[1].toLowerCase().startsWith(lib) && r[2] === version) ? `${m[1]} ${version}` : null; };
const LIBFILE = new Map();   // "lib/<path>" -> the library it belongs to, for files of a library declared in the notices
for (const s of SOURCES) { const d = declared(s); if (d) for (const f of s.files) LIBFILE.set("lib/" + f.path, d); }
const LIBDIRS = new Set([...LIBFILE.keys()].map(f => f.slice(0, f.lastIndexOf("/") + 1)));

// GradeLoop's own code that runs in a page: every .html and .js file outside lib/, tests/, tools/ (those run in Node)
function code(dir, pre = "") { const out = []; for (const e of fs.readdirSync(path.join(ROOT, dir), { withFileTypes: true })) {
  if (e.name.startsWith(".") || /^(lib|node_modules|tests|tools)$/.test(e.name) && !pre) continue;
  const rel = pre ? pre + "/" + e.name : e.name;
  if (e.isDirectory()) out.push(...code(rel, rel)); else if (/\.(html|js|mjs)$/.test(e.name)) out.push(rel); } return out; }
const files = code("");

// every file named to be loaded and run
const refs = [], add = (f, line, what, ref) => refs.push({ at: `${f}:${line}`, what, ref });
for (const f of files) read(f).split(/\r?\n/).forEach((l, i) => {
  const bare = l.replace(/^\s*\/\/.*$/, "");
  for (const m of bare.matchAll(/<script\b[^>]*\bsrc="([^"]+)"/g)) add(f, i + 1, "script", m[1]);
  for (const m of bare.matchAll(/\b(?:importScripts|import)\s*\(\s*["'`]([^"'`]+)["'`]/g)) add(f, i + 1, "import", m[1]);
  for (const m of bare.matchAll(/^\s*import\b[^"'`;]*?(?:from\s*)?["']([^"']+)["']/g)) add(f, i + 1, "import", m[1]);
  for (const m of bare.matchAll(/\bnew\s+(?:Shared)?Worker\s*\(\s*["'`]([^"'`]+)["'`]/g)) add(f, i + 1, "worker", m[1]);
  for (const m of bare.matchAll(/["'`]([^"'`\s]+\.wasm)["'`]/g)) add(f, i + 1, "wasm", m[1]);
  for (const m of bare.matchAll(/["'`](lib\/[^"'`\s]+?\.(?:js|mjs))["'`]/g)) add(f, i + 1, "lib path", m[1]);
  for (const m of bare.matchAll(/["'`](lib\/[^"'`\s]+\/)["'`]/g)) add(f, i + 1, "lib folder", m[1]);
  for (const m of bare.matchAll(/\bloadPackage\s*\(\s*\[([^\]]*)\]/g)) for (const p of m[1].matchAll(/["']([^"']+)["']/g)) add(f, i + 1, "Pyodide package", p[1]);
});

// what each reference is
const OWN = new Set(files);
const WHEELS = SOURCES.filter(s => /\.whl$/.test(s.url) && declared(s)).map(s => s.url.split("/").pop().split("-")[0].toLowerCase().replace(/_/g, "-"));
const bad = refs.filter(r => {
  if (r.what === "Pyodide package") return !WHEELS.includes(r.ref.toLowerCase());
  const p = r.ref.replace(/^\.\//, "").split(/[?#]/)[0];
  if (/^[a-z]+:/i.test(p) || p.startsWith("//") || p.startsWith("/")) return true;   // anything from outside the GradeLoop folder
  if (p.startsWith("lib/")) return p.endsWith("/") ? !LIBDIRS.has(p) : !LIBFILE.has(p);
  return !OWN.has(p);
});
check("1 every file a page loads to run is GradeLoop's own or a listed file of a library in THIRD_PARTY_NOTICES.md",
  refs.length > 40 && bad.length === 0, bad.map(r => `${r.at} ${r.what} ${r.ref}`).join(" | ") || `${refs.length} references`);
const used = new Set(refs.filter(r => r.ref.startsWith("lib/")).map(r => r.ref.split("/")[1]));
check("2 every library folder a page loads from belongs to a library in THIRD_PARTY_NOTICES.md",
  [...used].every(d => [...LIBFILE.keys()].some(k => k.startsWith(`lib/${d}/`))), [...used].join(", "));
check("3 every library lib_sources.json downloads to run is in THIRD_PARTY_NOTICES.md with the same version",
  SOURCES.filter(s => s.files.some(f => /\.(js|mjs|wasm|whl)$/.test(f.path))).every(declared),
  SOURCES.filter(s => s.files.some(f => /\.(js|mjs|wasm|whl)$/.test(f.path)) && !declared(s)).map(s => s.name).join(", "));

let fail = 0;
for (const r of results) { console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name}${r.ok ? "" : "\n        " + r.detail}`); if (!r.ok) fail++; }
console.log(`\n${refs.length} references read in ${files.length} files.`);
console.log(fail ? `FAIL (${fail} of ${results.length} checks)` : `PASS (${results.length} checks)`);
process.exit(fail ? 1 : 0);
