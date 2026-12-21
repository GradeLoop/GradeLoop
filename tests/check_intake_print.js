// The prepared-folder route through Print (B5; E42): the demo exam, brought in as a prepared folder, to the print file.
//
//   node tests/check_intake_print.js       (Playwright, one worker; GL_CHROME=<path> runs it with that Chrome)
//
// Step: 1 Author and Print, the intake route (docs/INTAKE_INTERFACE.md, revision 9, sections 2, 3.1, 4.2, 9; N15).
// The prepared folder is made from the repository's own demo files (tests/intake_demo.js): synthetic, no student data.
// The exam folder is made as the check-in makes one (exam.source: prepared_folder; the question check off at the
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
      const c = GLC.blank(); c.persona.name = "A. Tester99"; c.exam.source = "prepared_folder"; c.exam.kind = "exam";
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

    // Print, on the same exam folder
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
    await p.fill("#f_by", "A. Tester99"); await p.evaluate(() => { window.__t0 = Date.now(); }); await p.click("#approve");
    const printed = await until(async name => { try { const e = await (await (await navigator.storage.getDirectory()).getDirectoryHandle(name)).getDirectoryHandle("exam");
      const f = await (await e.getFileHandle("approval.json")).getFile(); return f.lastModified >= window.__t0; } catch (x) { return false; } }, EXAM, 180000);
    const seen = await p.evaluate(() => window.__seen);
    check("P3 the proof and the print file are reached; no personal-information screen (the check-in turned it off), no Author screen (N15)",
      proofShown && printed && seen.includes("proof") && seen.includes("print-file") && !seen.some(x => /^author-|^print-questions$/.test(x)), JSON.stringify(seen));
    const ex = await readJSON("exam/exam.json"), demo = JSON.parse(fs.readFileSync(path.join(ROOT, "demo/DEMO101_exam/exam/exam.json"), "utf8"));
    const V = await readJSON("record/v1/exam_record.json");
    const within = ex && ex.boxes.length === demo.boxes.length && ex.boxes.every((x, i) => x.page === demo.boxes[i].page && x.rect_mm.every((v, k) => Math.abs(v - demo.boxes[i].rect_mm[k]) <= 0.5));
    check("P4 E42: five boxes in the demo's order, points 20, 15, 15, 25, 25, each on the demo's page with every edge within 0.5 mm of the demo's own exam.json",
      within && JSON.stringify(ex.boxes.map(x => x.points)) === "[20,15,15,25,25]", JSON.stringify(ex && ex.boxes.map((x, i) => [x.name, x.page, demo.boxes[i].page, x.rect_mm.map((v, k) => +(v - demo.boxes[i].rect_mm[k]).toFixed(2))])));
    check("P5 the print record: each box named 1, 2(a), 2(b), 3, 4, people_only false, arrives handwritten, form written; it names version 1 and its fingerprint (E43)",
      ex && JSON.stringify(ex.boxes.map(x => x.name)) === '["1","2(a)","2(b)","3","4"]' && ex.boxes.every(x => x.people_only === false && x.arrives === "handwritten" && x.form === "written")
      && ex.exam_record && ex.exam_record.version === 1 && /^[0-9a-f]{64}$/.test(ex.exam_record.fingerprint), JSON.stringify(ex && { boxes: ex.boxes.map(x => [x.name, x.people_only, x.arrives, x.form]), rec: ex.exam_record }));
    const fig = await readFile("author/figures/Q3_1.png"), q3 = fs.readFileSync(path.join(ROOT, "demo/DEMO101_exam/author/figures/Q3.png"));
    const steps = (await readJSON("record/steps.json")).steps;
    check("P6 the figure is the demo's Q3.png byte for byte; record\\steps.json records the proof and the print file, with the name and the time",
      fig && Buffer.compare(Buffer.from(fig), q3) === 0 && steps.some(x => x.step === "proof" && x.by === "A. Tester99") && steps.some(x => x.step === "print_file" && x.version === 1), JSON.stringify(steps.map(x => x.step)));

    // B5d, section 5.4: the zip of a printed exam, chosen again in its exam folder: "Has this exam already been given to students?"
    await p.goto(B + "GradeLoop_intake.html?noauto=1"); await p.waitForTimeout(800);
    await p.evaluate(e => window.__pick.push(e), EXAM); await p.click("[data-choose]");
    await until(() => document.querySelector('section[data-gl-screen="intake-approve"]:not(.hide)') && document.querySelector("#certList[data-gl-done]") && !document.querySelector("#toZip.hide"));
    await p.click("#toZip");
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
    check("G3 Yes: given_to_students (yes) recorded; the print record restored as the print; GradeLoop goes on at Exam day, and says \"Papers already given to students would no longer match a new print.\"",
      st2.at(-1).step === "given_to_students" && st2.at(-1).result === "yes" && gy.includes("Papers already given to students would no longer match a new print.") && /Exam day/.test(gy)
      && Buffer.from(await readFile("exam/exam.json")).toString("utf8") === exBefore, gy);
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
      const i = html.indexOf("Answer for a 32-bit address"), box = html.indexOf('class="abox"'), first = html.indexOf("1(b)(i)");
      return { problems: R.problems, count: html.split("Answer for a 32-bit address").length - 1, before: i >= 0 && i < box, insideBox: /class="abox"[^>]*>[^<]*Answer for/.test(html), names: R.questions[0].parts.map(x => x.printLabel), label: !/label:/.test(html), first: first > i };
    });
    check("P8 sub-parts: the part's own words print once, before sub-part (i)'s box and not inside it; each sub-part's printed label; no \"label:\" line printed (section 3.1.1)",
      !sub.problems.length && sub.count === 1 && sub.before && !sub.insideBox && JSON.stringify(sub.names) === '["1(b)(i)","1(b)(ii)"]' && sub.label && sub.first, JSON.stringify(sub));

    const draw = await p.evaluate(() => {
      const md = "# X\n\n## Questions (required)\n\n## Question 1\nlabel: 1\npoints: 30\nanswer: draw on figure Q1_1\n\nOn the figure, mark where the ball is.\n";
      const R = GLA.read(md), q = R.questions[0].parts[0]; q.space = 8;
      const html = GLA.blocks(R, { name: "", figs: { "figures/Q1_1.png": "data:image/png;base64,iVBORw0KGgo=" }, problems: [], missing: new Set() }).map(b => b.html).join("");
      return { problems: R.problems, draw: q.draw, inside: q.inside, img: /class="abox"[^>]*><div class="bin"><img class="binimg"/.test(html) };
    });
    check("P8b draw on the figure: \"answer: draw on figure Q1_1\" needs no answer space; the figure prints inside the unit's box (E45 (R5))",
      !draw.problems.length && draw.draw === "Q1_1" && draw.inside === "figures/Q1_1.png" && draw.img, JSON.stringify(draw));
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
