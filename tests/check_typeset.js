// The drawing of text and mathematics has one home, gl_typeset.js (1.5), used by Typeset and by an assignment's pages.
//
//   node tests/check_typeset.js       (Playwright, as check_layout.js; GL_CHROME=<path> runs it with that Chrome)
//
//   TY1 no page or script but gl_typeset.js draws a page this way, or sets an exam's mathematics for print; Print loads it
//       and passes its own text block's size and stylesheet.
//   TY2 a page of any size is drawn at 300 dpi, on white, with its mathematics.
//   TY4 no two scripts set the same name on the page.
//   TY3 mathematics that cannot be typeset is shown as written and listed; a link in it is not made (KaTeX's trust is off).
// Serves this folder on http://127.0.0.1:8794, GET only. No assessment folder, no student.
"use strict";
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http");
const ROOT = path.resolve(__dirname, ".."), PORT = 8794, results = [], read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
function check(name, ok, detail) { results.push(!!ok); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${!ok && detail ? "  (" + detail + ")" : ""}`); }
(async () => {
  const own = fs.readdirSync(ROOT).filter(f => /\.html$|^gl_.*\.js$/.test(f) && f !== "gl_typeset.js" && /function drawPage\(pgHTML|function fontCSS\(|function math\(tex/.test(read(f))), pr = read("GradeLoop_print.html");
  check("TY1 one home: only gl_typeset.js draws a page or sets its mathematics; Print loads it after KaTeX and gives it its own size and stylesheet", !own.length
    && /<script src="lib\/katex\/katex\.min\.js"><\/script>\n<script src="gl_typeset\.js"><\/script>/.test(pr) && /drawAt\(pgHTML, \{ w: TEXT_W, h: TEXT_H, css: CSS \}\)/.test(pr), own.join(", "));
  // each script's own name on the page (window.GLW and the like) is set by one script only: with two, the later one loaded
  // erases the first (INTAKE's finding of 24 December 2026: gl_typeset.js and gl_transform.js). gl_prices.js adds to GLP, by design.
  const by = {}; for (const f of fs.readdirSync(ROOT).filter(f => /^gl_.*\.js$/.test(f) && f !== "gl_prices.js")) for (const m of read(f).matchAll(/\b(?:window|root)\.(GL[A-Z]*) = /g)) (by[m[1]] = by[m[1]] || new Set()).add(f);
  const twice = Object.entries(by).filter(([, s]) => s.size > 1).map(([k, s]) => `${k}: ${[...s].join(" and ")}`);
  check("TY4 no two scripts set the same name on the page", Object.keys(by).length >= 7 && by.GLTY && !twice.length, twice.join("; "));
  const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".wasm": "application/wasm", ".woff2": "font/woff2", ".md": "text/markdown" };
  const srv = http.createServer((req, res) => { const f = path.join(ROOT, path.normalize(decodeURIComponent(req.url.split("?")[0])));
    if (req.method !== "GET" || !f.startsWith(ROOT) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream" }); res.end(fs.readFileSync(f)); });
  await new Promise(r => srv.listen(PORT, "127.0.0.1", r));
  const b = await chromium.launch(process.env.GL_CHROME ? { executablePath: process.env.GL_CHROME, args: ["--no-sandbox"] } : {});
  try {
    const p = await b.newPage(); await p.goto(`http://127.0.0.1:${PORT}/GradeLoop_print.html?noauto=1`); await p.waitForTimeout(1500);
    const r = await p.evaluate(async () => {
      const ink = async (html, w, h) => { const c = await GLTY.drawPage(html, { w, h, css: ".glprint { font-size:12pt }" }), d = c.getContext("2d").getImageData(0, 0, c.width, c.height).data; let n = 0; for (let i = 0; i < d.length; i += 4) if (d[i] < 128) n++; return [c.width, c.height, n, d[0], d[3]]; };
      const ctx = { name: "Question 1", problems: [] }, good = GLTY.math("\\frac{1}{2}", false, ctx), n0 = ctx.problems.length;
      const bad = GLTY.math("\\frac{1", false, ctx), n1 = ctx.problems.length, link = GLTY.math("\\href{https://example.com}{x}", false, ctx);
      return { empty: await ink("", 100, 50), full: await ink(good, 100, 50), n0, n1, bad, problem: ctx.problems[0], link };
    });
    check("TY2 a page of 100 by 50 mm is 1181 by 591 pixels, white when empty, with ink where the mathematics is", r.empty.join() === "1181,591,0,255,255" && r.full[0] === 1181 && r.full[2] > 100, JSON.stringify([r.empty, r.full]));
    check("TY3 mathematics that cannot be typeset is shown as written and listed by its question; a link in it is not made", r.n0 === 0 && r.n1 === 1 && r.bad === '<span class="bad">\\frac{1</span>' && /^Question 1: the mathematics "\\frac\{1" cannot be typeset/.test(r.problem) && !/<a /.test(r.link), JSON.stringify(r));
  } catch (e) { check("the test ran to the end", false, e.message.slice(0, 300)); }
  finally { await b.close(); srv.close(); }
  const bad = results.filter(x => !x).length; console.log(bad ? `\nFAIL (${bad} of ${results.length} checks failed)` : `\nPASS: ${results.length} checks`); process.exit(bad ? 1 : 0);
})();
