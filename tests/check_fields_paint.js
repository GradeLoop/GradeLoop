// Every field the step pages ask for repaints when it changes, and no field the inventory marks red is left plain.
//
//   node tests/check_fields_paint.js         (Playwright, as check_layout.js; GL_CHROME=<path> runs it with that Chrome)
//
// Step: 1 Author and Print, 5 Grade, 6 Return. Invariants: none. Addendum 13, L1 and L2 (the certifier's findings on
// 752c04c): Print's Read the reply stayed grey after the chat assistant's reply was pasted, because that one box had no
// listener; Grade's rubric reply box and Return's last tick were left plain, because their pages never stated them.
// Since then gl_steps.js reads an unstated red field from the field itself (GLS.paint), and each page with red fields
// repaints on every change to them (GLS.watch). This test pastes and ticks the way a person does: the value changes and
// the field's own input or change event fires; nothing else on the page is pressed.
// Serves this folder on http://127.0.0.1:8796, GET only; nothing else is fetched. Ends with PASS or FAIL.
"use strict";
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http");
const ROOT = path.resolve(__dirname, ".."), PORT = 8796, B = `http://127.0.0.1:${PORT}/`;
const results = [];
function check(name, ok, detail) { results.push({ ok: !!ok }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${!ok && detail ? "  (" + detail + ")" : ""}`); }
(async () => {
  const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".woff2": "font/woff2" };
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split("?")[0]); if (p.endsWith("/")) p += "index.html";
    const f = path.join(ROOT, path.normalize(p));
    if (req.method !== "GET" || !f.startsWith(ROOT) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" }); res.end(fs.readFileSync(f));
  });
  await new Promise(r => srv.listen(PORT, "127.0.0.1", r));
  const b = await chromium.launch({ ...(process.env.GL_CHROME ? { executablePath: process.env.GL_CHROME, args: ["--no-sandbox"] } : {}) });
  try {
    const p = await (await b.newContext({ viewport: { width: 1366, height: 768 } })).newPage(), errs = [];
    p.on("pageerror", e => errs.push(e.message));
    await p.route(u => !u.href.startsWith(B), r => r.abort());
    // the colour of a field or button as GLW.need sets it: red ("need"), green ("isdone"), grey (aria-disabled), or plain
    const colour = id => p.evaluate(id => { const el = document.getElementById(id); if (!el) return "missing";
      const t = /^(checkbox|radio)$/.test(el.type) ? (el.closest("label") || el) : el;
      return t.classList.contains("isdone") ? "green" : el.getAttribute("aria-disabled") === "true" ? "grey" : t.classList.contains("need") ? "red" : "plain"; }, id);
    // a paste or a tick: the value changes and the field's own event fires, as when a person does it
    const put = (id, v) => p.evaluate(([id, v]) => { const el = document.getElementById(id);
      if (el.type === "checkbox") { el.checked = !!v; el.dispatchEvent(new Event("change", { bubbles: true })); }
      else { el.value = v; el.dispatchEvent(new Event("input", { bubbles: true })); } }, [id, v]);
    const open = async page => { await p.goto(B + page + "?noauto=1"); await p.waitForTimeout(1200); };

    // L1: Print, Questions. Read the reply is grey until a reply is pasted, then red (the next thing to do)
    await open("GradeLoop_print.html");
    await p.evaluate(() => paintReq());                          // the page's own first paint, as when the Questions step opens
    const before = await colour("qRead"); await put("qReply", "BEGIN QUESTION CHECK\n(an invented reply)"); const after = await colour("qRead");
    check("L1 Print: pasting the reply turns Read the reply from grey to red", before === "grey" && after === "red", `${before} -> ${after}`);
    await put("qReply", ""); const cleared = await colour("qRead");
    check("L1 Print: emptying the reply box turns Read the reply grey again", cleared === "grey", cleared);
    await put("aPasteText", "an invented reply"); const save = await colour("aPasteSave");
    check("L1 Print, Author: pasting the chat's reply turns Save it red", save === "red", save);

    // L2: Grade, a rubric. The reply box is red while empty, green once it holds the reply
    await open("GradeLoop_grade.html");
    await p.evaluate(() => paintGrade());
    const g0 = await colour("sReply"); await put("sReply", "@@SOLUTION invented @@END"); const g1 = await colour("sReply");
    check("L2 Grade: the rubric's reply box (sReply) is red while empty and green once pasted into", g0 === "red" && g1 === "green", `${g0} -> ${g1}`);

    // L2: Return. The last tick is red until ticked, green once ticked
    await open("GradeLoop_return.html");
    await p.evaluate(() => paintRet());
    const r0 = await colour("sentTick"); await put("sentTick", true); const r1 = await colour("sentTick");
    check("L2 Return: Done: the grades and the graded exams are with the students (sentTick) is red until ticked, green once ticked", r0 === "red" && r1 === "green", `${r0} -> ${r1}`);
    check("no page error", errs.length === 0, errs.slice(0, 3).join(" | "));
  } finally { await b.close(); srv.close(); }
  const fail = results.filter(r => !r.ok).length;
  console.log(fail ? `\nFAIL (${fail} of ${results.length} checks)` : `\nPASS (${results.length} checks)`);
  process.exit(fail ? 1 : 0);
})().catch(e => { console.log("FAIL: the test could not run: " + e.message.slice(0, 300)); process.exit(1); });
