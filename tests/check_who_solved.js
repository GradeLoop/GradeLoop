// Who solved the solutions and who drafted the rubric of a prepared folder (order 1050, G16): asked once, at the check-in, with
// no default; the approval screen shows the two, asks nothing and never shows them empty; the record says where they came from.
//   node tests/check_who_solved.js       (Playwright, one worker; GL_CHROME=<path> runs it with that Chrome)
// The folders live in the browser's private storage; the homework and the names are invented and there is no student. Serves
// this folder on http://127.0.0.1:8832, GET only; any other address is refused. Ends with PASS or FAIL.
"use strict";
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http");
const ROOT = path.resolve(__dirname, ".."), PORT = 8832, B = `http://127.0.0.1:${PORT}/`, J = JSON.stringify;
const WHY = "Say who solved the solutions and who drafted the rubric. Both are needed.", LINE = "Say who solved and who drafted at the check-in.";
let ok = 0, n = 0;
const check = (t, c, d) => { n++; if (c) ok++; console.log((c ? "PASS  " : "FAIL  ") + t + (c || !d ? "" : "  (" + d + ")")); };
const H = ["(a) (5 points)", "(b) (10 points) [typed, at least 50 words]", "(c) (10 points) [typed and image, up to 2]", "(d) (5 points) [image]"], bare = H.map(h => h.replace(/ \[.*/, ""));
const FILES = {
  "hw1_questions.md": `# Changes made\n\n| Where | Old | New | Why |\n|---|---|---|---|\n| none | | | |\n\n# Assignment details\n\nTitle: Homework 1\nCourse: ZZ 999\nTerm: Winter 2027\n\n## Problem 1: A stage\n\nA stage is biased at $I_C = 1$ mA.\n\n${H.map((h, i) => `### ${h}\n\nThe words of part ${i + 1}.\n\n`).join("")}END OF FILE\n`,
  "hw1_solutions.md": `## Problem 1\n\n${bare.map(h => `### ${h}\n\nSolution: the worked solution, in enough words to count.\n\nFinal answer: yes\n\n`).join("")}END OF FILE\n`,
  "hw1_rubric.md": `Kind: A\n\n## Problem 1\n\n${bare.map(h => `### ${h}\n\nFinal answer: yes\n\n- (${h.match(/\((\d+) p/)[1]} pt) the right answer\n\n`).join("")}END OF FILE\n` };
(async () => {
  const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".md": "text/markdown" };
  const srv = http.createServer((req, res) => { const f = path.join(ROOT, path.normalize(decodeURIComponent(req.url.split("?")[0])));
    if (req.method !== "GET" || !f.startsWith(ROOT) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" }); res.end(fs.readFileSync(f)); });
  await new Promise(r => srv.listen(PORT, "127.0.0.1", r));
  const b = await chromium.launch(process.env.GL_CHROME ? { executablePath: process.env.GL_CHROME, args: ["--no-sandbox"] } : {}), errs = [];
  try {
    const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } });
    await ctx.addInitScript(() => { window.__pick = []; window.showDirectoryPicker = async () => { const nm = window.__pick.shift(); if (!nm) throw new DOMException("canceled", "AbortError"); return (await navigator.storage.getDirectory()).getDirectoryHandle(nm); };
      FileSystemHandle.prototype.queryPermission = async () => "granted"; FileSystemHandle.prototype.requestPermission = async () => "granted"; });
    const p = await ctx.newPage(); p.on("pageerror", e => errs.push(e.message));
    await p.route(u => !u.href.startsWith(B) && !/^blob:/.test(u.href), r => r.abort());
    await p.goto(B + "GradeLoop_intake.html?noauto=1"); await p.waitForTimeout(800);
    const make = (name, who) => p.evaluate(async ([FILES, name, who]) => { const o = await navigator.storage.getDirectory();
      const put = async (d, nm, t) => { const w = await (await d.getFileHandle(nm, { create: true })).createWritable(); await w.write(t); await w.close(); };
      const ex = await o.getDirectoryHandle(name, { create: true }); for (const s of ["author", "classlist"]) await ex.getDirectoryHandle(s, { create: true });
      const c = GLC.blank(); c.persona.name = "A. Tester99"; c.exam.source = "prepared_folder"; Object.assign(c.exam, who || {}); c.exam.kind = "homework"; c.exam.folder_name = name; c.exam.course = "ZZ 999"; c.exam.title = "Homework 1"; c.exam.term = "Winter 2027"; c.services.ai_grading = false; c.persona.chat_assistants = ["Claude", "Gemini"]; GLC.settle(c); if (!who) { delete c.exam.solved_by; delete c.exam.drafted_by; }
      const sig = { signed_by: "A. Tester99", signed_at: "2026-12-22T09:00:00-08:00" }, html = GLC.agreementHTML(c, sig); c.agreement = { ...sig, sha256: await GLC.sha256(html) }; await put(ex, "agreement.html", html);
      await put(ex, "checkin.json", JSON.stringify(c, null, 2)); const pr = await o.getDirectoryHandle("hw99_prepared", { create: true }); for (const [k, v] of Object.entries(FILES)) await put(pr, k, v); }, [FILES, name, who]);
    const until = async (fn, arg, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(fn, arg)) return true; await p.waitForTimeout(120); } return false; };
    const json = (f, rel) => p.evaluate(async ([f, rel]) => { let d = await (await navigator.storage.getDirectory()).getDirectoryHandle(f); const q = rel.split("/"); try { for (const x of q.slice(0, -1)) d = await d.getDirectoryHandle(x); return JSON.parse(await (await (await d.getFileHandle(q.at(-1))).getFile()).text()); } catch (e) { return null; } }, [f, rel]);
    const toApprove = async f => { await p.goto(B + "GradeLoop_intake.html?noauto=1&k=" + Math.random()); await p.waitForTimeout(700); await p.evaluate(f => window.__pick.push(f, "hw99_prepared"), f); await p.click("[data-choose]");
      await until(() => document.querySelector('section[data-gl-screen="intake-folder"]:not(.hide)') || document.querySelector("#gateList[data-gl-done]")); if (await p.isVisible("#folderPick")) await p.click("#folderPick"); await until(() => document.querySelector("#gateList[data-gl-done]") && !document.querySelector("#sGate[data-gl-busy]"));
      await p.click("#gateContinue"); await until(() => document.querySelector('section[data-gl-screen="intake-units"]:not(.hide)')); await p.click("#unitsContinue"); await until(() => document.querySelector("#sApprove:not(.hide)")); await p.waitForTimeout(300); };
    const screen = () => p.evaluate(() => { const v = i => document.getElementById(i), seen = e => !!e && e.offsetParent !== null; return { solved: v("solvedBy").value, drafted: v("draftedBy").value, seen: seen(v("solvedBy")) && seen(v("draftedBy")), locked: v("solvedBy").readOnly && v("draftedBy").readOnly,
      line: seen(v("whoAtCheckin")) ? v("whoAtCheckin").textContent.trim() : "", grey: v("intakeApprove").getAttribute("aria-disabled") === "true" }; });

    // ---------------------------------------------------------------- the check-in asks
    await p.goto(B + "GradeLoop_checkin.html"); await p.waitForTimeout(700);
    await p.evaluate(() => { startNew(); C.persona.name = "A. Tester99"; fill(); }); const kindIs = async k => { await p.evaluate(() => go("services")); await p.selectOption("#e_kind", k); await p.evaluate(() => go("exam")); }; await kindIs("exam");
    const row = () => p.evaluate(w => { const s = i => { const e = document.getElementById(i); return { seen: e.offsetParent !== null, value: e.value, red: e.classList.contains("need") }; };
      return { solved: s("e_solved"), drafted: s("e_drafted"), sName: s("e_solvedName"), dName: s("e_draftedName"), why: [...document.querySelectorAll('[data-problems="exam"]')].filter(e => e.textContent === w).length, next: document.querySelector("#v-exam [data-next]").getAttribute("aria-disabled") !== "true" }; }, WHY);
    await p.selectOption("#e_source", "author"); const au = await row();
    check("S1 on the Author route the two are not asked", !au.solved.seen && !au.drafted.seen && au.why === 0);
    await kindIs("homework"); await p.evaluate(() => { ui.prepared = { name: "hw99_prepared" }; fill(); }); const r0 = await row();      // the folder is chosen first (item 8)
    check("S2 on the prepared route both are asked, with no default, red, the reason said once, and Next held", r0.solved.seen && r0.drafted.seen && r0.solved.value === "" && r0.drafted.value === "" && r0.solved.red && r0.drafted.red && r0.why === 1 && !r0.next && !r0.sName.seen, J(r0));
    const opts = await p.$$eval("#e_solved option", x => x.map(e => e.textContent));
    check("S3 the choices: I did, the chat assistants by name, Someone else", J(opts) === J(["Choose", "I did", "Claude", "ChatGPT", "Gemini", "Microsoft Copilot", "Someone else"]), J(opts));
    await p.selectOption("#e_solved", "other"); await p.selectOption("#e_drafted", "Gemini"); const r1 = await row();
    check("S4 Someone else asks for their name; until it is typed the reason stays", r1.sName.seen && r1.sName.red && !r1.dName.seen && r1.why === 1, J(r1));
    await p.fill("#e_solvedName", "B. Tester99"); const r2 = await row(), c2 = await p.evaluate(() => [GLC.whoDid(C, "solved_by"), GLC.whoDid(C, "drafted_by")]);
    check("S5 both said: nothing red, no reason, and the check-in has the two names", !r2.solved.red && !r2.drafted.red && !r2.sName.red && r2.why === 0 && J(c2) === J(["B. Tester99", "Gemini"]), J([r2, c2]));
    const fresh = await p.evaluate(() => { const o = GLC.startFrom(GLC.serialize(C), null, { folder: "x", sha256: "0" }); return GLC.reds(o, "exam", { created: true }).filter(x => /_by\.who$/.test(x.key)).length; });
    check("S6 a new exam started from this one's answers asks again: another folder", fresh === 2);

    // ---------------------------------------------------------------- the approval shows, and asks nothing
    await make("hw99_said", { solved_by: { who: "me" }, drafted_by: { who: "other", name: "B. Tester99" } }); await toApprove("hw99_said"); const a = await screen();
    check("S7 the approval screen shows the two from the check-in, read-only, and asks nothing: Approve is ready", a.seen && a.locked && a.solved === "A. Tester99" && a.drafted === "B. Tester99" && !a.line && !a.grey, J(a));
    await p.click("#intakeApprove"); await until(() => /Approved by/.test(document.getElementById("approveMsg").textContent)); const rec = await json("hw99_said", "record/v1/exam_record.json");
    check("S8 the record has the two, from the check-in", rec && J(rec.solved_by) === J({ name: "A. Tester99", from: "checkin" }) && J(rec.drafted_by) === J({ name: "B. Tester99", from: "checkin" }), J(rec && [rec.solved_by, rec.drafted_by]));

    // ---------------------------------------------------------------- a check-in signed before it asked
    await make("hw99_old", null); await toApprove("hw99_old"); const o = await screen();
    check("S9 an older check-in: no empty box, the line and its link, Approve held", !o.seen && o.line.startsWith(LINE) && /Go to the check-in$/.test(o.line) && o.grey, J(o));
    await p.evaluate(() => document.getElementById("intakeApprove").click()); await p.waitForTimeout(400); const none = await json("hw99_old", "record/v1/exam_record.json");
    await p.click("#whoAtCheckin a"); await p.waitForSelector("#v-exam:not(.hide)"); await p.selectOption("#e_solved", "me"); await p.selectOption("#e_drafted", "Claude"); await p.waitForTimeout(200);
    const before = await json("hw99_old", "checkin.json"); await p.click("#v-exam [data-next]"); const board = await until(() => document.querySelector("#v-board:not(.hide)")), after = await json("hw99_old", "checkin.json");
    check("S10 the link opens Your exam; Done saves the two and goes to the board; the signature is the same one, with the fingerprint of its answers added, and still stands", none === null && board && after.exam.solved_by.who === "me" && after.exam.drafted_by.who === "Claude" && ["signed_by", "signed_at", "sha256"].every(k => after.agreement[k] === before.agreement[k]) && /^[0-9a-f]{64}$/.test(after.agreement.answers_sha256) && await p.evaluate(() => GLC.agreementCurrent(C, GLC.sha256)), J([none, board, after.exam, after.agreement]));
    await toApprove("hw99_old"); const o2 = await screen();
    check("S11 back on the approval screen the two are shown and Approve is ready", o2.seen && o2.solved === "A. Tester99" && o2.drafted === "Claude" && !o2.line && !o2.grey, J(o2));
    // approved under 1.4: the record has the two, the check-in does not
    await p.evaluate(async () => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle("hw99_said"), h = await d.getFileHandle("checkin.json"), c = JSON.parse(await (await h.getFile()).text()); delete c.exam.solved_by; delete c.exam.drafted_by; const w = await h.createWritable(); await w.write(JSON.stringify(c)); await w.close(); });
    await p.goto(B + "GradeLoop_checkin.html"); await p.waitForTimeout(600); const kept = await p.evaluate(async () => { const h = await (await navigator.storage.getDirectory()).getDirectoryHandle("hw99_said"); await openExam({ h, name: "hw99_said" }); return [GLC.whoDid(C, "solved_by"), GLC.whoDid(C, "drafted_by"), GLC.reds(C, "exam", ui).filter(x => /_by/.test(x.key)).length]; });
    check("S12 a folder approved before the check-in asked: the two come from its record and are not asked again", J(kept) === J(["A. Tester99", "B. Tester99", 0]), J(kept));
    check("S13 no page error", !errs.length, J(errs));
  } catch (e) { check("the test ran to its end", false, e.message.slice(0, 500)); } finally { await b.close(); srv.close(); }
  console.log(`\n${ok === n ? "PASS" : "FAIL"}: ${ok} of ${n} checks`); process.exit(ok === n ? 0 : 1);
})();
