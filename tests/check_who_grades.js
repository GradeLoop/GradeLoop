// Check Who grades (rulings E105 to E107, 23 December 2026): asked once, on Bring in your exam, and carried out by Grade.
//   WG1  a new exam: nothing is chosen in advance; the button says what is missing; what is saved, with who and when
//   WG2  a 1.4 assessment folder: read as it stands and never rewritten; a choice is carried forward only where it was made
//   WG3  not asked: an exam graded elsewhere; what assistant graders see, with no AI-assisted grading
//   WG4  Grade carries the plan out: its words, no choosing there, no package without a plan
//   WG5  the package and the assistant grader's page state the choice and carry only what was chosen; the record of use has its line
//   WG6  a change after a package was made: said first, kept only on Save the change
//
//   cd <the GradeLoop folder>
//   node tests/check_who_grades.js         (Playwright, one worker; under a minute)
//
// The fixtures, in the browser's private storage, are invented exam folders signed by "A. Tester99", booklets 991 and 992; the
// assistant grader is "Sam". No AI provider and no local model is called. Serves this folder on http://127.0.0.1:8819, GET only.
"use strict";
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http");
const ROOT = path.resolve(__dirname, ".."), PORT = 8819, B = `http://127.0.0.1:${PORT}/`, results = [];
const check = (name, ok, detail) => { results.push(!!ok); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${!ok && detail ? "  (" + detail + ")" : ""}`); };
const J = JSON.stringify, SIG = "2026-12-21T09:00:00-08:00";
(async () => {
  const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm", ".css": "text/css", ".json": "application/json", ".woff2": "font/woff2", ".md": "text/markdown", ".png": "image/png" };
  const srv = http.createServer((req, res) => { let u = decodeURIComponent(req.url.split("?")[0]); if (u.endsWith("/")) u += "index.html"; const f = path.join(ROOT, path.normalize(u));
    if (req.method !== "GET" || !f.startsWith(ROOT) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" }); res.end(fs.readFileSync(f)); });
  await new Promise(r => srv.listen(PORT, "127.0.0.1", r));
  const b = await chromium.launch();
  try {
    const ctx = await b.newContext({ viewport: { width: 1280, height: 900 } }); await ctx.route(u => !u.href.startsWith(B) && !/^(blob|data):/.test(u.href), r => r.abort());
    const p = await ctx.newPage(), errs = []; p.setDefaultTimeout(15000); p.on("pageerror", e => errs.push(e.message)); p.on("dialog", d => d.accept().catch(() => {}));
    const until = (fn, arg) => p.waitForFunction(fn, arg, { timeout: 20000 });
    // an assessment folder: graded in GradeLoop on Bedrock, scanned in, its three rubrics approved, read and suggested by the AI (invented)
    const make = (name, o = {}) => p.evaluate(async ([n, o, SIG]) => {
      const top = await navigator.storage.getDirectory(); try { await top.removeEntry(n, { recursive: true }); } catch (e) {}
      const d = await top.getDirectoryHandle(n, { create: true }), sub = async (x, ...ms) => { for (const m of ms) x = await x.getDirectoryHandle(m, { create: true }); return x; };
      const put = async (dir, m, data) => { const w = await (await dir.getFileHandle(m, { create: true })).createWritable(); await w.write(typeof data === "string" || data instanceof Blob ? data : JSON.stringify(data)); await w.close(); };
      for (const s of ["author", "scans", "classlist"]) await sub(d, s);
      const c = GLC.blank(); Object.assign(c.persona, { name: "A. Tester99", chat_assistants: ["Claude", "Gemini"] }); Object.assign(c.exam, { source: "author", kind: "exam", course: "DEMO 101", title: "Final Exam", term: "Winter 2027", folder_name: n });
      Object.assign(c.exam.printing, { students: 2, extra_copies: 0 }); c.services.ai_grading = o.ai !== false; if (o.gradescope) c.grading.grade_in = "gradescope";
      if (o.old) { c.grading.graders = { count: o.old, instructor_grades: true }; c.grading.graders_see = "neither"; }
      GLC.settle(c); GLC.aiSettle(c); const html = GLC.agreementHTML(c, { signed_by: "A. Tester99", signed_at: SIG }); c.agreement = { signed_by: "A. Tester99", signed_at: SIG, sha256: await GLC.sha256(html) };
      if (!o.none) { await put(d, "agreement.html", html); await put(d, "checkin.json", c); }
      const boxes = ["Q1", "2(a)", "2(b)"].map((name, i) => ({ name, points: 10, page: 3, rect_mm: [15, 80, 200, 180], region_id: "q0" + i, text: "An invented question." })), exam = { code: "WG99", course: "DEMO 101", pages: 4, identity: [1, 2], crops: "crops", boxes };
      await put(await sub(d, "exam"), "exam.json", exam); await put(await sub(d, "print"), "print_WG99_LETTER.pdf", "%PDF-1.4 invented");
      const g = await sub(d, "grading"); await put(await sub(g, "exam"), "exam.json", exam); if (o.assign) await put(g, "assign.json", o.assign); if (o.view) await put(await sub(g, "exam"), "grader_view.json", o.view);
      const cv = document.createElement("canvas"); cv.width = 400; cv.height = 200; const x = cv.getContext("2d"); x.fillStyle = "#fff"; x.fillRect(0, 0, 400, 200); x.fillStyle = "#000"; x.font = "40px serif"; x.fillText("invented", 30, 90); const png = await new Promise(r => cv.toBlob(r, "image/png"));
      for (const bk of ["991", "992"]) for (const u of boxes) await put(await sub(g, "crops", bk), u.region_id + ".png", png);
      for (const [i, u] of boxes.entries()) { await put(await sub(g, "rubric"), `q0${i}.json`, { question: u.name, points: 10, mode: "add", answer: "42", status: "approved", approved_by: "A. Tester99", approved_at: SIG, items: [{ id: "i1", text: "invented item", pts: 10 }, { id: "none", text: "Nothing worth credit", pts: 0 }] });
        await put(await sub(g, "ai"), `q0${i}.json`, { answers: Object.fromEntries(["991", "992"].map(k => [k, { local: { found: [] }, reading: "INVENTED READING", met: ["i1"] }])) }); }
    }, [name, o, SIG]);
    const file = (name, ...ps) => p.evaluate(async ([n, ps]) => { try { let d = await (await navigator.storage.getDirectory()).getDirectoryHandle(n); for (const x of ps.slice(0, -1)) d = await d.getDirectoryHandle(x); return await (await (await d.getFileHandle(ps.at(-1))).getFile()).text(); } catch (e) { return null; } }, [name, ps]);
    const home = async page => { await p.goto(B + page + (page.includes("intake") ? "?noauto=1#who" : "?noauto=1&settle=1")); await p.waitForTimeout(500); };
    const who = async name => { await p.goto("about:blank"); await home("GradeLoop_intake.html"); await p.evaluate(async n => openExam(await (await navigator.storage.getDirectory()).getDirectoryHandle(n)), name); await p.waitForTimeout(400); };
    const grade = async name => { await p.goto("about:blank"); await home("GradeLoop_grade.html"); await p.evaluate(async n => { document.getElementById("grader").value = "A. Tester99"; await openFolder(await (await navigator.storage.getDirectory()).getDirectoryHandle(n), "exam"); }, name); await until(() => !document.getElementById("v6").classList.contains("hide")); await p.waitForTimeout(500); };
    const see = () => p.evaluate(() => ({ screen: !document.getElementById("sWho").classList.contains("hide"), me: [...document.querySelectorAll("#whoBody [data-me]")].map(e => e.getAttribute("aria-pressed")), names: [...document.querySelectorAll("#whoBody [data-as]")].map(e => e.dataset.as + ":" + e.value),
      asked: !document.getElementById("graderView").classList.contains("hide"), views: [...document.querySelectorAll("#graderView [data-gl-view]")].map(e => e.dataset.glView), chosen: [...document.querySelectorAll("#graderView [data-gl-view]:checked")].map(e => e.dataset.glView).join(),
      carried: [...document.querySelectorAll("[data-carried]:not(.hide)")].map(e => e.textContent).join(), missing: [...document.querySelectorAll("#whoMissing li")].map(e => e.textContent), grey: document.getElementById("whoSave").getAttribute("aria-disabled"), said: document.getElementById("whoSaid").textContent, box: document.getElementById("whoChange").classList.contains("hide") ? "" : document.getElementById("whoChangeSay").textContent }));
    const save = async () => { await p.click("#whoSave"); await until(() => /^Saved by /.test(document.getElementById("whoSaid").textContent)); };

    // ---------------------------------------------------------------- WG1
    await home("GradeLoop_grade.html"); await p.addScriptTag({ url: B + "gl_checkin.js" }).catch(() => {});
    await make("wg99_new"); await who("wg99_new"); const n0 = await see(), none = await file("wg99_new", "record", "who_grades.json"); await make("wg99_me"); await who("wg99_me");
    const green = () => p.evaluate(() => { const k = document.createElement("i"); k.style.color = "var(--ok)"; document.body.append(k); const ok = getComputedStyle(k).color; k.remove(); return [...document.querySelectorAll("#whoBody [data-me]")].map(e => getComputedStyle(e).backgroundColor === ok); }), mg0 = await green(); await save();
    const mm0 = JSON.parse(await file("wg99_me", "record", "who_grades.json")); await p.click('[data-other="q01"]'); await p.fill('[data-as="q01"]', "Sam"); const mg1 = await green(); await p.click('[data-gl-view="both"]'); await save(); const mm1 = JSON.parse(await file("wg99_me", "record", "who_grades.json"));
    check("N33, E165 saved with no change, the instructor grades every question; one question given to someone else, the others stay with the instructor, green",
      J(mg0) === J([true, true, true]) && J(mm0.graders) === J({ q00: "", q01: "", q02: "" }) && mm0.saved_by === "A. Tester99" && mm0.assistant_graders_see === null && J(mg1) === J([true, false, true]) && J(mm1.graders) === J({ q00: "", q01: "Sam", q02: "" }), J({ mg0, mm0, mg1, mm1 }));
    await who("wg99_new");
    check("WG1a a new exam: the instructor is chosen for every question (N33, E165); Save can be pressed; nothing is on record before it",
      (await p.textContent("#sWho .lead")).startsWith("You grade every question unless you change it here.") && n0.screen && n0.me.join() === "true,true,true" && !n0.names.length && !n0.asked && !n0.missing.length && n0.grey === null && !n0.said && none === null, J(n0));
    await p.click('[data-me="q00"]'); await p.click('[data-other="q01"]'); await p.click('[data-other="q02"]'); await p.fill('[data-as="q02"]', "Sam"); const n1 = await see();
    check("WG1b with an assistant grader, what they see is asked: the four choices, none chosen; the lines say what is missing, one each",
      n1.asked && J(n1.views) === J(["both", "reading", "suggestions", "neither"]) && n1.chosen === "" && J(n1.missing) === J(["Type the assistant grader's name for 2(a).", "Choose what assistant graders see of the AI's work."]) && n1.grey === "true", J(n1));
    await p.click('[data-me="q01"]'); await p.click('[data-gl-view="reading"]'); await save(); const f1 = JSON.parse(await file("wg99_new", "record", "who_grades.json")), n2 = await see();
    check("WG1c saved: record\\who_grades.json holds who grades each question, the choice, and who saved and chose it and when; the screen says so",
      J(f1.graders) === J({ q00: "", q01: "", q02: "Sam" }) && f1.assistant_graders_see === "reading" && f1.saved_by === "A. Tester99" && f1.chosen_by === "A. Tester99" && /^20\d\d-\d\d-\d\dT[\d:]{8}[+-]\d\d:\d\d$/.test(f1.saved_at) && f1.chosen_at === f1.saved_at && !f1.history.length && /^Saved by A\. Tester99 on .+\.$/.test(n2.said), J({ f1, said: n2.said }));

    // ---------------------------------------------------------------- WG2
    const both = { q02: "Sam" }, state = async (n, o) => { await make(n, o); await who(n); return see(); };
    const a = await state("wg99_signed", { old: 2, assign: both }), one = await state("wg99_one", { old: 1 }), gv = await state("wg99_view", { old: 1, assign: both, view: { reading: true, suggestions: false, set_by: "B. Tester99", set_at: "2026-12-20T20:00:00.000Z" } }), nock = await state("wg99_nock", { none: true, assign: both });
    check("WG2a a 1.4 check-in that had other graders: who grades as it stood, its choice carried forward, with the signature's name and day",
      a.me.join() === "true,true,false" && a.names.join() === "q02:Sam" && a.chosen === "neither" && a.carried === "Chosen on December 21, 2026 by A. Tester99. Change it here if you wish." && a.grey === null && a.said === "", J(a));
    check("WG2b a 1.4 check-in with no other graders was never asked: every question is Me, and no choice is shown as made", one.me.join() === "true,true,true" && !one.asked && one.chosen === "" && one.carried === "", J(one));
    check("WG2c a choice made on 1.4's Grade page is carried forward, with who and when; an exam with no check-in and no such choice has nothing chosen",
      gv.chosen === "reading" && /^Chosen on December 20, 2026 by B\. Tester99\./.test(gv.carried) && nock.names.join() === "q02:Sam" && nock.asked && nock.chosen === "" && nock.grey === "true", J({ gv, nock }));
    const c0 = await file("wg99_signed", "checkin.json"); await who("wg99_signed"); await save(); const f2 = JSON.parse(await file("wg99_signed", "record", "who_grades.json"));
    check("WG2d saved unchanged, the choice keeps who made it and when; the 1.4 files are not rewritten", f2.assistant_graders_see === "neither" && f2.chosen_at === SIG && f2.saved_at !== SIG && await file("wg99_signed", "checkin.json") === c0 && await file("wg99_signed", "grading", "assign.json") === J(both), J(f2));

    // ---------------------------------------------------------------- WG3
    const gs = await state("wg99_gs", { gradescope: true }), noai = await state("wg99_noai", { ai: false }); await p.click('[data-me="q00"]'); await p.click('[data-me="q01"]'); await p.click('[data-other="q02"]'); await p.fill('[data-as="q02"]', "Sam"); const na = await see();
    check("WG3 graded in Gradescope: the screen is not shown; with no AI-assisted grading, only who grades is asked", !gs.screen && noai.screen && !na.asked && !na.missing.length && na.grey === null, J({ gs: gs.screen, na }));

    // ---------------------------------------------------------------- WG4
    const plan = () => p.evaluate(() => { const v = document.getElementById("v6"), vis = e => e && e.offsetParent !== null; return { lead: v.querySelector(".lead").textContent, red: document.getElementById("planNext").innerText.replace(/\s+/g, " "), heads: [...v.querySelectorAll("#plan th")].map(e => e.textContent).join("|"),
      rows: [...v.querySelectorAll("#plan tr")].slice(1).map(r => r.cells[2].innerText.trim() + " / " + r.cells[3].innerText.trim()), choose: v.querySelectorAll("[data-me], [data-other], [data-as], #viewRead, ol").length, mk: [...v.querySelectorAll("[data-mk]")].map(e => e.getAttribute("aria-disabled")).join(),
      line: vis(document.getElementById("viewLine")) ? document.getElementById("viewLine").textContent : "", buttons: [...v.querySelectorAll("#planEnd button, #copyRow button, #planEnd a")].filter(vis).map(e => e.textContent), solid: [document.querySelector("[data-mk]"), document.getElementById("toGrade")].filter(e => e && vis(e) && !e.classList.contains("quiet") && !e.classList.contains("small quiet")).map(e => e.id || "data-mk"), tools: vis(document.querySelector("[data-gl-rubric-tools] .exam-ai")), text: v.innerText }; });
    await make("wg99_np", { old: 2, assign: both }); await grade("wg99_np"); const g0 = await plan();
    check("WG4a no plan on record: the red box asks for it, with its link; a package cannot be made", /Choose who grades each question: Who grades\./.test(g0.red) && await p.getAttribute('#planNext a', "href") === "GradeLoop_intake.html#who" && g0.mk === "true" && g0.rows[2].startsWith("Sam / "), J(g0));
    await grade("wg99_new"); const g1 = await plan();
    check("WG4b with a plan, the screen is the ruled one: its line, the red box, a table with nothing to choose, two buttons, what assistant graders see, and Change who grades",
      g1.lead === "Each question needs an approved rubric. Who grades each question was set at the intake." && g1.heads === "Question|Rubric|Who grades it|Status" && g1.choose === 0 && /Make Sam's package: the button in the row of their question\./.test(g1.red) && /Grade your questions \(Q1, 2\(a\)\): press Go to grading, below\./.test(g1.red) && !/Choose who grades/.test(g1.red)
      && J(g1.rows) === J(["You / you grade it: 0/2 graded", "You / you grade it: 0/2 graded", "Sam / Make Sam's package"]) && /^Sam's package shows the handwriting and the typed reading\.Set at the intake on \d+ [A-Z][a-z]+ 20\d\d by A\. Tester99\.$/.test(g1.line) && g1.solid.join() === 'data-mk' && J(g1.buttons) === J(["Go to grading", "Bring in Sam's grades…", "Change who grades"]) && !g1.tools && !/from your check-in|Another grader|Every change is saved/.test(g1.text), J(g1));
    check("WG4c assign.json, which the other steps read, follows the plan", await file("wg99_new", "grading", "assign.json").then(t => J(JSON.parse(t))) === J({ q02: "Sam" }));

    // ---------------------------------------------------------------- WG5
    await p.click("[data-mk]"); await until(() => /Made|not made/.test(document.getElementById("pkMsg").textContent)); const said = await p.textContent("#pkMsg"), then = await plan(); check("W12 one solid button at a time on Grade's first page: the package while it is still to make, then Go to grading", then.solid.join() === "toGrade", J(then.solid));
    const pk = await p.evaluate(async () => { const top = await navigator.storage.getDirectory(), hd = await (await top.getDirectoryHandle("wg99_new")).getDirectoryHandle("handoff"); let f = null; for await (const [n, h] of hd.entries()) if (n.endsWith(".zip")) f = await h.getFile();
      const s = document.createElement("script"); s.src = "gl_intake.js"; await new Promise(r => { s.onload = r; document.head.append(s); }); const z = await GLI.readZip(new Uint8Array(await f.arrayBuffer())); try { await top.removeEntry("wg99_pkg", { recursive: true }); } catch (e) {}
      for (const [n, b] of Object.entries(z)) { const ps = n.split("/"); let d = await top.getDirectoryHandle("wg99_pkg", { create: true }); for (const x of ps.slice(0, -1)) d = await d.getDirectoryHandle(x, { create: true }); const w = await (await d.getFileHandle(ps.at(-1), { create: true })).createWritable(); await w.write(b); await w.close(); }
      const t = n => new TextDecoder().decode(z[n]); return { names: Object.keys(z), pkg: JSON.parse(t("package.json")), ai: t("ai/q02.json"), made: JSON.parse(await (await (await hd.getFileHandle("packages.json")).getFile()).text()) }; });
    check("WG5a the package carries only what was chosen, and records the choice, who made it and when, as packages.json does; it goes to a shared folder, never by email",
      /INVENTED READING/.test(pk.ai) && !/"met"/.test(pk.ai) && [pk.pkg.grader_view, pk.made[0].grader_view].every(v => v.choice === "reading" && v.chosen_by === "A. Tester99" && v.chosen_at === f1.chosen_at && v.reading && !v.suggestions) && pk.pkg.grader_view.note === "The instructor chose what you see of the AI's work: the typed reading only."
      && pk.names.includes("START_HERE.txt") && /in a folder shared with Sam only/.test(said) && /never goes by email/.test(said), J({ gv: pk.pkg.grader_view, said }));
    await p.goto("about:blank"); await home("GradeLoop_grade.html"); await p.evaluate(async () => openFolder(await (await navigator.storage.getDirectory()).getDirectoryHandle("wg99_pkg"), "package")); await until(() => !document.getElementById("v2").classList.contains("hide")); await p.waitForTimeout(500);
    { const d = await p.evaluate(() => [document.querySelector(".gldata").textContent, pkg.names_not_checked]); check("WG5d the package of an exam opens as Grade does: with the sentence it carries, or as before when it carries none", d[1] ? d[0].includes(d[1]) : /^No names on this page/.test(d[0]), J(d)); }
    check("WG5e with answers left to grade, Make the file with my grades is outlined; with every answer graded it is solid (1240; the second half in check_no_data_kept)", await p.evaluate(() => { const b = document.getElementById("hbMake"), m = getComputedStyle(b).backgroundColor.match(/[\d.]+/g).map(Number); return b.textContent === "Make the file with my grades" && m.length === 4 && m[3] === 0; }), await p.textContent("#hbText"));
    check("WG5b the assistant grader's page says it at the top", await p.isVisible("#pkgView") && await p.textContent("#pkgView") === "The instructor chose what you see of the AI's work: the typed reading only.");
    const hp = await p.getAttribute("header.top .links a", "href"); await grade("wg99_new"); const hi = await p.getAttribute("header.top .links a", "href");
    check("RN4 Grade opened on a package: Help opens at the part for assistant graders; on the assessment folder, at Grade", hp === "help.html#for-assistant-graders" && hi === "help.html#grade" && /^## For assistant graders$/m.test(fs.readFileSync(path.join(ROOT, "HELP.md"), "utf8")), `${hp} ${hi}`);
    const rec = async n => p.evaluate(async n => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle(n); if (!window.GLR) { const s = document.createElement("script"); s.src = "gl_record_of_use.js"; await new Promise(r => { s.onload = r; document.head.append(s); }); } const r = await GLR.readAll(d); return GLR.recordHTML(GLR.facts({ ...r, version: "test", browser: "x", madeAt: "2026-12-23T00:00:00Z" })); }, n);
    const r1 = await rec("wg99_new"); await who("wg99_one"); await save(); await home("GradeLoop_grade.html"); const r2 = await rec("wg99_one"), r3 = await rec("wg99_np");
    check("WG5c the record of use has its one line: the choice, by whom and on what day; none, when no one else grades; no line without a plan",
      /What assistant graders see: the typed reading only, chosen by A\. Tester99 on [A-Z][a-z]+day \d+ [A-Z][a-z]+ 20\d\d/.test(r1) && /Assistant graders: none\./.test(r2) && !/ssistant graders/.test(r3), (r1.match(/<p id="graderViewLine">.*?<\/p>/) || ["none"])[0]);

    // ---------------------------------------------------------------- WG6
    await who("wg99_new"); await p.click('[data-gl-view="neither"]'); await p.click("#whoSave"); await until(() => !document.getElementById("whoChange").classList.contains("hide")); const h0 = await see(), mid = await file("wg99_new", "record", "who_grades.json");
    await p.click("#whoChangeCancel"); await p.waitForTimeout(400); const h1 = await see();
    check("WG6a a change that a package already made does not hold is said before it is saved, naming the package; Cancel keeps the plan as it was",
      h0.box === "This change affects packages already made: Sam. After you save, make them again on the Grade page. Grades already added stay as they are." && J(JSON.parse(mid)) === J(f1) && h1.chosen === "reading" && h1.box === "" && await file("wg99_new", "record", "who_grades.json") === mid, J({ h0, h1 }));
    await p.click('[data-gl-view="neither"]'); await p.click("#whoSave"); await p.click("#whoChangeSave"); await until(() => /^Saved by /.test(document.getElementById("whoSaid").textContent)); const f3 = JSON.parse(await file("wg99_new", "record", "who_grades.json"));
    await grade("wg99_new"); const g2 = await plan();
    check("WG6b Save the change keeps the earlier plan in the history, and Grade asks for the package again", f3.assistant_graders_see === "neither" && f3.history.length === 1 && f3.history[0].assistant_graders_see === "reading" && g2.rows[2] === "Sam / Make Sam's package" && /^Sam's package shows the handwriting\.Set at/.test(g2.line), J({ f3, rows: g2.rows }));
    check("no page errors", !errs.length, errs.join(" | "));
    await p.evaluate(async () => { const o = await navigator.storage.getDirectory(); for await (const n of o.keys()) if (n.startsWith("wg99_")) await o.removeEntry(n, { recursive: true }); });
  } catch (e) { check("the run", false, e && e.stack); }
  finally { await b.close(); srv.close(); }
  const bad = results.filter(x => !x).length; console.log(bad ? `FAIL: ${bad} of ${results.length}` : `PASS: ${results.length} checks`); process.exit(bad ? 1 : 0);
})();
