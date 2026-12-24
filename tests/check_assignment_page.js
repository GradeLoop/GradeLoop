// An assignment through Bring in your exam, driven as a person drives it (input specification 0.7; the assignment route):
// the gate, the answer units with their types and counts, the approval, the record, and the zip GradeLoop gives back.
//   node tests/check_assignment_page.js       (Playwright, one worker; GL_CHROME=<path> runs it with that Chrome)
// The folders live in the browser's private storage; the assignment is invented and there is no student. Serves this
// folder on http://127.0.0.1:8793, GET only; any other address is refused. Ends with PASS or FAIL.
"use strict";
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http"), GLI = require("../gl_intake.js");
const ROOT = path.resolve(__dirname, ".."), PORT = 8793, B = `http://127.0.0.1:${PORT}/`, J = JSON.stringify;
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
    await ctx.addInitScript(() => { window.__pick = []; window.showDirectoryPicker = async () => { const nm = window.__pick.shift(); if (!nm) throw new DOMException("cancelled", "AbortError"); return (await navigator.storage.getDirectory()).getDirectoryHandle(nm); };
      FileSystemHandle.prototype.queryPermission = async () => "granted"; FileSystemHandle.prototype.requestPermission = async () => "granted"; });
    const p = await ctx.newPage(); p.on("pageerror", e => errs.push(e.message));
    await p.route(u => !u.href.startsWith(B) && !/^blob:/.test(u.href), r => r.abort());
    await p.goto(B + "GradeLoop_intake.html?noauto=1"); await p.waitForTimeout(800);
    const make = kind => p.evaluate(async ([FILES, kind]) => { const o = await navigator.storage.getDirectory();
      const put = async (d, nm, t) => { const w = await (await d.getFileHandle(nm, { create: true })).createWritable(); await w.write(t); await w.close(); };
      const ex = await o.getDirectoryHandle("hw99_" + kind, { create: true }); for (const s of ["author", "classlist"]) await ex.getDirectoryHandle(s, { create: true });
      const c = GLC.blank(); c.persona.name = "A. Tester99"; c.exam.source = "prepared_folder"; c.exam.kind = kind; c.exam.course = "ZZ 999"; c.exam.title = "Homework 1"; c.exam.term = "Winter 2027"; c.services.ai_grading = true;
      await put(ex, "checkin.json", JSON.stringify(c, null, 2)); const pr = await o.getDirectoryHandle("hw99_prepared", { create: true }); for (const [k, v] of Object.entries(FILES)) await put(pr, k, v); }, [FILES, kind]);
    const until = async (fn, arg, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(fn, arg)) return true; await p.waitForTimeout(120); } return false; };
    const json = (f, rel) => p.evaluate(async ([f, rel]) => { let d = await (await navigator.storage.getDirectory()).getDirectoryHandle(f); const q = rel.split("/"); try { for (const x of q.slice(0, -1)) d = await d.getDirectoryHandle(x); return JSON.parse(await (await (await d.getFileHandle(q.at(-1))).getFile()).text()); } catch (e) { return null; } }, [f, rel]);
    const gateDone = () => until(() => document.querySelector("#gateList[data-gl-done]") && !document.querySelector("#sGate[data-gl-busy]"));
    const bring = async kind => { await p.goto(B + "GradeLoop_intake.html?noauto=1&k=" + kind); await p.waitForTimeout(600); await make(kind); await p.evaluate(k => window.__pick.push("hw99_" + k, "hw99_prepared"), kind);
      await p.click("[data-choose]"); await until(() => document.querySelector('section[data-gl-screen="intake-folder"]:not(.hide)')); await p.click("#folderPick"); await gateDone(); };
    const codes = () => p.evaluate(() => [...document.querySelectorAll("#gateList li[data-kind=stop]")].map(li => li.dataset.code).join());
    const rows = () => p.evaluate(() => [...document.querySelectorAll("#unitsBody tr")].map(t => { const v = f => { const e = t.querySelector(`[data-f="${f}"]`); return e ? (e.type === "checkbox" ? e.checked : e.value) : null; }; return [t.dataset.name, v("arrives"), v("min_words"), v("max_images"), v("ai"), !!t.querySelector("[data-defaulted-type]"), v("space_cm"), v("form")]; }));

    await bring("exam");
    check("P1 the same folder brought in as an exam is stopped: exam-not-handwritten", await codes() === "exam-not-handwritten", await codes());
    await bring("homework");
    check("P2 as homework it passes the gate", await codes() === "" && await p.isVisible("#gateContinue"), await codes());
    await p.click("#gateContinue"); await until(() => document.querySelector('section[data-gl-screen="intake-units"]:not(.hide)'));
    check("P3 the answer units: each one's type, the words asked for and the images taken; the unit with no tag is typed and marked; an image alone has no AI tick; no answer space and no answer form", J(await rows()) === J([["1(a)", "typed", "", null, true, true, null, null], ["1(b)", "typed", "50", null, true, false, null, null], ["1(c)", "typed_and_image", "", "2", true, false, null, null], ["1(d)", "image", null, "1", null, false, null, null]])
      && await p.evaluate(() => [...document.querySelectorAll("#sUnits [data-show-exam]")].every(e => e.classList.contains("hide")) && [...document.querySelectorAll("#sUnits table.units tr")].every(t => [...t.children].filter(c => !c.classList.contains("hide")).length === 7)), J(await rows()));
    await p.selectOption('tr[data-unit="0"] [data-f="arrives"]', "typed_and_image"); await until(() => document.querySelector('tr[data-unit="0"] [data-f="max_images"]'));
    await p.fill('tr[data-unit="0"] [data-f="max_images"]', "3"); await p.press('tr[data-unit="0"] [data-f="max_images"]', "Tab"); await p.waitForTimeout(400);
    await p.fill('tr[data-unit="2"] [data-f="max_images"]', "9"); await p.press('tr[data-unit="2"] [data-f="max_images"]', "Tab"); await p.waitForTimeout(400);
    const d = await json("hw99_homework", "record/units_draft.json");
    check("P4 a type and a count changed on the screen are kept in the working file, with who; 9 images are refused, with a line, and the value stays", d.units[0].arrives === "typed_and_image" && d.units[0].max_images === 3 && d.units[2].max_images === 2 && d.changes.every(c => c.by === "A. Tester99") && (await rows())[2][3] === "2"
      && /1 to 5/.test(await p.textContent('tr[data-unit="2"] [data-line]')), J([d && d.units, await rows()]));
    await p.click("#unitsContinue"); await until(() => document.querySelector("#sApprove:not(.hide)")); await p.fill("#solvedBy", "A. Tester99"); await p.fill("#draftedBy", "A. Tester99"); await p.click("#intakeApprove"); await until(() => /Approved by/.test(document.getElementById("approveMsg").textContent));
    const rec = await json("hw99_homework", "record/v1/exam_record.json"); let cert = null; for (let i = 0; i < 40 && !cert; i++) { await p.waitForTimeout(150); cert = await json("hw99_homework", "record/certifications.json"); }
    check("P5 the approval makes version 1: homework, with every unit's type and counts, and GradeLoop's check of its own files passes", rec && rec.kind === "homework" && J(rec.units.map(u => [u.arrives, u.min_words, u.max_images, u.max_characters])) === J([["typed_and_image", null, 3, 4000], ["typed", 50, null, 4000], ["typed_and_image", null, 2, 4000], ["image", null, 1, null]]) && J(cert).includes('"ok":true') && !J(cert).includes('"ok":false'), J([rec && rec.units, cert]));
    await p.click("#toWho"); await p.waitForSelector("#sWho:not(.hide)"); for (const m of await p.$$eval("#whoBody [data-me]", x => x.map(e => e.dataset.me))) await p.click(`[data-me="${m}"]`); await p.click("#whoSave"); await p.waitForSelector("#toZip:not(.hide)"); await p.click("#toZip"); await p.waitForSelector("#sZip:not(.hide)");
    const w = p.waitForEvent("download", { timeout: 20000 }).catch(() => null); await p.click("#zipSave"); const dl = await w, z = dl ? await GLI.readZip(new Uint8Array(fs.readFileSync(await dl.path()))) : null, get = z && (k => { const e = z instanceof Map ? z.get(k) : (z.files || z)[k]; return e && new TextDecoder().decode(e); }), q = get && get("hw1_questions.md");
    check("P6 the zip passes GradeLoop's own gate, and its questions file carries the types as changed: the new tag written, the others as brought", !!q && /^### \(a\) \(5 points\) \[typed and image, up to 3\]$/m.test(q) && q.replace(" [typed and image, up to 3]", "") === FILES["hw1_questions.md"], dl ? (q || J(Object.keys(z))).slice(0, 700) : await p.textContent("#zipCheck") + await p.textContent("#zipSaid"));

    // ---- Publish, on Typeset
    const f = "hw99_homework", list = d => p.evaluate(async ([f, d]) => { let h = await (await navigator.storage.getDirectory()).getDirectoryHandle(f); try { for (const x of d.split("/")) h = await h.getDirectoryHandle(x); } catch (e) { return null; } const o = []; for await (const [n] of h.entries()) o.push(n); return o.sort(); }, [f, d]);
    const setCk = o => p.evaluate(async ([f, o]) => { const h = await (await (await navigator.storage.getDirectory()).getDirectoryHandle(f)).getFileHandle("checkin.json"), c = JSON.parse(await (await h.getFile()).text()); Object.assign(c.privacy, o); const w = await h.createWritable(); await w.write(JSON.stringify(c, null, 2)); await w.close(); }, [f, o]);
    const vis = s => p.evaluate(s => { const e = document.querySelector(s); return !!e && !e.classList.contains("hide"); }, s);
    const typeset = async () => { await p.goto(B + "GradeLoop_print.html?noauto=1&t=" + Math.random()); await p.waitForTimeout(900); await p.evaluate(f => window.__pick.push(f), f); await p.click("#choose"); await until(() => ["#vP", "#vQ", "#v3"].some(s => !document.querySelector(s).classList.contains("hide")), null, 40000); await p.waitForTimeout(500); };
    await typeset();
    check("Q1 with the personal-information check on, Typeset opens on it, as for an exam; it stops Publish until it is signed off", await vis("#vQ") && !(await vis("#v2")));
    const held = await p.evaluate(() => document.querySelector("#qProof").getAttribute("aria-disabled")); await p.evaluate(() => document.querySelector("#qProof").click()); await p.waitForTimeout(400);
    check("Q2 not signed off: Continue is held, Publish is not reached, and nothing is written", held === "true" && !(await vis("#vP")) && await list("publish") === null && await json(f, "exam/publish.json") === null, held);
    await setCk({ level: "custom", check_questions: false }); await typeset(); await until(() => document.querySelectorAll("#pubPages canvas").length === 4);
    const strip = await p.evaluate(() => [...document.querySelectorAll("#taskStrip [data-task]")].map(e => e.dataset.task + ":" + e.className.split(" ")[0]).join(" "));
    check("Q3 with the check off, Typeset goes straight to Publish: no page check, no Confirm, no proof; each question is shown; the strip names Publish", await vis("#vP") && !(await vis("#v3")) && /publish:now/.test(strip) && !/proof|printfile/.test(strip), strip);
    const by = await p.inputValue("#p_by"); await p.click("#publish"); await until(() => !document.querySelector("#vP[data-gl-busy]") && (document.querySelector("#pubNext").innerHTML || !document.querySelector("#pubStop").classList.contains("hide")), null, 40000);
    const pub = await json(f, "exam/publish.json"), file = "publish/ZZ999_Homework_1_OPEN_IN_APP.json", pkg = await json(f, file), ex = await json(f, "exam/exam.json"), st = await json(f, "record/steps.json"), bytes = await p.evaluate(async ([f, q]) => { let d = await (await navigator.storage.getDirectory()).getDirectoryHandle(f); const s = q.split("/"); for (const x of s.slice(0, -1)) d = await d.getDirectoryHandle(x); return Array.from(new Uint8Array(await (await (await d.getFileHandle(s.at(-1))).getFile()).arrayBuffer())); }, [f, file]).catch(() => []);
    const fp = rec ? await GLI.versionFingerprint(rec) : "", GLPB = require("../gl_publish.js");
    check("Q4 the student package is written: the approved version's fingerprint, the four units as approved, no stray key, nothing of the solutions or the rubric", pkg && pkg.assignment_fingerprint === fp && J(pkg.problems[0].subsections.map(u => [u.id, u.submissionType, u.maxImages ?? null, u.minWords ?? null])) === J([["q00", "Text and Image", 3, null], ["q01", "Text", null, 50], ["q02", "Text and Image", 2, null], ["q03", "Image", 1, null]]) && !GLPB.strayKeys(pkg).length && !/worked solution|right answer|Final answer/.test(J(pkg)) && !J(pkg).includes(by), J([await p.textContent("#pubStop"), pkg]).slice(0, 900));
    check("Q5 exam\\publish.json lists it: who, when, the version and its fingerprint, the file and its SHA-256; record\\steps.json has the step", Array.isArray(pub) && pub.length === 1 && by && pub[0].published_by === by && !isNaN(Date.parse(pub[0].published_at)) && pub[0].version === 1 && pub[0].fingerprint === fp && pub[0].sha256 === await GLI.sha256Hex(new Uint8Array(bytes)) && st.steps.at(-1).step === "published" && st.steps.at(-1).by === by, J([pub, st && st.steps.at(-1)]));
    check("Q6 exam\\exam.json is the layout, and each question's picture is beside it", ex && ex.kind === "homework" && ex.pages === 9 && ex.boxes.length === 4 && ex.layout === pub[0].layout && J(await list("exam/questions")) === J(["q00.png", "q01.png", "q02.png", "q03.png"]), J([ex, await list("exam/questions")]).slice(0, 500));
    const status = await p.evaluate(async f => { const S = await GLW.examStatus(await (await navigator.storage.getDirectory()).getDirectoryHandle(f)); return { work: S.work, print: S.items.find(i => i.id === "print").done, intake: S.items.find(i => i.id === "intake").done, target: GLW.stepTarget(S, "author").name }; }, f);
    check("Q7 the board counts Typeset as done once published, and names the step Publish", J(status) === J({ work: true, print: true, intake: true, target: "Publish" }), J(status));
    await p.click("#publish"); await p.waitForTimeout(300); await until(() => !document.querySelector("#vP[data-gl-busy]"), null, 40000); await p.waitForTimeout(400);
    check("Q8 published a second time, the list has two entries and the package the same bytes", (await json(f, "exam/publish.json")).length === 2 && (await json(f, "exam/publish.json"))[1].sha256 === pub[0].sha256, J(await json(f, "exam/publish.json")).slice(0, 400));
    // published: the answer units are fixed
    await p.goto(B + "GradeLoop_intake.html?noauto=1&z=1"); await p.waitForTimeout(700); await p.evaluate(f => window.__pick.push(f), f); await p.click("[data-choose]"); await until(() => !document.querySelector("#sApprove").classList.contains("hide")); await p.click("#toUnits"); await until(() => !document.querySelector("#sUnits").classList.contains("hide"));
    check("Q9 once published, the questions, points and types are fixed on the answer-unit screen", await p.evaluate(() => document.querySelector("#sUnits").hasAttribute("data-gl-frozen") && [...document.querySelectorAll("#unitsBody [data-f]")].every(e => e.disabled) && !document.querySelector("#frozenSay").classList.contains("hide")));
    check("no page errors", !errs.length, errs.join(" | "));
  } catch (e) { check("the test ran to the end", false, e.stack.slice(0, 700)); }
  finally { await b.close(); srv.close(); }
  console.log(ok === n ? `\nPASS: ${n} checks` : `\nFAIL (${n - ok} of ${n} checks failed)`); process.exit(ok === n ? 0 : 1);
})();
