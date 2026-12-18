// The figure screen, driven as a person drives it: drag a rectangle on the exam, give its question, Use. Both modes.
//
//   node tests/check_figure_screen.js         (Playwright, as check_layout.js; GL_CHROME=<path> runs it with that Chrome)
//
// Step: 1 Author and Print. Addendum 17, P0a, P1, P2, P3. Since b248937 the check-in sends an exam with figures to the
// figure screen before the chat assistant (figureScreen(true)); a rectangle drawn there waited, blue, for its question,
// and Use these figures dropped it without a word, writing "figures": [] (André Knoesen's walk of 0323991, 17 December).
// No test drove the figure screen before this one.
//
// Fixtures: the demo exam only (demo\DEMO101_exam: source\exam_pages.pdf as the instructor's exam, author\author_input.md
// as the chat assistant's file), in the browser's private storage (navigator.storage.getDirectory), one folder per case,
// removed at the end, pass or fail. No instructor's exam file is read.
//   Mode A (before the chat assistant): the check-in says the exam has figures; Box the figures; drag a rectangle on page 3;
//     Use with no question: refused, the rectangle kept, nothing written (P1); type question 3, Add a figure, Use: Q3.png
//     cut, where.json and figures_checked.json hold it; then the chat assistant's file naming figures/Q3.png: the content
//     check shows Q3.png as cut.
//   Mode B (after the chat assistant): the file names figures/Q3.png, no image yet; the figure screen opens on Q3.png;
//     drag its rectangle, Use: the content check shows it.
//   P1 also with no check-in, where the check-in's answer cannot stand in front of the dropped rectangle.
//   P2: the check-in says figures, none boxed: Use is refused with "Your check-in says this exam has figures; none is boxed
//     yet"; "My exam has no figures after all" is recorded (no_figures, and who said it). An empty figures_checked.json
//     from before (the fault) is not taken as "no figures" when the check-in says there are figures.
//   P3: the chat assistant's file names figures/Q9.png, which nobody boxed: Author says so, naming Q9.png, before the
//     content check.
// Serves this folder on http://127.0.0.1:8797, GET only; nothing else is fetched. Ends with PASS or FAIL.
"use strict";
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http");
const ROOT = path.resolve(__dirname, ".."), PORT = 8797, B = `http://127.0.0.1:${PORT}/`;
const results = [];
function check(name, ok, detail) { results.push({ ok: !!ok }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${!ok && detail ? "  (" + detail + ")" : ""}`); }
const CASES = ["fs99_p1nock", "fs99_modeA", "fs99_modeB", "fs99_p2", "fs99_p2old", "fs99_p3"];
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

    // a fresh exam folder in private storage: author\exam.pdf (the demo exam), the check-in's figures answer, optional files
    const setup = (name, figures, extra = {}) => p.evaluate(async ([name, figures, extra]) => {
      const o = await navigator.storage.getDirectory(); try { await o.removeEntry(name, { recursive: true }); } catch (e) {}
      const d = await o.getDirectoryHandle(name, { create: true }), a = await d.getDirectoryHandle("author", { create: true });
      const put = async (dir, n, data) => { const w = await (await dir.getFileHandle(n, { create: true })).createWritable(); await w.write(data); await w.close(); };
      await put(a, "exam.pdf", await (await fetch("demo/DEMO101_exam/source/exam_pages.pdf")).arrayBuffer());
      let input = await (await fetch("demo/DEMO101_exam/author/author_input.md")).text();
      if (extra.input) await put(a, "author_input.md", extra.rename ? input.replace("figures/Q3.png", extra.rename) : input);
      if (extra.checked) await put(a, "figures_checked.json", JSON.stringify(extra.checked));
      if (extra.q3) { const f = await a.getDirectoryHandle("figures", { create: true }); await put(f, "Q3.png", await (await fetch("demo/DEMO101_exam/author/figures/Q3.png")).arrayBuffer()); }
      root = d;
      if (figures === null || typeof GLC === "undefined") { window.CK = null; window.CKV = {}; try { CK = null; CKV = {}; } catch (e) {} } else { const c = GLC.blank(); c.exam.figures = figures; CK = c; CKV = GLS.prefill("print", c); }
      window.__a = a; return true;
    }, [name, figures, extra]);
    const read = (name, file) => p.evaluate(async ([name, file]) => {   // a file in the case's author folder, or null
      let h = await (await navigator.storage.getDirectory()).getDirectoryHandle(name);
      const parts = ("author/" + file).split("/"); try { for (const s of parts.slice(0, -1)) h = await h.getDirectoryHandle(s);
        const f = await (await h.getFileHandle(parts[parts.length - 1])).getFile(); return /\.png$/.test(file) ? f.size : await f.text(); } catch (e) { return null; } }, [name, file]);
    const text = id => p.evaluate(id => { const e = document.getElementById(id); return e ? e.textContent : null; }, id);
    const until = async (fn, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(fn)) return true; await p.waitForTimeout(150); } return false; };
    const pages = () => until(() => document.querySelectorAll("#fsPages canvas").length >= 4);
    // a person's drag on page k (1-based) of the figure screen, in the middle of the page as the window shows it
    const drag = async k => {
      const c = p.locator("#fsPages canvas").nth(k - 1);
      await c.evaluate(el => el.scrollIntoView({ block: "center" })); await p.waitForTimeout(200);
      const bx = await c.boundingBox(); const y0 = Math.max(bx.y, 0) + 0;
      const x1 = bx.x + bx.width * 0.15, x2 = bx.x + bx.width * 0.85, ya = Math.max(bx.y + bx.height * 0.35, 330), yb = Math.min(bx.y + bx.height * 0.6, 640);
      await p.mouse.move(x1, ya); await p.mouse.down(); await p.mouse.move((x1 + x2) / 2, (ya + yb) / 2, { steps: 5 }); await p.mouse.move(x2, yb, { steps: 5 }); await p.mouse.up();
      await p.waitForTimeout(200); return y0;
    };
    const tick = () => p.evaluate(() => { const el = document.getElementById("fsAll"); el.checked = true; el.dispatchEvent(new Event("change", { bubbles: true })); });
    const press = id => p.click("#" + id, { force: true });   // a grey button is pressed too, as a person may: the page says why
    const greyWhy = id => p.evaluate(id => { const e = document.getElementById(id); return e && e.getAttribute("aria-disabled") === "true" ? (e.dataset.why || "") : null; }, id);
    const content = () => until(() => /Check the content/.test(document.getElementById("aTitle").textContent) || /thing\(s\) to send back/.test(document.getElementById("aTitle").textContent), 60000);
    const figShown = name => p.evaluate(n => [...document.querySelectorAll("#aFigs figure")].some(f => f.querySelector("figcaption").textContent.startsWith(n + ",") && /^data:image\//.test(f.querySelector("img").getAttribute("src") || "")), name);

    // ---- Mode A: before the chat assistant
    await setup("fs99_modeA", true); await p.evaluate(() => step0(window.__a));
    await press("s0Box"); const okA = await pages();
    check("P0a mode A: Box the figures shows the exam's 4 pages", okA);
    await drag(3); await tick(); await press("fsUse"); await p.waitForTimeout(800);
    const kept = await text("fsUndo"), w0 = await read("fs99_modeA", "figures_checked.json");
    check("P1 Use with a drawn rectangle that has no question: refused, nothing written, the rectangle still there",
      w0 === null && /blue rectangle/i.test(kept || ""), `figures_checked.json ${w0 === null ? "absent" : "written: " + w0}; undo button: ${kept}`);
    const why = await greyWhy("fsUse"), left = await text("fsLeft");
    check("P1 the refusal names the blue rectangle", /blue rectangle/i.test((why || "") + " " + (left || "")), `why: ${why}; left: ${left}`);
    if (w0 === null) {
      await p.fill("#fsQn", "3"); await press("fsAdd"); await tick(); await press("fsUse");
      await until(() => /Q3\.png/.test((document.getElementById("s0Figs") || {}).textContent || ""));
    }
    const png = await read("fs99_modeA", "figures/Q3.png"), where = await read("fs99_modeA", "figures/where.json"), chk = await read("fs99_modeA", "figures_checked.json");
    check("P1 question 3 given, Use: author\\figures\\Q3.png is cut", png > 1000, `Q3.png ${png} bytes`);
    check("P1 where.json holds Q3.png on page 3", !!where && (JSON.parse(where)["Q3.png"] || {}).page === 3, where);
    check("P1 figures_checked.json lists Q3.png for Question 3", !!chk && JSON.parse(chk).figures.some(f => f.name === "Q3.png" && f.question === 3), chk);
    await p.evaluate(async () => { const a = window.__a, w = await (await a.getFileHandle("author_input.md", { create: true })).createWritable();
      await w.write(await (await fetch("demo/DEMO101_exam/author/author_input.md")).text()); await w.close(); await author(a); });
    const cA = await content();
    check("P0a mode A: the chat assistant's file naming figures/Q3.png reaches the content check", cA && /Check the content/.test(await text("aTitle")), await text("aTitle"));
    check("P0a mode A: the content check shows Q3.png, the figure as cut", await figShown("Q3.png"));

    // ---- P1 without a check-in (an exam made with 1.1): the rectangle is the only thing in the way
    await setup("fs99_p1nock", null); await p.evaluate(() => step0(window.__a));
    await press("s0Box"); await pages(); await drag(3); await tick(); await press("fsUse"); await p.waitForTimeout(800);
    const w1 = await read("fs99_p1nock", "figures_checked.json"), k1 = await text("fsUndo");
    check("P1 no check-in: Use with a rectangle that has no question is refused, nothing written, the rectangle kept",
      w1 === null && /blue rectangle/i.test(k1 || ""), `figures_checked.json ${w1 === null ? "absent" : "written: " + w1}; undo button: ${k1}`);
    check("P1 no check-in: the refusal names the blue rectangle and its page", /blue rectangle on page 3/i.test(((await greyWhy("fsUse")) || "") + " " + ((await text("fsLeft")) || "") + " " + ((await text("fsWarn")) || "")));

    // ---- Mode B: after the chat assistant (no check-in: an exam made with 1.1)
    await setup("fs99_modeB", null, { input: true }); await p.evaluate(() => author(window.__a));
    const okB = await pages();
    check("P0a mode B: the file names Q3.png, no image yet: the figure screen opens on the exam", okB, await text("aTitle"));
    const nowB = await text("fsNow");
    check("P0a mode B: the figure screen is drawing Q3.png", /Q3\.png/.test(nowB || ""), nowB);
    await drag(3); await tick(); await press("fsUse");
    const cB = await content();
    check("P0a mode B: Use reaches the content check", cB && /Check the content/.test(await text("aTitle")), await text("aTitle"));
    check("P0a mode B: the content check shows Q3.png", await figShown("Q3.png"));
    check("P0a mode B: author\\figures\\Q3.png is cut", (await read("fs99_modeB", "figures/Q3.png")) > 1000);

    // ---- P2: the check-in says figures; none boxed
    await setup("fs99_p2", true); await p.evaluate(() => step0(window.__a));
    await press("s0Box"); await pages(); await tick();
    await press("fsUse"); await p.waitForTimeout(600);
    const why2 = await greyWhy("fsUse"), w2 = await read("fs99_p2", "figures_checked.json"), now2 = await text("fsNow");
    check("P2 none boxed, the check-in says figures: Use refused, nothing written", w2 === null && why2 !== null, `why ${why2}; file ${w2}`);
    check("P2 the screen says \"Your check-in says this exam has figures; none is boxed yet\"",
      /Your check-in says this exam has figures; none is boxed yet/.test((now2 || "") + " " + (why2 || "")), now2);
    check("P2 \"Every figure is marked\" is not shown", !/Every figure is marked/.test(await p.evaluate(() => document.getElementById("aFigs").textContent)));
    const hasNone = await p.evaluate(() => !!document.getElementById("fsNone"));
    check("P2 the instructor can say there is none: My exam has no figures after all", hasNone);
    if (hasNone) { await press("fsNone"); await until(() => !!document.getElementById("s0Figs")); }
    const n2 = await read("fs99_p2", "figures_checked.json");
    check("P2 that answer is recorded (no_figures, against the check-in's answer)", !!n2 && JSON.parse(n2).no_figures === true && JSON.parse(n2).figures.length === 0 && /check-in/.test(JSON.parse(n2).note || ""), n2);
    check("P2 step 0 then says no figures, done", /No figures/.test(await text("s0Figs") || ""), await text("s0Figs"));

    // ---- P2: an empty figures_checked.json from before the fix, the check-in saying figures
    await setup("fs99_p2old", true, { checked: { checked_at: "2026-12-18T04:44:35.062Z", figures: [], note: "every page gone through and every figure boxed, in GradeLoop Author" } });
    await p.evaluate(() => step0(window.__a));
    const s0 = await text("s0Figs");
    check("P2 an empty figures list (no no_figures) with the check-in saying figures: not done", /Your check-in says this exam has figures; none is boxed yet/.test(s0 || "") && !/Done/.test(s0 || ""), s0);
    check("P2 and Copy the prompt waits", (await greyWhy("s0Copy")) !== null);

    // ---- P3: the chat assistant's file names figures/Q9.png, which nobody boxed
    await setup("fs99_p3", true, { input: true, rename: "figures/Q9.png", q3: true,
      checked: { checked_at: "2026-12-18T05:00:00.000Z", figures: [{ name: "Q3.png", question: 3, part: null, file: "exam.pdf", page: 3 }], note: "fixture" } });
    await p.evaluate(async () => { const f = await window.__a.getDirectoryHandle("figures"), w = await (await f.getFileHandle("where.json", { create: true })).createWritable();
      await w.write(JSON.stringify({ "Q3.png": { file: "exam.pdf", page: 3, rect_pt: [50, 200, 400, 200] } })); await w.close(); await author(window.__a); });
    await until(() => /Q9\.png/.test(document.getElementById("aTitle").textContent + document.getElementById("aText").textContent), 30000);
    const t3 = await text("aTitle"), x3 = await text("aText");
    check("P3 a figure named but not boxed: Author names figures/Q9.png before the content check", /Q9\.png/.test(t3 + " " + x3) && !/Check the content/.test(t3), `${t3} | ${(x3 || "").slice(0, 160)}`);
    check("P3 the content check is not offered", await p.evaluate(() => document.getElementById("aApprove").classList.contains("hide")));

    check("no page errors", errs.length === 0, errs.join(" | "));
  } catch (e) { check("the run", false, e && e.stack); }
  finally {
    if (p) try { await p.evaluate(async names => { const o = await navigator.storage.getDirectory(); for (const n of names) try { await o.removeEntry(n, { recursive: true }); } catch (e) {} }, CASES); } catch (e) {}
    await b.close(); srv.close();
  }
  const bad = results.filter(r => !r.ok).length;
  console.log(bad ? `FAIL: ${bad} of ${results.length}` : `PASS: ${results.length} checks`);
  process.exit(bad ? 1 : 0);
})();
