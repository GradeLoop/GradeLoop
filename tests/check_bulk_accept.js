// Bulk accept never overwrites a hand grade (W1, 20 December 2026, from André Knoesen's Chrome walk of 3cbc2a5).
//
//   node tests/check_bulk_accept.js        (Playwright, as check_layout.js; GL_CHROME=<path> runs it with that Chrome)
//
// Terms. Bulk accept: Grade's button "Accept the AI's suggestion for ..." on a checked-out question. Hand grade: a score
// a person set by clicking rubric items on one answer.
// Fixtures, in the browser's private storage, removed at the end, pass or fail: an assessment folder made before the check-in,
// its grading folder with three unused printed booklets of the demo as answer pages (001 to 003, no student work), the
// demo's approved rubric for Q1 (items i1 and i2, 10 points each, adding), and invented AI suggestions for Q1: 001 i1 and
// i2, 002 i1, 003 i2, all sure. No AI provider is called.
// Driven with the mouse: Show AI suggestions; 001 graded by hand with i1 only (10, not the AI's 20); bulk accept.
//   W1a the button, after the hand grade, says "the 2 answers you have not graded" (before it: "all 3 answers")
//   W1b after bulk accept, the last row for 001 in results\q00.csv is the hand grade (i1, 10 points); 002 and 003 have the
//       AI's items
//   W1c the done line: "Accepted the AI's suggestion for 2 answers. The 1 you graded yourself is unchanged."
// Serves this folder on http://127.0.0.1:8809, GET only.
"use strict";
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http");
const ROOT = path.resolve(__dirname, ".."), PORT = 8809, B = `http://127.0.0.1:${PORT}/`;
const results = [];
function check(name, ok, detail) { results.push({ ok: !!ok }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${!ok && detail ? "  (" + detail + ")" : ""}`); }
const CASE = "ba99_exam";
(async () => {
  const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".pdf": "application/pdf", ".md": "text/plain", ".png": "image/png" };
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split("?")[0]); if (p.endsWith("/")) p += "index.html";
    const f = path.join(ROOT, path.normalize(p));
    if (req.method !== "GET" || !f.startsWith(ROOT) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" }); res.end(fs.readFileSync(f));
  });
  await new Promise(r => srv.listen(PORT, "127.0.0.1", r));
  const b = await chromium.launch({ ...(process.env.GL_CHROME ? { executablePath: process.env.GL_CHROME, args: ["--no-sandbox"] } : {}) });
  let p = null;
  try {
    p = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
    const errs = []; p.on("pageerror", e => errs.push(e.message));
    await p.route(u => !u.href.startsWith(B), r => r.abort());
    const until = async (fn, arg, ms = 45000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(fn, arg)) return true; await p.waitForTimeout(150); } return false; };
    // the fixture, built on Print's page (it has pdf-lib): three answer-page files, as Sort and match writes them
    await p.goto(B + "GradeLoop_print.html?noauto=1"); await p.waitForTimeout(1200);
    await p.evaluate(async name => {
      const o = await navigator.storage.getDirectory(); try { await o.removeEntry(name, { recursive: true }); } catch (e) {}
      const d = await o.getDirectoryHandle(name, { create: true }), put = async (dir, n, data) => { const w = await (await dir.getFileHandle(n, { create: true })).createWritable(); await w.write(data); await w.close(); };
      const sub = (dir, n) => dir.getDirectoryHandle(n, { create: true });
      const examText = await (await fetch("demo/DEMO101_exam/exam/exam.json")).text();
      await put(await sub(d, "exam"), "exam.json", examText);
      await put(await sub(d, "output"), "record.json", "{}");
      const g = await sub(d, "grading");
      await put(await sub(g, "exam"), "exam.json", examText);
      const src = await PDFLib.PDFDocument.load(await (await fetch("demo/DEMO101_exam/print/print_DEMO101FN_LEGAL.pdf")).arrayBuffer());
      const per = JSON.parse(examText).printed_pages || 8, bodies = await sub(g, "bodies");
      for (let k = 0; k < 3; k++) { const out = await PDFLib.PDFDocument.create(); out.addPage([src.getPage(0).getWidth(), src.getPage(0).getHeight()]);
        for (const pg of await out.copyPages(src, [2, 3, 4, 5].map(x => per * k + x))) out.addPage(pg);
        await put(bodies, "00" + (k + 1) + ".pdf", await out.save()); }
      for (let q = 0; q < 5; q++) await put(await sub(g, "rubric"), `q0${q}.json`, await (await fetch(`demo/DEMO101_rubrics/rubric/q0${q}.json`)).text());   // grading opens once every rubric is approved
      const met = { "001": ["i1", "i2"], "002": ["i1"], "003": ["i2"] }, answers = {};
      for (const ex in met) answers[ex] = { reading: "(invented reading)", met: met[ex], verdicts: met[ex].map(id => ({ id, status: "met" })) };
      await put(await sub(g, "ai"), "q00.json", JSON.stringify({ answers }));
      return true; }, CASE);
    // Grade, on the assessment folder; Q1 checked out
    await p.goto(B + "GradeLoop_grade.html?noauto=1"); await p.waitForTimeout(1200);
    await p.evaluate(async name => { document.getElementById("grader").value = "Dr. Test99"; await openFolder(await (await navigator.storage.getDirectory()).getDirectoryHandle(name), "exam"); }, CASE);
    await until(() => typeof shown !== "undefined" && shown === 6);
    await p.click("#toGrade"); await until(() => document.querySelectorAll("[data-grade]").length > 0);
    await p.click('[data-grade="0"]');   // Grade, for Q1: every question is the instructor's, so there is no check-out (E107)
    await until(() => !document.getElementById("v3").classList.contains("hide") && document.querySelectorAll("[data-it]").length > 0);
    if (!(await p.isChecked("#aiOn"))) await p.click("#aiOn");
    await until(() => !!document.getElementById("acceptAll"));
    const before = await p.evaluate(() => document.getElementById("acceptAll").textContent);
    if (!(await p.evaluate(() => document.getElementById("acceptAll").classList.contains("quiet")))) throw new Error("Accept the AI's suggestion is not outlined (1240)");
    // 001 graded by hand: i1 only
    const j1 = await p.evaluate(() => exams.indexOf("001"));
    await p.click(`#c${j1} [data-it="i1"]`);
    await p.waitForTimeout(500);
    const after = await p.evaluate(() => (document.getElementById("acceptAll") || {}).textContent || "");
    // 1.4 (G5, E36; section 8 #19): the button names the count it will fill
    check("W1a the button says the real count: 3 answers before any grade, 2 after one hand grade",
      before === "Accept the AI's suggestion for 3 answers" && after === "Accept the AI's suggestion for 2 answers", `${before} | ${after}`);
    const marked = await p.evaluate(j => document.getElementById("c" + j).getAttribute("data-graded-by"), j1);
    await p.click("#acceptAll");
    await until(() => !!document.getElementById("acceptDone"));
    await p.waitForTimeout(800);
    const line = await p.evaluate(() => document.getElementById("aiBar").textContent);
    const csv = await p.evaluate(async name => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle(name);
      return await (await (await (await (await d.getDirectoryHandle("grading")).getDirectoryHandle("results")).getFileHandle("q00.csv")).getFile()).text(); }, CASE);
    const head = csv.split("\n")[0], last = {}; for (const r of csv.trim().split("\n").slice(1)) { const c = r.split(","); last[c[0]] = { score: c[2], items: c[7], how: c[8], differs: c[9] }; }
    check("W1b the hand grade is the last row for 001 in results\\q00.csv (i1, 10 points, by_hand, graded by you); 002 and 003 have the AI's items, accepted_ai_all; the header has how and ai_differs (G5)",
      head === "exam_number,question,score,out_of,comment,grader,time,items,how,ai_differs" && marked === "you"
      && last["001"] && last["001"].items === "i1" && last["001"].score === "10" && last["001"].how === "by_hand"
      && last["002"] && last["002"].items === "i1" && last["002"].how === "accepted_ai_all" && last["002"].differs === "no" && last["003"] && last["003"].items === "i2" && last["003"].how === "accepted_ai_all", JSON.stringify({ head, marked, last }));
    check("W1c the done line: \"Filled 2 answers with the AI's suggestion; left 1 you graded by hand as they were.\" (#acceptDone)",
      /^Filled 2 answers with the AI's suggestion; left 1 you graded by hand as they were\./.test(line), line);
    check("no page errors", errs.length === 0, errs.join(" | "));
  } catch (e) { check("the run", false, e && e.stack); }
  finally {
    if (p) try { await p.goto(B + "GradeLoop_grade.html?noauto=1"); await p.evaluate(async n => { try { await (await navigator.storage.getDirectory()).removeEntry(n, { recursive: true }); } catch (e) {} }, CASE); } catch (e) {}
    await b.close(); srv.close();
  }
  const bad = results.filter(r => !r.ok).length;
  console.log(bad ? `FAIL: ${bad} of ${results.length}` : `PASS: ${results.length} checks`);
  process.exit(bad ? 1 : 0);
})();
