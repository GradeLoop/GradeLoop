// What André Knoesen's walks of 1.4 and 1.5.2 found on Grade and Return, put right in 1.6 (the order of 30 December 2026, 06:45): every
// answer not graded looks it (W2), answers open at a readable size and the enlarged one closes in plain sight (W3), Done in the Grading
// status (W4), Return's lines (W5, W6), and the returns that are older than a change (G1).
//
//   node tests/check_walk_160.js       (Node 18 or later, Playwright, one worker; GL_SHOTS=<folder> keeps pictures)
//
// An invented exam of ten booklets and a class of twelve (numbers start with 99); no student work. Serves this folder on http://127.0.0.1:8885, GET only.
"use strict";
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http");
const ROOT = path.resolve(__dirname, ".."), PORT = 8885, B = `http://127.0.0.1:${PORT}/`, J = JSON.stringify;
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
    const open = async () => { await p.goto(B + "GradeLoop_grade.html?noauto=1"); await p.waitForTimeout(800);
      await p.evaluate(async () => { document.getElementById("grader").value = "A. Tester99"; await openFolder(await (await navigator.storage.getDirectory()).getDirectoryHandle("w160"), "exam"); }); await until(vis, "v6"); };

    await p.goto(B + "GradeLoop_grade.html?noauto=1"); await p.waitForTimeout(800);
    await p.evaluate(async () => {
      const o = await navigator.storage.getDirectory(); try { await o.removeEntry("w160", { recursive: true }); } catch (e) { /* none */ }
      const d = await o.getDirectoryHandle("w160", { create: true }), sub = (x, m) => x.getDirectoryHandle(m, { create: true });
      const put = async (dir, m, data) => { const w = await (await dir.getFileHandle(m, { create: true })).createWritable(); await w.write(data); await w.close(); };
      const c = GLC.blank(); Object.assign(c.persona, { name: "A. Tester99", chat_assistants: ["Claude", "Gemini"] });
      Object.assign(c.exam, { course: "DEMO 101", title: "Final Exam", term: "Winter 2027", folder_name: "w160" }); Object.assign(c.exam.printing, { students: 3, extra_copies: 0 }); GLC.settle(c); GLC.aiSettle(c);
      const sig = { signed_by: "A. Tester99", signed_at: "2026-12-21T09:00:00-08:00" }, html = GLC.agreementHTML(c, sig); c.agreement = { ...sig, sha256: await GLC.sha256(html) };
      await put(d, "agreement.html", html); await put(d, "checkin.json", JSON.stringify(c));
      const g = await sub(d, "grading"), cr = await sub(g, "crops"), rb = await sub(g, "rubric"), ai = await sub(g, "ai");
      const boxes = ["Q1", "2(a)", "2(b)", "Q3", "Q4"].map((name, i) => ({ name, points: 10, page: 3, rect_mm: [15, 80, i === 2 ? 100 : 200, 180], region_id: "q0" + i, text: "An invented question." }));
      await put(await sub(g, "exam"), "exam.json", JSON.stringify({ code: "W160", course: "DEMO 101", pages: 4, identity: [1, 2], crops: "crops", boxes }));
      await put(await sub(d, "record"), "who_grades.json", JSON.stringify({ gradeloop_who_grades: 1, graders: { q00: "", q01: "", q02: "", q03: "", q04: "Sam" }, assistant_graders_see: null, chosen_by: "A. Tester99", chosen_at: "2026-12-21T09:00:00-08:00", saved_by: "A. Tester99", saved_at: "2026-12-21T09:00:00-08:00", history: [] }));
      const cv = document.createElement("canvas"); cv.width = 740; cv.height = 400; const x = cv.getContext("2d");
      const N = Array.from({ length: 10 }, (_, i) => String(9901 + i)); for (const bk of N) { const bd = await sub(cr, bk); for (const u of boxes) { x.fillStyle = "#fff"; x.fillRect(0, 0, 740, 400); x.fillStyle = "#000"; for (const y of [60, 90, 120]) x.fillRect(40, y, 9, 16); await put(bd, u.region_id + ".png", await new Promise(r => cv.toBlob(r, "image/png"))); } }
      for (const [i, u] of boxes.entries()) await put(rb, `q0${i}.json`, JSON.stringify({ question: u.name, points: 10, mode: "add", answer: "42", status: "approved", approved_by: "A. Tester99", approved_at: "2026-12-21T09:00:00Z",
        items: [{ id: "i1", text: "right", pts: 10 }, { id: "none", text: "Nothing worth credit", pts: 0 }] }));
      const rs = await sub(g, "results"), H = "exam_number,question,score,out_of,comment,grader,time,items,how,ai_differs\n"; await put(g, "assign.json", JSON.stringify({ q04: "Sam" }));
      for (const [q, k] of [[0, 3], [1, 10], [2, 10], [3, 10]]) await put(rs, `q0${q}.csv`, H + N.slice(0, k).map(b => `${b},${q},10,10,,A. Tester99,2026-12-21T10:00:00.000Z,i1,by_hand,\n`).join(""));
      await put(await sub(d, "classlist"), "classlist.csv", "student_id,name\n" + Array.from({ length: 12 }, (_, i) => `${990000001 + i},"Testfam${i + 1}, Testgiv${i + 1}"\n`).join(""));
      await put(await sub(d, "identity"), "matches.csv", "exam_number,student_id,name,outcome\n" + N.map((b, i) => `${b},${990000001 + i},"Testfam${i + 1}, Testgiv${i + 1}",matched\n`).join(""));
      await put(await sub(d, "exam"), "exam.json", JSON.stringify({ code: "W160", course: "DEMO 101", title: "Final Exam", pages: 4, identity: [1, 2], boxes }));
      await sub(await sub(d, "output"), "bodies"); await new Promise(r => setTimeout(r, 60)); await put(await sub(d, "return"), "grades.csv", "student_id,name,status\n");
    });
    await p.evaluate(() => { localStorage.clear(); localStorage.setItem("gl-cols", "3"); });      // a size chosen before 1.6
    await open(); await p.click("#toGrade"); await until(vis, "v2"); await until(() => document.querySelectorAll("#gsList li").length === 5);
    await p.click('[data-grade="0"], [data-take="0"]'); await until(() => held === 0 && !!document.getElementById("c9")); await p.waitForTimeout(500);

    // W2: 3 graded, 7 not
    const look = () => p.evaluate(() => [...document.querySelectorAll("#grid .card")].map(c => { const s = getComputedStyle(c), t = document.createElement("i"); t.style.color = "var(--bad)"; c.append(t); const bad = getComputedStyle(t).color; t.remove(); return { graded: c.classList.contains("graded"), red: s.borderTopColor === bad && s.borderLeftColor === bad && s.borderLeftWidth === "6px", bg: s.backgroundColor, ring: s.outlineStyle !== "none" }; }));
    const L = await look(); check("W2 of 3 answers graded and 7 not, each of the 7 has the red mark and none of the 3; the one you are on, and only it, has an outline", L.length === 10 && L.filter(x => x.graded).length === 3 && L.every(x => x.red === !x.graded) && L.filter(x => x.ring).length === 1 && new Set(L.map(x => x.bg)).size === 2, J(L));
    if (process.env.GL_SHOTS) await p.screenshot({ path: path.join(process.env.GL_SHOTS, "w2_w3_grade.png") });

    // W3: the handwriting here is 4 mm tall on paper
    const tall = () => p.evaluate(() => { const i = document.querySelector("#c0 img"); return [16 * i.clientWidth / i.naturalWidth, parseFloat(getComputedStyle(document.body).fontSize), getComputedStyle(document.documentElement).getPropertyValue("--cols").trim()]; }), T = [];
    for (const [w, h] of [[1366, 768], [1920, 1080], [2560, 1300], [1024, 700]]) { await p.setViewportSize({ width: w, height: h }); await p.waitForTimeout(400); T.push([w, ...await tall()]); }
    check("W3a answers open with the handwriting at least as tall as the text of the page, in four window sizes, whatever size was chosen before 1.6", T.every(x => x[1] >= x[2]), J(T));
    await p.setViewportSize({ width: 1366, height: 768 }); await p.click('[data-size="3"]'); const c3 = (await tall())[2]; await p.click('[data-size="1"]'); check("W3b a size the person chooses is used, and kept", c3 === "3" && (await tall())[2] === "1" && await p.evaluate(() => localStorage.getItem("gl-cols")) === "own:1");
    const zoomOpenNow = () => p.evaluate(() => { const z = document.getElementById("zoom"); return z.getClientRects().length > 0; }), big = async () => { await p.dblclick("#c4 img"); await p.waitForTimeout(150); return zoomOpenNow(); }, url = p.url(), Z = [];
    Z.push(await big(), await p.evaluate(() => { const r = document.getElementById("zClose").getBoundingClientRect(), e = document.elementFromPoint(r.x + r.width / 2, r.y + r.height / 2); return e.id === "zClose" && r.width >= 24 && r.height >= 24 && document.activeElement === e; })); await p.click("#zClose"); await p.waitForTimeout(200); Z.push(!await zoomOpenNow());
    Z.push(await big()); await p.keyboard.press("1"); await p.keyboard.press("Escape"); await p.waitForTimeout(200); Z.push(!await zoomOpenNow(), await p.evaluate(() => !document.getElementById("c4").classList.contains("graded") && document.activeElement === document.querySelector("#c4 img")));
    Z.push(await big()); await p.goBack().catch(() => {}); await p.waitForTimeout(300); Z.push(!await zoomOpenNow(), p.url() === url && await p.evaluate(() => held === 0 && !!document.getElementById("c4")));
    check("W3c the enlarged answer has a × in view, with the cursor on it, and closes by ×, by Escape and by Back; the question stays open, and no key grades an answer behind it", Z.every(Boolean), J(Z));

    // W4 and G1
    const done = () => p.evaluate(() => { const e = document.getElementById("gsDone"); return e.getClientRects().length > 0 ? e.textContent : ""; }), d0 = await done();
    for (let j = 3; j < 10; j++) await p.click(`#c${j} [data-it="i1"]`); await until(() => document.getElementById("gsLeftQ").textContent === "All graded"); const d1 = await p.evaluate(() => { const v = ["gsNext", "gsDone"].map(i => document.getElementById(i)).filter(e => e.getClientRects().length && /^Done: hand this question back$/.test(e.textContent)); return v.length; });
    check("W4 with answers still to grade the panel has no Done; with none, it has Done: hand this question back, once", d0 === "" && d1 === 1, J([d0, d1, await txt("gs")]));
    await p.evaluate(() => [document.getElementById("gsDone"), document.getElementById("gsNext")].find(e => e.getClientRects().length && /^Done/.test(e.textContent)).click()); await until(vis, "v2"); await p.waitForTimeout(500);
    const said = await txt("claimMsg"); await p.click('[data-grade="1"], [data-take="1"]'); await until(() => held === 1 && !!document.getElementById("c9")); await p.click("#handBack"); await until(vis, "v2"); await p.waitForTimeout(500); const said2 = await txt("claimMsg");
    check("G1 a question graded after the returns were made: handing it back says to make them again; one not changed since says nothing of it", /Q1 handed back; your grades are saved\. The returns were made before this change\. Make them again on Return\.$/.test(said) && /2\(a\) handed back; your grades are saved\.$/.test(said2), J([said, said2]));

    await p.evaluate(() => { localStorage.removeItem("gl-cols"); }); await open(); await p.click("#toGrade"); await until(vis, "v2"); await p.click('[data-grade="2"], [data-take="2"]'); await until(() => held === 2 && !!document.getElementById("c9")); await p.waitForTimeout(300);
    check("W3d an answer box of half the page's width opens two in a row", (await tall())[2] === "2", J(await tall())); await p.click("#handBack"); await until(vis, "v2");

    // W5 and W6
    await p.goto(B + "GradeLoop_return.html?noauto=1"); await p.waitForTimeout(700); await p.evaluate(async () => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle("w160"); window.showDirectoryPicker = async () => d; }); await p.click("#wsBar [data-choose]"); await until(vis, "checklist"); await p.waitForTimeout(500);
    const C = await p.$$eval("#checklist li", x => x.map(e => [...e.children].map(c => c.textContent.trim()))), at = C.findIndex(x => x[1] === "Who wrote what"), row = l => C.find(x => x[1] === l) || [];
    check("W6a the two who wrote no exam are said under Who wrote what; the class list itself has no warning", J(C[at + 1]) === J(["!", "", "12 students; 2 wrote no exam (marked no_exam)"]) && J(row("Class list")) === J(["✓", "Class list", "12 students"]), J(C));
    check("W6b Grades says how many answers are graded, and which question is waiting, with who has it", row("Grades")[2] === "40 of 50 answers graded; Q4 (given to Sam): 0 of 10", J(C));
    const page = await p.evaluate(() => [...document.body.children].filter(e => e.id !== "glwPanel" && e.tagName !== "SCRIPT").map(e => e.innerText).join("\n")); check("W5 that answers are not graded yet is said once, with the question and who has it", (page.match(/not graded yet/g) || []).length === 1 && /10 answers are not graded yet: Q4 \(given to Sam\)\. The usual path is to grade them first\./.test(page), (page.match(/.*not graded yet.*/g) || []).join(" | "));
    if (process.env.GL_SHOTS) await p.screenshot({ path: path.join(process.env.GL_SHOTS, "w5_w6_return.png"), fullPage: true });
    check("W0 no page error, and nothing sent", !errs.length && !away.length, J([errs, away]));
  } catch (e) { check("the test ran to the end", false, e.stack.replace(/\s+/g, " ").slice(0, 900)); }
  finally { await b.close(); srv.close(); }
  console.log(ok === n ? `\nPASS: ${n} checks` : `\nFAIL (${n - ok} of ${n} checks failed)`); process.exit(ok === n ? 0 : 1);
})();
