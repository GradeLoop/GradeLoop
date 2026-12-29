// Check Grade's board in the browser, with one grader and with several (docs/RELEASE_NEXT_INTERFACE.md, G8 and C10):
// F12 (the board's sentence) and F13 (a question opened from the board, and its rubric).
//
//   cd <the GradeLoop folder>
//   node tests/check_grade_board.js         (Playwright, one worker)
//
// The fixture, in the browser's private storage, removed at the end, pass or fail: two invented exam folders, alike but for
// the check-in's graders (1, the instructor; and 3). Each holds three questions with approved rubrics and the cut-out answers
// (exam.crops) of three invented booklets, 991 to 993, drawn here. No request leaves the test machine.
// Serves this folder on http://127.0.0.1:8817, GET only.
"use strict";
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http");
const ROOT = path.resolve(__dirname, ".."), PORT = 8817, B = `http://127.0.0.1:${PORT}/`;
const CASES = [["gb99_one", 1, "one grader"], ["gb99_three", 3, "assistant graders"]];
const results = [];
function check(name, ok, detail) { results.push({ ok: !!ok }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${!ok && detail ? "  (" + detail + ")" : ""}`); }

(async () => {
  const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm", ".css": "text/css", ".json": "application/json", ".woff2": "font/woff2", ".png": "image/png" };
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split("?")[0]); if (p.endsWith("/")) p += "index.html";
    const f = path.join(ROOT, path.normalize(p));
    if (req.method !== "GET" || !f.startsWith(ROOT) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" }); res.end(fs.readFileSync(f));
  });
  await new Promise(r => srv.listen(PORT, "127.0.0.1", r));
  const b = await chromium.launch();
  let p = null;
  try {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
    await ctx.route(u => !u.href.startsWith(B), r => r.abort());
    p = await ctx.newPage(); p.setDefaultTimeout(15000);
    const errs = []; p.on("pageerror", e => errs.push((e.stack || e.message).split("\n").slice(0, 3).join(" ")));
    p.on("dialog", d => d.accept().catch(() => {}));      // the browser's own question on leaving a question that is open
    const until = async (fn, arg, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(fn, arg)) return true; await p.waitForTimeout(100); } return false; };
    const vis = id => { const e = document.getElementById(id); return !!e && !e.classList.contains("hide"); };
    const openCase = async name => {      // Grade, opened afresh on the assessment folder, as far as its question table
      await p.goto(B + "GradeLoop_grade.html?noauto=1"); await p.waitForTimeout(800);
      await p.evaluate(async n => { document.getElementById("grader").value = "A. Tester99"; await openFolder(await (await navigator.storage.getDirectory()).getDirectoryHandle(n), "exam"); }, name);
      await until(vis, "v6"); };
    const toBoard = async () => { await p.click("#toGrade"); await until(vis, "v2"); await until(() => document.querySelectorAll("#board tr").length >= 3); };
    const claims = name => p.evaluate(async n => { const out = []; for await (const [k] of (await (await (await (await navigator.storage.getDirectory()).getDirectoryHandle(n)).getDirectoryHandle("grading")).getDirectoryHandle("checkout")).entries()) out.push(k); return out; }, name);

    await p.goto(B + "GradeLoop_grade.html?noauto=1"); await p.waitForTimeout(800);
    for (const [name, count] of CASES) await p.evaluate(async ([n, count]) => {
      const o = await navigator.storage.getDirectory(); try { await o.removeEntry(n, { recursive: true }); } catch (e) {}
      const d = await o.getDirectoryHandle(n, { create: true }), sub = (x, m) => x.getDirectoryHandle(m, { create: true });
      const put = async (dir, m, data) => { const w = await (await dir.getFileHandle(m, { create: true })).createWritable(); await w.write(data); await w.close(); };
      const c = GLC.blank(); Object.assign(c.persona, { name: "A. Tester99", chat_assistants: ["Claude", "Gemini"] });
      Object.assign(c.exam, { course: "DEMO 101", title: "Final Exam", term: "Winter 2027", folder_name: n }); Object.assign(c.exam.printing, { students: 3, extra_copies: 0 });
      GLC.settle(c); GLC.aiSettle(c);
      const sig = { signed_by: "A. Tester99", signed_at: "2026-12-21T09:00:00-08:00" }, html = GLC.agreementHTML(c, sig); c.agreement = { ...sig, sha256: await GLC.sha256(html) };
      await put(d, "agreement.html", html); await put(d, "checkin.json", JSON.stringify(c));
      const g = await sub(d, "grading"), cr = await sub(g, "crops"), rb = await sub(g, "rubric");
      const boxes = ["Q1", "Q2", "Q3", ...(count > 1 ? ["Q4"] : [])].map((name, i) => ({ name, points: 10, page: 3, rect_mm: [15, 80, 200, 180], region_id: "q0" + i, text: "An invented question." }));
      await put(await sub(g, "exam"), "exam.json", JSON.stringify({ code: "GB99", course: "DEMO 101", pages: 4, identity: [1, 2], crops: "crops", boxes }));
      // who grades (E107): with Q4 given to an assistant grader there is check-out; with every question the instructor's, none
      await put(await sub(d, "record"), "who_grades.json", JSON.stringify({ gradeloop_who_grades: 1, graders: Object.fromEntries(boxes.map((b, i) => ["q0" + i, i === 3 ? "Sam" : ""])), assistant_graders_see: count > 1 ? "both" : null,
        chosen_by: "A. Tester99", chosen_at: "2026-12-21T09:00:00-08:00", saved_by: "A. Tester99", saved_at: "2026-12-21T09:00:00-08:00", history: [] }));
      const cv = document.createElement("canvas"); cv.width = 740; cv.height = 400; const x = cv.getContext("2d");
      for (const bk of ["991", "992", "993"]) { const bd = await sub(cr, bk);
        for (const u of boxes) { x.fillStyle = "#fff"; x.fillRect(0, 0, 740, 400); x.fillStyle = "#000"; x.font = "48px serif"; x.fillText(`invented ${bk} ${u.name}`, 40, 120);
          await put(bd, u.region_id + ".png", await new Promise(r => cv.toBlob(r, "image/png"))); } }
      for (const [i, u] of boxes.entries()) await put(rb, `q0${i}.json`, JSON.stringify({ question: u.name, points: 10, mode: "add", answer: "42", status: "approved", approved_by: "A. Tester99", approved_at: "2026-12-21T09:00:00Z",
        items: [{ id: "i1", text: "invented item", pts: 10 }, { id: "none", text: "Nothing worth credit", pts: 0 }] }));
    }, [name, count]);

    // every answer read a little slower, so Done can be pressed while a question loads; nothing else about the page changes
    const slow = ms => p.evaluate(ms => { if (window.__slow === undefined) { const o = window.createImageBitmap; window.createImageBitmap = async (...a) => { await new Promise(r => setTimeout(r, window.__slow)); return o(...a); }; } window.__slow = ms; }, ms);
    const cards = () => p.evaluate(() => ({ held, title: document.getElementById("qTitle").textContent.slice(0, 2), n: document.querySelectorAll("#grid .card").length, v3: !document.getElementById("v3").classList.contains("hide"), v2: !document.getElementById("v2").classList.contains("hide") }));
    const csv = (name, q) => p.evaluate(async ([n, q]) => { try { const g = await (await (await navigator.storage.getDirectory()).getDirectoryHandle(n)).getDirectoryHandle("grading");
      return (await (await (await (await g.getDirectoryHandle("results")).getFileHandle(q + ".csv")).getFile()).text()).trim().split("\n").slice(1); } catch (e) { return []; } }, [name, q]);
    for (const [name, count, who] of CASES) {
      const one = count === 1, take = i => one ? `[data-grade="${i}"]` : `[data-take="${i}"]`, e0 = errs.length;
      let e1 = e0; const clean = () => { const x = errs.slice(e1); e1 = errs.length; return x; };
      await openCase(name); await toBoard();

      // ---- F12: the board's words
      const brd = await p.evaluate(() => ({ text: document.getElementById("v2").innerText, sentence: document.getElementById("boardText").textContent, take: document.querySelectorAll("[data-take]").length,
        states: [...document.querySelectorAll("#board [data-state]")].map(r => r.getAttribute("data-state")) }));
      if (one) check("F12 one grader: nowhere on the board \"check out\", \"free\" or \"you have\"; the sentence says \"available\"; no [data-take]",
        !/check(ed|ing|s)?[ -]?out|\bfree\b|you have/i.test(brd.text) && /Press Grade in the row of an available question\./.test(brd.sentence) && brd.take === 0 && brd.states.every(x => x === "available"), JSON.stringify(brd));
      else check("F12 with an assistant grader: check-out stays, and the sentence says \"available\", not \"free\" (G8)",
        /Check out an available question to grade it\./.test(brd.sentence) && !/\bfree\b/.test(brd.text) && brd.take === 3, JSON.stringify(brd));

      // ---- F13: opened from the board
      await p.evaluate(() => { window.__msg = []; new MutationObserver(() => window.__msg.push(document.getElementById("claimMsg").textContent)).observe(document.getElementById("claimMsg"), { childList: true, characterData: true, subtree: true }); });
      await p.click(take(0)); await p.waitForTimeout(300);
      const other = await p.evaluate(s => { const e = document.querySelector(s); return e.getAttribute("aria-disabled"); }, take(1));
      check(`F13 ${who}: while a question opens, the other rows' buttons are grey, so a second press opens nothing`, other === "true", String(other));
      const opened = await until(() => document.querySelectorAll("#grid .card").length === 3), msg = await p.evaluate(() => window.__msg.join(" | "));
      const qv = await p.evaluate(() => ({ title: document.getElementById("qTitle").textContent, lab: document.querySelector("#qText .lab").textContent, pts: (document.getElementById("v3").querySelector("#qText").textContent + document.getElementById("qTitle").textContent).match(/10 points/g) }));
      check(`F13 ${who}: the title names Q1 alone, the line above the question says "The question", and with no picture the points stand there once (E170)`, /^Q1 rubric:/.test(qv.title) && qv.lab === "10 pointsThe question" && qv.pts.length === 1, JSON.stringify(qv));
      let pe = clean();
      check(`F13 ${who}: the row's button opens Q1 with its three answer cards, with no page error`, opened && !pe.length, pe.join(" | "));
      check(`F12 ${who}: while Q1 opens, the board says ${one ? "\"Opening Q1\", with no check-out" : "\"Checking out Q1\""}`, one ? /Opening Q1/.test(msg) && !/check/i.test(msg) : /Checking out Q1/.test(msg), msg);
      await p.click("#c0 [data-it=\"i1\"]"); await p.waitForTimeout(300); await p.click("#handBack"); await until(vis, "v2");
      await until(() => document.querySelectorAll("#board tr").length >= 3 && !document.querySelector("#board [aria-disabled]"));

      // ---- F13: Done pressed while the answers still load
      await slow(700); await p.click(take(1)); await until(vis, "v3"); await p.waitForTimeout(300); await p.click("#handBack"); await until(vis, "v2"); await p.waitForTimeout(3500);
      const back = await cards(), left = await claims(name); pe = clean();
      check(`F13 ${who}: Done pressed while Q2's answers load: back on the board, Q2 not held, its claim gone, no page error`, !pe.length && back.v2 && !back.v3 && back.held === null && !left.length, JSON.stringify({ back, left, pe }));

      // ---- F13: the same, and another question opened at once: the first loading, which ends last here, must not reach the second
      await slow(3500); await p.click(take(1)); await until(vis, "v3"); await p.waitForTimeout(300); await p.click("#handBack"); await until(vis, "v2"); await slow(0);
      await until(s => !!document.querySelector(s) && !document.querySelector("#board [aria-disabled]"), take(2)); await p.click(take(2)); await until(vis, "v3");
      await until(() => document.querySelectorAll("#grid .card").length === 3); await p.waitForTimeout(3500);
      const third = await cards(); await p.click("#c1 [data-it=\"i1\"]").catch(() => {}); await p.waitForTimeout(500);
      const q1 = await csv(name, "q01"), q2 = await csv(name, "q02"); pe = clean();
      check(`F13 ${who}: Q2 handed back while loading, then Q3 opened: Q3's cards, and Q3's grade in Q3's results file only, no page error`,
        !pe.length && third.held === 2 && third.title === "Q3" && third.n === 3 && q1.length === 0 && q2.length === 1 && /^992,/.test(q2[0]), JSON.stringify({ third, q1, q2, pe }));
      await p.click("#handBack"); await until(vis, "v2");

      // ---- F13: Change the rubric, from the board's own Rubrics and who grades what, after grading
      await p.click("#toPlan"); await p.waitForTimeout(150); if (await p.isVisible("#toPlanYes")) await p.click("#toPlanYes"); await until(vis, "v6"); await p.click('[data-rub="0"]'); await until(vis, "v5"); await p.waitForTimeout(800);
      const rub = await p.evaluate(() => ({ title: document.getElementById("rTitle").textContent, by: document.getElementById("rBy").value, ans: document.getElementById("rAns").value })); 
      await p.click("#rBack"); await until(vis, "v6"); await toBoard(); await p.click(take(0)); const again = await until(() => document.querySelectorAll("#grid .card").length === 3);
      const g0 = await csv(name, "q00"); pe = clean();
      check(`F13 ${who}: Change the rubric opens Q1's rubric editor; back on the board, Q1 opens again with its cards and its grade, no page error`,
        !pe.length && /^Rubric: Q1( \(|$)/.test(rub.title) && rub.by === "A. Tester99" && rub.ans === "42" && again && g0.length === 1, JSON.stringify({ rub, again, g0, pe }));
      await p.click("#handBack"); await until(vis, "v2");

      // ---- the assessment folder used without a check-in's plan page: Change the rubric is on the row itself (the grading folder)
      await p.goto(B + "GradeLoop_grade.html?noauto=1&settle=1"); await p.waitForTimeout(800);
      await p.evaluate(async n => { document.getElementById("grader").value = "A. Tester99"; await openFolder(await (await (await navigator.storage.getDirectory()).getDirectoryHandle(n)).getDirectoryHandle("grading"), "folder"); }, name);
      await until(() => !!document.querySelector('#board [data-rub="0"]')); await p.click('#board [data-rub="0"]');
      const ed = await until(vis, "v5", 30000); pe = clean();
      check(`F13 ${who}: in the grading folder, the row's Change the rubric opens the rubric editor, no page error`, ed && !pe.length, pe.join(" | "));
      await p.click("#rBack"); await until(vis, "v2");
      check(`${who}: no page errors`, errs.length === e0, errs.slice(e0).join(" || "));
    }
  } catch (e) { check("the run", false, e && e.stack); }
  finally {
    if (p) try { await p.goto(B + "GradeLoop_grade.html?noauto=1"); await p.evaluate(async ns => { for (const n of ns) try { await (await navigator.storage.getDirectory()).removeEntry(n, { recursive: true }); } catch (e) {} }, CASES.map(c => c[0])); } catch (e) {}
    await b.close(); srv.close();
  }
  const bad = results.filter(r => !r.ok).length;
  console.log(bad ? `FAIL: ${bad} of ${results.length}` : `PASS: ${results.length} checks`);
  process.exit(bad ? 1 : 0);
})();
