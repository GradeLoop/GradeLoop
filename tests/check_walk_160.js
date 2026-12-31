// What André Knoesen's walks of 1.4 and 1.5.2 found on Grade and Return, put right in 1.6 (the order of 30 December 2026, 06:45): every
// answer not graded looks it (W2), answers open at a readable size and the enlarged one closes in plain sight (W3), a screen reader's press never takes a grade off (F3b), the switches and
// the keys show when they do something, above the answers (W7, W8), Done in the Grading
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
      const say = i => ({ reading: "42", met: i % 2 ? ["i1"] : ["none"], verdicts: [{ id: "i1", status: "met", why: "seen" }] }); await put(ai, "q03.json", JSON.stringify({ answers: Object.fromEntries(N.map((b, i) => [b, say(i)])) })); await put(ai, "q02.json", JSON.stringify({ answers: Object.fromEntries(N.map(b => [b, { reading: "42" }])) }));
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

    // F3b: a screen reader presses the button itself
    // what Chrome 159 sends when a screen reader asks it to press a button (measured on 30 December 2026 through the system's accessibility
    // interface): five events at the button's center, and only the mousedown's detail and the pointerdown's pressure differ from a hand's
    const bare = q => p.evaluate(q => { const b = document.querySelector(q), r = b.getBoundingClientRect(), at = { bubbles: true, cancelable: true, composed: true, view: window, clientX: r.x + r.width / 2, clientY: r.y + r.height / 2, button: 0 }, ptr = { ...at, pointerId: 1, pointerType: "mouse", isPrimary: true, pressure: 0 }; b.focus();
      for (const e of [new PointerEvent("pointerdown", { ...ptr, buttons: 1 }), new MouseEvent("mousedown", { ...at, buttons: 1, detail: 0 }), new PointerEvent("pointerup", { ...ptr, buttons: 0 }), new MouseEvent("mouseup", { ...at, buttons: 0, detail: 0 }), new PointerEvent("click", { ...ptr, buttons: 1, detail: 1 })]) b.dispatchEvent(e); }, q), at = j => p.evaluate(j => [document.getElementById("sc" + j).textContent, document.getElementById("c" + j).classList.contains("graded"), sel, document.getElementById("gsSay").textContent, document.querySelector(`#c${j} [data-clearg]`).getClientRects().length > 0], j), F = [];
    await p.evaluate(() => select(4)); F.push(await at(4)); await bare('#c4 [data-it="i1"]'); await p.waitForTimeout(100); F.push(await at(4)); await bare('#c4 [data-it="i1"]'); await p.waitForTimeout(100); F.push(await at(4)); await bare('#c4 [data-it="i1"]'); await p.waitForTimeout(100); F.push(await at(4));
    check("F3b1 a press by a screen reader gives the grade; the next one keeps it, goes to the next answer and says so", J(F) === J([["–", false, 4, F[0][3], false], ["10", true, 4, "9905: 10 of 10", true], ["10", true, 5, "9906, answer 6 of 10", true], ["10", true, 5, "9906, answer 6 of 10", true]]), J(F));
    const G = []; await p.click('#c4 [data-it="i1"]'); G.push((await at(4))[1]); await p.focus('#c4 [data-it="i1"]'); await p.keyboard.press("Space"); G.push((await at(4))[1]); await p.keyboard.press("Space"); G.push((await at(4))[1]); await p.focus("#c4"); await p.keyboard.press("1"); G.push((await at(4))[1]); await p.keyboard.press("1"); G.push((await at(4))[1]); await p.keyboard.press("1"); G.push((await at(4))[1]);
    check("F3b2 a mouse, Space and the item's number take a grade off and put it on, as before", J(G) === J([false, true, false, true, false, true]), J(G));
    const words = await p.textContent("#c4 [data-clearg]"); await bare("#c4 [data-clearg]"); await p.waitForTimeout(300); const cl = await at(4), last = await p.evaluate(async () => (await (await (await (await root.getDirectoryHandle("results")).getFileHandle("q00.csv")).getFile()).text()).trim().split("\n").at(-1));
    check("F3b3 Clear this grade, on a graded answer only, takes the grade off by any press, and the record has who and when", words === "Clear this grade" && !cl[1] && cl[3] === "9905: not graded" && !cl[4] && /^9905,0,,10,,A\. Tester99,\d{4}-\d\d-\d\dT[^,]+,,by_hand,$/.test(last), J([words, cl, last]));

    // W4 and G1
    const done = () => p.evaluate(() => [...document.querySelectorAll("button")].filter(e => e.getClientRects().length && e.getBoundingClientRect().left < innerWidth && /hand this question back/.test(e.textContent)).map(e => (e.closest("#gs") ? "panel" : "page") + " " + e.textContent)), D = J(["panel Done: hand this question back"]), d0 = await done(), tab = async () => { await p.click("#gsFold"); await p.waitForTimeout(150); const r = [await txt("gsTab"), await done()]; await p.click("#gsTab"); await p.waitForTimeout(150); return r; }, t0 = await tab();
    for (let j = 3; j < 10; j++) await p.click(`#c${j} [data-it="i1"]`); await until(() => document.getElementById("gsLeftQ").textContent === "All graded"); const d1 = await done(), t1 = await tab(), d2 = await done(), reds = await p.$$eval("#gs button.need", x => x.filter(e => e.getClientRects().length).map(e => e.textContent));
    check("W4 Done: hand this question back stands once, in the Grading status and nowhere else, before and after every answer is graded; folded, the tab says when all are", [d0, d1, d2].every(x => J(x) === D) && J(t0) === J(["Grading status", []]) && J(t1) === J(["Grading status: all graded", []]) && J(reds) === D.replace("panel ", ""), J([d0, t0, d1, t1, d2, reds]));
    await p.click("#handBack"); await until(vis, "v2"); await p.waitForTimeout(500);
    const said = await txt("claimMsg"); await p.click('[data-grade="1"], [data-take="1"]'); await until(() => held === 1 && !!document.getElementById("c9")); await p.click("#handBack"); await until(vis, "v2"); await p.waitForTimeout(500); const said2 = await txt("claimMsg");
    check("G1 a question graded after the returns were made: handing it back says to make them again; one not changed since says nothing of it", /Q1 handed back; your grades are saved\. The returns were made before this change\. Make them again on Return\.$/.test(said) && /2\(a\) handed back; your grades are saved\.$/.test(said2), J([said, said2]));

    await p.evaluate(() => { localStorage.removeItem("gl-cols"); }); await open(); await p.click("#toGrade"); await until(vis, "v2"); await p.click('[data-grade="2"], [data-take="2"]'); await until(() => held === 2 && !!document.getElementById("c9")); await p.waitForTimeout(300);
    check("W3d with no size chosen, every handwritten answer opens at one per row", (await tall())[2] === "1", J(await tall())); await p.click("#handBack"); await until(vis, "v2");

    // W7 and W8: Q1 has no AI and no typed reading, 2(b) a reading only, Q3 both
    const top = async q => { await p.click(`[data-grade="${q}"], [data-take="${q}"]`); await until(q => held === q && !!document.getElementById("c9"), q); await p.waitForTimeout(300); const r = await p.evaluate(() => { const on = e => e.getClientRects().length > 0, k = document.getElementById("keyLine"); return [["aiOnL", "readOnL", "readFirstL"].map(i => document.getElementById(i)).filter(on).map(e => e.textContent.trim()), k.textContent, on(k) && k.previousElementSibling.id === "howTo" && k.nextElementSibling.contains(document.getElementById("holdText")) && !/Grade every answer to this question/.test(document.getElementById("v3").textContent) && getComputedStyle(k).fontSize === getComputedStyle(document.body).fontSize]; }); if (process.env.GL_SHOTS) await p.screenshot({ path: path.join(process.env.GL_SHOTS, `w7_w8_q${q}.png`) }); return r; }, leave = async () => { await p.click("#handBack"); await until(vis, "v2"); };
    const w0 = await top(0); await leave(); const w2 = await top(2); await p.uncheck("#readOn"); await p.waitForTimeout(200); const noFirst = await p.isVisible("#readFirstL"); await p.check("#readOn"); await leave(); const w3 = await top(3);
    const AI = "Show AI suggestions (outlined buttons)", RD = "Show typed reading", RF = "Typed reading above the handwriting";
    check("W7 a switch shows only when it has something to change: none with no AI and no reading, the reading's two with a reading, all three with both; the second of the reading's goes when the reading is off", J([w0[0], w2[0], w3[0]]) === J([[], [RD, RF], [AI, RD, RF]]) && !noFirst, J([w0, w2, w3, noFirst]));
    const K = a => `← → move between answers · 1–2 apply or remove rubric item 1 to 2${a} · Enter next answer`;
    check("W8 the keys stand between How to grade and the status line, at the size of the page's text, and only those that do something here", [w0, w2, w3].every(x => x[2]) && w0[1] === K("") && w2[1] === K("") && w3[1] === K(" · A accept the AI suggestion"), J([w0, w2, w3]));
    await p.evaluate(() => document.getElementById("c0").focus()); await leave();

    // W5 and W6
    await p.goto(B + "GradeLoop_return.html?noauto=1"); await p.waitForTimeout(700); await p.evaluate(async () => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle("w160"); window.showDirectoryPicker = async () => d; }); await p.click("#wsBar [data-choose]"); await until(vis, "checklist"); await p.waitForTimeout(500);
    const C = await p.$$eval("#checklist li", x => x.map(e => [...e.children].map(c => c.textContent.trim()))), wrote = C.findIndex(x => x[1] === "Who wrote what"), row = l => C.find(x => x[1] === l) || [];
    check("W6a the two who wrote no exam are said under Who wrote what; the class list itself has no warning", J(C[wrote + 1]) === J(["!", "", "12 students; 2 wrote no exam (marked no_exam)"]) && J(row("Class list")) === J(["✓", "Class list", "12 students"]), J(C));
    check("W6b Grades says how many answers are graded, and which question is waiting, with who has it", row("Grades")[2] === "40 of 50 answers graded; Q4 (given to Sam): 0 of 10", J(C));
    const page = await p.evaluate(() => [...document.body.children].filter(e => e.id !== "glwPanel" && e.tagName !== "SCRIPT").map(e => e.innerText).join("\n")); check("W5 that answers are not graded yet is said once, above the two buttons, with how many", (page.match(/not graded yet/g) || []).length === 1 && /Some answers are not graded yet: 10 of 50\./.test(page), (page.match(/.*not graded yet.*/g) || []).join(" | "));
    if (process.env.GL_SHOTS) await p.screenshot({ path: path.join(process.env.GL_SHOTS, "w5_w6_return.png"), fullPage: true });

    // W11: Return says it once
    const see = () => p.evaluate(() => { const on = e => !!e && e.checkVisibility({ contentVisibilityAuto: true }) && !e.closest("#glwPanel") && e.getBoundingClientRect().height > 0, solid = e => { const m = getComputedStyle(e).backgroundColor.match(/[\d.]+/g).map(Number); return m.length < 4 || m[3] > 0; }, svg = document.querySelector("#glStepBar svg");
      const order = [".gldata", "#glStepBar", ".lead", "#checklist", "#goGrade", "#make", "#lmsOut", "#sentBox"].filter(q => on(document.querySelector(q))), y = order.map(q => document.querySelector(q).getBoundingClientRect().top);
      return { order, down: y.every((v, i) => !i || v > y[i - 1]), solid: [...document.querySelectorAll("button")].filter(b => on(b) && b.getAttribute("aria-disabled") !== "true" && !b.disabled && solid(b)).map(b => b.textContent.trim()), open: [...document.querySelectorAll("body > details")].filter(d => d.open).length, closed: [...document.querySelectorAll("body > details > summary")].filter(on).map(e => e.textContent), other: on(document.querySelector(".glt-mine")), change: [...document.querySelectorAll("button")].filter(b => on(b) && /^Change$/.test(b.textContent.trim())).length, head: on(document.getElementById("doneHead")), loop: [svg.getAttribute("role"), svg.getAttribute("aria-label"), svg.querySelectorAll("a, [tabindex]").length, !!svg.querySelector(":scope > g[aria-hidden=true]")] }; });
    await until(() => !!document.querySelector("#lmsOut .glt-pick"), null, 60000); await p.waitForTimeout(400); const r1 = await see();
    check("W11a Return, in order: the band, the loop, one line, the checklist, the button that matters, the learning system, what you do; the rest is closed; no Change; the loop is one picture", J(r1.order) === J([".gldata", "#glStepBar", ".lead", "#checklist", "#goGrade", "#lmsOut", "#sentBox"]) && r1.down && !r1.open && J(r1.closed) === J(["What Return does", "Details"]) && !r1.other && !r1.change && J(r1.loop) === J(["img", "The loop: Return, step 8 of 8", 0, true]), J(r1));
    check("W11b with answers not graded, one solid button, Go back and grade, and no Ready to return", J(r1.solid) === J(["Go back and grade"]) && !r1.head, J(r1));
    await p.evaluate(async () => { const g = await (await navigator.storage.getDirectory()).getDirectoryHandle("w160").then(d => d.getDirectoryHandle("grading")).then(d => d.getDirectoryHandle("results")), w = await (await g.getFileHandle("q04.csv", { create: true })).createWritable(); await w.write("exam_number,question,score,out_of,comment,grader,time,items,how,ai_differs\n" + Array.from({ length: 10 }, (_, i) => `${9901 + i},4,10,10,,Sam,${new Date().toISOString()},i1,by_hand,\n`).join("")); await w.close(); await checkFolder(); });
    await until(() => !!document.querySelector("#lmsOut .glt-pick"), null, 60000); await p.waitForTimeout(400); const r2 = await see();
    check("W11c every answer graded, after the returns were made: one solid button, Make the returns", J(r2.solid) === J(["Make the returns"]) && !r2.order.includes("#goGrade") && !r2.head, J(r2));
    await p.evaluate(async () => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle("w160").then(d => d.getDirectoryHandle("return")), w = await (await d.getFileHandle("grades.csv", { create: true })).createWritable(); await w.write("student_id,name,status\n"); await w.close(); await checkFolder(); });
    await until(() => !!document.querySelector("#lmsOut .glt-pick"), null, 60000); await p.waitForTimeout(400); const r3 = await see();
    check("W11d with the returns up to date, one solid button, Choose the export, and Ready to return is said", J(r3.solid) === J(["Choose the export…"]) && r3.head, J(r3));
    // E208: the tick writes the record of use, as GLR makes it, over the one before; the old button is gone
    const rec = () => p.evaluate(async () => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle("w160"), mine = await d.getFileHandle("record_of_use.html").then(h => h.getFile()).then(f => f.text()).catch(() => null), all = await GLR.readAll(d);
      return [mine, GLR.recordHTML(GLR.facts({ ...all, version: `${GL_VERSION.version} (${GL_VERSION.date})`, browser: navigator.userAgent, madeAt: "x" }))]; }), same = a => a[0] && a.map(t => t.replace(/20\d\d-\d\d-\d\d[T ][\d:.]+(Z| UTC)?|made_at: x/g, "T").replace(/made_at: T/g, "T").replace(/Made (on )?[^<]*/g, "Made")).every((t, i, b) => t === b[0]);
    const e0 = await rec(); await p.click("#sentTick"); await until(() => /not made yet/.test(document.getElementById("sentMsg").textContent)); await p.click("#sentTick"); await until(() => /^ticked/.test(document.getElementById("sentMsg").textContent)); await p.waitForTimeout(400); const e1 = await rec();
    await p.evaluate(async () => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle("w160"), w = await (await d.getFileHandle("record_of_use.html", { create: true })).createWritable(); await w.write("old"); await w.close(); await recordNow(); }); const e2 = await rec();
    check("E208 Done ticked: record_of_use.html is in the assessment folder, as the record is made from the folder, and a later one replaces it; Return's Details say where it is; no button makes it", e0[0] === null && same(e1) && same(e2) && !(await p.evaluate(() => document.getElementById("recordLine").classList.contains("hide"))) && !(await p.$('[data-glr], #recordBox')), J([e0[0], e1[0] && e1[0].length, e1[1].length, e2[0] && e2[0].length]));
    check("W0 no page error, and nothing sent", !errs.length && !away.length, J([errs, away]));
  } catch (e) { check("the test ran to the end", false, e.stack.replace(/\s+/g, " ").slice(0, 900)); }
  finally { await b.close(); srv.close(); }
  console.log(ok === n ? `\nPASS: ${n} checks` : `\nFAIL (${n - ok} of ${n} checks failed)`); process.exit(ok === n ? 0 : 1);
})();
