// Solutions and rubrics, one stage before the exam is given, and the gate after scan-in (addendum 18, S1 to S5; rulings
// register E2, E3, E10).
//
//   node tests/check_solutions.js         (Playwright, as check_layout.js; GL_CHROME=<path> runs it with that Chrome)
//
// Fixtures, in the browser's private storage, removed at the end, pass or fail: an invented check-in (graded in GradeLoop,
// chat assistants Claude and Gemini) and the demo exam's files (exam\exam.json, author\author_input.md, the print file,
// the demo rubrics' final answers and items as the chat assistants' replies). No instructor's exam is read.
//   S1 The stage on the demo exam, as a person does it: A, one solve reply; B, one check reply (one disagreement, listed
//      alone, settled by the instructor); C, one drafting reply; D, one approval for the whole exam. Three pastes and one
//      approval; the rubrics are in grading\rubric, approved, and the approval is in the record of use's file.
//   S2 Its place: after Print file, before Exam day: the board's Continue and Where am I? open Grade on it.
//   S3 Put off: recorded in the assessment folder with who and when, and shown on the board.
//   E14 After the whole-exam approval, an edit to one question's rubric, saved, leaves it not approved and the gate names it;
//      approving it again records name and time, on the rubric and in solutions_approval.json, and the record of use.
//   K1 A check-in that scores by taking off: the stage starts on it, and every rubric it approves takes off.
//   S6 Put off and the exam scanned in (the gate narrowed, S6): Check for names runs, by the mouse; the AI assistance step's Read runs
//      and keeps its readings; Suggest is grey and the page names the questions not approved; grading and grader packages
//      wait; once approved, Suggest runs. Stand-ins answer for the local model and the online service: no real call.
//   S4 (as before) The gate: grading and grader packages each refuse
//      and say why (the questions not approved named on the page); approving opens them. Sort and match keeps the rubrics.
// Serves this folder on http://127.0.0.1:8806, GET only.
"use strict";
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http");
const ROOT = path.resolve(__dirname, ".."), PORT = 8806, B = `http://127.0.0.1:${PORT}/`;
const results = [];
function check(name, ok, detail) { results.push({ ok: !!ok }); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${!ok && detail ? "  (" + detail + ")" : ""}`); }
const CASES = ["sr99_stage", "sr99_defer", "sr99_sub"];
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
    const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } });
    // a disk that is full for the files window.__full names, under every page's own code (order of 27 December 2026, 18:30)
    await ctx.addInitScript(() => { const P = FileSystemFileHandle.prototype, o = P.createWritable; P.createWritable = async function (...a) { if (window.__full && window.__full(this.name)) throw new DOMException("invented", "QuotaExceededError"); return o.apply(this, a); }; });
    p = await ctx.newPage();
    const errs = []; p.on("pageerror", e => errs.push(e.message));
    await p.route(u => !u.href.startsWith(B), r => r.abort());
    const open = async page => { await p.goto(B + page + "?noauto=1"); await p.waitForTimeout(1200); };
    const until = async (fn, arg, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(fn, arg)) return true; await p.waitForTimeout(150); } return false; };
    // the demo's answers and items, as the chat assistants would reply
    const rub = [0, 1, 2, 3, 4].map(i => JSON.parse(fs.readFileSync(path.join(ROOT, `demo/DEMO101_rubrics/rubric/q0${i}.json`), "utf8")));
    const names = rub.map(r => r.question);
    const solveReply = rub.map(r => `@@QUESTION ${r.question}\n@@SOLUTION\nWorked out step by step.\n@@ANSWER\n${r.answer}\n@@NOTES\nnone`).join("\n") + "\n@@END";
    const checkReply = rub.map((r, i) => `@@QUESTION ${r.question}\n@@VERDICT\n${i === 0 ? "disagree" : "agree"}\n@@REASON\n${i === 0 ? "The current should be 1.2 A, not 1 A (invented disagreement)." : "Correct."}`).join("\n") + "\n@@END";
    const draftReply = rub.map(r => `@@QUESTION ${r.question}\n@@CHECK\nSame result.\n@@MATCH yes\n@@SOLUTION\nShort solution.\n` + r.items.filter(it => it.id !== "none").map(it => `@@ITEM ${Math.abs(it.pts)} | ${it.text}`).join("\n")).join("\n") + "\n@@END";

    // a fresh assessment folder: the check-in, the print file's exam.json, the author input and the print file
    await open("GradeLoop_grade.html");
    const setup = (name, scoring = "add") => p.evaluate(async ([name, scoring]) => {
      const o = await navigator.storage.getDirectory(); try { await o.removeEntry(name, { recursive: true }); } catch (e) {}
      const d = await o.getDirectoryHandle(name, { create: true });
      const put = async (dir, n, data) => { const w = await (await dir.getFileHandle(n, { create: true })).createWritable(); await w.write(data); await w.close(); };
      const sub = async (dir, n) => dir.getDirectoryHandle(n, { create: true });
      const c = GLC.blank(); c.exam.course = "DEMO 101"; c.exam.title = "Final Exam"; c.exam.term = "Winter 2027"; c.exam.folder_name = name; c.persona.chat_assistants = ["Claude", "Gemini"]; c.grading.scoring = scoring; c.grading.grade_in = "gradeloop";
      const sig = { signed_by: "Dr. Test99", signed_at: "2026-12-18T09:00:00-08:00" }, html = GLC.agreementHTML(c, sig); c.agreement = { ...sig, sha256: await GLC.sha256(html) };
      await put(d, "agreement.html", html); await put(d, "checkin.json", JSON.stringify(c));
      await put(await sub(d, "exam"), "exam.json", await (await fetch("demo/DEMO101_exam/exam/exam.json")).text());
      await put(await sub(d, "author"), "author_input.md", await (await fetch("demo/DEMO101_exam/author/author_input.md")).text());
      await put(await sub(d, "source"), "exam_pages.pdf", await (await fetch("demo/DEMO101_exam/source/exam_pages.pdf")).arrayBuffer());
      await put(await sub(d, "print"), "print_DEMO101FN_LEGAL.pdf", await (await fetch("demo/DEMO101_exam/print/print_DEMO101FN_LEGAL.pdf")).arrayBuffer());
      window.__d = d; return true; }, [name, scoring]);
    const status = name => p.evaluate(async name => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle(name);
      const S = await GLW.examStatus(d), it = S.items.find(x => x.id === "solutions") || null, n = await GLW.nextStep(d);
      const B2 = GLC.board(await GLW.checkin(d), S);
      return { it: it && { done: it.done, optional: !!it.optional, title: it.title, detail: it.detail }, here: GLW.hereStep(S, S.path || null), next: { id: n.id, name: n.name, href: n.href },
        board: { name: B2.continueName, page: B2.page }, order: S.items.map(x => x.id) }; }, name);
    const rubrics = name => p.evaluate(async name => { const g = await (await (await navigator.storage.getDirectory()).getDirectoryHandle(name)).getDirectoryHandle("grading").catch(() => null);
      const out = []; for (let i = 0; i < 5; i++) { try { out.push(JSON.parse(await (await (await (await g.getDirectoryHandle("rubric")).getFileHandle("q0" + i + ".json")).getFile()).text())); } catch (e) { out.push(null); } } return out; }, name);
    const fileOf = (name, f) => p.evaluate(async ([name, f]) => { try { return await (await (await (await (await navigator.storage.getDirectory()).getDirectoryHandle(name)).getFileHandle(f)).getFile()).text(); } catch (e) { return null; } }, [name, f]);
    const type = (id, v) => p.evaluate(([id, v]) => { const el = document.getElementById(id); el.value = v; el.dispatchEvent(new Event("input", { bubbles: true })); }, [id, v]);
    const press = id => p.evaluate(id => { const el = document.getElementById(id); if (!el) return "missing"; if (el.getAttribute("aria-disabled") === "true") return "grey: " + el.dataset.why; el.click(); return "pressed"; }, id);
    const greyWhy = id => p.evaluate(id => { const el = document.getElementById(id); return el && el.getAttribute("aria-disabled") === "true" ? (el.dataset.why || "") : null; }, id);

    // ---------------------------------------------------------------- S1, S2: the stage before the exam
    await setup("sr99_stage");
    const s0 = await status("sr99_stage");
    check("S2 after Print file, the solutions and rubrics come next, before Exam day", s0.it && !s0.it.done && !s0.it.optional && s0.order.indexOf("solutions") === s0.order.indexOf("print") + 1 && s0.order.indexOf("solutions") < s0.order.indexOf("inputs"), JSON.stringify(s0));
    check("S2 Where am I?'s Continue and the board's Continue open Grade on it", s0.next.id === "solutions" && /GradeLoop_grade\.html/.test(s0.next.href) && /GradeLoop_grade\.html/.test(s0.board.page) && s0.board.name === "Solutions and rubrics", JSON.stringify([s0.next, s0.board]));
    await p.evaluate(async () => { document.getElementById("grader").value = "Dr. Test99"; await openFolder(window.__d, "exam"); });
    await until(() => !!document.getElementById("exA"));
    const pre = await p.evaluate(() => ({ PRE, plan: document.getElementById("plan").classList.contains("hide"), toGrade: document.getElementById("toGrade").classList.contains("hide"), exA: !!document.getElementById("exA"), line: document.getElementById("taskNow").textContent }));
    check("S1 Grade opens on the assessment folder before scan-in: the stage only, no grading", pre.PRE && pre.plan && pre.toGrade && pre.exA && /Now: Solutions and rubrics/.test(pre.line), JSON.stringify(pre));
    // A: one solve reply
    await type("exWho1", "Claude"); await press("exCopy1"); await type("exReply1", solveReply); const pA = await press("exUse1");
    await until(() => !!document.getElementById("exK") && !document.getElementById("exK").classList.contains("locked"));
    // B: one check reply, by the other chat assistant
    await type("exWhoK", "Gemini"); await press("exCopyK"); await type("exReplyK", checkReply); const pB = await press("exUseK");
    await until(() => /To settle: Q1 /.test(document.getElementById("exBox").textContent));
    const afterB = await p.evaluate(() => document.getElementById("exBox").textContent.match(/To settle: [^.]*\./) ? document.getElementById("exBox").textContent.match(/To settle: [^.]*\./)[0] : "");
    const rB = await rubrics("sr99_stage");
    check("S1 B: only the disagreement is listed for the instructor (To settle: Q1); the agreed solutions are checked by the checking chat assistant",
      /^To settle: Q1 \(below\)\.$/.test(afterB) && rB.slice(1).every(r => r && r.solved && r.solved.checked_by && r.solved.check && r.solved.check.verdict === "agree" && r.solved.check.chat === "Gemini") && rB[0] && !rB[0].solved.checked_by && rB[0].solved.check.verdict === "disagree",
      `${pA} ${pB} ${afterB} ${JSON.stringify(rB.map(r => r && r.solved && r.solved.check && r.solved.check.verdict))}`);
    // the instructor settles it: keeps the final answer
    await p.evaluate(() => { const cb = document.querySelector('[data-excheck="0"]'); cb.checked = true; cb.dispatchEvent(new Event("change", { bubbles: true })); });
    await until(() => !!document.getElementById("exWho2"));
    // C: one drafting reply
    await type("exWho2", "Gemini"); await press("exCopy2"); await type("exReply2", draftReply); const pC = await press("exUse2");
    await until(() => !!document.getElementById("exApproveAll") && document.getElementById("exApproveAll").getAttribute("aria-disabled") !== "true");
    const rC = await rubrics("sr99_stage");
    check("S1 C: every question's items drafted, in the other chat assistant", rC.every(r => r && r.drafted && r.drafted.chat === "Gemini" && r.items.some(it => it.id !== "none") && r.status === "draft"), pC);
    // D: one approval for the whole exam
    const perQ = await p.evaluate(() => document.querySelectorAll("[data-exapprove]").length);
    const pD = await press("exApproveAll");
    await until(() => /approved for all 5 questions/.test(document.getElementById("planNext").textContent));
    const rD = await rubrics("sr99_stage"), ap = JSON.parse(await fileOf("sr99_stage", "solutions_approval.json") || "null");
    check("S1 D: one approval for the whole exam (no per-question approve button), with name and time on every rubric", perQ === 0 && pD === "pressed" && rD.every(r => r.status === "approved" && r.approved_by === "Dr. Test99" && r.approved_with === "the whole exam, at once"), `${perQ} ${pD}`);
    check("S1 D: the approval is recorded once for the record of use (solutions_approval.json, before the exam)", !!ap && ap.approved_by === "Dr. Test99" && ap.before_exam === true && JSON.stringify(ap.questions) === JSON.stringify(names), JSON.stringify(ap));
    const s1 = await status("sr99_stage");
    check("S1 three pastes and one approval: the stage is done, and Exam day is next", s1.it.done && s1.next.id !== "solutions", JSON.stringify(s1));

    // ---------------------------------------------------------------- E14: an edit after the whole-exam approval
    await p.evaluate(async () => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle("sr99_stage"), put = async (dir, n, data) => { const w = await (await dir.getFileHandle(n, { create: true })).createWritable(); await w.write(data); await w.close(); };
      await put(await d.getDirectoryHandle("output", { create: true }), "record.json", "{}");
      const g = await d.getDirectoryHandle("grading", { create: true });
      await put(await g.getDirectoryHandle("exam", { create: true }), "exam.json", await (await fetch("demo/DEMO101_exam/exam/exam.json")).text());
      await put(await g.getDirectoryHandle("bodies", { create: true }), "099.pdf", await (await fetch("demo/DEMO101_exam/exam/front_blank.pdf")).arrayBuffer());
      document.getElementById("grader").value = "Dr. Test99"; await openFolder(d, "exam"); });
    await until(() => shown === 6 || shown === 2);
    const gateOf = () => p.evaluate(async () => { const G = await GLW.solutionsGate(await (await navigator.storage.getDirectory()).getDirectoryHandle("sr99_stage")); return { ok: G.ok, line: G.line || "" }; });
    const e0 = await gateOf();
    await p.evaluate(() => rubricQ(0)); await until(() => !document.getElementById("v5").classList.contains("hide") && !!document.querySelector("[data-rt]"));
    await p.fill("[data-rt]", "Edited after the whole-exam approval (invented)");
    await p.click("#rDraft"); await p.waitForTimeout(800);
    const r1 = (await rubrics("sr99_stage"))[0], e1 = await gateOf();
    check("E14 an edit to an approved question's rubric, saved, leaves that question not approved, and the gate names it alone",
      e0.ok && r1.status === "draft" && !r1.approved_by && !e1.ok && /Not yet approved: Q1\./.test(e1.line), `${JSON.stringify(e0)} | ${r1.status} | ${e1.line}`);
    await p.evaluate(() => rubricQ(0)); await until(() => !!document.querySelector("[data-rt]"));
    await p.evaluate(([i, v]) => { const e = document.getElementById(i); if (!e.readOnly) { e.value = v; e.dispatchEvent(new Event("input", { bubbles: true })); } }, ["rBy", "Dr. Test99"]); await p.waitForTimeout(300);
    await p.click("#rApprove"); await p.waitForTimeout(800);
    const r2 = (await rubrics("sr99_stage"))[0], e2 = await gateOf(), ap2 = JSON.parse(await fileOf("sr99_stage", "solutions_approval.json") || "null");
    check("E14 approved again: by name and time, on the question alone, and the gate opens",
      r2.status === "approved" && r2.approved_by === "Dr. Test99" && /^\d{4}-/.test(r2.approved_at || "") && r2.approved_with === "this question" && e2.ok, `${JSON.stringify(r2)} | ${JSON.stringify(e2)}`);
    const fx = await p.evaluate(ap => GLR.facts({ solutionsApproval: ap }).signoffs.map(x => x.what), ap2);
    check("E14 the record keeps both, with name and time (solutions_approval.json), and the record of use names them",
      !!ap2 && (ap2.after_edits || []).length === 2 && ap2.after_edits[0].status === "draft" && ap2.after_edits[1].status === "approved" && ap2.after_edits.every(x => x.question === "Q1" && x.by === "Dr. Test99" && x.at)
      && fx.includes("Grade: Q1's rubric edited, no longer approved") && fx.includes("Grade: Q1's rubric approved again, after an edit"), `${JSON.stringify(ap2 && ap2.after_edits)} | ${JSON.stringify(fx)}`);

    // ---------------------------------------------------------------- K1: the stage scores as the check-in says
    await open("GradeLoop_grade.html");
    await setup("sr99_sub", "subtract");
    await p.evaluate(async () => { document.getElementById("grader").value = "Dr. Test99"; await openFolder(window.__d, "exam"); });
    await until(() => !!document.getElementById("exA"));
    const allAgree = rub.map(r => `@@QUESTION ${r.question}\n@@VERDICT\nagree\n@@REASON\nCorrect.`).join("\n") + "\n@@END";
    await type("exWho1", "Claude"); await press("exCopy1"); await type("exReply1", solveReply); await press("exUse1");
    await until(() => !!document.getElementById("exK") && !document.getElementById("exK").classList.contains("locked"));
    await type("exWhoK", "Gemini"); await press("exCopyK"); await type("exReplyK", allAgree); await press("exUseK");
    await until(() => !!document.getElementById("exWho2"));
    const shownMode = await p.evaluate(() => (document.querySelector("input[name=exMode]:checked") || {}).value || exState.mode);
    await type("exWho2", "Gemini"); await press("exCopy2"); await type("exReply2", draftReply); await press("exUse2");
    await until(() => !!document.getElementById("exApproveAll"));
    const kA = await press("exApproveAll"); await p.waitForTimeout(800);
    const rK = await rubrics("sr99_sub");
    check("K1 a check-in that scores by taking off: the stage starts on it, and every approved rubric takes off",
      shownMode === "subtract" && rK.every(r => r && r.mode === "subtract" && r.status === "approved" && r.items.filter(it => it.id !== "none").every(it => it.pts < 0)),
      `${shownMode} ${kA} ${JSON.stringify(rK.map(r => r && [r.mode, r.status]))}`);

    // ---------------------------------------------------------------- S3, S4: put off, then the gate after scan-in
    await setup("sr99_defer");
    await p.evaluate(async () => { await openFolder(window.__d, "exam"); });
    await until(() => !!document.getElementById("exDefer"));
    const pDef = await press("exDefer");
    await until(() => !!document.getElementById("exDeferred"));
    const def = JSON.parse(await fileOf("sr99_defer", "solutions_deferred.json") || "null"), s2 = await status("sr99_defer");
    check("S3 put off: recorded in the assessment folder with who and when", !!def && def.deferred === true && def.by === "Dr. Test99" && /^\d{4}-\d\d-\d\d/.test(def.at || ""), `${pDef} ${JSON.stringify(def)}`);
    check("S3 and shown on the board (Where am I?): put off, not where you are before the scans", s2.it && s2.it.optional && /^put off by Dr\. Test99 on \d{4}-\d\d-\d\d/.test(s2.it.detail) && s2.next.id !== "solutions", JSON.stringify(s2));
    // the exam is scanned in: Sort and match's record and the grading folder, with one booklet's answer pages (an unused
    // printed booklet of the demo, 001: a cover page, then its pages 3 to 6, as Sort and match writes them; no student work)
    await open("GradeLoop_print.html");
    await p.evaluate(async () => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle("sr99_defer"), put = async (dir, n, data) => { const w = await (await dir.getFileHandle(n, { create: true })).createWritable(); await w.write(data); await w.close(); };
      await put(await d.getDirectoryHandle("output", { create: true }), "record.json", "{}");
      const g = await d.getDirectoryHandle("grading", { create: true });
      await put(await g.getDirectoryHandle("exam", { create: true }), "exam.json", await (await fetch("demo/DEMO101_exam/exam/exam.json")).text());
      const src = await PDFLib.PDFDocument.load(await (await fetch("demo/DEMO101_exam/print/print_DEMO101FN_LEGAL.pdf")).arrayBuffer()), out = await PDFLib.PDFDocument.create();
      out.addPage([src.getPage(0).getWidth(), src.getPage(0).getHeight()]);
      for (const pg of await out.copyPages(src, [2, 3, 4, 5])) out.addPage(pg);
      await put(await g.getDirectoryHandle("bodies", { create: true }), "001.pdf", await out.save()); });
    const s3 = await status("sr99_defer");
    check("S6 put off and the exam scanned in: the solutions and rubrics are drawn at Grade, and are not where you are: Check for names comes next",
      s3.it && s3.it.optional && /needed before the AI's suggested scores and grading/.test(s3.it.detail) && s3.next.id !== "solutions" && !/GradeLoop_grade\.html/.test(s3.next.href), JSON.stringify(s3));
    const WHY = await p.evaluate(() => GLS.INVENTORY.find(r => r.id === "goSuggest").whys.solutionsOk);
    // stand-ins for the two services: the local model (every answer clean) and the AI provider (a reading). No real call is made.
    let ollama = 0, online = 0;
    await p.route("http://127.0.0.1:11434/**", r => { if (r.request().url().endsWith("/api/tags")) return r.fulfill({ contentType: "application/json", body: JSON.stringify({ models: [{ name: "qwen2.5vl:7b", digest: "5ced39dfa4bac325dc183dd1e4febaa1c46b3ea28bce48896c8e69c1e79611cc" }] }) });
      ollama++; return r.fulfill({ contentType: "application/json", body: JSON.stringify({ message: { content: JSON.stringify({ handwriting: "", names: [], numbers: [], emails: [] }) } }) }); });
    // 1.4 (G4): the check-in's own service per kind, here Amazon Bedrock: its runtime stand-in answers as the Anthropic API's did
    await p.route(/https:\/\/bedrock-runtime\.[a-z0-9-]+\.amazonaws\.com\/.*/, r => { online++; return r.fulfill({ contentType: "application/json", headers: { "access-control-allow-origin": "*" },
      body: JSON.stringify({ content: [{ type: "text", text: "$x = 1$ (invented reading)\n@@FLAGS none\n@@END" }], usage: { input_tokens: 10, output_tokens: 5 }, stop_reason: "end_turn" }) }); });
    await p.route("https://api.anthropic.com/**", r => { online++; return r.fulfill({ contentType: "application/json", headers: { "access-control-allow-origin": "*" },
      body: JSON.stringify({ content: [{ type: "text", text: "$x = 1$ (invented reading)\n@@FLAGS none\n@@END" }], usage: { input_tokens: 10, output_tokens: 5 }, stop_reason: "end_turn" }) }); });
    // Check for names runs, by the mouse
    await open("GradeLoop_names.html");
    await p.evaluate(async () => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle("sr99_defer"); await openFolder(d, "exam"); });
    await p.waitForTimeout(800);
    // 1.4 (G1, E35; section 8 #12): the blank-box page first; Check for names then starts by itself
    await until(() => !document.getElementById("vBlank").classList.contains("hide") && /look/.test(document.getElementById("blankHead").textContent), null, 60000);
    const n1 = await p.evaluate(() => document.getElementById("err1").textContent), n1g = await greyWhy("blankGo");
    await p.evaluate(() => { window.__full = n => n === "blank.json"; }); await p.click("#blankGo"); await p.waitForTimeout(700); const bf = await p.evaluate(() => { window.__full = null; const f = document.querySelector("#vBlank .savefail"); return [f && f.textContent, document.getElementById("vBlank").checkVisibility()]; });
    check("S7e the blank boxes confirmed on a full disk: the page stays there and says what to press; the same button then works", /^The blank boxes were not confirmed: GradeLoop could not save to the assessment folder \(the disk is full\)\. Check that the folder can be written, then press .+ again\.$/.test(bf[0]) && bf[1], JSON.stringify(bf));
    await p.click("#blankGo");
    const nRan = await until(() => /^Checked \d+ of \d+ answers/.test(document.getElementById("localMsg").textContent), null, 60000);
    const nMsg = await p.evaluate(() => document.getElementById("localMsg").textContent);
    check("S6 Check for names runs before the solutions and rubrics are approved: no refusal, its button open, every answer checked",
      !/solutions and rubrics/.test(n1) && n1g === null && nRan && ollama >= 5, `${n1} | ${n1g} | ${nMsg} | ${ollama} calls`);
    // failed saves on Check for names: the switch, and a check of every answer again
    const nf = await p.evaluate(async () => { window.__full = n => n === "name_check.json"; const g = document.getElementById("gate"), was = g.checked; g.click(); await new Promise(r => setTimeout(r, 900)); const f = document.querySelector("#gateBox ~ .savefail"), out = [g.checked === was, f && f.textContent, !!document.getElementById("glSaveFail")];
      window.__full = n => n === "q01.json"; document.getElementById("again") && (document.getElementById("again").checked = true); await runCheck(true); await new Promise(r => setTimeout(r, 600));
      const box = document.getElementById("notSaved"), b = [document.getElementById("localMsg").textContent, box.checkVisibility() && box.textContent, localRun]; const asks = () => !window.dispatchEvent(new Event("beforeunload", { cancelable: true })); const a0 = asks(); window.__full = null; box.querySelector("button").click(); await new Promise(r => setTimeout(r, 900)); const a1 = asks(), d = await readJSON(await aiDir(), "q01.json");
      return { out, b, asked: [a0, a1], after: [box.classList.contains("hide"), Object.values(d.answers).every(a => a.local)] }; });
    check("S7g Check for names: with a check not saved, leaving the page asks first; once it is saved, it does not", JSON.stringify(nf.asked) === "[true,false]", JSON.stringify(nf.asked));
    const hs = await p.evaluate(async () => { const ex = exams[0], a = AI[0].answers[ex], was = structuredClone(a); a.held = true; a.held_reason = "invented"; heldBox(); window.__full = n => n === "q00.json"; document.querySelector("#held [data-clear]").click(); await new Promise(r => setTimeout(r, 700));
      const f = document.querySelector("#held ~ .savefail"), out = [f && f.textContent, AI[0].answers[ex].held === true && !AI[0].answers[ex].cleared, document.querySelector("#held [data-out]").getAttribute("aria-pressed")]; window.__full = null; AI[0].answers[ex] = was; heldBox(); summary(); GLW.saveFailed(document.getElementById("held")); return out; });
    check("S7f a held answer cleared on a full disk stays held, and the page says the choice was not saved", hs[0] === "Your choice was not saved: GradeLoop could not save to the assessment folder (the disk is full). Check that the folder can be written, then choose again." && hs[1] && hs[2] === "true", JSON.stringify(hs));
    check("S7a Check for names, a full disk: the switch goes back and says why; a check whose saves fail ends, says how many are not saved, and Try saving again saves them",
      nf.out[0] && nf.out[1] === "The switch was not changed: GradeLoop could not save to the assessment folder (the disk is full). Check that the folder can be written, then switch it again." && !nf.out[2] && /; 1 not saved\./.test(nf.b[0]) && /^1 check is not saved yet\. It stays on this page until you leave it\. Press Try saving again\./.test(nf.b[1]) && nf.b[2] === false && nf.after.every(Boolean), JSON.stringify(nf));
    // AI assistance: Read runs and keeps its readings; Suggest waits, and says why
    await open("GradeLoop_reader.html");
    await p.evaluate(async () => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle("sr99_defer"); await openFolder(d, "exam"); });
    await until(() => document.querySelectorAll("[data-q]").length > 0);
    // the service, as the check-in's answer would set it (its field is shown only to change it): the Anthropic API stand-in
    await p.evaluate(() => { for (const [id, v] of [["prov", "anthropic"], ["model", "test-model-99"]]) { const s = document.getElementById(id); s.value = v; s.dispatchEvent(new Event("change", { bubbles: true })); s.dispatchEvent(new Event("input", { bubbles: true })); } });
    await p.fill("#key", "test-key-99-not-real");
    await p.waitForTimeout(300);
    for (const c of await p.$$("[data-q]")) await c.check();
    const a1 = await p.evaluate(() => document.getElementById("err1").textContent), r1g = await greyWhy("goRead"), s1g = await greyWhy("goSuggest");
    await p.click("#goRead");
    await until(() => !document.getElementById("v3").classList.contains("hide") || /^Review before sending: /.test(document.getElementById("cTitle").textContent));
    // the folder cannot be written: Send sends nothing and says so; then, written again, the same button sends
    await p.check("#cOk"); const on0 = online; await p.evaluate(() => { window.__full = n => /^q\d\d\.json$/.test(n); }); await p.click("#send"); await p.waitForTimeout(1200);
    const sf = await p.evaluate(() => { window.__full = null; const f = document.querySelector("#v3 .savefail"); return [f && f.textContent, document.getElementById("send").className, document.getElementById("v3").classList.contains("hide"), !!document.getElementById("glSaveFail"), !!plan]; });
    check("S7b Send with a folder that cannot be written: nothing is sent, Send is not green, and the page says so and what to do", sf[0] === "Nothing was sent: GradeLoop could not save to the assessment folder (the disk is full). Check that the folder can be written, then press Send again." && !/isdone/.test(sf[1]) && !sf[2] && !sf[3] && sf[4] && online === on0, JSON.stringify([sf, online - on0]));
    // each save held back 0.6 s, and what the screen says is noted with what is on disk at that moment (order of 27 December 2026, 17:04)
    await p.evaluate(() => { const o = window.__save = saveAI, onDisk = async () => { let n = 0; for (const q of Q.filter(q => !q.people_only)) { const j = await readJSON(await aiDir(), qid(q.i) + ".json"); n += Object.values((j || {}).answers || {}).filter(a => typeof a.reading === "string").length; } return n; };
      window.__said = []; let k = 0; saveAI = async i => { await new Promise(r => setTimeout(r, 600)); if (++k === 7) throw new Error("invented: this save fails once"); return o(i); }; let last = "";
      window.__watch = setInterval(async () => { const t = document.getElementById("rText").textContent, m = t.match(/^(\d+) of (\d+) done/); if (!m || t === last) return; last = t; const d = await onDisk(); window.__said.push([t, +m[1], d]); }, 20); });
    await p.check("#cOk"); await p.click("#send");
    // read, and saved: the page writes the readings after the last one is in, and shows Done then. The test left in between now and then, so
    // that no reading was on disk and Suggest had nothing to send (traced on 27 December 2026)
    const readOk = await until(() => Q.filter(q => !q.people_only).every(q => AI[q.i] && Object.values(AI[q.i].answers).some(a => a && typeof a.reading === "string")) && !document.getElementById("rDone").classList.contains("hide"), null, 60000);
    check("S6 the AI assistance step's Read runs before approval and keeps its readings; nothing says Read waits",
      r1g === null && readOk && online >= 5 && /Read<\/b> runs now|Read runs now/.test(a1), `${r1g} | ${readOk} | ${online} | ${a1}`);
    const said = await p.evaluate(() => { clearInterval(window.__watch); return [...window.__said, [document.getElementById("rText").textContent, 0, 0]]; });
    check("S6b while a Read runs, the screen counts an answer as done only once it is on disk; when the last reply is in and not saved, it says Saving…; a save that fails once is made again", said.length > 2 && said.every(([, n, d]) => n <= d) && said.some(([t]) => /Saving…$/.test(t)) && /^Read: (\d+) of \1 answers\./.test(said.at(-1)[0]), JSON.stringify(said));
    // the same answers read again, and the save of one question fails every time: the closing line says so (order of 27 December 2026, 18:08)
    await p.click("#rDone"); await p.evaluate(() => { document.getElementById("again").checked = true; document.querySelectorAll("[data-q]").forEach(c => { c.checked = true; c.dispatchEvent(new Event("change", { bubbles: true })); }); });
    await p.click("#goRead"); await until(() => !document.getElementById("v3").classList.contains("hide") && plan);
    await p.evaluate(() => { const last = qid(plan.qs.at(-1)) + ".json", n = plan.qs.length; let k = 0; document.getElementById("rText").textContent = ""; const o = window.__save; saveAI = async i => { if (++k > n) window.__full = f => f === last; return o(i); }; });
    await p.check("#cOk"); await p.click("#send"); await until(() => /^Read: /.test(document.getElementById("rText").textContent) && !document.getElementById("rDone").classList.contains("hide"), null, 60000);
    // the run has ended and one reading is not saved: leaving asks, as it does during a run; staying keeps the page and the key (order of 27 December 2026, 20:15)
    let leave = null; const here = p.url(); p.once("dialog", d => { leave = d.type(); d.dismiss().catch(() => {}); }); await p.evaluate(() => { location.href = "index.html"; }).catch(() => {}); await p.waitForTimeout(1200);
    check("S7g AI assistance: with a reading not saved after the run, leaving the page asks first; staying keeps the reading and the key", leave === "beforeunload" && p.url() === here && await p.evaluate(() => UNSAVED.count() === 1 && !!document.getElementById("key").value), `${leave} ${p.url()}`);
    const on1 = online, ns = await p.evaluate(async () => { saveAI = window.__save; const T = () => document.getElementById("rText").textContent, box = document.getElementById("notSaved"), out = [T(), box.checkVisibility() && box.textContent, !!document.getElementById("glSaveFail")], press = () => box.querySelector("button").click(), wait = () => new Promise(r => setTimeout(r, 900));
      press(); await wait(); out.push(box.textContent); window.__full = null; press(); await wait(); const key = document.getElementById("key").value; out.push(T(), box.classList.contains("hide"), !window.dispatchEvent(new Event("beforeunload", { cancelable: true }))); document.getElementById("key").value = key; return out; });
    check("S6c a save that still fails at the end: the closing line counts the saved answers only, and says 1 not saved", /^Read: 4 of 5 answers, 1 not saved\./.test(ns[0]), JSON.stringify(ns));
    check("S7c under it, how many are not saved and Try saving again: it fails and still says so, then saves them, with no new call to the AI, and the line is whole", ns[1] === "1 reading is not saved yet. It stays on this page until you leave it. Press Try saving again. If it fails again, check that the assessment folder can be written (free disk space; a sync program holding the file), then try again.Try saving again" && !ns[2] && ns[3] === ns[1] && /^Read: 5 of 5 answers\. /.test(ns[4]) && ns[5] && online === on1, JSON.stringify(ns));
    check("S7g AI assistance: once it is saved, leaving does not ask", ns[6] === false, JSON.stringify(ns));
    // any other save, on any page: said at the top until that file is saved
    const net = await p.evaluate(async () => { const T = () => (document.getElementById("glSaveFail") || {}).textContent || "", wait = () => new Promise(r => setTimeout(r, 700)), out = []; const d = await aiDir(), put = async n => { try { const w = await (await d.getFileHandle(n, { create: true })).createWritable(); await w.write("{}"); await w.close(); } catch (e) { /* as a careless caller */ } };
      window.__full = n => n === "other99.json"; await put("other99.json"); await wait(); out.push(T()); await put("third99.json"); await wait(); out.push(T()); window.__full = null; await put("other99.json"); out.push(T()); for (const n of ["other99.json", "third99.json"]) await d.removeEntry(n); return out; });
    check("S7d any other save that fails is said at the top of the page, until that file is saved, not another", net[0] === "Not saved: GradeLoop could not save to the assessment folder (the disk is full). Check that the folder can be written, then do the last step again." && net[1] === net[0] && net[2] === "", JSON.stringify(net));
    check("S6 Suggest (AI assistance) is grey before approval, says why, and the page names the questions not approved",
      s1g === "First approve the rubric of Q1, in Grade." && /Suggest waits: The AI's suggested scores and grading need the approved solutions and rubrics\. Not yet approved: Q1, 2\(a\), 2\(b\), Q3, Q4\./.test(a1), `${s1g} | ${a1}`);
    // Grade: grading and grader packages
    await open("GradeLoop_grade.html");
    await p.evaluate(async () => { document.getElementById("grader").value = "Dr. Test99"; const d = await (await navigator.storage.getDirectory()).getDirectoryHandle("sr99_defer"); await openFolder(d, "exam"); });
    await until(() => shown === 6 && document.getElementById("toGrade").getAttribute("aria-disabled") !== null);
    const g1 = await greyWhy("toGrade");
    await p.evaluate(() => board(""));
    await until(() => /need the approved solutions and rubrics/.test(document.getElementById("planMsg").textContent));
    const g2 = await p.evaluate(() => document.getElementById("planMsg").textContent);
    await p.evaluate(() => makePackage("Grader99", ["q00"], null));
    const g3 = await p.evaluate(() => document.getElementById("pkMsg").textContent);
    check("S4 Grade: grading waits and says why; a grader package is refused, naming the questions",
      g1 === WHY && /need the approved solutions and rubrics\. Not yet approved: Q1/.test(g2) && /need the approved solutions and rubrics/.test(g3), `${g1} | ${g2} | ${g3}`);
    // approving opens them: the demo rubrics, approved, in grading\rubric
    await p.evaluate(async () => { const g = await (await (await navigator.storage.getDirectory()).getDirectoryHandle("sr99_defer")).getDirectoryHandle("grading"), r = await g.getDirectoryHandle("rubric", { create: true });
      for (let i = 0; i < 5; i++) { const w = await (await r.getFileHandle("q0" + i + ".json", { create: true })).createWritable(); await w.write(await (await fetch(`demo/DEMO101_rubrics/rubric/q0${i}.json`)).text()); await w.close(); } });
    const s4 = await status("sr99_defer");
    await open("GradeLoop_reader.html");
    await p.evaluate(async () => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle("sr99_defer"); await openFolder(d, "exam"); });
    await until(() => document.querySelectorAll("[data-q]").length > 0);
    await p.evaluate(() => { for (const [id, v] of [["prov", "anthropic"], ["model", "test-model-99"]]) { const s = document.getElementById(id); s.value = v; s.dispatchEvent(new Event("change", { bubbles: true })); s.dispatchEvent(new Event("input", { bubbles: true })); } });
    await p.fill("#key", "test-key-99-not-real");
    await p.waitForTimeout(300);
    for (const c of await p.$$("[data-q]")) await c.check();
    const s2g = await greyWhy("goSuggest"), a2 = await p.evaluate(() => document.getElementById("err1").textContent);
    await p.click("#goSuggest");
    const sugOk = await until(() => /^Review before sending: Suggest/.test(document.getElementById("cTitle").textContent) && plan && plan.step === "suggest" && plan.work.length > 0);
    await open("GradeLoop_grade.html");
    await p.evaluate(async () => { document.getElementById("grader").value = "Dr. Test99"; const d = await (await navigator.storage.getDirectory()).getDirectoryHandle("sr99_defer"); await openFolder(d, "exam"); });
    await until(() => shown === 6); await p.waitForTimeout(500);
    const g4 = await greyWhy("toGrade");
    check("S6 approved: Suggest runs (its confirm screen, with the answers to send), and grading no longer waits for it",
      s4.it.done && s2g !== WHY && !/Suggest waits/.test(a2) && sugOk && g4 !== WHY, `${JSON.stringify(s4.it)} | ${s2g} | ${a2} | ${sugOk} | ${g4}`);
    // Sort and match keeps grading\rubric (and nothing else from before)
    await open("GradeLoop_scan_in.html");
    const keep = await p.evaluate(async () => {
      const d = await (await navigator.storage.getDirectory()).getDirectoryHandle("sr99_defer");
      const g = await d.getDirectoryHandle("grading"); await (await g.getDirectoryHandle("checkout", { create: true })).getFileHandle("stale.json", { create: true });
      for (const n of ["ai", "results"]) try { await g.removeEntry(n, { recursive: true }); } catch (e) {}   // the readings above are work Sort and match keeps: this case starts before any
      const ob = await (await d.getDirectoryHandle("output")).getDirectoryHandle("bodies", { create: true });
      const w = await (await ob.getFileHandle("099.pdf", { create: true })).createWritable(); await w.write(await (await fetch("demo/DEMO101_exam/exam/front_blank.pdf")).arrayBuffer()); await w.close();
      if (!document.getElementById("gradingMsg")) document.body.insertAdjacentHTML("beforeend", '<div id="nextBox"></div><p id="gradingMsg"></p>');
      root = d; examText = await (await fetch("demo/DEMO101_exam/exam/exam.json")).text(); exam = JSON.parse(examText);
      try { await makeGrading(); } catch (e) { return { err: String(e && e.message || e) }; }
      const names = []; for await (const [n] of g.entries()) names.push(n);
      const rub = []; for await (const [n] of (await g.getDirectoryHandle("rubric")).entries()) rub.push(n);
      const co = []; for await (const [n] of (await g.getDirectoryHandle("checkout")).entries()) co.push(n);
      return { names: names.sort(), rub: rub.sort(), checkout: co, msg: document.getElementById("gradingMsg").textContent };
    });
    check("S4 Sort and match keeps the solutions and rubrics made before (grading\\rubric), clears the rest, and makes the grading folder",
      keep.rub && keep.rub.length === 5 && keep.checkout && keep.checkout.length === 0 && keep.names.includes("exam") && keep.names.includes("bodies"), JSON.stringify(keep));
    check("no page errors", errs.length === 0, errs.join(" | "));
  } catch (e) { check("the run", false, e && e.stack); }
  finally {
    if (p) try { await p.goto(B + "GradeLoop_grade.html?noauto=1"); await p.evaluate(async names => { const o = await navigator.storage.getDirectory(); for (const n of names) try { await o.removeEntry(n, { recursive: true }); } catch (e) {} }, CASES); } catch (e) {}
    await b.close(); srv.close();
  }
  const bad = results.filter(r => !r.ok).length;
  console.log(bad ? `FAIL: ${bad} of ${results.length}` : `PASS: ${results.length} checks`);
  process.exit(bad ? 1 : 0);
})();
