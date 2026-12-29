// The form of a printed question (E170, André Knoesen, 27 December 2026; rulings of the coordinator, 28 December 2026).
//
//   node tests/check_question_form.js       (Playwright, one worker; about 10 seconds)
//
//   QF1 a part: one line starts with its label, its words follow at once, its points stand once, at the side; no heading, no caption
//   QF2 a question without parts: the same
//   QF3 a question with parts: the words they share under the question's own label, with the question's total once at its side (E180); with one part only, no total
//   QF4 an "(n points)" of the instructor's own stays in the words of a prepared exam, with no message; an Author exam is still stopped
//   QF5 the student package: only the label and the points Bring in read come off a paragraph part
//   QF6 an answer space over a page of a prepared exam is a stop, never a smaller box
//   QF7 the course once: in the package's name, the folder's name and the name on the step bar
// Invented questions only. Serves this folder on http://127.0.0.1:8847, GET only; any other address is refused. Ends with PASS or FAIL.
"use strict";
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http");
const P = require("../gl_publish.js"), C = require("../gl_checkin.js");
const ROOT = path.resolve(__dirname, ".."), PORT = 8847, B = `http://127.0.0.1:${PORT}/`, J = JSON.stringify;
let ok = 0, n = 0;
const check = (t, c, d) => { n++; if (c) ok++; console.log((c ? "PASS  " : "FAIL  ") + t + (c || !d ? "" : "  (" + d + ")")); };
const HEAD = "# X\n\n## Exam details (required)\n\nexam title: T\ncourse: C\nterm: Fall 2026\n\n## Questions (required)\n\n";
const PARTS = HEAD + "## Question 1\nlabel: 1\n\nShared words.\n\n### (a)\nlabel: 1(a)\npoints: 6\nanswer space: 5 cm\n\nFirst part (2 points for the sign).\n\n### (b)\nlabel: 1(b)\npoints: 1\nanswer space: 5 cm\n\nSecond part. (1 point)\n\n## Question 7\nlabel: 7\n\n### (a)\nlabel: 7(a)\npoints: 7\nanswer space: 5 cm\n\nComplete the exercise.\n\n## Question 8\nlabel: 8\npoints: 4\nanswer space: 5 cm\n\nStands alone.\n";
(async () => {
  const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm", ".css": "text/css", ".json": "application/json", ".woff2": "font/woff2" };
  const srv = http.createServer((req, res) => { const f = path.join(ROOT, path.normalize(decodeURIComponent(req.url.split("?")[0])));
    if (req.method !== "GET" || !f.startsWith(ROOT) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" }); res.end(fs.readFileSync(f)); });
  await new Promise(r => srv.listen(PORT, "127.0.0.1", r));
  const b = await chromium.launch(process.env.GL_CHROME ? { executablePath: process.env.GL_CHROME, args: ["--no-sandbox"] } : {});
  try {
    const p = await (await b.newContext()).newPage(); await p.route(u => !u.href.startsWith(B), r => r.abort());
    await p.goto(B + "GradeLoop_print.html?noauto=1"); await p.waitForTimeout(800);
    // what each block prints, as a reader sees it: its lines, the words at the side apart
    const print = (md, prepared) => p.evaluate(([md, prepared]) => { const R = GLA.read(md, prepared), d = document.createElement("div"); if (R.problems.length) return { problems: R.problems };
      return { problems: [], blocks: GLA.blocks(R, { name: "", figs: {}, problems: [], missing: new Set() }).map(x => { d.innerHTML = x.html; const side = [...d.querySelectorAll(".qpts")].map(e => { const t = e.textContent; e.remove(); return t; }); d.querySelectorAll(".abox").forEach(e => e.remove());
        return { lines: [...d.children].map(e => e.textContent.replace(/\s+/g, " ").trim()).filter(Boolean), side }; }) }; }, [md, prepared]);
    const r = await print(PARTS, true), k = r.blocks || [];
    check("QF1 a part prints as one line, its label and then its words, with its points once at the side; no heading and no caption", k.length === 4 && J(k[2]) === J({ lines: ["7(a) Complete the exercise."], side: ["7 points"] }), J(r));
    check("QF2 a question without parts: the same", J(k[3]) === J({ lines: ["8 Stands alone."], side: ["4 points"] }), J(k[3]));
    check("QF3 the words the parts share stand under the question's label, with its total once at the side; the first part follows, with its own on a line of its own", k[0] && J(k[0].lines) === J(["1 Shared words.", "1(a) First part (2 points for the sign)."]) && J(k[0].side) === J(["7 points", "6 points"]), J(k[0]));
    const author = await print(PARTS, false);
    check("QF4 the instructor's own \"(n points)\" stays in a prepared exam, a repeat at the end too, with no message; on the Author route the repeat is still a stop", k[1] && J(k[1]) === J({ lines: ["1(b) Second part. (1 point)"], side: ["1 point"] }) && author.problems.length === 1 && /repeats its points/.test(author.problems[0]), J([k[1], author.problems]));
    const big = PARTS.replace("answer space: 5 cm\n\nComplete", "answer space: 40 cm\n\nComplete"), b40 = await print(big, true);
    check("QF6 a prepared exam's answer space of 40 cm is a stop that names the question and says what would be lost", b40.problems.length === 1 && /^7\(a\): its answer space does not fit on one page with its words; it would print 16\.0 cm shorter/.test(b40.problems[0]), J(b40.problems));
    const bar = await p.evaluate(async () => { const o = await navigator.storage.getDirectory(), out = []; for (const [i, [course, title]] of [["ENG6", "ENG 6: Mini-Project 1"], ["ENG6", "Midterm"]].entries()) { const nm = "qf99_" + i, d = await o.getDirectoryHandle(nm, { create: true }), e = await d.getDirectoryHandle("exam", { create: true }), w = await (await e.getFileHandle("exam.json", { create: true })).createWritable();
      await w.write(JSON.stringify({ course, title, term: "Winter 2027" })); await w.close(); out.push((await GLW.project(d)).name); await o.removeEntry(nm, { recursive: true }); } return out; });
    check("QF7a the step bar's name for an exam says the course once", J(bar) === J(["ENG 6: Mini-Project 1, Winter 2027", "ENG6 Midterm, Winter 2027"]), J(bar));
  } finally { await b.close(); srv.close(); }

  const GLI = require("../gl_intake.js"), rows = ["(a) (6 points) Find the gain (2 points for the sign). Then its unit. (6 points)", "(b) Bench work (4 points) Measure it (1 point)."];
  const q = "# Assignment details\n\nTitle: T\nCourse: ZZ 9\nTerm: Winter 2027\nInstructor: T\n\n## Problem 1\n\nThe stem.\n\n" + rows.join("\n\n") + "\n\nEND OF FILE\n";
  const each = f => "## Problem 1\n\n" + [["(a)", 6], ["(b)", 4]].map(([l, s]) => `### ${l} (${s} points)\n\n${f(s)}\n\n`).join("") + "END OF FILE\n";
  const gate = GLI.gate({ "h_questions.md": q, "h_solutions.md": each(() => "Solution: a worked solution, in enough words.\n\nFinal answer: 1"), "h_rubric.md": "Kind: A\n\n" + each(s => `Final answer: 1\n\n- (${s} pt) right`) }, { kind: "homework" });
  let words = null, why = ""; try { const rec = { units: GLI.unitsFrom(gate, { exam: { kind: "homework" }, services: { ai_grading: false } }).map(u => ({ ...u, name: u.label_generic })) };
    words = P.studentPackage({ rec, gate, meta: { course: "ZZ 9", title: "T", term: "Winter 2027" }, fingerprint: "0".repeat(64), figures: {} }).problems.flatMap(x => x.subsections.map(u => u.description)); } catch (e) { why = e.message; }
  check("QF5 the student package keeps every \"(n points)\" but the one Bring in read as the part's points, and its label", words && words[0] === "Find the gain (2 points for the sign). Then its unit. (6 points)" && /^Bench work\s+Measure it \(1 point\)\.$/.test(words[1]), J([words, why, gate.findings.filter(f => f.kind === "stop")]));
  const T = C.titleWithoutCourse;
  check("QF7b the course once: the package's name, and the title without its course however it is spaced; a title that only begins alike is left as it is",
    P.packageName({ course: "ENG6", title: "ENG6: Mini-Project 1 Post-Lab" }) === "ENG6_Mini_Project_1_Post_Lab_OPEN_IN_APP.json" && P.packageName({ course: "ENG6", title: "ENG 6: Mini-Project 1 Post-Lab" }) === "ENG6_Mini_Project_1_Post_Lab_OPEN_IN_APP.json"
    && T("ENG 6", "ENG6 Lab 2") === "Lab 2" && T("ENG 6", "ENG 60 Lab 2") === "ENG 60 Lab 2" && T("ENG 6", "ENG 6") === "ENG 6" && T("", "Lab 2") === "Lab 2", J([P.packageName({ course: "ENG6", title: "ENG 6: Mini-Project 1 Post-Lab" }), T("ENG 6", "ENG6 Lab 2")]));
  console.log(ok === n ? `\nPASS: ${n} checks` : `\nFAIL (${n - ok} of ${n} checks failed)`); process.exit(ok === n ? 0 : 1);
})();
