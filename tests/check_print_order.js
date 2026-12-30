// Print's order under E11, and the strip's ticks (coordinator's T1 to T3 of 18 December 2026, 11:05).
//
//   node tests/check_print_order.js       (Playwright, as check_layout.js; GL_CHROME=<path> runs it with that Chrome)
//
// Rulings register E11: the personal-information check comes right after the content check, before all of Proof (Print's
// page check, Confirm and the proof). Fixtures, in the browser's private storage, removed at the end, pass or fail: an
// invented check-in and the demo exam, once brought as a PDF (source\exam_pages.pdf) and once made in Author (the demo's
// author input, its figure and its exam PDF). Driven with the mouse: Choose the assessment folder (the folder picker answers
// with the fixture), the content approval, Continue on each screen.
//   T1 For both kinds of exam the screens come in the order: (content check,) personal-information check, page check,
//      Confirm. The questions check's back button names the screen before it.
//   T2 A task is ticked only when its own record says so: the figure screen before any author input leaves Formatting
//      unticked; the page check before the question check is signed off leaves the personal-information check unticked.
//   T3 An Author screen drawn before the author folder is read still lists Formatting your exam.
// Serves this folder on http://127.0.0.1:8807, GET only.
"use strict";
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http");
const ROOT = path.resolve(__dirname, ".."), PORT = 8807, B = `http://127.0.0.1:${PORT}/`;
const results = [];
function check(name, ok, detail) { results.push({ ok: !!ok }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${!ok && detail ? "  (" + detail + ")" : ""}`); }
const CASES = ["po99_pdf", "po99_author", "po99_fig"];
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
    const until = async (fn, arg, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(fn, arg)) return true; await p.waitForTimeout(150); } return false; };
    const visible = () => p.evaluate(() => [...document.querySelectorAll("section[id^=v]")].filter(s => !s.classList.contains("hide")).map(s => s.id).join(","));
    const strip = async () => { await p.waitForTimeout(600); return p.evaluate(() => [...document.querySelectorAll("#taskStrip span[data-task]")].map(s => s.className.split(" ")[0] + ":" + s.dataset.task).join(" ")); };
    // a fresh Print page whose folder picker answers with the named fixture folder; every screen shown is logged
    const fresh = async name => {
      await p.goto(B + "GradeLoop_print.html?noauto=1"); await p.waitForTimeout(1200);
      await p.evaluate(name => { window.showDirectoryPicker = async () => (await navigator.storage.getDirectory()).getDirectoryHandle(name);
        window.__seq = []; const o = show; show = n => { window.__seq.push(String(n)); return o(n); };
        const oa = showA; showA = () => { window.__seq.push("A"); return oa(); }; }, name);
    };
    const build = (name, author) => p.evaluate(async ([name, author]) => {
      await LOADED; const o = await navigator.storage.getDirectory(); try { await o.removeEntry(name, { recursive: true }); } catch (e) {}
      const d = await o.getDirectoryHandle(name, { create: true });
      const put = async (dir, n, data) => { const w = await (await dir.getFileHandle(n, { create: true })).createWritable(); await w.write(data); await w.close(); };
      const c = GLC.blank(); c.exam.course = "DEMO 101"; c.exam.title = "Final Exam"; c.exam.term = "Winter 2027"; c.exam.figures = true; c.persona.chat_assistants = ["Claude", "Gemini"];
      await put(d, "checkin.json", JSON.stringify(c));
      if (author === "pdf") await put(await d.getDirectoryHandle("source", { create: true }), "exam_pages.pdf", await (await fetch("demo/DEMO101_exam/source/exam_pages.pdf")).arrayBuffer());
      else { const a = await d.getDirectoryHandle("author", { create: true });
        await put(a, "exam.pdf", await (await fetch("demo/DEMO101_exam/source/exam_pages.pdf")).arrayBuffer());
        if (author === "full") {
          await put(a, "author_input.md", await (await fetch("demo/DEMO101_exam/author/author_input.md")).text());
          await put(a, "figures_checked.json", JSON.stringify({ checked_at: "2026-12-18T00:00:00Z", figures: [{ name: "Q3.png", question: 3, part: null }] }));
          await put(await a.getDirectoryHandle("figures", { create: true }), "Q3.png", await (await fetch("demo/DEMO101_exam/author/figures/Q3.png")).arrayBuffer()); } }
      return true; }, [name, author]);
    // the question check signed off, as Sign off and save writes it (the record is what the gate reads)
    const signOff = () => p.evaluate(async () => {
      const cur = await currentQuestions(), qs = cur.questions, prints = await QC.fingerprints(qs, shaText);
      const rules = qs.map(q => q.noText ? { flag: "none", reasons: [], rules: [] } : QC.checkQuestion(q.text)), decisions = {};
      qs.forEach((q, i) => { if (q.noText || rules[i].flag !== "none") decisions[q.item] = QC.DECISIONS.confirmed; });
      const rec = QC.record({ source: cur.source, questions: qs, prints, rulesFlags: rules, reply: "@@END (test reply)", parsed: { rows: qs.map(() => ({ flag: "none", reason: "" })) }, decisions, by: "Dr. Test99", at: new Date().toISOString() });
      await putFile(await root.getDirectoryHandle("exam", { create: true }), "question_check.json", JSON.stringify(rec)); return true; });
    const order = seq => { const i = k => seq.indexOf(k); return { q: i("Q"), page: i("2"), confirm: i("3") }; };

    // ---------------------------------------------------------------- T1, an exam brought as a PDF
    await fresh("po99_pdf"); await build("po99_pdf", "pdf");
    await p.click("#choose");
    await until(() => !document.getElementById("vQ").classList.contains("hide") || !document.getElementById("v2").classList.contains("hide"));
    const pdf1 = { vis: await visible(), seq: await p.evaluate(() => window.__seq.slice()), back: await p.evaluate(() => document.getElementById("qBack").textContent), st: await strip() };
    check("T1 a PDF exam: after the folder, the personal-information check comes first, before the page check (E11)", pdf1.vis === "vQ" && !pdf1.seq.includes("2"), JSON.stringify(pdf1));
    check("T1 the questions check's back button names the screen before it (choosing the folder)", pdf1.back === "Back to choosing the folder", pdf1.back);
    check("T2 at the questions check, no Author task and nothing ticked: the strip reads now:personal next:proof", /^now:personal next:proof/.test(pdf1.st), pdf1.st);
    await signOff(); await p.evaluate(() => { document.getElementById("qOther").open = true; }); await p.click("#qAgain");
    await until(() => document.getElementById("qProof").getAttribute("aria-disabled") !== "true");
    await p.click("#qProof");
    await until(() => !document.getElementById("v2").classList.contains("hide"));
    const pdf2 = { vis: await visible(), st: await strip() };
    check("T1 Continue on the questions check opens Proof's page check, with personal information ticked by its record", pdf2.vis === "v2" && /done:personal now:proof/.test(pdf2.st), JSON.stringify(pdf2));
    await p.click("#toConfirm");
    await until(() => !document.getElementById("v3").classList.contains("hide"));
    const s1 = order(await p.evaluate(() => window.__seq.slice()));
    check("T1 a PDF exam, in order: questions check, page check, Confirm", s1.q >= 0 && s1.q < s1.page && s1.page < s1.confirm, JSON.stringify(s1));

    // ---------------------------------------------------------------- T1, an exam made in Author
    await fresh("po99_author"); await build("po99_author", "full");
    await p.click("#choose");
    await until(() => !document.getElementById("vA").classList.contains("hide") && !!document.getElementById("aGo") && /Check the content/.test(document.getElementById("aTitle").textContent), null, 45000);
    await p.fill("#a_by", "Dr. Test99");
    // T1 of 22:20: the questions are read slowly here (1.5 s), so the screen is read while they are still being read, as
    // the intermittent failure did by timing alone
    await p.evaluate(() => { const o = currentQuestions; currentQuestions = async (...a) => { await new Promise(r => setTimeout(r, 1500)); return o(...a); }; });
    await p.click("#aGo");
    await until(() => !document.getElementById("vQ").classList.contains("hide") || !document.getElementById("v2").classList.contains("hide"), null, 45000);
    const au1 = { vis: await visible(), seq: await p.evaluate(() => window.__seq.slice()), back: await p.evaluate(() => document.getElementById("qBack").textContent), st: await strip() };
    check("T1 an Author exam: after the content check, the personal-information check, before the page check (E11)", au1.vis === "vQ" && !au1.seq.includes("2"), JSON.stringify(au1));
    check("T1 the questions check's back button names the screen before it (Author)", au1.back === "Back to Author", au1.back);
    check("T2 at the questions check the Author tasks are ticked by their records", /done:format done:figures done:content now:personal next:proof/.test(au1.st), au1.st);
    await signOff(); await p.evaluate(() => { document.getElementById("qOther").open = true; }); await p.click("#qAgain");
    await until(() => document.getElementById("qProof").getAttribute("aria-disabled") !== "true");
    await p.click("#qProof");
    await until(() => !document.getElementById("v2").classList.contains("hide"));
    await p.click("#toConfirm");
    await until(() => !document.getElementById("v3").classList.contains("hide"));
    const s2 = order(await p.evaluate(() => window.__seq.slice()));
    check("T1 an Author exam, in order: questions check, page check, Confirm", s2.q >= 0 && s2.q < s2.page && s2.page < s2.confirm, JSON.stringify(s2));

    // ---------------------------------------------------------------- T2 planted states, T3
    await fresh("po99_fig"); await build("po99_fig", "bare");
    await p.evaluate(async () => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle("po99_fig"); root = d; CK = await GLW.checkin(d); CKV = GLS.prefill("print", CK); PF.checkOn = true;
      await step0(await d.getDirectoryHandle("author")); await figureScreen(true); });
    const f1 = await strip();
    check("T2 the figure screen before any author input: Formatting is not ticked", /todo:format now:figures/.test(f1) && !/done:format/.test(f1), f1);
    await p.evaluate(() => { A = { ok: true, pages: [] }; show(2); });
    const f2 = await strip();
    check("T2 the page check before the question check is signed off: personal information is not ticked", /todo:personal now:proof/.test(f2) && !/done:personal/.test(f2), f2);
    await p.evaluate(() => { AU = null; screen("author-format", { chat: "Claude" }); });
    const f3 = await strip(), l3 = await p.evaluate(() => document.getElementById("taskNow").textContent);
    check("T3 an Author screen drawn before the author folder is read lists Formatting your exam, as the task now", /^now:format next:figures/.test(f3) && /Now: Formatting your exam/.test(l3), `${f3} | ${l3}`);
    check("no page errors", errs.length === 0, errs.join(" | "));
  } catch (e) { check("the run", false, e && e.stack); }
  finally {
    if (p) try { await p.goto(B + "GradeLoop_print.html?noauto=1"); await p.evaluate(async names => { const o = await navigator.storage.getDirectory(); for (const n of names) try { await o.removeEntry(n, { recursive: true }); } catch (e) {} }, CASES); } catch (e) {}
    await b.close(); srv.close();
  }
  const bad = results.filter(r => !r.ok).length;
  console.log(bad ? `FAIL: ${bad} of ${results.length}` : `PASS: ${results.length} checks`);
  process.exit(bad ? 1 : 0);
})();
