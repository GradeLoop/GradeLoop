// Every Author, Print and Grade screen says which task is now, from gl_steps.js (addendum 17, O1; rulings register E5, E11).
//
//   node tests/check_tasks.js [shots-folder]   (F1 of 18 December: no "next" pill alone on a line, at 1100 px)
//     (Playwright, as check_layout.js; GL_CHROME=<path> runs it with that Chrome)
//
// Step: 1 Author and Print, and 5 Grade. Opens each screen as the page opens it and reads the line under the page's title
// (#taskNow) and the strip (#taskStrip): the task now, the ones done, the next. With a folder named, it saves a
// screenshot of the top of each screen there. Fixtures: an invented check-in (chat assistants Claude and Gemini) and the
// demo exam's author input, in the browser's private storage, removed at the end, pass or fail.
// Serves this folder on http://127.0.0.1:8805, GET only.
"use strict";
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http");
const ROOT = path.resolve(__dirname, ".."), PORT = 8805, B = `http://127.0.0.1:${PORT}/`, SHOTS = process.argv[2] || null;
const results = [];
function check(name, ok, detail) { results.push({ ok: !!ok }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${!ok && detail ? "  (" + detail + ")" : ""}`); }
const CASE = "tk99_exam";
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
    p = await (await b.newContext({ viewport: { width: 1100, height: 700 } })).newPage();
    const errs = []; p.on("pageerror", e => errs.push(e.message));
    await p.route(u => !u.href.startsWith(B), r => r.abort());
    const now = async () => { await p.waitForTimeout(500); return p.evaluate(() => ({ line: document.getElementById("taskNow").textContent.trim(),
      strip: [...document.querySelectorAll("#taskStrip span[data-task]")].map(s => s.className.split(" ")[0] + ":" + s.dataset.task),
      // F1: the strip's pills by line; a line holding only a "next" pill is the fault
      alone: (() => { const rows = {}; for (const s of document.querySelectorAll("#taskStrip span[data-task]")) { const t = Math.round(s.getBoundingClientRect().top); (rows[t] ||= []).push(s); }
        return Object.values(rows).filter(r => r.length === 1 && /^next/.test(r[0].className)).map(r => r[0].dataset.task); })() })); };
    // the strip, the line and the screen's title under them
    const shot = async name => { if (!SHOTS) return; await p.evaluate(() => window.scrollTo(0, 0));
      const y = await p.evaluate(() => document.getElementById("taskStrip").getBoundingClientRect().top + window.scrollY - 12);
      await p.screenshot({ path: path.join(SHOTS, `O1_${name}.png`), fullPage: true, clip: { x: 0, y, width: 1100, height: 150 } }); };
    const seen = {};
    // ---- Author and Print
    await p.goto(B + "GradeLoop_print.html?noauto=1"); await p.waitForTimeout(1500);
    seen.v1 = await now(); await shot("print_v1_choose");
    await p.evaluate(async name => {
      await LOADED; const o = await navigator.storage.getDirectory(); try { await o.removeEntry(name, { recursive: true }); } catch (e) {}
      const d = await o.getDirectoryHandle(name, { create: true }), a = await d.getDirectoryHandle("author", { create: true });
      const c = GLC.blank(); c.exam.course = "DEMO 101"; c.exam.title = "Final Exam"; c.exam.term = "Winter 2027"; c.exam.figures = true; c.persona.chat_assistants = ["Claude", "Gemini"];
      const put = async (dir, n, data) => { const w = await (await dir.getFileHandle(n, { create: true })).createWritable(); await w.write(data); await w.close(); };
      await put(d, "checkin.json", JSON.stringify(c)); await put(a, "exam.pdf", await (await fetch("demo/DEMO101_exam/source/exam_pages.pdf")).arrayBuffer());
      root = d; CK = await GLW.checkin(d); CKV = GLS.prefill("print", CK); PF.checkOn = true; await step0(a); window.__a = a; }, CASE);
    seen.format = await now(); await shot("print_formatting");
    await p.evaluate(() => figureScreen(true)); await p.waitForTimeout(800);
    seen.figures = await now(); await shot("print_figures");
    // a correction round: the demo's input with one part's points line taken out
    await p.evaluate(async () => { const t = (await (await fetch("demo/DEMO101_exam/author/author_input.md")).text()).replace(/^points:.*$/m, "");
      const w = await (await window.__a.getFileHandle("author_input.md", { create: true })).createWritable(); await w.write(t); await w.close();
      await putFile(window.__a, "figures_checked.json", JSON.stringify({ checked_at: "2026-12-18T00:00:00Z", figures: [{ name: "Q3.png", question: 3, part: null }] }));
      const f = await window.__a.getDirectoryHandle("figures", { create: true }); await putFile(f, "Q3.png", await (await fetch("demo/DEMO101_exam/author/figures/Q3.png")).arrayBuffer());
      await author(window.__a); });
    seen.correction = await now(); await shot("print_formatting_correction");
    await p.evaluate(async () => { const w = await (await window.__a.getFileHandle("author_input.md", { create: true })).createWritable();
      await w.write(await (await fetch("demo/DEMO101_exam/author/author_input.md")).text()); await w.close(); await author(window.__a); });
    seen.content = await now(); await shot("print_checking_every_question");
    for (const [k, v] of [["personal", "Q"], ["check", 2], ["confirm", 3], ["proof", 4], ["printfile", 5]]) { await p.evaluate(v => show(v), v); seen[k] = await now(); await shot("print_" + k); }
    // ---- Grade (the demo's rubrics are not copied in: no grading folder is needed to read the line)
    await p.goto(B + "GradeLoop_grade.html?noauto=1"); await p.waitForTimeout(1200);
    seen.g1 = await now();
    for (const [k, n, ok] of [["g_rubric", 5, false], ["g_plan_unapproved", 6, false], ["g_plan_approved", 6, true], ["g_board", 2, true], ["g_board_unapproved", 2, false]]) {
      await p.evaluate(([n, ok]) => { rubOk = ok; show(n); }, [n, ok]); seen[k] = await now(); await shot(k); }
    const L = k => seen[k].line, S = k => seen[k].strip.join(" ");
    check("O1 Print, choosing the folder: no task yet; the line names the first", L("v1") === "Next: Formatting your exam", L("v1"));
    check("O1 Author, step 0: Formatting your exam, with the first chat assistant from the check-in", L("format") === "Now: Formatting your exam, with Claude" && /^now:format/.test(S("format")), L("format"));
    check("O1 the figure screen: Marking the figures; Formatting not ticked, as no author input exists yet (T2)", L("figures") === "Now: Marking the figures" && /todo:format now:figures next:content/.test(S("figures")), `${L("figures")} | ${S("figures")}`);
    check("O1 a correction round says which task it belongs to, in the same form as every line (F3): \"Now: Formatting your exam, with Claude: one correction to send back\"", L("correction") === "Now: Formatting your exam, with Claude: one correction to send back", L("correction"));
    check("O1 the content check: Checking every question", L("content") === "Now: Checking every question", L("content"));
    check("O1 the personal-information check comes before Proof (E11)", L("personal") === "Now: Checking questions for personal information" && /todo:content now:personal next:proof/.test(S("personal")), `${L("personal")} | ${S("personal")}`);
    check("O1 Print's page check, Confirm and the proof are one task, Proof", ["check", "confirm", "proof"].every(k => L(k) === "Now: Proof" && /now:proof next:printfile/.test(S(k))), ["check", "confirm", "proof"].map(L).join(" | "));
    check("O1 Print file, then Solutions and rubrics named next (E10); Proof ticked only by its record (T2)", L("printfile") === "Now: Print file" && /todo:proof now:printfile next:solutions/.test(S("printfile")), `${L("printfile")} | ${S("printfile")}`);
    check("O1 Grade, the rubric screen: Solutions and rubrics", L("g_rubric") === "Now: Solutions and rubrics" && /now:solutions next:grading/.test(S("g_rubric")), `${L("g_rubric")} | ${S("g_rubric")}`);
    check("O1 Grade, Rubrics and who grades what: Solutions and rubrics while a rubric is unapproved, Grading once all are", L("g_plan_unapproved") === "Now: Solutions and rubrics" && L("g_plan_approved") === "Now: Grading" && !/solutions/.test(S("g_plan_approved")), `${L("g_plan_unapproved")} | ${L("g_plan_approved")} | ${S("g_plan_approved")}`);
    check("O1 Grade, grading: Grading; the solutions task shown, not done, only while a rubric is unapproved (E3, E11)", L("g_board") === "Now: Grading" && !/solutions/.test(S("g_board")) && /todo:solutions now:grading/.test(S("g_board_unapproved")), `${S("g_board")} | ${S("g_board_unapproved")}`);
    const lone = Object.entries(seen).filter(([, v]) => v.alone.length).map(([k, v]) => `${k}: ${v.alone.join(", ")}`);
    check("F1 at 1100 px no screen's strip leaves its \"next\" pill alone on a line", !lone.length, lone.join("; "));
    check("no page errors", errs.length === 0, errs.join(" | "));
  } catch (e) { check("the run", false, e && e.stack); }
  finally {
    if (p) try { await p.goto(B + "GradeLoop_print.html?noauto=1"); await p.evaluate(async n => { try { await (await navigator.storage.getDirectory()).removeEntry(n, { recursive: true }); } catch (e) {} }, CASE); } catch (e) {}
    await b.close(); srv.close();
  }
  const bad = results.filter(r => !r.ok).length;
  console.log(bad ? `FAIL: ${bad} of ${results.length}` : `PASS: ${results.length} checks`);
  process.exit(bad ? 1 : 0);
})();
