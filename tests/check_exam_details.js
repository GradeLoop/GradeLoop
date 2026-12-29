// The exam's details and name come from the check-in, one name everywhere (addendum 17, D1).
//
//   node tests/check_exam_details.js         (Playwright, as check_layout.js; GL_CHROME=<path> runs it with that Chrome)
//
// Step: 1 Typeset. In André Knoesen's walk of 0323991 the board said "Quiz, Winter 2027", Author's header the
// course, title and term, and the author file "Quiz" with no course or term: three names, and the chat assistant was asked
// for details the check-in already held. Now GLC.examName is the one name (board, status, header, Assessments in GradeLoop), the prompt
// carries the check-in's exam title, course and term filled in, and Author writes them into every author input it is given.
// Fixtures: an invented check-in (course DEMO 199, title Quiz, term Winter 2027) and the demo exam's author input, in the
// browser's private storage, removed at the end, pass or fail. Serves this folder on http://127.0.0.1:8802, GET only.
"use strict";
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http");
const ROOT = path.resolve(__dirname, ".."), PORT = 8802, B = `http://127.0.0.1:${PORT}/`;
const results = [];
function check(name, ok, detail) { results.push({ ok: !!ok }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${!ok && detail ? "  (" + detail + ")" : ""}`); }
const CASE = "ed99_exam";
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
    p = await (await b.newContext({ viewport: { width: 1366, height: 900 } })).newPage();
    const errs = []; p.on("pageerror", e => errs.push(e.message));
    await p.route(u => !u.href.startsWith(B), r => r.abort());
    await p.goto(B + "GradeLoop_print.html?noauto=1"); await p.waitForTimeout(1500);
    const r = await p.evaluate(async name => {
      const out = {};
      const o = await navigator.storage.getDirectory(); try { await o.removeEntry(name, { recursive: true }); } catch (e) {}
      const d = await o.getDirectoryHandle(name, { create: true }), a = await d.getDirectoryHandle("author", { create: true });
      const put = async (dir, n, data) => { const w = await (await dir.getFileHandle(n, { create: true })).createWritable(); await w.write(data); await w.close(); };
      const get = async (dir, n) => { try { return await (await (await dir.getFileHandle(n)).getFile()).text(); } catch (e) { return null; } };
      const c = GLC.blank(); c.exam.course = "DEMO 199"; c.exam.title = "Quiz"; c.exam.term = "Winter 2027"; c.exam.figures = false; c.exam.folder_name = name;
      await put(d, "checkin.json", JSON.stringify(c));
      root = d; CK = await GLW.checkin(d); CKV = GLS.prefill("print", CK);
      out.name = GLC.examName(CK);
      out.board = [GLC.board(CK).title, GLC.board(CK).term].join(", ");
      out.status = (await GLW.examStatus(d)).title;
      await LOADED;
      out.prompt = promptWith({ figures: [], no_figures: true });
      // the chat assistant's reply, with its own (wrong) details, as André Knoesen's walk had them
      const demo = await (await fetch("demo/DEMO101_exam/author/author_input.md")).text();
      const reply = demo.replace(/^exam title:.*$/m, "exam title: Quiz  ").replace(/^course:.*$/m, "course:   ").replace(/^term:.*$/m, "term:   ");
      await step0(a);
      $("aPasteText").value = "```\n" + reply + "\n```"; $("aPasteText").dispatchEvent(new Event("input", { bubbles: true }));
      await savePasted();
      out.file = await get(a, "author_input.md");
      out.details = GLA.read(out.file).examDetails;
      // a file written before the fix (or edited by hand): Author writes the check-in's details in, keeping the earlier file
      await put(a, "author_input.md", reply.replace(/^exam title:.*$/m, "exam title: Something else  "));
      await author(a);
      out.file2 = await get(a, "author_input.md"); out.prev = await get(a, "author_input_previous.md");
      out.fixedLine = document.getElementById("aFixed").textContent;
      return out;
    }, CASE);
    const want = "DEMO 199 Quiz, Winter 2027";
    check("D1 GLC.examName: course and title, then term", r.name === want, r.name);
    check("D1 the board shows the same name", r.board === want, r.board);
    check("D1 the exam's status (the loop's middle, Assessments in GradeLoop) shows the same name", r.status === want, r.status);
    const src = fs.readFileSync(path.join(ROOT, "gl_workspace.js"), "utf8");
    check("D1 the page header and the other tab's line read GLC.examName, not their own join",
      /n = GLCx\(\)\.examName\(GLCx\(\)\.load\(ck\)\)/.test(src) && /GLCx\(\)\.examName\(GLCx\(\)\.load\(c\)\)/.test(src) && !/\[ck\.exam && ck\.exam\.title, ck\.exam && ck\.exam\.term\]/.test(src));
    check("D1 the prompt carries the check-in's exam title, course and term, and no longer asks for them",
      /^exam title: Quiz  \ncourse: DEMO 199  \nterm: Winter 2027  $/m.test(r.prompt) && !/<title as printed on the exam>/.test(r.prompt) && /come from the instructor's check-in/.test(r.prompt));
    check("D1 the saved author file holds the check-in's details, not the chat assistant's",
      /^exam title: Quiz  $/m.test(r.file || "") && /^course: DEMO 199  $/m.test(r.file || "") && /^term: Winter 2027  $/m.test(r.file || ""), (r.file || "").slice(0, 200));
    check("D1 Author reads them as the check-in's", r.details.title === "Quiz" && r.details.course === "DEMO 199" && r.details.term === "Winter 2027" && r.details.term_code === "WQ 2027", JSON.stringify(r.details));
    check("D1 an earlier file with other details: rewritten from the check-in, the earlier file kept, and Author says so",
      /^exam title: Quiz  $/m.test(r.file2 || "") && /exam title: Something else/.test(r.prev || "") && /exam title, course and term from your check-in/.test(r.fixedLine || ""), r.fixedLine);
    check("no page errors", errs.length === 0, errs.join(" | "));
  } catch (e) { check("the run", false, e && e.stack); }
  finally {
    if (p) try { await p.evaluate(async n => { try { await (await navigator.storage.getDirectory()).removeEntry(n, { recursive: true }); } catch (e) {} }, CASE); } catch (e) {}
    await b.close(); srv.close();
  }
  const bad = results.filter(r => !r.ok).length;
  console.log(bad ? `FAIL: ${bad} of ${results.length}` : `PASS: ${results.length} checks`);
  process.exit(bad ? 1 : 0);
})();
