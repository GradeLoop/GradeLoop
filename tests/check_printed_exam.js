// A printed exam keeps its typeset pages (rulings of the coordinator, 27 December 2026, 23:05 and 23:25).
//
//   node tests/check_printed_exam.js       (Playwright, one worker; GL_CHROME=<path> runs it with that Chrome; about 2 minutes)
//
// Step: 1 Typeset, both routes. The demo exam (synthetic, no student data), once brought in as a prepared folder and once written
// in Author, is typeset and its print file made. Then the typesetter is changed, as a new release may change it (here: one more
// line above each answer box), and the exam is opened and printed again. The rows of the ruled table, on each route:
//   PX1 printed, nothing changed: the saved pages open, and a new print file has the same layout, page codes and boxes
//   PX2 a rubric approved again in Grade after the print file (a new version): the layout stays
//   PX3 the exam changed since: laid out again; Author says what that means for the papers. On the prepared route: Go back to Proof
//   PX4 no print file: laid out, as before
//   PX5 the saved pages missing, or their boxes moved: Typeset stops in the ruled words, and writes nothing
//   PX7 Author, the saved pages gone: Go back to Proof beside the sentence lays the exam out again (E174)
//   PX6 an exam printed before 1.4 (no layout_inputs): opened from its saved pages; its author file changed since: as PX3
// The folders live in the browser's private storage, removed at the end, pass or fail. Serves this folder on
// http://127.0.0.1:8846, GET only; any other address is refused. Ends with PASS or FAIL.
"use strict";
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http");
const { demoPrepared } = require("./intake_demo.js");
const ROOT = path.resolve(__dirname, ".."), PORT = 8846, B = `http://127.0.0.1:${PORT}/`, J = JSON.stringify;
const GONE = "This exam has been printed, but its typeset pages are missing or have changed. Put back the folder's own copy, or go back to Proof and print again.", WARN = "Papers already printed would no longer match a new print.";
let ok = 0, n = 0;
const check = (t, c, d) => { n++; if (c) ok++; console.log((c ? "PASS  " : "FAIL  ") + t + (c || !d ? "" : "  (" + d + ")")); };
(async () => {
  const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm", ".css": "text/css", ".json": "application/json", ".md": "text/markdown", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".ttf": "font/ttf", ".pdf": "application/pdf" };
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split("?")[0]); if (p.endsWith("/")) p += "index.html"; const f = path.join(ROOT, path.normalize(p));
    if (req.method !== "GET" || !f.startsWith(ROOT) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" }); res.end(fs.readFileSync(f)); });
  await new Promise(r => srv.listen(PORT, "127.0.0.1", r));
  const b = await chromium.launch(process.env.GL_CHROME ? { executablePath: process.env.GL_CHROME, args: ["--no-sandbox"] } : {}), errs = [];
  try {
    const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } });
    await ctx.addInitScript(() => { window.__pick = []; window.showDirectoryPicker = async () => { const nm = window.__pick.shift(); if (!nm) throw new DOMException("cancelled", "AbortError"); return (await navigator.storage.getDirectory()).getDirectoryHandle(nm); };
      FileSystemHandle.prototype.queryPermission = async () => "granted"; FileSystemHandle.prototype.requestPermission = async () => "granted"; });
    const p = await ctx.newPage(); p.on("pageerror", e => errs.push(e.message)); p.on("dialog", d => d.accept().catch(() => {}));
    await p.route(u => !u.href.startsWith(B) && !/^blob:/.test(u.href), r => r.abort());
    const until = async (fn, arg, ms = 90000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(fn, arg)) return true; await p.waitForTimeout(150); } return false; };
    const open = rel => p.goto(B + rel + "?noauto=1&v=" + Math.random()).then(() => p.waitForTimeout(1200));
    // a file of a folder: read as base64 (null: none), written, or taken away (null)
    const get = (f, rel) => p.evaluate(async ([f, rel]) => { try { let d = await (await navigator.storage.getDirectory()).getDirectoryHandle(f); const q = rel.split("/"); for (const x of q.slice(0, -1)) d = await d.getDirectoryHandle(x); const u = new Uint8Array(await (await (await d.getFileHandle(q.at(-1))).getFile()).arrayBuffer()); let s = ""; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); } catch (e) { return null; } }, [f, rel]);
    const put = (f, rel, b64) => p.evaluate(async ([f, rel, b64]) => { let d = await (await navigator.storage.getDirectory()).getDirectoryHandle(f, { create: true }); const q = rel.split("/"); for (const x of q.slice(0, -1)) d = await d.getDirectoryHandle(x, { create: true }); if (b64 === null) return d.removeEntry(q.at(-1)); const w = await (await d.getFileHandle(q.at(-1), { create: true })).createWritable(); await w.write(Uint8Array.from(atob(b64), c => c.charCodeAt(0))); await w.close(); }, [f, rel, b64]);
    const text = async (f, rel) => { const x = await get(f, rel); return x === null ? null : Buffer.from(x, "base64").toString("utf8"); }, json = async (f, rel) => JSON.parse(await text(f, rel)), b64 = s => Buffer.from(s).toString("base64");
    const checkin = source => p.evaluate(source => { const c = GLC.blank(); c.persona.name = "A. Tester99"; c.exam.source = source; c.exam.kind = "exam"; if (source === "prepared_folder") { c.exam.solved_by = { who: "me" }; c.exam.drafted_by = { who: "Claude" }; } else { c.exam.figures = true; c.persona.chat_assistants = ["Claude", "Gemini"]; }
      Object.assign(c.exam, { course: "DEMO 101", title: "Demo Final (synthetic)", term: "Fall 2026" }); Object.assign(c.exam.printing, { students: 2, extra_copies: 0 }); c.privacy.level = "custom"; c.privacy.check_questions = false; return GLC.serialize(c, { now: new Date() }); }, source);
    // Typeset opened on the folder; newer: with the changed typesetter. Resolves to the screen it comes to
    const typeset = async (f, newer) => { await open("GradeLoop_print.html");
      await p.evaluate(newer => { window.__laid = 0; const o = GLA.layout, bl = GLA.blocks; GLA.layout = (...a) => { window.__laid++; return o(...a); }; if (newer) GLA.blocks = (...a) => bl(...a).map(x => ({ ...x, html: x.html.replace('<div class="abox', '<p>One more line, from a newer typesetter.</p><div class="abox') })); }, newer);
      await p.evaluate(e => window.__pick.push(e), f); await p.click("#choose");
      const at = () => p.evaluate(() => { const v = i => document.getElementById(i).checkVisibility(); return v("intakeStop") ? "stop" : document.getElementById("aGone") && v("aGone") ? "gone" : v("aApprove") ? "content" : v("v2") && v("toConfirm") ? "page" : ""; });
      let s = ""; for (let i = 0; i < 400 && !(s = await at()); i++) await p.waitForTimeout(150); await p.waitForTimeout(300); return s; };
    const seen = () => p.evaluate(() => ({ laid: window.__laid, stop: document.getElementById("intakeStop").textContent, gone: (document.getElementById("aGone") || {}).textContent, warn: document.getElementById("aPrinted") ? document.getElementById("aPrinted").checkVisibility() && document.getElementById("aPrinted").textContent : null }));
    const make = async f => { if (await p.isVisible("#aApprove")) { await p.fill("#a_by", "A. Tester99"); await p.click("#aGo"); } await until(() => document.getElementById("toConfirm").checkVisibility()); await p.click("#toConfirm"); await until(() => !document.getElementById("v3").classList.contains("hide"));
      for (const id of ["f_title", "f_course", "f_term", "f_code", "f_n"]) await p.click("#" + id); await p.click("#total"); await p.fill("#f_code", "PX99FN"); await p.click("#total"); await p.click("#toProof"); await until(() => !document.getElementById("v4").classList.contains("hide"));
      await p.evaluate(() => { const e = document.getElementById("f_by"); if (!e.readOnly) { e.value = "A. Tester99"; e.dispatchEvent(new Event("input", { bubbles: true })); } }); await p.click("#approve"); await until(() => /Print file ready/.test(document.getElementById("buildTitle").textContent) && !document.body.hasAttribute("data-gl-busy"), null, 180000); await p.waitForTimeout(300); return json(f, "exam/exam.json"); };
    const same = (a, c) => a.layout === c.layout && a.layout_code === c.layout_code && J(a.boxes.map(x => [x.page, x.rect_mm])) === J(c.boxes.map(x => [x.page, x.rect_mm])), saved = async f => [await get(f, "source/exam_pages.pdf"), await get(f, "source/author_boxes.json")];

    for (const route of ["prepared_folder", "author"]) {
      const f = "px99_" + route, R = route === "author" ? "Author" : "prepared folder"; await open("GradeLoop_intake.html"); await put(f, "checkin.json", b64(await checkin(route)));
      if (route === "author") { const D = path.join(ROOT, "demo", "DEMO101_exam"); for (const [to, from] of [["author/exam.pdf", "source/exam_pages.pdf"], ["author/author_input.md", "author/author_input.md"], ["author/figures/Q3.png", "author/figures/Q3.png"]]) await put(f, to, fs.readFileSync(path.join(D, from)).toString("base64"));
        await put(f, "author/figures_checked.json", b64(J({ checked_at: "2026-12-18T00:00:00Z", figures: [{ name: "Q3.png", question: 3, part: null }] }))); }
      else { for (const [k, v] of Object.entries(demoPrepared(ROOT))) await put("px99_folder", k, Buffer.from(v).toString("base64")); for (const s of ["author", "classlist"]) await p.evaluate(async ([f, s]) => (await (await navigator.storage.getDirectory()).getDirectoryHandle(f)).getDirectoryHandle(s, { create: true }), [f, s]);
        await p.evaluate(e => window.__pick.push(e, "px99_folder"), f); await p.click("[data-choose]"); await until(() => document.querySelector('section[data-gl-screen="intake-folder"]:not(.hide)')); await p.click("#folderPick"); await until(() => document.querySelector("#gateList[data-gl-done]") && !document.querySelector("#sGate[data-gl-busy]"));
        await p.click("#gateContinue"); await until(() => document.querySelector('section[data-gl-screen="intake-units"]:not(.hide)')); await p.click("#unitsContinue"); await until(() => document.querySelector('section[data-gl-screen="intake-approve"]:not(.hide)')); await p.click("#intakeApprove"); await until(() => document.querySelector("#certList[data-gl-done]")); }

      await typeset(f, false); const l0 = await seen(), ex0 = await make(f), pages0 = await saved(f);
      check(`PX4 ${R}: with no print file the exam is laid out, with no word on printed papers`, l0.laid === 1 && !l0.warn && !l0.gone && /^[0-9a-f]{64}$/.test(ex0.layout), J([l0, ex0.layout]));

      // PX1: a newer typesetter
      const s1 = await typeset(f, true), l1 = await seen(), ex1 = await make(f), pages1 = await saved(f);
      check(`PX1 ${R}: printed and unchanged, the exam opens on its saved pages with a newer typesetter; a new print file has the same layout, page code and boxes, and the saved pages are byte for byte the same`,
        l1.laid === 0 && !l1.warn && same(ex0, ex1) && J(pages0) === J(pages1), J([s1, l1, ex0.layout.slice(0, 8), ex1.layout.slice(0, 8), pages0[0] === pages1[0]]));

      // PX5: the saved pages gone, then other pages in their place
      const [pdf, bx] = pages1, key = route === "author" ? "gone" : "stop"; await put(f, "source/exam_pages.pdf", null); const s5 = await typeset(f, true), l5 = await seen(), still = await get(f, "source/exam_pages.pdf"); await put(f, "source/exam_pages.pdf", pdf);
      const moved = await p.evaluate(async b => { const d = await PDFLib.PDFDocument.load(Uint8Array.from(atob(b), c => c.charCodeAt(0))); d.getPage(0).translateContent(0, -20); const u = await d.save(); let s = ""; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); }, pdf);
      await put(f, "source/exam_pages.pdf", moved); const s5b = await typeset(f, true), l5b = await seen(); await put(f, "source/exam_pages.pdf", pdf);
      const resaved = await p.evaluate(async b => { const d = await PDFLib.PDFDocument.load(Uint8Array.from(atob(b), c => c.charCodeAt(0))); d.setKeywords(["saved again"]); const u = await d.save(); let s = ""; for (let i = 0; i < u.length; i += 8192) s += String.fromCharCode(...u.subarray(i, i + 8192)); return btoa(s); }, pdf);
      await put(f, "source/exam_pages.pdf", resaved); const s5c = await typeset(f, true), l5c = await seen(); await put(f, "source/exam_pages.pdf", pdf);
      check(`PX5 ${R}: the saved pages missing, or their boxes moved: Typeset stops in the ruled words, lays nothing out and writes no pages; the same pages saved again, with other bytes, open`,
        s5 === key && l5[key] === GONE && l5.laid === 0 && still === null && s5b === key && l5b[key] === GONE && l5b.laid === 0 && !["stop", "gone", ""].includes(s5c) && l5c.laid === 0, J([s5, l5, s5b, l5b, s5c, l5c]));

      // PX6: printed before 1.4
      const old = J({ ...ex1, layout_inputs: undefined }), now = await text(f, "exam/exam.json"); await put(f, "exam/exam.json", b64(old)); const s6 = await typeset(f, true), l6 = await seen();
      check(`PX6 ${R}: an exam printed before 1.4 opens on its saved pages as they are`, l6.laid === 0 && !l6.warn && !["stop", "gone", ""].includes(s6), J([s6, l6]));
      const md = await text(f, "author/author_input.md");
      if (route === "author") { await put(f, "author/author_input.md", b64(md.replace("Find ", "Find carefully "))); const s7 = await typeset(f, true), l7 = await seen(); check("PX6 Author: and its author file changed since: it is laid out again, and the approval says that printed papers would no longer match", l7.laid === 1 && l7.warn === WARN && s7 === "content", J([s7, l7])); }
      await put(f, "exam/exam.json", b64(now)); await put(f, "author/author_input.md", b64(md));

      if (route === "author") {
        // PX7 (E174): the sentence's way out
        let notSaved = null; await put(f, "source/exam_pages.pdf", null); const s8 = await typeset(f, true), b8 = await p.evaluate(() => [...document.querySelectorAll("#aText button")].filter(e => e.checkVisibility()).map(e => e.textContent)), steps0 = await text(f, "record/steps.json");
        if (b8.includes("Go back to Proof")) { await p.evaluate(() => { window.__laid = 0; window.__step = intakeStep; intakeStep = async () => { throw new DOMException("no", "NotAllowedError"); }; }); await p.click("#aBack"); await until(() => document.querySelector("#aText .savefail")); notSaved = await p.evaluate(() => { const r = [document.querySelector("#aText .savefail").textContent, document.getElementById("aBack").checkVisibility(), window.__laid]; intakeStep = window.__step; return r; }); await p.click("#aBack"); await until(() => document.getElementById("aApprove").checkVisibility()); } const l8 = await seen(), st8 = (await json(f, "record/steps.json").catch(() => ({ steps: [] }))).steps.map(x => [x.step, x.by]);
        const s8b = await typeset(f, true), l8b = await seen(), next = await p.evaluate(async f => (await GLW.examStatus(await (await navigator.storage.getDirectory()).getDirectoryHandle(f))).backToProof, f);
        const ex8 = await make(f), st8b = (await json(f, "record/steps.json").catch(() => ({ steps: [] }))).steps.map(x => x.step), s8c = await typeset(f, false), l8c = await seen();
        check("PX7 Author: the saved pages gone: one button, Go back to Proof, stands beside the sentence, and nothing is written before it is pressed; pressed, the exam is laid out again, the step is kept with who, and the content approval says that printed papers would no longer match",
          s8 === "gone" && J(b8) === J(["Go back to Proof"]) && steps0 === null && l8.laid === 1 && !l8.gone && l8.warn === WARN && J(st8) === J([["back_to_proof", "A. Tester99"]]), J([s8, b8, steps0, l8, st8]));
        check("PX7b left before printing and opened again: laid out again, with the same sentence, and the board knows; a new print file ends it, and its pages are the ones kept",
          s8b === "content" && l8b.laid === 1 && l8b.warn === WARN && next === true && !same(ex1, ex8) && J(st8b) === J(["back_to_proof", "print_file"]) && l8c.laid === 0 && !l8c.warn && !l8c.gone, J([s8b, l8b, next, st8b, s8c, l8c]));
        check("PX7c the step that could not be saved: said beside the button, which stays, and nothing is laid out", notSaved && /^Going back to Proof is not saved: GradeLoop could not save to the assessment folder/.test(notSaved[0]) && notSaved[1] === true && notSaved[2] === 0, J(notSaved));
        await p.evaluate(async f => (await (await navigator.storage.getDirectory()).getDirectoryHandle(f)).removeEntry("record", { recursive: true }), f); await put(f, "exam/exam.json", b64(now)); await put(f, "source/exam_pages.pdf", pdf); await put(f, "source/author_boxes.json", bx);
        // PX3 Author: the author file, or a figure, changed since
        const png = await get(f, "author/figures/Q3.png"); await put(f, "author/figures/Q3.png", b64(Buffer.concat([Buffer.from(png, "base64"), Buffer.from("x")]))); const s3f = await typeset(f, true), l3f = await seen(); await put(f, "author/figures/Q3.png", png);
        const s3u = await typeset(f, true), l3u = await seen(); await put(f, "author/author_input.md", b64(md.replace("Find ", "Find carefully "))); const s3 = await typeset(f, true), l3 = await seen(), ex3 = await make(f), s3b = await typeset(f, false), l3b = await seen();
        check("PX3 Author: the author file or a figure changed since the print file: laid out again, and the content approval says that printed papers would no longer match; unchanged again, neither; once printed, the new pages are the ones kept",
          s3f === "content" && l3f.laid === 1 && l3f.warn === WARN && l3u.laid === 0 && !l3u.warn && l3.laid === 1 && l3.warn === WARN && !same(ex1, ex3) && l3b.laid === 0 && !l3b.warn, J([s3f, l3f, s3u, l3u, s3, l3, s3b, l3b]));
      } else {
        // PX2: a rubric approved again in Grade: a new version of the same pages
        const rub = await json(f, "grading/rubric/q00.json"); rub.items[0].text += " (clearer)"; rub.status = "approved"; rub.approved_by = "A. Grader99"; rub.approved_at = "2026-12-20T22:10:00.000Z"; rub.history = [...(rub.history || []), { status: "approved", by: "A. Grader99", at: "2026-12-20T22:10:00.000Z" }]; await put(f, "grading/rubric/q00.json", b64(J(rub)));
        await open("GradeLoop_intake.html"); await p.evaluate(e => window.__pick.push(e), f); await p.click("[data-choose]"); await until(() => document.querySelector('section[data-gl-screen="intake-approve"]:not(.hide)') && document.querySelector("#certList[data-gl-done]")); await p.waitForTimeout(500);
        const v = (await json(f, "record/certifications.json")).runs.at(-1).version, s2 = await typeset(f, true), l2 = await seen(), ex2 = await make(f);
        check("PX2 prepared folder: a rubric approved again after the print file makes version 2, and a new print file still has the same layout, page code and boxes", v === 2 && l2.laid === 0 && same(ex1, ex2) && ex2.exam_record.version === 2, J([v, s2, l2, ex2.layout.slice(0, 8), ex2.exam_record]));
        // PX3: Go back to Proof
        const st = await json(f, "record/steps.json"); st.steps.push({ step: "back_to_proof", at: new Date().toISOString(), by: "A. Tester99", version: 2, result: "from the answer units" }); await put(f, "record/steps.json", b64(J(st)));
        const s3 = await typeset(f, true), l3 = await seen(), ex3 = await make(f), s3b = await typeset(f, false), l3b = await seen();
        check("PX3 prepared folder: after Go back to Proof the exam is laid out again, in the newer form; once printed, the new pages are the ones kept", l3.laid === 1 && !same(ex2, ex3) && l3b.laid === 0, J([s3, l3, s3b, l3b, ex3.layout.slice(0, 8)]));
      }
    }
    check("no page errors", !errs.length, errs.join(" | "));
  } catch (e) { check("the run", false, e && e.stack); }
  finally { try { const p = b.contexts()[0].pages()[0]; await p.goto(B + "help.html"); await p.evaluate(async () => { const o = await navigator.storage.getDirectory(); for (const x of ["px99_prepared_folder", "px99_author", "px99_folder"]) try { await o.removeEntry(x, { recursive: true }); } catch (e) {} }); } catch (e) {} await b.close(); srv.close(); }
  console.log(ok === n ? `PASS (${n} of ${n} checks)` : `FAIL (${n - ok} of ${n} checks failed)`); process.exit(ok === n ? 0 : 1);
})();
