// The prepared-folder route through Print (B5; E42): the demo exam, brought in as a prepared folder, to the print file.
//
//   node tests/check_intake_print.js       (Playwright, one worker; GL_CHROME=<path> runs it with that Chrome)
//
// Step: 1 Typeset, the intake route (docs/INTAKE_INTERFACE.md, revision 9, sections 2, 3.1, 4.2, 9; N15).
// The prepared folder is made from the repository's own demo files (tests/intake_demo.js): synthetic, no student data.
// The assessment folder is made as the check-in makes one (exam.source: prepared_folder; the question check off at the
// check-in, so Print asks no chat assistant). A person drives the intake page (the folder, Continue, the answer spaces
// 10, 6, 6, 10 and 10 cm set on screen, These are right, Approve), then Print (the folder, Continue, Make the proof,
// the name, Approve and make the print file). The test reads what the pages show and the files they write.
// The folders live in the browser's private storage, removed at the end, pass or fail. Serves this folder on
// http://127.0.0.1:8813, GET only; any other address is refused. Ends with PASS or FAIL.
"use strict";
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http"), crypto = require("crypto");
const { demoPrepared } = require("./intake_demo.js");
const ROOT = path.resolve(__dirname, ".."), PORT = 8813, B = `http://127.0.0.1:${PORT}/`;
const EXAM = "ip99_exam", PREP = "ip99_prepared";
let ok = 0, n = 0;
const check = (t, c, d) => { n++; if (c) ok++; console.log((c ? "PASS  " : "FAIL  ") + t + (c || !d ? "" : "  (" + d + ")")); };

(async () => {
  const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm", ".css": "text/css", ".json": "application/json", ".md": "text/markdown", ".svg": "image/svg+xml", ".png": "image/png", ".woff2": "font/woff2", ".ttf": "font/ttf", ".pdf": "application/pdf" };
  const srv = http.createServer((req, res) => {
    let p = decodeURIComponent(req.url.split("?")[0]); if (p.endsWith("/")) p += "index.html";
    const f = path.join(ROOT, path.normalize(p));
    if (req.method !== "GET" || !f.startsWith(ROOT) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" }); res.end(fs.readFileSync(f));
  });
  await new Promise(r => srv.listen(PORT, "127.0.0.1", r));
  const b = await chromium.launch({ ...(process.env.GL_CHROME ? { executablePath: process.env.GL_CHROME, args: ["--no-sandbox"] } : {}) });
  let p = null; const errs = [], away = [];
  const files = demoPrepared(ROOT), B64 = Object.fromEntries(Object.entries(files).map(([k, v]) => [k, Buffer.from(v).toString("base64")]));
  try {
    const ctx = await b.newContext({ viewport: { width: 1366, height: 900 } });
    await ctx.addInitScript(() => {
      window.__pick = [];
      window.showDirectoryPicker = async () => { const nm = window.__pick.shift(); if (!nm) throw new DOMException("cancelled", "AbortError"); return (await navigator.storage.getDirectory()).getDirectoryHandle(nm); };
      const H = globalThis.FileSystemHandle && FileSystemHandle.prototype;
      if (H) { H.queryPermission = async () => "granted"; H.requestPermission = async () => "granted"; }
      // every screen a page shows, as it shows it (N15): the data-gl-screen of each section made visible
      window.__seen = [];
      new MutationObserver(() => { for (const s of document.querySelectorAll("section[data-gl-screen]")) if (!s.classList.contains("hide") && window.__seen.at(-1) !== s.dataset.glScreen) window.__seen.push(s.dataset.glScreen); })
        .observe(document, { subtree: true, attributes: true, attributeFilter: ["class", "data-gl-screen"] });
    });
    p = await ctx.newPage();
    // from the approval, by Who grades (E106: every question the instructor's, saved once), to the exam's zip
    const zipScreen = async () => { await p.click("#toWho"); await p.waitForSelector("#sWho:not(.hide)"); if (await p.isHidden("#toZip")) { for (const b of await p.$$eval("#whoBody [data-me]", x => x.map(e => e.dataset.me))) await p.click(`[data-me="${b}"]`); await p.click("#whoSave"); }
      await p.waitForSelector("#toZip:not(.hide)"); await p.click("#toZip"); await p.waitForSelector("#sZip:not(.hide)"); };
    p.on("pageerror", e => errs.push(e.message));
    await p.route(u => !u.href.startsWith(B), r => { away.push(r.request().url()); r.abort(); });
    const until = async (fn, arg, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(fn, arg)) return true; await p.waitForTimeout(200); } return false; };
    const readFile = rel => p.evaluate(async ([f, rel]) => { let d = await (await navigator.storage.getDirectory()).getDirectoryHandle(f);
      const parts = rel.split("/"); try { for (const x of parts.slice(0, -1)) d = await d.getDirectoryHandle(x); return Array.from(new Uint8Array(await (await (await d.getFileHandle(parts.at(-1))).getFile()).arrayBuffer())); } catch (e) { return null; } }, [EXAM, rel]);
    const readJSON = async rel => { const a = await readFile(rel); return a ? JSON.parse(Buffer.from(a).toString("utf8")) : null; };

    await p.goto(B + "GradeLoop_intake.html?noauto=1"); await p.waitForTimeout(800);
    await p.evaluate(async ([EXAM, PREP, B64]) => {
      const o = await navigator.storage.getDirectory();
      for (const nm of [EXAM, PREP]) try { await o.removeEntry(nm, { recursive: true }); } catch (e) {}
      const put = async (d, path, data) => { const parts = path.split("/"); for (const x of parts.slice(0, -1)) d = await d.getDirectoryHandle(x, { create: true });
        const w = await (await d.getFileHandle(parts.at(-1), { create: true })).createWritable(); await w.write(data); await w.close(); };
      const ex = await o.getDirectoryHandle(EXAM, { create: true });
      for (const s of ["author", "scans", "classlist"]) await ex.getDirectoryHandle(s, { create: true });
      const c = GLC.blank(); c.persona.name = "A. Tester99"; c.exam.source = "prepared_folder"; c.exam.solved_by = { who: "me" }; c.exam.drafted_by = { who: "Claude" }; c.exam.kind = "exam";
      Object.assign(c.exam, { course: "DEMO 101", title: "Demo Final (synthetic)", term: "Fall 2026", folder_name: "ip99_exam" }); Object.assign(c.exam.printing, { students: 2, extra_copies: 0 });
      c.privacy.level = "custom"; c.privacy.check_questions = false;
      await put(ex, "checkin.json", GLC.serialize(c, { now: new Date() }));
      const pr = await o.getDirectoryHandle(PREP, { create: true });
      for (const [k, v] of Object.entries(B64)) await put(pr, k, Uint8Array.from(atob(v), ch => ch.charCodeAt(0)));
    }, [EXAM, PREP, B64]);

    // the intake, as a person goes through it
    await p.evaluate(e => window.__pick.push(e), EXAM); await p.click("[data-choose]");
    await until(() => document.querySelector('section[data-gl-screen="intake-folder"]:not(.hide)'));
    await p.evaluate(e => window.__pick.push(e), PREP); await p.click("#folderPick");
    await until(() => document.querySelector("#gateList[data-gl-done]") && !document.querySelector("#sGate[data-gl-busy]"));
    await p.click("#gateContinue"); await until(() => document.querySelector('section[data-gl-screen="intake-units"]:not(.hide)'));
    for (const [j, cm] of [[0, "10"], [1, "6"], [2, "6"], [3, "10"], [4, "10"]]) { await p.fill(`tr[data-unit="${j}"] [data-f="space_cm"]`, cm); await p.press(`tr[data-unit="${j}"] [data-f="space_cm"]`, "Tab"); await p.waitForTimeout(250); }
    await p.click("#unitsContinue"); await until(() => document.querySelector('section[data-gl-screen="intake-approve"]:not(.hide)'));
    await p.click("#intakeApprove"); await until(() => document.querySelector("#certList[data-gl-done]"));
    check("P0 the demo, brought in as a prepared folder: the gate passes, version 1 is approved and passes GradeLoop's check of its own files",
      /everything is in place/.test(await p.textContent("#certSay")), await p.textContent("#certSay"));
    const intakeSeen = await p.evaluate(() => window.__seen);

    // Print, on the same assessment folder
    await p.goto(B + "GradeLoop_print.html?noauto=1"); await p.waitForTimeout(1500);
    await p.evaluate(e => window.__pick.push(e), EXAM); await p.click("#choose");
    const reached = await until(() => !document.getElementById("v2").classList.contains("hide"), null, 90000);
    check("P1 Print lays out the version with no Author screen: no format round, no figure screen, no content check; the page check comes next (E17, N15)",
      reached && !(await p.evaluate(() => window.__seen.some(x => /^author-/.test(x)))), JSON.stringify(await p.evaluate(() => window.__seen)));
    await p.click("#toConfirm"); await until(() => !document.getElementById("v3").classList.contains("hide"));
    const rows = await p.evaluate(() => [...document.querySelectorAll("#rows tr")].map(t => [t.querySelector('[data-f="name"]').value, t.querySelector('[data-f="points"]').value, t.querySelector('[data-f="people"]').checked, t.querySelector('[data-f="people"]').disabled, !!t.querySelector('a[href="GradeLoop_intake.html"]')]));
    check("P2 Confirm: five boxes named with GradeLoop's labels (1, 2(a), 2(b), 3, 4) and the units' points; people only is the unit's AI tick, not changed here, with a link to the answer units (section 2)",
      JSON.stringify(rows.map(r => r[0])) === '["1","2(a)","2(b)","3","4"]' && JSON.stringify(rows.map(r => +r[1])) === "[20,15,15,25,25]" && rows.every(r => !r[2] && r[3] && r[4]), JSON.stringify(rows));
    for (const id of ["f_title", "f_course", "f_term", "f_code", "f_n"]) await p.click("#" + id);
    await p.click("#total");
    await p.fill("#f_code", "IP99FN"); await p.click("#total");
    await p.click("#toProof"); const proofShown = await until(() => !document.getElementById("v4").classList.contains("hide"), null, 90000);
    await p.evaluate(([i, v]) => { const e = document.getElementById(i); if (!e.readOnly) { e.value = v; e.dispatchEvent(new Event("input", { bubbles: true })); } }, ["f_by", "A. Tester99"]); await p.evaluate(() => { window.__t0 = Date.now(); }); await p.click("#approve");
    const printed = await until(async name => { try { const e = await (await (await navigator.storage.getDirectory()).getDirectoryHandle(name)).getDirectoryHandle("exam");
      const f = await (await e.getFileHandle("approval.json")).getFile(); return f.lastModified >= window.__t0; } catch (x) { return false; } }, EXAM, 180000);
    const seen = await p.evaluate(() => window.__seen);
    check("P3 the proof and the print file are reached; no personal-information screen (the check-in turned it off), no Author screen (N15)",
      proofShown && printed && seen.includes("proof") && seen.includes("print-file") && !seen.some(x => /^author-|^print-questions$/.test(x)), JSON.stringify(seen));
    const ex = await readJSON("exam/exam.json"), demo = JSON.parse(fs.readFileSync(path.join(ROOT, "demo/DEMO101_exam/exam/exam.json"), "utf8"));
    const V = await readJSON("record/v1/exam_record.json");
    const within = ex && ex.boxes.length === demo.boxes.length && ex.boxes.every((x, i) => x.page === demo.boxes[i].page && [0, 2].every(k => Math.abs(x.rect_mm[k] - demo.boxes[i].rect_mm[k]) <= 0.5) && x.rect_mm[1] <= demo.boxes[i].rect_mm[1] && x.rect_mm[3] - x.rect_mm[1] >= demo.boxes[i].rect_mm[3] - demo.boxes[i].rect_mm[1] - 0.5);
    check("P4 E42: five boxes in the demo's order, points 20, 15, 15, 25, 25, each on the demo's page, as wide as the demo's own exam.json and no smaller: without the separate heading and the small label the box starts higher (E170)",
      within && JSON.stringify(ex.boxes.map(x => x.points)) === "[20,15,15,25,25]", JSON.stringify(ex && ex.boxes.map((x, i) => [x.name, x.page, demo.boxes[i].page, x.rect_mm.map((v, k) => +(v - demo.boxes[i].rect_mm[k]).toFixed(2))])));
    check("P5 the print record: each box named 1, 2(a), 2(b), 3, 4, people_only false, arrives handwritten, form written; it names version 1 and its fingerprint (E43)",
      ex && JSON.stringify(ex.boxes.map(x => x.name)) === '["1","2(a)","2(b)","3","4"]' && ex.boxes.every(x => x.people_only === false && x.arrives === "handwritten" && x.form === "written")
      && ex.exam_record && ex.exam_record.version === 1 && /^[0-9a-f]{64}$/.test(ex.exam_record.fingerprint), JSON.stringify(ex && { boxes: ex.boxes.map(x => [x.name, x.people_only, x.arrives, x.form]), rec: ex.exam_record }));
    const fig = await readFile("author/figures/Q3_1.png"), q3 = fs.readFileSync(path.join(ROOT, "demo/DEMO101_exam/author/figures/Q3.png"));
    const steps = (await readJSON("record/steps.json")).steps;
    check("P6 the figure is the demo's Q3.png byte for byte; record\\steps.json records the proof and the print file, with the name and the time",
      fig && Buffer.compare(Buffer.from(fig), q3) === 0 && steps.some(x => x.step === "proof" && x.by === "A. Tester99") && steps.some(x => x.step === "print_file" && x.version === 1), JSON.stringify(steps.map(x => x.step)));

    // B5d, section 5.4: the zip of a printed exam, chosen again in its assessment folder: "Has this exam already been given to students?"
    await p.goto(B + "GradeLoop_intake.html?noauto=1"); await p.waitForTimeout(800);
    await p.evaluate(e => window.__pick.push(e), EXAM); await p.click("[data-choose]");
    await until(() => document.querySelector('section[data-gl-screen="intake-approve"]:not(.hide)') && document.querySelector("#certList[data-gl-done]") && !document.querySelector("#toWho.hide"));
    await zipScreen();
    const dw = p.waitForEvent("download", { timeout: 30000 }); await p.click("#zipSave"); const dz = await dw;
    const zip1 = { name: dz.suggestedFilename(), bytes: fs.readFileSync(await dz.path()) };
    await until(() => !!(GLI.last && GLI.last.zip));
    const zf = await p.evaluate(async b64 => { const f = await GLI.readZip(Uint8Array.from(atob(b64), c => c.charCodeAt(0))); return Object.fromEntries(Object.entries(f).map(([k, v]) => [k, new TextDecoder().decode(v)])); }, zip1.bytes.toString("base64"));
    check("G0 the printed exam's zip carries the print record (gradeloop/print_record.json, exam\\exam.json byte for byte: booklet codes only)",
      zf["gradeloop/print_record.json"] === Buffer.from(await readFile("exam/exam.json")).toString("utf8"), Object.keys(zf).join(" "));
    const exBefore = Buffer.from(await readFile("exam/exam.json")).toString("utf8");
    const pickZip = async () => { await p.evaluate(() => { document.querySelector("#zipCheck").innerHTML = ""; });
      await p.setInputFiles("#zipPick", { name: zip1.name, mimeType: "application/zip", buffer: zip1.bytes }); await until(() => !document.querySelector("#givenBox.hide")); };
    await pickZip();
    const g1 = await p.evaluate(() => ({ say: document.getElementById("givenSay").textContent, q: document.getElementById("givenBox").textContent,
      pressed: [...document.querySelectorAll("#givenToStudents [data-answer]")].map(x => x.getAttribute("aria-pressed") || x.className), focus: document.activeElement && document.activeElement.dataset.answer || "",
      screen: [...document.querySelectorAll("section[data-gl-screen]")].filter(s => !s.classList.contains("hide")).map(s => s.dataset.glScreen).join() }));
    const st0 = (await readJSON("record/steps.json")).steps;
    check("G1 with a print record: GradeLoop says what it knows (Printed on <date>, 2 booklets) and asks \"Has this exam already been given to students?\"; Yes and No (data-answer), neither preselected; nothing moves until answered (section 5.4)",
      /^Printed on .+, 2 booklets\.$/.test(g1.say) && g1.q.includes("Has this exam already been given to students?") && g1.pressed.every(x => x === "quiet") && !g1.focus
      && g1.screen === "intake-zip" && !st0.some(x => x.step === "given_to_students") && st0.at(-1).step === "resumed", JSON.stringify(g1));
    await p.click('#givenToStudents [data-answer="no"]'); await p.waitForTimeout(300);
    const g2 = await p.evaluate(() => ({ no: !document.getElementById("givenNo").classList.contains("hide"), keep: document.getElementById("keepPrint").textContent, back: document.getElementById("backToProof").textContent }));
    await p.click("#keepPrint"); await until(() => /kept/.test(document.getElementById("givenNext").textContent));
    const st1 = (await readJSON("record/steps.json")).steps;
    check("G2 No: the instructor chooses Keep that print or Go back to Proof; Keep records given_to_students (no: kept the print) with the name and time; the print record is the zip's",
      g2.no && g2.keep === "Keep that print" && g2.back === "Go back to Proof" && st1.at(-1).step === "given_to_students" && st1.at(-1).result === "no: kept the print" && st1.at(-1).by === "A. Tester99" && !!st1.at(-1).at
      && Buffer.from(await readFile("exam/exam.json")).toString("utf8") === exBefore, JSON.stringify(st1.at(-1)));
    await pickZip(); await p.click('#givenToStudents [data-answer="yes"]'); await until(() => /restored/.test(document.getElementById("givenNext").textContent));
    const st2 = (await readJSON("record/steps.json")).steps, gy = await p.textContent("#givenNext");
    check("G3 Yes: given_to_students (yes) recorded; the print record restored as the print; GradeLoop goes on at Submission, and says \"Papers already given to students would no longer match a new print.\"",
      st2.at(-1).step === "given_to_students" && st2.at(-1).result === "yes" && gy.includes("Papers already given to students would no longer match a new print.") && /goes on at Submission/.test(gy)
      && Buffer.from(await readFile("exam/exam.json")).toString("utf8") === exBefore, gy);
    // another layout in the folder, and student work in: Yes and Keep that print write nothing (rulings of 27 December 2026)
    { const put = (rel, t) => p.evaluate(async ([f, rel, t]) => { let d = await (await navigator.storage.getDirectory()).getDirectoryHandle(f); const q = rel.split("/"); for (const x of q.slice(0, -1)) d = await d.getDirectoryHandle(x, { create: true }); if (t === null) return d.removeEntry(q.at(-1)); const w = await (await d.getFileHandle(q.at(-1), { create: true })).createWritable(); await w.write(t); await w.close(); }, [EXAM, rel, t]);
      const has = rel => p.evaluate(async ([f, rel]) => { try { let d = await (await navigator.storage.getDirectory()).getDirectoryHandle(f); const q = rel.split("/"); for (const x of q.slice(0, -1)) d = await d.getDirectoryHandle(x); await d.getFileHandle(q.at(-1)); return true; } catch (e) { return false; } }, [EXAM, rel]);
      const now = async () => [Buffer.from(await readFile("exam/exam.json")).toString("utf8"), (await readJSON("record/steps.json")).steps.filter(x => x.step === "given_to_students").length];
      const press = async (yes, want) => { await p.evaluate(() => { document.getElementById("givenNext").textContent = ""; });      /* the answer of the press before is not this one's */ await pickZip(); if (yes) await p.click('#givenToStudents [data-answer="yes"]'); else { await p.click('#givenToStudents [data-answer="no"]'); await p.waitForTimeout(200); await p.click("#keepPrint"); } await until(w => new RegExp(w).test(document.getElementById("givenNext").textContent), want); return p.textContent("#givenNext"); };
      const RULED = "Students have already handed in work for this version, so the layout cannot change now.", O = JSON.parse(exBefore), other = JSON.stringify({ ...O, layout: "0".repeat(64) }, null, 2), none = JSON.stringify({ ...O, layout: undefined }, null, 2), out = [], had = (await now())[1];
      const WORK = [["scans/batch_1.pdf", "x"], ["identity/matches.csv", "x"], ["output/record.json", "{}"], ["output/bodies/001.pdf", "x"], ["identity/submissions.json", "{}"]], here = []; for (const [w] of WORK) here.push(await has(w));
      if (!here.some(Boolean)) for (const [w, t] of WORK) { await put(w, t); await put("exam/exam.json", other); for (const yes of [true, false]) { const s = await press(yes, "cannot change now"), n = await now(); out.push(s === RULED && n[0] === other && n[1] === had); } await put(w, null); }
      await put("scans/batch_1.pdf", "x"); await put("exam/exam.json", none); const noLayout = await press(true, "cannot change now"), n1 = await now();
      await put("exam/exam.json", exBefore); const sameL = await press(true, "restored"), n2 = await now(); await put("scans/batch_1.pdf", null);
      await put("exam/exam.json", other); const noWork = await press(true, "restored"), n3 = await now();
      check("G3b another layout and student work in (scans, a matched list, Sort and match's record, answers sorted into output, or submissions): Yes and Keep that print are refused in the ruled words, and nothing is written; a file with no layout counts as another; the same layout, or no work yet, goes ahead",
        !here.some(Boolean) && out.length === 10 && out.every(Boolean) && noLayout === RULED && n1[0] === none && n1[1] === had && /restored/.test(sameL) && n2[1] === had + 1 && /restored/.test(noWork) && n3[0] === exBefore, JSON.stringify([here, out, noLayout, n1[1], sameL, noWork])); }
    // section 5.6: replay of the exam record from the zip's pre_prepared folder and the version's recorded choices (the print record's replay follows with Z1)
    const rp = await p.evaluate(async b64 => { const f = await GLI.readZip(Uint8Array.from(atob(b64), c => c.charCodeAt(0))), dec = b => new TextDecoder().decode(b);
      const pre = {}; for (const [k, v] of Object.entries(f)) if (k.startsWith("gradeloop/pre_prepared/")) { const q = k.slice(23); pre[q] = /\.md$/i.test(q) ? dec(v) : v; }
      const rec = JSON.parse(dec(f["gradeloop/exam_record.json"])), gate = JSON.parse(dec(f["gradeloop/gate.json"])), ci = JSON.parse(dec(f["gradeloop/checkin.json"]));
      const g = GLI.gate(pre, { roles: gate.choices || {} }), bin = Object.fromEntries(Object.entries(pre).map(([k, v]) => [k, typeof v === "string" ? new TextEncoder().encode(v) : v]));
      const v = await GLI.makeVersion({ draft: { labels: rec.labels, units: rec.units, changes: [] }, gate: g, ci, files: bin, approval: rec.approval, version: rec.version, based_on: rec.based_on, exam_id: rec.exam_id, made_by: rec.made_by, changes: rec.changes });
      const a = JSON.parse(JSON.stringify(v.record)), diff = [];
      for (const k of new Set([...Object.keys(a), ...Object.keys(rec)])) if (JSON.stringify(a[k]) !== JSON.stringify(rec[k])) diff.push(k);
      return { diff, fp: (await GLI.versionFingerprint(v.record)) === (await GLI.versionFingerprint(rec)) }; }, zip1.bytes.toString("base64"));
    check("R1 replay (section 5.6): from the zip's pre_prepared folder and version 1's recorded choices, GradeLoop makes the same exam record, field for field, and the same version fingerprint",
      !rp.diff.length && rp.fp, JSON.stringify(rp));

    // revision 11 (section 4.5): after the print file the exam is frozen; Go back to Proof is the one deliberate way back
    await p.goto(B + "GradeLoop_intake.html?noauto=1"); await p.waitForTimeout(800);
    await p.evaluate(e => window.__pick.push(e), EXAM); await p.click("[data-choose]");
    await until(() => document.querySelector('section[data-gl-screen="intake-approve"]:not(.hide)') && document.querySelector("#certList[data-gl-done]"));
    const vBefore = (await readJSON("record/certifications.json")).runs.at(-1).version;
    await p.click("#toUnits"); await until(() => document.querySelector('section[data-gl-screen="intake-units"]:not(.hide)'));
    const fz = await p.evaluate(() => ({ attr: document.getElementById("sUnits").hasAttribute("data-gl-frozen"), say: document.getElementById("frozenSay").classList.contains("hide") ? "" : document.getElementById("frozenSay").textContent,
      dis: [...document.querySelectorAll("#unitsBody [data-f]")].every(x => x.disabled), labels: document.getElementById("labelsChoice").disabled, frozen: GLI.last.frozen }));
    check("F1 after the print file the answer units are frozen (data-gl-frozen): every field and the labels choice disabled, with the line \"This exam is printed. Its questions, points and answer spaces are fixed. Only a rubric can still change, in Grade.\" and Go back to Proof beside it",
      fz.attr && fz.dis && fz.labels && fz.frozen === true && fz.say.includes("This exam is printed. Its questions, points and answer spaces are fixed. Only a rubric can still change, in Grade.") && await p.isVisible("#goBackToProof"), JSON.stringify(fz));
    // a rubric approved again in Grade still makes a new version, and the exam stays frozen
    await p.evaluate(async E => { const d = await (await (await (await navigator.storage.getDirectory()).getDirectoryHandle(E)).getDirectoryHandle("grading")).getDirectoryHandle("rubric");
      const f = await d.getFileHandle("q00.json"), r = JSON.parse(await (await f.getFile()).text());
      r.items[0].text += " (clearer)"; r.status = "approved"; r.approved_by = "A. Grader99"; r.approved_at = "2026-12-20T22:10:00.000Z"; r.history = [...(r.history || []), { status: "approved", by: "A. Grader99", at: "2026-12-20T22:10:00.000Z" }];
      const w = await f.createWritable(); await w.write(JSON.stringify(r, null, 1)); await w.close(); }, EXAM);
    await p.reload(); await p.waitForTimeout(800); await p.evaluate(e => window.__pick.push(e), EXAM); await p.click("[data-choose]");
    await until(() => document.querySelector('section[data-gl-screen="intake-approve"]:not(.hide)') && document.querySelector("#certList[data-gl-done]"), null, 30000);
    const vR = (await readJSON("record/certifications.json")).runs.at(-1);
    await p.click("#toUnits"); await until(() => document.querySelector('section[data-gl-screen="intake-units"]:not(.hide)'));
    check("F2 while frozen, a rubric approved again in Grade still makes a new version, checked and passing; the answer units stay frozen (E47 (5))",
      vR.version === vBefore + 1 && vR.ok && await p.evaluate(() => document.getElementById("sUnits").hasAttribute("data-gl-frozen")), JSON.stringify([vBefore, vR.version, vR.ok]));
    // Go back to Proof: asked once more; Keep the exam as printed changes nothing; confirmed, it is recorded and unfreezes
    await p.click("#goBackToProof"); await until(() => !document.getElementById("backToProofAsk").classList.contains("hide"));
    const ask = await p.textContent("#backToProofAsk");
    await p.click("#backToProofCancel"); await p.waitForTimeout(300);
    const after0 = (await readJSON("record/steps.json")).steps.filter(x => x.step === "back_to_proof").length;
    await p.click("#goBackToProof"); await until(() => !document.getElementById("backToProofAsk").classList.contains("hide"));
    await p.click("#backToProofConfirm"); await until(() => !document.getElementById("sUnits").hasAttribute("data-gl-frozen"));
    const bt = (await readJSON("record/steps.json")).steps.at(-1);
    // F2 of 18:26 (E51, E59): after Go back to Proof, with the old print file still on disk, the step after the check-in is
    // Proof on Print, and the intake page's Continue says so. (This fixture's agreement is not signed, so the board's own
    // answer is the check-in; the answer is read here without that line.)
    const f2 = await p.evaluate(async E => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle(E), S = await GLW.examStatus(d);
      let pf = 0; for await (const [m] of (await d.getDirectoryHandle("print")).entries()) if (/^print_.*\.pdf$/i.test(m)) pf++;
      const S2 = { ...S, items: S.items.filter(x => x.id !== "checkin") }, at = GLW.hereStep(S2, S2.path || null), t = GLW.stepTarget(S2, at);
      return { back: S.backToProof, printDone: S.items.find(x => x.id === "print").done, pf, at, name: t.name, page: t.page }; }, EXAM);
    check("F2-1826 after Go back to Proof (no newer print file), the old print file no longer counts: the step is Typeset, its Continue names Proof and opens Print",
      f2.back === true && f2.printDone === false && f2.pf >= 1 && f2.at === "author" && f2.name === "Proof" && f2.page === "GradeLoop_print.html", JSON.stringify(f2));
    await p.fill('tr[data-unit="0"] [data-f="space_cm"]', "9"); await p.press('tr[data-unit="0"] [data-f="space_cm"]', "Tab");
    const vNext = await until(v => !!(GLI.last && GLI.last.certification && GLI.last.certification.version === v && GLI.last.certification.ok), vR.version + 1, 30000);
    check("F3 Go back to Proof asks first (#backToProofAsk, \"Papers already printed would no longer match a new print.\"); Keep the exam as printed records nothing; #backToProofConfirm records back_to_proof with who and when, unfreezes the answer units, and a change then makes the next version, checked at once",
      ask.includes("Papers already printed would no longer match a new print.") && after0 === 0 && bt.step === "back_to_proof" && bt.by === "A. Tester99" && !!bt.at && !!(bt.made_by && bt.made_by.fingerprint)
      && vNext && !(await p.evaluate(() => document.querySelector("#unitsBody [data-f]").disabled)), JSON.stringify([ask.slice(0, 80), after0, bt]));

    // revision 11, from the zip screen: No, then Go back to Proof, confirmed: given_to_students and back_to_proof recorded
    await p.click("#unitsContinue"); await until(() => document.querySelector('section[data-gl-screen="intake-approve"]:not(.hide)') && !document.querySelector("#toWho.hide"));
    await zipScreen(); const dw2 = p.waitForEvent("download", { timeout: 30000 }); await p.click("#zipSave"); const dz2 = await dw2;
    const zip2 = fs.readFileSync(await dz2.path()); await until(() => !!(GLI.last && GLI.last.zip && GLI.last.zip.version === GLI.last.version.version));
    await p.evaluate(() => { document.querySelector("#zipCheck").innerHTML = ""; });
    await p.setInputFiles("#zipPick", { name: dz2.suggestedFilename(), mimeType: "application/zip", buffer: zip2 }); await until(() => !document.querySelector("#givenBox.hide"));
    await p.click('#givenToStudents [data-answer="no"]'); await p.click("#backToProof");
    await until(() => !document.getElementById("backToProofAsk").classList.contains("hide")); await p.click("#backToProofConfirm");
    await until(() => /Recorded/.test(document.getElementById("givenNext").textContent));
    const st3 = (await readJSON("record/steps.json")).steps.slice(-2);
    check("G4 from the zip screen, No and then Go back to Proof, asked and confirmed: given_to_students (no: back to Proof) and back_to_proof are recorded with who and when (section 4.5)",
      st3[0].step === "given_to_students" && st3[0].result === "no: back to Proof" && st3[1].step === "back_to_proof" && st3[1].by === "A. Tester99", JSON.stringify(st3));
    // F10 of 21:50 (P10, E42): after Go back to Proof and a changed answer space (unit 1 to 9 cm, a new version, checked),
    // making the print file again rewrites exam\exam.json with a new layout and new layout_inputs
    const exJ = () => p.evaluate(async E => { const f = await (await (await (await navigator.storage.getDirectory()).getDirectoryHandle(E)).getDirectoryHandle("exam")).getFileHandle("exam.json").then(h => h.getFile());
      return { t: await f.text(), m: f.lastModified }; }, EXAM);
    const f10a = await exJ(), j10a = JSON.parse(f10a.t);
    const rp10 = await printIt(EXAM, "IP99FN"), f10b = await exJ(), j10b = JSON.parse(f10b.t);
    const box = j => (j.boxes || []).map(b => b.rect_mm.join(",")).join(";");
    check("F10 a reprint after Go back to Proof with a changed answer space rewrites exam\\exam.json: a new layout, new layout_inputs (the new version's fingerprint)",
      rp10 === "printed" && f10b.m > f10a.m && f10b.t !== f10a.t && /^[0-9a-f]{64}$/.test(j10b.layout) && j10b.layout !== j10a.layout
      && JSON.stringify(j10b.layout_inputs) !== JSON.stringify(j10a.layout_inputs) && j10b.layout_inputs.version_fingerprint !== j10a.layout_inputs.version_fingerprint,
      JSON.stringify({ rp10, rewritten: f10b.m > f10a.m, layout: [j10a.layout, j10b.layout].map(x => String(x).slice(0, 12)), fp: [j10a.layout_inputs && String(j10a.layout_inputs.version_fingerprint).slice(0, 12), j10b.layout_inputs && String(j10b.layout_inputs.version_fingerprint).slice(0, 12)], boxes: [box(j10a), box(j10b)], keys: Object.keys(j10b.layout_inputs || {}) }));
    // section 4.2: author\ changed after the check: Print stops before Proof, on Confirm, with content-changed
    await p.evaluate(async E => { const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle(E)).getDirectoryHandle("author");
      const f = await d.getFileHandle("author_input.md"), t = await (await f.getFile()).text(), w = await f.createWritable(); await w.write(t.replace("Find the equivalent resistance", "Find the resistance")); await w.close(); }, EXAM);
    const before = (await readJSON("exam/exam.json")).booklets.join();
    await p.goto(B + "GradeLoop_print.html?noauto=1"); await p.waitForTimeout(1500);
    await p.evaluate(e => window.__pick.push(e), EXAM); await p.click("#choose");
    await until(() => !document.getElementById("intakeStop").classList.contains("hide"), null, 60000);
    const stop = await p.evaluate(() => ({ code: document.getElementById("intakeStop").dataset.code, text: document.getElementById("intakeStop").textContent, v3: !document.getElementById("v3").classList.contains("hide"), v4: !document.getElementById("v4").classList.contains("hide") }));
    await p.evaluate(() => document.getElementById("toProof").click()); await p.waitForTimeout(800);   // pressed, whether or not it is greyed
    check("P7 a file in author\\ changed after the check: Print stops on Confirm (print-confirm) with content-changed, before Proof; Make the proof does not go on; the print record is not rewritten (V2)",
      stop.code === "content-changed" && stop.v3 && !stop.v4 && /have changed since GradeLoop last checked them/.test(stop.text) && (await p.evaluate(() => document.getElementById("v4").classList.contains("hide")))
      && (await readJSON("exam/exam.json")).booklets.join() === before, JSON.stringify(stop));

    // a part with sub-parts (F3's shape): its own words print once, before sub-part (i), never inside a box (coordinator, 18:34)
    const sub = await p.evaluate(() => {
      const md = "# X\n\n## Exam details (required)\n\nexam title: T  \ncourse: C  \nterm: Fall 2026  \nlabels: generic\n\n## Questions (required)\n\n## Question 1\nlabel: 1\n\nA cache.\n\n### (b) (i)\nlabel: 1(b)(i)\npoints: 1\nanswer space: 5 cm\n\nAnswer for a 32-bit address.\n\nHow many offset bits?\n\n### (b) (ii)\nlabel: 1(b)(ii)\npoints: 1\nanswer space: 5 cm\n\nHow many index bits?\n";
      const R = GLA.read(md), html = GLA.blocks(R, { name: "", figs: {}, problems: [], missing: new Set() }).map(b => b.html).join("\n");
      const i = html.indexOf("Answer for a 32-bit address"), box = html.indexOf('class="abox"'), first = html.indexOf("1(b)(i)"), once = html.split("1(b)(i)<").length - 1;
      return { problems: R.problems, count: html.split("Answer for a 32-bit address").length - 1, before: i >= 0 && i < box, insideBox: /class="abox"[^>]*>[^<]*Answer for/.test(html), names: R.questions[0].parts.map(x => x.printLabel), label: !/label:/.test(html), first: first < i && once === 1 };
    });
    check("P8 sub-parts: the part's own words print once, before sub-part (i)'s box and not inside it; each sub-part's label once, at its start (E170); no \"label:\" line printed (section 3.1.1)",
      !sub.problems.length && sub.count === 1 && sub.before && !sub.insideBox && JSON.stringify(sub.names) === '["1(b)(i)","1(b)(ii)"]' && sub.label && sub.first, JSON.stringify(sub));

    const draw = await p.evaluate(() => {
      const md = "# X\n\n## Questions (required)\n\n## Question 1\nlabel: 1\npoints: 30\nanswer: draw on figure Q1_1\n\nOn the figure, mark where the ball is.\n";
      const R = GLA.read(md), q = R.questions[0].parts[0]; q.space = 8;
      const html = GLA.blocks(R, { name: "", figs: { "figures/Q1_1.png": "data:image/png;base64,iVBORw0KGgo=" }, problems: [], missing: new Set() }).map(b => b.html).join("");
      return { problems: R.problems, draw: q.draw, inside: q.inside, img: /class="abox"[^>]*><div class="bin"><img class="binimg"/.test(html) };
    });
    check("P8b draw on the figure: \"answer: draw on figure Q1_1\" needs no answer space; the figure prints inside the unit's box (E45 (R5))",
      !draw.problems.length && draw.draw === "Q1_1" && draw.inside === "figures/Q1_1.png" && draw.img, JSON.stringify(draw));

    // revision 10 (E48): the reference material printed, as text and figure and as a reference-sheet PDF; the print record's reference field
    const pdf2 = (() => { const objs = ["<< /Type /Catalog /Pages 2 0 R >>", "<< /Type /Pages /Kids [3 0 R 4 0 R] /Count 2 >>",
        "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 1008] /Contents 5 0 R >>", "<< /Type /Page /Parent 2 0 R /MediaBox [0 0 612 1008] /Contents 6 0 R >>",
        ...["0 0 m 100 100 l S", "0 0 m 200 100 l S"].map(c => `<< /Length ${c.length} >>\nstream\n${c}\nendstream`)];
      let out = "%PDF-1.4\n", offs = []; objs.forEach((o, i) => { offs.push(out.length); out += `${i + 1} 0 obj\n${o}\nendobj\n`; });
      const x = out.length; out += `xref\n0 ${objs.length + 1}\n0000000000 65535 f \n` + offs.map(o => String(o).padStart(10, "0") + " 00000 n \n").join("") + `trailer\n<< /Size ${objs.length + 1} /Root 1 0 R >>\nstartxref\n${x}\n%%EOF\n`;
      return Buffer.from(out, "latin1"); })();
    const EX2 = "ip99_ref", PR2 = "ip99_refprep", files2 = demoPrepared(ROOT);
    files2["DEMO101_exam.md"] = files2["DEMO101_exam.md"].replace("END OF FILE", "## Reference material\n\nA table of the standard capacitor values, for every question.\n\n[FIGURE Q5_1: the table of standard values]\n\nhanded out separately: a calculator rule card\n\n[REFERENCE SHEET: formula_sheet.pdf]\n\nEND OF FILE");
    files2["figures/Q5_1.png"] = files2["figures/Q3_1.png"]; files2["formula_sheet.pdf"] = new Uint8Array(pdf2);
    await p.goto(B + "GradeLoop_intake.html?noauto=1"); await p.waitForTimeout(600);
    await p.evaluate(async ([EXAM, PREP, B64]) => {
      const o = await navigator.storage.getDirectory(); for (const nm of [EXAM, PREP]) try { await o.removeEntry(nm, { recursive: true }); } catch (e) {}
      const put = async (d, path, data) => { const parts = path.split("/"); for (const x of parts.slice(0, -1)) d = await d.getDirectoryHandle(x, { create: true });
        const w = await (await d.getFileHandle(parts.at(-1), { create: true })).createWritable(); await w.write(data); await w.close(); };
      const ex = await o.getDirectoryHandle(EXAM, { create: true }); for (const s of ["author", "scans", "classlist"]) await ex.getDirectoryHandle(s, { create: true });
      const c = GLC.blank(); c.persona.name = "A. Tester99"; c.exam.source = "prepared_folder"; c.exam.solved_by = { who: "me" }; c.exam.drafted_by = { who: "Claude" }; c.exam.kind = "exam";
      Object.assign(c.exam, { course: "DEMO 101", title: "Demo Final (synthetic)", term: "Fall 2026", folder_name: EXAM }); Object.assign(c.exam.printing, { students: 2, extra_copies: 0 });
      c.privacy.level = "custom"; c.privacy.check_questions = false; await put(ex, "checkin.json", GLC.serialize(c, { now: new Date() }));
      const pr = await o.getDirectoryHandle(PREP, { create: true }); for (const [k, v] of Object.entries(B64)) await put(pr, k, Uint8Array.from(atob(v), ch => ch.charCodeAt(0)));
    }, [EX2, PR2, Object.fromEntries(Object.entries(files2).map(([k, v]) => [k, Buffer.from(v).toString("base64")]))]);
    await p.evaluate(e => window.__pick.push(e), EX2); await p.click("[data-choose]");
    await until(() => document.querySelector('section[data-gl-screen="intake-folder"]:not(.hide)'));
    await p.evaluate(e => window.__pick.push(e), PR2); await p.click("#folderPick");
    await until(() => document.querySelector("#gateList[data-gl-done]") && !document.querySelector("#sGate[data-gl-busy]"));
    const gl2 = await p.evaluate(() => [...document.querySelectorAll("#gateList li")].map(li => li.dataset.kind + ":" + li.dataset.code).join(" "));
    await p.click("#gateContinue"); await until(() => document.querySelector('section[data-gl-screen="intake-units"]:not(.hide)'));
    await p.uncheck('tr[data-unit="1"] [data-f="ai"]'); await p.waitForTimeout(400);   // 2(a) people only (claim 15)
    await p.click("#unitsContinue"); await until(() => document.querySelector('section[data-gl-screen="intake-approve"]:not(.hide)'));
    await p.click("#intakeApprove"); await until(() => document.querySelector("#certList[data-gl-done]"));
    const ai2 = await p.evaluate(async E => { const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle(E)).getDirectoryHandle("author");
      return { md: await (await (await d.getFileHandle("author_input.md")).getFile()).text(), pdf: await d.getFileHandle("formula_sheet.pdf").then(() => true, () => false) }; }, EX2);
    check("RM1 a folder with reference text, a reference figure Q5_1 and a reference-sheet PDF: the gate passes; the version passes its check; the author input carries the text and figure, then \"## Reference sheets\" with pages 1-2 and the file, copied to author\\",
      gl2 === "" && /everything is in place/.test(await p.textContent("#certSay")) && /## Reference material \(optional\)\n\nA table of the standard capacitor values, for every question\.\n\n!\[\]\(figures\/Q5_1\.png\)\n\n## Reference sheets \(optional\)\n\npages: 1-2\nfile: formula_sheet\.pdf/.test(ai2.md)
      && !/handed out separately|REFERENCE SHEET/.test(ai2.md) && ai2.pdf, gl2 + " | " + ai2.md.slice(ai2.md.indexOf("## Reference")));
    // Print, on that assessment folder, to the print file
    async function printIt(E, code) { await p.goto(B + "GradeLoop_print.html?noauto=1"); await p.waitForTimeout(1500);
      await p.evaluate(e => window.__pick.push(e), E); await p.click("#choose");
      if (!(await until(() => !document.getElementById("v2").classList.contains("hide") || !document.getElementById("intakeStop").classList.contains("hide"), null, 90000))) return "not reached";
      if (!(await p.evaluate(() => document.getElementById("intakeStop").classList.contains("hide")))) return "stop:" + await p.evaluate(() => document.getElementById("intakeStop").dataset.code || "");
      await p.click("#toConfirm"); await until(() => !document.getElementById("v3").classList.contains("hide"));
      for (const id of ["f_title", "f_course", "f_term", "f_code", "f_n"]) await p.click("#" + id);
      await p.fill("#f_code", code); await p.click("#total");
      await p.click("#toProof"); if (!(await until(() => !document.getElementById("v4").classList.contains("hide"), null, 90000)))
        return "no proof: " + await p.evaluate(() => [document.getElementById("fieldStatus") && document.getElementById("fieldStatus").textContent, document.getElementById("toProof").title, (document.getElementById("log") || {}).textContent].join(" | ").slice(-900));
      await p.evaluate(([i, v]) => { const e = document.getElementById(i); if (!e.readOnly) { e.value = v; e.dispatchEvent(new Event("input", { bubbles: true })); } }, ["f_by", "A. Tester99"]); await p.evaluate(() => { window.__t0 = Date.now(); }); await p.click("#approve");
      return (await until(async name => { try { const e = await (await (await navigator.storage.getDirectory()).getDirectoryHandle(name)).getDirectoryHandle("exam");
        return (await (await e.getFileHandle("approval.json")).getFile()).lastModified >= window.__t0; } catch (x) { return false; } }, E, 180000)) ? "printed" : "not printed"; }
    const pr2 = await printIt(EX2, "IP99RF");
    const ex2 = pr2 !== "printed" ? { boxes: [], uncoded_pages: [] } : await p.evaluate(async E => JSON.parse(await (await (await (await (await (await navigator.storage.getDirectory()).getDirectoryHandle(E)).getDirectoryHandle("exam")).getFileHandle("exam.json")).getFile()).text()), EX2);
    const rf = ex2.reference || {}, lastBox = Math.max(...ex2.boxes.map(b => b.page)), coded = ex2.pages + 0;
    check("RM2 the print record's reference field (revision 10): the reference text on the exam pages at or after the last question's page; the PDF's two pages after every coded page, uncoded \"formula\" pages, in the PDF's order; the file named; 2(a), unticked for the AI, prints people only (claim 15)",
      pr2 === "printed" && rf.file === "formula_sheet.pdf" && JSON.stringify(rf.sheet_pages_in_file) === "[1,2]" && rf.sheet_pages.length === 2 && rf.sheet_pages.every(k => k > coded) && rf.sheet_pages[1] === rf.sheet_pages[0] + 1
      && rf.text_pages.length >= 1 && rf.text_pages.every(k => k >= lastBox && k <= coded) && ex2.uncoded_pages.filter(r => r === "formula").length === 2
      && JSON.stringify(ex2.boxes.map(b => b.people_only)) === "[false,true,false,false,false]",
      JSON.stringify({ pr2, rf, lastBox, coded, unc: ex2.uncoded_pages }));
    // section 4.2's two codes: the last check failed (not-certified); an answer space that cannot fit a page (layout-failed, 40 cm)
    await p.evaluate(async E => { const d = await (await (await navigator.storage.getDirectory()).getDirectoryHandle(E)).getDirectoryHandle("record"), f = await d.getFileHandle("certifications.json");
      const c = JSON.parse(await (await f.getFile()).text()); c.runs.at(-1).ok = false; const w = await f.createWritable(); await w.write(JSON.stringify(c)); await w.close(); }, EX2);
    const nc = await printIt(EX2, "IP99RF"), ncText = await p.textContent("#intakeStop");
    check("RM3 the version's last check failed: Print stops on Confirm with not-certified and its sentence (section 4.2)", nc === "stop:not-certified" && /last check of its own files for this version did not pass/.test(ncText), nc);
    await p.goto(B + "GradeLoop_intake.html?noauto=1"); await p.waitForTimeout(600);
    await p.evaluate(e => window.__pick.push(e), EX2); await p.click("[data-choose]");
    await until(() => document.querySelector('section[data-gl-screen="intake-approve"]:not(.hide)') && document.querySelector("#certList[data-gl-done]"));
    await p.click("#toUnits"); await until(() => document.querySelector('section[data-gl-screen="intake-units"]:not(.hide)'));
    await p.click("#goBackToProof"); await p.click("#backToProofConfirm"); await until(() => !document.getElementById("sUnits").hasAttribute("data-gl-frozen"));   // printed: frozen until Go back to Proof (revision 11)
    await p.fill('tr[data-unit="0"] [data-f="space_cm"]', "40"); await p.press('tr[data-unit="0"] [data-f="space_cm"]', "Tab");
    await until(() => !!(GLI.last && GLI.last.certification && GLI.last.certification.version === 2 && GLI.last.certification.ok), null, 30000);
    const lf = await printIt(EX2, "IP99RF"), lfText = await p.textContent("#intakeStop");
    check("RM4 an answer space that cannot fit a page (40 cm): Print stops on Confirm with layout-failed, saying why (section 4.2)", lf === "stop:layout-failed" && /^Print cannot lay out this version: /.test(lfText), lf + " | " + lfText);
    await p.evaluate(async names => { const o = await navigator.storage.getDirectory(); for (const nm of names) try { await o.removeEntry(nm, { recursive: true }); } catch (e) {} }, [EX2, PR2]);

    // section 5.6: replay of the print record. The printed demo's zip, taken up in a new assessment folder, printed again with
    // the same answers: the print record, field for field, the layout code included (1.4, P10; E42)
    const EX3 = "ip99_replay";
    await p.goto(B + "GradeLoop_intake.html?noauto=1"); await p.waitForTimeout(600);
    await p.evaluate(async E => { const o = await navigator.storage.getDirectory(); try { await o.removeEntry(E, { recursive: true }); } catch (e) {}
      const ex = await o.getDirectoryHandle(E, { create: true }); for (const s of ["author", "scans", "classlist"]) await ex.getDirectoryHandle(s, { create: true });
      const c = GLC.blank(); c.persona.name = "A. Tester99"; c.exam.source = "prepared_folder"; c.exam.solved_by = { who: "me" }; c.exam.drafted_by = { who: "Claude" }; c.exam.kind = "exam";
      Object.assign(c.exam, { course: "DEMO 101", title: "Demo Final (synthetic)", term: "Fall 2026", folder_name: E }); Object.assign(c.exam.printing, { students: 2, extra_copies: 0 });
      c.privacy.level = "custom"; c.privacy.check_questions = false;
      const w = await (await ex.getFileHandle("checkin.json", { create: true })).createWritable(); await w.write(GLC.serialize(c, { now: new Date() })); await w.close(); }, EX3);
    await p.evaluate(e => window.__pick.push(e), EX3); await p.click("[data-choose]");
    await until(() => document.querySelector('section[data-gl-screen="intake-folder"]:not(.hide)'));
    await p.setInputFiles("#zipPick", { name: zip1.name, mimeType: "application/zip", buffer: zip1.bytes });
    await until(() => !document.querySelector("#givenBox.hide"), null, 30000);
    const restoredOk = await until(() => !!(GLI.last && GLI.last.certification && GLI.last.certification.ok), null, 30000);
    const rp2 = await printIt(EX3, "IP99FN");
    const ex3 = rp2 !== "printed" ? {} : await p.evaluate(async E => JSON.parse(await (await (await (await (await (await navigator.storage.getDirectory()).getDirectoryHandle(E)).getDirectoryHandle("exam")).getFileHandle("exam.json")).getFile()).text()), EX3);
    const orig = JSON.parse(exBefore), diff = [...new Set([...Object.keys(orig), ...Object.keys(ex3)])].filter(k => JSON.stringify(orig[k]) !== JSON.stringify(ex3[k]));
    check("R2 replay (section 5.6): the demo's zip, taken up in a new assessment folder and checked again there, printed again with the same answers gives the same print record, field for field, the layout code included (1.4, P10: it hashes what decides the layout, not the print file)",
      restoredOk && rp2 === "printed" && JSON.stringify(diff) === "[]" && /^[0-9a-f]{64}$/.test(ex3.layout) && ex3.layout_inputs && ex3.layout_inputs.version_fingerprint, JSON.stringify({ restoredOk, rp2, diff }));
    await p.evaluate(async E => { try { await (await navigator.storage.getDirectory()).removeEntry(E, { recursive: true }); } catch (e) {} }, EX3);
    // F7 (ruling 2, E59): Print opened with the assessment folder already allowed (no ?noauto) never draws the folder screen on the
    // prepared route: it is marked busy (data-gl-busy="1") until it shows its first screen, which is not print-folder
    await p.evaluate(async E => GLW.DB.set("exam-folder", await (await navigator.storage.getDirectory()).getDirectoryHandle(E)), EXAM);
    const p2 = await ctx.newPage(); p2.on("pageerror", e => errs.push(e.message)); await p2.route(u => !u.href.startsWith(B), r => { away.push(r.request().url()); r.abort(); });
    await p2.addInitScript(() => { window.__seen = []; const tick = () => { const v1 = document.getElementById("v1"), vis = [...document.querySelectorAll("section[data-gl-screen]")].filter(x => !x.classList.contains("hide") && x.offsetParent !== null).map(x => x.dataset.glScreen);
      window.__seen.push({ folder: !!(v1 && !v1.classList.contains("hide") && v1.offsetParent !== null), busy: document.body ? document.body.getAttribute("data-gl-busy") : null, vis: vis.join(",") }); requestAnimationFrame(tick); }; requestAnimationFrame(tick); });
    await p2.goto(B + "GradeLoop_print.html");
    const t7 = Date.now(); let seen7 = [];
    while (Date.now() - t7 < 60000) { seen7 = await p2.evaluate(() => window.__seen); const last = seen7.at(-1); if (last && !last.busy && last.vis) break; await p2.waitForTimeout(200); }
    const last7 = seen7.at(-1) || {};
    check("F7-1826 Print with the folder already allowed: the folder screen (print-folder) is never drawn, the page is busy (data-gl-busy) until its first screen, and that screen is not the folder screen",
      seen7.length > 5 && !seen7.some(x => x.folder) && seen7.some(x => x.busy === "1") && !last7.busy && last7.vis && !/print-folder/.test(last7.vis), JSON.stringify({ n: seen7.length, folder: seen7.filter(x => x.folder).length, last: last7 }));
    await p2.close();
    check("P9 no page error, and nothing sent off this computer", !errs.length && !away.length, [...errs, ...away].join(" | "));
    console.log("   (intake screens seen: " + intakeSeen.join(", ") + "; Print: " + seen.join(", ") + ")");
  } catch (e) { check("the run finished", false, e.stack || e.message); }
  finally {
    if (p) try { await p.evaluate(async names => { const o = await navigator.storage.getDirectory(); for (const nm of names) try { await o.removeEntry(nm, { recursive: true }); } catch (e) {} }, [EXAM, PREP]); } catch (e) {}
    await b.close(); srv.close();
  }
  console.log(`\n${ok === n && n > 0 ? "PASS" : "FAIL"} (${ok} of ${n} checks)`);
  process.exit(ok === n && n > 0 ? 0 : 1);
})();
