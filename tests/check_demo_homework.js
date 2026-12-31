// Check the demo homework (demo/DEMO101_homework, ruling E150): a reviewer's run of it, steps B9 to B14 of the check guide.
//
//   cd <the GradeLoop folder>
//   node tests/check_demo_homework.js       (Node 22 or later, Playwright, Python 3 on the path; about a minute)
//
//   DH1 to DH4   the folder: what is in it; the gate; the approval; Publish; no solution or rubric word in the student file (S12)
//   DH5, DH6     tools/make_demo_download.py: Canvas's file names, no student's file changed; it stops, writing nothing, on a wrong folder
//   DH7 to DH10  Take in student files: the class list from the stand-in export; 3 taken in, 2 held, 1 with no file; what is
//                left out; no name on an answer page (S14, S15)
//   DH11         Check for names: the typed name is held, and a picture is not looked at (S16; the model is a stand-in)
//   DH12, DH13   Grade and Return, with the file for Canvas
//   DH15         Sort and match, opened on it, says it is for exams and leads to Take in student files
//   DH14         no page asked for anything outside this computer (S17)
// The students' files are made here in the app's form, because the app is another project: its own offline run (S13) is the
// app's test. DH7 on need Take in student files (GradeLoop_submissions.html).
// Every student is invented. Serves this folder on http://127.0.0.1:8834, GET only; every other address is refused and recorded.
"use strict";
const { chromium } = require("playwright");
const fs = require("fs"), os = require("os"), path = require("path"), http = require("http"), cp = require("child_process"), crypto = require("crypto");
const ROOT = path.resolve(__dirname, ".."), DEMO = path.join(ROOT, "demo", "DEMO101_homework"), PORT = 8834, B = `http://127.0.0.1:${PORT}/`, J = JSON.stringify, results = [];
const check = (name, ok, detail) => { results.push(!!ok); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${!ok && detail !== undefined ? "  (" + (typeof detail === "string" ? detail : J(detail)).slice(0, 900) + ")" : ""}`); };
const sha = b => crypto.createHash("sha256").update(b).digest("hex"), HW = "DEMO101_DemoHomework1_WQ2027", CSV = "Grades-DEMO_101_HW1_SYNTHETIC.csv";
const files = d => fs.readdirSync(path.join(DEMO, d)).filter(n => !/\.txt$/.test(n)).sort(), get = (...p) => fs.readFileSync(path.join(DEMO, ...p));
const python = (() => { for (const [c, a] of [["python3", []], ["python", []], ["py", ["-3"]]]) if (cp.spawnSync(c, [...a, "--version"]).status === 0) return [c, a]; throw new Error("Python 3 is not on the path"); })();
const maker = f => cp.spawnSync(python[0], [...python[1], path.join(ROOT, "tools", "make_demo_download.py"), f], { encoding: "utf8" });
(async () => {
  const work = fs.mkdtempSync(path.join(os.tmpdir(), "gl_demo_hw_")), kit = path.join(work, "DEMO101_homework"); fs.cpSync(DEMO, kit, { recursive: true });
  const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".md": "text/markdown", ".png": "image/png" };
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, path.normalize(decodeURIComponent(q.url.split("?")[0])));
    if (q.method !== "GET" || !f.startsWith(ROOT) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" }); r.end(fs.readFileSync(f)); });
  await new Promise(r => srv.listen(PORT, "127.0.0.1", r));
  const b = await chromium.launch();
  try {
    // DH1 the folder: every student invented, every picture's author recorded
    const csv = get("classlist", CSV).toString(), ids = [...csv.matchAll(/^"([^"]+)",(\d+),(\d+),/gm)];
    const pics = [...files("pictures").filter(n => /\.jpg$/.test(n)).map(n => ["pictures", n]), ["prepared", "Q2_1.png"]], man = get("pictures", "MANIFEST.md").toString();
    check("DH1 six invented students, numbers 990000001 to 990000006; every picture has its author in the file and a row in the manifest", ids.length === 6 && ids.every((m, i) => m[1] === `Testfam${i + 1}, Testgiv${i + 1}` && m[3] === "99000000" + (i + 1))
      && pics.length === 4 && pics.every(([d, n]) => get(d, n).includes("drawn by a program") && man.includes(n)), [ids.map(m => m[1]), pics]);

    const ctx = await b.newContext({ viewport: { width: 1400, height: 900 } }); await ctx.addInitScript(() => { window.__pick = [];
      window.showDirectoryPicker = async () => { const n = window.__pick.shift(); if (!n) throw new DOMException("canceled", "AbortError"); return (await navigator.storage.getDirectory()).getDirectoryHandle(n); };
      FileSystemHandle.prototype.queryPermission = async () => "granted"; FileSystemHandle.prototype.requestPermission = async () => "granted"; });
    const p = await ctx.newPage(), errs = [], outside = [], asked = []; let named = null; p.setDefaultTimeout(15000); p.on("pageerror", e => errs.push(e.message)); p.on("dialog", d => d.accept().catch(() => {}));
    await p.route(u => !u.href.startsWith(B) && !/^(blob|data):/.test(u.href), async r => { const u = r.request().url(), json = o => r.fulfill({ contentType: "application/json", body: J(o) });
      if (u === "http://127.0.0.1:11434/api/tags") return json({ models: [{ name: "qwen2.5vl:7b", digest: "5ced39dfa4bac325dc183dd1e4febaa1c46b3ea28bce48896c8e69c1e79611cc" }] });
      if (u === "http://127.0.0.1:11434/api/chat") { const box = await p.evaluate(() => document.getElementById("namesProgress").getAttribute("data-gl-checking")); asked.push(box); return json({ done_reason: "stop", message: { content: J({ handwriting: "typed", names: box === `${named}/1(b)` ? ["Pat Example99"] : [], numbers: [], emails: [] }) } }); }
      outside.push(u); return r.abort(); });
    const until = (fn, a, ms = 30000) => p.waitForFunction(fn, a, { timeout: ms }).then(() => true, () => false);
    const put = (dir, fs1) => p.evaluate(async ([dir, fs1]) => { const top = await (await navigator.storage.getDirectory()).getDirectoryHandle(dir, { create: true });
      for (const [f, x] of fs1) { const s = f.split("/"); let d = top; for (const q of s.slice(0, -1)) d = await d.getDirectoryHandle(q, { create: true });
        const w = await (await d.getFileHandle(s.at(-1), { create: true })).createWritable(); await w.write(Uint8Array.from(atob(x), c => c.charCodeAt(0))); await w.close(); } },
      [dir, Object.entries(fs1).map(([f, x]) => [f, Buffer.from(x).toString("base64")])]);
    const bytes = (dir, f) => p.evaluate(async ([dir, f]) => { try { let d = await (await navigator.storage.getDirectory()).getDirectoryHandle(dir); const s = f.split("/"); for (const q of s.slice(0, -1)) d = await d.getDirectoryHandle(q);
      const u = new Uint8Array(await (await (await d.getFileHandle(s.at(-1))).getFile()).arrayBuffer()); let t = ""; for (let i = 0; i < u.length; i += 32768) t += String.fromCharCode(...u.subarray(i, i + 32768)); return btoa(t); } catch (e) { return null; } }, [dir, f]).then(x => x === null ? null : Buffer.from(x, "base64"));
    const read = async (dir, f) => { const x = await bytes(dir, f); return x && x.toString("utf8"); };

    // DH2, DH3 the prepared folder through Bring in your exam, with the check-in the README asks for
    await p.goto(B + "GradeLoop_intake.html?noauto=1"); await p.waitForTimeout(700);
    const [ck, name] = await p.evaluate(() => { const c = GLC.blank(); c.persona.name = "A. Tester99"; Object.assign(c.exam, { source: "prepared_folder", solved_by: { who: "me" }, drafted_by: { who: "Claude" }, kind: "homework", course: "DEMO 101", title: "Demo Homework 1", term: "Winter 2027" });
      Object.assign(c.services, { print: false, ai_solutions: false, ai_rubrics: false }); return [JSON.stringify(GLC.settle(c)), GLC.folderName(c)]; });
    await put("prepared", Object.fromEntries(files("prepared").map(n => [n, get("prepared", n)]))); await put(HW, { "checkin.json": ck, ["classlist/" + CSV]: get("classlist", CSV), "author/keep.txt": "" });
    await p.evaluate(h => window.__pick.push(h, "prepared"), HW);
    await p.click("[data-choose]"); await until(() => document.querySelector('section[data-gl-screen="intake-folder"]:not(.hide)')); await p.click("#folderPick");
    await until(() => document.querySelector("#gateList[data-gl-done]") && !document.querySelector("#sGate[data-gl-busy]"));
    const found = await p.$$eval("#gateList li", x => x.map(e => `${e.dataset.kind}/${e.dataset.code}`));
    check("DH2 the prepared folder passes the gate with nothing to correct, and the check-in names the folder as the README does", !found.length && await p.isVisible("#gateContinue") && name === HW, [found, name]);
    await p.click("#gateContinue"); await until(() => document.querySelector('section[data-gl-screen="intake-units"]:not(.hide)'));
    await p.click("#unitsContinue"); await until(() => document.querySelector("#sApprove:not(.hide)")); await p.click("#intakeApprove");
    await until(() => /Approved by/.test(document.getElementById("approveMsg").textContent)); await until(() => /everything is in place/.test(document.getElementById("certSay").textContent));
    const rec = JSON.parse(await read(HW, "record/v1/exam_record.json") || '{"units":[]}');
    check("DH3 approved: a typed part, a typed part with a word count, a typed and image part and an image part, 40 points; the image alone has no AI tick", J(rec.units.map(u => [u.name, u.arrives, u.min_words, u.max_images, u.points, u.ai])) === J([["1(a)", "typed", null, null, 10, true], ["1(b)", "typed", 30, null, 10, true], ["2(a)", "typed_and_image", null, 2, 10, true], ["2(b)", "image", null, 1, 10, false]]), rec.units.map(u => [u.name, u.arrives, u.ai]));

    // DH4 Publish, and what the student file does not hold (S12)
    await p.goto(B + "GradeLoop_print.html?noauto=1&t=1"); await p.waitForTimeout(900); await p.evaluate(h => window.__pick.push(h), HW); await p.click("#choose"); await p.waitForSelector("#vP:not(.hide)", { timeout: 40000 });
    await until(() => !document.querySelector("#vP").classList.contains("hide")); await until(() => document.querySelectorAll("#pubPages canvas").length === 4);
    await p.click("#publish"); await until(() => !document.querySelector("#vP[data-gl-busy]") && (document.querySelector("#pubNext").innerHTML || !document.querySelector("#pubStop").classList.contains("hide")), null, 60000);
    const pub = JSON.parse(await read(HW, "exam/publish.json") || "[]"), pf = pub[0] && pub[0].file.split(/[\\/]/).pop(), pkg = pf && await read(HW, "publish/" + pf), SECRET = ["transconductance", "microfarad", "-200", "inverting stage", "exponential", "minus sign", "half a grid square", "A. Tester99"];
    const own = get("prepared", "demo_hw1_solutions.md").toString() + get("prepared", "demo_hw1_rubric.md");
    check("DH4 Publish writes DEMO101_Demo_Homework_1_OPEN_IN_APP.json, with the questions and none of eight words from the solutions, the rubric and the approval (S12)", pf === "DEMO101_Demo_Homework_1_OPEN_IN_APP.json" && pkg.includes("Charging a capacitor") && SECRET.slice(0, 7).every(w => own.includes(w)) && SECRET.every(w => !pkg.includes(w)), [pf, SECRET.filter(w => pkg && pkg.includes(w)), SECRET.filter(w => !own.includes(w))]);

    // DH5, DH6 the maker
    const none = maker(kit), wrong = maker(work), D = n => path.join(kit, "handed_in", "student" + n), SUB = path.join(ROOT, "tests", "submissions_fixture.js"), page = fs.existsSync(path.join(ROOT, "GradeLoop_submissions.html"));
    check("DH5 make_demo_download.py stops, and writes nothing, with no file handed in and on a folder that is not the demo", none.status === 1 && wrong.status === 1 && /Nothing was written/.test(none.stdout) && /Nothing was written/.test(wrong.stdout) && !fs.existsSync(path.join(kit, "demo_submissions.zip")), [none.stdout, wrong.stdout, none.stderr]);
    const F = page ? require(SUB) : null, WORDS = "The thermal voltage grows with the temperature while the bias current is held, so each volt at the input moves the current less, and the size of the gain falls as the stage gets warmer. ";
    const one = (more = {}, o = {}) => page ? F.bsz({ jpg: n => get("pictures", n === "q03_image_1.jpg" ? "picture_2_current.jpg" : "picture_1_circuit.jpg"), answers: { q00: "$A_v = -g_m R_C = -200$", q01: WORDS, q02: "The time constant is 2 ms, so $C = 1\\ \\mu\\text{F}$.", ...more }, images: { q02: 1, q03: 1 }, change: x => { x.assignment_fingerprint = pub[0].fingerprint; x.assignment_id = JSON.parse(pkg).id; }, ...o }) : Buffer.from("invented " + J(more) + Object.keys(o));
    const other = path.join(kit, "another_assignment.bsz"), theirs = fs.existsSync(other) ? fs.readFileSync(other) : one({}, { change: x => { x.assignment_fingerprint = "c".repeat(64); } });
    const hand = { 1: one(), 2: one({ q01: "My name is Pat Example99. " + WORDS }), 3: one({}, { after: (x, en) => { en.find(e => e[0] === "q02_image_1.jpg")[1] = get("pictures", "picture_3_put_in_place.jpg"); } }), 4: one({}, { after: x => { x.student_name = "Jordan Sample99"; } }), 5: theirs };
    for (const [n, x] of Object.entries(hand)) fs.writeFileSync(path.join(D(n), "DEMO101_Demo_Homework_1_submission.bsz"), x);
    const made = maker(kit), zipped = fs.existsSync(path.join(kit, "demo_submissions.zip")) ? fs.readFileSync(path.join(kit, "demo_submissions.zip")) : Buffer.alloc(0), Z = await require("../gl_intake.js").readZip(new Uint8Array(zipped));
    check("DH6 with five files it writes one zip, each file under Canvas's form of name and unchanged, and says who has none", made.status === 0 && /demo_submissions\.zip: 5 files/.test(made.stdout) && /student6 .*no file/.test(made.stdout) && J(Object.keys(Z).sort()) === J([1, 2, 3, 4, 5].map(i => `testfam${i}testgiv${i}_99010${i}_500${i}_DEMO101_Demo_Homework_1_submission.bsz`))
      && Object.entries(Z).every(([n, x]) => sha(x) === sha(hand[n.match(/testfam(\d)/)[1]])) && [1, 2, 3, 4, 5].every(n => sha(fs.readFileSync(path.join(D(n), "DEMO101_Demo_Homework_1_submission.bsz"))) === sha(hand[n])), [made.stdout, made.stderr, Object.keys(Z)]);
    if (!page) { console.log("      Take in student files is not in this copy: DH7 to DH13 are not run."); }
    else {
      await put("dl99", { "demo_submissions.zip": zipped });
      const openStep = async pg => { await p.goto(B + pg + "?noauto=1&v=" + Math.random()); await p.waitForTimeout(700); await p.evaluate(async h => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle(h); window.showDirectoryPicker = async () => d; const g = document.getElementById("grader"); if (g && !g.value) g.value = "A. Tester99"; if (typeof openFolder === "function") await openFolder(d, "exam"); }, HW); };
      // DH7 to DH10 Take in student files
      await p.goto(B + "GradeLoop_submissions.html?noauto=1&v=1"); await p.waitForTimeout(600); await p.evaluate(async h => { await openAssignment(await (await navigator.storage.getDirectory()).getDirectoryHandle(h)); }, HW);
      await until(() => { const e = document.getElementById("pickZip"); return e && e.getClientRects().length; }, null, 90000);
      const cl = await read(HW, "classlist/classlist.csv") || ""; check("DH7 with only the stand-in export in classlist, the page makes the class list of six from it at once, with nothing to press", (cl.match(/99000000\d/g) || []).length === 6, cl);
      await p.evaluate(() => { window.showOpenFilePicker = async () => [await (await (await navigator.storage.getDirectory()).getDirectoryHandle("dl99")).getFileHandle("demo_submissions.zip")]; }); await p.click("#pickZip"); await p.waitForTimeout(300); await until(() => !document.body.hasAttribute("data-gl-busy") && document.getElementById("nums").textContent, null, 120000);
      const R = JSON.parse(await read(HW, "identity/submissions.json") || '{"files":[]}'), by = i => R.files.find(f => f.upload === "500" + i) || { faults: [], dropped: [] }, nums = (await p.innerText("#nums")).replace(/\s+/g, " ");
      check("DH8 three taken in (students 1, 2 and 4), two held: student 3's changed picture, student 5's file for another assignment; student 6 has no file (S14)", J([1, 2, 3, 4, 5].map(i => [by(i).outcome, by(i).faults.map(x => x.code).join()])) === J([["taken_in", ""], ["taken_in", ""], ["held", "files"], ["taken_in", ""], ["held", "assignment"]]) && /3 taken in/.test(nums) && /2 held/.test(nums) && /1 students? with no file/.test(nums), [R.files.map(f => [f.upload, f.outcome, f.faults]), nums]);
      await p.evaluate(() => document.querySelectorAll("#result details, #notes details").forEach(d => { d.open = true; })); const seen = (await p.innerText("#result")).replace(/\s+/g, " "), whole = await read(HW, "identity/submissions.json");
      check("DH9 the added student_name is left out, shown on the page by the answer's number, and its value is recorded nowhere (S15)", J(by(4).dropped) === J([{ key: "student_name" }]) && seen.includes(`${by(4).number}: student_name`) && !/Jordan|Sample99/.test(whole + seen), [by(4).dropped, seen.slice(0, 500)]);
      named = by(2).number; const inPdf = {};
      for (const i of [1, 2, 4]) { const x = await bytes(HW, `grading/bodies/${by(i).number}.pdf`); inPdf[i] = x && await p.evaluate(async t => { const d = await GLW.openPdf({ data: Uint8Array.from(atob(t), c => c.charCodeAt(0)) }); let s = d.numPages + "|"; for (let k = 1; k <= d.numPages; k++) s += (await (await d.getPage(k)).getTextContent()).items.map(z => z.str).join(" ") + " "; await GLW.closePdf(d); return s; }, x.toString("base64")).catch(e => "ERR " + e.message); }
      check("DH10 each answer PDF has a number for its name and its own pages, and holds no student's name or number, and not the added name (S15)", [1, 2, 4].every(i => /^\d{3}$/.test(by(i).number) && inPdf[i] && /^\d+\|/.test(inPdf[i]) && !/Testfam|Testgiv|99000000|99010|Jordan|Sample99/.test(inPdf[i])), inPdf);
      // DH11 Check for names
      await openStep("GradeLoop_names.html"); await until(() => !document.getElementById("vBlank").classList.contains("hide") && /look/.test(document.getElementById("blankHead").textContent)); await p.click("#blankGo"); await until(() => /^Checked \d+ of \d+ answers/.test(document.getElementById("localMsg").textContent), null, 90000);
      const held = await p.$$eval("[data-clear]", x => x.map(e => e.dataset.clear)); check("DH11 Check for names holds student 2's 1(b) and no other, and looks at the nine typed answers only (S16; the model is a stand-in)", J(held) === J([`1|${named}`]) && asked.length === 9 && !asked.some(x => /2\(b\)/.test(x)), [held, asked]);
      // DH12 Grade, by hand, every answer full marks
      await openStep("GradeLoop_grade.html"); await until(() => document.getElementById("toGrade").getClientRects().length > 0); await p.click("#toGrade"); const cards = [];
      for (const [q, n] of ["1(a)", "1(b)", "2(a)", "2(b)"].entries()) { await p.click(`[data-grade="${q}"]`); await until(n => document.querySelector("#holdText b") && document.querySelector("#holdText b").textContent === n && document.querySelectorAll("#grid .card").length === 3, n); await p.waitForTimeout(600);
        cards.push(await p.innerText("#grid")); const it = await p.$$eval("#c0 [data-it]", x => x.map(e => e.dataset.it).filter(i => i !== "none")); for (let j = 0; j < 3; j++) for (const i of it) { await p.click(`#c${j} [data-it="${i}"]`); await p.waitForTimeout(60); } await p.waitForTimeout(500); await p.click("#handBack"); await until(() => document.getElementById("v3").classList.contains("hide")); }
      check("DH12 Grade shows the three answers to each question by number, the held one too, and no student's name", cards.length === 4 && !/Testfam|Testgiv|99000000/.test(cards.join()), cards.map(c => c.slice(0, 200)));
      // DH13 Return, and the file for Canvas
      await openStep("GradeLoop_return.html"); if (await p.$("#wsBar [data-choose]")) await p.click("#wsBar [data-choose]"); await until(() => !document.getElementById("make").classList.contains("hide") && document.getElementById("make").getAttribute("aria-disabled") !== "true"); await p.click("#make");
      await until(() => /graded PDFs? saved in/.test(document.getElementById("savedLine").textContent) && document.querySelector("#lmsOut .glt-pick") && document.querySelector("#lmsOut .glt-opts input"), null, 90000);
      // DH16 Done before the file is made is a warning, once; DH17 a Canvas column out of other points is said (30 December 2026)
      const tick = () => p.evaluate(() => [document.getElementById("sentTick").checked, document.getElementById("sentMsg").textContent]), sent = () => read(HW, "return/sent_to_lms.json"); await p.click("#sentTick"); await until(() => document.getElementById("sentMsg").textContent !== ""); const t1 = [...await tick(), await sent()];
      await p.click("#sentTick"); await until(() => /^ticked/.test(document.getElementById("sentMsg").textContent)); const t2 = [(await tick())[0], !!(await sent())]; await p.click("#sentTick"); await until(() => document.getElementById("sentMsg").textContent === ""); await p.waitForTimeout(400);
      check("DH16 Done, with no file for the learning system yet: the first tick does not hold and a line says why; the second does", J(t1) === J([false, "The file for your learning system is not made yet. Make it above, or tick again if you entered the grades another way.", null]) && J(t2) === J([true, true]) && !(await sent()), [t1, t2]);
      const off = (await read(HW, "classlist/" + CSV)).replace("Points Possible,,,,,40", "Points Possible,,,,,30"), points = () => p.evaluate(() => { const e = document.getElementById("pointsWarn"); return e.getClientRects().length ? e.textContent : ""; });
      await p.evaluate(t => { window.showOpenFilePicker = async () => [{ name: "Grades-30.csv", getFile: async () => new File([t], "Grades-30.csv") }]; }, off); await p.click("#lmsOut .glt-pick"); await p.waitForTimeout(300); await p.fill('#lmsOut [data-k="0"]', "Demo Homework 1"); await p.waitForTimeout(200); await p.click("#lmsOut .glt-go"); await until(() => /ritten in|Could not/.test(document.querySelector("#lmsOut .glt-out").textContent), null, 60000); await p.waitForTimeout(400); const w30 = await points(), wrote = await p.textContent("#lmsOut .glt-out");
      await openStep("GradeLoop_return.html"); if (await p.$("#wsBar [data-choose]")) await p.click("#wsBar [data-choose]"); await until(() => document.querySelector("#lmsOut .glt-pick") && document.querySelector("#lmsOut .glt-go").classList.contains("isdone"), null, 60000).catch(() => {}); const again = await p.evaluate(() => { const g = document.querySelector("#lmsOut .glt-go"); return [g.classList.contains("isdone"), g.getAttribute("aria-disabled"), document.getElementById("pointsWarn").getClientRects().length > 0]; });
      check("DH17 the column in Canvas is out of 30 and the assignment out of 40: Return says so, and the box under the button names the folder the file is in", w30 === "Check the points: this assignment is out of 40 in GradeLoop and out of 30 in Canvas. GradeLoop does not change the scores. Correct the points in Canvas, then export and make the file again, or go on if this is what you want." && /Written in \S.*\\return: canvas_grades_import\.csv/.test(wrote), [w30, wrote]);
      check("DH18 the page opened again knows that the file was made: its button is green, not gray, and the points are still said", J(again) === J([true, null, true]), again);
      await p.evaluate(([h, c]) => { window.showOpenFilePicker = async () => [await (await (await (await navigator.storage.getDirectory()).getDirectoryHandle(h)).getDirectoryHandle("classlist")).getFileHandle(c)]; }, [HW, CSV]); await p.click("#lmsOut .glt-pick"); await p.waitForTimeout(300); await p.fill('#lmsOut [data-k="0"]', "Demo Homework 1"); await p.waitForTimeout(200); await p.click("#lmsOut .glt-go"); await until(() => /ritten|Could not/.test(document.querySelector("#lmsOut .glt-out").textContent), null, 60000);
      const imp = (await read(HW, "return/canvas_grades_import.csv") || "").trim().split(/\r?\n/), done = await p.textContent("#savedLine");
      check("DH13 Return makes three graded assignments, and the file for Canvas has 40 points for students 1, 2 and 4 and nobody else", /^3 graded PDFs saved in /.test(done) && imp.filter(l => /Testfam/.test(l)).length === 3 && [1, 2, 4].every(i => imp.some(l => l.startsWith(`"Testfam${i}, Testgiv${i}"`) && /,40(\.0)?$/.test(l))), [done, imp]);
      const right = await points(); await p.click("#sentTick"); await until(() => /^ticked/.test(document.getElementById("sentMsg").textContent)).catch(() => {});
      check("DH19 with the file made and the points alike, one tick of Done is enough", right === "" && (await tick())[0] && !!(await sent()), [right, await tick()]);
      // DH15 Sort and match, opened on it by mistake
      const list = () => p.evaluate(async n => { const out = [], walk = async (d, at) => { for await (const [k, h] of d.entries()) { if (h.kind === "directory") { out.push(at + k + "/"); await walk(h, at + k + "/"); } else { const f = await h.getFile(); out.push(`${at}${k} ${f.size} ${f.lastModified}`); } } }; await walk(await (await navigator.storage.getDirectory()).getDirectoryHandle(n), ""); return out.sort().join("\n"); }, HW), before = await list(), said = []; p.on("console", m => { if (m.type() === "error") said.push(m.text()); });
      await openStep("GradeLoop_scan_in.html"); await p.click("#wsBar button"); await until(() => document.getElementById("toSubs").getClientRects().length > 0, null, 20000); await p.waitForTimeout(800); const s15 = await p.innerText("#v1"), same = await list() === before; await p.click("#toSubs"); await p.waitForURL(/GradeLoop_submissions\.html/);
      check("DH15 Sort and match, opened on an assignment, says that it is for exams and leads to Take in student files; no checklist, no Start, no script error, nothing in the folder changed", s15.includes("Sort and match is for exams. For an assignment, use Take in student files.") && !/Cannot read|Class list|Start/.test(s15) && same && !said.length, [s15, same, said]);
    }
    check("DH14 nothing was asked for outside this computer, and no page had an error (S17)", !outside.length && !errs.length, [outside, errs]);
  } catch (e) { check("the run", false, e && e.stack); }
  finally { await b.close(); srv.close(); fs.rmSync(work, { recursive: true, force: true }); }
  const bad = results.filter(x => !x).length; console.log(bad ? `FAIL: ${bad} of ${results.length}` : `PASS: ${results.length} checks`); process.exit(bad ? 1 : 0);
})();
