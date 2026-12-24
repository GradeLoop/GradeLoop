// Check that no front page or identity page can reach the AI assistance step's request (VERIFYING.md, claim 13).
//
//   cd <the GradeLoop folder>
//   node tests/check_identity_pages.js
//
// Needs Node 18 or later, and GradeLoop's libraries in lib/ (pdf-lib and pdf.js; the starter fetches them the first time).
// Step: 2 Sort and match, and 4 AI assistance. Invariants: 1 and 2.
// Why: AI assistance cuts each answer from an exam's answer-page PDF (grading\bodies). Two pieces of code keep the
// front page and page 2 (name, ID and signature) out of every request: Sort and match's buildBody, which never writes
// an identity page into that PDF, and bodyPage, which maps each answer box to its page there. Both rest on one rule,
// gl_answer_pages.js, used by every page that writes, cuts or returns answer pages. This test runs buildBody as written
// in GradeLoop_scan_in.html, and the rule as written in gl_answer_pages.js, with an invented booklet, and fails if any
// page an answer box can be cut from holds an identity page, or if any page carries its own copy of the rule.
//
// What it does, with the demo exam's layout (exam\exam.json: 6 pages, identity pages 1 and 2, 5 answer boxes):
//  1. Makes a scanned booklet of 6 pages whose text says which page it is: "IDENTITY PAGE k" on pages 1 and 2,
//     "ANSWER PAGE k" on the others.
//  2. Runs buildBody on it, and reads the answer-page PDF back: no "IDENTITY" on any page; page 1 is the cover with the
//     booklet number; then answer pages 3 to 6, in order.
//  3. For every answer box, bodyPage gives the answer-page PDF's page holding that box's own booklet page; a box placed
//     on page 1 or 2 gets no page at all, so nothing is cut.
//  4. One rule: no page or script but gl_answer_pages.js defines it (the copies were: a loop skipping exam.identity, and
//     "order.indexOf(b.page)"), and the five pages that use it (Sort and match, Check for names, AI assistance, Grade, Return)
//     load gl_answer_pages.js and call it.
// It ends with PASS or FAIL, one line per check.
"use strict";
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "..");
const results = [];
const check = (name, ok, detail = "") => results.push({ name, ok: !!ok, detail });

(async () => {
  for (const lib of ["lib/pdfjs/node/pdf.min.mjs", "lib/pdf-lib/pdf-lib.min.js"])
    if (!fs.existsSync(path.join(ROOT, lib))) { console.log(`${lib} is missing: start GradeLoop once (or run python get_libraries.py) first`); process.exit(2); }
  const PDFLib = require(path.join(ROOT, "lib/pdf-lib/pdf-lib.min.js"));
  // pdf.js's Node build (lib/pdfjs/node, from the same download as the pages' build), and GradeLoop's one opener
  const { pathToFileURL } = require("url"), { openPdf, closePdf } = require(path.join(ROOT, "gl_workspace.js"));
  const pdfjs = await import(pathToFileURL(path.join(ROOT, "lib/pdfjs/node/pdf.min.mjs")).href);
  pdfjs.GlobalWorkerOptions.workerSrc = pathToFileURL(path.join(ROOT, "lib/pdfjs/node/pdf.worker.min.mjs")).href;
  const exam = JSON.parse(fs.readFileSync(path.join(ROOT, "demo/DEMO101_exam/exam/exam.json"), "utf8"));

  // the two pieces of code, as written: buildBody in Sort and match's page, and the one answer-page rule
  const GLP = require(path.join(ROOT, "gl_answer_pages.js")), bodyPage = GLP.bodyPage;
  const scan = fs.readFileSync(path.join(ROOT, "GradeLoop_scan_in.html"), "utf8");
  const a = scan.indexOf("async function buildBody("), z = scan.indexOf("if (false && typeof module", a);
  const buildBody = new Function("GLP", scan.slice(a, z) + "\nreturn buildBody;")(GLP);

  // 1. An invented scanned booklet.
  const scanDoc = await PDFLib.PDFDocument.create(), font = await scanDoc.embedFont(PDFLib.StandardFonts.Helvetica);
  for (let k = 1; k <= exam.pages; k++) {
    const pg = scanDoc.addPage([612, 936]);
    pg.drawText(exam.identity.includes(k) ? `IDENTITY PAGE ${k}: name and student ID` : `ANSWER PAGE ${k}`, { x: 60, y: 860, size: 14, font });
  }
  const pages = {}; for (let k = 1; k <= exam.pages; k++) pages[k] = [0, k - 1];

  // 2. buildBody, and what it wrote.
  const out = await buildBody(PDFLib, [scanDoc], "017", pages, exam.layout, exam.identity, exam.pages);
  const doc = await openPdf({ data: out.bytes, verbosity: 0 }, pdfjs), text = [];
  for (let i = 1; i <= doc.numPages; i++) text[i] = (await (await doc.getPage(i)).getTextContent()).items.map(t => t.str).join(" ");
  const answerPages = [...Array(exam.pages).keys()].map(k => k + 1).filter(k => !exam.identity.includes(k));
  check("2a buildBody: no identity page in the answer-page PDF", text.every(t => !/IDENTITY/.test(t || "")), text.slice(1).map((t, i) => `page ${i + 1}: ${t}`).join(" | "));
  check("2b buildBody: page 1 is the cover with the booklet number only", /Exam number/.test(text[1]) && /017/.test(text[1]));
  check(`2c buildBody: then the answer pages ${answerPages.join(", ")}, in order`,
    doc.numPages === 1 + answerPages.length && answerPages.every((k, j) => text[j + 2].includes(`ANSWER PAGE ${k}`)));

  // 3. bodyPage, for every answer box, and for a box on an identity page.
  const wrong = exam.boxes.filter(bx => { const p = bodyPage(bx, exam); return !p || !String(text[p]).includes(`ANSWER PAGE ${bx.page}`); });
  check(`3a bodyPage: each of the ${exam.boxes.length} answer boxes is cut from its own answer page`, !wrong.length, wrong.map(bx => `${bx.name} (page ${bx.page})`).join(", "));
  const onIdentity = exam.identity.map(k => bodyPage({ ...exam.boxes[0], page: k }, exam));
  check("3b bodyPage: a box on page 1 or 2 gets no page, so nothing is cut or sent", onIdentity.every(p => p === null), JSON.stringify(onIdentity));
  const reach = new Set(exam.boxes.concat(exam.identity.map(k => ({ ...exam.boxes[0], page: k }))).map(bx => bodyPage(bx, exam)).filter(Boolean));
  check("3c no page an answer can be cut from holds an identity page", [...reach].every(p => !/IDENTITY/.test(text[p] || "")));
  await closePdf(doc);

  // 4. One rule.
  const files = fs.readdirSync(ROOT).filter(n => /\.html$/.test(n) || (/^gl_.*\.js$/.test(n) && n !== "gl_answer_pages.js"));
  const copies = [];
  for (const n of files) {
    const t = fs.readFileSync(path.join(ROOT, n), "utf8");
    for (const [re, what] of [[/identity\.includes\(k\)/g, "a loop skipping exam.identity"], [/order\.indexOf\(b\.page\)/g, "order.indexOf(b.page)"], [/function (bodyPage|answerPages)\b/g, "its own bodyPage or answerPages"]])
      for (const m of t.matchAll(re)) copies.push(`${n}:${t.slice(0, m.index).split("\n").length} (${what})`);
  }
  check("4a one rule: no page or script but gl_answer_pages.js carries its own copy", !copies.length, copies.join("; "));
  const users = ["GradeLoop_scan_in.html", "GradeLoop_names.html", "GradeLoop_reader.html", "GradeLoop_grade.html", "GradeLoop_return.html"];
  const loose = users.filter(n => { const t = fs.readFileSync(path.join(ROOT, n), "utf8"); return !t.includes('<script src="gl_answer_pages.js"></script>') || !/GLP\.(bodyPage|answerPages)\(/.test(t); });
  check("4b the five pages that write, cut or return answer pages load gl_answer_pages.js and use it", !loose.length, loose.join(", "));

  let pass = true;
  console.log("GradeLoop identity pages test, from the files in", ROOT);
  for (const r of results) { console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name}${r.detail && !r.ok ? "\n        " + r.detail : ""}`); pass = pass && r.ok; }
  console.log(pass ? `\nPASS (${results.length} checks)` : `\nFAIL (${results.filter(r => !r.ok).length} of ${results.length} checks failed)`);
  process.exit(pass ? 0 : 1);
})().catch(e => { console.log("FAIL: the test could not run: " + (e && e.stack || e)); process.exit(1); });
