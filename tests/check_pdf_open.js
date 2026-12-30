// GradeLoop: every PDF is opened through the one opener, which turns off pdf.js's code built from fonts.
//
//   node tests/check_pdf_open.js
//
// Step: every step that reads a PDF (1 Print, 2 Sort and match, 3 Check for names, 4 AI assistance, 5 Grade, 6 Return).
// Invariants: 1 and 5. pdf.js, at its default, may build and run code from a font inside the PDF it opens (advisory
// GHSA-wgrm-67xf-hhpq, CVE-2024-4367); isEvalSupported: false stops it. 1.2 ships pdf.js 6.5.438, which has no such path. The cause of the fault in 1.1 and earlier: each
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
const OPENER = "  async function openPdf(src, lib) { lib = lib || await pdfjs(); return inPdfTurn(() => lib.getDocument({ ...src, wasmUrl: PDF_WASM, isEvalSupported: false }).promise); }";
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
let openPdf = async () => null; try { ({ openPdf } = require(path.join(ROOT, "gl_workspace.js"))); } catch (e) { /* no Node opener: 2b and 2c fail */ }
if (typeof openPdf !== "function") openPdf = async () => null;
(async () => {
  let seen = null; const fake = { getDocument: o => { seen = o; return { promise: Promise.resolve("the document") }; } };
  const doc = await openPdf({ data: new Uint8Array([1]), isEvalSupported: true, wasmUrl: "https://example.invalid/", verbosity: 0 }, fake);
  check("2b openPdf passes isEvalSupported: false and its own wasmUrl, even when the caller asked otherwise",
    seen && seen.isEvalSupported === false && seen.wasmUrl === null, JSON.stringify(seen && { ...seen, data: "[bytes]" }));
  check("2c openPdf passes the caller's other options and gives the document", seen && seen.verbosity === 0 && seen.data instanceof Uint8Array && doc === "the document");
  check("2d the browser gets it as GLW.openPdf, with GLW.closePdf, GLW.pdfjs and GLW.pdfWorkerFailed", /const API = \{ openFolder, openPdf, closePdf, pdfjs, pdfWorkerFailed,/.test(ws) && /window\.GLW = API/.test(ws));
  const destroys = files.filter(f => f !== "tests/check_pdf_open.js").flatMap(f => fs.readFileSync(path.join(ROOT, f), "utf8").split(/\r?\n/).map((l, i) => /\.destroy\(\)/.test(l.replace(/\/\/.*$/, "")) && !(f === "gl_workspace.js" && /async function closePdf/.test(l)) ? `${f}:${i + 1}` : null).filter(Boolean));
  check("2e every document is closed through GLW.closePdf (pdf.js 6 has no destroy() on a document)", destroys.length === 0, destroys.join(", "));

  // 3. Only gl_workspace.js loads pdf.js and starts its worker; no page carries its own script tag or worker for it, and
  // every page that reads PDFs loads gl_workspace.js and asks for pdf.js as it loads.
  const own = [];
  for (const f of files) {
    if (f === "gl_workspace.js" || f.startsWith("tests/")) continue;
    fs.readFileSync(path.join(ROOT, f), "utf8").split(/\r?\n/).forEach((l, i) => { if (/lib\/pdfjs\/|pdfjsLib\.GlobalWorkerOptions/.test(l.replace(/\/\/.*$/, ""))) own.push(`${f}:${i + 1}`); });
  }
  const readers = files.filter(f => /^[^/]+\.html$/.test(f) && /GLW\.openPdf\(/.test(fs.readFileSync(path.join(ROOT, f), "utf8")));
  const unloaded = readers.filter(f => { const s = fs.readFileSync(path.join(ROOT, f), "utf8"); return !s.includes('<script src="gl_workspace.js"></script>') || !/^(?:<script>)?GLW\.pdfjs\(\);/m.test(s); });
  check("3 only gl_workspace.js loads pdf.js or starts its worker; the pages that read PDFs ask for it as they load",
    own.length === 0 && readers.length >= 6 && unloaded.length === 0, [...own, ...unloaded].join(", ") || readers.join(", "));

  let fail = 0;
  for (const r of results) { console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name}${r.ok ? "" : (r.detail ? "\n        " + r.detail : "")}`); if (!r.ok) fail++; }
  console.log(fail ? `\nFAIL (${fail} of ${results.length} checks)` : `\nPASS (${results.length} checks)`);
  process.exit(fail ? 1 : 0);
})();
