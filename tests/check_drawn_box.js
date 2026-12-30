// A box with a drawing inside may go to the AI unless the instructor ticks people only (rulings register A1 and A2, as
// clarified by André Knoesen on 18 December 2026; the coordinator's D1 to D6). The mark is per answer box, not per question.
//
//   node tests/check_drawn_box.js         (Playwright, as check_layout.js; GL_CHROME=<path> runs it with that Chrome)
//
// Fixtures, in the browser's private storage, removed at the end, pass or fail: an invented check-in and the demo exam's
// pages with a circle drawn inside the answer box of 2(a) (a stand-in for a printed Smith chart). Question 2 has two boxes,
// 2(a) and 2(b). Driven with the mouse: Choose the assessment folder, Continue on each screen, the people-only tick, Make the
// proof, Approve.
//   D1 Confirm shows 2(a) with the same people-only tick as every box, unticked, noted "(drawing inside)".
//   D2 Approved unticked: exam.json has 2(a) AI-allowed (people_only false), and the record marks no page hand graded.
//   D4 Ticked: exam.json has 2(a) people only and 2(b) AI-allowed; AI assistance shows 2(a) "Graded by people only",
//      offers 2(b), and its plan sends 2(b) and never 2(a). The question's grade adds both boxes (Grade and Return).
// Serves this folder on http://127.0.0.1:8808, GET only.
"use strict";
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http");
const ROOT = path.resolve(__dirname, ".."), PORT = 8808, B = `http://127.0.0.1:${PORT}/`;
const results = [];
function check(name, ok, detail) { results.push({ ok: !!ok }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${!ok && detail ? "  (" + detail + ")" : ""}`); }
const CASE = "db99_exam";
(async () => {
  const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".pdf": "application/pdf", ".md": "text/plain", ".png": "image/png" };
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split("?")[0]); if (p.endsWith("/")) p += "index.html";
    const f = path.join(ROOT, path.normalize(p));
    if (req.method !== "GET" || !f.startsWith(ROOT) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" }); res.end(fs.readFileSync(f));
  });
  await new Promise(r => srv.listen(PORT, "127.0.0.1", r));
  const b = await chromium.launch({ ...(process.env.GL_CHROME ? { executablePath: process.env.GL_CHROME, args: ["--no-sandbox"] } : {}) });
  let p = null;
  try {
    p = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage();
    const errs = []; p.on("pageerror", e => errs.push(e.message));
    await p.route(u => !u.href.startsWith(B), r => r.abort());
    const until = async (fn, arg, ms = 45000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(fn, arg)) return true; await p.waitForTimeout(150); } return false; };
    const hidden = id => p.evaluate(id => document.getElementById(id).classList.contains("hide"), id);
    const fresh = async () => {
      await p.goto(B + "GradeLoop_print.html?noauto=1"); await p.waitForTimeout(1200);
      await p.evaluate(name => { window.showDirectoryPicker = async () => (await navigator.storage.getDirectory()).getDirectoryHandle(name); }, CASE);
    };
    // the fixture: the demo's pages, a circle drawn inside 2(a)'s box (graded in Gradescope here, so no solutions gate)
    await fresh();
    await p.evaluate(async name => {
      await LOADED; const o = await navigator.storage.getDirectory(); try { await o.removeEntry(name, { recursive: true }); } catch (e) {}
      const d = await o.getDirectoryHandle(name, { create: true });
      const put = async (dir, n, data) => { const w = await (await dir.getFileHandle(n, { create: true })).createWritable(); await w.write(data); await w.close(); };
      const c = GLC.blank(); c.exam.course = "DEMO 101"; c.exam.title = "Final Exam"; c.exam.term = "Winter 2027"; c.persona.chat_assistants = ["Claude", "Gemini"]; c.grading.grade_in = "gradescope";
      await put(d, "checkin.json", JSON.stringify(c));
      const ex = JSON.parse(await (await fetch("demo/DEMO101_exam/exam/exam.json")).text()), box = ex.boxes.find(x => x.name === "2(a)");
      const doc = await PDFLib.PDFDocument.load(await (await fetch("demo/DEMO101_exam/source/exam_pages.pdf")).arrayBuffer());
      const pg = doc.getPage(box.page - 3), H = pg.getHeight(), mm = 72 / 25.4, [x0, y0, x1, y1] = box.rect_mm;
      pg.drawCircle({ x: (x0 + x1) / 2 * mm, y: H - (y0 + y1) / 2 * mm, size: Math.min(x1 - x0, y1 - y0) / 4 * mm, borderWidth: 0.8, borderColor: PDFLib.rgb(0, 0, 0) });
      await put(await d.getDirectoryHandle("source", { create: true }), "exam_pages.pdf", await doc.save());
      return true; }, CASE);
    const signOff = () => p.evaluate(async () => {
      const cur = await currentQuestions(), qs = cur.questions, prints = await QC.fingerprints(qs, shaText);
      const rules = qs.map(q => q.noText ? { flag: "none", reasons: [], rules: [] } : QC.checkQuestion(q.text)), decisions = {};
      qs.forEach((q, i) => { if (q.noText || rules[i].flag !== "none") decisions[q.item] = QC.DECISIONS.confirmed; });
      const rec = QC.record({ source: cur.source, questions: qs, prints, rulesFlags: rules, reply: "@@END (test reply)", parsed: { rows: qs.map(() => ({ flag: "none", reason: "" })) }, decisions, by: "Dr. Test99", at: new Date().toISOString() });
      await putFile(await root.getDirectoryHandle("exam", { create: true }), "question_check.json", JSON.stringify(rec)); return true; });
    // Choose the folder, through the questions check and the page check, to Confirm
    const toConfirm = async () => {
      await p.click("#choose");
      await until(() => !document.getElementById("vQ").classList.contains("hide") || !document.getElementById("v2").classList.contains("hide"));
      if (!(await hidden("vQ"))) { await signOff(); await p.evaluate(() => { document.getElementById("qOther").open = true; }); await p.click("#qAgain");
        await until(() => document.getElementById("qProof").getAttribute("aria-disabled") !== "true"); await p.click("#qProof"); }
      await until(() => !document.getElementById("v2").classList.contains("hide"));
      await p.click("#toConfirm"); await until(() => !document.getElementById("v3").classList.contains("hide"));
      // the demo's pages have no text layer: the boxes are named here, as an instructor types them (question 2: two boxes)
      for (const [j, n] of [[0, "Q1"], [1, "2(a)"], [2, "2(b)"], [3, "Q3"], [4, "Q4"]]) await p.fill(`#rows input[data-f="name"][data-j="${j}"]`, n);
    };
    const rowOf = name => p.evaluate(name => { const j = boxes.findIndex(x => x.name === name); const inp = document.querySelector(`#rows input[data-f="people"][data-j="${j}"]`);
      return { j, drawn: !!(boxes[j] && boxes[j].drawn), tick: !!inp, checked: !!(inp && inp.checked), note: inp ? inp.closest("td").textContent.trim() : document.querySelectorAll("#rows tr")[j].textContent }; }, name);
    // the fields, the proof and the approval, by the mouse
    const approve = async () => {
      for (const [id, v] of [["f_title", "Final Exam"], ["f_course", "DEMO 101"], ["f_term", "WQ 2027"], ["f_code", "DB99FN"], ["f_n", "3"]]) { await p.fill("#" + id, v); await p.click("#" + id); }
      await p.click("#total");
      await p.click("#toProof"); await until(() => !document.getElementById("v4").classList.contains("hide"), null, 90000);
      await p.evaluate(([i, v]) => { const e = document.getElementById(i); if (!e.readOnly) { e.value = v; e.dispatchEvent(new Event("input", { bubbles: true })); } }, ["f_by", "Dr. Test99"]); await p.evaluate(() => { window.__t0 = Date.now(); }); await p.click("#approve");
      // the print file is built after the screen shows; done once approval.json (written last) is in exam\
      return until(async name => { try { const e = await (await (await navigator.storage.getDirectory()).getDirectoryHandle(name)).getDirectoryHandle("exam");
        const f = await (await e.getFileHandle("approval.json")).getFile(); return f.lastModified >= window.__t0; } catch (x) { return false; } }, CASE, 150000);
    };
    const examJson = () => p.evaluate(async name => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle(name);
      const ex = JSON.parse(await (await (await (await d.getDirectoryHandle("exam")).getFileHandle("exam.json")).getFile()).text());
      let rec = null; try { for await (const [n, h] of (await d.getDirectoryHandle("exam")).entries()) if (n === "DB99FN.json") rec = JSON.parse(await (await h.getFile()).text()); } catch (e) {}   // the exam record, exam\<code>.json
      return { boxes: ex.boxes.map(x => ({ name: x.name, people_only: x.people_only, drawn: x.drawn })), hand: rec && rec.pages ? rec.pages.filter(x => x.hand_graded).map(x => x.page) : null }; }, CASE);

    // ---------------------------------------------------------------- D1, D2: unticked by default, AI-allowed
    await toConfirm();
    const a1 = await rowOf("2(a)"), b1 = await rowOf("2(b)");
    check("D1 Confirm: the box with a drawing inside has the same people-only tick as every box, unticked, with the note (drawing inside)",
      a1.drawn && a1.tick && !a1.checked && /people only/.test(a1.note) && /\(drawing inside\)/.test(a1.note) && b1.tick && !b1.drawn, JSON.stringify([a1, b1]));
    const okA = await approve(), e1 = await examJson();
    const ea = e1.boxes.find(x => x.name === "2(a)");
    check("D2 approved unticked: exam.json has the drawn box AI-allowed (people_only false), and no page is marked hand graded for it",
      okA && ea && ea.drawn === true && ea.people_only === false && e1.boxes.every(x => !x.people_only) && Array.isArray(e1.hand) && !e1.hand.length, JSON.stringify(e1));

    // ---------------------------------------------------------------- D4: ticked, per box
    await fresh(); await toConfirm();
    const a2 = await rowOf("2(a)");
    check("D2 reopened: the print kept 2(a) AI-allowed, so the tick is still unticked (nothing changes in a folder by itself)", a2.tick && !a2.checked, JSON.stringify(a2));
    await p.check(`#rows input[data-f="people"][data-j="${a2.j}"]`);
    const okB = await approve(), e2 = await examJson();
    const pa = e2.boxes.find(x => x.name === "2(a)"), pb = e2.boxes.find(x => x.name === "2(b)");
    check("D4 ticked: exam.json has 2(a) people only and 2(b), the same question's other box, AI-allowed",
      okB && pa.people_only === true && pb.people_only === false, JSON.stringify(e2.boxes));
    // scans are in: another layout is refused before anything is written; the same layout may be printed again (ruling of 27 December 2026, 01:45)
    { const io = (rel, t) => p.evaluate(async ([name, rel, t]) => { let d = await (await navigator.storage.getDirectory()).getDirectoryHandle(name); const q = rel.split("/"); for (const x of q.slice(0, -1)) d = await d.getDirectoryHandle(x, { create: true }); if (t === undefined) return (await (await d.getFileHandle(q.at(-1))).getFile()).text(); if (t === null) return d.removeEntry(q.at(-1)); const w = await (await d.getFileHandle(q.at(-1), { create: true })).createWritable(); await w.write(t); await w.close(); }, [CASE, rel, t]);
      // every file of the folder but the question check's record: its size and when it was written
      const all = () => p.evaluate(async name => { const out = [], walk = async (d, pre) => { for await (const [n, h] of d.entries()) if (h.kind === "directory") await walk(h, pre + n + "/"); else { const f = await h.getFile(); out.push(`${pre}${n} ${f.size} ${f.lastModified}`); } }; await walk(await (await navigator.storage.getDirectory()).getDirectoryHandle(name), ""); return out.sort().join("\n"); }, CASE);
      const was = await io("exam/exam.json"); await fresh(); await toConfirm(); await p.check(`#rows input[data-f="people"][data-j="${a2.j}"]`);
      for (const [id, v] of [["f_title", "Final Exam"], ["f_course", "DEMO 101"], ["f_term", "WQ 2027"], ["f_code", "DB99FN"], ["f_n", "3"]]) await p.fill("#" + id, v);
      await p.click("#total"); await p.click("#toProof"); await until(() => !document.getElementById("v4").classList.contains("hide"), null, 90000); await p.evaluate(() => { const e = document.getElementById("f_by"); if (!e.readOnly) { e.value = "Dr. Test99"; e.dispatchEvent(new Event("input", { bubbles: true })); } });
      await io("scans/batch_1.pdf", "x"); await io("exam/exam.json", JSON.stringify({ ...JSON.parse(was), layout: "0".repeat(64) })); const b0 = await all();
      await p.click("#approve"); await until(() => /cannot change now/.test(document.getElementById("byStatus").textContent) || !document.getElementById("v5").classList.contains("hide"), null, 30000); await p.waitForTimeout(500);
      const said = await p.textContent("#byStatus"), still = !(await hidden("v4")), b1 = await all();
      await io("exam/exam.json", was); await p.evaluate(() => { window.__t0 = Date.now(); }); await p.click("#approve"); const again = await until(async name => { try { const e = await (await (await navigator.storage.getDirectory()).getDirectoryHandle(name)).getDirectoryHandle("exam"); return (await (await e.getFileHandle("approval.json")).getFile()).lastModified >= window.__t0; } catch (x) { return false; } }, CASE, 150000), now = await io("exam/exam.json"); await io("scans/batch_1.pdf", null);
      check("D6 with scans in, a new print file in another layout is refused in the ruled words and no file in the folder changes; in the same layout it is made", said === "Students have already handed in work for this version, so the layout cannot change now." && still && b0 === b1 && again && JSON.parse(now).layout === JSON.parse(was).layout, JSON.stringify([said, still, b0 === b1, again])); }
    // AI assistance, on the exam as scanned in (its grading folder made from this print's exam.json)
    await p.evaluate(async name => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle(name), put = async (dir, n, data) => { const w = await (await dir.getFileHandle(n, { create: true })).createWritable(); await w.write(data); await w.close(); };
      const g = await d.getDirectoryHandle("grading", { create: true });
      await put(await g.getDirectoryHandle("exam", { create: true }), "exam.json", await (await (await (await d.getDirectoryHandle("exam")).getFileHandle("exam.json")).getFile()).text());
      await put(await g.getDirectoryHandle("bodies", { create: true }), "099.pdf", await (await fetch("demo/DEMO101_exam/exam/front_blank.pdf")).arrayBuffer()); await put(await d.getDirectoryHandle("output", { create: true }), "record.json", "{}"); }, CASE);
    await p.goto(B + "GradeLoop_reader.html?noauto=1"); await p.waitForTimeout(1200);
    await p.evaluate(async name => openFolder(await (await navigator.storage.getDirectory()).getDirectoryHandle(name), "exam"), CASE);
    await until(() => typeof AI !== "undefined" && Q.length && Q.every(q => AI[q.i]) && document.querySelectorAll("#qrows tr").length > 0, null, 30000);
    const rd = await p.evaluate(() => { const row = n => [...document.querySelectorAll("#qrows tr")].find(tr => tr.querySelector("b") && tr.querySelector("b").textContent === n);
      const ia = Q.findIndex(x => x.name === "2(a)"), ib = Q.findIndex(x => x.name === "2(b)"), plan = planWork("read", [ia, ib], false);
      return { a: row("2(a)") && row("2(a)").textContent, bOn: !!(row("2(b)") && row("2(b)").querySelector("input[type=checkbox]:not([disabled])")),
        skipped: plan.skipped, sendsA: plan.work.some(w => w.i === ia) }; });
    check("D4 AI assistance shows 2(a) Graded by people only and offers 2(b); its plan never sends 2(a), and names why",
      /Graded by people only/.test(rd.a || "") && rd.bOn && !rd.sendsA && rd.skipped.some(x => /^2\(a\): graded by people only/.test(x)) && !rd.skipped.some(x => /^2\(b\)/.test(x)), JSON.stringify(rd));
    // the question's grade combines both boxes: Grade grades every box, people only or not, and Return adds every box
    const rd2 = f => fs.readFileSync(path.join(ROOT, f), "utf8");
    check("D4 the grade for question 2 combines both boxes: Grade and Return read no people-only mark, and Return adds every box",
      !/people_only/.test(rd2("GradeLoop_grade.html")) && !/people_only/.test(rd2("GradeLoop_return.html")) && /const max = exam\.boxes\.reduce\(\(s, b\) => s \+ b\.points, 0\)/.test(rd2("GradeLoop_return.html")));
    check("no page errors", errs.length === 0, errs.join(" | "));
  } catch (e) { check("the run", false, e && e.stack); }
  finally {
    if (p) try { await p.goto(B + "GradeLoop_print.html?noauto=1"); await p.evaluate(async n => { try { await (await navigator.storage.getDirectory()).removeEntry(n, { recursive: true }); } catch (e) {} }, CASE); } catch (e) {}
    await b.close(); srv.close();
  }
  const bad = results.filter(r => !r.ok).length;
  console.log(bad ? `FAIL: ${bad} of ${results.length}` : `PASS: ${results.length} checks`);
  process.exit(bad ? 1 : 0);
})();
