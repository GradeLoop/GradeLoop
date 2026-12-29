// Every page against the WCAG 2.1 A and AA rules of axe-core 4.14.1 (E177 of 28 December 2026; 1.5.2). A failure stops a release.
//
//   npm install axe-core@4.14.1            (once, beside Playwright; it is a tool of this test and is not part of GradeLoop)
//   node tests/check_accessibility.js      (Playwright, one worker; about 2 minutes)
//   node tests/check_accessibility.js GradeLoop_grade.html      one page, with every element that fails
//
//   AX3 each page in a window 320 px wide, with every hidden part shown: nothing runs out of it (WCAG 1.4.10)
//   AX2 the progress drawing reads as a list of steps
//   AX1 each of the 13 pages, with every hidden part shown and every fold open, in light and in dark
// axe-core cannot see everything: whether a page can be used with the keyboard alone, and what a screen reader makes of it, a person checks.
// Serves this folder on http://127.0.0.1:8863, GET only; any other address is refused. No student data.
// Two tests also run it on screens as they are filled in: check_grade_status.js (a question being graded) and check_submissions_page.js
// (files held, and Return). They use axeOn(page), exported here.
"use strict";
if (require.main !== module) { const T = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
  // every failure on the screen as it is now, one line each; "axe-core is not installed" when it is not
  module.exports = { axeOn: async p => { let src; try { src = require("fs").readFileSync(require.resolve("axe-core/axe.min.js"), "utf8"); } catch (e) { return ["axe-core is not installed: npm install axe-core@4.14.1"]; }
    await p.evaluate(src); return p.evaluate(async t => (await axe.run(document, { runOnly: { type: "tag", values: t }, resultTypes: ["violations"] })).violations.flatMap(v => v.nodes.map(x => `${v.id}: ${x.target.join(" ")} ${(x.any[0] || x.all[0] || x.none[0] || {}).message}`)), T); } };
} else {
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http");
const ROOT = path.resolve(__dirname, ".."), PORT = 8863, B = `http://127.0.0.1:${PORT}/`, WANT = "4.14.1", TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa"];
let AXE; try { AXE = fs.readFileSync(require.resolve("axe-core/axe.min.js"), "utf8"); } catch (e) { console.log(`FAIL  axe-core is not installed: npm install axe-core@${WANT}`); process.exit(1); }
if (require("axe-core/package.json").version !== WANT) { console.log(`FAIL  axe-core is ${require("axe-core/package.json").version}, not ${WANT}`); process.exit(1); }
const PAGES = fs.readdirSync(ROOT).filter(f => /\.html$/.test(f)).sort(), only = process.argv[2];
// what is wider than the window, a table that scrolls inside itself aside
const sidewaysNow = () => { const W = document.documentElement.clientWidth; if (document.documentElement.scrollWidth <= W) return []; return [document.documentElement.scrollWidth + " px", ...[...document.body.querySelectorAll("*")].filter(e => e.getClientRects().length && e.getBoundingClientRect().right > W + 1 && !e.closest("table, .sr")).slice(0, 6).map(e => e.tagName + "#" + e.id)]; };
let ok = 0, n = 0;
const check = (t, c, d) => { n++; if (c) ok++; console.log((c ? "PASS  " : "FAIL  ") + t + (c || !d ? "" : "\n" + d)); };
(async () => {
  const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm", ".css": "text/css", ".json": "application/json", ".woff2": "font/woff2", ".svg": "image/svg+xml", ".png": "image/png", ".jpg": "image/jpeg" };
  const srv = http.createServer((req, res) => { const f = path.join(ROOT, path.normalize(decodeURIComponent(req.url.split("?")[0])));
    if (req.method !== "GET" || !f.startsWith(ROOT) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" }); res.end(fs.readFileSync(f)); });
  await new Promise(r => srv.listen(PORT, "127.0.0.1", r));
  const b = await chromium.launch(process.env.GL_CHROME ? { executablePath: process.env.GL_CHROME, args: ["--no-sandbox"] } : {});
  try {
    check(`AX0 the pages are the 13 that ship`, PAGES.length === 13, PAGES.join(", "));
    // the progress drawing, read as steps: each step's name and where it stands, in words (E177)
    { const W = require("../gl_workspace.js"), S = { path: ["checkin", "author", "examday", "scan", "names", "reader", "grade", "return"], items: [{ id: "checkin", done: true }, { id: "author", done: false }], name: "x" }, svg = W.loopSVG({ mode: "step", S, page: "grade" }), said = [...svg.matchAll(/role="listitem" aria-label="([^"]*)"/g)].map(m => m[1]);
      check("AX2 the progress drawing is a list of the eight steps, each with its name and, in words, done, next or you are here", /role="list" aria-label=/.test(svg) && said.length === 8 && said[0] === "Step 1 of 8, Check-in: done" && said[1] === "Step 2 of 8, Typeset: next" && said[6] === "Step 7 of 8, Grade: you are here" && [...svg.matchAll(/<text class="(?:n|d|you|mark)"[^>]*>/g)].every(m => /aria-hidden="true"/.test(m[0])), said.join(" | ")); }
    for (const page of PAGES.filter(f => !only || f === only)) for (const colorScheme of ["light", "dark"]) {
      const ctx = await b.newContext({ viewport: { width: 1366, height: 900 }, colorScheme, bypassCSP: true }), p = await ctx.newPage(); await p.route(u => !u.href.startsWith(B) && !/^(blob|data):/.test(u.href), r => r.abort());
      await p.goto(B + page + "?noauto=1"); await p.waitForTimeout(900);
      await p.evaluate(() => { for (const e of document.querySelectorAll("*")) { e.classList.remove("hide"); e.removeAttribute("hidden"); if (e.inert) e.inert = false; if (e.tagName === "DETAILS") e.open = true; } const z = document.getElementById("zoom"); if (z) z.classList.add("hide"); });
      await p.evaluate(AXE); const bad = await p.evaluate(async tags => (await axe.run(document, { runOnly: { type: "tag", values: tags }, resultTypes: ["violations"] })).violations.map(v => ({ id: v.id, help: v.help, nodes: v.nodes.map(x => x.target.join(" ") + "  " + (x.any[0] || x.all[0] || x.none[0] || {}).message) })), TAGS);
      check(`AX1 ${page}, ${colorScheme}`, !bad.length, bad.map(v => `      ${v.id} (${v.nodes.length}): ${v.help}\n` + v.nodes.slice(0, only ? 99 : 4).map(x => "         " + x.slice(0, 260)).join("\n")).join("\n"));
      if (colorScheme === "light") { await p.setViewportSize({ width: 320, height: 700 }); await p.evaluate(() => { for (const i of ["glwPanel", "glwBtn", "gs", "gsTab"]) { const e = document.getElementById(i); if (e) e.classList.add("hide"); } }); await p.waitForTimeout(150); const w = await p.evaluate(sidewaysNow);
        check(`AX3 ${page}, 320 px wide: nothing runs out of the window`, !w.length, w.join(" | ")); }
      await ctx.close();
    }
  } catch (e) { check("the run", false, (e.stack || String(e)).split("\n").slice(0, 4).join(" ")); }
  finally { await b.close(); srv.close(); }
  console.log(ok === n ? `\nPASS: ${n} checks` : `\nFAIL (${n - ok} of ${n} checks failed)`); process.exit(ok === n ? 0 : 1);
})();
}
