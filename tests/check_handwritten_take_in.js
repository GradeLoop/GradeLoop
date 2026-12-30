// A handwritten assignment's student files, taken in and graded as a person does it (the Submission File 1.0; rulings E187, E193,
// E194, E200; the order of 29 December 2026, 15:22, P4 to P6): the shipped pages Take in student files, Check for names, AI
// assistance and Grade, unchanged. The model on this computer and the AI provider are stand-ins: nothing leaves the test.
//
//   node tests/check_handwritten_take_in.js       (Node 22 or later, Playwright, one worker; GL_SHOTS=<folder> keeps pictures)
//
// An invented class of four (numbers start with 99) and pictures drawn here: no student and no real page. Serves this folder on
// http://127.0.0.1:8879, GET only.
"use strict";
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http");
const F = require("./submissions_fixture.js");
const ROOT = path.resolve(__dirname, ".."), PORT = 8879, B = `http://127.0.0.1:${PORT}/`, V = () => "?noauto=1&v=" + Date.now(), J = JSON.stringify, results = [];
const check = (name, ok, detail) => { results.push(!!ok); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${!ok && detail !== undefined ? "  (" + (typeof detail === "string" ? detail : J(detail)).slice(0, 1500) + ")" : ""}`); };
const N = [1, 2, 3, 4], SID = i => "99000000" + i, CID = i => String(120100 + i), NAME = i => `Testfam${i}, Testgiv${i}`, CN = i => `testfam${i}testgiv${i}`;
const classlist = "student_id,name,section\n" + N.map(i => `${SID(i)},"${NAME(i)}",ENG 99 001 WQ 2027\n`).join("");
const gradebook = "Student,ID,SIS User ID,SIS Login ID,Section,Homework 1 (987)\n    Points Possible,,,,,40\n" + N.map(i => `"${NAME(i)}",${CID(i)},${SID(i)},login99${i},ENG 99 001 WQ 2027,\n`).join("");

(async () => {
  const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm", ".css": "text/css", ".json": "application/json", ".woff2": "font/woff2" };
  const srv = http.createServer((req, res) => { const f = path.join(ROOT, path.normalize(decodeURIComponent(req.url.split("?")[0])));
    if (req.method !== "GET" || !f.startsWith(ROOT) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" }); res.end(fs.readFileSync(f)); });
  await new Promise(r => srv.listen(PORT, "127.0.0.1", r));
  // a browser with a profile folder of its own (as in check_tabs.js): without one, the hidden browser ends when a page keeps a folder handle
  const PROF = fs.mkdtempSync(path.join(require("os").tmpdir(), "gradeloop_handwritten_"));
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
    const both = await draw(["(a)  E = 0 at the origin", "(b)  the two fields cancel"]), one = await draw(["Page one of problem 2"]), two = await draw(["Page two of problem 2"]), three = await draw(["Problem 3: the sketch"]), other = await draw(["another picture"]);
    const jpg = n => /q00|q01/.test(n) ? both : n === "crops/q02_1.jpg" ? one : n === "crops/q02_2.jpg" ? two : n === "crops/q03_1.jpg" ? three : other;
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
    const files = [[`${CN(1)}_${CID(1)}_5001_x.bsz`, F.hand({ jpg })], [`${CN(2)}_${CID(2)}_5002_x.bsz`, F.hand({ jpg, on: [["q00", "q01"]] })],
      [`${CN(3)}_${CID(3)}_5003_x.bsz`, F.hand({ jpg, change: x => { x.crops.q03_1.unit_id = null; } })], [`${CN(4)}_${CID(4)}_5004_x.bsz`, F.hand({ jpg, on: [["q02", "q03"]] })]];
    await put("dl99", { "submissions.zip": F.zip(files.map(([n, x]) => [n, x, { store: true }])) });
    const shot = async nm => { if (process.env.GL_SHOTS) await p.screenshot({ path: path.join(process.env.GL_SHOTS, nm + ".png"), fullPage: true }); };
    const until = (fn, arg, ms = 180000) => p.waitForFunction(fn, arg, { timeout: ms }), idle = async () => { await p.waitForTimeout(100); await until(() => !document.body.hasAttribute("data-gl-busy")); };
    const openPage = async () => { await p.goto(B + "GradeLoop_submissions.html" + V()); await p.evaluate(async () => { await openAssignment(await (await navigator.storage.getDirectory()).getDirectoryHandle("hw99")); }); await p.fill("#by", "A. Tester99"); };
    const takeZip = async name => { await p.evaluate(name => { window.showOpenFilePicker = async () => [await (await (await navigator.storage.getDirectory()).getDirectoryHandle("dl99")).getFileHandle(name)]; }, name); await p.click("#pickZip"); await idle(); };
    const inFolder = (page, call) => p.goto(B + page + V()).then(() => p.waitForTimeout(500)).then(() => p.evaluate(async () => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle("hw99"); window.showDirectoryPicker = async () => d; const who = document.getElementById("grader"); if (who) who.value = "A. Tester99"; if (typeof openFolder === "function") await openFolder(d, "exam"); }));
    const rec = async () => JSON.parse((await tree())["identity/submissions.json"].toString()), of = (R, i) => R.files.find(f => f.file.startsWith(CN(i) + "_"));
    await openPage(); await takeZip("submissions.zip"); const R = await rec();
    check("T1 a full file and one with a single shared page are taken in; a page with no part, and a page under two parts that share none, are held", J(N.map(i => { const f = of(R, i); return f.outcome === "held" ? f.faults.at(-1).step + " " + f.faults.at(-1).code : f.outcome; })) === J(["taken_in", "taken_in", "6 crop", "6b shared"]), [R.files, await p.textContent("#err")]);
    const cards = await p.$$eval("#heldBox [data-held]", x => x.map(c => [c.dataset.code, c.querySelector("p").textContent, ...[...c.querySelectorAll("li")].map(e => e.textContent)]).sort());
    check("T2 each held file says why, and where", J(cards) === J([["crop", "A page in this file has no part, or a part that is not answered by hand:", "crops/q03_1.jpg"], ["shared", "One page is labelled with parts that do not share a page in this assignment:", "2 page_1.jpg", "3 page_1.jpg"]]), cards);
    await shot("4_take_in");
    const k = R.files.indexOf(of(R, 3)), c = `[data-held="${k}"]`; await p.selectOption(c + " [data-whyin]", "permission"); await p.click(c + ' [data-do="let_in"]'); await idle(); const R2 = await rec();
    check("T3 let in, the page with no part is left out of the answers and listed; that problem is unanswered", of(R2, 3).outcome === "let_in" && J(of(R2, 3).dropped) === J([{ entry: "crops/q03_1.jpg" }]) && of(R2, 3).unanswered.includes("q03"), of(R2, 3));
    const labels = await p.evaluate(async n => { let d = await navigator.storage.getDirectory(); for (const q of ["hw99", "grading", "bodies"]) d = await d.getDirectoryHandle(q); const doc = await GLW.openPdf({ data: new Uint8Array(await (await (await d.getFileHandle(n + ".pdf")).getFile()).arrayBuffer()) }), out = [];
      for (let k = 2; k <= doc.numPages; k++) out.push((await (await doc.getPage(k)).getTextContent()).items.map(x => x.str)[0]); await GLW.closePdf(doc); return out; }, of(R2, 1).number);
    check("T4 the answer pages, one for each page a unit may have, each says what it is, those handed in by their own number (E203)", J(labels) === J(["1(a), page", "1(a), page 2 of 2", "1(b), page", "1(b), page 2 of 2", "2, page 1 of 2", "2, page 2 of 2", "2, page 3 of 3", "3, page", "4, typed answer", "5, picture 1 of 2", "5, picture 2 of 2", "6, typed answer", "6, picture"]), labels);

    // ---------------------------------------------------------------- P6: every page is checked for names, and goes to the AI in one request
    named = `${of(R2, 1).number}/2`; await inFolder("GradeLoop_names.html"); await until(() => !document.getElementById("vBlank").classList.contains("hide") && /look/.test(document.getElementById("blankHead").textContent));
    const blank = await p.$$eval("[data-gl-box]", x => x.map(e => e.dataset.glBox).sort()), n = i => of(R2, i).number; await p.click("#blankGo"); await until(() => /^Checked \d+ of \d+ answers/.test(document.getElementById("localMsg").textContent)); await idle();
    check("A1 the parts with no page at all are found blank, and no other", J(blank) === J([`${n(2)}/2`, `${n(2)}/3`, `${n(3)}/3`].sort()), blank);
    const times = q => N.slice(0, 3).map(i => asked.filter(x => x === `${n(i)}/${q}`).length); check("A2 every page handed in is checked for names, and no page that was not", J([times("1(a)"), times("1(b)"), times("2"), times("3")]) === J([[1, 1, 1], [1, 1, 1], [2, 0, 2], [1, 0, 0]]), asked);
    const held = await p.$$eval("[data-clear]", x => x.map(e => e.dataset.clear)); check("A3 a name on the second page alone holds the whole answer", J(held) === J([`2|${n(1)}`]), held);
    const run = async (go, shotAs) => { await inFolder("GradeLoop_reader.html"); await until(() => document.querySelectorAll("[data-q]").length > 0); await p.fill("#key", "INVENTED-NOT-A-KEY-0000"); await p.fill("#model", "claude-invented-1"); for (const q of [0, 1, 2]) await p.check(`[data-q="${q}"]`); await p.waitForTimeout(200); await p.click(go); await until(() => !document.getElementById("v3").classList.contains("hide")); await p.waitForTimeout(400);
      const gate = await p.evaluate(() => [document.getElementById("cUser").textContent, document.getElementById("cWhat").textContent, document.getElementById("cPrompt").textContent]); if (shotAs) await shot(shotAs); await p.check("#cOk"); await p.click("#send"); await until(() => !document.getElementById("rDone").classList.contains("hide")); await idle(); return gate; };
    const g1 = await run("#goRead", "7_send_gate"), rd = sent.filter(x => !x.suggest), at = q => rd.filter(x => x.text.startsWith(`Question: ${q} `));
    const text = f => fs.readFileSync(path.join(ROOT, "prompts", f), "utf8"), SH = q => ` This page holds 1(a) and 1(b). Read and suggest only for the work marked ${q}.`;
    check("A4 the send gate shows the sentence of the shared page, says that every page is sent, and shows the prompt whole, with the rules for pages", g1[0].includes(SH("1(a)")) && /, every page of it/.test(g1[1]) && /no other student's answers; a page that parts share goes whole, with the other parts on it\./.test(g1[1]) && g1[2] === `GradeLoop kind: reading\n${text("read.md")}${text("read_pages.md")}`, g1.slice(0, 2));
    check("A5 a shared page goes whole, once for each of its parts, each request naming its part; the picture is the same", at("1(a)").length === 3 && at("1(b)").length === 3 && ["1(a)", "1(b)"].every(q => at(q).every(x => x.text.endsWith(SH(q)) && x.images.length === 2)) && at("1(a)").every(x => at("1(b)").some(y => y.images[1] === x.images[1])), rd.map(x => [x.text, x.images.length]));
    check("A6 an answer of two pages goes in one request, both pages in order, with no sentence about other parts; the held one does not go", at("2").length === 1 && at("2")[0].images.length === 3 && at("2")[0].images[1] !== at("2")[0].images[2] && at("2")[0].text === "Question: 2 (10 points). The first image is the question as printed; the next 2 images are the pages of the student's answer, in order.", at("2").map(x => [x.text, x.images.length]));
    await run("#goSuggest"); const T9 = await tree(), ai = q => JSON.parse(T9[`grading/ai/q0${q}.json`].toString()).answers, sg = sent.filter(x => x.suggest);
    check("A6b what is sent is the prompt as shown: the exam's own, then the rules for pages", sent.every(x => x.system === `GradeLoop kind: ${x.suggest ? "categorize_suggest" : "reading"}\n${x.suggest ? text("suggest.md") + text("suggest_pages.md") : text("read.md") + text("read_pages.md")}`));
    check("A7 Suggest names the part too, with both pages of problem 2", sg.filter(x => x.text.includes(SH("1(b)").trim())).length === 6 && sg.filter(x => /^Question: 2 /.test(x.text)).every(x => x.images.length === 3) && sg.some(x => /^Question: 2 /.test(x.text)), sg.map(x => [x.text.slice(0, 160), x.images.length]));
    check("A8 where the AI says it cannot tell which work is this part's, the answer is marked for review with the reason; the other part is not", [1, 2, 3].every(i => ai(1)[n(i)].needs_review && ai(1)[n(i)].review_reasons.includes("it is not clear which work on the page is this part's") && !ai(0)[n(i)].needs_review), [ai(0), ai(1)]);

    // one part of a shared page kept out: the page does not go for the other part either. Student 1's 1(b) is kept out, student 2's is held
    const J1 = JSON.parse((await tree())["grading/ai/q01.json"].toString()); J1.answers[n(1)].kept_out = true; Object.assign(J1.answers[n(2)], { held: true, held_reason: "a name" }); await put("hw99", { "grading/ai/q01.json": J(J1) }); const was = sent.length;
    await inFolder("GradeLoop_reader.html"); await until(() => document.querySelectorAll("[data-q]").length > 0); await p.fill("#key", "INVENTED-NOT-A-KEY-0000"); await p.fill("#model", "claude-invented-1"); await p.check('[data-q="0"]'); await p.evaluate(() => { document.getElementById("again").checked = true; }); await p.click("#goRead"); await until(() => !document.getElementById("v3").classList.contains("hide"));
    const g3 = await p.textContent("#cWhat"); await p.check("#cOk"); await p.click("#send"); await until(() => !document.getElementById("rDone").classList.contains("hide")); await idle();
    check("A9 with 1(b) kept out for one student and held for another, 1(a) of those two is not sent, and the page says so before Send", sent.length === was + 1 && /1\(a\): 1 answer\./.test(g3) && /1\(a\): 2 answers not sent, because another part on the same page is held back, kept out or graded by people only/.test(g3), [sent.length - was, g3]);

    await inFolder("GradeLoop_grade.html"); await until(() => shown === 6); await p.click("#toGrade"); const inn = R2.files.filter(f => /^(taken_in|let_in)$/.test(f.outcome)).map(f => f.number).sort(), first = of(R2, 1).number, seen = [];
    for (const q of [1, 2, 3, 4]) { await p.click(`[data-grade="${q}"]`); await until(([n, name]) => document.querySelector("#holdText b") && document.querySelector("#holdText b").textContent === name && document.querySelectorAll("#grid .card").length === n, [inn.length, F.HEXAM.boxes[q].name]); await p.waitForTimeout(900);
      seen.push(await p.evaluate(n => { const c = [...document.querySelectorAll("#grid .card")].find(x => x.getAttribute("aria-label") === "Answer of " + n), s = c.querySelector("[data-gl-shared]"); return [s ? s.textContent : "", [...c.querySelectorAll("img")].filter(i => i.naturalWidth > 200).length, [...c.querySelectorAll("[data-piece]")].map(e => e.querySelector(".muted") ? e.querySelector(".muted").textContent : e.textContent.slice(0, 24))]; }, first));
      if (q < 3) await shot(q === 1 ? "5_grade_shared_page" : "6_grade_three_pages"); await p.click("#handBack"); await until(() => document.getElementById("v3").classList.contains("hide")); await p.waitForTimeout(300); }
    check("G1 1(b) shows the whole shared page and says what else is on it", seen[0][0] === "This page also holds 1(a). Grade only the work marked 1(b)." && seen[0][1] === 1 && J(seen[0][2]) === J(["Page 1 of 2", "Page 2 of 2: no page here"]), seen[0]);
    check("G2 problem 2 shows both its pages, each named, and that the third was not handed in; no shared line", seen[1][0] === "" && seen[1][1] === 2 && J(seen[1][2]) === J(["Page 1 of 3", "Page 2 of 3", "Page 3 of 3: no page here"]), seen[1]);
    check("G3 an answer of one page has no page name; the typed answer is as before", J(seen[2].slice(0, 2)) === J(["", 1]) && !seen[2][2].length && /^Typed answer/.test(seen[3][2][0]), seen.slice(2));
    check("G4 nothing was sent anywhere, and no page error", !outside.length && !errs.length, [outside, errs]);
  } catch (e) { check("the run", false, e && e.message.slice(0, 300) + (e.stack.match(/check_submissions_page\.js:\d+/g) || []).join(" ")); }
  finally { await b.close(); srv.close(); await fs.promises.rm(PROF, { recursive: true, force: true, maxRetries: 30, retryDelay: 300 }); }
  const bad = results.filter(x => !x).length; console.log(bad ? `FAIL: ${bad} of ${results.length}` : `PASS: ${results.length} checks`); process.exit(bad ? 1 : 0);
})();
