// A photo the student kept although the GradeLoop Student Submission app could not read the page (E236): it is the whole photo, not the writing
// area, so it never goes to an AI provider, to read or to suggest (E237). The instructor grades it from the photo, and no assistant grader gets it; every other answer goes as before.
// The shipped pages, unchanged, from Take in student files to Grade; the AI is a stand-in.
//
//   node tests/check_kept_photo.js       (Node 22 or later, Playwright, one worker; GL_SHOTS=<folder> keeps pictures)
//
// An invented class of five (numbers start with 99) and pictures drawn here: no student and no real page. Serves this folder on
// http://127.0.0.1:8893, GET only.
"use strict";
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http");
const F = require("./submissions_fixture.js"), GLI = require("../gl_intake.js");
const ROOT = path.resolve(__dirname, ".."), PORT = 8893, B = `http://127.0.0.1:${PORT}/`, V = () => "?noauto=1&v=" + Date.now(), J = JSON.stringify, results = [];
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
  const PROF = fs.mkdtempSync(path.join(require("os").tmpdir(), "gradeloop_kept_"));
  const b = await chromium.launchPersistentContext(PROF, { headless: true, viewport: { width: 1400, height: 900 }, ...(process.env.GL_CHROME ? { executablePath: process.env.GL_CHROME, args: ["--no-sandbox"] } : {}) });
  try {
    const p = await b.newPage(), errs = [], outside = [], asked = [], sent = [];  p.setDefaultTimeout(120000); p.on("pageerror", e => errs.push(e.message));
    await p.route(u => !u.href.startsWith(B) && !/^(blob|data):/.test(u.href), async r => { const u = r.request().url(), json = o => r.fulfill({ contentType: "application/json", body: J(o) });
      if (u === "http://127.0.0.1:11434/api/tags") return json({ models: [{ name: "qwen2.5vl:7b", digest: "5ced39dfa4bac325dc183dd1e4febaa1c46b3ea28bce48896c8e69c1e79611cc" }] });
      if (u === "http://127.0.0.1:11434/api/chat") { const box = await p.evaluate(() => document.getElementById("namesProgress").getAttribute("data-gl-checking")); asked.push(box);      // the second page of problem 2 of the first student holds a name
        return json({ done_reason: "stop", message: { content: J({ handwriting: "working", names: [], numbers: [], emails: [] }) } }); }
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
    // 1: the second page of problem 2 is kept, as the app writes it. 2: the page 1(a) and 1(b) share is kept. 3: the app's word alone
    // (the page says it was read). 4: a page the app could not place, without the word. 5: nothing kept
    const KEPT = { registration: "failed", template: "GBGEN2", layout_id: "0019F273", kept_by_student: true }, zipOf = (i, change) => [`${CN(i)}_${CID(i)}_500${i}_x.bsz`, F.hand({ jpg, ...(change ? { change } : {}) })];
    const files = [zipOf(1, x => { Object.assign(x.pages[2], KEPT); x.crops.q02_2.crop_source = "direct_capture"; }), zipOf(2, x => { Object.assign(x.pages[0], KEPT); }), zipOf(3, x => { x.pages[3].kept_by_student = true; }), zipOf(4, x => { x.pages[3].registration = "failed"; }), zipOf(5)];
    await put("dl99", { "submissions.zip": F.zip(files.map(([n, x]) => [n, x, { store: true }])) });
    const shot = async nm => { if (process.env.GL_SHOTS) await p.screenshot({ path: path.join(process.env.GL_SHOTS, nm + ".png"), fullPage: true }); };
    const until = (fn, arg, ms = 180000) => p.waitForFunction(fn, arg, { timeout: ms }), idle = async () => { await p.waitForTimeout(100); await until(() => !document.body.hasAttribute("data-gl-busy")); };
    const openPage = async () => { await p.goto(B + "GradeLoop_submissions.html" + V()); await p.evaluate(async () => { await openAssignment(await (await navigator.storage.getDirectory()).getDirectoryHandle("hw99")); }); await p.fill("#by", "A. Tester99"); };
    const takeZip = async name => { await p.evaluate(name => { window.showOpenFilePicker = async () => [await (await (await navigator.storage.getDirectory()).getDirectoryHandle("dl99")).getFileHandle(name)]; }, name); await p.click("#pickZip"); await idle(); };
    const inFolder = (page, call) => p.goto(B + page + V()).then(() => p.waitForTimeout(500)).then(() => p.evaluate(async () => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle("hw99"); window.showDirectoryPicker = async () => d; const who = document.getElementById("grader"); if (who) who.value = "A. Tester99"; if (typeof openFolder === "function") await openFolder(d, "exam"); }));
    const rec = async () => JSON.parse((await tree())["identity/submissions.json"].toString()), of = (R, i) => R.files.find(f => f.file.startsWith(CN(i) + "_"));
    await openPage(); await takeZip("submissions.zip"); const R = await rec(), n = i => of(R, i).number, T1 = await tree();
    check("K1 every file is taken in, with nothing held and nothing for the instructor to decide", N.every(i => of(R, i).outcome === "taken_in" && !of(R, i).faults.length), R.files.map(f => [f.outcome, f.faults]));
    const own = JSON.parse(T1["grading/exam/pages.json"].toString()).booklets, photo = i => Object.keys(own[n(i)]).filter(u => own[n(i)][u].photo).join();
    check("K2 the answers with a kept photo are marked, and no other; by number alone", J(N.map(photo)) === J(["q02", "q00,q01", "q03", "q03", ""]) && !/Testfam|Testgiv|99000000|1201/.test(J(own)), N.map(photo));

    // ---------------------------------------------------------------- what goes to the AI
    await inFolder("GradeLoop_names.html"); await until(() => !document.getElementById("vBlank").classList.contains("hide") && /look/.test(document.getElementById("blankHead").textContent));
    await p.click("#blankGo"); await until(() => /^Checked \d+ of \d+ answers/.test(document.getElementById("localMsg").textContent)); await idle();
    check("K3 a kept photo is still checked for names on this computer, before an assistant grader sees it", asked.filter(x => x === `${n(1)}/2`).length === 2, asked);
    // the instructor says on Check for names that the kept photo shows no name: it stays here all the same
    { const A = JSON.parse((await tree())["grading/ai/q02.json"].toString()); Object.assign(A.answers[n(1)], { held: false, held_reason: "a name", cleared: true }); await put("hw99", { "grading/ai/q02.json": J(A) }); }
    const run = async (btn, qs) => { const was = sent.length, logs = new Set(Object.keys(await tree()).filter(f => /ai\/log\//.test(f))); await inFolder("GradeLoop_reader.html"); await until(() => document.querySelectorAll("[data-q]").length > 0); await p.fill("#key", "INVENTED-NOT-A-KEY-0000"); await p.fill("#model", "claude-invented-1"); for (const q of qs) await p.check(`[data-q="${q}"]`);
      await p.waitForTimeout(200); await p.click(btn); await until(() => !document.getElementById("v3").classList.contains("hide")); const what = await p.evaluate(() => document.getElementById("cWhat").textContent); await shot("kept_" + btn.slice(1));
      await p.check("#cOk"); await p.click("#send"); await until(() => !document.getElementById("rDone").classList.contains("hide")); await idle();
      const lines = Object.entries(await tree()).filter(([f]) => /ai\/log\//.test(f) && !logs.has(f)).flatMap(([, x]) => x.toString().trim().split("\n").map(l => JSON.parse(l)));
      return { sent: sent.slice(was), what, head: lines.find(l => l.type === "run"), pairs: [...new Set(lines.filter(l => l.exam_number).map(l => `${l.question}/${l.exam_number}`))].sort() }; };
    const stays = { "1(a)": [2], "1(b)": [2], "2": [1], "3": [3, 4] }, due = Object.entries(stays).flatMap(([q, out]) => N.filter(i => !out.includes(i)).map(i => `${q}/${n(i)}`)).sort();
    const rd = await run("#goRead", [0, 1, 2, 3]);
    check("K4 Read: nothing is sent for an answer with a kept photo, also when the instructor cleared it on Check for names, and every other answer is sent", J(rd.pairs) === J(due) && rd.sent.length === due.length, [rd.pairs, due, rd.sent.length]);
    check("K5 before sending, the page says which answers stay and why; the run's record counts them", /2: 1 answer not sent, because the student kept a photo the app could not read/.test(rd.what) && /3: 2 answers not sent/.test(rd.what) && rd.what.includes(`a photo the app could not read: 2, assignment ${n(1)}`) && rd.head.kept_photos === 5, [rd.what, rd.head]);
    const sg = await run("#goSuggest", [0, 1, 2, 3]);
    check("K6 Suggest: the same, and a kept photo is not called an answer still to be read", J(sg.pairs) === J(due) && sg.sent.every(x => x.suggest) && sg.sent.length === 2 * due.length && !/not read yet/.test(sg.what), [sg.pairs, sg.sent.length, sg.what]);
    await inFolder("GradeLoop_reader.html"); await until(() => document.querySelectorAll("[data-q]").length > 0);
    const done = await p.$$eval("#qrows tr", t => t.slice(0, 4).map(r => r.lastElementChild.textContent)), board = await p.evaluate(async () => { const S = await GLW.examStatus(await (await navigator.storage.getDirectory()).getDirectoryHandle("hw99")); return S.items.find(x => x.id === "reader").sub.slice(0, 4).map(x => [x.done, x.detail]); });
    check("K7 the handwritten questions are done, here and on the board: nobody is asked to read what may not be sent", done.every(t => /^Done/.test(t)) && board.every(x => x[0] && !/[^0-9](\d)\/(?!\1)/.test(" " + x[1])), [done, board]);
    { const T = await tree(), A = JSON.parse(T["grading/ai/q02.json"].toString()).answers; check("K8 no reading and no suggestion stands beside a kept photo", !(A[n(1)] || {}).reading && !(A[n(1)] || {}).met && !!A[n(2)].reading, A); }

    // ---------------------------------------------------------------- Grade
    await inFolder("GradeLoop_grade.html"); await until(() => shown === 6); await p.click("#toGrade"); await p.click('[data-grade="2"]'); await until(() => document.querySelectorAll("#grid .card").length === 5); await p.waitForTimeout(900);
    const cards = Object.fromEntries(await p.evaluate(() => [...document.querySelectorAll("#grid .card")].map(c => [c.getAttribute("aria-label").replace("Answer of ", ""), [[...c.querySelectorAll("img")].filter(i => i.naturalWidth > 200).length, c.querySelectorAll("button, input").length > 0]]))); await shot("kept_grade");
    check("K9 Grade shows the kept photo as it shows every page, and the answer can be graded", cards[n(1)][0] === 2 && cards[n(1)][1] && J(cards[n(1)]) === J(cards[n(5)]), cards);
    await p.click("#handBack"); await until(() => document.getElementById("v3").classList.contains("hide"));
    // ---------------------------------------------------------------- an assistant grader's package
    await put("hw99", { "record/who_grades.json": J({ gradeloop_who_grades: 1, graders: { q00: "", q01: "", q02: "Sam", q03: "", q04: "", q05: "", q06: "" }, assistant_graders_see: "work", chosen_by: "A. Tester99", chosen_at: "2027-01-05T09:00:00Z", saved_by: "A. Tester99", saved_at: "2027-01-05T09:00:00Z", history: [] }) });
    await inFolder("GradeLoop_grade.html"); await until(() => shown === 6); await until(() => document.querySelector("[data-mk]")); await p.click("[data-mk]"); await until(() => /Made|not made|before|first/i.test(document.getElementById("pkMsg").textContent)); await p.waitForTimeout(500);
    { const said = await p.textContent("#pkMsg"), T = await tree(), zn = Object.keys(T).find(f => /handoff\/.*\.zip$/.test(f)), z = zn ? await GLI.readZip(new Uint8Array(T[zn])) : {}, crops = Object.keys(z).filter(f => f.startsWith("crops/")), pk = z["package.json"] ? JSON.parse(new TextDecoder().decode(z["package.json"])) : {};
      check("K11 an assistant grader gets no kept photo; the instructor grades it, and the page says so; the others are in the package", !crops.some(f => f.startsWith(`crops/${n(1)}/`)) && [2, 3, 4, 5].every(i => crops.includes(`crops/${n(i)}/q02.png`)) && J((pk.withheld || []).map(w => [w.q, w.ex])) === J([["q02", n(1)]]) && /You grade 1 answer yourself:/.test(said) && /a photo the student kept/.test(said), [said, crops, pk.withheld]); }
    // ---------------------------------------------------------------- a class taken in before 1.6.1: nothing in the folder says which photo was kept
    const before = async () => { const T = await tree(), own = JSON.parse(T["grading/exam/pages.json"].toString()), R0 = JSON.parse(T["identity/submissions.json"].toString()), bare = o => Object.values(o).forEach(u => { delete u.photo; }); delete own.photos; Object.values(own.booklets).forEach(bare);
      for (const f of R0.files) { delete f.photos; if (f.pages) bare(f.pages); for (const x of (f.stated || {}).pages || []) delete x.kept_by_student; } const t = J(own);
      const ai = Object.fromEntries(["q00", "q01", "q02", "q03"].map(q => { const A = JSON.parse(T[`grading/ai/${q}.json`].toString()); for (const a of Object.values(A.answers)) { delete a.reading; delete a.met; } return [`grading/ai/${q}.json`, J(A)]; }));
      await put("hw99", { "grading/exam/pages.json": t, "output/pages.json": t, "identity/submissions.json": J(R0), ...ai }); };
    const marked = async () => { const o = JSON.parse((await tree())["grading/exam/pages.json"].toString()); return o.photos === 1 && J(N.map(i => Object.keys(o.booklets[n(i)]).filter(u => o.booklets[n(i)][u].photo).join())) === J(["q02", "q00,q01", "q03", "q03", ""]); };
    await before(); { const r = await run("#goRead", [0, 1, 2, 3]), s = await run("#goSuggest", [0, 1, 2, 3]);
      check("K12 a class taken in before 1.6.1, and not taken in again: AI assistance reads it in the students' own files, and sends no kept photo, to read or to suggest", J(r.pairs) === J(due) && J(s.pairs) === J(due) && r.sent.length === due.length && s.sent.length === 2 * due.length && await marked(), [r.pairs, s.pairs, due]); }
    await before(); await inFolder("GradeLoop_grade.html"); await until(() => shown === 6); await until(() => document.querySelector("[data-mk]")); await p.click("[data-mk]"); await until(() => /Made|not made|before|first/i.test(document.getElementById("pkMsg").textContent)); await p.waitForTimeout(500);
    { const T = await tree(), made = JSON.parse(T["handoff/packages.json"].toString()).at(-1), z = await GLI.readZip(new Uint8Array(T["handoff/" + made.file])); check("K13 the same class: no kept photo in an assistant grader's package", J(made.withheld.map(w => [w.q, w.ex])) === J([["q02", n(1)]]) && !Object.keys(z).some(f => f.startsWith(`crops/${n(1)}/`)) && Object.keys(z).some(f => f === `crops/${n(5)}/q02.png`), made); }
    await before(); await openPage(); await takeZip("submissions.zip"); check("K14 the same files taken in again: the mark is made, and nothing is taken in twice", await marked() && (await rec()).files.length === 5, [await rec()]);
    { await before(); const R0 = await rec(), T = await tree(), at = "submissions/" + R0.files.find(f => f.number === n(5)).saved; await put("hw99", { [at]: "not a zip" }); const r = await run("#goRead", [2]); check("K15 a student's file that can no longer be read: nobody can say, so that student's handwritten answers stay", J(r.pairs) === J([2, 3, 4].map(i => `2/${n(i)}`).sort()), r.pairs); await put("hw99", { [at]: T[at] }); }
    { await before(); const was = sent.length; await p.goto(B + "GradeLoop_reader.html" + V()); await p.waitForTimeout(500); await p.evaluate(async () => { await openFolder(await (await (await navigator.storage.getDirectory()).getDirectoryHandle("hw99")).getDirectoryHandle("grading"), "grading"); });
      const e = await p.textContent("#err1"); check("K16 the grading folder opened by itself, where the students' files are not: AI assistance does not open it, and says what to choose", /Choose its assessment folder/.test(e) && sent.length === was && !(await p.$("[data-q]")), e); }
    // files that are held, and that the instructor lets in: the photo is no better known for that
    { const U = require("../gl_submissions.js"), ASG = U.assignmentOf(F.HEXAM, F.HRECORD, F.PUBLISHED), of4 = async change => { const blob = new Blob([F.hand({ change })]), r = await U.checkFile({ name: "x.bsz", size: blob.size, blob: async () => blob }, ASG, { letIn: ["template"], image: async () => {} }); return [r.held, (r.photo || []).join(), (await U.photoUnits(blob)).join()]; };
      const gone = await of4(x => { x.pages = x.pages.filter(s => s.file !== "page_4.jpg"); }), unread = await of4(x => { Object.assign(x.pages[3], { registration: "failed", template: null, layout_id: null }); }), direct = await of4(x => { x.crops.q03_1.crop_source = "direct_capture"; }), plain = await of4(() => {});
      check("K18 let in by the instructor: a picture whose page the file no longer has, a page the app could not place, and a picture the app says it did not cut are kept photos too", J([gone, unread, direct, plain]) === J([[null, "q03", "q03"], [null, "q03", "q03"], [null, "q03", "q03"], [null, "", ""]]), [gone, unread, direct, plain]); }
    { const E = JSON.parse((await tree())["grading/exam/exam.json"].toString()); E.boxes.forEach(x => { x.pieces = x.pieces.filter(y => y.kind !== "page"); }); await put("typed99", { "pages.json": J({ gradeloop_pages: 1, booklets: { 101: { q04: { at: [1] } } } }), "exam.json": J(E) });
      check("K17 an assignment with no part written by hand has no such photo: its grading folder opens as before", await p.evaluate(async () => { await GLW.loadPages(await (await navigator.storage.getDirectory()).getDirectoryHandle("typed99")); return !GLW.photosUnknown(); })); }
    check("K10 nothing was sent anywhere else, and no page error", !outside.length && !errs.length, [outside, errs]);
  } catch (e) { check("the run", false, e && e.message.slice(0, 300) + (e.stack.match(/check_kept_photo\.js:\d+/g) || []).join(" ")); }
  finally { await b.close(); srv.close(); await fs.promises.rm(PROF, { recursive: true, force: true, maxRetries: 30, retryDelay: 300 }); }
  const bad = results.filter(x => !x).length; console.log(bad ? `FAIL: ${bad} of ${results.length}` : `PASS: ${results.length} checks`); process.exit(bad ? 1 : 0);
})();
