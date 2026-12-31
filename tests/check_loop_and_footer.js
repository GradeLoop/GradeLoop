// The loop's "You are here" with its arrow (Y2), one set of step names (E192), the terms of the folders and the list (E191), and the copyright
// line that stays in view (F1): the rulings of 29 December 2026, for 1.6.
//   node tests/check_loop_and_footer.js      (Playwright, one worker; GL_CHROME=<path> runs it with that Chrome)
//   LF1 the step names are the same eight for an exam and for an assignment
//   LF2 on every step, for both kinds, the arrow ends at the current step's point, "You are here" stands beside it, and no words meet
//   LF3 no page says "Your exams", "A new exam", "exam folder" or "assignment folder"
//   LF4 on every page the copyright line is at the bottom of the window, scrolled or not, and nothing at the end of the page is under it
//   LF5 in a small window (a laptop at 200% zoom) it stands at the end of the page and covers nothing
//   LF6 the bar at the foot of a rubric stands above it, and beside an open panel the line ends where the panel starts
// Serves this folder on http://127.0.0.1:8871, GET only; any other address is refused. No student data.
"use strict";
const { chromium } = require("playwright"), fs = require("fs"), path = require("path"), http = require("http"), W = require("../gl_workspace.js");
const ROOT = path.resolve(__dirname, ".."), PORT = 8871, B = `http://127.0.0.1:${PORT}/`, J = JSON.stringify; let ok = 0, n = 0;
const check = (t, c, d) => { n++; if (c) ok++; console.log((c ? "PASS  " : "FAIL  ") + t + (c || d === undefined ? "" : "  (" + J(d).slice(0, 1500) + ")")); };
const PAGES = fs.readdirSync(ROOT).filter(f => /\.html$/.test(f)).sort(), IDS = W.STEPS.map(s => s.id), NAMES = ["Check-in", "Hand out", "Submission", "Take in", "Check for names", "AI assistance", "Grade", "Return"];
const S = work => ({ path: IDS, work, route: "prepared_folder", items: [{ id: "checkin", done: true }, { id: "intake", done: false }], name: "zz99" });
(async () => {
  check("LF1 the step names are the same eight for an exam and for an assignment", [false, true].every(w => J(IDS.map(id => W.stepOf(S(w), id).name)) === J(NAMES)), IDS.map(id => W.stepOf(S(true), id).name));
  { const old = /\bYour exams\b|\bA new exam\b|\b([Ee]xam|[Aa]ssignment) folder\b/, bad = PAGES.concat(fs.readdirSync(ROOT).filter(f => /^gl_.*\.js$/.test(f) && f !== "gl_agreement_earlier.js")).flatMap(f => fs.readFileSync(path.join(ROOT, f), "utf8").split("\n").map((l, i) => old.test(l) ? `${f}:${i + 1} ${l.match(old)[0]}` : "").filter(Boolean));
    check("LF3 no page and no program of a page says Your exams, A new exam, exam folder or assignment folder (Help's own text apart, and gl_agreement_earlier.js, which holds earlier releases' words to compare and shows them to nobody)", !bad.length, bad); }
  const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".md": "text/markdown", ".png": "image/png" };
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, path.normalize(decodeURIComponent(q.url.split("?")[0]))); if (q.method !== "GET" || !f.startsWith(ROOT) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" }); r.end(fs.readFileSync(f)); });
  await new Promise(r => srv.listen(PORT, "127.0.0.1", r));
  const b = await chromium.launch(process.env.GL_CHROME ? { executablePath: process.env.GL_CHROME, args: ["--no-sandbox"] } : {});
  try {
    const ctx = await b.newContext({ viewport: { width: 1366, height: 768 } }), p = await ctx.newPage(); await p.route(u => !u.href.startsWith(B) && !/^(blob|data):/.test(u.href), r => r.abort());
    await p.goto(B + "GradeLoop_grade.html?noauto=1"); await p.waitForTimeout(500);
    const loops = await p.evaluate(([ids, both]) => both.flatMap((S, k) => ids.map(id => { const d = document.createElement("div"); d.className = "loop loop-step"; d.style.width = "760px"; d.innerHTML = GLW.loopSVG({ mode: "step", S, page: id }); document.body.append(d);
      const g = d.querySelector(".st.mine"), to = g.querySelector("path.to"), end = to.getPointAtLength(to.getTotalLength()), c = g.querySelector("circle"), gap = Math.hypot(end.x - c.cx.baseVal.value, end.y - c.cy.baseVal.value) - c.r.baseVal.value, svg = d.querySelector("svg").getBoundingClientRect();
      const T = [...d.querySelectorAll("text:not(.n)")].map(e => [e.textContent, e.getBoundingClientRect()]), hit = []; T.forEach(([a, r], i) => { if (r.left < svg.left - 1 || r.right > svg.right + 1) hit.push(a + " outside"); T.slice(i + 1).forEach(([x, q]) => { if (Math.min(r.right, q.right) - Math.max(r.left, q.left) > 1 && Math.min(r.bottom, q.bottom) - Math.max(r.top, q.top) > 2) hit.push(a + " / " + x); }); });
      const out = { id, k, gap: Math.round(gap), marks: d.querySelectorAll("path.to").length, says: d.querySelectorAll(".you").length, hit }; d.remove(); return out; })), [IDS, [S(false), S(true)]]);
    const bad = loops.filter(x => x.gap < 2 || x.gap > 20 || x.marks !== 1 || x.says !== 1 || x.hit.length); check("LF2 on each of the eight steps, for an exam and an assignment: one arrow, its end beside the current step's point, one You are here, and no words meet", loops.length === 16 && !bad.length, bad);

    const foot = () => p.evaluate(() => { const f = document.querySelector("footer"), r = f.getBoundingClientRect(), fixed = getComputedStyle(f).position === "fixed"; return { fixed, at: Math.round(innerHeight - r.bottom), seen: r.top < innerHeight && r.bottom > 0, clip: f.scrollHeight > f.clientHeight + 1,
      under: [...document.body.querySelectorAll("*")].filter(e => !e.closest("footer, script, style, aside, nav, #gs, #zoom, #glwBtn") && !e.children.length && e.checkVisibility({ contentVisibilityAuto: true, visibilityProperty: true }) && e.getBoundingClientRect().height && e.getBoundingClientRect().bottom > r.top + 1 && fixed).map(e => e.tagName + "#" + e.id) }; });
    for (const [w, h, what] of [[1366, 768, "LF4"], [1280, 720, "LF4"], [683, 384, "LF5"]]) { const wrong = [];
      for (const f of PAGES.filter(f => f !== "about.html")) { await p.setViewportSize({ width: w, height: h }); await p.goto(B + f + "?noauto=1"); await p.waitForTimeout(350); const top = await foot(); await p.evaluate(() => window.scrollTo(0, 300)); const mid = await foot(); await p.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight)); await p.waitForTimeout(80); const end = await foot();
        if (what === "LF4" ? ![top, mid, end].every(x => x.fixed && x.at === 0 && x.seen && !x.clip) || end.under.length : [top, mid, end].some(x => x.fixed) || !end.seen) wrong.push([f, top, end]); }
      check(what === "LF4" ? `LF4 at ${w} by ${h}, on every page the copyright line is at the bottom of the window at the top, on the way and at the end; nothing at the end of the page is under it` : `LF5 at ${w} by ${h} (a laptop at 200% zoom) the line stands at the end of the page, over nothing`, !wrong.length, wrong); }
    await p.setViewportSize({ width: 1366, height: 768 }); await p.goto(B + "GradeLoop_grade.html?noauto=1"); await p.waitForTimeout(400);
    const bar = await p.evaluate(() => { const v = document.createElement("div"); v.innerHTML = '<div style="height:2000px"></div><div id="rBar">x</div><div style="height:900px"></div>'; document.getElementById("rBar")?.remove(); document.body.prepend(v); const f = () => document.querySelector("footer").getBoundingClientRect(), r = v.querySelector("#rBar").getBoundingClientRect(), a = [Math.round(r.bottom), Math.round(f().top)]; document.documentElement.classList.add("glw-dock"); const c = innerWidth - Math.round(f().right); document.documentElement.classList.remove("glw-dock"); document.documentElement.classList.add("gs-dock"); return [...a, c, innerWidth - Math.round(f().right)]; });
    check("LF6 the bar at the foot of a rubric stands on the copyright line, and beside an open panel the line ends where the panel starts", bar[0] === bar[1] && bar[2] === 340 && bar[3] === 290, bar);
  } catch (e) { check("the run", false, (e.stack || String(e)).split("\n").slice(0, 3)); } finally { await b.close(); srv.close(); }
  console.log(ok === n ? `\nPASS: ${n} checks` : `\nFAIL (${n - ok} of ${n} checks failed)`); process.exit(ok === n ? 0 : 1);
})();
