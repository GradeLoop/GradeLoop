// The header stays one line with an exam open (ruling (b) of 20 December 2026, H1; the Certifier's finding 1 on 201977b).
//
//   node tests/check_header_fit.js        (Playwright, as check_layout.js; GL_CHROME=<path> runs it with that Chrome)
//
// With an exam open, a step page's header also carries Where am I?; with the line "Runs on this computer. Only the AI
// reader sends answers out, with no names." it wrapped to a second line (109 px at 1366 px wide on Name kept exams and
// Check for names). The ruling: with an exam open the line is "Only AI assistance sends answers out, with no names.";
// with none open (the door, Help, the check-in before an exam exists) it stays as it was. GLW.headerLine sets it.
// Fixture, in the browser's private storage, removed at the end, pass or fail: the demo exam's exam\exam.json in an exam
// folder, remembered as the open exam (the key Where am I? reads). At 1100, 1280 and 1366 px wide it opens every page,
// waits for Where am I? where an exam is open, and measures the header: one line, 67 px, and the line as ruled.
// Serves this folder on http://127.0.0.1:8810, GET only.
"use strict";
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http");
const ROOT = path.resolve(__dirname, ".."), PORT = 8810, B = `http://127.0.0.1:${PORT}/`;
const results = [];
function check(name, ok, detail) { results.push({ ok: !!ok }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${!ok && detail ? "  (" + detail + ")" : ""}`); }
const CASE = "hf99_exam", LONG = "Runs on this computer. Only AI assistance sends answers out, with no names.", SHORT = "Only AI assistance sends answers out, with no names.";
const EXAM_PAGES = ["GradeLoop_print.html", "GradeLoop_scan_in.html", "GradeLoop_match.html", "GradeLoop_names.html", "GradeLoop_reader.html", "GradeLoop_grade.html", "GradeLoop_return.html"];
const NO_EXAM_PAGES = ["index.html", "help.html", "GradeLoop_checkin.html"];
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
  const ctx = await b.newContext({ viewport: { width: 1366, height: 768 } });
  let p = null;
  try {
    p = await ctx.newPage();
    const errs = []; p.on("pageerror", e => errs.push(e.message));
    await p.route(u => !u.href.startsWith(B), r => r.abort());
    const head = () => p.evaluate(() => { const h = document.querySelector("header.top"), m = h && h.querySelector(".links > .muted"), w = document.getElementById("glwBtn");
      const tops = new Set([...h.querySelectorAll(".word, .links > *")].filter(e => e.offsetParent !== null).map(e => Math.round(e.getBoundingClientRect().top / 8)));
      return { h: Math.round(h.getBoundingClientRect().height), line: m ? m.textContent : null, where: !!(w && !w.classList.contains("hide")) || document.getElementById("glwPanel")?.classList.contains("open") === true, inHeader: !!h.querySelector("#glwBtn"), rows: tops.size }; });
    // no exam open: the door, Help, and the check-in (no exam remembered yet)
    const noExam = [];
    for (const w of [1100, 1280, 1366]) { await p.setViewportSize({ width: w, height: 768 });
      for (const pg of NO_EXAM_PAGES) { await p.goto(B + pg + "?noauto=1"); await p.waitForTimeout(900); const r = await head(); if (r.h !== 67 || r.line !== LONG || r.where) noExam.push(`${w} ${pg}: ${JSON.stringify(r)}`); } }
    check("H1 with no exam open (the door, Help, the check-in): one line, 67 px, \"Runs on this computer. Only AI assistance sends answers out, with no names.\", at 1100, 1280 and 1366 px",
      !noExam.length, noExam.join(" | "));
    // an exam open: the demo exam's exam.json in an exam folder, remembered as the open exam
    await p.goto(B + "GradeLoop_grade.html?noauto=1"); await p.waitForTimeout(900);
    await p.evaluate(async name => { const o = await navigator.storage.getDirectory(); try { await o.removeEntry(name, { recursive: true }); } catch (e) {}
      const d = await o.getDirectoryHandle(name, { create: true }), e = await d.getDirectoryHandle("exam", { create: true });
      const w = await (await e.getFileHandle("exam.json", { create: true })).createWritable(); await w.write(await (await fetch("demo/DEMO101_exam/exam/exam.json")).text()); await w.close();
      await GLW.DB.set("exam-folder", d); }, CASE);
    const withExam = [];
    for (const w of [1100, 1280, 1366]) { await p.setViewportSize({ width: w, height: 768 });
      for (const pg of EXAM_PAGES) { await p.goto(B + pg + "?noauto=1");
        const t = Date.now(); let r; do { await p.waitForTimeout(300); r = await head(); } while (!r.where && Date.now() - t < 8000);
        await p.waitForTimeout(300); r = await head();
        const want = pg === "GradeLoop_reader.html" ? r.line : SHORT;   // AI assistance keeps its own line
        if (!r.where || r.inHeader || r.h !== 67 || r.line !== want) withExam.push(`${w} ${pg}: ${JSON.stringify(r)}`); } }
    check("H1 with the demo exam open, every step page: Where am I? docked or folded at the edge and not in the header (E145), which is one line, 67 px, \"Only AI assistance sends answers out, with no names.\", at 1100, 1280 and 1366 px",
      !withExam.length, withExam.join(" | "));
    check("no page errors", errs.length === 0, errs.join(" | "));
  } catch (e) { check("the run", false, e && e.stack); }
  finally {
    if (p) try { await p.goto(B + "GradeLoop_grade.html?noauto=1"); await p.evaluate(async n => { try { await GLW.DB.set("exam-folder", null); } catch (e) {} try { await (await navigator.storage.getDirectory()).removeEntry(n, { recursive: true }); } catch (e) {} }, CASE); } catch (e) {}
    await b.close(); srv.close();
  }
  const bad = results.filter(r => !r.ok).length;
  console.log(bad ? `FAIL: ${bad} of ${results.length}` : `PASS: ${results.length} checks`);
  process.exit(bad ? 1 : 0);
})();
