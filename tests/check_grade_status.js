// The grading status on the right of Grade, and grading by what is taken off (rulings E178 and E181 of 29 December 2026; 1.5.2).
//
//   node tests/check_grade_status.js       (Playwright, one worker; about 40 seconds)
//
//   GS1 the one button (next student, next question), the counts and the link back are in view at 1366 x 768 without scrolling
//   GS2 no Where am I? on any screen of Grade; the grading status folds to a tab and opens again, and the choice is kept
//   GS3 a rubric that takes off: an untouched answer shows full marks and its line; graded, it is green and the line is gone
//   GS4 "Zero": one click gives 0, is graded, and is in the results file with the name and the time; Grade, Return's rule and the
//       exam's status read it the same way; another item takes its place; a rubric that adds has no "Zero"
//   GS5 "Not graded yet: N" for the question and for the exam counts down; pressed, it goes to the next answer not graded; at 0 "All graded"
//   GS6 the button is "Next student" until every answer is graded, then "Next question", which opens it; at the end, Done
//   GS7 "AI unsure: check this" on each unsure answer, "AI unsure: N" for each question, and "Show unsure answers first" puts them first
//   GS8 "How to grade" is open the first time and folded after
//   GS9 the keys act on the answer that has the focus, and Enter on a button presses the button
//   GS12 that screen has no failure of the WCAG 2.1 A and AA rules (axe-core)
//   GS13 with "Show AI suggestions" off the unsure answers are still said and counted; the loop drawing gives the answers its room
//   GS14 a grade the disk refuses: the panel says Not saved and why, the grade stays, Done keeps the question; saved, it is handed back
//   GS10 nothing is sent: no request leaves this address while grading, and the AI's file is byte for byte as it was
// The fixture, in the browser's private storage: an invented exam of three questions and three invented booklets, 991 to 993.
// Serves this folder on http://127.0.0.1:8861, GET only.
"use strict";
const { chromium } = require("playwright");
const { axeOn } = require("./check_accessibility.js");
const fs = require("fs"), path = require("path"), http = require("http");
const ROOT = path.resolve(__dirname, ".."), PORT = 8861, B = `http://127.0.0.1:${PORT}/`, J = JSON.stringify;
let ok = 0, n = 0;
const check = (t, c, d) => { n++; if (c) ok++; console.log((c ? "PASS  " : "FAIL  ") + t + (c || !d ? "" : "  (" + d + ")")); };
(async () => {
  const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm", ".css": "text/css", ".json": "application/json", ".woff2": "font/woff2", ".png": "image/png" };
  const srv = http.createServer((req, res) => { const f = path.join(ROOT, path.normalize(decodeURIComponent(req.url.split("?")[0])));
    if (req.method !== "GET" || !f.startsWith(ROOT) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" }); res.end(fs.readFileSync(f)); });
  await new Promise(r => srv.listen(PORT, "127.0.0.1", r));
  const b = await chromium.launch(process.env.GL_CHROME ? { executablePath: process.env.GL_CHROME, args: ["--no-sandbox"] } : {});
  try {
    const ctx = await b.newContext({ viewport: { width: 1366, height: 768 } }), away = [];
    await ctx.route(u => !u.href.startsWith(B) && !/^(blob|data):/.test(u.href), r => { away.push(r.request().url()); r.abort(); });
    const p = await ctx.newPage(); p.setDefaultTimeout(15000); const errs = []; p.on("pageerror", e => errs.push(e.message)); p.on("dialog", d => d.accept().catch(() => {}));
    const until = async (fn, arg, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(fn, arg)) return true; await p.waitForTimeout(100); } return false; };
    const vis = id => { const e = document.getElementById(id); return !!e && !e.classList.contains("hide"); }, txt = id => p.evaluate(i => document.getElementById(i).textContent.trim(), id);
    const aiFile = () => p.evaluate(async () => { const o = await navigator.storage.getDirectory(), a = await (await (await o.getDirectoryHandle("gs99")).getDirectoryHandle("grading")).getDirectoryHandle("ai"), out = []; for (const q of ["q00", "q01"]) out.push(await (await (await a.getFileHandle(q + ".json")).getFile()).text()); return out.join("\n"); });
    const lines = q => p.evaluate(async q => { const o = await navigator.storage.getDirectory(), a = await (await (await o.getDirectoryHandle("gs99")).getDirectoryHandle("grading")).getDirectoryHandle("results"); return (await (await (await a.getFileHandle(q + ".csv")).getFile()).text()).trim().split("\n"); }, q);
    const open = async () => { await p.goto(B + "GradeLoop_grade.html?noauto=1"); await p.waitForTimeout(800);
      await p.evaluate(async () => { document.getElementById("grader").value = "A. Tester99"; await openFolder(await (await navigator.storage.getDirectory()).getDirectoryHandle("gs99"), "exam"); }); await until(vis, "v6"); };

    await p.goto(B + "GradeLoop_grade.html?noauto=1"); await p.waitForTimeout(800);
    await p.evaluate(async () => {
      const o = await navigator.storage.getDirectory(); try { await o.removeEntry("gs99", { recursive: true }); } catch (e) { /* none */ }
      const d = await o.getDirectoryHandle("gs99", { create: true }), sub = (x, m) => x.getDirectoryHandle(m, { create: true });
      const put = async (dir, m, data) => { const w = await (await dir.getFileHandle(m, { create: true })).createWritable(); await w.write(data); await w.close(); };
      const c = GLC.blank(); Object.assign(c.persona, { name: "A. Tester99", chat_assistants: ["Claude", "Gemini"] });
      Object.assign(c.exam, { course: "DEMO 101", title: "Final Exam", term: "Winter 2027", folder_name: "gs99" }); Object.assign(c.exam.printing, { students: 3, extra_copies: 0 }); GLC.settle(c); GLC.aiSettle(c);
      const sig = { signed_by: "A. Tester99", signed_at: "2026-12-21T09:00:00-08:00" }, html = GLC.agreementHTML(c, sig); c.agreement = { ...sig, sha256: await GLC.sha256(html) };
      await put(d, "agreement.html", html); await put(d, "checkin.json", JSON.stringify(c));
      const g = await sub(d, "grading"), cr = await sub(g, "crops"), rb = await sub(g, "rubric"), ai = await sub(g, "ai");
      const boxes = ["Q1", "Q2", "Q3"].map((name, i) => ({ name, points: 10, page: 3, rect_mm: [15, 80, 200, 180], region_id: "q0" + i, text: "An invented question." }));
      await put(await sub(g, "exam"), "exam.json", JSON.stringify({ code: "GS99", course: "DEMO 101", pages: 4, identity: [1, 2], crops: "crops", boxes }));
      await put(await sub(d, "record"), "who_grades.json", JSON.stringify({ gradeloop_who_grades: 1, graders: { q00: "", q01: "", q02: "" }, assistant_graders_see: null, chosen_by: "A. Tester99", chosen_at: "2026-12-21T09:00:00-08:00", saved_by: "A. Tester99", saved_at: "2026-12-21T09:00:00-08:00", history: [] }));
      const cv = document.createElement("canvas"); cv.width = 740; cv.height = 400; const x = cv.getContext("2d");
      for (const bk of ["991", "992", "993"]) { const bd = await sub(cr, bk); for (const u of boxes) { x.fillStyle = "#fff"; x.fillRect(0, 0, 740, 400); x.fillStyle = "#000"; x.font = "48px serif"; x.fillText(`invented ${bk} ${u.name}`, 40, 120); await put(bd, u.region_id + ".png", await new Promise(r => cv.toBlob(r, "image/png"))); } }
      for (const [i, u] of boxes.entries()) await put(rb, `q0${i}.json`, JSON.stringify({ question: u.name, points: 10, mode: i < 2 ? "subtract" : "add", answer: "42", status: "approved", approved_by: "A. Tester99", approved_at: "2026-12-21T09:00:00Z",
        items: i < 2 ? [{ id: "i1", text: "wrong sign", pts: -3 }, { id: "i2", text: "no unit", pts: -1 }, { id: "none", text: "Nothing to take off", pts: 0 }] : [{ id: "i1", text: "right", pts: 10 }, { id: "none", text: "Nothing worth credit", pts: 0 }] }));
      const sure = { reading: "42", met: ["i1"], verdicts: [{ id: "i1", status: "met", why: "seen" }] }, unsure = { reading: "4?", met: [], needs_review: true, review_reasons: ["hard to read"], verdicts: [{ id: "i1", status: "met", why: "seems right" }] };
      await put(ai, "q00.json", JSON.stringify({ answers: { 991: sure, 992: { ...sure, met: [] }, 993: unsure } })); await put(ai, "q01.json", JSON.stringify({ answers: { 991: unsure, 992: unsure, 993: sure } }));
    });
    const before = await aiFile(); await p.evaluate(() => { localStorage.clear(); });
    await open(); const noWhere = async () => p.evaluate(() => { const on = e => !!e && e.getClientRects().length > 0 && e.getBoundingClientRect().left < innerWidth; return !on(document.getElementById("glwBtn")) && !on(document.getElementById("glwPanel")); }), wh = [await noWhere()];
    await p.click("#toGrade"); await until(vis, "v2"); await until(() => document.querySelectorAll("#gsList li").length === 3); wh.push(await noWhere());
    check("GS5a on the list of questions: the exam's count, and each question's, with what the AI is unsure of", await txt("gsLeftA") === "Not graded yet: 9" && J(await p.$$eval("#gsList li", x => x.map(e => e.textContent.replace(/\s+/g, " ")))) === J(["Q1: Not graded yet: 3 AI unsure: 1", "Q2: Not graded yet: 3 AI unsure: 2", "Q3: Not graded yet: 3"]), await txt("gs"));
    await p.click('#board [data-grade="0"]'); await until(() => !!document.getElementById("c2")); await until(() => document.getElementById("gsLeftQ").textContent === "Not graded yet: 3"); wh.push(await noWhere());
    const solid = () => p.evaluate(() => ["gsNext", "handBack"].filter(i => { const e = document.getElementById(i), m = getComputedStyle(e).backgroundColor.match(/[\d.]+/g).map(Number); return e.getClientRects().length && (m.length < 4 || m[3] > 0); })), sb0 = await solid();
    const box = await p.evaluate(() => { scrollTo(0, 0); return ["gsNext", "gsLeftQ", "gsLeftA", "gsUnsQ", "unsFirst"].map(i => { const r = document.getElementById(i).getBoundingClientRect(); return r.width > 0 && r.top >= 0 && r.bottom <= innerHeight && r.right <= innerWidth && r.left > innerWidth - 300; }).concat([...document.querySelectorAll("#gsBack a")].map(a => { const r = a.getBoundingClientRect(); return a.textContent === "Back to the exam's board" && r.bottom <= innerHeight && r.width > 0; }), document.querySelectorAll("#gs a").length === 1); });
    check("GS1 at 1366 x 768 the button, the counts, the switch and the one link are in view at the right, without scrolling", box.every(Boolean), J(box));
    check("GS8a How to grade is open the first time, with the words for a rubric that takes off", await p.evaluate(() => document.getElementById("howTo").open) && await txt("howText") === "Read the answer. Click what to take off, or Nothing to take off, or Zero. When every part is green, go on with the button on the right.");
    const card = j => p.evaluate(j => { const c = document.getElementById("c" + j), l = c.querySelector("[data-gl-notyet]"); return { ex: c.querySelector("[data-ex]").dataset.ex, score: document.getElementById("sc" + j).textContent, green: c.classList.contains("graded"), line: l.getClientRects().length ? l.textContent : "", zero: !!c.querySelector('[data-it="zero"]'), uns: [...c.querySelectorAll("[data-gl-unsure]")].map(e => e.textContent).join() }; }, j);
    if (process.env.GL_SHOT) await p.screenshot({ path: process.env.GL_SHOT });
    const c0 = await card(0), LINE = "Not graded yet: click Nothing to take off, or pick what to take off";
    check("GS3a untouched: full marks, and the line that says what to click; not green", c0.score === "10" && c0.line === LINE && !c0.green, J(c0));
    await p.click('#c0 [data-it="none"]'); const c1 = await card(0);
    check("GS3b Nothing to take off: 10, green, and the line is gone; the counts go down", c1.score === "10" && c1.green && c1.line === "" && await txt("gsLeftQ") === "Not graded yet: 2" && await txt("gsLeftA") === "Not graded yet: 8", J([c1, await txt("gsLeftQ"), await txt("gsLeftA")]));
    check("GS6a the button is Next student, and goes to the next answer", await txt("gsNext") === "Next student" && (await p.click("#gsNext"), await p.evaluate(() => sel)) === 1);
    await p.click('#c1 [data-it="i1"]'); await p.click('#c1 [data-it="zero"]'); const z = await card(1); await p.waitForTimeout(400); const row = (await lines("q00")).at(-1).split(",");
    check("GS4a Zero: 0, green, in the results file with the name and the time; what was taken off before is replaced", z.score === "0" && z.green && z.line === "" && row[0] === z.ex && row[2] === "0" && row[5] === "A. Tester99" && !isNaN(Date.parse(row[6])) && row[7] === "zero" && row[8] === "by_hand", J([z, row]));
    const st = await p.evaluate(async () => (await GLW.examStatus(await (await navigator.storage.getDirectory()).getDirectoryHandle("gs99"))).items.flatMap(i => (i.sub || []).map(s => s.detail)).filter(t => /graded/.test(t)).join("; "));
    check("GS4b the exam's status counts it as graded: 2 of 3", /\b2\/3 graded|\b2 of 3/.test(st), st);
    const retRule = fs.readFileSync(path.join(ROOT, "GradeLoop_return.html"), "utf8").match(/function rubScore\([\s\S]*?\n}/)[0], RS = new Function(retRule + "; return rubScore;")(), rr = { mode: "subtract", points: 10, items: [{ id: "i1", pts: -3 }, { id: "none", pts: 0 }] };
    check("GS4c Return's rule scores it 0, and the others as before", J([RS(rr, ["zero"]), RS(rr, ["i1"]), RS(rr, ["none"]), RS(rr, [])]) === J([0, 7, 10, null]));
    await p.click('#c1 [data-it="i2"]'); const z2 = await card(1); await p.click('#c1 [data-it="zero"]');
    check("GS4d another item takes Zero's place, and Zero its", z2.score === "9" && (await card(1)).score === "0", J(z2));
    const un = await card(2); { const t = await p.evaluate(() => document.getElementById("c2").textContent); check("GS7c with \"AI unsure, no suggestion\" no line under it says that an item is met (E194, G6)", /AI unsure, no suggestion:\s*hard to read/.test(t) && !/seems right/.test(t), t); } check("GS7a the AI's unsure answer carries AI unsure: check this; the others do not", un.uns === "AI unsure: check this" && !z.uns && !c0.uns, J(un));
    { const bad = [...await axeOn(p)]; await p.emulateMedia({ colorScheme: "dark" }); bad.push(...await axeOn(p)); await p.emulateMedia({ colorScheme: "light" }); await p.setViewportSize({ width: 320, height: 700 }); await p.waitForTimeout(300); const wide = await p.evaluate(() => document.documentElement.scrollWidth); await p.setViewportSize({ width: 1366, height: 768 }); await p.waitForTimeout(200); if (wide > 320) bad.push(wide + " px wide at 320"); await p.focus("#c0 img"); await p.keyboard.press("Enter"); const z1 = await p.evaluate(() => !document.getElementById("zoom").classList.contains("hide")); await p.keyboard.press("Escape"); const z2 = await p.evaluate(() => document.getElementById("zoom").classList.contains("hide") && document.activeElement.tagName === "IMG"); if (!z1 || !z2) bad.push("full screen by keyboard: " + z1 + " " + z2); check("GS12 a question being graded, some answers graded and one unsure, has no failure of the WCAG 2.1 A and AA rules, in light and in dark; nothing runs out of a window 320 px wide; a picture opens full screen by Enter and closes by Escape", !bad.length, bad.slice(0, 8).join(" | ")); }
    await p.uncheck("#aiOn"); await p.waitForTimeout(200); const offU = await p.evaluate(() => [...document.querySelectorAll("[data-gl-unsure]")].length), offN = await txt("gsUnsQ"), noLoop = await p.evaluate(() => { const e = document.getElementById("glStepBar"); return !!e && !e.getClientRects().length; }); await p.check("#aiOn"); await p.waitForTimeout(200);
    check("GS13 suggestions off: the label and the count stay; no loop drawing while a question is open", offU === 1 && offN === "AI unsure: 1" && noLoop, J([offU, offN, noLoop]));
    await p.evaluate(() => { const P = FileSystemFileHandle.prototype, o = P.createWritable; window.__full = true; P.createWritable = function (...a) { return window.__full && this.name === "q00.csv" ? Promise.reject(new DOMException("invented", "QuotaExceededError")) : o.apply(this, a); }; });
    await p.click('#c0 [data-it="i2"]'); await p.waitForTimeout(500); await p.evaluate(() => document.getElementById("handBack").click()); await p.waitForTimeout(700); const bad1 = [await txt("gsBad"), (await card(0)).score, await p.evaluate(() => held === 0 && !document.getElementById("v3").classList.contains("hide")), await txt("gsLeftQ"), await txt("holdText"), await p.evaluate(() => [document.getElementById("c0").classList.contains("graded"), [...document.querySelectorAll("#c0 p")].filter(e => e.getClientRects().length).map(e => e.textContent).join()].join("|"))];
    await p.evaluate(() => { window.__full = false; document.querySelector("#notSaved [data-save-again]").click(); }); await p.waitForTimeout(600); const bad2 = await txt("gsBad"), after = [await txt("gsLeftQ"), await txt("holdText")], kept = (await lines("q00")).at(-1);
    check("GS14 a grade the disk refuses: Not saved and the reason, in the panel; the grade and the question stay; what is said counts it as not graded until it is on the disk; saved again, all of it is as before", bad1[3] === "Not graded yet: 2" && /1 of 3 graded/.test(bad1[4]) && /1 grade is not saved yet\./.test(bad1[4]) && !/Every grade is saved/.test(bad1[4]) && bad1[5] === "false|Not saved" && after[0] === "Not graded yet: 1" && /Every grade is saved as you go\./.test(after[1]) && bad1[0] === "Not saved: the disk is full" && bad1[1] === "9" && bad1[2] && bad2 === "" && /,9,10,/.test(kept), J([bad1, bad2, after, kept]));
    await p.evaluate(() => select(0)); await p.click("#gsLeftQ"); check("GS5b Not graded yet, pressed, goes to the next answer not graded", await p.evaluate(() => sel) === 2);
    await p.click("#c2 .who"); await p.keyboard.press("1"); await p.waitForTimeout(200); const k1 = await card(2);
    const heard = () => txt("gsSay"), h1 = await heard(); await p.focus('#c2 [data-it="none"]'); await p.keyboard.press("Space"); await p.waitForTimeout(200); const k2 = await card(2), at2 = await p.evaluate(() => sel), h2 = await heard();
    check("GS9a a number key acts on the answer with the focus; a rubric button reached by Tab works with Space, and the answer stays", k1.score === "7" && k2.score === "10" && at2 === 2, J([k1, k2, at2]));
    // F3 and F4 of the screen-reader pass (29 December 2026): from a rubric button, a number key then Enter; what is said
    await p.evaluate(() => select(0)); await p.click('#c0 [data-it="i2"]'); const fz0 = await card(0), h0 = await heard(); await p.focus('#c0 [data-it="i1"]'); await p.keyboard.press("1"); await p.waitForTimeout(200); const fz1 = await card(0), on1 = await p.evaluate(() => document.activeElement.id), h3 = await heard(); await p.keyboard.press("Enter"); await p.waitForTimeout(200); const fz2 = await card(0), at3 = await p.evaluate(() => [sel, document.activeElement.id]);
    check("GS9c with the focus on a rubric button, a number key grades and Enter goes to the next answer: the grade just given stays", fz1.score !== fz0.score && fz2.score === fz1.score && on1 === "c0" && J(at3) === J([1, "c1"]), J([fz0, fz1, fz2, on1, at3]));
    await p.focus('#c1 [data-it="i1"]'); const e0 = await card(1); await p.keyboard.press("Enter"); await p.waitForTimeout(200); check("GS9d Enter on a rubric button changes no grade and goes to the next answer", (await card(1)).score === e0.score && await p.evaluate(() => sel) === 2);
    const live = await p.evaluate(() => { const e = document.getElementById("gsSay"); return [e.getAttribute("role"), document.querySelectorAll("#v3 [aria-live], #v3 [role=status], #gs [aria-live], #gs [role=status]").length, e.getClientRects().length > 0]; });
    await p.focus("#c2"); const nk = await p.evaluate(() => rub.items.findIndex(x => x.id === "none") + 1); await p.keyboard.press(String(nk)); await p.waitForTimeout(150); const h4 = await heard(); await p.keyboard.press(String(nk)); await p.waitForTimeout(150); const h5 = await heard();
    check("GS9e each change of a score is said, by key and by click, and an answer no longer graded too", h1 === "993: 7 of 10" && h2 === "993: 10 of 10" && h0 === `${fz0.ex}: not graded` && h3 === `${fz1.ex}: ${fz1.score} of 10` && h4 === "993: not graded" && h5 === "993: 10 of 10" && live[0] === "status", J([h0, h1, h2, h3, h4, h5, live]));
    await p.click('#c0 [data-it="none"]'); await p.evaluate(() => select(2));
    await p.focus("#aiOn"); await p.keyboard.press("1"); await p.waitForTimeout(200); check("GS9b the same key does nothing when no answer has the focus", (await card(2)).score === "10");
    check("GS5c at 0 the question reads All graded, in green", await txt("gsLeftQ") === "All graded" && await p.evaluate(() => document.getElementById("gsLeftQ").classList.contains("all")) && await txt("gsLeftA") === "Not graded yet: 6", await txt("gs"));
    check("GS6b every answer graded: the button is Next question", await txt("gsNext") === "Next question" && await p.evaluate(() => document.getElementById("gsNext").classList.contains("need")));
    // while the next question opens, however slowly, no answer of the question before is on the screen: a score pressed on one was still taken
    await p.evaluate(() => { window.__seen = []; const w = writeClaim; writeClaim = async (...a) => { await new Promise(r => setTimeout(r, 400)); return w(...a); }; window.__t = setInterval(() => { if (held === 1 && !document.getElementById("v3").classList.contains("hide")) __seen.push([...document.querySelectorAll("#grid .card")].length + ":" + document.getElementById("holdText").textContent.slice(0, 11)); }, 20); });
    await p.click("#gsNext"); const q2 = await until(() => held === 1 && !!document.getElementById("c2") && /Q2/.test(document.getElementById("gsHere").textContent)); await until(() => document.getElementById("gsUnsQ").textContent === "AI unsure: 2");
    const gap = await p.evaluate(() => { clearInterval(__t); return [...new Set(__seen)]; }); check("GS15 while the next question opens, the answers of the one before are gone", gap.some(x => x.startsWith("0:")) && !gap.some(x => /Q1/.test(x)) && gap.every(x => x.startsWith("0:") || /Q2/.test(x)), J(gap));
    check("GS6c Next question hands the question back and opens the next", q2 && await txt("gsUnsQ") === "AI unsure: 2", await txt("gs"));
    check("GS8b How to grade is folded the second time", !(await p.evaluate(() => document.getElementById("howTo").open)));
    const order = () => p.evaluate(() => exams.map(ex => unsure(ai[ex]) ? "u" : "s").join("")), o1 = await order(); await p.check("#unsFirst"); const o2 = await order(); await p.uncheck("#unsFirst");
    check("GS7b Show unsure answers first puts them first, and off again as before", o1 === "suu" && o2 === "uus" && await order() === o1, J([o1, o2]));
    for (let j = 0; j < 3; j++) await p.click(`#c${j} [data-it="none"]`); const sbm = await solid(); await p.click("#gsNext"); await until(() => held === 2 && !!document.getElementById("c2")); await until(() => document.getElementById("gsLeftQ").textContent === "Not graded yet: 3");
    const a0 = await card(0); check("GS4e a rubric that adds: no Zero, a dash until graded, and no AI unsure count", !a0.zero && a0.score === "–" && await txt("gsUnsQ") === "" && !a0.green, J(a0));
    for (let j = 0; j < 3; j++) await p.click(`#c${j} [data-it="i1"]`);
    { const sb1 = await solid(); check("GS10 one solid button at a time (1240): with answers left, Next student, and Done is outlined; with a question graded and another waiting, Next question; with every answer graded, Done", J([sb0, sbm, sb1]) === J([["gsNext"], ["gsNext"], ["handBack"]]), J([sb0, sbm, sb1])); }
    check("GS6d everything graded: All graded, and the button is Done", await txt("gsLeftA") === "All graded" && !(await p.isVisible("#gsNext")) && await p.evaluate(() => document.getElementById("handBack").classList.contains("need")), await txt("gs"));
    await p.click("#handBack"); await until(vis, "v2"); wh.push(await noWhere());
    await p.click("#gsFold"); const f1 = await p.evaluate(() => [document.getElementById("gs").classList.contains("hide"), !document.getElementById("gsTab").classList.contains("hide")]); await open(); await p.click("#toGrade"); await until(vis, "v2"); const f2 = await p.evaluate(() => document.getElementById("gs").classList.contains("hide")); await p.click("#gsTab"); const f3 = await p.evaluate(() => !document.getElementById("gs").classList.contains("hide"));
    check("GS2 no Where am I? on Grade; the grading status folds to its tab, stays folded, and opens again", wh.every(Boolean) && f1.every(Boolean) && f2 && f3, J([wh, f1, f2, f3]));
    check("GS10 nothing sent while grading, and the AI's files unchanged", !away.length && await aiFile() === before, J(away));
    check("GS11 no error on the page", !errs.length, errs.join(" | "));
  } catch (e) { check("the run", false, (e.stack || String(e)).split("\n").slice(0, 4).join(" ")); }
  finally { await b.close(); srv.close(); }
  console.log(ok === n ? `\nPASS: ${n} checks` : `\nFAIL (${n - ok} of ${n} checks failed)`); process.exit(ok === n ? 0 : 1);
})();
