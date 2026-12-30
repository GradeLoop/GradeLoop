// Every page against the WCAG 2.1 A and AA rules of axe-core 4.14.1 (E177 of 28 December 2026; 1.5.2). A failure stops a release.
//
//   npm install axe-core@4.14.1            (once, beside Playwright; it is a tool of this test and is not part of GradeLoop)
//   node tests/check_accessibility.js      (Playwright, one worker; about 9 minutes)
//   node tests/check_accessibility.js GradeLoop_grade.html      one page, with every element that fails
//
//   AX8 Help in a window 320 px wide, in light and in dark (order 1346, H7)
//   AX7 Grade's table of rubrics and who grades with a rubric still to be written, in light and in dark
//   AX6 the demo homework and the demo exam, each walked from its first page to its last: every screen on the way, in light and in dark
//       (tests/axe_each_step.js, loaded before the walks of check_demo_homework.js, check_no_data_kept.js and check_grade_status.js)
//   AX5 Check for names and AI assistance with a held answer cleared, in light and in dark; the orange of "Cleared" is at least 4.5 to 1 on white
//       and on the pale grey box
//   AX4 each GradeLoop page with the demo exam open, and with an invented homework open (a question being graded on Grade), in light and in dark, as it is and with
//       every hidden part shown; on AI assistance each question's tick box carries the question's label
//   AX3 each page in a window 320 px wide, with every hidden part shown: nothing runs out of it (WCAG 1.4.10)
//   AX2 the progress drawing reads as a list of steps
//   AX1 each of the 13 pages, with every hidden part shown and every fold open, in light and in dark
// axe-core cannot see everything: whether a page can be used with the keyboard alone, and what a screen reader makes of it, a person checks.
// Serves this folder on http://127.0.0.1:8863, GET only; any other address is refused. No student data.
// Two tests also run it on screens as they are filled in: check_grade_status.js (a question being graded) and check_submissions_page.js
// (files held, and Return). They use axeOn(page), exported here.
"use strict";
if (require.main !== module) { const T = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
  // every failure on the screen as it is now, one line each; "axe-core is not installed" when it is not
  module.exports = { axeOn: async p => { let src; try { src = require("fs").readFileSync(require.resolve("axe-core/axe.min.js"), "utf8"); } catch (e) { return ["axe-core is not installed: npm install axe-core@4.14.1"]; }
    await p.evaluate(src); return p.evaluate(async t => (await axe.run(document, { runOnly: { type: "tag", values: t }, resultTypes: ["violations"] })).violations.flatMap(v => v.nodes.map(x => `${v.id}: ${x.target.join(" ")} ${(x.any[0] || x.all[0] || x.none[0] || {}).message}`)), T); } };
} else {
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http");
const ROOT = path.resolve(__dirname, ".."), PORT = 8863, B = `http://127.0.0.1:${PORT}/`, WANT = "4.14.1", TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
let AXE; try { AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8"); } catch (e) { console.log(`FAIL  axe-core is not installed: npm install axe-core@${WANT}`); process.exit(1); }
if (require("axe-core/package.json").version !== WANT) { console.log(`FAIL  axe-core is ${require("axe-core/package.json").version}, not ${WANT}`); process.exit(1); }
const PAGES = fs.readdirSync(ROOT).filter(f => /\.html$/.test(f)).sort(), only = process.argv[2];
// what is wider than the window, a table that scrolls inside itself aside
const sidewaysNow = () => { const W = document.documentElement.clientWidth; if (document.documentElement.scrollWidth <= W) return []; return [document.documentElement.scrollWidth + " px", ...[...document.body.querySelectorAll("*")].filter(e => e.getClientRects().length && e.getBoundingClientRect().right > W + 1 && !e.closest("table, .sr")).slice(0, 6).map(e => e.tagName + "#" + e.id)]; };
// the demo exam as it ships, and an invented homework of two students (99 and up), each in a folder of the browser's private storage
const HOMEWORK = async files => {
  const o = await navigator.storage.getDirectory(), put = async (dir, f, data) => { let d = await o.getDirectoryHandle(dir, { create: true }); const s = f.split("/"); for (const q of s.slice(0, -1)) d = await d.getDirectoryHandle(q, { create: true }); const w = await (await d.getFileHandle(s.at(-1), { create: true })).createWritable(); await w.write(data); await w.close(); };
  for (const [f, t] of files) await put("ax99_exam", f, Uint8Array.from(atob(t), c => c.charCodeAt(0)));
  const c = GLC.blank(); c.persona.name = "A. Tester99"; c.persona.chat_assistants = ["Claude", "Gemini"]; Object.assign(c.exam, { source: "prepared_folder", kind: "homework", course: "DEMO 101", title: "Homework 1", term: "Winter 2027", folder_name: "ax99_hw" }); c.services.ai_grading = true;
  const K = { on: true, service: "anthropic", region: null, model: "claude-invented-1" }; c.grading.ai = { service: "anthropic", region: "", model: K.model }; c.grading.ai_use = { scope: "all", reading: { ...K }, categorizing: { ...K }, suggesting: { ...K } }; GLC.settle(c); GLC.aiSettle(c);
  await put("ax99_hw", "checkin.json", JSON.stringify(c)); await put("ax99_hw", "classlist/classlist.csv", 'student_id,name\n990000001,"Testfam1, Testgiv1"\n990000002,"Testfam2, Testgiv2"\n');
  const boxes = ["1(a)", "1(b)"].map((name, i) => ({ name, points: 10, page: i + 1, rect_mm: [15, 20, 200, 180], region_id: "q0" + i, unit_id: "q0" + i, people_only: i === 1, answer_type: i ? "image" : "typed", text: "An invented question." }));
  await put("ax99_hw", "grading/exam/exam.json", JSON.stringify({ code: "AX99", course: "DEMO 101", kind: "homework", pages: 2, identity: [], crops: "crops", boxes }));
  const cv = document.createElement("canvas"); cv.width = 740; cv.height = 300; const x = cv.getContext("2d");
  for (const k of ["991", "992"]) { for (const q of ["q00", "q01"]) { x.fillStyle = "#fff"; x.fillRect(0, 0, 740, 300); x.fillStyle = "#000"; x.font = "40px serif"; x.fillText("invented " + k, 40, 100); await put("ax99_hw", `grading/crops/${k}/${q}.png`, await new Promise(r => cv.toBlob(r, "image/png"))); }
    await put("ax99_hw", `submissions/typed/${k}.json`, JSON.stringify({ gradeloop_answers: 1, number: k, text: { q00: "The gain is 7." } })); }
  for (const [i, u] of boxes.entries()) await put("ax99_hw", `grading/rubric/q0${i}.json`, JSON.stringify({ question: u.name, points: 10, mode: "subtract", answer: "7", status: "approved", approved_by: "A. Tester99", approved_at: "2026-12-21T09:00:00Z", items: [{ id: "i1", text: "wrong sign", pts: -3 }, { id: "none", text: "Nothing to take off", pts: 0 }] }));
  await put("ax99_hw", "grading/ai/q00.json", JSON.stringify({ answers: { 991: { met: [], needs_review: true, review_reasons: ["invented"], verdicts: [] }, 992: { met: ["i1"], verdicts: [] } } }));
  await put("ax99_hw", "record/who_grades.json", JSON.stringify({ gradeloop_who_grades: 1, graders: { q00: "", q01: "" }, assistant_graders_see: null, chosen_by: "A. Tester99", chosen_at: "2026-12-21T09:00:00Z", saved_by: "A. Tester99", saved_at: "2026-12-21T09:00:00Z", history: [] }));
  await put("ax99_hw", "identity/submissions.json", JSON.stringify({ gradeloop_submissions: 1, takes: [], files: [] }));
};
let ok = 0, n = 0;
const check = (t, c, d) => { n++; if (c) ok++; console.log((c ? "PASS  " : "FAIL  ") + t + (c || !d ? "" : "\n" + d)); };
(async () => {
  const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm", ".css": "text/css", ".json": "application/json", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg" };
  const srv = http.createServer((req, res) => { const f = path.join(ROOT, path.normalize(decodeURIComponent(req.url.split("?")[0])));
    if (req.method !== "GET" || !f.startsWith(ROOT) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" }); res.end(fs.readFileSync(f)); });
  await new Promise(r => srv.listen(PORT, "127.0.0.1", r));
  const b = await chromium.launch(process.env.GL_CHROME ? { executablePath: process.env.GL_CHROME, args: ["--no-sandbox"] } : {});
  try {
    check(`AX0 the pages are the 13 that ship`, PAGES.length === 13, PAGES.join(", "));
    // the progress drawing, read as steps: each step's name and where it stands, in words (E177)
    { const W = require("../gl_workspace.js"), S = { path: ["checkin", "author", "examday", "scan", "names", "reader", "grade", "return"], items: [{ id: "checkin", done: true }, { id: "author", done: false }], name: "x" }, svg = W.loopSVG({ mode: "step", S, page: "grade" }), said = [...svg.matchAll(/<g class="lk" data-lp="[^"]*"><title>([^<]*)<\/title>/g)].map(m => m[1]);
      check("AX2 the progress drawing is read as one picture that says the step you are on (W11); pointed at, each step says its name and done, next or you are here", /role="img" aria-label="The loop: Grade, step 7 of 8" class="[^"]*"><g aria-hidden="true">/.test(svg) && said.length === 7 && said[0] === "Step 1 of 8, Check-in: done" && said[1] === "Step 2 of 8, Hand out: next" && said[5] === "Step 7 of 8, Grade: you are here" && !/<a |tabindex/.test(svg) && [...svg.matchAll(/<text class="(?:n|d|you|mark)"[^>]*>/g)].every(m => /aria-hidden="true"/.test(m[0])), said.join(" | ")); }
    for (const page of PAGES.filter(f => !only || f === only)) for (const colorScheme of ["light", "dark"]) {
      const ctx = await b.newContext({ viewport: { width: 1366, height: 900 }, colorScheme, bypassCSP: true }), p = await ctx.newPage(); await p.route(u => !u.href.startsWith(B) && !/^(blob|data):/.test(u.href), r => r.abort());
      await p.goto(B + page + "?noauto=1"); await p.waitForTimeout(900);
      await p.evaluate(() => { for (const e of document.querySelectorAll("*")) { e.classList.remove("hide"); e.removeAttribute("hidden"); if (e.inert) e.inert = false; if (e.tagName === "DETAILS") e.open = true; } const z = document.getElementById("zoom"); if (z) z.classList.add("hide"); });
      await p.evaluate(AXE); const bad = await p.evaluate(async tags => (await axe.run(document, { runOnly: { type: "tag", values: tags }, resultTypes: ["violations"] })).violations.map(v => ({ id: v.id, help: v.help, nodes: v.nodes.map(x => x.target.join(" ") + "  " + (x.any[0] || x.all[0] || x.none[0] || {}).message) })), TAGS);
      check(`AX1 ${page}, ${colorScheme}`, !bad.length, bad.map(v => `      ${v.id} (${v.nodes.length}): ${v.help}\n` + v.nodes.slice(0, only ? 99 : 4).map(x => "         " + x.slice(0, 260)).join("\n")).join("\n"));
      if (colorScheme === "light") { await p.setViewportSize({ width: 320, height: 700 }); await p.evaluate(() => { for (const i of ["glwPanel", "glwBtn", "gs", "gsTab"]) { const e = document.getElementById(i); if (e) e.classList.add("hide"); } }); await p.waitForTimeout(150); const w = await p.evaluate(sidewaysNow);
        check(`AX3 ${page}, 320 px wide: nothing runs out of the window`, !w.length, w.join(" | "));
        if (page === "help.html") for (const mode of ["light", "dark"]) { await p.emulateMedia({ colorScheme: mode }); await p.waitForTimeout(150); const f = await p.evaluate(async tags => (await axe.run(document, { runOnly: { type: "tag", values: tags }, resultTypes: ["violations"] })).violations.flatMap(v => v.nodes.map(x => v.id + ": " + x.target.join(" "))), TAGS); check(`AX8 ${page}, 320 px wide, ${mode}: no failure`, !f.length, f.join("\n      ")); } }
      await ctx.close();
    }
    // the same rules with work open on the page: the demo exam (printed), and an invented homework with a typed and an image question
    if (!only || only === "open") { const ctx = await b.newContext({ viewport: { width: 1366, height: 900 }, bypassCSP: true }), p = await ctx.newPage(); await p.route(u => !u.href.startsWith(B) && !/^(blob|data):/.test(u.href), r => r.abort()); p.on("dialog", d => d.accept().catch(() => {}));
      const demo = path.join(ROOT, "demo", "DEMO101_exam"), files = []; (function walk(d) { for (const f of fs.readdirSync(d)) { const x = path.join(d, f), s = fs.statSync(x); if (s.isDirectory()) walk(x); else if (s.size < 3e6) files.push([path.relative(demo, x).split(path.sep).join("/"), fs.readFileSync(x).toString("base64")]); } })(demo);
      await p.goto(B + "GradeLoop_grade.html?noauto=1"); await p.waitForTimeout(700); await p.evaluate(HOMEWORK, files);
      for (const colorScheme of ["light", "dark"]) for (const dir of ["ax99_exam", "ax99_hw"]) for (const page of PAGES.filter(f => /^GradeLoop_/.test(f))) {
        await p.emulateMedia({ colorScheme });
        await p.goto(B + page + "?noauto=1"); await p.evaluate(async n => { await GLW.DB.set("exam-folder", await (await navigator.storage.getDirectory()).getDirectoryHandle(n)); sessionStorage.clear(); }, dir);
        await p.goto(B + page + (page === "GradeLoop_checkin.html" ? "?x=1#board" : "?x=1")); await p.waitForTimeout(2500); await p.evaluate(AXE);
        if (page === "GradeLoop_grade.html") { await p.evaluate(() => { const t = document.getElementById("toGrade"); if (t && t.getClientRects().length) t.click(); }); await p.waitForTimeout(1200); await p.evaluate(() => { const g = document.querySelector("#board [data-grade], #board [data-take], #board [data-open]"); if (g) g.click(); }); await p.waitForTimeout(4000); }
        const run = () => p.evaluate(async tags => (await axe.run(document, { runOnly: { type: "tag", values: tags }, resultTypes: ["violations"] })).violations.flatMap(v => v.nodes.map(x => v.id + ": " + x.target.join(" ") + " " + ((x.any[0] || {}).message || "").replace(/^Element has insufficient color contrast of |, font size.*/g, ""))), TAGS), bad = await run(), ticks = page === "GradeLoop_reader.html" ? await p.$$eval("#qrows input", x => x.map(e => e.getAttribute("aria-label"))) : null;
        await p.evaluate(() => { for (const e of document.querySelectorAll(".hide, details")) { if (e.id === "zoom") continue; e.classList.remove("hide"); if (e.tagName === "DETAILS") e.open = true; } }); bad.push(...(await run()).filter(x => !bad.includes(x)));
        check(`AX4 ${page}, ${colorScheme}, with ${dir === "ax99_hw" ? "a homework" : "the demo exam"} open${ticks && dir === "ax99_hw" ? "; each question's tick box has the question's label as its name" : ""}`, !bad.length && (!ticks || dir !== "ax99_hw" || JSON.stringify(ticks) === '["1(a)","1(b)"]'), [ticks && ticks.join(), ...bad].slice(0, only ? 99 : 14).join("\n      ")); }
      // a held answer, cleared as an instructor does it: its words in orange show only then
      const hold = () => p.evaluate(async () => { const d = await (await (await (await navigator.storage.getDirectory()).getDirectoryHandle("ax99_hw")).getDirectoryHandle("grading")).getDirectoryHandle("ai", { create: true }), w = await (await d.getFileHandle("q00.json", { create: true })).createWritable();
        await w.write(JSON.stringify({ answers: { 991: { local: { found: ["an invented name"] }, held: true, held_reason: "the check on this computer saw a name" }, 992: { local: { found: [] } } } })); await w.close(); });
      for (const page of ["GradeLoop_names.html", "GradeLoop_reader.html"]) for (const colorScheme of ["light", "dark"]) {
        await p.emulateMedia({ colorScheme }); await hold(); await p.goto(B + page + "?x=1"); await p.waitForTimeout(2500); await p.evaluate(AXE);
        const saw = await p.evaluate(async tags => { const c = document.querySelector("#held [data-clear]"); if (!c) return { bad: ["no held answer on the page"] }; for (const e of document.querySelectorAll("section[id^=v]")) e.classList.toggle("hide", !e.contains(c));      // the names page opens at its first step, the empty boxes
          c.click(); await new Promise(r => setTimeout(r, 800)); const L = document.querySelector("#held .partline"); if (!L || !L.getClientRects().length) return { bad: ["the words of a cleared answer do not show"] };
          const px = v => { const e = document.createElement("i"); e.style.color = `var(${v})`; document.body.append(e); const m = getComputedStyle(e).color.match(/[\d.]+/g).slice(0, 3).map(x => { x /= 255; return x <= 0.04045 ? x / 12.92 : ((x + 0.055) / 1.055) ** 2.4; }); e.remove(); return 0.2126 * m[0] + 0.7152 * m[1] + 0.0722 * m[2]; }, ratio = (a, b) => (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05);
          const said = L.textContent, on = ["--bg", "--card"].map(v => ratio(px("--part"), px(v))), r = await axe.run(document, { runOnly: { type: "tag", values: tags }, resultTypes: ["violations"] });
          return { said, on, bad: r.violations.flatMap(v => v.nodes.map(x => v.id + ": " + x.target.join(" ") + " " + (x.any[0] || x.all[0] || x.none[0] || {}).message)) }; }, TAGS);
        check(`AX5 ${page}, ${colorScheme}, a held answer cleared: no failure, and its orange is at least 4.5 to 1 on white and on the grey box`, !saw.bad.length && saw.said === "Cleared: this answer will go to the AI." && saw.on.every(x => x >= 4.5), [saw.said, saw.on && saw.on.map(x => x.toFixed(2)).join(" and "), ...saw.bad].join("\n      ")); }
      // Grade's table of rubrics and who grades, with a rubric still to be written: its words in red (order 0942)
      for (const colorScheme of ["light", "dark"]) { await p.emulateMedia({ colorScheme }); await p.evaluate(async () => { const g = await (await (await navigator.storage.getDirectory()).getDirectoryHandle("ax99_hw")).getDirectoryHandle("grading"); try { await (await g.getDirectoryHandle("rubric")).removeEntry("q01.json"); } catch (e) { /* gone already */ } });
        await p.goto(B + "GradeLoop_grade.html?x=1"); await p.waitForTimeout(2500); await p.evaluate(AXE);
        const saw = await p.evaluate(async tags => { const t = [...document.querySelectorAll("#plan .todo")].filter(e => e.getClientRects().length).map(e => e.textContent); return { t, bad: (await axe.run(document, { runOnly: { type: "tag", values: tags }, resultTypes: ["violations"] })).violations.flatMap(v => v.nodes.map(x => v.id + ": " + x.target.join(" ") + " " + (x.any[0] || x.all[0] || x.none[0] || {}).message)) }; }, TAGS);
        check(`AX7 Grade's table with a rubric still to be written, ${colorScheme}: its red words show, no failure`, saw.t.length > 0 && !saw.bad.length, [saw.t.join(", ") || "no red words on the page", ...saw.bad].join("\n      ")); }
      await ctx.close(); }
    if (!only || only === "walk") for (const [walk, what, least] of [["check_demo_homework.js", "the demo homework", 60], ["check_no_data_kept.js", "the demo exam", 60], ["check_grade_status.js", "a question being graded, and the panel beside it", 25]]) {
      const dir = fs.mkdtempSync(path.join(require("os").tmpdir(), "gl_axe_")), out = path.join(dir, "seen.jsonl"), r = await new Promise(done => { let t = ""; const c = require("child_process").spawn(process.execPath, ["-r", path.join(__dirname, "axe_each_step.js"), path.join(__dirname, walk)], { cwd: ROOT, env: { ...process.env, AXE_OUT: out } }); c.stdout.on("data", x => t += x); c.stderr.on("data", x => t += x); c.on("close", code => done({ code, t })); });
      const L = fs.existsSync(out) ? fs.readFileSync(out, "utf8").trim().split("\n").map(x => JSON.parse(x)) : [], end = L.find(x => x.done) || {}, bad = L.filter(x => x.bad); fs.rmSync(dir, { recursive: true, force: true });
      check(`AX6 ${what}, walked to its end: ${end.light || 0} screens in light and ${end.dark || 0} in dark, no failure`, r.code === 0 && !bad.length && end.states >= least && end.light === end.dark, [r.code ? `the walk ended with ${r.code}: ` + r.t.slice(-600) : "", ...bad.slice(0, 20).map(x => `${x.page}, ${x.colorScheme}: ${x.bad}`)].join("\n      ")); }
  } catch (e) { check("the run", false, (e.stack || String(e)).split("\n").slice(0, 4).join(" ")); }
  finally { await b.close(); srv.close(); }
  console.log(ok === n ? `\nPASS: ${n} checks` : `\nFAIL (${n - ok} of ${n} checks failed)`); process.exit(ok === n ? 0 : 1);
})();
}
