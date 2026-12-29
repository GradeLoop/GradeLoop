// The intake page's first two screens, driven as a person drives them: the folder (B1) and the gate (B2).
//
//   node tests/check_intake_page.js       (Playwright, one worker; GL_CHROME=<path> runs it with that Chrome)
//
// Step: 1 Typeset, the intake route (docs/INTAKE_INTERFACE.md, revision 8, sections 1, 2, 8, 11, 12).
// The folders live in the browser's private storage (navigator.storage.getDirectory), as a person's folders would on disk:
// the assessment folder (made as the check-in makes one: author, scans, classlist, checkin.json) and the prepared folder (the
// invented folder of tests/intake_fixture.js). Both are chosen through the folder window, which the test answers with
// those folders (N1); private storage has no permission prompt, so the test says yes for the person. Nothing else is
// touched: the test reads what the page shows and the files it writes (N4). Removed at the end, pass or fail.
// Serves this folder on http://127.0.0.1:8812, GET only; any other address is refused. Ends with PASS or FAIL.
"use strict";
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http");
const { folder } = require("./intake_fixture.js");
const ROOT = path.resolve(__dirname, ".."), PORT = 8812, B = `http://127.0.0.1:${PORT}/`;
const EXAM = "in99_exam", PREP = "in99_prepared";
let ok = 0, n = 0;
const check = (t, c, d) => { n++; if (c) ok++; console.log((c ? "PASS  " : "FAIL  ") + t + (c || !d ? "" : "  (" + d + ")")); };

(async () => {
  const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm", ".css": "text/css", ".json": "application/json", ".md": "text/markdown", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2" };
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split("?")[0]); if (p.endsWith("/")) p += "index.html";
    const f = path.join(ROOT, path.normalize(p));
    if (req.method !== "GET" || !f.startsWith(ROOT) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" }); res.end(fs.readFileSync(f));
  });
  await new Promise(r => srv.listen(PORT, "127.0.0.1", r));
  const b = await chromium.launch({ ...(process.env.GL_CHROME ? { executablePath: process.env.GL_CHROME, args: ["--no-sandbox"] } : {}) });
  let p = null; const errs = [], away = [];
  const files = folder(), B64 = Object.fromEntries(Object.entries(files).map(([k, v]) => [k, Buffer.from(v).toString("base64")]));
  try {
    const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } });
    // the folder window answers with the next folder named in window.__pick (N1); private storage needs no permission
    await ctx.addInitScript(() => {
      window.__pick = [];
      window.showDirectoryPicker = async () => { const nm = window.__pick.shift(); if (!nm) throw new DOMException("cancelled", "AbortError"); return (await navigator.storage.getDirectory()).getDirectoryHandle(nm); };
      const H = globalThis.FileSystemHandle && FileSystemHandle.prototype;
      if (H) { H.queryPermission = async () => "granted"; H.requestPermission = async () => "granted"; }
    });
    p = await ctx.newPage();
    // from the approval, by Who grades (E106: every question the instructor's, saved once), to the exam's zip
    const zipScreen = async () => { await p.click("#toWho"); await p.waitForSelector("#sWho:not(.hide)"); if (await p.isHidden("#toZip")) { for (const b of await p.$$eval("#whoBody [data-me]", x => x.map(e => e.dataset.me))) await p.click(`[data-me="${b}"]`); await p.click("#whoSave"); }
      await p.waitForSelector("#toZip:not(.hide)"); await p.click("#toZip"); await p.waitForSelector("#sZip:not(.hide)"); };
    p.on("pageerror", e => errs.push(e.message));
    await p.route(u => !u.href.startsWith(B), r => { away.push(r.request().url()); r.abort(); });
    await p.goto(B + "GradeLoop_intake.html?noauto=1"); await p.waitForTimeout(800);

    // the assessment folder, as the check-in makes it (exam.source: prepared_folder), and the prepared folder
    await p.evaluate(async ([EXAM, PREP, B64]) => {
      const o = await navigator.storage.getDirectory();
      for (const nm of [EXAM, PREP]) try { await o.removeEntry(nm, { recursive: true }); } catch (e) {}
      const put = async (d, path, data) => { const parts = path.split("/"); for (const x of parts.slice(0, -1)) d = await d.getDirectoryHandle(x, { create: true });
        const w = await (await d.getFileHandle(parts.at(-1), { create: true })).createWritable(); await w.write(data); await w.close(); };
      const ex = await o.getDirectoryHandle(EXAM, { create: true });
      for (const s of ["author", "scans", "classlist"]) await ex.getDirectoryHandle(s, { create: true });
      const c = GLC.blank(); c.persona.name = "A. Tester99"; c.exam.source = "prepared_folder"; c.exam.solved_by = { who: "me" }; c.exam.drafted_by = { who: "Claude" }; c.exam.kind = "exam"; c.exam.course = "ZZ 999"; c.exam.title = "Quiz"; c.exam.term = "Fall 2026";
      await put(ex, "checkin.json", JSON.stringify(c, null, 2));
      const pr = await o.getDirectoryHandle(PREP, { create: true });
      for (const [k, v] of Object.entries(B64)) await put(pr, k, Uint8Array.from(atob(v), ch => ch.charCodeAt(0)));
    }, [EXAM, PREP, B64]);

    const until = async (fn, arg, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(fn, arg)) return true; await p.waitForTimeout(150); } return false; };
    const readFile = (folderName, rel) => p.evaluate(async ([f, rel]) => { let d = await (await navigator.storage.getDirectory()).getDirectoryHandle(f);
      const parts = rel.split("/"); try { for (const x of parts.slice(0, -1)) d = await d.getDirectoryHandle(x); return Array.from(new Uint8Array(await (await (await d.getFileHandle(parts.at(-1))).getFile()).arrayBuffer())); } catch (e) { return null; } }, [folderName, rel]);
    const readJSON = async (rel) => { const a = await readFile(EXAM, rel); return a ? JSON.parse(Buffer.from(a).toString("utf8")) : null; };
    const screenNow = () => p.evaluate(() => [...document.querySelectorAll("section[data-gl-screen]")].filter(s => !s.classList.contains("hide")).map(s => s.dataset.glScreen).join(","));
    // the UI rules' marks (N14): exactly one visible main button, the one-line why, the folded details
    const marks = () => p.evaluate(() => { const s = [...document.querySelectorAll("section[data-gl-screen]")].find(x => !x.classList.contains("hide"));
      const vis = e => !!(e.offsetWidth || e.offsetHeight || e.getClientRects().length);
      return s && [...s.querySelectorAll("[data-gl-primary]")].filter(vis).length === 1 && !!s.querySelector("[data-gl-oneline]") && !!s.querySelector("details[data-gl-why]"); });
    // B5b, the UI rules per screen (N14, U-1, U-8): exactly one visible main button, enabled, and it is the given one
    const primaryIs = id => p.evaluate(id => { const s = [...document.querySelectorAll("section[data-gl-screen]")].find(x => !x.classList.contains("hide"));
      const vis = e => !!(e.offsetWidth || e.offsetHeight || e.getClientRects().length), b = [...s.querySelectorAll("[data-gl-primary]")].filter(vis);
      return b.length === 1 && b[0].id === id && !b[0].disabled; }, id);
    const gateDone = () => until(() => document.querySelector("#gateList[data-gl-done]") && !document.querySelector("#sGate[data-gl-busy]"));
    const list = () => p.evaluate(() => [...document.querySelectorAll("#gateList li")].map(li => [li.dataset.kind, li.dataset.code, li.dataset.files, li.dataset.units, li.textContent]));

    // B1: open the assessment folder; the folder screen; choose the prepared folder
    await p.evaluate(e => { window.__pick.push(e); }, EXAM);
    await p.click("[data-choose]");
    check("I1 the assessment folder opens on the folder screen: one main button, Choose your prepared folder; the one-line why; the details folded (U-1, N14)",
      await until(() => document.querySelector('section[data-gl-screen="intake-folder"]:not(.hide)')) && await marks()
      && (await p.textContent('[data-gl-screen="intake-folder"] [data-gl-primary]')).trim() === "Choose your prepared folder");
    check("I2 with no folder yet, the screen links the guide in prompts\\stage1, in a new tab (B6b)",
      await p.evaluate(() => { const a = [...document.querySelectorAll('[data-gl-screen="intake-folder"] a')].find(x => /How to prepare it/.test(x.textContent));
        return !!a && a.getAttribute("href") === "help.html?doc=prompts/stage1/PREPARING_AN_EXAM_FOR_GRADELOOP.md" && a.target === "_blank"; }));
    const strip = () => p.evaluate(() => [document.getElementById("taskNow").textContent, [...document.querySelectorAll("#taskStrip [data-task]")].map(e => e.dataset.task + ":" + e.className).join(" ")]);
    let st = await strip();
    check("I1b the task now and the strip, from gl_steps.js: Now: Bringing in your exam; the strip names the intake's five tasks, the zip among them (R13), and none of Author's (E5, interface section 1)",
      st[0] === "Now: Bringing in your exam" && st[1] === "bring:now units:next approve:later who:later zip:later" && !/format|figures|content/.test(st[1]), st.join(" | "));
    const before = {}; for (const k of Object.keys(files)) before[k] = await readFile(PREP, k);
    await p.evaluate(e => { window.__pick.push(e); }, PREP);
    await p.click("#folderPick"); await gateDone();
    let same = true; for (const k of Object.keys(files)) { const c = await readFile(EXAM, "record/pre_prepared/" + k); if (!c || Buffer.compare(Buffer.from(c), Buffer.from(files[k])) !== 0) same = false; }
    let untouched = true; for (const k of Object.keys(files)) { const c = await readFile(PREP, k); if (JSON.stringify(c) !== JSON.stringify(before[k])) untouched = false; }
    check("I3 the folder's files are copied, byte for byte, into record\\pre_prepared; the originals are untouched (B1)", same && untouched);
    let g = await readJSON("record/gate.json"), steps = await readJSON("record/steps.json");
    check("I4 a clean folder: the gate screen lists nothing to fix; Continue is the one main button (N14); record\\gate.json says so, with the roles and made_by",
      await screenNow() === "intake-gate" && (await list()).length === 0 && await marks() && (await p.textContent("[data-gl-screen=intake-gate] [data-gl-primary]")).trim() === "Continue"
      && g && g.ok === true && g.roles["ZZ999_exam.md"] === "exam" && g.made_by && /^[0-9a-f]{64}$/.test(g.made_by.fingerprint) && g.findings.length === 0 && g.units.length === 3,
      JSON.stringify(g && g.findings));
    check("I5 the gate is a step in record\\steps.json, with its time and the check-in's name (section 4.4)",
      steps && steps.steps.length === 1 && steps.steps[0].step === "gate" && steps.steps[0].by === "A. Tester99" && steps.steps[0].result === "pass" && !isNaN(Date.parse(steps.steps[0].at)));
    check("I6 the roles table: each file with what GradeLoop takes it to be (data-file, data-role), each changeable (N7)",
      await p.evaluate(() => [...document.querySelectorAll("#rolesBody tr")].map(t => t.dataset.file + "=" + t.dataset.role + (t.querySelector('select[data-f="role"]') ? "" : "!")).sort().join(" "))
      === "ZZ999_exam.md=exam ZZ999_rubric.md=rubric ZZ999_solutions.md=solutions");
    check("I7 the read-only state: GLI.last, frozen, holds the gate's result (section 11)",
      await p.evaluate(() => Object.isFrozen(GLI.last) && Object.isFrozen(GLI.last.gate) && GLI.last.gate.ok === true));

    // B2: a fault in the person's own folder, then Check the folder again
    await p.evaluate(async P => { const f = await (await (await navigator.storage.getDirectory()).getDirectoryHandle(P)).getDirectoryHandle("figures"); await f.removeEntry("Q2_1.png"); window.__pick.push(P); }, PREP);
    await p.click("#gateOther"); await until(() => document.querySelectorAll("#gateList li[data-kind=stop]").length > 0); await gateDone();
    let L = await list(); g = await readJSON("record/gate.json");
    check("I8 a figure with no image: the stop figure-no-image, its words on screen; Check the folder again is the one main button, Continue is not offered (N6, N14)",
      L.length === 1 && L[0][0] === "stop" && L[0][1] === "figure-no-image" && L[0][4].length > 40 && /Q2_1/.test(L[0][4]) && await marks()
      && (await p.textContent("[data-gl-screen=intake-gate] [data-gl-primary]")).trim() === "Check the folder again" && !(await p.isVisible("#gateContinue")) && g.ok === false, JSON.stringify(L));
    await p.click("#gateAgain"); await gateDone();
    check("I9 the same folder checked again gives the same list in the same order, and the same record (E23, N12)",
      JSON.stringify(await list()) === JSON.stringify(L) && JSON.stringify((await readJSON("record/gate.json")).findings) === JSON.stringify(g.findings));

    // two candidates: the one with the same answer units is marked; setting the other to not used clears the stop (N7)
    await p.evaluate(async ([P, B64]) => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle(P);
      const put = async (dd, n, data) => { const w = await (await dd.getFileHandle(n, { create: true })).createWritable(); await w.write(data); await w.close(); };
      await put(await d.getDirectoryHandle("figures"), "Q2_1.png", Uint8Array.from(atob(B64["figures/Q2_1.png"]), c => c.charCodeAt(0)));
      await put(d, "ZZ999_solutions_old.md", Uint8Array.from(atob(B64["ZZ999_solutions.md"]), c => c.charCodeAt(0))); }, [PREP, B64]);
    await p.click("#gateAgain"); await gateDone();
    L = await list();
    const marked = await p.evaluate(() => [...document.querySelectorAll("#rolesBody tr[data-labels-match]")].map(t => t.dataset.file).sort().join(","));
    check("I10 two solutions files: the stop two-solutions names both; each with the exam's answer units carries data-labels-match (N7)",
      L.length === 1 && L[0][1] === "two-solutions" && L[0][2] === "ZZ999_solutions.md,ZZ999_solutions_old.md" && /ZZ999_solutions\.md/.test(marked) && /ZZ999_solutions_old\.md/.test(marked), JSON.stringify(L) + " " + marked);
    await p.selectOption('tr[data-file="ZZ999_solutions_old.md"] select[data-f="role"]', "unused"); await p.waitForTimeout(300); await gateDone();
    L = await list(); g = await readJSON("record/gate.json");
    check("I11 the person sets the second file to not used: the stop clears, the file is reported, Continue is offered; the choice is kept in record\\gate.json",
      L.length === 1 && L[0][0] === "report" && L[0][1] === "file-unused" && await p.isVisible("#gateContinue") && g.ok && g.choices["ZZ999_solutions_old.md"] === "unused", JSON.stringify(L));
    await p.click("#gateContinue");
    await p.waitForTimeout(0);
    check("I12 Continue opens the answer units, as the gate read them", await until(() => document.querySelector('section[data-gl-screen="intake-units"]:not(.hide)'))
      && (await p.evaluate(() => [...document.querySelectorAll("#unitsBody tr")].map(t => t.dataset.name).join(" "))) === "1(a) 1(b) 2");
    st = await strip();
    check("I12b on the answer units: Now: Checking the answer units; Bringing in your exam done",
      st[0] === "Now: Checking the answer units" && /bring:done units:now approve:next/.test(st[1]), st.join(" | "));

    // B3: the answer-unit screen
    const rows = () => p.evaluate(() => [...document.querySelectorAll("#unitsBody tr")].map(t => ({ n: t.dataset.unit, name: t.dataset.name, q: t.dataset.question, part: t.dataset.part, sub: t.dataset.sub,
      gen: t.dataset.labelGeneric, own: t.dataset.labelAsWritten, points: t.querySelector('[data-f="points"]').value, space: t.querySelector('[data-f="space_cm"]').value,
      defaulted: t.querySelector('[data-f="space_cm"]').hasAttribute("data-defaulted"), arrives: t.querySelector("[data-arrives]").dataset.arrives, form: t.querySelector('[data-f="form"]').value,
      ai: t.querySelector('[data-f="ai"]').checked, line: t.querySelector("[data-line]").textContent })));
    let R = await rows();
    check("U1 the answer units: one row each, with its place (data-question, data-part, data-sub), both labels, points; 10 cm a part and 15 cm a question without parts, marked data-defaulted; handwritten; written; AI ticked (N8, E26, S5)",
      R.map(r => [r.name, r.q, r.part, r.sub, r.gen, r.own, r.points, r.space, r.defaulted, r.arrives, r.form, r.ai].join("/")).join(" ")
      === "1(a)/1/a//1(a)/1(a)/4/10/true/handwritten/written/true 1(b)/1/b//1(b)/1(b)/6/10/true/handwritten/written/true 2/2///2/2/20/15/true/handwritten/written/true" && await marks()
      && (await p.textContent("[data-gl-screen=intake-units] [data-gl-primary]")).trim() === "These are right: continue", JSON.stringify(R));
    await p.fill('tr[data-unit="0"] [data-f="space_cm"]', "7"); await p.press('tr[data-unit="0"] [data-f="space_cm"]', "Tab"); await p.waitForTimeout(400);
    await p.uncheck('tr[data-unit="2"] [data-f="ai"]'); await p.waitForTimeout(400);
    R = await rows(); let D = await readJSON("record/units_draft.json");
    check("U2 a change is saved at once: 1(a) at 7 cm, no longer marked as GradeLoop's value; recorded with the check-in's name and the time",
      R[0].space === "7" && !R[0].defaulted && D.units[0].space_cm === 7 && D.units[0].space_defaulted === false
      && D.changes[0].field === "units[0].space_cm" && D.changes[0].from === 10 && D.changes[0].to === 7 && D.changes[0].by === "A. Tester99" && !isNaN(Date.parse(D.changes[0].at)), JSON.stringify(D && D.changes));
    check("U3 an exam's answers are handwritten, with no other way offered (E135); a tick taken off is recorded",
      await p.evaluate(() => !document.querySelector('#unitsBody [data-f="arrives"]') && [...document.querySelectorAll("#unitsBody [data-arrives]")].every(c => c.textContent === "Handwritten")) && !R[2].ai
      && D.changes.some(c => c.field === "units[2].ai" && c.from === true && c.to === false), JSON.stringify(R[2]));
    await p.check('tr[data-unit="2"] [data-f="ai"]'); await p.waitForTimeout(400);
    await p.selectOption("#labelsChoice", "as written"); await p.waitForTimeout(400);
    D = await readJSON("record/units_draft.json");
    check("U4 ticking it again is the person's own step, recorded; the labels choice is one choice for the whole exam, recorded",
      D.units[2].ai === true && D.changes.some(c => c.field === "units[2].ai" && c.from === false && c.to === true) && D.labels === "as written" && D.changes.some(c => c.field === "labels" && c.to === "as written"));
    await p.reload(); await p.waitForTimeout(600);
    await p.evaluate(e => { window.__pick.push(e); }, EXAM); await p.click("[data-choose]"); await gateDone();
    await p.click("#gateContinue"); await until(() => document.querySelector('section[data-gl-screen="intake-units"]:not(.hide)'));
    check("N14a the answer-unit screen keeps the UI rules: one main button (These are right: continue), the one-line why, the details folded (N14)", await marks() && await primaryIs("unitsContinue"));
    R = await rows();
    check("U5 the changes survive a reload: 7 cm, the unit ticked for AI again, labels as written (B3)",
      R[0].space === "7" && R[2].arrives === "handwritten" && R[2].ai && (await p.inputValue("#labelsChoice")) === "as written", JSON.stringify(R));

    // B4: the approval, once
    await p.click("#unitsContinue");
    check("A1 the approval screen: one main button, Approve the solutions and rubrics; the approver's name from the check-in (#intakeBy, N10); each unit's final answer and items",
      await until(() => document.querySelector('section[data-gl-screen="intake-approve"]:not(.hide)')) && await marks() && (await p.inputValue("#intakeBy")) === "A. Tester99"
      && (await p.evaluate(() => document.querySelectorAll("#approveBody tr").length)) === 3 && /12 W/.test(await p.textContent("#approveBody")));
    const t0a = Date.now();
    await p.click("#intakeApprove"); await until(() => /Approved by A\. Tester99/.test(document.getElementById("approveMsg").textContent));
    const V = await readJSON("record/v1/exam_record.json"), steps2 = (await readJSON("record/steps.json")).steps;
    let contentOk = !!V; for (const [rel, sha] of Object.entries((V && V.content) || {})) { const b = await readFile(EXAM, rel); if (!b || require("crypto").createHash("sha256").update(Buffer.from(b)).digest("hex") !== sha) contentOk = false; }
    check("A2 version 1 of the exam record: who approved and when, the units as confirmed (7 cm, the unit ticked again, labels as written), the screen's changes, made_by (sections 3.3, 4.1)",
      V && V.version === 1 && V.based_on === null && V.approval.by === "A. Tester99" && Date.parse(V.approval.at) >= t0a - 5000 && V.labels === "as written" && V.units[0].space_cm === 7 && V.units[2].arrives === "handwritten" && V.units[2].ai === true
      && V.changes.length >= 4 && V.made_by && /^[0-9a-f]{64}$/.test(V.made_by.fingerprint) && V.exam_id && V.pre_prepared && Object.keys(V.pre_prepared.files).length === 5, JSON.stringify(V && { ...V, units: undefined, content: undefined }).slice(0, 600));
    check("A3 its content names every shop file, each matching byte for byte: the author input, the figure, every rubric file and solutions_approval.json (revision 8)",
      contentOk && ["author/author_input.md", "author/figures/Q2_1.png", "grading/rubric/q00.json", "grading/rubric/q01.json", "grading/rubric/q02.json", "solutions_approval.json"].every(k => k in V.content), JSON.stringify(V && V.content));
    const q0 = await readJSON("grading/rubric/q00.json"), sa = await readJSON("solutions_approval.json"), ai = Buffer.from(await readFile(EXAM, "author/author_input.md")).toString("utf8");
    check("A4 the rubric files: the unit's label, points, kind A as add, the rubric's final answer, approved by the approver, the version by number only, history (section 3.2.1)",
      q0.question === "1(a)" && q0.points === 4 && q0.mode === "add" && q0.answer === "12 W" && q0.status === "approved" && q0.approved_by === "A. Tester99"
      && JSON.stringify(q0.exam_record) === '{"version":1}' && q0.history[0].version === 1 && q0.items.at(-1).id === "none" && sa.via === "intake" && JSON.stringify(sa.exam_record) === '{"version":1}', JSON.stringify(q0));
    check("A5 the author input: the labels line, each unit's label, points and answer space, the figure line; no points phrase in the words (section 3.1.1, N1)",
      /^labels: as written$/m.test(ai) && /^label: 1\(a\)$/m.test(ai) && /^points: 4$/m.test(ai) && /^answer space: 7 cm$/m.test(ai) && /!\[\]\(figures\/Q2_1\.png\)/.test(ai) && !/\(4 points\)/.test(ai), ai);
    check("A6 the approval and the version are steps in record\\steps.json, with the approver and the time (section 4.4)",
      steps2.some(x => x.step === "approval" && x.by === "A. Tester99" && x.version === 1) && steps2.some(x => x.step === "version" && x.version === 1));

    // B4b: GradeLoop checks its own files after the approval, and on Check again
    await until(() => document.querySelector("#certList[data-gl-done]"));
    let C = await p.evaluate(() => [...document.querySelectorAll("#certList li")].map(li => li.dataset.code + ":" + li.dataset.ok));
    let certs = await readJSON("record/certifications.json");
    check("C1 version 1 is checked at once: every check of section 7 passes, \"GradeLoop checked its own files: everything is in place.\"; the run is recorded with its version, fingerprint and made_by, and as a step",
      C.length === 15 && C.every(x => /:true$/.test(x)) && /GradeLoop checked its own files: everything is in place\./.test(await p.textContent("#certSay"))
      && certs.runs.length === 1 && certs.runs[0].version === 1 && certs.runs[0].ok && /^[0-9a-f]{64}$/.test(certs.runs[0].fingerprint) && certs.runs[0].made_by
      && (await readJSON("record/steps.json")).steps.some(x => x.step === "certification" && x.result === "pass"), C.join(" "));
    await p.evaluate(async E => { const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle(E)).getDirectoryHandle("author");
      const f = await d.getFileHandle("author_input.md"), t = await (await f.getFile()).text(), w = await f.createWritable(); await w.write(t.replace("points: 20", "points: 21")); await w.close(); }, EXAM);
    await p.click("#certAgain"); await until(() => document.querySelector("#certList[data-gl-done]") && document.querySelectorAll("#certList li[data-ok=false]").length > 0);
    C = await p.evaluate(() => [...document.querySelectorAll("#certList li[data-ok=false]")].map(li => li.dataset.code).sort().join(","));
    certs = await readJSON("record/certifications.json");
    check("C2 a planted fault (the author input's points changed on disk), then Check again: points-sum and content-changed shown with data-ok false, in plain words; the run recorded as failed (N11)",
      C === "content-changed,points-sum" && certs.runs.length === 2 && certs.runs[1].ok === false && /changed since GradeLoop wrote it/.test(await p.textContent("#certList")), C);
    check("C3 the word \"certified\" never appears on the page", !/certified/i.test(await p.evaluate(() => document.body.innerText)));
    await p.reload(); await p.waitForTimeout(600);
    await p.evaluate(e => { window.__pick.push(e); }, EXAM); await p.click("[data-choose]");
    check("C4 the exam, opened again, opens on the approval screen with version 1 approved and its last check (failed: points-sum, content-changed), not checked again unasked",
      await until(() => document.querySelector('section[data-gl-screen="intake-approve"]:not(.hide)') && document.querySelector("#certList[data-gl-done]"))
      && /Approved by A\. Tester99/.test(await p.textContent("#approveMsg")) && (await p.evaluate(() => [...document.querySelectorAll("#certList li[data-ok=false]")].map(li => li.dataset.code).sort().join(","))) === "content-changed,points-sum"
      && (await readJSON("record/certifications.json")).runs.length === 2);

    // B5d, section 4.1: after the approval, each change makes a new version, never an edit in place, checked again at once
    check("N14b once approved, with the last check failing, the one main button is Check again; the approval button stays, done and greyed, not a second main button (U-1, U-8)",
      await marks() && !(await p.isVisible("#toWho")) && await primaryIs("certAgain") && await p.isDisabled("#intakeApprove") && (await p.getAttribute("#intakeApprove", "data-gl-primary")) === null);
    await p.click("#toUnits"); await until(() => document.querySelector('section[data-gl-screen="intake-units"]:not(.hide)'));
    await p.fill('tr[data-unit="2"] [data-f="space_cm"]', "12"); await p.press('tr[data-unit="2"] [data-f="space_cm"]', "Tab");
    await until(() => !!(window.GLI.last && GLI.last.version && GLI.last.version.version === 2 && GLI.last.certification && GLI.last.certification.version === 2), null, 20000);
    check("US1 a change after the approval says on the answer-unit screen what was done: \"Version 2 made and checked: everything is in place.\" (#unitsSaid, U-6)",
      await until(() => document.getElementById("unitsSaid").textContent === "Version 2 made and checked: everything is in place.") && await p.isVisible("#unitsSaid"), await p.textContent("#unitsSaid"));
    let V2 = await readJSON("record/v2/exam_record.json"), V1b = await readJSON("record/v1/exam_record.json"), runs = (await readJSON("record/certifications.json")).runs;
    check("V1 a change after the approval: version 2, based_on 1, the same exam_id, changes naming units[2].space_cm from 15 to 12 with who and when; version 1 unchanged; version 2 checked at once and passing (section 4.1)",
      V2 && V2.based_on === 1 && V2.exam_id === V1b.exam_id && V2.changes.length === 1 && V2.changes[0].field === "units[2].space_cm" && V2.changes[0].from === 15 && V2.changes[0].to === 12 && V2.changes[0].by === "A. Tester99"
      && V1b.units[2].space_cm === 15 && runs.at(-1).version === 2 && runs.at(-1).ok && JSON.stringify((await readJSON("grading/rubric/q00.json")).exam_record) === '{"version":2}', JSON.stringify(V2 && V2.changes) + JSON.stringify(runs.at(-1)));
    await p.fill('tr[data-unit="0"] [data-f="space_cm"]', "9"); await p.press('tr[data-unit="0"] [data-f="space_cm"]', "Tab");
    await until(() => !!(GLI.last && GLI.last.version && GLI.last.version.version === 3 && GLI.last.certification && GLI.last.certification.version === 3), null, 20000);
    const V3r = await readJSON("record/v3/exam_record.json");
    check("R3 a second answer space changed after the approval: version 3, 9 cm (A5)", V3r && V3r.based_on === 2 && V3r.units[0].space_cm === 9);
    // V4: a rubric edited and approved again in Grade (as Grade's editor writes it): the intake makes the next version on opening
    await p.evaluate(async E => { const d = await (await (await (await navigator.storage.getDirectory()).getDirectoryHandle(E)).getDirectoryHandle("grading")).getDirectoryHandle("rubric");
      const f = await d.getFileHandle("q01.json"), r = JSON.parse(await (await f.getFile()).text());
      r.items[0].text = "R = V / I, with the units"; r.edited_by = "A. Grader99"; r.edited_at = "2026-12-20T19:00:00.000Z"; r.status = "approved"; r.approved_by = "A. Grader99"; r.approved_at = "2026-12-20T19:00:00.000Z";
      r.history = [...(r.history || []), { status: "approved", by: "A. Grader99", at: "2026-12-20T19:00:00.000Z" }];
      const w = await f.createWritable(); await w.write(JSON.stringify(r, null, 1)); await w.close(); }, EXAM);
    await p.reload(); await p.waitForTimeout(600);
    await p.evaluate(e => { window.__pick.push(e); }, EXAM); await p.click("[data-choose]");
    await until(() => document.querySelector('section[data-gl-screen="intake-approve"]:not(.hide)') && document.querySelector("#certList[data-gl-done]"), null, 30000);
    const V4r = await readJSON("record/v4/exam_record.json"), q1 = await readJSON("grading/rubric/q01.json");
    check("V4 a rubric approved again in Grade: on opening, version 4, based_on 3, changes naming q01's rubric with who and when from its history, the approval from it; checked and passing; the edit carried",
      V4r && V4r.based_on === 3 && V4r.changes.length === 1 && V4r.changes[0].field === "grading/rubric/q01.json" && V4r.changes[0].by === "A. Grader99" && V4r.changes[0].at === "2026-12-20T19:00:00.000Z"
      && V4r.approval.by === "A. Grader99" && (await readJSON("record/certifications.json")).runs.at(-1).version === 4 && (await readJSON("record/certifications.json")).runs.at(-1).ok
      && q1.items[0].text === "R = V / I, with the units" && JSON.stringify(q1.exam_record) === '{"version":4}', JSON.stringify(V4r && V4r.changes));

    // B5d, section 5: the zip. Student data planted in the assessment folder must never reach it (section 5.3)
    await p.evaluate(async E => { const ex = await (await navigator.storage.getDirectory()).getDirectoryHandle(E);
      const put = async (d, n, t) => { const w = await (await d.getFileHandle(n, { create: true })).createWritable(); await w.write(t); await w.close(); };
      await put(await ex.getDirectoryHandle("classlist"), "roster.csv", "id,name\n99000001,Planted Student99\n"); await put(await ex.getDirectoryHandle("scans"), "scan_99.pdf", "%PDF-1.4 planted");
      await put(ex, "grades.csv", "99000001,10\n"); }, EXAM);
    const rubricRaw = await readFile(EXAM, "grading/rubric/q02.json");
    const setRubric = text => p.evaluate(async ([E, t]) => { const d = await (await (await (await navigator.storage.getDirectory()).getDirectoryHandle(E)).getDirectoryHandle("grading")).getDirectoryHandle("rubric");
      const w = await (await d.getFileHandle("q02.json")).createWritable(); await w.write(t); await w.close(); }, [EXAM, text]);
    // V5: a rubric changed in Grade and not approved again stops the zip only, and makes no version
    const q2 = JSON.parse(Buffer.from(rubricRaw).toString("utf8")); q2.items[0].text += " (edited)"; q2.status = "draft";
    await setRubric(JSON.stringify(q2, null, 1));
    await zipScreen(); await until(() => document.querySelector('section[data-gl-screen="intake-zip"]:not(.hide)'));
    const dl = []; p.on("download", d => dl.push(d));
    await p.click("#zipSave"); await until(() => document.querySelector("#zipCheck li"));
    check("V5 a rubric changed and not approved again: the zip stops, saying so (data-code rubric-not-approved), no zip, no new version (E47 (5))",
      /rubric was changed in Grade and not approved again\./.test(await p.textContent('#zipCheck li[data-code="rubric-not-approved"]').catch(() => "")) && !dl.length && !(await readJSON("record/v5/exam_record.json")),
      await p.textContent("#zipCheck"));
    await setRubric(Buffer.from(rubricRaw).toString("utf8"));
    check("Z0 the zip screen: one main button, Save your exam's zip; the one-line why; the details folded (N14); the sentence of section 5.1",
      await marks() && (await p.textContent("#sZip .lead")).includes("Keep this zip in place of your prepared folder: it holds your exam as it now stands, with the print record, so you can pick it up again without going through the steps again."));
    const saveZip = async () => { const w = p.waitForEvent("download", { timeout: 20000 }); await p.click("#zipSave"); const d = await w; return { name: d.suggestedFilename(), bytes: fs.readFileSync(await d.path()) }; };
    const z4 = await saveZip(); await until(() => !!(GLI.last && GLI.last.zip && GLI.last.zip.version === 4));
    const unzip = bytes => p.evaluate(async b64 => { const f = await GLI.readZip(Uint8Array.from(atob(b64), c => c.charCodeAt(0))); return Object.fromEntries(Object.entries(f).map(([k, v]) => [k, new TextDecoder().decode(v)])); }, bytes.toString("base64"));
    const zf = await unzip(z4.bytes), names = Object.keys(zf).sort(), man = JSON.parse(zf["gradeloop/manifest.json"]);
    const want = ["ZZ999_exam.md", "ZZ999_solutions.md", "ZZ999_rubric.md", "gradeloop/manifest.json", "gradeloop/steps.json", "gradeloop/exam_record.json",
      "gradeloop/versions/v1.json", "gradeloop/versions/v2.json", "gradeloop/versions/v3.json", "gradeloop/gate.json", "gradeloop/certifications.json", "gradeloop/checkin.json", "gradeloop/who_grades.json",
      "gradeloop/rubric/q00.json", "gradeloop/rubric/q01.json", "gradeloop/rubric/q02.json", "gradeloop/solutions_approval.json"];
    const gb = await readJSON("record/given_back.json"), st4 = (await readJSON("record/steps.json")).steps.at(-1), v4fp = (await readJSON("record/certifications.json")).runs.at(-1).fingerprint;
    check("S1 Save your exam's zip: in99_exam_v4_gradeloop.zip, the fixed list of section 5.2 and nothing else, the exam, solutions and rubric under the names the gate took them by; its manifest lists every file with its SHA-256, the exam_id, version 4, the version's fingerprint and made_by",
      z4.name === "in99_exam_v4_gradeloop.zip" && want.every(w => names.includes(w)) && names.filter(x => x.startsWith("gradeloop/pre_prepared/")).length === Object.keys((await readJSON("record/v4/exam_record.json")).pre_prepared.files).length
      && names.filter(x => !want.includes(x) && !x.startsWith("gradeloop/pre_prepared/") && !x.startsWith("figures/")).length === 0
      && man.gradeloop_post_prepared === 1 && man.version === 4 && man.fingerprint === v4fp && man.exam_id === V2.exam_id && man.made_by && /^[0-9a-f]{64}$/.test(man.made_by.fingerprint)
      && Object.keys(man.files).length === names.length - 1 && zf["gradeloop/exam_record.json"] === Buffer.from(await readFile(EXAM, "record/v4/exam_record.json")).toString("utf8"),
      JSON.stringify([z4.name, want.filter(w => !names.includes(w)), names.filter(x => x.startsWith("gradeloop/pre_prepared/")).length, Object.keys(files).length, names.filter(x => !want.includes(x) && !x.startsWith("gradeloop/pre_prepared/") && !x.startsWith("figures/")), man.version, man.fingerprint === v4fp, man.exam_id === V2.exam_id]));
    check("S1b the zip is recorded: record\\given_back.json gains version 4, the version's fingerprint, the zip's own SHA-256 and the time; the step zip_given, with made_by (sections 4.4, 5.1)",
      gb && gb.zips.length === 1 && gb.zips[0].version === 4 && gb.zips[0].version_fingerprint === v4fp && gb.zips[0].fingerprint === require("crypto").createHash("sha256").update(z4.bytes).digest("hex")
      && st4.step === "zip_given" && st4.version === 4 && st4.result === z4.name && !!(st4.made_by && st4.made_by.fingerprint), JSON.stringify(st4));
    const all = Object.values(zf).join("\n");
    check("S2 no student data reaches the zip: not the planted class list, scan or grades file, nor the working file units_draft.json (section 5.3)",
      !/Planted Student99|99000001|planted/.test(all) && !names.some(x => /roster|scan_99|(^|\/)grades|units_draft|record_of_use/.test(x)));
    check("S5 the zip passes GradeLoop's own gate: its top-level files read back with no stop and the version's units and points (section 5.5)",
      await p.evaluate(async b64 => { const f = await GLI.readZip(Uint8Array.from(atob(b64), c => c.charCodeAt(0))), top = {};
        for (const [k, v] of Object.entries(f)) if (!k.startsWith("gradeloop/")) top[k] = /\.md$/.test(k) ? new TextDecoder().decode(v) : v;
        const r = GLI.gate(top), rec = JSON.parse(new TextDecoder().decode(f["gradeloop/exam_record.json"]));
        return r.ok && r.units.map(u => u.label_generic + ":" + u.points).join(" ") === rec.units.map(u => u.label_generic + ":" + u.points).join(" "); }, z4.bytes.toString("base64")));
    // picking up again (section 5.4)
    const pick = async bytes => { await p.evaluate(() => { document.querySelector("#zipCheck").innerHTML = ""; }); await p.setInputFiles("#zipPick", { name: "pick.zip", mimeType: "application/zip", buffer: bytes });
      await until(() => document.querySelector("#zipCheck li[data-code]")); return p.evaluate(() => [...document.querySelectorAll("#zipCheck li")].map(li => li.dataset.code || "").join(",")); };
    let codes = await pick(z4.bytes);
    await until(() => document.querySelector('section[data-gl-screen="intake-approve"]:not(.hide)') && document.querySelector("#certList[data-gl-done]"));
    check("S3 the zip just given, chosen again: zip-ok; GradeLoop resumes in this assessment folder at version 4 (step resumed), nothing copied back, on the solutions and rubrics screen",
      codes === "zip-ok" && (await readJSON("record/steps.json")).steps.some(x => x.step === "resumed" && x.version === 4) && !(await readJSON("record/v5/exam_record.json")) && (await screenNow()) === "intake-approve", codes + " " + await screenNow());
    const rezip = (bytes, how) => p.evaluate(async ([b64, how]) => { const f = await GLI.readZip(Uint8Array.from(atob(b64), c => c.charCodeAt(0)));
      if (how === "exam") f["ZZ999_exam.md"] = new TextEncoder().encode(new TextDecoder().decode(f["ZZ999_exam.md"]) + "\nAn added line.\n");
      if (how === "other") { const m = JSON.parse(new TextDecoder().decode(f["gradeloop/manifest.json"])); m.exam_id = "ZZ999-other"; f["gradeloop/manifest.json"] = new TextEncoder().encode(JSON.stringify(m)); }
      const chunks = []; await GLW.writeZip({ write: async d => { chunks.push(d); } }, Object.entries(f).map(([name, data]) => ({ name, data })));
      const u = new Uint8Array(await new Blob(chunks).arrayBuffer()); let s = ""; for (const x of u) s += String.fromCharCode(x); return btoa(s); }, [bytes.toString("base64"), how]).then(x => Buffer.from(x, "base64"));
    await zipScreen();
    codes = await pick(await rezip(z4.bytes, "exam"));
    check("S4 a zip whose exam was changed after GradeLoop wrote it: zip-file-changed, naming the file; Take it in as a new prepared folder offered; nothing resumed",
      codes === "zip-file-changed" && (await p.textContent('#zipCheck li[data-code="zip-file-changed"]')).includes("A file inside this zip was changed after GradeLoop wrote it: ZZ999_exam.md") && await p.isVisible("#zipAsNew")
      && (await readJSON("record/steps.json")).steps.filter(x => x.step === "resumed").length === 1, codes);
    codes = await pick(await rezip(z4.bytes, "other"));
    check("S4b a zip for another exam: zip-other-exam, This zip is for another exam.", codes === "zip-other-exam" && (await p.textContent("#zipCheck")).includes("This zip is for another exam."), codes);
    // a later version and its zip; the earlier zip is then not the last one given
    await p.click("#zipUnits"); await until(() => document.querySelector('section[data-gl-screen="intake-units"]:not(.hide)'));
    await p.fill('tr[data-unit="2"] [data-f="space_cm"]', "10"); await p.press('tr[data-unit="2"] [data-f="space_cm"]', "Tab");
    await until(() => !!(GLI.last && GLI.last.certification && GLI.last.certification.version === 5 && GLI.last.certification.ok), null, 20000);
    await p.click("#unitsContinue"); await until(() => document.querySelector('section[data-gl-screen="intake-approve"]:not(.hide)') && !document.querySelector("#toWho.hide"));
    await until(() => document.querySelector("#toWho[data-gl-primary]"));      // the page picks its one button once it has read the record
    check("N14c once approved, with the last check passing, the one main button is what to do now, Continue: Who grades (U-1, U-8)", await marks() && await primaryIs("toWho"));
    await p.evaluate(() => drawNext()); check("N14d a redraw that comes late leaves that button as it is", await marks() && await primaryIs("toWho"));
    await zipScreen(); const z5 = await saveZip(); await until(() => !!(GLI.last && GLI.last.zip && GLI.last.zip.version === 5));
    codes = await pick(z4.bytes);
    check("S4c the zip of version 4, after version 5's was given: zip-not-last, This is not the last version GradeLoop gave you for this exam: it is version 4; the last is version 5.",
      z5.name === "in99_exam_v5_gradeloop.zip" && codes === "zip-not-last" && (await p.textContent("#zipCheck")).includes("This is not the last version GradeLoop gave you for this exam: it is version 4; the last is version 5."), codes);
    // in a new exam (or on another computer): the record restored, and the version checked again here
    await p.evaluate(async E => { const o = await navigator.storage.getDirectory(); try { await o.removeEntry(E, { recursive: true }); } catch (e) {}
      const ex = await o.getDirectoryHandle(E, { create: true }); for (const s of ["author", "scans", "classlist"]) await ex.getDirectoryHandle(s, { create: true });
      const c = GLC.blank(); c.persona.name = "B. Tester99"; c.exam.source = "prepared_folder"; c.exam.solved_by = { who: "me" }; c.exam.drafted_by = { who: "Claude" }; c.exam.kind = "exam"; c.exam.course = "ZZ 999"; c.exam.title = "Quiz"; c.exam.term = "Fall 2026";
      const w = await (await ex.getFileHandle("checkin.json", { create: true })).createWritable(); await w.write(JSON.stringify(c)); await w.close(); }, "in99_exam2");
    await p.reload(); await p.waitForTimeout(600); await p.evaluate(e => { window.__pick.push(e); }, "in99_exam2"); await p.click("[data-choose]");
    await until(() => document.querySelector('section[data-gl-screen="intake-folder"]:not(.hide)'));
    await p.setInputFiles("#zipPick", { name: z5.name, mimeType: "application/zip", buffer: z5.bytes });
    await until(() => document.querySelector('section[data-gl-screen="intake-approve"]:not(.hide)') && document.querySelector("#certList[data-gl-done]"), null, 30000);
    await until(() => document.querySelector('section[data-gl-screen="intake-approve"]:not(.hide)') && document.querySelector("#certList[data-gl-done]"), null, 30000);
    const r2 = await p.evaluate(async () => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle("in99_exam2"), rd = async (...q) => { try { let x = d; for (const y of q.slice(0, -1)) x = await x.getDirectoryHandle(y); return await (await (await x.getFileHandle(q.at(-1))).getFile()).text(); } catch (e) { return null; } };
      const j = async (...q) => { const t = await rd(...q); return t ? JSON.parse(t) : null; };
      return { v5: await j("record", "v5", "exam_record.json"), v6: await j("record", "v6", "exam_record.json"), v1: await j("record", "v1", "exam_record.json"), runs: ((await j("record", "certifications.json")) || {}).runs || [],
        steps: ((await j("record", "steps.json")) || {}).steps || [], q01: await rd("grading", "rubric", "q01.json"), appr: await rd("solutions_approval.json") }; });
    const z5f = await unzip(z5.bytes);
    check("S3b the zip chosen in a new assessment folder: the exam record restored with its versions, certifications and steps; the rubric and approval files restored byte for byte (Z1, with Grade's edit); version 5 checked again on this computer and passing; no new version made",
      !!(r2.v5 && r2.v5.version === 5 && r2.v1 && !r2.v6 && r2.runs.at(-1) && r2.runs.at(-1).version === 5 && r2.runs.at(-1).ok && r2.steps.some(x => x.step === "resumed" && x.result === "restored")
        && r2.q01 === z5f["gradeloop/rubric/q01.json"] && /R = V \/ I, with the units/.test(r2.q01) && r2.appr === z5f["gradeloop/solutions_approval.json"]),
      JSON.stringify([!!r2.v5, !!r2.v6, r2.runs.map(r => r.version + ":" + r.ok), r2.steps.slice(-3).map(x => x.step + ":" + x.result)]));
    await p.evaluate(async () => { try { await (await navigator.storage.getDirectory()).removeEntry("in99_exam2", { recursive: true }); } catch (e) {} });

    // the Certifier's finding on 08b55b7 (03:17): an assessment folder whose name says "as written", labels as written. The zip
    // named its files from the folder, and the gate sets an "as written" name aside (input spec 0.6, section 1), so the
    // zip's own gate found no exam file. The zip now keeps the names the gate took the files by.
    const EXA = "in99_as_written", PRA = "in99_as_written_prep";
    await p.evaluate(async ([EXAM, PREP, B64]) => {
      const o = await navigator.storage.getDirectory(); for (const nm of [EXAM, PREP]) try { await o.removeEntry(nm, { recursive: true }); } catch (e) {}
      const put = async (d, path, data) => { const parts = path.split("/"); for (const x of parts.slice(0, -1)) d = await d.getDirectoryHandle(x, { create: true });
        const w = await (await d.getFileHandle(parts.at(-1), { create: true })).createWritable(); await w.write(data); await w.close(); };
      const ex = await o.getDirectoryHandle(EXAM, { create: true }); for (const s of ["author", "scans", "classlist"]) await ex.getDirectoryHandle(s, { create: true });
      const c = GLC.blank(); c.persona.name = "A. Tester99"; c.exam.source = "prepared_folder"; c.exam.solved_by = { who: "me" }; c.exam.drafted_by = { who: "Claude" }; c.exam.kind = "exam"; c.exam.course = "ZZ 999"; c.exam.title = "Quiz"; c.exam.term = "Fall 2026";
      await put(ex, "checkin.json", JSON.stringify(c, null, 2));
      const pr = await o.getDirectoryHandle(PREP, { create: true }); for (const [k, v] of Object.entries(B64)) await put(pr, k, Uint8Array.from(atob(v), ch => ch.charCodeAt(0)));
    }, [EXA, PRA, B64]);
    await p.reload(); await p.waitForTimeout(600); await p.evaluate(e => window.__pick.push(e), EXA); await p.click("[data-choose]");
    await until(() => document.querySelector('section[data-gl-screen="intake-folder"]:not(.hide)'));
    await p.evaluate(e => window.__pick.push(e), PRA); await p.click("#folderPick"); await gateDone();
    await p.click("#gateContinue"); await until(() => document.querySelector('section[data-gl-screen="intake-units"]:not(.hide)'));
    await p.selectOption("#labelsChoice", "as written"); await p.waitForTimeout(300);
    await p.click("#unitsContinue"); await until(() => document.querySelector('section[data-gl-screen="intake-approve"]:not(.hide)'));
    await p.evaluate(([i, v]) => { const e = document.getElementById(i); if (!e.readOnly) { e.value = v; e.dispatchEvent(new Event("input", { bubbles: true })); } }, ["intakeBy", "A. Tester99"]); await p.click("#intakeApprove");
    await until(() => document.querySelector("#certList[data-gl-done]") && !document.querySelector("#toWho.hide"), null, 30000);
    // I14 trace: with I14_FORCE, the page's write of record\given_back.json waits until the test has begun removing the
    // assessment folder (the step after ZA1), so the two meet every time, as they do now and then by timing alone
    if (process.env.I14_FORCE) await p.evaluate(() => { const o = FileSystemFileHandle.prototype.createWritable;
      FileSystemFileHandle.prototype.createWritable = async function (...a) { if (this.name === "given_back.json") { const t = Date.now(); while (!window.__removing && Date.now() - t < 12000) await new Promise(r => setTimeout(r, 5)); } return o.apply(this, a); }; });
    await zipScreen(); const wa = p.waitForEvent("download", { timeout: 20000 }).catch(() => null); await p.click("#zipSave"); const da = await wa;
    // I14: the download is offered before the zip is recorded; the folder is removed only once the page has recorded it
    // (record\given_back.json and the step zip_given). Root cause of I14: the test removed the assessment folder as soon as the
    // download came, while the page was still writing given_back.json there.
    const zaRec = process.env.I14_NOFIX ? true : await until(() => !!(GLI.last && GLI.last.zip && GLI.last.zip.name === "in99_as_written_v1_gradeloop.zip"), null, 20000);
    if (!process.env.I14_NOFIX) {
    // I14b: a zip given whose record cannot be written says so, with what to do (it was silent: an uncaught error)
    const rdA = async rel => { const a = await readFile(EXA, rel); return a ? JSON.parse(Buffer.from(a).toString("utf8")) : null; }, gb0 = await rdA("record/given_back.json");
    await p.evaluate(() => { const o = FileSystemFileHandle.prototype.createWritable; window.__cw = o;
      FileSystemFileHandle.prototype.createWritable = async function (...a) { if (this.name === "given_back.json") throw new DOMException("held for the test", "NoModificationAllowedError"); return o.apply(this, a); }; });
    const errs14 = errs.length, wb = p.waitForEvent("download", { timeout: 20000 }).catch(() => null); await p.click("#zipSave"); const db = await wb;
    await until(() => /could not record it/.test(document.getElementById("zipSaid").textContent), null, 20000);
    const said14 = await p.textContent("#zipSaid"), gb1 = await rdA("record/given_back.json");
    await p.evaluate(() => { FileSystemFileHandle.prototype.createWritable = window.__cw; });
    check("I14b a zip given whose record cannot be written: the page says the zip is in the downloads but not recorded, and to press Save again; no page error; the record is unchanged",
      !!db && said14.startsWith("in99_as_written_v1_gradeloop.zip is in your downloads, but GradeLoop could not record it in the assessment folder (") && said14.endsWith("Press Save your exam's zip again.")
      && errs.length === errs14 && JSON.stringify(gb0) === JSON.stringify(gb1), JSON.stringify({ said14, n: errs.length - errs14 }));
    }
    const za = da ? await unzip(fs.readFileSync(await da.path())) : {};
    check("ZA1 an assessment folder named \"as written\", labels as written: the zip is given (in99_as_written_v1_gradeloop.zip), its files keep the names the gate took them by (ZZ999_exam.md, ZZ999_solutions.md, ZZ999_rubric.md), and its own gate finds the exam",
      !!da && zaRec && da.suggestedFilename() === "in99_as_written_v1_gradeloop.zip" && ["ZZ999_exam.md", "ZZ999_solutions.md", "ZZ999_rubric.md"].every(k => k in za) && !Object.keys(za).some(k => /^in99_as_written_/.test(k)),
      da ? Object.keys(za).filter(k => !k.startsWith("gradeloop/")).join(" ") : await p.textContent("#zipCheck"));
    await p.evaluate(async names => { const o = await navigator.storage.getDirectory(); window.__removing = true; for (const nm of names) try { await o.removeEntry(nm, { recursive: true }); } catch (e) {} }, [EXA, PRA]);

    // B4c, the question check after the AI selection (E41; E45 (R7)): a part that asks about
    // the student's family. (A question that asks for a name, an ID or a phone number stops at Bring in since E166: check_no_name_questions.js E3.)
    const EXQ = "in99_examq", PRQ = "in99_prepq";
    await p.evaluate(async ([EXQ, PRQ, B64]) => {
      const o = await navigator.storage.getDirectory();
      for (const nm of [EXQ, PRQ]) try { await o.removeEntry(nm, { recursive: true }); } catch (e) {}
      const put = async (d, path, data) => { const parts = path.split("/"); for (const x of parts.slice(0, -1)) d = await d.getDirectoryHandle(x, { create: true });
        const w = await (await d.getFileHandle(parts.at(-1), { create: true })).createWritable(); await w.write(data); await w.close(); };
      const ex = await o.getDirectoryHandle(EXQ, { create: true });
      for (const s of ["author", "scans", "classlist"]) await ex.getDirectoryHandle(s, { create: true });
      const c = GLC.blank(); c.persona.name = "A. Tester99"; c.exam.source = "prepared_folder"; c.exam.solved_by = { who: "me" }; c.exam.drafted_by = { who: "Claude" }; c.exam.kind = "exam";
      await put(ex, "checkin.json", JSON.stringify(c, null, 2));
      const pr = await o.getDirectoryHandle(PRQ, { create: true }), dec = v => Uint8Array.from(atob(v), ch => ch.charCodeAt(0));
      for (const [k, v] of Object.entries(B64)) await put(pr, k, k === "ZZ999_exam.md" ? new TextEncoder().encode(new TextDecoder().decode(dec(v)).replace("Find its resistance.", "Describe your family, then find its resistance.")) : dec(v));
    }, [EXQ, PRQ, B64]);
    await p.reload(); await p.waitForTimeout(600);
    await p.evaluate(e => { window.__pick.push(e); }, EXQ); await p.click("[data-choose]");
    await until(() => document.querySelector('section[data-gl-screen="intake-folder"]:not(.hide)'));
    await p.evaluate(e => { window.__pick.push(e); }, PRQ); await p.click("#folderPick"); await gateDone();
    const gq = await list();
    await p.click("#gateContinue"); await until(() => document.querySelector('section[data-gl-screen="intake-units"]:not(.hide)'));
    const flagged = () => p.evaluate(() => [...document.querySelectorAll('#unitsBody tr')].filter(t => t.querySelector('[data-flag="asks-identity"]')).map(t => t.dataset.name + ":" + t.querySelector('[data-flag]').textContent).join(" | "));
    let fl = await flagged();
    check("Q1 a part that asks about the student's family: the gate says nothing; on the answer units, that unit alone carries \"Consider making this part non-AI (people only).\" (data-flag, N9), kept in its flags",
      !gq.some(x => /^asks-/.test(x[1])) && fl === "1(b):Consider making this part non-AI (people only)." && JSON.stringify((await (async () => { const a = await readFile(EXQ, "record/units_draft.json"); return JSON.parse(Buffer.from(a).toString()); })()).units.map(u => u.flags)) === '[[],["asks-identity"],[]]', fl);
    await p.uncheck('tr[data-unit="0"] [data-f="ai"]'); await p.waitForTimeout(400);
    fl = await flagged();
    check("Q2 after another unit is made non-AI, the check runs again and 1(b) still carries the advice; unticking 1(b) itself clears it (advice only, A6)",
      fl === "1(b):Consider making this part non-AI (people only)." && await (async () => { await p.uncheck('tr[data-unit="1"] [data-f="ai"]'); await p.waitForTimeout(400); return (await flagged()) === ""; })(), fl);
    await p.evaluate(async names => { const o = await navigator.storage.getDirectory(); for (const nm of names) try { await o.removeEntry(nm, { recursive: true }); } catch (e) {} }, [EXQ, PRQ]);

    // no mathematics typesetter: the gate refuses, plainly, as a stop on the gate screen (coordinator, 17:53)
    const p2 = await ctx.newPage(); const errs2 = [];
    p2.on("pageerror", e => errs2.push(e.message));
    await p2.route(u => !u.href.startsWith(B), r => { away.push(r.request().url()); r.abort(); });
    await p2.route(u => /lib\/katex\/katex\.min\.js$/.test(u.href), r => r.fulfill({ status: 404, body: "" }));
    await p2.goto(B + "GradeLoop_intake.html?noauto=1"); await p2.waitForTimeout(600);
    await p2.evaluate(e => { window.__pick.push(e); }, EXAM); await p2.click("[data-choose]");
    const t0 = Date.now(); while (Date.now() - t0 < 15000 && !(await p2.evaluate(() => !!document.querySelector("#gateList[data-gl-done]")))) await p2.waitForTimeout(150);
    const errText = await p2.textContent("#gateError");
    check("I13 with no mathematics typesetter, the gate screen says so plainly, as a stop: the sentence shown, nothing listed as passed, Continue not offered",
      /GradeLoop could not load its mathematics typesetter, so it cannot check this folder\./.test(errText) && await p2.isVisible("#gateError")
      && !(await p2.isVisible("#gateContinue")) && (await p2.evaluate(() => document.querySelectorAll("#gateList li").length)) === 0
      && (await p2.textContent("[data-gl-screen=intake-gate] [data-gl-primary]")).trim() === "Check the folder again", errText);
    await p2.close();

    check("I14 no page error, and nothing sent off this computer", !errs.length && !errs2.length && !away.length, [...errs, ...errs2, ...away].join(" | "));
  } catch (e) { check("the run finished", false, e.stack || e.message); }
  finally {
    if (p) try { await p.evaluate(async names => { const o = await navigator.storage.getDirectory(); for (const nm of names) try { await o.removeEntry(nm, { recursive: true }); } catch (e) {} }, [EXAM, PREP]); } catch (e) {}
    await b.close(); srv.close();
  }
  console.log(`\n${ok === n && n > 0 ? "PASS" : "FAIL"} (${ok} of ${n} checks)`);
  process.exit(ok === n && n > 0 ? 0 : 1);
})();
