// Check the record of use and its bug-report summary (gl_record_of_use.js), and their wiring in AI assistance and Return.
//
//   cd <the GradeLoop folder>
//   node tests/check_record_of_use.js
//
// Needs Node 18 or later; nothing else. Step: 4 AI assistance and 6 Return. Invariants: 1, 2 and 7: the summary is the one
// part of the record meant to leave the computer, so it must hold no answers, no AI replies, no names and no booklet numbers.
// Why: the summary is built only from an allowed list of fields (SUMMARY_FIELDS). This test plants a name, a student ID
// and booklet numbers in a copy of the log and the approvals, and fails if any reaches the summary;
// with the allowed list replaced by "every field", it fails, so a pass means the list does the work.
//
// What it does, with invented data only (the invented student "Ada Example", ID 990012345, booklets 017, 042, 093):
//  1. Copies the demo exam's approvals into a temporary assessment folder, adds a question-check sign-off, and writes an AI
//     reader log as the page writes it: a run line, three calls and one failed call. The temporary folder is removed.
//  2. The record (record_of_use.html): the run, the answers by question and booklet number, the held-back count, the
//     failed call, every sign-off, and the statement that the record stays on this computer.
//  3. The summary: version, browser, step, counts and timings present; the error message present with its numbers masked;
//     no planted value, no exam code, no folder path, no answer text and no reply.
//  4. A log from GradeLoop 1.0.0 (calls only, no run line): read, with the held-back count "not recorded".
//  5. The wiring: AI assistance and Return load gl_record_of_use.js and mount the box; AI assistance logs a run line with
//     the held-back count, and a line for each failed call.
// It ends with PASS or FAIL, one line per check.
"use strict";
const fs = require("fs"), path = require("path"), os = require("os");
const ROOT = path.resolve(__dirname, "..");
const GLR = require(path.join(ROOT, "gl_record_of_use.js"));
const results = [];
const check = (name, ok, detail = "") => results.push({ name, ok: !!ok, detail });
const NAME = "Ada Example", ID = "990012345", BOOKLETS = ["017", "042", "093"];

const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "gradeloop_record_test_"));
try {
  // 1. A temporary assessment folder.
  const ex = path.join(tmp, "DEMO101_exam");
  const put = (rel, data) => { const p = path.join(ex, rel); fs.mkdirSync(path.dirname(p), { recursive: true }); fs.writeFileSync(p, typeof data === "string" ? data : JSON.stringify(data, null, 1)); };
  const demo = rel => JSON.parse(fs.readFileSync(path.join(ROOT, "demo/DEMO101_exam", rel), "utf8"));
  put("author/content_approval.json", { ...demo("author/content_approval.json"), approved_by: NAME });
  put("exam/approval.json", { ...demo("exam/approval.json"), approved_by: NAME });
  put("exam/exam.json", demo("exam/exam.json"));
  put("exam/question_check.json", { format: "gradeloop-question-check-1", source: "author", signed_by: NAME, signed_at: "2026-12-15T14:00:00Z",
    questions: [{ item: 1, label: "Question 1", decision: "no flag" }, { item: 2, label: "Question 2", decision: "confirmed" }], assistant_reply: `BEGIN QUESTION CHECK ... ${NAME} ...` });
  const call = (q, b, t) => ({ time: t, step: "read", run: 1, question: q, exam_number: b, name_check: "on", service: "anthropic", endpoint: "https://api.anthropic.com/v1/messages",
    model: "claude-test", prompt_sha256: "0".repeat(64), text_sent: `Transcribe the answer of ${NAME}, ${ID}`, status: 200, input_tokens: 900, output_tokens: 120, reply: `${NAME} wrote I = 1 A; ID ${ID}` });
  const log = [
    { type: "run", time: "2026-12-15T15:00:00Z", step: "read", service: "anthropic", endpoint: "https://api.anthropic.com/v1/messages", model: "claude-test", answers: 4, runs: 1, calls: 4, held_back: 2, kept_out: 1, name_check: "on" },
    call("Q1", BOOKLETS[0], "2026-12-15T15:00:05Z"), call("Q1", BOOKLETS[2], "2026-12-15T15:00:09Z"), call("2(a)", BOOKLETS[0], "2026-12-15T15:00:14Z"),
    { type: "error", time: "2026-12-15T15:00:20Z", step: "read", question: "Q1", exam_number: BOOKLETS[1], service: "anthropic", model: "claude-test", status: 529,
      error: `${BOOKLETS[1]}: overloaded while sending the answer of ${ID}` },
  ];
  put("grading/ai/log/2026-12-15T15-00-00-000Z_read.jsonl", log.map(l => JSON.stringify(l)).join("\n") + "\n");
  // read it as the page's GLR.readAll does
  const read = rel => { try { return JSON.parse(fs.readFileSync(path.join(ex, rel), "utf8")); } catch (e) { return null; } };
  const logDir = path.join(ex, "grading/ai/log");
  const files = { logs: fs.readdirSync(logDir).filter(n => /\.jsonl$/.test(n)).map(n => ({ name: n, text: fs.readFileSync(path.join(logDir, n), "utf8") })),
    contentApproval: read("author/content_approval.json"), approval: read("exam/approval.json"), questionCheck: read("exam/question_check.json"), examCode: read("exam/exam.json").code };
  const f = GLR.facts({ ...files, version: "1.1 (test)", browser: "TestBrowser/1.0", madeAt: "2026-12-15T16:00:00Z" });

  // 2. The record.
  const html = GLR.recordHTML(f);
  fs.writeFileSync(path.join(ex, "record_of_use.html"), html);
  check("2a record: one run, read, 3 answers sent, 3 calls, 2 held back, 1 failed call",
    f.runs.length === 1 && f.runs[0].step === "read" && f.runs[0].answers_sent === 3 && f.runs[0].calls === 3 && f.runs[0].held_back === 2 && f.runs[0].calls_failed === 1);
  check("2b record: the answers listed by question and booklet number", /<b>Q1<\/b>: 017, 093/.test(html) && /<b>2\(a\)<\/b>: 017/.test(html));
  check("2c record: every sign-off (content, questions, print file)", ["Author: content approved", "Questions checked and signed off", "Print: print file approved"].every(s => html.includes(s)) && html.includes("Question 2: confirmed"));
  check("2d record: says it stays on this computer and that GradeLoop sends it nowhere", /stays on this computer/.test(html) && /GradeLoop sends it nowhere/.test(html));
  check("2e record: a page with no script", !/<script/i.test(html) && /default-src 'none'/.test(html));

  // 3. The summary.
  const s = GLR.bugSummary(f);
  const has = ["gradeloop_version: 1.1 (test)", "browser: TestBrowser/1.0", "step: read", "answers_sent: 3", "calls: 3", "calls_failed: 1", "held_back: 2", "kept_out: 1", "duration_seconds: 20", "service: anthropic", "name_check: on"];
  check("3a summary: version, browser, step, settings, counts and timings", has.every(x => s.includes(x)), has.filter(x => !s.includes(x)).join("; "));
  check("3b summary: the error message, with the booklet number and the ID masked", s.includes("HTTP 529: [booklet]: overloaded while sending the answer of [number]"));
  const planted = [NAME, "Ada", ID, ...BOOKLETS.map(b => new RegExp(`\\b${b}\\b`)), "DEMO101", "Transcribe the answer", "wrote I = 1 A", "api.anthropic.com", "jsonl", "grading", path.sep === "\\" ? "C:\\" : "/tmp", "Test Person"];
  const leaked = planted.filter(p => p instanceof RegExp ? p.test(s) : s.includes(p));
  check("3c summary: no planted name, ID or booklet number; no exam code, path, answer text or reply", !leaked.length, leaked.map(String).join("; "));

  // 4. A 1.0.0 log.
  const old = GLR.facts({ logs: [{ name: "2026-12-10T10-00-00-000Z_suggest.jsonl", text: [call("Q3", "005", "2026-12-10T10:00:01Z"), { ...call("Q3", "005", "2026-12-10T10:00:02Z"), run: 2 }].map(l => JSON.stringify({ ...l, step: "suggest" })).join("\n") }], version: "x", browser: "y", madeAt: "z" });
  check("4 a 1.0.0 log (calls only): read, held back \"not recorded\"", old.runs[0].step === "suggest" && old.runs[0].answers_sent === 1 && old.runs[0].runs_per_answer === 2 && /not recorded/.test(old.runs[0].held_back));

  // 5. The wiring.
  const reader = fs.readFileSync(path.join(ROOT, "GradeLoop_reader.html"), "utf8"), ret = fs.readFileSync(path.join(ROOT, "GradeLoop_return.html"), "utf8");
  check("5a AI assistance and Return load gl_record_of_use.js and mount the box",
    [reader, ret].every(h => h.includes('<script src="gl_record_of_use.js"></script>') && /GLR\.mount\(\$\("recordBox"\)/.test(h) && h.includes('id="recordBox"')));
  check("5b AI assistance logs a run line with the held-back count, and a line for each failed call",
    /callLog\(\{ type: "run",[^}]*held_back: plan\.held/.test(reader) && /catch \(e\) \{ failed\+\+;[^\n]*\n\s*await callLog\(\{ type: "error"/.test(reader));
  check("5c the summary is built from SUMMARY_FIELDS only",
    /for \(const k of SUMMARY_FIELDS\.about\)/.test(fs.readFileSync(path.join(ROOT, "gl_record_of_use.js"), "utf8")) && /for \(const k of SUMMARY_FIELDS\.run\)/.test(fs.readFileSync(path.join(ROOT, "gl_record_of_use.js"), "utf8")));
  if (process.env.GLR_KEEP) fs.copyFileSync(path.join(ex, "record_of_use.html"), process.env.GLR_KEEP);
} finally { fs.rmSync(tmp, { recursive: true, force: true }); }

// interface section 5.7 (E43 item 8): Copy for a bug report points to the exam's zip, beside the button, never in the summary
{ const named = GLR.zipHint({ intake: true, givenBack: { zips: [{ name: "zz99_exam_v2_gradeloop.zip", version: 2 }] } }), none = GLR.zipHint({ intake: true, givenBack: null }), author = GLR.zipHint({ intake: false });
  const src = fs.readFileSync(path.join(ROOT, "gl_record_of_use.js"), "utf8");
  check("Z1 an exam brought in from a prepared folder: Copy for a bug report names its last zip and where it was saved ([data-glr=zip]); with none saved yet, it says how to save one; an Author exam gets no line; the summary's fields are unchanged",
    /Also attach this exam's zip, zz99_exam_v2_gradeloop\.zip, from where your browser saved it \(usually Downloads\)/.test(named) && /no student data/.test(named) && /press Save your exam's zip/.test(none) && author === ""
    && /data-glr="zip"/.test(src) && JSON.stringify(GLR.SUMMARY_FIELDS.checkin) === JSON.stringify(["checkin_saved_at", "privacy_level", "protections_off", "agreement_signed_at"]), JSON.stringify([named, none, author])); }

let pass = true;
console.log("GradeLoop record of use test, from the files in", ROOT);
for (const r of results) { console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name}${r.detail ? "\n        " + r.detail : ""}`); pass = pass && r.ok; }
console.log(`temporary assessment folder removed: ${!fs.existsSync(tmp)}`);
console.log(pass ? `\nPASS (${results.length} checks)` : `\nFAIL (${results.filter(r => !r.ok).length} of ${results.length} checks failed)`);
process.exit(pass ? 0 : 1);
