// What the coordinator's walk of 18e9942 saw on screen (phase 2b, addendum 7), measured in a browser:
// E6: every text of the loop, as drawn by GLW.loopSVG on the door, the board and a step page, for an exam with a
// check-in, one without, and each step page open: no two texts overlap and none lies outside the drawing.
// E7b: a "From your check-in." note goes with its field: on every step page, a field filled from the check-in and then
// hidden (as AI assistance hides its service choosers) leaves no note showing.
//
//   cd <the GradeLoop folder>
//   node tests/check_layout.js               (Playwright, as check_tabs.js; GL_CHROME=<path> runs it with that Chrome)
//
// Serves this folder on http://127.0.0.1:8797, GET only; nothing else is fetched. Ends with PASS or FAIL.
"use strict";
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http");
const ROOT = path.resolve(__dirname, ".."), PORT = 8797;
const results = [];
function check(name, ok, detail) { results.push({ ok: !!ok }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${!ok && detail ? "  (" + detail + ")" : ""}`); }
(async () => {
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split("?")[0]); if (p.endsWith("/")) p += "index.html";
    const f = path.join(ROOT, path.normalize(p));
    if (req.method !== "GET" || !f.startsWith(ROOT) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm", ".css": "text/css" }[path.extname(f)] || "application/octet-stream" }); res.end(fs.readFileSync(f));
  });
  await new Promise(r => srv.listen(PORT, "127.0.0.1", r));
  const b = await chromium.launch({ ...(process.env.GL_CHROME ? { executablePath: process.env.GL_CHROME, args: ["--no-sandbox"] } : {}) });
  try {
    const p = await (await b.newContext({ viewport: { width: 1366, height: 768 } })).newPage();
    await p.route(u => !u.href.startsWith(`http://127.0.0.1:${PORT}/`), r => r.abort());
    await p.goto(`http://127.0.0.1:${PORT}/index.html`); await p.waitForTimeout(500);
    const cases = await p.evaluate(() => {
      const full = ["checkin", "author", "examday", "scan", "names", "reader", "grade", "return"];
      const S = { path: full, items: [{ id: "checkin", done: true }, { id: "author", done: false }], name: "DEMO101_FinalExamination_SectionA_WQ2027", title: "Engineering 6 Final Examination, Winter 2027" };
      const old = { items: [{ id: "author", done: true }, { id: "print", done: false }], name: "DEMO101_Quiz_FQ2026" };
      const out = [["the door", { mode: "door" }], ["the board", { mode: "board", S }], ["an older exam's board", { mode: "board", S: old }]];
      for (const pg of GLW.STEPS.filter(s => s.page && s.id !== "checkin")) { out.push([`step page ${pg.name}`, { mode: "step", S, page: pg.id }]); out.push([`step page ${pg.name}, an older exam`, { mode: "step", S: old, page: pg.id }]); }
      return out.map(([name, o]) => {
        const fig = document.createElement("figure"); fig.className = o.mode === "step" ? "loop loop-step" : "loop"; document.querySelector("main, body").appendChild(fig);
        GLW.drawLoop(fig, o); const svg = fig.querySelector("svg"), vb = svg.viewBox.baseVal;
        const boxes = [...svg.querySelectorAll("text")].filter(t => getComputedStyle(t).display !== "none" && t.textContent.trim()).map(t => { const r = t.getBBox(); return { t: t.textContent, x0: r.x, y0: r.y, x1: r.x + r.width, y1: r.y + r.height }; });
        const fo = svg.querySelector("foreignObject"); if (fo) { const d = fo.firstElementChild, k = svg.getScreenCTM().a, fr = fo.getBoundingClientRect();
          for (const e of d.children) { const r = e.getBoundingClientRect(); boxes.push({ t: e.textContent, x0: fo.x.baseVal.value + (r.left - fr.left) / k, y0: fo.y.baseVal.value + (r.top - fr.top) / k, x1: fo.x.baseVal.value + (r.right - fr.left) / k, y1: fo.y.baseVal.value + (r.bottom - fr.top) / k }); } }
        const over = [], outside = [];
        for (let i = 0; i < boxes.length; i++) { const a = boxes[i];
          if (a.x0 < vb.x || a.y0 < vb.y || a.x1 > vb.x + vb.width || a.y1 > vb.y + vb.height) outside.push(a.t);
          for (let j = i + 1; j < boxes.length; j++) { const c = boxes[j]; if (a.x0 < c.x1 - 1 && c.x0 < a.x1 - 1 && a.y0 < c.y1 - 1 && c.y0 < a.y1 - 1) over.push(`${a.t} / ${c.t}`); } }
        const fb = fig.getBoundingClientRect(), mid = document.body.getBoundingClientRect();
        const centered = o.mode !== "step" || Math.abs((fb.left + fb.right) / 2 - (mid.left + mid.right) / 2) < 2;
        const noCentre = o.mode !== "step" || !fo;
        fig.remove(); return { name, n: boxes.length, over, outside, centered, noCentre, width: Math.round(fb.width) };
      });
    });
    for (const c of cases) check(`E6 ${c.name}: ${c.n} texts, none overlapping, none outside the drawing${c.name.startsWith("step") ? "; centered, no center text" : ""}`,
      c.n > 0 && !c.over.length && !c.outside.length && c.centered && c.noCentre, JSON.stringify({ over: c.over, outside: c.outside, centered: c.centered, noCentre: c.noCentre, width: c.width }));
    // E7b: the notes of hidden fields, on every step page
    for (const f of ["GradeLoop_print.html", "GradeLoop_scan_in.html", "GradeLoop_match.html", "GradeLoop_names.html", "GradeLoop_reader.html", "GradeLoop_grade.html", "GradeLoop_return.html"]) {
      await p.goto(`http://127.0.0.1:${PORT}/${f}?noauto=1`); await p.waitForTimeout(600);
      const r = await p.evaluate(() => {
        for (const e of document.querySelectorAll(".hide")) e.classList.remove("hide");     // every part of the page shown, as once an exam is open
        const fields = [...document.querySelectorAll("input:not([type=hidden]), select, textarea")].filter(e => e.id && e.offsetParent);
        for (const el of fields) GLW.fromCheckin(el);
        const notes = fields.length, shown = () => [...document.querySelectorAll(".fromci")].filter(n => n.offsetParent && !(n.previousElementSibling && n.previousElementSibling.offsetParent)).map(n => (n.previousElementSibling || {}).id || "?");
        const before = shown();
        for (const el of fields) el.classList.add("hide");
        return { notes, before, after: shown() };
      });
      check(`E7b ${f}: ${r.notes} fields marked "From your check-in.", then hidden: no note left on its own`, !r.after.length, JSON.stringify(r));
    }
  } catch (e) { check("the run itself", false, e.message.split("\n")[0]); }
  finally { await b.close(); srv.close(); }
  const failed = results.filter(r => !r.ok).length;
  console.log(failed ? `\nFAIL (${failed} of ${results.length} checks failed)` : `\nPASS (${results.length} checks)`);
  process.exit(failed ? 1 : 0);
})();
