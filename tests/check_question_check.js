// Check the question check (gl_question_check.js) and its one gate in Print's approval (GradeLoop_print.html).
//
//   cd <the GradeLoop folder>
//   node tests/check_question_check.js
//
// Needs Node 18 or later, and GradeLoop's libraries in lib/ (pdf.js and pdf-lib; the starter fetches them the first time).
// Step: 1 Typeset. Invariants: 1 and 2 (no personal information asked for, so none written into answers).
// Why: the question check is the only place GradeLoop catches an exam question that asks students for personal
// information, and Print's approval must refuse while the check is missing, unresolved or out of date. Each part
// below fails when its fault is planted (the gate taken out of Print's approval; the fingerprint comparison taken
// out of QC.gate), so a pass means something.
//
// What it checks, with invented questions and the invented demo exam only:
//  1. The fixed rules on the practice set (tests/question_check/practice_questions.json): every flag as expected; and
//     every rule in RULES has its line in the prompt's FIRM or SOFT list, as its kind, so the two cannot drift apart.
//  2. Where the text comes from: the demo exam through Author (author_input.md: 4 questions); a copy of the demo
//     through the PDF route (its pages have no text layer: every page an item signed off by sight); and a PDF with a
//     text layer, made here, split at "Question N".
//  3. The chat assistant's reply: refused when blank, not in the format, missing an item, answering an item the
//     exam does not have, or whose first words do not match; accepted in the format, also inside a code fence.
//  4. The gate (QC.gate): refuses with no record, with a flagged question not confirmed, with one marked "changed",
//     with no reply, with the other source, and after a question is edited following sign-off; passes when signed off.
//     The third choice, "keep the question, but never send its answers": resolved when the question's boxes are graded
//     by people only; refused when one of them is not, or when no box was marked. The question-to-box mapping.
//  5. The wiring: Print loads gl_question_check.js; Print's approval asks questionGate() first and returns, before
//     anything is built or written, when the gate refuses; questionGate() uses QC.gate. One gate: QC.gate is called
//     nowhere else that writes approval.json.
//  6. AI assistance (GradeLoop_reader.html, planWork, run here as written there): a box graded by people only is never
//     sent, to read or to suggest. Fails when that refusal is planted out.
//  7. Print reopened (GradeLoop_print.html, restorePeople, run here as written there): a box kept "people only" in
//     exam\exam.json, or by a "never send" question in exam\question_check.json, is ticked again when Print rebuilds its
//     boxes; Print's Confirm step calls restorePeople before it draws the boxes. Fails when that is planted out.
// It ends with PASS or FAIL, one line per check.
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const ROOT = path.resolve(__dirname, "..");
const QC = require(path.join(ROOT, "gl_question_check.js"));
const sha256 = async s => crypto.createHash("sha256").update(s, "utf8").digest("hex");
const results = [];
const check = (name, ok, detail = "") => results.push({ name, ok: !!ok, detail });

(async () => {
  for (const lib of ["lib/pdfjs/node/pdf.min.mjs", "lib/pdf-lib/pdf-lib.min.js"])
    if (!fs.existsSync(path.join(ROOT, lib))) { console.log(`${lib} is missing: start GradeLoop once (or run python get_libraries.py) first`); process.exit(2); }
  // pdf.js's Node build (lib/pdfjs/node, from the same download as the pages' build), and GradeLoop's one opener
  const { pathToFileURL } = require("url"), { openPdf, closePdf } = require(path.join(ROOT, "gl_workspace.js"));
  const pdfjs = await import(pathToFileURL(path.join(ROOT, "lib/pdfjs/node/pdf.min.mjs")).href);
  pdfjs.GlobalWorkerOptions.workerSrc = pathToFileURL(path.join(ROOT, "lib/pdfjs/node/pdf.worker.min.mjs")).href;
  const PDFLib = require(path.join(ROOT, "lib/pdf-lib/pdf-lib.min.js"));
  const pdfPages = async bytes => {   // as GradeLoop_print.html's currentQuestions() reads them
    const doc = await openPdf({ data: bytes, verbosity: 0 }, pdfjs), pages = [];
    for (let i = 1; i <= doc.numPages; i++) { const tc = await (await doc.getPage(i)).getTextContent(); pages.push({ page: i, text: tc.items.map(t => t.str + (t.hasEOL ? "\n" : " ")).join("") }); }
    await closePdf(doc); return pages;
  };

  // 1. The rules on the practice set.
  const practice = JSON.parse(fs.readFileSync(path.join(ROOT, "tests/question_check/practice_questions.json"), "utf8")).questions;
  const wrong = practice.map((q, i) => ({ i: i + 1, q, got: QC.checkQuestion(q.text) })).filter(r => r.got.flag !== r.q.expect);
  check(`1 rules: practice set, ${practice.length} questions, every flag as expected`, practice.length >= 10 && !wrong.length,
        wrong.map(r => `question ${r.i}: expected ${r.q.expect}, got ${r.got.flag}`).join("; "));

  // 1b. Every rule has its line in the prompt, in the list of its own kind (FIRM or SOFT). A rule added without a line
  // here fails, so a new rule cannot reach the rules without reaching the prompt.
  const PROMPT_LINES = { name: "- a name:", partner: "a partner's", student_id: "- a student ID", email: "- an email address", phone: "- a phone number",
    address: "- an address", birth_date: "- a date of birth", health: "- health", family: "- family or household", finances: "- money",
    home: "- where the student lives", age: "- their age", personal_account: "an account of their own life", wellbeing: "- how the student feels" };
  const promptText = fs.readFileSync(path.join(ROOT, "prompts/question_check.md"), "utf8");
  const firmList = promptText.slice(promptText.indexOf("Answer YES with FIRM"), promptText.indexOf("Answer YES with SOFT"));
  const softList = promptText.slice(promptText.indexOf("Answer YES with SOFT"), promptText.indexOf("Answer NO with NONE"));
  const adrift = QC.RULES.filter(r => !PROMPT_LINES[r.id] || !(r.kind === "firm" ? firmList : softList).includes(PROMPT_LINES[r.id])).map(r => `${r.id} (${r.kind})`);
  check(`1b rules and prompt: each of the ${QC.RULES.length} rules has its line in the prompt's ${"FIRM or SOFT"} list`, firmList && softList && !adrift.length,
        adrift.length ? "no matching line in the prompt for: " + adrift.join(", ") : "");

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
  const gate = (r, cur = prints, src = "author", boxes = []) => QC.gate(r, cur, src, boxes);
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

  // 4i-4m. The third choice, and the boxes.
  const bx = [{ name: "Q1", page: 1 }, { name: "2(a)", page: 2 }, { name: "2(b)", page: 2 }, { name: "Q3", page: 3 }, { name: "Q4", page: 4 }, { name: "Q5", page: 4 }];
  check("4i boxes: Question 2 owns 2(a) and 2(b); Question 5 owns Q5; Page 2 owns its boxes; an unknown question owns none",
    JSON.stringify(QC.boxesFor({ label: "Question 2" }, bx)) === '["2(a)","2(b)"]' && JSON.stringify(QC.boxesFor({ label: "Question 5" }, bx)) === '["Q5"]'
    && JSON.stringify(QC.boxesFor({ label: "Page 2 (no text layer)" }, bx)) === '["2(a)","2(b)"]' && QC.boxesFor({ label: "Question 9" }, bx).length === 0);
  const never = JSON.parse(JSON.stringify(QC.record({ source: "author", questions: flagged, prints, rulesFlags, reply, parsed, decisions: { 5: QC.DECISIONS.never }, by: "Test Person", at: "2026-12-15T15:00:00Z", neverBoxes: { 5: ["Q5"] } })));
  const peopleQ5 = bx.map(b => ({ ...b, people: b.name === "Q5" })), notPeople = bx.map(b => ({ ...b, people: false }));
  check("4j gate passes: \"never send\" recorded, its box graded by people only", never.questions[4].decision === "never send" && JSON.stringify(never.questions[4].never_send_boxes) === '["Q5"]'
    && gate(never, prints, "author", peopleQ5).ok, gate(never, prints, "author", peopleQ5).problems.join(" "));
  const g3 = gate(never, prints, "author", notPeople);
  check("4k gate refuses: \"never send\" but its box is not graded by people only", !g3.ok && /Q5 is not graded by people only/.test(g3.problems.join(" ")), g3.problems.join(" "));
  const noBox = JSON.parse(JSON.stringify(never)); noBox.questions[4].never_send_boxes = [];
  check("4l gate refuses: \"never send\" with no box marked", !gate(noBox, prints, "author", peopleQ5).ok);
  check("4m gate: the third choice is one of three decisions, named in one place", JSON.stringify(Object.values(QC.DECISIONS)) === '["confirmed","changed","never send"]');

  // 5. The wiring in Print.
  const html = fs.readFileSync(path.join(ROOT, "GradeLoop_print.html"), "utf8");
  check("5a Print loads gl_question_check.js", /<script src="gl_question_check\.js"><\/script>/.test(html));
  const start = html.indexOf('$("approve").onclick = async () => {'), body = start < 0 ? "" : html.slice(start, html.indexOf("\n};", start));
  const at = re => { const m = body.match(re); return m ? m.index : -1; };
  const gateAt = at(/const g = await questionGate\(\);\s*\n\s*if \(!g\.ok\) \{[\s\S]*?return;\s*\n\s*\}/);
  const firstWork = Math.min(...[/show\(5\)/, /GL\.build\(/, /await write\(/].map(at).filter(i => i >= 0));
  check("5b Print's approval asks the gate first and returns when it refuses, before anything is built or written",
        start >= 0 && gateAt >= 0 && gateAt < firstWork, `gate at ${gateAt}, first work at ${firstWork}`);
  const qg = html.slice(html.indexOf("async function questionGate()"), html.indexOf("async function questionGate()") + 400);
  check("5c questionGate() decides with QC.gate on the exam's current questions and boxes", /QC\.gate\(await readCheck\(\), await QC\.fingerprints\(cur\.questions, shaText\), cur\.source, boxState\(\)\)/.test(qg));
  check("5d one gate: approval.json is written only in Print's approval", (html.match(/"approval\.json"/g) || []).length === 1 && body.includes('"approval.json"'));

  // 6. AI assistance: planWork, as written in GradeLoop_reader.html, run with an invented exam.
  const rd = fs.readFileSync(path.join(ROOT, "GradeLoop_reader.html"), "utf8");
  const a6 = rd.indexOf("// planWork: begin"), b6 = rd.indexOf("// planWork: end");
  if (a6 < 0 || b6 < a6) check("6 AI assistance: planWork found between its markers", false);
  else {
    const src = rd.slice(a6, b6);
    const make = new Function("Q", "AI", "exams", "isRead", "isSugg", "rubOk", "rubStamp", "RUB", "BLANK", "isTyped", "hasWords", "GLW", src + "\nreturn planWork;");   // BLANK: 1.4's confirmed blank boxes (G1)
    const read = a => a && typeof a.reading === "string", sugg = a => a && Array.isArray(a.met);
    const Qs = [{ i: 0, name: "Q1", people_only: false }, { i: 1, name: "Q2", people_only: true }];
    const AIs = { 0: { answers: { "001": { reading: "I = 1 A" }, "002": { reading: "I = 2 A" } } }, 1: { answers: { "001": { reading: "x" }, "002": { reading: "y" } } } };
    const pw = make(Qs, AIs, ["001", "002"], read, sugg, () => true, () => "r", {}, new Set(), i => Qs[i].typed, (i, ex) => read(AIs[i].answers[ex]), { mateOut: () => false, keptPhoto: () => false, count: (n, w) => `${n} ${w}` });      // GLW: no part shares a page here. isTyped, hasWords: 1.5.2, a typed answer is not read
    const r1 = pw("read", [0, 1], true), r2 = pw("suggest", [0, 1], false);
    check("6 AI assistance: a question graded by people only is never sent, to read or to suggest, and the page says so",
      r1.work.length === 2 && r1.work.every(w => w.i === 0) && r2.work.length === 2 && r2.work.every(w => w.i === 0)
      && r1.skipped.some(t => /Q2: graded by people only/.test(t)), JSON.stringify({ read: r1.work, suggest: r2.work }));
  }

  // 7. Print reopened: the people-only choices read back.
  const ph = fs.readFileSync(path.join(ROOT, "GradeLoop_print.html"), "utf8");
  const r0 = ph.indexOf("// restorePeople: begin"), r1 = ph.indexOf("// restorePeople: end");
  if (r0 < 0 || r1 < r0) check("7 Print: restorePeople found between its markers", false);
  else {
    const restorePeople = new Function(ph.slice(r0, r1) + "\nreturn restorePeople;")();
    const examJson = JSON.parse(fs.readFileSync(path.join(ROOT, "demo/DEMO101_exam/exam/exam.json"), "utf8"));
    examJson.boxes = examJson.boxes.map(b => ({ ...b, people_only: b.name === "Q4" }));             // Q4 kept people only at the last print
    const rebuilt = () => examJson.boxes.map(e => ({ page: e.page - 2, x0: e.rect_mm[0] + 0.1, y0: e.rect_mm[1], x1: e.rect_mm[2], y1: e.rect_mm[3], name: e.name }));   // as Print rebuilds them from the PDF
    const fromExam = rebuilt(), back1 = restorePeople(fromExam, examJson, null);
    const fromCheck = rebuilt(), back2 = restorePeople(fromCheck, null, { questions: [{ decision: "never send", never_send_boxes: ["2(a)", "2(b)"] }, { decision: "confirmed" }] });
    check("7a Print reopened: a box people only in exam.json is ticked again, and no other",
      JSON.stringify(back1) === '["Q4"]' && fromExam.filter(b => b.people).map(b => b.name).join() === "Q4", JSON.stringify(back1));
    check("7b Print reopened: the boxes of a \"never send\" question are ticked again, from the question check's record",
      JSON.stringify(back2) === '["2(a)","2(b)"]', JSON.stringify(back2));
    const tc = ph.slice(ph.indexOf('async function prepare()'), ph.indexOf('$("rows").innerHTML'));
    check("7c Print's Confirm step reads them back (restorePeople) before it draws the boxes", /restorePeople\(boxes, ex, await readCheck\(\)\)/.test(tc));
  }

  let pass = true;
  console.log("GradeLoop question check test, from the files in", ROOT);
  for (const r of results) { console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name}${r.detail ? "\n        " + r.detail : ""}`); pass = pass && r.ok; }
  console.log(pass ? `\nPASS (${results.length} checks)` : `\nFAIL (${results.filter(r => !r.ok).length} of ${results.length} checks failed)`);
  process.exit(pass ? 0 : 1);
})().catch(e => { console.log("FAIL: the test could not run: " + (e && e.stack || e)); process.exit(1); });
