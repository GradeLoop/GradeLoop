// Check that Grade and the assistant grader package show every piece of an assignment's answer under one score (B3;
// docs/ASSIGNMENT_ROUTE_INTERFACE.md, section 2).
//   PC1 to PC4  Grade on the exam folder: a typed answer with two images, one empty; one score; an exam's box as before
//   PC5 to PC7  the package: every piece, nothing of another question; the assistant grader's page shows them
//   PC18        the student's typed text, in Grade and in the package
//   PC8         the words on homework, on Check for names and Return
//
//   cd <the GradeLoop folder>
//   node tests/check_pieces.js         (Playwright, one worker; under a minute)
//
// The fixture, in the browser's private storage, is an invented homework of two questions with two booklets, 991 and 992; every
// page of its answer PDFs is one plain color, so each piece can be told from its picture. The assistant grader is "Sam". No AI
// provider and no local model is called. Serves this folder on http://127.0.0.1:8823, GET only.
"use strict";
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http");
const ROOT = path.resolve(__dirname, ".."), PORT = 8823, B = `http://127.0.0.1:${PORT}/`, results = [], J = JSON.stringify;
const check = (name, ok, detail) => { results.push(!!ok); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${!ok && detail ? "  (" + detail + ")" : ""}`); };
const GLPB = require("../gl_publish.js");
(async () => {
  const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm", ".css": "text/css", ".json": "application/json", ".woff2": "font/woff2", ".md": "text/markdown", ".png": "image/png" };
  const srv = http.createServer((req, res) => { let u = decodeURIComponent(req.url.split("?")[0]); if (u.endsWith("/")) u += "index.html"; const f = path.join(ROOT, path.normalize(u));
    if (req.method !== "GET" || !f.startsWith(ROOT) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" }); res.end(fs.readFileSync(f)); });
  await new Promise(r => srv.listen(PORT, "127.0.0.1", r));
  const b = await chromium.launch();
  try {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); await ctx.route(u => !u.href.startsWith(B) && !/^(blob|data):/.test(u.href), r => r.abort());
    // the layout, as Publish makes it: 1 typed and up to 2 images (pages 1 to 3), 2 typed (page 4)
    const unit = (n, name, arrives, max_images) => ({ n, name, label_generic: name, points: 10, arrives, max_images, max_characters: 4000, form: "written", ai: true, choices: [] });
    const exam = GLPB.examJson({ rec: { version: 1, kind: "homework", units: [unit(0, "1", "typed_and_image", 2), unit(1, "2", "typed", null)] }, meta: { course: "ZZ 999", title: "Homework 1", term: "Winter 2027" }, fingerprint: "a".repeat(64) }); exam.layout = "00000000";
    // each booklet: a cover, then a page for each piece, one plain color a page; 992 gave one image only: its second is white
    const COLORS = { 991: ["#d00000", "#00a000", "#0000d0", "#d0d000"], 992: ["#d000d0", "#00d0d0", "#ffffff", "#808080"] }, pdf = {}, mk = await ctx.newPage();
    for (const [bk, cs] of Object.entries(COLORS)) { await mk.setContent(`<style>@page{size:215.9mm 330.2mm;margin:0}body{margin:0}div{height:330mm;position:relative;page-break-after:always;-webkit-print-color-adjust:exact}div:last-child{page-break-after:auto}i{position:absolute;left:30mm;top:40mm;width:120mm;height:60mm}</style><div>Exam number ${bk}</div>` + cs.map(c => `<div><i style="background:${c}"></i></div>`).join("")); pdf[bk] = (await mk.pdf({ preferCSSPageSize: true, printBackground: true })).toString("base64"); }
    await mk.close();
    const p = await ctx.newPage(), errs = []; p.setDefaultTimeout(15000); p.on("pageerror", e => errs.push(e.message)); p.on("dialog", d => d.accept().catch(() => {}));
    const until = (fn, arg) => p.waitForFunction(fn, arg, { timeout: 20000 }), home = async () => { await p.goto("about:blank"); await p.goto(B + "GradeLoop_grade.html?noauto=1&settle=1"); await p.waitForTimeout(500); };
    await home(); await p.addScriptTag({ url: B + "gl_checkin.js" }).catch(() => {});
    await p.evaluate(async ([exam, pdf]) => {
      const top = await navigator.storage.getDirectory(), n = "pc99_hw", d = await top.getDirectoryHandle(n, { create: true }), sub = async (x, ...ms) => { for (const m of ms) x = await x.getDirectoryHandle(m, { create: true }); return x; };
      const put = async (dir, m, data) => { const w = await (await dir.getFileHandle(m, { create: true })).createWritable(); await w.write(typeof data === "string" || data instanceof Uint8Array ? data : JSON.stringify(data)); await w.close(); };
      const c = GLC.blank(); c.persona.name = "A. Tester99"; Object.assign(c.exam, { source: "prepared_folder", kind: "homework", course: "ZZ 999", title: "Homework 1", term: "Winter 2027", folder_name: n }); c.services.ai_grading = false; GLC.settle(c); await put(d, "checkin.json", c);
      await put(await sub(d, "exam"), "exam.json", exam); const g = await sub(d, "grading"); await put(await sub(g, "exam"), "exam.json", exam);
      for (const [bk, s] of Object.entries(pdf)) await put(await sub(g, "bodies"), bk + ".pdf", Uint8Array.from(atob(s), x => x.charCodeAt(0)));
      const at = "2026-12-21T09:00:00-08:00"; for (const [i, q] of ["1", "2"].entries()) await put(await sub(g, "rubric"), `q0${i}.json`, { question: q, points: 10, mode: "add", answer: "42", status: "approved", approved_by: "A. Tester99", approved_at: at, items: [{ id: "i1", text: "invented item", pts: 10 }, { id: "none", text: "Nothing worth credit", pts: 0 }] });
      await put(await sub(d, "record"), "who_grades.json", { gradeloop_who_grades: 1, graders: { q00: "", q01: "" }, assistant_graders_see: null, saved_by: "A. Tester99", saved_at: at, history: [] });
    }, [exam, pdf]);
    const open = async (n, kind) => { await home(); await p.evaluate(async ([n, k]) => { document.getElementById("grader").value = "A. Tester99"; await openFolder(await (await navigator.storage.getDirectory()).getDirectoryHandle(n), k); }, [n, kind]); await p.waitForTimeout(700); };
    const back = async () => { if (await p.evaluate(() => held !== null)) { await p.evaluate(() => document.getElementById("handBack").click()); await p.waitForFunction(async () => { let n = 0; for await (const k of (await root.getDirectoryHandle("checkout")).keys()) n++; return held === null && !n; }); await p.waitForTimeout(300); } };
    const question = async i => { await back(); await p.evaluate(i => openQ(i), i); await until(() => document.querySelectorAll("#grid .card").length === 2 && document.getElementById("loading").classList.contains("hide")); await p.waitForTimeout(300); };
    // what each card shows: for each picture, its main color; for each piece, its line
    const cards = () => p.evaluate(async () => { const out = []; for (const c of document.querySelectorAll("#grid .card")) { const pics = [];
      for (const im of c.querySelectorAll("img")) { await im.decode().catch(() => {}); const cv = document.createElement("canvas"); cv.width = im.naturalWidth || 1; cv.height = im.naturalHeight || 1; const x = cv.getContext("2d", { willReadFrequently: true }); x.drawImage(im, 0, 0); const mm = cv.width / 189.9, d = x.getImageData(Math.round(60 * mm), Math.round(50 * mm), 1, 1).data; pics.push("#" + [...d].slice(0, 3).map(v => (Math.round(v / 16) * 16 > 255 ? 255 : Math.round(v / 16) * 16).toString(16).padStart(2, "0")).join("")); }
      out.push({ pics, pieces: c.querySelectorAll("[data-piece]").length, bare: [...c.querySelectorAll("[data-piece]")].filter(e => +e.dataset.piece > 1 && !e.querySelector("img")).length, scores: c.querySelectorAll('b[id^="sc"]').length, comments: c.querySelectorAll("[data-cm]").length }); } return out; });
    const near = (a, w) => a.length === w.length && a.every((c, i) => [1, 3, 5].every(k => Math.abs(parseInt(c.slice(k, k + 2), 16) - parseInt(w[i].slice(k, k + 2), 16)) <= 24));
    const right = s => near(s[0].pics, COLORS[991].slice(0, 3)) && near(s[1].pics, COLORS[992].slice(0, 2)) && s.every(c => c.pieces === 3 && c.scores === 1 && c.comments === 1) && s[0].bare === 0 && s[1].bare === 1;
    await open("pc99_hw", "exam"); await question(0); const s1 = await cards();
    check("PC1 a typed answer with two images: the typed text, then image 1 and image 2, each from its own page, in one card with one score and one comment; an image not given has its line and no picture", right(s1), J(s1));
    await p.evaluate(() => document.querySelectorAll('#grid .card [data-more]')[1].dispatchEvent(new MouseEvent("dblclick", { bubbles: true }))); await p.waitForTimeout(200);
    check("PC2 a double-click on an image shows that image, whole", await p.evaluate(() => { const z = document.getElementById("zimg"), want = more["991"][1].full; return want.length > 100 && z.src === want; })); await p.keyboard.press("Escape");
    await p.evaluate(() => toggle(0, "i1")); await p.waitForTimeout(500);
    const csv = await p.evaluate(async () => (await (await (await (await (await (await navigator.storage.getDirectory()).getDirectoryHandle("pc99_hw")).getDirectoryHandle("grading")).getDirectoryHandle("results")).getFileHandle("q00.csv")).getFile()).text());
    check("PC3 one grade is saved for the whole answer", csv.trim().split("\n").length === 2 && /^991,[^,]*,10,10,/.test(csv.trim().split("\n")[1]), csv);
    await question(1); const s2 = await cards();
    check("PC4 an answer of one piece is shown as an exam's is: one picture, no piece lines", s2.every(c => c.pieces === 0 && c.pics.length === 1) && near([s2[0].pics[0], s2[1].pics[0]], [COLORS[991][3], COLORS[992][3]]), J(s2));

    // the AI's reading of a typed answer, and a doubtful one, under the coordinator's words of 23:30
    const lab = await p.evaluate(() => { const keep = ai; ai = { 991: { reading: "x = 1", reading_flags: [] }, 992: { reading: "x = 2", reading_flags: ["illegible"] } }; const was = Q[held].answer_type, one = ex => { const e = document.createElement("div"); e.innerHTML = readBlock(ex); const l = e.querySelector(".lab"); return l && l.textContent; };
      const a = [readShown(), one("991"), one("992")]; Q[held].answer_type = undefined; a.push(one("991"), one("992")); Q[held].answer_type = was; ai = keep; return a; });
    check("PC15 Grade's label over the AI's reading of a typed answer, and when it is doubtful; an exam's as before", lab[0] && J(lab.slice(1)) === J(["AI reading of the typed answer (check it against the answer itself)", "The AI's reading of this answer is doubtful: grade from the answer itself (click to show the reading anyway)", "Typed reading (AI transcription; check it against the handwriting)", "The typed reading of this answer is doubtful: grade from the handwriting (click to show it anyway)"]), J(lab));

    const gw = await p.evaluate(() => { const e = exam.kind, was = document.getElementById("openLine").textContent, t = document.getElementById("boardText").textContent, l = document.getElementById("log") ? document.getElementById("log").textContent : document.body.textContent; return [was, t, l]; });
    check("PC17 Grade on homework: Assignment folder, and assignments counted on its board and in the log", /^Assignment folder: pc99_hw/.test(gw[0]) && /: 2 assignments\. Press Grade in the row of an available question/.test(gw[1]) && /grading folder: [^,]*, 2 assignments, 2 questions/.test(gw[2]) && !/\d+ exams/.test(gw.join(" ")), J(gw.slice(0, 2)));
    // with AI off no check for names was made: Grade says so, and Where am I? says of Grade what the page says; with AI on, as before (E167)
    const says = async ai => { await p.evaluate(async ai => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle("pc99_hw"), f = await d.getFileHandle("checkin.json"), c = JSON.parse(await (await f.getFile()).text()), b = GLC.blank(); c.services.ai_grading = ai; c.grading.ai = ai ? { service: "bedrock", region: "us-west-2", model: "us.x" } : { service: "none", region: "", model: "" }; c.grading.ai_use = null; const w = await f.createWritable(); await w.write(JSON.stringify(c)); await w.close(); }, ai);
      await back(); await open("pc99_hw", "exam"); return p.evaluate(async () => { const b = document.querySelector(".gldata"), S = await GLW.examStatus(await (await navigator.storage.getDirectory()).getDirectoryHandle("pc99_hw")); return [b.textContent, b.className, S.items.find(x => x.id === "grade").dtag || ""]; }); };
    const bOn = await says(true), bOff = await says(false);
    check("PC19 with AI off Grade says typed answers were not checked for names, never that there are none; with AI on its line is as before", /Typed answers were not checked for names: no AI is used for this assignment\./.test(bOff[0]) && !/No names/i.test(bOff[0]) && /gldata-names/.test(bOff[1]) && bOff[2] === "may hold names" && /^No names on this page/.test(bOn[0]) && bOn[2] === "", J([bOn, bOff]));

    // the package
    await back();
    await p.evaluate(async () => { const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle("pc99_hw")).getDirectoryHandle("record"), w = await (await d.getFileHandle("who_grades.json", { create: true })).createWritable(); await w.write(JSON.stringify({ gradeloop_who_grades: 1, graders: { q00: "Sam", q01: "" }, assistant_graders_see: null, saved_by: "A. Tester99", saved_at: "2026-12-21T10:00:00-08:00", history: [] })); await w.close(); });
    await open("pc99_hw", "exam"); await until(() => document.querySelector("[data-mk]")); await p.click("[data-mk]"); await until(() => /Made|not made/.test(document.getElementById("pkMsg").textContent));
    const names = await p.evaluate(async () => { const top = await navigator.storage.getDirectory(), hd = await (await top.getDirectoryHandle("pc99_hw")).getDirectoryHandle("handoff"); let f = null; for await (const [n, h] of hd.entries()) if (n.endsWith(".zip")) f = await h.getFile();
      const s = document.createElement("script"); s.src = "gl_intake.js"; await new Promise(r => { s.onload = r; document.head.append(s); }); const z = await GLI.readZip(new Uint8Array(await f.arrayBuffer()));
      for (const [n, x] of Object.entries(z)) { const ps = n.split("/"); let d = await top.getDirectoryHandle("pc99_pkg", { create: true }); for (const y of ps.slice(0, -1)) d = await d.getDirectoryHandle(y, { create: true }); const w = await (await d.getFileHandle(ps.at(-1), { create: true })).createWritable(); await w.write(x); await w.close(); } return Object.keys(z).filter(n => n.startsWith("crops/")).sort(); });
    check("PC5 the package carries every piece of its question, and nothing of the other question", J(names) === J(["991", "992"].flatMap(k => ["q00.png", "q00_2.png", "q00_3.png"].map(q => `crops/${k}/${q}`)).sort()), J(names));
    await open("pc99_pkg", "package"); await question(0); const s3 = await cards();
    check("PC6 the assistant grader's page shows the same pieces under one score", right(s3), J(s3));
    // what the students typed, as text (W30): with it, the card shows the text and not the first picture; the package takes it for
    // this grader's question only, and not an answer in doubt
    const typedCards = () => p.evaluate(() => [...document.querySelectorAll("#grid .card")].map(c => [(c.querySelector(".typedans") || {}).textContent || null, c.querySelectorAll("img").length]));
    await back(); await p.evaluate(async () => { const o = await navigator.storage.getDirectory(), d = await o.getDirectoryHandle("pc99_hw"), sub = async (x, ...ms) => { for (const m of ms) x = await x.getDirectoryHandle(m, { create: true }); return x; }, put = async (dir, m, x) => { const w = await (await dir.getFileHandle(m, { create: true })).createWritable(); await w.write(JSON.stringify(x)); await w.close(); };
      const ids = JSON.parse(await (await (await (await d.getDirectoryHandle("exam")).getFileHandle("exam.json")).getFile()).text()).boxes.map(b => b.unit_id), t = await sub(d, "submissions", "typed");
      for (const n of ["991", "992"]) await put(t, n + ".json", { gradeloop_answers: 1, number: n, text: { [ids[0]]: `first ${n} $x$`, [ids[1]]: `SECOND ${n}` } });
      await put(await sub(d, "grading", "ai"), "q00.json", { answers: { 991: { reading: "r" }, 992: { held: true, flags: ["name"] } } }); await o.removeEntry("pc99_pkg", { recursive: true });
      for await (const n of (await sub(d, "handoff")).keys()) if (n.endsWith(".zip")) await (await sub(d, "handoff")).removeEntry(n); });
    await open("pc99_hw", "exam"); await question(0); const tc = await typedCards(); await back(); await open("pc99_hw", "exam"); await until(() => document.querySelector("[data-mk]")); await p.click("[data-mk]"); await until(() => /Made|not made/.test(document.getElementById("pkMsg").textContent));
    const inPk = await p.evaluate(async () => { const o = await navigator.storage.getDirectory(), hd = await (await o.getDirectoryHandle("pc99_hw")).getDirectoryHandle("handoff"); let f = null; for await (const [n, h] of hd.entries()) if (n.endsWith(".zip")) f = await h.getFile();
      const s = document.createElement("script"); s.src = "gl_intake.js"; await new Promise(r => { s.onload = r; document.head.append(s); }); const z = await GLI.readZip(new Uint8Array(await f.arrayBuffer()));
      for (const [n, x] of Object.entries(z)) { const ps = n.split("/"); let d = await o.getDirectoryHandle("pc99_pkg", { create: true }); for (const y of ps.slice(0, -1)) d = await d.getDirectoryHandle(y, { create: true }); const w = await (await d.getFileHandle(ps.at(-1), { create: true })).createWritable(); await w.write(x); await w.close(); }
      return Object.entries(z).filter(([n]) => n.startsWith("answers/")).map(([n, x]) => [n, new TextDecoder().decode(x)]); });
    await open("pc99_pkg", "package"); await p.evaluate(() => openQ(0)); await until(() => document.querySelectorAll("#grid .card").length === 1 && document.getElementById("loading").classList.contains("hide")); const tp = await typedCards();
    check("PC18 the student's typed text is on the card in place of the first picture, in Grade and for the assistant grader; the package holds it for that question only, and nothing of an answer in doubt", tc.length === 2 && tc.every(([t, n], i) => /^Typed answerfirst 99/.test(t) && n === 2 - i) && inPk.length === 1 && inPk[0][0] === "answers/991.json" && !/SECOND/.test(inPk[0][1]) && tp.length === 1 && /first 991/.test(tp[0][0]) && !/992/.test(J(inPk)), J([tc, inPk, tp]));
    // the coordinator's words of 24 December, 19:05, on homework
    await p.evaluate(async () => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle("pc99_hw"); for (const [f, n, t] of [["identity", "matches.csv", "exam_number,student_number,name,outcome\n991,99-1,Tester99 One,matched\n"], ["classlist", "classlist.csv", "student_id,name\n99-1,Tester99 One\n99-2,Tester99 Two\n"]]) { const w = await (await (await d.getDirectoryHandle(f, { create: true })).getFileHandle(n, { create: true })).createWritable(); await w.write(t); await w.close(); } await GLW.DB.set("exam-folder", d); });
    // AI on from here: with AI off, Check for names is not on the path and its page says so (E167)
    await p.evaluate(async () => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle("pc99_hw"), f = await d.getFileHandle("checkin.json"), c = JSON.parse(await (await f.getFile()).text()); c.services.ai_grading = true; delete c.grading.ai; delete c.grading.ai_use; const w = await f.createWritable(); await w.write(JSON.stringify(c)); await w.close(); });
    const at = async pg => { await p.goto(B + pg + "?noauto=1"); await p.waitForTimeout(900); await p.click("[data-open]"); };
    await at("GradeLoop_names.html"); await until(() => /Take in student files/.test(document.getElementById("worksOn").textContent)); const w1 = await p.textContent("#worksOn");
    await at("GradeLoop_return.html"); await until(() => /Class list/.test(document.getElementById("checklist").textContent)); const w2 = await p.textContent("#checklist"), src = fs.readFileSync(path.join(ROOT, "GradeLoop_return.html"), "utf8");
    check("PC8 on homework, Check for names says which folder it works on, and Return counts a student with no file handed in, in the coordinator's words", w1 === "It works on the grading folder that Take in student files made inside the assignment folder: the answers by number only." && /2 students; 1 with no file handed in/.test(w2) && !/with no exam/.test(w2) && /1 files matched to students/.test(w2) && src.includes('"Number" : "Exam"} ${x.ex}') && src.includes('"graded assignments" : "graded exams"'), J([w1, w2]));
    const ret = await p.evaluate(() => [document.body.innerText, document.querySelector("#wsBar").innerText]);
    const tip = await p.evaluate(async () => { GLW.where({}); await new Promise(r => setTimeout(r, 600)); return document.querySelector('.glsteps a[href$="#board"]').title; });
    const py = fs.readFileSync(path.join(ROOT, "transformers", "canvas.py"), "utf8").match(/"input": "(.*exam's assignment.*)",/)[1], ask = await p.evaluate(t => [GLT.wants({ input: t }, true), GLT.wants({ input: t }, false)], py), rdr = fs.readFileSync(path.join(ROOT, "GradeLoop_reader.html"), "utf8");
    check("PC16 what the Canvas transformer asks for says the assignment on homework; AI assistance's words before Send (read in the source)", /made after the assignment was published$/.test(ask[0]) && ask[1] === py && rdr.includes('${isWork() ? "an image of the question" : "an image cut from the blank exam"}') && rdr.includes('${isWork() ? "no submission numbers" : "no booklet numbers"}'), J(ask));
    check("PC13 on homework, Return's own words, and Your board's tooltip, say assignment", tip === "This assignment's board" && /Gives each student their graded assignment back:/.test(ret[0]) && /into the assignment folder's return folder/.test(ret[0]) && /^Assignment folder: pc99_hw/.test(ret[1].trim()) && /1 of 1 assignments fully graded|0 of 1 assignments fully graded/.test(w2)
      && await p.evaluate(() => { const t = document.getElementById("sentBox").textContent; return /shows this assignment as finished/.test(t) && /the graded assignments are with the students/.test(t); }), J([ret[1], w2]));
    await at("GradeLoop_names.html"); await until(() => /assignments|exams/.test(document.getElementById("examLine").textContent)); const w4 = await p.evaluate(() => { const e = document.createElement("p"); estimate(e); return [document.getElementById("examLine").textContent, e.textContent, document.body.textContent]; });
    check("PC11 on homework, Check for names counts assignments", / 2 assignments, 2 questions, 4 answers\.$/.test(w4[0]) && /^Answers to check: \d+ \(2 assignments, 2 answers each\)/.test(w4[1]) && /grading folder: [^,]*, 2 assignments, 2 questions/.test(w4[2]), J(w4.slice(0, 2)));
    // the check-in, as a person fills it: "What is it?" and what follows
    await p.goto(B + "GradeLoop_checkin.html"); await p.waitForTimeout(700); await p.evaluate(() => startNew()); const kindIs = async k => { await p.evaluate(() => go("services")); await p.selectOption("#e_kind", k); await p.evaluate(() => go("exam")); };
    const see = () => p.evaluate(() => ({ print: C.services.print, counts: document.getElementById("e_n").offsetParent !== null, before: GLC.route(C).includes("before"), path: [...document.querySelectorAll("#svcPath span")].map(x => x.textContent), sol: document.getElementById("solutionsLine").textContent }));
    await kindIs("exam"); const c0 = await see(); await p.selectOption("#e_source", "prepared_folder"); await kindIs("homework"); const c1 = await see(); await kindIs("exam"); const c2 = await see();
    check("PC12 the check-in: choosing Homework takes Print booklets off, its counts and the scans page away, and keeps Hand in; choosing An exam puts all back", c0.print && c0.counts && c0.before && !c1.print && !c1.counts && !c1.before && c1.path.includes("Hand in") && c1.sol === "Your prepared folder brings its own solutions and rubrics; you approve them on Bring in your assignment." && /^You will make the solutions and rubrics before the exam is given/.test(c0.sol) && J(c2) === J(c0), J([c0, c1, c2]));
    check("PC9 on homework, Return's checklist names the assignment", /Assignment\s*Homework 1: 2 questions, 20 points/.test(w2) && !/Exam\s*Homework/.test(w2), w2);
    const pn = await p.evaluate(async () => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle("pc99_hw"), S = await GLW.examStatus(d), e = document.createElement("div"); e.innerHTML = GLW.renderStatus(S, null, false); const X = { ...S, work: false };
      return { lines: [...e.querySelectorAll("li")].map(x => x.textContent), heads: [...e.querySelectorAll(".glw-steph")].map((x, i, a) => [x.textContent, !!(x.nextElementSibling && !x.nextElementSibling.classList.contains("glw-steph"))]), link: (await (async () => { GLW.where({ folder: d }); await new Promise(r => setTimeout(r, 600)); return document.querySelector('.glw-links a[href$="#board"]').textContent; })()), loop: GLW.loopSVG({ mode: "board", S }), exam: GLW.loopSVG({ mode: "board", S: X }) }; });
    check("PC14 the panel and the board on homework: Assignment brought in and approved, This assignment's board, graded assignments, no Gradescope path; no heading Solutions and rubrics over nothing; an exam's loop as it was", [/Assignment brought in and approved/, /Bring in your assignment: the folder, the answer units, one approval/, /You: grades and graded assignments to your students/].every(r => pn.lines.some(t => r.test(t))) && pn.link === "This assignment's board"
      && pn.heads.every(([t, full]) => t !== "Solutions and rubrics" || full) && /graded assignments</.test(pn.loop) && !/Gradescope: upload|class="fork"/.test(pn.loop) && /<\/i>numbers only, no names: what/.test(pn.loop) && /<\/i>booklet numbers only: what/.test(pn.exam) && /graded exams</.test(pn.exam) && /or grade in Gradescope/.test(pn.exam) && /class="fork"/.test(pn.exam), J([pn.heads, pn.link]));
    const w3 = await p.evaluate(async () => { const e = document.createElement("p"), d = await (await navigator.storage.getDirectory()).getDirectoryHandle("pc99_hw"); document.body.append(e); await GLW.continueAfter(e, d, (await GLW.examStatus(d)).path.at(-1)); return e.querySelector("button").textContent; });
    check("PC10 the last step's button, on homework: Your board: this assignment is done", w3 === "Your board: this assignment is done", w3);
    check("PC7 no page errors", !errs.length, errs.join(" | "));
    await p.evaluate(async () => { const o = await navigator.storage.getDirectory(); for await (const n of o.keys()) if (n.startsWith("pc99_")) await o.removeEntry(n, { recursive: true }); });
  } catch (e) { check("the run", false, e && e.stack); }
  finally { await b.close(); srv.close(); }
  const bad = results.filter(x => !x).length; console.log(bad ? `FAIL: ${bad} of ${results.length}` : `PASS: ${results.length} checks`); process.exit(bad ? 1 : 0);
})();
