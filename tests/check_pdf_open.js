// GradeLoop: every PDF is opened through the one opener, which turns off pdf.js's code built from fonts.
//
//   node tests/check_pdf_open.js
//
// Step: every step that reads a PDF (1 Print, 2 Sort and match, 3 Check for names, 4 AI reader, 5 Grade, 6 Return).
// Invariants: 1 and 5. pdf.js, at its default, may build and run code from a font inside the PDF it opens (advisory
// GHSA-wgrm-67xf-hhpq, CVE-2024-4367); isEvalSupported: false stops it. The cause of the fault in 1.1 and earlier: each
// call to getDocument passed its own options and none named that one. Since 1.2, gl_workspace.js's openPdf is the
// only place that calls getDocument, and it sets the option. This test fails if any page, gl_*.js file, test or tool
// calls getDocument itself, or if the opener stops setting the option. It runs no browser; tests/check_no_data_kept.js
// checks the same at run time, in every page that reads a PDF.
"use strict";
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "..");
const results = [], check = (name, ok, detail = "") => results.push({ name, ok: !!ok, detail });

// GradeLoop's own code: every .html, .js and .mjs file outside lib/ (the downloaded libraries) and .git
function code(dir, pre = "") { const out = []; for (const e of fs.readdirSync(dir, { withFileTypes: true })) {
  if (e.name.startsWith(".") || (!pre && (e.name === "lib" || e.name === "node_modules"))) continue;
  const rel = pre ? pre + "/" + e.name : e.name;
  if (e.isDirectory()) out.push(...code(path.join(dir, e.name), rel)); else if (/\.(html|js|mjs)$/.test(e.name)) out.push(rel); } return out; }
const files = code(ROOT), CALL = /\bgetDocument\s*\(/g;
const OPENER = "  function openPdf(lib, src) { return lib.getDocument({ ...src, isEvalSupported: false }); }";
// the one other line allowed to call getDocument: check_no_data_kept.js's recorder, which passes each page's call through unchanged
const RECORDER = '        : src => { globalThis.__glPdfOpen({ isEvalSupported: src && "isEvalSupported" in src ? src.isEvalSupported : "not set" }); return t.getDocument(src); } }) : v; } }); });';

// 1. No getDocument call anywhere but the opener's one line (comments are not calls).
const calls = [];
for (const f of files) {
  if (f === "tests/check_pdf_open.js") continue;   // this file names the call it looks for
  fs.readFileSync(path.join(ROOT, f), "utf8").split(/\r?\n/).forEach((line, i) => {
    const bare = line.replace(/\/\/.*$/, "");
    if (CALL.test(bare) && !(f === "gl_workspace.js" && line === OPENER) && !(f === "tests/check_no_data_kept.js" && line === RECORDER)) calls.push(`${f}:${i + 1}`);
    CALL.lastIndex = 0;
  });
}
check("1 no getDocument call outside gl_workspace.js's openPdf", calls.length === 0, calls.join(", ") || `${files.length} files read`);

// 2. The opener: present once, as written, and setting the option after the caller's options, so no caller can undo it.
const ws = fs.readFileSync(path.join(ROOT, "gl_workspace.js"), "utf8");
check("2a gl_workspace.js holds the opener, once, with isEvalSupported: false after the caller's options",
  ws.split(/\r?\n/).filter(l => l === OPENER).length === 1);
let openPdf = () => null; try { ({ openPdf } = require(path.join(ROOT, "gl_workspace.js"))); } catch (e) { /* no Node opener: 2b and 2c fail */ }
if (typeof openPdf !== "function") openPdf = () => null;
let seen = null; const fake = { getDocument: o => { seen = o; return { promise: Promise.resolve("task") }; } };
const task = openPdf(fake, { data: new Uint8Array([1]), isEvalSupported: true, verbosity: 0 });
check("2b openPdf passes isEvalSupported: false, even when the caller asked for true", seen && seen.isEvalSupported === false, JSON.stringify(seen && { ...seen, data: "[bytes]" }));
check("2c openPdf passes the caller's other options and returns pdf.js's loading task", seen && seen.verbosity === 0 && seen.data instanceof Uint8Array && task && task.promise instanceof Promise);
check("2d the browser gets it as GLW.openPdf", /const API = \{ openPdf,/.test(ws) && /window\.GLW = API/.test(ws));

// 3. Every page that loads pdf.js loads gl_workspace.js before it, so GLW.openPdf is there for every call.
const pages = files.filter(f => /^[^/]+\.html$/.test(f)), late = [], usesLib = [];
for (const f of pages) {
  const s = fs.readFileSync(path.join(ROOT, f), "utf8"), lib = s.indexOf('<script src="lib/pdfjs/'), w = s.indexOf('<script src="gl_workspace.js">');
  if (lib < 0) continue; usesLib.push(f);
  if (w < 0 || w > lib) late.push(f);
}
check("3 every page that loads pdf.js loads gl_workspace.js first", late.length === 0 && usesLib.length >= 6, late.join(", ") || usesLib.join(", "));

let fail = 0;
for (const r of results) { console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name}${r.ok ? "" : (r.detail ? "\n        " + r.detail : "")}`); if (!r.ok) fail++; }
console.log(fail ? `\nFAIL (${fail} of ${results.length} checks)` : `\nPASS (${results.length} checks)`);
process.exit(fail ? 1 : 0);
