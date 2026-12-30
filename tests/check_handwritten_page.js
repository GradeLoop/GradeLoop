// A handwritten assignment, driven as a person drives it (the Assignment File 1.0; rulings E187, E193, E194; the order of
// 29 December 2026, 15:22, P1 to P3): it is brought in, its pages and page groups are set, and Publish writes the file students open.
//   node tests/check_handwritten_page.js      (Playwright, one worker; GL_SHOTS=<folder> keeps pictures of the screens)
// The folders live in the browser's private storage; the assignment is invented and there is no student. Ends with PASS or FAIL.
"use strict";
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http"), GLI = require("../gl_intake.js");
const ROOT = path.resolve(__dirname, ".."), PORT = 8877, B = `http://127.0.0.1:${PORT}/`, J = JSON.stringify;
let ok = 0, n = 0;
const check = (t, c, d) => { n++; if (c) ok++; console.log((c ? "PASS  " : "FAIL  ") + t + (c || !d ? "" : "  (" + d + ")")); };
const HW = [["### (a) (3 points) [handwritten]", "Find the electric field at the origin."], ["### (b) (2 points) [handwritten]", "Find its direction."], ["### (c) (5 points) [handwritten]", "Sketch the field lines."], ["## Problem 2 (10 points) [handwritten, up to 2 pages]", "Derive the boundary conditions at the interface."], ["## Problem 3 (5 points) [typed]", "In one or two sentences, say which case is stronger."]];
const bare = h => h.replace(/ \[.*$/, ""), pts = h => h.match(/\((\d+) points/)[1], body = f => "## Problem 1: Two charges\n\nTwo equal charges $q$ sit at $x = \\pm a$.\n\n" + HW.map(([h, w]) => `${f ? bare(h) : h}\n\n${f ? f(pts(h)) : w}\n\n`).join("") + "END OF FILE\n";
const FILES = { "hw1_questions.md": "# Changes made\n\n| Where | Old | New | Why |\n|---|---|---|---|\n| none | | | |\n\n# Assignment details\n\nTitle: Homework 1\nCourse: ZZ 999\nTerm: Winter 2027\n\n" + body(), "hw1_solutions.md": body(() => "Solution: the worked solution, in enough words to count.\n\nFinal answer: yes"), "hw1_rubric.md": "Kind: A\n\n" + body(p => `Final answer: yes\n\n- (${p} pt) the right answer`) };
(async () => {
  const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm", ".css": "text/css", ".json": "application/json", ".svg": "image/svg+xml", ".woff2": "font/woff2", ".md": "text/markdown" };
  const srv = http.createServer((req, res) => { const f = path.join(ROOT, path.normalize(decodeURIComponent(req.url.split("?")[0])));
    if (req.method !== "GET" || !f.startsWith(ROOT) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" }); res.end(fs.readFileSync(f)); });
  await new Promise(r => srv.listen(PORT, "127.0.0.1", r));
  const b = await chromium.launch(process.env.GL_CHROME ? { executablePath: process.env.GL_CHROME, args: ["--no-sandbox"] } : {}), errs = [];
  try {
    const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } });
    await ctx.addInitScript(() => { window.__pick = []; window.showDirectoryPicker = async () => { const nm = window.__pick.shift(); if (!nm) throw new DOMException("cancelled", "AbortError"); return (await navigator.storage.getDirectory()).getDirectoryHandle(nm); };
      FileSystemHandle.prototype.queryPermission = async () => "granted"; FileSystemHandle.prototype.requestPermission = async () => "granted"; });
    const p = await ctx.newPage(); p.on("pageerror", e => errs.push(e.message));
    await p.route(u => !u.href.startsWith(B) && !/^blob:/.test(u.href), r => r.abort());
    await p.goto(B + "GradeLoop_intake.html?noauto=1"); await p.waitForTimeout(800);
    const make = kind => p.evaluate(async ([FILES, kind]) => { const o = await navigator.storage.getDirectory();
      const put = async (d, nm, t) => { const w = await (await d.getFileHandle(nm, { create: true })).createWritable(); await w.write(t); await w.close(); };
      const ex = await o.getDirectoryHandle("hand99_" + kind, { create: true }); for (const s of ["author", "classlist"]) await ex.getDirectoryHandle(s, { create: true });
      const c = GLC.blank(); c.persona.name = "A. Tester99"; c.exam.source = "prepared_folder"; c.exam.solved_by = { who: "me" }; c.exam.drafted_by = { who: "Claude" }; c.exam.kind = kind; c.exam.course = "ZZ 999"; c.exam.title = "Homework 1"; c.exam.term = "Winter 2027"; c.services.ai_grading = true;
      await put(ex, "checkin.json", JSON.stringify(c, null, 2)); const pr = await o.getDirectoryHandle("hand99_prepared", { create: true }); for (const [k, v] of Object.entries(FILES)) await put(pr, k, v); }, [FILES, kind]);
    const until = async (fn, arg, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(fn, arg)) return true; await p.waitForTimeout(120); } return false; };
    const json = (f, rel) => p.evaluate(async ([f, rel]) => { let d = await (await navigator.storage.getDirectory()).getDirectoryHandle(f); const q = rel.split("/"); try { for (const x of q.slice(0, -1)) d = await d.getDirectoryHandle(x); return JSON.parse(await (await (await d.getFileHandle(q.at(-1))).getFile()).text()); } catch (e) { return null; } }, [f, rel]);
    const gateDone = () => until(() => document.querySelector("#gateList[data-gl-done]") && !document.querySelector("#sGate[data-gl-busy]"));
    const bring = async kind => { await p.goto(B + "GradeLoop_intake.html?noauto=1&k=" + kind); await p.waitForTimeout(600); await make(kind); await p.evaluate(k => window.__pick.push("hand99_" + k, "hand99_prepared"), kind);
      await p.click("[data-choose]"); await until(() => document.querySelector('section[data-gl-screen="intake-folder"]:not(.hide)')); await p.click("#folderPick"); await gateDone(); };
    const codes = () => p.evaluate(() => [...document.querySelectorAll("#gateList li[data-kind=stop]")].map(li => li.dataset.code).join());

    const F = "hand99_homework", shot = async nm => { if (process.env.GL_SHOTS) await p.screenshot({ path: path.join(process.env.GL_SHOTS, nm + ".png"), fullPage: true }); };
    const rows = () => p.evaluate(() => [...document.querySelectorAll("#unitsBody tr")].map(t => { const v = f => { const e = t.querySelector(`[data-f="${f}"]`); return e ? (e.type === "checkbox" ? e.checked : e.value) : null; }; return [t.dataset.name, v("arrives"), v("max_pages"), v("shares_page"), v("ai")]; }));
    const set = async (u, f, v) => { const q = `tr[data-unit="${u}"] [data-f="${f}"]`; if (await p.$eval(q, e => e.tagName) === "SELECT") await p.selectOption(q, v); else { await p.fill(q, v); await p.press(q, "Tab"); } await p.waitForTimeout(500); };
    await bring("homework");
    check("P1 a handwritten assignment, with one typed part, is brought in: no stop", await codes() === "" && await p.isVisible("#gateContinue"), await codes());
    await p.click("#gateContinue"); await until(() => document.querySelector('section[data-gl-screen="intake-units"]:not(.hide)'));
    check("P2 the answer units: every handwritten one has one page, or the number in its tag, and shares it with no other part; the first part of a problem and a typed part offer no sharing", J(await rows()) === J([["1(a)", "handwritten", "1", null, true], ["1(b)", "handwritten", "1", "false", true], ["1(c)", "handwritten", "1", "false", true], ["2", "handwritten", "2", null, true], ["3", "typed", null, null, true]]), J(await rows()));
    check("P2b each choice of Shares a page with names the part just above", J(await p.evaluate(() => [...document.querySelectorAll('[data-f="shares_page"]')].map(s => [...s.options].map(o => o.textContent)))) === J([["No other part", "1(a)"], ["No other part", "1(b)"]]));
    await shot("1_answer_units");
    await set(1, "shares_page", "true"); await set(3, "max_pages", "3"); await set(2, "max_pages", "21");
    const line = await p.textContent('tr[data-unit="2"] [data-line]');
    check("P3 1(a) and 1(b) share a page, 2 has up to three; 21 pages are refused with a line, and the value stays", /1 to 20/.test(line) && J((await rows()).map(r => [r[2], r[3], r[4]])) === J([["1", null, true], ["1", "true", true], ["1", "false", true], ["3", null, true], [null, null, true]]), J([line, await rows()]));
    await set(2, "max_pages", "1"); await shot("2_shared_and_three_pages");
    const d = await json(F, "record/units_draft.json"); check("P4 the changes are kept with who made them", d.units[1].shares_page === true && d.units[3].max_pages === 3 && d.changes.length === 2 && d.changes.every(c => c.by === "A. Tester99"), J(d.changes));
    await p.click("#unitsContinue"); await until(() => document.querySelector("#sApprove:not(.hide)")); await p.click("#intakeApprove"); await until(() => /Approved by/.test(document.getElementById("approveMsg").textContent));
    let cert = null; for (let i = 0; i < 40 && !cert; i++) { await p.waitForTimeout(150); cert = await json(F, "record/certifications.json"); } const rec = await json(F, "record/v1/exam_record.json");
    check("P5 version 1 holds the pages and the sharing, and GradeLoop's check of its own files passes", rec && J(rec.units.map(u => [u.max_pages ?? null, u.shares_page ?? null])) === J([[1, false], [1, true], [1, false], [3, false], [null, null]]) && cert && !/did not pass/.test(await p.textContent("#certSay")), J([rec && rec.units, await p.textContent("#certSay")]));
    await p.click("#toWho"); await p.waitForSelector("#sWho:not(.hide)"); for (const m of await p.$$eval("#whoBody [data-me]", x => x.map(e => e.dataset.me))) await p.click(`[data-me="${m}"]`); await p.click("#whoSave"); await p.waitForSelector("#toZip:not(.hide)"); await p.click("#toZip"); await p.waitForSelector("#sZip:not(.hide)");
    const w = p.waitForEvent("download", { timeout: 20000 }).catch(() => null); await p.click("#zipSave"); const dl = await w, z = dl ? await GLI.readZip(new Uint8Array(fs.readFileSync(await dl.path()))) : null, q = z && new TextDecoder().decode(z["hw1_questions.md"]);
    check("P5b the zip given back carries the pages as changed, in the tag, and every other word as brought", !!q && /^## Problem 2 \(10 points\) \[handwritten, up to 3 pages\]$/m.test(q) && q.replace("up to 3 pages", "up to 2 pages") === FILES["hw1_questions.md"], dl ? (q || J(Object.keys(z))).slice(0, 900) : await p.textContent("#zipSaid"));
    await p.goto(B + "GradeLoop_print.html?noauto=1"); await p.waitForTimeout(900); await p.evaluate(f => window.__pick.push(f), F); await p.click("#choose"); await until(() => !document.querySelector("#vP").classList.contains("hide"), null, 40000); await until(() => document.querySelectorAll("#pubPages canvas").length === 5);
    await shot("3_publish"); await p.click("#publish"); await until(() => !document.querySelector("#vP[data-gl-busy]") && (document.querySelector("#pubNext").innerHTML || !document.querySelector("#pubStop").classList.contains("hide")), null, 40000);
    const pkg = await json(F, "publish/ZZ999_Homework_1_OPEN_IN_APP.json"), ex = await json(F, "exam/exam.json");
    check("P6 Publish writes the file: handwritten, each unit with its pages, 1(a) and 1(b) in one page group, nothing of the solutions", pkg && pkg.inputMode === "handwritten" && pkg.assignment_fingerprint === await GLI.versionFingerprint(rec) && J(pkg.problems.flatMap(x => x.subsections).map(u => [u.id, u.submissionType, u.max_pages ?? null, u.page_group ?? null])) === J([["q00", "Handwritten", 1, "g1"], ["q01", "Handwritten", 1, "g1"], ["q02", "Handwritten", 1, null], ["q03", "Handwritten", 3, null], ["q04", "Text", null, null]]) && !/right answer|worked solution/.test(J(pkg)), pkg ? J(pkg).slice(0, 900) : await p.textContent("#pubStop"));
    check("P7 the layout has a page for each page a unit may have, and a page group's parts say what the page holds", ex && ex.pages === 7 && J(ex.boxes[1].page_holds) === J(["1(a)", "1(b)"]) && !ex.boxes[2].page_holds, J(ex && ex.boxes));
    // the folder brought in again (ruling 3 of 30 December 2026): the same folder keeps the sharing, and nothing is said; a changed one does not, and the check says so
    { const said = () => p.evaluate(() => [...document.querySelectorAll('#gateList [data-code="shares-not-kept"]')].map(e => e.textContent)), again = async () => { await p.evaluate(() => { show("gate"); document.getElementById("gateAgain").onclick(); }); await until(() => !document.querySelector("#gateList[data-gl-done]"), null, 1500); await gateDone(); };
      await bring("lab"); const s0 = await said(); await p.click("#gateContinue"); await until(() => document.querySelector('section[data-gl-screen="intake-units"]:not(.hide)')); await set(1, "shares_page", "true");
      await again(); const s1 = await said(); await p.evaluate(async t => { const pr = await (await navigator.storage.getDirectory()).getDirectoryHandle("hand99_prepared"), w = await (await pr.getFileHandle("hw1_questions.md", { create: true })).createWritable(); await w.write(t); await w.close(); }, FILES["hw1_questions.md"].replace("## Problem 2 (10 points) [handwritten, up to 2 pages]", "## Problem 2 (10 points) [handwritten, up to 4 pages]"));
      await again(); const s2 = await said(); check("P9 a changed folder brought in again: the check says that parts that share a page are set again; the first time, and with the folder unchanged, it does not", !s0.length && !s1.length && J(s2) === J(["For you to know:Parts that share a page are not kept in this folder; set them again under The answer units."]), J([s0, s1, s2])); }
    check("P8 no page error", !errs.length, errs.join(" | "));
  } catch (e) { check("the test ran to the end", false, e.stack.replace(/\s+/g, " ").slice(0, 900)); }
  finally { await b.close(); srv.close(); }
  console.log(ok === n ? `\nPASS: ${n} checks` : `\nFAIL (${n - ok} of ${n} checks failed)`); process.exit(ok === n ? 0 : 1);
})();
