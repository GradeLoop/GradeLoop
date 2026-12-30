// Handwritten files the instructor lets in, from Take in student files to the returned PDF (the order of 30 December 2026, 06:45, H1 to
// H3; rulings E194, E200, E203): every page handed in is kept, a page under parts that share none is a shared page for that student in
// Grade and in what goes to the AI, and no page that was not handed in is returned. The shipped pages, unchanged; the AI is a stand-in.
//
//   node tests/check_let_in_pages.js       (Node 22 or later, Playwright, one worker; GL_SHOTS=<folder> keeps pictures)
//
// An invented class of five (numbers start with 99) and pictures drawn here: no student and no real page. Serves this folder on
// http://127.0.0.1:8883, GET only.
"use strict";
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http");
const F = require("./submissions_fixture.js"), GLI = require("../gl_intake.js");
const ROOT = path.resolve(__dirname, ".."), PORT = 8883, B = `http://127.0.0.1:${PORT}/`, V = () => "?noauto=1&v=" + Date.now(), J = JSON.stringify, results = [];
const check = (name, ok, detail) => { results.push(!!ok); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${!ok && detail !== undefined ? "  (" + (typeof detail === "string" ? detail : J(detail)).slice(0, 1500) + ")" : ""}`); };
const N = [1, 2, 3, 4, 5], SID = i => "99000000" + i, CID = i => String(120100 + i), NAME = i => `Testfam${i}, Testgiv${i}`, CN = i => `testfam${i}testgiv${i}`;
const classlist = "student_id,name,section\n" + N.map(i => `${SID(i)},"${NAME(i)}",ENG 99 001 WQ 2027\n`).join("");
const gradebook = "Student,ID,SIS User ID,SIS Login ID,Section,Homework 1 (987)\n    Points Possible,,,,,40\n" + N.map(i => `"${NAME(i)}",${CID(i)},${SID(i)},login99${i},ENG 99 001 WQ 2027,\n`).join("");

(async () => {
  const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm", ".css": "text/css", ".json": "application/json", ".woff2": "font/woff2" };
  const srv = http.createServer((req, res) => { const f = path.join(ROOT, path.normalize(decodeURIComponent(req.url.split("?")[0])));
    if (req.method !== "GET" || !f.startsWith(ROOT) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" }); res.end(fs.readFileSync(f)); });
  await new Promise(r => srv.listen(PORT, "127.0.0.1", r));
  // a browser with a profile folder of its own (as in check_tabs.js): without one, the hidden browser ends when a page keeps a folder handle
  const PROF = fs.mkdtempSync(path.join(require("os").tmpdir(), "gradeloop_letin_"));
  const b = await chromium.launchPersistentContext(PROF, { headless: true, viewport: { width: 1400, height: 900 }, ...(process.env.GL_CHROME ? { executablePath: process.env.GL_CHROME, args: ["--no-sandbox"] } : {}) });
  try {
    const p = await b.newPage(), errs = [], outside = [], asked = [], sent = []; let named = ""; p.setDefaultTimeout(120000); p.on("pageerror", e => errs.push(e.message));
    await p.route(u => !u.href.startsWith(B) && !/^(blob|data):/.test(u.href), async r => { const u = r.request().url(), json = o => r.fulfill({ contentType: "application/json", body: J(o) });
      if (u === "http://127.0.0.1:11434/api/tags") return json({ models: [{ name: "qwen2.5vl:7b", digest: "5ced39dfa4bac325dc183dd1e4febaa1c46b3ea28bce48896c8e69c1e79611cc" }] });
      if (u === "http://127.0.0.1:11434/api/chat") { const box = await p.evaluate(() => document.getElementById("namesProgress").getAttribute("data-gl-checking")); asked.push(box);      // the second page of problem 2 of the first student holds a name
        return json({ done_reason: "stop", message: { content: J({ handwriting: "working", names: box === named && asked.filter(x => x === box).length === 2 ? ["Testfam9"] : [], numbers: [], emails: [] }) } }); }
      const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "content-type, x-api-key, anthropic-version, anthropic-dangerous-direct-browser-access", "access-control-allow-methods": "GET, POST" };
      if (u.startsWith("https://api.anthropic.com/v1/messages")) { if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers: cors });
        const j = JSON.parse(r.request().postData()), c = j.messages[0].content, text = c.find(x => x.type === "text").text, suggest = /^GradeLoop kind: categorize_suggest/.test(j.system); sent.push({ suggest, system: j.system, text, images: c.filter(x => x.type === "image").map(x => x.source.data) });
        return r.fulfill({ contentType: "application/json", headers: cors, body: J({ content: [{ type: "text", text: suggest ? "@@ITEM 1 met\ninvented\n@@ITEM 2 not_met\ninvented\n@@REVIEW no\n@@END" : `invented reading\n@@FLAGS ${/marked 1\(b\)/.test(text) ? "part" : "none"}\n@@END` }], usage: { input_tokens: 10, output_tokens: 5 } }) }); }
      outside.push(u); return r.abort(); });
    await p.goto(B + "GradeLoop_submissions.html" + V());
    // a picture of a page's writing box: one line of invented words for each page, so each can be told from the others
    const draw = lines => p.evaluate(lines => { const c = document.createElement("canvas"); c.width = 1325; c.height = 1381; const x = c.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, c.width, c.height); x.fillStyle = "#123"; x.font = "italic 54px cursive"; lines.forEach((t, i) => x.fillText(t, 60, 130 + i * 300)); return c.toDataURL("image/jpeg", 0.9).split(",")[1]; }, lines).then(t => Buffer.from(t, "base64"));
    const both = await draw(["(a)  E = 0 at the origin", "(b)  the two fields cancel"]), one = await draw(["Page one of problem 2"]), two = await draw(["Page two of problem 2"]), three = await draw(["Problem 3: the sketch"]), more = await draw(["Problem 3: a second page"]), other = await draw(["another picture"]);
    const jpg = n => /q00|q01/.test(n) ? both : n === "crops/q02_1.jpg" ? one : n === "crops/q02_2.jpg" ? two : n === "crops/q03_1.jpg" ? three : n === "crops/q03_2.jpg" ? more : other;
    const units = F.HEXAM.boxes.map((x, n) => ({ n, name: x.name, points: x.points, ...F.HRECORD.units[n] }));
    const rubric = i => ({ question: F.HEXAM.boxes[i].name, points: F.HEXAM.boxes[i].points, mode: "add", answer: "invented", items: [{ id: "a", pts: F.HEXAM.boxes[i].points, text: "right" }, { id: "none", pts: 0, text: "none" }], status: "approved", approved_by: "A. Tester99", approved_at: "2027-01-03T10:00:00Z" });
    const folder = { "exam/exam.json": J(F.HEXAM), "exam/publish.json": J(F.PUBLISHED), "record/v2/exam_record.json": J({ units }), "classlist/classlist.csv": classlist, "classlist/gradebook_99.csv": gradebook };
    F.HEXAM.boxes.forEach((_, i) => { folder[`exam/questions/q0${i}.png`] = other; folder[`grading/rubric/q0${i}.json`] = J(rubric(i)); });
    const put = (dir, files) => p.evaluate(async ([dir, files]) => { const top = await (await navigator.storage.getDirectory()).getDirectoryHandle(dir, { create: true });
      for (const [f, b64] of files) { const parts = f.split("/"); let d = top; for (const q of parts.slice(0, -1)) d = await d.getDirectoryHandle(q, { create: true });
        const w = await (await d.getFileHandle(parts.at(-1), { create: true })).createWritable(); await w.write(Uint8Array.from(atob(b64), c => c.charCodeAt(0))); await w.close(); } }, [dir, Object.entries(files).map(([f, x]) => [f, Buffer.from(x).toString("base64")])]);
    const tree = async (dir = "hw99") => Object.fromEntries((await p.evaluate(async dir => { const out = [], walk = async (d, pre) => { for await (const [n, h] of d.entries()) { if (h.kind === "directory") { await walk(h, pre + n + "/"); continue; }
      const u = new Uint8Array(await (await h.getFile()).arrayBuffer()); let s = ""; for (let i = 0; i < u.length; i += 0x8000) s += String.fromCharCode(...u.subarray(i, i + 0x8000)); out.push([pre + n, btoa(s)]); } };
      await walk(await (await navigator.storage.getDirectory()).getDirectoryHandle(dir), ""); return out; }, dir)).map(([n, x]) => [n, Buffer.from(x, "base64")]));
    await put("hw99", folder);
    // 1: two pages for problem 3, which takes one. 2: one page under problems 2 and 3, which share none. 3: as asked, with a photograph the app
    // could not place and no answer uses. 4: one page under 3 and the shared 1(a), 1(b). 5: such a photograph that an answer does use
    const files = [[`${CN(1)}_${CID(1)}_5001_x.bsz`, F.hand({ jpg, on: [["q00", "q01"], ["q02"], ["q03"], ["q03"]] })], [`${CN(2)}_${CID(2)}_5002_x.bsz`, F.hand({ jpg, on: [["q00", "q01"], ["q02", "q03"]] })],
      [`${CN(3)}_${CID(3)}_5003_x.bsz`, F.hand({ jpg, on: [["q00", "q01"], ["q02"], ["q02"], ["q03"], []], change: x => { Object.assign(x.pages[4], { registration: "failed", template: null, layout_id: null }); } })],
      [`${CN(4)}_${CID(4)}_5004_x.bsz`, F.hand({ jpg, on: [["q00", "q01", "q03"]] })], [`${CN(5)}_${CID(5)}_5005_x.bsz`, F.hand({ jpg, change: x => { Object.assign(x.pages[3], { registration: "failed", template: null, layout_id: null }); } })]];
    await put("dl99", { "submissions.zip": F.zip(files.map(([n, x]) => [n, x, { store: true }])) });
    const shot = async nm => { if (process.env.GL_SHOTS) await p.screenshot({ path: path.join(process.env.GL_SHOTS, nm + ".png"), fullPage: true }); };
    const until = (fn, arg, ms = 180000) => p.waitForFunction(fn, arg, { timeout: ms }), idle = async () => { await p.waitForTimeout(100); await until(() => !document.body.hasAttribute("data-gl-busy")); };
    const openPage = async () => { await p.goto(B + "GradeLoop_submissions.html" + V()); await p.evaluate(async () => { await openAssignment(await (await navigator.storage.getDirectory()).getDirectoryHandle("hw99")); }); await p.fill("#by", "A. Tester99"); };
    const takeZip = async name => { await p.evaluate(name => { window.showOpenFilePicker = async () => [await (await (await navigator.storage.getDirectory()).getDirectoryHandle("dl99")).getFileHandle(name)]; }, name); await p.click("#pickZip"); await idle(); };
    const inFolder = (page, call) => p.goto(B + page + V()).then(() => p.waitForTimeout(500)).then(() => p.evaluate(async () => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle("hw99"); window.showDirectoryPicker = async () => d; const who = document.getElementById("grader"); if (who) who.value = "A. Tester99"; if (typeof openFolder === "function") await openFolder(d, "exam"); }));
    const rec = async () => JSON.parse((await tree())["identity/submissions.json"].toString()), of = (R, i) => R.files.find(f => f.file.startsWith(CN(i) + "_"));
    await openPage(); await takeZip("submissions.zip"); const R = await rec();
    check("H0 two pages for a one-page part, and a page under parts that share none, are held; a photograph no answer uses is passed over, one that an answer uses is held", J(N.map(i => { const f = of(R, i); return f.outcome === "held" ? f.faults.at(-1).step + " " + f.faults.at(-1).code : f.outcome; })) === J(["6c pages", "6b shared", "taken_in", "6b shared", "6a template"]), R.files.map(f => [f.outcome, f.faults]));
    for (const i of [1, 2, 4]) { const c = `[data-held="${R.files.indexOf(of(R, i))}"]`; await p.selectOption(c + " [data-whyin]", "permission"); await p.click(c + ' [data-do="let_in"]'); await idle(); }
    const R2 = await rec(), n = i => of(R2, i).number, T1 = await tree();
    check("H1a let in, nothing is dropped, and no part with a page is said to be unanswered", [1, 2, 4].every(i => of(R2, i).outcome === "let_in" && !(of(R2, i).dropped || []).length && !of(R2, i).unanswered.includes("q03")), [1, 2, 4].map(i => of(R2, i)));
    const own = JSON.parse((T1["grading/exam/pages.json"] || "{}").toString());
    check("H1b which pages are whose is kept in grading by number alone: no name, no student number", own.booklets && Object.keys(own.booklets).length === 4 && !/Testfam|Testgiv|99000000|1201/.test(T1["grading/exam/pages.json"].toString()), own);

    // ---------------------------------------------------------------- what goes to the AI
    await inFolder("GradeLoop_names.html"); await until(() => !document.getElementById("vBlank").classList.contains("hide") && /look/.test(document.getElementById("blankHead").textContent));
    await p.click("#blankGo"); await until(() => /^Checked \d+ of \d+ answers/.test(document.getElementById("localMsg").textContent)); await idle();
    const times = (i, q) => asked.filter(x => x === `${n(i)}/${q}`).length; check("H1c the page over the maximum is checked for names too", times(1, "3") === 2 && times(2, "3") === 1 && times(3, "2") === 2, asked);
    const read = async (qs, again) => { const was = sent.length; await inFolder("GradeLoop_reader.html"); await until(() => document.querySelectorAll("[data-q]").length > 0); await p.fill("#key", "INVENTED-NOT-A-KEY-0000"); await p.fill("#model", "claude-invented-1"); for (const q of qs) await p.check(`[data-q="${q}"]`);
      if (again) await p.evaluate(() => { document.getElementById("again").checked = true; }); await p.waitForTimeout(200); await p.click("#goRead"); await until(() => !document.getElementById("v3").classList.contains("hide")); const g = await p.evaluate(() => [document.getElementById("cUser").textContent, document.getElementById("cWhat").textContent]);
      await p.check("#cOk"); await p.click("#send"); await until(() => !document.getElementById("rDone").classList.contains("hide")); await idle(); return [sent.slice(was), g]; };
    const [s1, g1] = await read([2, 3]), q3 = s1.filter(x => x.text.startsWith("Question: 3 ")), q2 = s1.filter(x => x.text.startsWith("Question: 2 "));
    const says = (x, h, q) => x.text.endsWith(` This page holds ${h}. Read and suggest only for the work marked ${q}.`);
    check("H1d both pages of the one-page part go in one request", q3.filter(x => x.images.length === 3).length === 1 && !/This page holds/.test(q3.find(x => x.images.length === 3).text), q3.map(x => [x.text, x.images.length]));
    check("H2a a page let in under two parts tells the AI which part to read, for that student only", q3.filter(x => says(x, "2 and 3", "3")).length === 1 && q2.filter(x => says(x, "2 and 3", "2")).length === 1 && q3.filter(x => says(x, "1(a), 1(b) and 3", "3")).length === 1 && q3.filter(x => /This page holds/.test(x.text)).length === 2 && q2.filter(x => /This page holds/.test(x.text)).length === 1, s1.map(x => x.text));
    const T2 = await tree(), A3 = JSON.parse(T2["grading/ai/q03.json"].toString()); Object.assign(A3.answers[n(2)], { held: true, held_reason: "a name", cleared: false }); await put("hw99", { "grading/ai/q03.json": J(A3) });
    const [s2, g2] = await read([2], true);
    check("H2b with problem 3 of that student held, the page does not go for problem 2 either; the others go", s2.length === q2.length - 1 && !s2.some(x => /This page holds/.test(x.text)) && /2: 1 answer not sent, because another part on the same page is held back, kept out or graded by people only/.test(g2[1]), [s2.length, q2.length, g2[1]]);
    A3.answers[n(2)] = JSON.parse(T2["grading/ai/q03.json"].toString()).answers[n(2)]; const people = JSON.parse(T2["grading/exam/exam.json"].toString()); people.boxes[3].people_only = true; await put("hw99", { "grading/ai/q03.json": J(A3), "grading/exam/exam.json": J(people) });
    const [s3] = await read([2], true); check("H2c with problem 3 graded by people only, likewise", s3.length === q2.length - 1 && !s3.some(x => /This page holds/.test(x.text)), s3.map(x => x.text));
    await put("hw99", { "grading/exam/exam.json": T2["grading/exam/exam.json"] });

    // ---------------------------------------------------------------- Grade
    await inFolder("GradeLoop_grade.html"); await until(() => shown === 6); await p.click("#toGrade"); const seen = {};
    for (const q of [2, 3]) { await p.click(`[data-grade="${q}"]`); await until(name => document.querySelector("#holdText b") && document.querySelector("#holdText b").textContent === name && document.querySelectorAll("#grid .card").length === 4, F.HEXAM.boxes[q].name); await p.waitForTimeout(900);
      seen[q] = Object.fromEntries(await p.evaluate(() => [...document.querySelectorAll("#grid .card")].map(c => [c.getAttribute("aria-label").replace("Answer of ", ""), [(c.querySelector("[data-gl-shared]") || {}).textContent || "", [...c.querySelectorAll("img")].filter(i => i.naturalWidth > 200).length, [...c.querySelectorAll("[data-piece]")].map(e => (e.querySelector(".muted") || e).textContent)]])));
      if (q === 3) await shot("8_grade_let_in");
      const link = await p.$eval("#gsBack a", a => a.textContent); if (q === 2) check("H4 on an assignment the Grading status goes back to the assignment's board", link === "Back to the assignment's board", link);
      await p.click("#handBack"); await until(() => document.getElementById("v3").classList.contains("hide")); await p.waitForTimeout(300); }
    check("H1e Grade shows both pages of the one-page part, in order", J(seen[3][n(1)]) === J(["", 2, ["Page 1 of 2", "Page 2 of 2"]]), seen[3][n(1)]);
    check("H2d Grade says what else is on the page, for that student only", seen[3][n(2)][0] === "This page also holds 2. Grade only the work marked 3." && seen[2][n(2)][0] === "This page also holds 3. Grade only the work marked 2." && seen[3][n(4)][0] === "This page also holds 1(a) and 1(b). Grade only the work marked 3." && seen[3][n(3)][0] === "" && seen[2][n(1)][0] === "", seen);

    // ---------------------------------------------------------------- an assistant grader's package: a page goes whole, or not at all (R7)
    A3.answers[n(2)] = { ...A3.answers[n(2)], held: true, held_reason: "a name", cleared: false }; await put("hw99", { "grading/ai/q03.json": J(A3), "record/who_grades.json": J({ gradeloop_who_grades: 1, graders: { q00: "", q01: "", q02: "Sam", q03: "", q04: "", q05: "", q06: "" }, assistant_graders_see: "work", chosen_by: "A. Tester99", chosen_at: "2027-01-05T09:00:00Z", saved_by: "A. Tester99", saved_at: "2027-01-05T09:00:00Z", history: [] }) });
    await inFolder("GradeLoop_grade.html"); await until(() => shown === 6); await until(() => document.querySelector("[data-mk]")); await p.click("[data-mk]"); await until(() => /Made|not made|before|first/i.test(document.getElementById("pkMsg").textContent)); await p.waitForTimeout(500);
    { const said = await p.textContent("#pkMsg"), zn = Object.keys(await tree()).find(f => /handoff\/.*\.zip$/.test(f)), z = zn ? await GLI.readZip(new Uint8Array((await tree())[zn])) : {}, crops = Object.keys(z).filter(f => f.startsWith("crops/")), pk = z["package.json"] ? JSON.parse(new TextDecoder().decode(z["package.json"])) : {}, pg = z["exam/pages.json"] ? new TextDecoder().decode(z["exam/pages.json"]) : "";
      check("R7 with problem 3 of one student held, the page it shares with problem 2 is in no package: not under 3, and not under 2; the others' are, and the page says how many it left out and why", !crops.some(f => f.startsWith(`crops/${n(2)}/`)) && [1, 3, 4].every(i => crops.includes(`crops/${n(i)}/q02.png`)) && J((pk.withheld || []).map(w => [w.q, w.ex])) === J([["q02", n(2)]]) && /You grade 1 answer yourself:/.test(said) && /or on the same page as an answer that is/.test(said) && !/Testfam|Testgiv/.test(said + pg + J(pk)), [said, crops, pk]); }

    // ---------------------------------------------------------------- the returned PDF
    { const h = "exam_number,question,score,out_of,comment,grader,time,items,how,ai_differs\n", out = {}; F.HEXAM.boxes.forEach((x, q) => { out[`grading/results/q0${q}.csv`] = h + [1, 2, 3, 4].map(i => `${n(i)},${q},${x.points},${x.points},,A. Tester99,2027-01-06T10:00:00.000Z,a,by_hand,\n`).join(""); }); await put("hw99", out); }
    await p.goto(B + "GradeLoop_return.html" + V()); await p.waitForTimeout(500); await p.evaluate(async () => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle("hw99"); window.showDirectoryPicker = async () => d; }); await p.click("#wsBar [data-choose]"); await until(() => !document.getElementById("make").classList.contains("hide")); await p.waitForTimeout(500);
    await p.click("#make"); await until(() => !document.getElementById("done").classList.contains("hide") || document.getElementById("err").textContent); await p.waitForTimeout(500);
    const T3 = await tree(), texts = async i => p.evaluate(async b64 => { const doc = await GLW.openPdf({ data: Uint8Array.from(atob(b64), c => c.charCodeAt(0)) }), out = []; for (let k = 2; k <= doc.numPages; k++) out.push((await (await doc.getPage(k)).getTextContent()).items.map(x => x.str).filter(s => s.trim()).join(" | ")); await GLW.closePdf(doc); return out; }, T3[Object.keys(T3).find(f => f.startsWith("return/" + SID(i)))].toString("base64"));
    const P = {}; for (const i of [1, 2, 3, 4]) P[i] = await texts(i);
    const starts = (i, want) => P[i].length === want.length && want.every((w, k) => P[i][k].startsWith(w)), score = (i, k, q) => P[i][k].includes(`${q}: ${{ 2: 10, 3: 5 }[q]} / `);
    const rest = ["4, typed answer", "5, picture 1 of 2", "5, picture 2 of 2", "6, typed answer", "6, picture"];
    check("H1f the returned PDF has both pages of the one-page part, in order, the score on the first", starts(1, ["1(a), page", "1(b), page", "2, page", "3, page 1 of 2", "3, page 2 of 2", ...rest]) && score(1, 3, "3") && !/3: 5 \//.test(P[1][4]), P[1]);
    check("H3 no empty page follows the last page handed in, and a part with no page keeps one, with its score", starts(3, ["1(a), page", "1(b), page", "2, page 1 of 2", "2, page 2 of 2", "3, page", ...rest]) && starts(4, ["1(a), page", "1(b), page", "2, page", "3, page", ...rest]) && score(4, 2, "2") && starts(2, ["1(a), page", "1(b), page", "2, page", "3, page", ...rest]), P);
    check("H5 nothing was sent anywhere else, and no page error", !outside.length && !errs.length, [outside, errs]);
  } catch (e) { check("the run", false, e && e.message.slice(0, 300) + (e.stack.match(/check_let_in_pages\.js:\d+/g) || []).join(" ")); }
  finally { await b.close(); srv.close(); await fs.promises.rm(PROF, { recursive: true, force: true, maxRetries: 30, retryDelay: 300 }); }
  const bad = results.filter(x => !x).length; console.log(bad ? `FAIL: ${bad} of ${results.length}` : `PASS: ${results.length} checks`); process.exit(bad ? 1 : 0);
})();
