// The loop's labels, the board's one "You are here", the exam's name never clipped, Start Author again, and a check-in's
// folder opening on Author (addendum 17, L1 to L6).
//
//   node tests/check_loop_and_author.js [shots-folder]   (Playwright, as check_layout.js; GL_CHROME=<path> runs it with that Chrome)
//
// Step: the board, the door (Home) and 1 Author and Print. With a folder named, it saves the screenshots the order asks for
// (Home and the board at 1100 px, and the board with a long exam name) there; the test needs none of them.
//   L1: on the board and on Home every step's label is below its point, and no label or note overlaps a track or the
//       Gradescope arrow; the board and Home place every label the same way.
//   L2: the board says "You are here" once (its line under the loop), not inside the loop.
//   L3: a long exam name in the loop's middle is never clipped: it fits its box at 1100 px and at 700 px.
//   L4: no step line on Home or Where am I? begins with a lowercase continuation ("then ...").
//   L5: Start Author again keeps the earlier author folder whole under a dated name and opens a new, empty one.
//   L6: a folder holding a check-in but no author folder opens on Author, with no "This folder cannot be used".
// Fixtures: invented check-ins, in the browser's private storage, removed at the end, pass or fail.
// Serves this folder on http://127.0.0.1:8804, GET only.
"use strict";
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http");
const ROOT = path.resolve(__dirname, ".."), PORT = 8804, B = `http://127.0.0.1:${PORT}/`, SHOTS = process.argv[2] || null;
const results = [];
function check(name, ok, detail) { results.push({ ok: !!ok }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${!ok && detail ? "  (" + detail + ")" : ""}`); }
const CASES = ["la99_again", "la99_noauthor"];
const LONG = "FundamentalsofElectromagneticsII_Quiz1_WinterQuarter2027_SectionA02";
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
    p = await (await b.newContext({ viewport: { width: 1100, height: 900 } })).newPage();
    const errs = []; p.on("pageerror", e => errs.push(e.message));
    await p.route(u => !u.href.startsWith(B), r => r.abort());
    // the geometry of a drawn loop: each step's circle and label, each note, in screen pixels
    const geom = sel => p.evaluate(sel => {
      const fig = document.querySelector(sel), box = e => { const r = e.getBoundingClientRect(); return { x: r.left, y: r.top, w: r.width, h: r.height }; };
      const steps = [...fig.querySelectorAll(".st")].map(g => ({ id: g.dataset.step, c: box(g.querySelector("circle")), t: box(g.querySelector("text.t")), d: g.querySelector("text.d") ? box(g.querySelector("text.d")) : null }));
      const marks = [...fig.querySelectorAll("text.mark")].map(t => ({ text: t.textContent, b: box(t) }));
      // the tracks and the arrow, sampled along their length
      const lines = [...fig.querySelectorAll("path.seg, path.fork")].map(pa => { const L = pa.getTotalLength(), m = pa.getScreenCTM(), pts = [];
        for (let k = 0; k <= 200; k++) { const q = pa.getPointAtLength(L * k / 200); pts.push({ x: q.x * m.a + q.y * m.c + m.e, y: q.x * m.b + q.y * m.d + m.f }); }
        return { cls: pa.getAttribute("class"), pts, w: (parseFloat(getComputedStyle(pa).strokeWidth) || 4) * m.a }; });
      const mb = fig.querySelector(".midbox"), nb = mb && mb.querySelector("b");
      return { steps, marks, lines, mid: mb ? { text: mb.textContent, bScroll: nb ? nb.scrollWidth : 0, bClient: nb ? nb.clientWidth : 0, sh: mb.scrollHeight, ch: mb.clientHeight } : null, html: fig.innerHTML };
    }, sel);
    const hits = (bx, L) => L.pts.some(q => q.x >= bx.x - L.w / 2 && q.x <= bx.x + bx.w + L.w / 2 && q.y >= bx.y - L.w / 2 && q.y <= bx.y + bx.h + L.w / 2);
    const clear = G => { const bad = [];
      for (const s of G.steps) for (const [k, bx] of [["label", s.t], ["line", s.d]]) if (bx) for (const L of G.lines) if (hits(bx, L)) bad.push(`${s.id} ${k} meets ${L.cls}`);
      for (const m of G.marks) for (const L of G.lines) if (L.cls !== "fork" || !/Gradescope/.test(m.text)) if (hits(m.b, L)) bad.push(`"${m.text}" meets ${L.cls}`);
      return bad; };
    const below = G => G.steps.filter(s => s.id !== "checkin" && s.id !== "names").every(s => s.t.y >= s.c.y + s.c.h - 1);
    const board = async (name, width) => p.evaluate(([name]) => { let f = document.getElementById("tb"); if (!f) { f = document.createElement("figure"); f.id = "tb"; document.body.prepend(f); }
      f.dataset.drawn = ""; GLW.drawLoop(f, { mode: "board", here: "author", S: { path: ["checkin", "author", "examday", "scan", "names", "reader", "grade", "return"], items: [], title: name, name } }); }, [name]);

    // ---- Home (the door)
    await p.goto(B + "index.html?noauto=1"); await p.waitForTimeout(1200);
    const H = await geom("#doorLoop");
    if (SHOTS) await (await p.$("#doorLoop")).screenshot({ path: path.join(SHOTS, "L_home_1100.png") });
    // ---- the board
    await p.goto(B + "GradeLoop_checkin.html?noauto=1"); await p.waitForTimeout(1200);
    await board("DEMO 101 Final Exam, Winter 2027"); await p.waitForTimeout(300);
    const Bd = await geom("#tb");
    if (SHOTS) await (await p.$("#tb")).screenshot({ path: path.join(SHOTS, "L_board_1100.png") });
    check("L1 Home: every label of the top and bottom rows is below its point", below(H), JSON.stringify(H.steps.map(s => [s.id, Math.round(s.c.y + s.c.h), Math.round(s.t.y)])));
    check("L1 the board: the same placement", below(Bd), JSON.stringify(Bd.steps.map(s => [s.id, Math.round(s.c.y + s.c.h), Math.round(s.t.y)])));
    const cH = clear(H), cB = clear(Bd);
    check("L1 Home: no label, small line or note meets a track or the Gradescope arrow", !cH.length, cH.join("; "));
    check("L1 the board: no label, small line or note meets a track or the Gradescope arrow", !cB.length, cB.join("; "));
    check("L2 the board's loop does not say You are here (its line under the loop does)", !/You are here/.test(Bd.html), Bd.mid && Bd.mid.text);
    // ---- L3: a long name, at 1100 px and at 700 px
    await board(LONG); await p.waitForTimeout(300); const G1 = await geom("#tb");
    if (SHOTS) await (await p.$("#tb")).screenshot({ path: path.join(SHOTS, "L_board_longname_1100.png") });
    await p.setViewportSize({ width: 700, height: 900 }); await board(LONG + " "); await board(LONG); await p.waitForTimeout(300); const G2 = await geom("#tb");
    if (SHOTS) await (await p.$("#tb")).screenshot({ path: path.join(SHOTS, "L_board_longname_700.png") });
    await p.setViewportSize({ width: 1100, height: 900 });
    const fits = G => G.mid && G.mid.bScroll <= G.mid.bClient + 1 && G.mid.sh <= G.mid.ch + 1;
    check("L3 a long exam name fits the loop's middle at 1100 px (wrapped or smaller, never clipped)", fits(G1), JSON.stringify(G1.mid));
    check("L3 and at 700 px", fits(G2), JSON.stringify(G2.mid));
    check("L3 the whole name is there", G1.mid.text.replace(/\s/g, "").includes(LONG) && G2.mid.text.replace(/\s/g, "").includes(LONG));
    // ---- L4
    const ws = fs.readFileSync(path.join(ROOT, "gl_workspace.js"), "utf8");
    check("L4 no step line begins with a lowercase \"then\" after its title", !/detail: [^\n]*"then put/.test(ws) && /"put the class list \(or your learning system's export\) in <code>classlist<\/code>, and the scanner's PDFs in <code>scans<\/code>"/.test(ws));
    // ---- L5 and L6, on Print
    await p.goto(B + "GradeLoop_print.html?noauto=1"); await p.waitForTimeout(1500);
    const r = await p.evaluate(async () => {
      const out = {}, o = await navigator.storage.getDirectory();
      const put = async (dir, n, data) => { const w = await (await dir.getFileHandle(n, { create: true })).createWritable(); await w.write(data); await w.close(); };
      const list = async (dir, pre = "") => { const a = []; for await (const [n, h] of dir.entries()) { if (h.kind === "directory") a.push(...await list(h, pre + n + "/")); else a.push(pre + n + ":" + (await h.getFile()).size); } return a.sort(); };
      const ck = () => { const c = GLC.blank(); c.exam.course = "DEMO 199"; c.exam.title = "Quiz"; c.exam.term = "Winter 2027"; c.exam.figures = false; return JSON.stringify(c); };
      // L5
      try { await o.removeEntry("la99_again", { recursive: true }); } catch (e) {}
      let d = await o.getDirectoryHandle("la99_again", { create: true }); await put(d, "checkin.json", ck());
      let a = await d.getDirectoryHandle("author", { create: true }); await put(a, "author_input.md", "# an earlier attempt\n"); await put(a, "exam.pdf", new Uint8Array(1234));
      const f = await a.getDirectoryHandle("figures", { create: true }); await put(f, "Q1.png", new Uint8Array(77)); await put(f, "where.json", "{}");
      root = d; CK = await GLW.checkin(d); CKV = GLS.prefill("print", CK); await step0(a);
      out.before = await list(a);   // as step 0 left it
      document.getElementById("aAgain").click(); await new Promise(res => setTimeout(res, 1500));
      const dirs = []; for await (const [n, h] of d.entries()) if (h.kind === "directory") dirs.push(n);
      out.dirs = dirs.sort(); const kept = dirs.find(n => /^author_\d{4}-\d\d-\d\d_\d{4}$/.test(n));
      out.kept = kept ? await list(await d.getDirectoryHandle(kept)) : null; out.fresh = await list(await d.getDirectoryHandle("author"));
      out.msg = document.getElementById("aText").textContent; out.title = document.getElementById("aTitle").textContent;
      // L6
      try { await o.removeEntry("la99_noauthor", { recursive: true }); } catch (e) {}
      d = await o.getDirectoryHandle("la99_noauthor", { create: true }); await put(d, "checkin.json", ck()); await put(d, "agreement.html", "<p>an invented agreement</p>");
      root = d; authorPassed = false; await check();
      out.l6 = { title: document.getElementById("aTitle").textContent, err: document.getElementById("err1").textContent, author: await d.getDirectoryHandle("author").then(() => true, () => false),
                 shown: !document.getElementById("vA").classList.contains("hide") };
      return out;
    });
    check("L5 Start Author again keeps the earlier author folder whole, under a dated name", JSON.stringify(r.kept) === JSON.stringify(r.before), JSON.stringify({ dirs: r.dirs, kept: r.kept, before: r.before }));
    check("L5 and opens a new author folder at step 0, saying where the earlier one is", /^Author, step 0/.test(r.title) && /Started again\. Your earlier author folder is kept as author_\d{4}-\d\d-\d\d_\d{4}\./.test(r.msg)
      && !r.fresh.some(x => /author_input\.md|exam\.pdf|Q1\.png/.test(x)), `${r.title} | ${r.msg.slice(0, 120)} | ${JSON.stringify(r.fresh)}`);
    check("L6 a folder with a check-in and no author folder opens on Author, with no \"This folder cannot be used\"",
      r.l6.shown && /^Author, step 0/.test(r.l6.title) && !/cannot be used/.test(r.l6.err) && r.l6.author, JSON.stringify(r.l6));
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
