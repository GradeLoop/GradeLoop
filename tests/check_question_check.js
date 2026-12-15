// Check the question check (gl_question_check.js) and its one gate in Print's approval (GradeLoop_print.html).
//
//   cd <the GradeLoop folder>
//   node tests/check_question_check.js
//
// Needs Node 18 or later, and GradeLoop's libraries in lib/ (pdf.js and pdf-lib; the starter fetches them the first time).
// Step: 1 Author and Print. Invariants: 1 and 2 (no personal information asked for, so none written into answers).
// Why: the question check is the only place GradeLoop catches an exam question that asks students for personal
// information, and Print's approval must refuse while the check is missing, unresolved or out of date. Each part
// below fails when its fault is planted (the gate taken out of Print's approval; the fingerprint comparison taken
// out of QC.gate), so a pass means something.
//
// What it checks, with invented questions and the invented demo exam only:
//  1. The fixed rules on the practice set (tests/question_check/practice_questions.json): every flag as expected.
//  2. Where the text comes from: the demo exam through Author (author_input.md: 4 questions); a copy of the demo
//     through the PDF route (its pages have no text layer: every page an item signed off by sight); and a PDF with a
//     text layer, made here, split at "Question N".
//  3. The chat assistant's reply: refused when blank, not in the format, missing an item, answering an item the
//     exam does not have, or whose first words do not match; accepted in the format, also inside a code fence.
//  4. The gate (QC.gate): refuses with no record, with a flagged question not confirmed, with one marked "changed",
//     with no reply, with the other source, and after a question is edited following sign-off; passes when signed off.
//  5. The wiring: Print loads gl_question_check.js; Print's approval asks questionGate() first and returns, before
//     anything is built or written, when the gate refuses; questionGate() uses QC.gate. One gate: QC.gate is called
//     nowhere else that writes approval.json.
// It ends with PASS or FAIL, one line per check.
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const ROOT = path.resolve(__dirname, "..");
const QC = require(path.join(ROOT, "gl_question_check.js"));
const sha256 = async s => crypto.createHash("sha256").update(s, "utf8").digest("hex");
const results = [];
const check = (name, ok, detail = "") => results.push({ name, ok: !!ok, detail });

(async () => {
  for (const lib of ["lib/pdfjs/pdf.min.js", "lib/pdf-lib/pdf-lib.min.js"])
    if (!fs.existsSync(path.join(ROOT, lib))) { console.log(`${lib} is missing: start GradeLoop once (or run python get_libraries.py) first`); process.exit(2); }
  const pdfjs = require(path.join(ROOT, "lib/pdfjs/pdf.min.js"));
  pdfjs.GlobalWorkerOptions.workerSrc = path.join(ROOT, "lib/pdfjs/pdf.worker.min.js");
  const PDFLib = require(path.join(ROOT, "lib/pdf-lib/pdf-lib.min.js"));
  const pdfPages = async bytes => {   // as GradeLoop_print.html's currentQuestions() reads them
    const doc = await pdfjs.getDocument({ data: bytes, verbosity: 0 }).promise, pages = [];
    for (let i = 1; i <= doc.numPages; i++) { const tc = await (await doc.getPage(i)).getTextContent(); pages.push({ page: i, text: tc.items.map(t => t.str + (t.hasEOL ? "\n" : " ")).join("") }); }
    await doc.destroy(); return pages;
  };

  // 1. The rules on the practice set.
  const practice = JSON.parse(fs.readFileSync(path.join(ROOT, "tests/question_check/practice_questions.json"), "utf8")).questions;
  const wrong = practice.map((q, i) => ({ i: i + 1, q, got: QC.checkQuestion(q.text) })).filter(r => r.got.flag !== r.q.expect);
  check(`1 rules: practice set, ${practice.length} questions, every flag as expected`, practice.length >= 10 && !wrong.length,
        wrong.map(r => `question ${r.i}: expected ${r.q.expect}, got ${r.got.flag}`).join("; "));

  // 2. Where the text comes from.
  const md = fs.readFileSync(path.join(ROOT, "demo/DEMO101_exam/author/author_input.md"), "utf8");
  const demo = QC.questionsFromAuthor(md);
  check("2a source: the demo exam through Author, 4 questions with text", demo.length === 4 && demo.every(q => q.text && !q.noText),
        demo.map(q => q.label).join(", "));
  const demoPdf = QC.questionsFromPdf(await pdfPages(new Uint8Array(fs.readFileSync(path.join(ROOT, "demo/DEMO101_exam/source/exam_pages.pdf")))));
  check("2b source: a copy of the demo through the PDF route: no text layer, every page signed off by sight",
        demoPdf.length === 4 && demoPdf.every(q => q.noText && /no text layer/.test(q.label)), demoPdf.map(q => q.label).join(", "));
  const made = await PDFLib.PDFDocument.create(), font = await made.embedFont(PDFLib.StandardFonts.Helvetica), pg = made.addPage([612, 936]);
  [["Question 1", 800], ["Find the current in the loop.", 780], ["Question 2", 700], ["Write your email address below the line.", 680]]
    .forEach(([t, y]) => pg.drawText(t, { x: 50, y, size: 12, font }));
  const textPdf = QC.questionsFromPdf(await pdfPages(await made.save()));
  const textFlags = textPdf.map(q => QC.checkQuestion(q.text).flag);
  check("2c source: a PDF with a text layer, split at Question N, the email question flagged firm",
        textPdf.length === 2 && textPdf[0].label === "Question 1" && textFlags[0] === "none" && textFlags[1] === "firm",
        textPdf.map((q, i) => `${q.label}: ${textFlags[i]}`).join(", "));

  // 3. The reply.
  const line = (q, yn = "NO", k = "NONE", why = "asks only for circuit quantities") => `${q.item} | ${QC.firstWords(q.text)} | ${yn} | ${k} | ${why}`;
  const good = ["BEGIN QUESTION CHECK", ...demo.map(q => line(q)), "END QUESTION CHECK"].join("\n");
  const refused = (name, reply, words) => { const r = QC.parseReply(reply, demo); check(name, !r.ok && words.test(r.message || ""), r.message || "accepted"); };
  refused("3a reply refused: blank", "   \n ", /blank/);
  refused("3b reply refused: not in the format (no BEGIN and END lines)", demo.map(q => line(q)).join("\n"), /not in the format/);
  refused("3c reply refused: a line without five parts", good.replace(/\| NO \| NONE \|/, "| NO |"), /five parts/);
  refused("3d reply refused: an item missing", good.split("\n").filter(l => !l.startsWith("3 |")).join("\n"), /missing item 3/);
  refused("3e reply refused: an item the exam does not have", good.replace("END QUESTION CHECK", "5 | Some other question here | NO | NONE | none\nEND QUESTION CHECK"), /does not have/);
  refused("3f reply refused: first words that do not match this exam", good.replace(QC.firstWords(demo[1].text), "A 7 ohm resistor and a"), /do not match/);
  refused("3g reply refused: YES with NONE", good.replace(/^2 \| (.*?) \| NO \| NONE/m, "2 | $1 | YES | NONE"), /yes goes with firm or soft/);
  const ok = QC.parseReply("Here is my check:\n```\n" + good + "\n```\nLet me know.", demo);
  check("3h reply accepted: in the format, inside a code fence with words around it", ok.ok && ok.rows.length === 4, ok.message || "");

  // 4. The gate.
  const flagged = [...demo, { item: 5, label: "Question 5", text: "Write your full name and student ID, then sketch the circuit.", noText: false }];
  const reply = ["BEGIN QUESTION CHECK", ...flagged.map(q => q.item === 5 ? line(q, "YES", "FIRM", "asks for the name and ID") : line(q)), "END QUESTION CHECK"].join("\n");
  const parsed = QC.parseReply(reply, flagged), prints = await QC.fingerprints(flagged, sha256);
  const rulesFlags = flagged.map(q => QC.checkQuestion(q.text));
  const rec = decisions => JSON.parse(JSON.stringify(QC.record({ source: "author", questions: flagged, prints, rulesFlags, reply, parsed, decisions, by: "Test Person", at: "2026-12-15T15:00:00Z" })));
  const gate = (r, cur = prints, src = "author") => QC.gate(r, cur, src);
  const signed = rec({ 5: "confirmed" });
  check("4a gate passes: every flagged question confirmed, nothing changed", parsed.ok && gate(signed).ok, gate(signed).problems.join(" "));
  check("4b gate refuses: no record", !gate(null).ok && /not been checked/.test(gate(null).problems[0]));
  check("4c gate refuses: a flagged question with no sign-off", !gate(rec({})).ok && /no sign-off/.test(gate(rec({})).problems.join(" ")));
  check("4d gate refuses: a question marked to be changed", !gate(rec({ 5: "changed" })).ok && /marked to be changed/.test(gate(rec({ 5: "changed" })).problems.join(" ")));
  const noReply = rec({ 5: "confirmed" }); noReply.assistant_reply = "";
  check("4e gate refuses: no chat assistant reply in the record", !gate(noReply).ok && /reply is missing/.test(gate(noReply).problems.join(" ")));
  check("4f gate refuses: the record is from the other source", !gate(signed, prints, "pdf").ok);
  const edited = flagged.map(q => q.item === 2 ? { ...q, text: q.text.replace("6\\ \\text{V}", "9\\ \\text{V}") } : q);
  const editedPrints = await QC.fingerprints(edited, sha256);
  const g = gate(signed, editedPrints);
  check("4g gate refuses: a question edited after sign-off (the fingerprint no longer matches)", edited[1].text !== flagged[1].text && !g.ok && /Question 2 has changed/.test(g.problems.join(" ")), g.problems.join(" "));
  const mdEdited = md.replace("Find the total power delivered by the source.", "Find the total power delivered by the source, in watts.");
  const g2 = gate((() => { const r = JSON.parse(JSON.stringify(signed)); return r; })(), await QC.fingerprints(QC.questionsFromAuthor(mdEdited).concat(flagged[4]), sha256));
  check("4h gate refuses: the author input edited after sign-off", !g2.ok && /Question 2 has changed/.test(g2.problems.join(" ")), g2.problems.join(" "));

  // 5. The wiring in Print.
  const html = fs.readFileSync(path.join(ROOT, "GradeLoop_print.html"), "utf8");
  check("5a Print loads gl_question_check.js", /<script src="gl_question_check\.js"><\/script>/.test(html));
  const start = html.indexOf('$("approve").onclick = async () => {'), body = start < 0 ? "" : html.slice(start, html.indexOf("\n};", start));
  const at = re => { const m = body.match(re); return m ? m.index : -1; };
  const gateAt = at(/const g = await questionGate\(\);\s*\n\s*if \(!g\.ok\) \{[\s\S]*?return;\s*\n\s*\}/);
  const firstWork = Math.min(...[/show\(5\)/, /GL\.build\(/, /await write\(/].map(at).filter(i => i >= 0));
  check("5b Print's approval asks the gate first and returns when it refuses, before anything is built or written",
        start >= 0 && gateAt >= 0 && gateAt < firstWork, `gate at ${gateAt}, first work at ${firstWork}`);
  const qg = html.slice(html.indexOf("async function questionGate()"), html.indexOf("async function questionGate()") + 300);
  check("5c questionGate() decides with QC.gate on the exam's current questions", /QC\.gate\(await readCheck\(\), await QC\.fingerprints\(cur\.questions, shaText\), cur\.source\)/.test(qg));
  check("5d one gate: approval.json is written only in Print's approval", (html.match(/"approval\.json"/g) || []).length === 1 && body.includes('"approval.json"'));

  let pass = true;
  console.log("GradeLoop question check test, from the files in", ROOT);
  for (const r of results) { console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name}${r.detail ? "\n        " + r.detail : ""}`); pass = pass && r.ok; }
  console.log(pass ? `\nPASS (${results.length} checks)` : `\nFAIL (${results.filter(r => !r.ok).length} of ${results.length} checks failed)`);
  process.exit(pass ? 0 : 1);
})().catch(e => { console.log("FAIL: the test could not run: " + (e && e.stack || e)); process.exit(1); });
