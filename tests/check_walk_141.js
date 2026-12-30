// Check the walk findings GradeLoop 1.4.1 puts right (rulings E95 and E110, 23 December 2026):
//   E110 the check-in tells, once, what the AI provider chosen keeps; it signs, checks, records and blocks nothing about it
//   W30  no page says "no names" once Check for names held an answer: Grade's banner and note, and Where am I?
//   W24  the demo exam ships with its rubrics approved; AI assistance says when Suggest needs them; a button past AI assistance, on Check for names
//
//   cd <the GradeLoop folder>
//   node tests/check_walk_141.js         (Playwright, one worker; about a minute)
//
// Steps: check-in, 2 Sort and match, 3 Check for names, 4 AI assistance, 5 Grade. Fixtures, in the browser's private storage: an invented
// check-in signed by "A. Tester99", and a fresh copy of demo/DEMO101_exam (invented students) taken through the pages as an
// instructor does. Ollama is a stand-in that reports a name for booklet 005's Question 3 only (the demo's planted answer,
// E57); no AI provider is called. Serves this folder on http://127.0.0.1:8818, GET only.
"use strict";
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http");
const ROOT = path.resolve(__dirname, ".."), PORT = 8818, B = `http://127.0.0.1:${PORT}/`, V = () => "?noauto=1&v=" + Date.now();
const DEMO = path.join(ROOT, "demo", "DEMO101_exam"), C = require(path.join(ROOT, "gl_checkin.js")), W = require(path.join(ROOT, "gl_workspace.js"));
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const FACT = { bedrock: 'Amazon Bedrock keeps nothing only if your AWS account is set up for it: data retention set to none, and model invocation logging off. Whoever runs your AWS account sets this up; Help says what is needed, under "Setting up Amazon Bedrock".',
  anthropic: "With GradeLoop, the Anthropic API keeps what is sent for up to 30 days, and longer in some cases, such as content Anthropic's safety systems flag." };
const NEEDS = "Suggest needs approved rubrics. Approve them on Grade first, then come back to suggest.";
const results = [];
function check(name, ok, detail) { if (typeof ok === "function") try { ok = ok(); } catch (e) { ok = false; detail = e.message; } if (typeof detail === "function") try { detail = detail(); } catch (e) { detail = ""; } results.push(!!ok); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${!ok && detail ? "  (" + detail + ")" : ""}`); }
const filesUnder = (dir, pre = "") => fs.readdirSync(dir, { withFileTypes: true }).flatMap(e => e.isDirectory() ? filesUnder(path.join(dir, e.name), pre + e.name + "/") : [pre + e.name]);

function filled(f) {
  const c = C.blank();
  Object.assign(c.persona, { name: "A. Tester99", chat_assistants: ["Claude", "Gemini"], learning_system: "canvas" });
  Object.assign(c.exam, { source: "prepared_folder", solved_by: { who: "me" }, drafted_by: { who: "Claude" }, kind: "exam", course: "DEMO 101", term: "Winter 2027", title: "Final Exam", folder_name: "e110_99" });
  Object.assign(c.exam.printing, { students: 2, extra_copies: 0 });
  if (f) f(c);
  return C.settle(c);
}
const anthropic = c => { c.grading.ai = { service: "anthropic", region: "", model: C.MODELS.anthropic }; };

(async () => {
  // ---------------------------------------------------------------- E110, the rule
  const on = filled(anthropic), said = c => C.providerFacts(c).map(x => x.provider + ":" + x.text), line = k => k + ":" + FACT[k];
  check("E110a the Anthropic API with every protection on: nothing is red for it, Next is open, and the agreement says nothing about what is kept",
    () => { const st = C.pageState(on, "grading", { created: true }), L = C.agreementLines(on); return on.privacy.level === "maximum" && st.next && !st.reds.length && ![...L.will, ...L.you].some(x => /retention|keeps? nothing|30 days/.test(x.text)); }, () => JSON.stringify(C.pageState(on, "grading", { created: true }).reds));
  const two = filled(); C.aiChange(two, "ai_reading_service", "anthropic"); C.aiChange(two, "ai_suggesting_service", "bedrock");
  const local = filled(); C.aiChange(local, "ai_reading_service", "ollama"); const noAI = filled(c => { anthropic(c); c.services.ai_grading = false; }), gs = filled(c => { anthropic(c); c.grading.grade_in = "gradescope"; });
  check("E110b one line, in the ruled words, for the provider chosen; both when the exam uses both; none with no AI-assisted grading in GradeLoop; a kind on this computer adds none",
    () => JSON.stringify(said(filled())) === JSON.stringify([line("bedrock")]) && JSON.stringify(said(on)) === JSON.stringify([line("anthropic")]) && JSON.stringify(said(two).sort()) === JSON.stringify([line("anthropic"), line("bedrock")])
      && JSON.stringify(said(local)) === JSON.stringify([line("bedrock")]) && !said(noAI).length && !said(gs).length, () => JSON.stringify([filled(), on, two, local, noAI, gs].map(said)));
  check("E110c no page or script refuses a provider, holds for a checklist, or offers a fifth protection", () => {
    const src = fs.readdirSync(ROOT).filter(x => /^(GradeLoop_.*\.html|gl_.*\.js|index\.html|help\.html)$/.test(x)).map(x => [x, read(x)]);
    return C.PROTECTIONS.length === 4 && src.every(([, t]) => !/REFUSE_ANTHROPIC|KEEP_NOTHING|keepNothing|bedrockPoint|allows only an AI|Tick the five points/.test(t)) && !/writeFile\([^;]*bedrock_checklist/.test(src.map(x => x[1]).join("\n")); });

  // ---------------------------------------------------------------- W30, the words for each case
  const f = (...found) => ({ local: { found } }), held = (a, o = {}) => ({ ...a, held: true, held_reason: (a.local.found || []).map(x => "the check on this computer saw " + x).join("; "), ...o });
  const out = a => ({ local: a.local, kept_out: true, kept_out_reason: "kept out by the instructor: " + a.held_reason, ...(a.reading ? { reading: a.reading } : {}) });
  const nm = held(f("a name")), id = held(f("a number shaped like a student ID")), em = held(f("an email address")), un = held(f("something it could not report (no usable reply)"));
  const marked = { local: { found: [] }, reading: "[NAME]", held: true, held_reason: "the reader marked a name, ID or email" }, own = { local: { found: [] }, kept_out: true, kept_out_reason: "kept out by the instructor before sending" };
  const markedNow = { ...marked, held_reason: "the AI marked a name, ID or email" };     // the words written from 1.4.1 on (RN2); the old ones above stay in exams under way
  const NOTE = "A name was found here; this answer was never sent.";
  check("W30a the note: the ruled words for a name never sent, held or kept out; it never says a name was found when none was, nor \"never sent\" of an answer that was",
    () => W.heldNote(nm) === NOTE && W.heldNote(out(nm)) === NOTE && W.heldNote(markedNow) === W.heldNote(marked) && /marked a name, ID or email/.test(W.heldNote(marked)) && [id, em, un, marked, own].every(a => W.heldNote(a) && !/^A name was found/.test(W.heldNote(a)))
    && !/never sent/.test(W.heldNote(marked)) && !/never sent/.test(W.heldNote({ ...nm, reading: "typed" })) && [id, em, un, own].every(a => /this answer was never sent\.$/.test(W.heldNote(a))), () => JSON.stringify([id, em, un, marked, own].map(W.heldNote)));
  const cleared = { local: nm.local, held_reason: nm.held_reason, cleared: true };
  check("W30b no note and no banner for an answer never held, or cleared as a false alarm; Where am I? still says one was cleared",
    () => W.heldNote({ local: { found: [] } }) === "" && W.heldNote(cleared) === "" && W.heldBand([cleared, { local: { found: [] } }, undefined]) === null && W.heldWords(4, [W.heldInfo(cleared)]) === "4 checked; 1 cleared by you");
  check("W30c every answer held back or kept out is one count, and none is called a name found (changed on purpose, 27 December 2026, N9)", () => W.heldWords(9, [nm, out(nm), out(nm), id].map(W.heldInfo)) === "9 checked; 4 held back", () => W.heldWords(9, [nm, out(nm), out(nm), id].map(W.heldInfo)));

  const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".wasm": "application/wasm", ".css": "text/css", ".json": "application/json", ".woff2": "font/woff2", ".md": "text/markdown", ".png": "image/png", ".pdf": "application/pdf", ".svg": "image/svg+xml" };
  const srv = http.createServer((req, res) => {
    let u = decodeURIComponent(req.url.split("?")[0]); if (u.endsWith("/")) u += "index.html";
    const file = path.join(ROOT, path.normalize(u));
    if (!["GET", "HEAD"].includes(req.method) || !file.startsWith(ROOT) || !fs.existsSync(file) || !fs.statSync(file).isFile()) { res.writeHead(404); return res.end(); }
    res.writeHead(200, { "content-type": types[path.extname(file)] || "application/octet-stream", "cache-control": "no-store" }); res.end(req.method === "HEAD" ? undefined : fs.readFileSync(file));
  });
  await new Promise(r => srv.listen(PORT, "127.0.0.1", r));
  const b = await chromium.launch();
  try {
    const p = await (await b.newContext({ viewport: { width: 1400, height: 900 } })).newPage(), errs = [], outside = []; p.on("pageerror", e => errs.push(e.message));
    const asked = [];
    await p.route(u => !u.href.startsWith(B) && !/^(blob|data):/.test(u.href), async r => {
      const u = r.request().url(), json = o => r.fulfill({ contentType: "application/json", body: JSON.stringify(o) });
      if (u === "http://127.0.0.1:11434/api/tags") return json({ models: [{ name: "qwen2.5vl:7b", digest: "5ced39dfa4bac325dc183dd1e4febaa1c46b3ea28bce48896c8e69c1e79611cc" }] });
      if (u === "http://127.0.0.1:11434/api/chat") { const box = await p.evaluate(() => document.getElementById("namesProgress").getAttribute("data-gl-checking")); asked.push(box);
        return json({ done_reason: "stop", message: { content: JSON.stringify({ handwriting: "working", names: box === "005/Q3" ? ["Invented Name"] : [], numbers: [], emails: [] }) } }); }
      outside.push(u); return r.abort(); });
    const until = async (fn, arg, ms = 60000) => { await p.waitForFunction(fn, arg, { timeout: ms }); await p.waitForTimeout(300); };
    const text = s => p.evaluate(s => { const e = document.querySelector(s); return e ? e.textContent.replace(/\s+/g, " ").trim() : null; }, s), hidden = s => p.evaluate(s => { const e = document.querySelector(s); return !e || e.classList.contains("hide"); }, s);

    // -------------------------------------------------------------- E110 on the page: a check-in signed under 1.4, its line about keeping nothing in it
    await p.goto(B + "GradeLoop_checkin.html" + V()); await p.waitForTimeout(500);
    const sig = { signed_by: "A. Tester99", signed_at: "2026-12-22T09:00:00-08:00" }, html = C.agreementHTML(on, sig).replace("</ul>", "<li>I will use AI-assisted grading only with a service set to keep nothing (Amazon Bedrock with retention set to none).</li></ul>");
    on.privacy.ai_keeps_nothing = true; on.agreement = { ...sig, sha256: await C.sha256(html) };
    await p.evaluate(async ([ck, html]) => {
      const o = await navigator.storage.getDirectory(), d = await o.getDirectoryHandle("e110_99", { create: true });
      for (const [n, t] of [["checkin.json", ck], ["agreement.html", html]]) { const w = await (await d.getFileHandle(n, { create: true })).createWritable(); await w.write(t); await w.close(); }
      for (const s of ["author", "scans", "classlist"]) await d.getDirectoryHandle(s, { create: true });
      await openExam({ h: d, name: "e110_99" });
    }, [JSON.stringify(on), html]);
    await p.evaluate(() => { fill(); go("grading"); }); await p.waitForTimeout(400);
    const facts = () => p.evaluate(() => [...document.querySelectorAll("#v-grading [data-provider-fact]")].filter(e => e.offsetParent !== null).map(e => e.dataset.providerFact + ":" + e.textContent)), next = () => p.evaluate(() => !document.querySelector("#v-grading [data-next]").disabled);
    const f1 = await facts(), n1 = await next(); await p.selectOption("#g_svc", "bedrock"); await p.waitForTimeout(300);
    const f2 = await facts(), n2 = await next(); await p.selectOption("#g_svc", "anthropic"); await p.waitForTimeout(300);
    check("E110d the grading page shows the line of the provider chosen, under the field, and it follows a change; Next is open with either",
      JSON.stringify(f1) === JSON.stringify([line("anthropic")]) && JSON.stringify(f2) === JSON.stringify([line("bedrock")]) && n1 && n2, JSON.stringify({ f1, f2, n1, n2 }));
    await p.evaluate(async () => { await drawAgreement(); go("agreement"); }); await p.waitForTimeout(300); await p.click("label:has(#agree)");
    const a1 = await p.evaluate(() => ({ sign: !document.getElementById("bSign").disabled, stale: document.getElementById("agStale").textContent }));
    if (a1.sign) { await p.click("#bSign"); await p.waitForTimeout(1500); }
    const signed = await p.evaluate(async () => { const c = JSON.parse(await (await (await dir.getFileHandle("checkin.json")).getFile()).text()); const names = []; for await (const n of dir.keys()) names.push(n); return { svc: c.grading.ai.service, kept: c.privacy.ai_keeps_nothing, cur: await GLC.agreementCurrent(GLC.load(c), GLC.sha256), old: names.some(n => /^agreement_2026-12-22/.test(n)) }; });
    check("E110e signed under 1.4, it asks once for a new signature and is signed with the Anthropic API; the old agreement and the stored value are kept",
      a1.sign && /^Your answers changed since you signed/.test(a1.stale) && signed.svc === "anthropic" && signed.kept === true && signed.cur && signed.old, JSON.stringify({ a1, signed }));

    // -------------------------------------------------------------- W24: a fresh copy of the demo
    const files = filesUnder(DEMO);
    check("W24a the demo ships with its five rubrics, the demo's own (demo/DEMO101_rubrics), approved once by the name in the demo's records",
      () => [0, 1, 2, 3, 4].every(i => { const r = JSON.parse(read(`demo/DEMO101_exam/grading/rubric/q0${i}.json`)), o = JSON.parse(read(`demo/DEMO101_rubrics/rubric/q0${i}.json`));
        return W.rubricReady(r) && r.approved_by === JSON.parse(read("demo/DEMO101_exam/exam/approval.json")).approved_by && JSON.stringify([r.items, r.answer, r.points, r.mode]) === JSON.stringify([o.items, o.answer, o.points, o.mode]); })
      && files.filter(x => x.startsWith("grading/")).length === 5 && JSON.parse(read("demo/DEMO101_exam/solutions_approval.json")).questions.length === 5);
    await p.goto(B + "index.html" + V());
    await p.evaluate(async files => { const top = await (await navigator.storage.getDirectory()).getDirectoryHandle("DEMO101_exam", { create: true });
      for (const f of files) { const parts = f.split("/"); let d = top; for (const q of parts.slice(0, -1)) d = await d.getDirectoryHandle(q, { create: true });
        const w = await (await d.getFileHandle(parts.at(-1), { create: true })).createWritable(); await w.write(await (await fetch("demo/DEMO101_exam/" + f)).arrayBuffer()); await w.close(); } }, files);
    const status = () => p.evaluate(async () => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle("DEMO101_exam"), S = await GLW.examStatus(d); return { items: Object.fromEntries(S.items.map(x => [x.id, { done: x.done, detail: x.detail, dtag: x.dtag }])), panel: GLW.renderStatus(S, null, true).replace(/<[^>]*>/g, " ") }; });
    const open = async (page, q = "") => { await p.goto(B + page + V() + q); await p.waitForTimeout(600); if (await p.$("#grader")) await p.fill("#grader", "A. Tester99");
      await p.evaluate(async page => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle("DEMO101_exam"); window.showDirectoryPicker = async () => d; if (typeof openFolder === "function") await openFolder(d, "exam"); }, page);
      await until(() => !document.body.hasAttribute("data-gl-busy"), null, 120000); await p.waitForTimeout(500); };
    // its board, which hands the demo exam to the step pages, then Sort and match
    await p.goto(B + "GradeLoop_checkin.html" + V()); await p.waitForTimeout(500);
    await p.evaluate(async () => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle("DEMO101_exam"); await openLegacy({ h: d, name: d.name }); });
    await p.goto(B + "GradeLoop_scan_in.html" + V()); await p.waitForTimeout(800);
    await p.click("#wsBar [data-open]"); await until(() => document.querySelector("#lmsInBox .glt-go") && document.querySelector("#lmsInBox .glt-go").getAttribute("aria-disabled") !== "true", null, 180000);
    await p.click("#lmsInBox .glt-go"); await until(() => /Written/.test(document.querySelector("#lmsInBox .glt-out").textContent), null, 120000); await p.waitForTimeout(1500); await p.click("#start");
    await p.waitForSelector("#v3:not(.hide), #v4:not(.hide)", { timeout: 600000 }); await p.waitForTimeout(800);
    if (await p.$("#voidAll")) await p.click("#voidAll"); if (await p.$('[data-k="009"][data-d="keep"]')) await p.click('[data-k="009"][data-d="keep"]');
    await p.waitForSelector("#review"); await p.click("#confirmCalls"); await p.waitForSelector("#v4:not(.hide)", { timeout: 300000 });
    const s1 = await status();
    check("W24b sorted, but where to grade not yet chosen: Sort and match is not done, though the rubrics are already in the grading folder", !s1.items.scan.done && /at the end of Sort and match, choose/.test(s1.items.scan.detail), JSON.stringify(s1.items.scan));
    await p.click("#routeGL"); await p.click("#mkGrading"); await until(() => /grading folder is ready/.test(document.getElementById("nextBox").textContent), null, 180000);
    const s2 = await status(); check("W24c Sort and match keeps the five rubrics: all approved, before Check for names", s2.items.scan.done && s2.items.rubric.done && s2.items.rubric.detail === "all 5 approved", JSON.stringify(s2.items.rubric));
    await open("GradeLoop_grade.html"); check("W30d before Check for names, Grade says that the answers are not checked yet", /^This page may hold names\s*Answers are not checked for names yet\.$/.test(await text(".gldata")), await text(".gldata"));

    // Check for names: the planted name is held, then kept out
    await p.goto(B + "GradeLoop_names.html" + V()); await p.waitForTimeout(600); await p.evaluate(async () => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle("DEMO101_exam"); await openFolder(d, "exam"); });
    await until(() => !document.getElementById("vBlank").classList.contains("hide") && /look/.test(document.getElementById("blankHead").textContent), null, 120000); await p.click("#blankGo");
    await until(() => /^Checked \d+ of \d+ answers/.test(document.getElementById("localMsg").textContent), null, 300000);
    const n = asked.length, h1 = await status(), rows = await p.$$eval("[data-clear]", x => x.length);
    check("W30e held: Where am I? says so and never \"no names found\"", asked.includes("005/Q3") && rows === 1 && h1.items.names.detail === `${n} checked; 1 held back` && !/no names found/.test(h1.panel), JSON.stringify(h1.items.names));
    { const s = await p.$eval("[data-gl-held]", e => [e.dataset.glHeld, e.querySelector("[data-out]").className, e.querySelector("[data-out]").textContent]); check("W30e2 it starts as kept out, in green, with nothing to press (E162)", JSON.stringify(s) === JSON.stringify(["out", "small isdone", "Kept out"]), JSON.stringify(s)); } await p.waitForTimeout(300);
    const h2 = await status();
    check("W30f kept out: Where am I? says \"checked; 1 held back\", never \"no names found\", and Check for names' own banner no longer does",
      h2.items.names.done && h2.items.names.detail === `${n} checked; 1 held back` && !/no names found/.test(h2.panel) && (await text(".gldata-t")) === "This page may hold names", JSON.stringify([h2.items.names, await text(".gldata")]));
    const nx = { red: await text("#stepNext"), second: await text("#toGradeNoAI") }; if (await p.$("#toGradeNoAI")) { await p.click("#toGradeNoAI"); await p.waitForURL(/GradeLoop_grade\.html/); }
    check("W24d Check for names, finished: \"Go straight to Grade (no AI)\" beside the red Continue, and it opens Grade", nx.red === "Continue: AI assistance" && nx.second === "Go straight to Grade (no AI)", JSON.stringify(nx));

    // AI assistance: Suggest available, the way past it, its banner
    await open("GradeLoop_reader.html"); await p.fill("#key", "INVENTED-NOT-A-KEY-0000"); await p.fill("#model", "claude-invented-1"); for (const c of await p.$$("[data-q]")) await c.check(); await p.waitForTimeout(300);
    const r1 = { needs: await hidden("#suggestNeeds"), grey: await p.getAttribute("#goSuggest", "aria-disabled"), band: await text(".gldata-t"), red: await text("#stepNext"), second: await text("#toGradeNoAI") };
    check("W24e the fresh demo reaches AI assistance with Suggest available and no sentence about rubrics; its one way on is the red Continue: Grade, with no second button to the same page (W24f)", r1.needs && r1.grey !== "true" && r1.red === "Continue: Grade" && r1.second === null && r1.band === "This page may hold names", JSON.stringify(r1));

    // Grade: the banner and the note
    await open("GradeLoop_grade.html"); const band = await text(".gldata");
    const kept = await p.evaluate(async () => { const d = await (await navigator.storage.getDirectory()).getDirectoryHandle("DEMO101_exam"); return { plan: (await GLW.whoGrades(d)).saved, red: document.getElementById("planNext").textContent }; });
    check("E106 who grades, saved before the exam, is still there after Sort and match made the grading folder; Grade does not ask", kept.plan && !/Choose who grades/.test(kept.red), JSON.stringify(kept));
    const sam = await p.$$eval("#plan tr", rs => rs.slice(1).map(r => [r.cells[0].textContent.split(" ")[0], r.cells[2].textContent.trim(), (r.cells[3].querySelector("[data-mk]") || {}).textContent || ""].join("|")));
    check("D1 the fresh demo comes with who grades saved: Sam in Question 4's row, with Make Sam's package; you in the others", sam.join(" ") === "Q1|You| 2(a)|You| 2(b)|You| Q3|You| Q4|Sam|Make Sam's package" && !/disabled/.test(await p.getAttribute('[data-mk="Sam"]', "class") || ""), sam.join(" "));
    const vl = await p.textContent("#viewLine"), ch = await p.$$eval("#plan .linkish", bs => bs.map(b => b.textContent + "|" + b.getAttribute("aria-label")));
    check("W12 with no reading and no suggestion made, the page says that Sam sees the handwriting only; a rubric is changed by a small Change, which names its question to a screen reader", vl.startsWith("Sam's package shows the handwriting. No typed reading or suggestions were made, so Sam sees the handwriting only.Set at the intake on ") && ch.length === 5 && ch[0] === "Change|Change the rubric for Q1", vl + " " + ch.join());
    await p.click("#toGrade"); await p.waitForSelector('[data-take="3"]'); await p.click('[data-take="3"]'); await until(() => document.querySelectorAll("#grid .card").length === 10, null, 120000);
    const notes = await p.$$eval("[data-held-note]", x => x.map(e => [e.dataset.heldNote, e.textContent.trim(), !!e.closest(".card").querySelector('img[data-ex="' + e.dataset.heldNote + '"]')]));
    check("W30g Grade, with booklet 005's name kept out: the banner and its line, and the note on that answer alone",
      band === "This page may hold namesa student wrote a name inside an answer; that answer was never sent" && JSON.stringify(notes) === JSON.stringify([["005", NOTE, true]]), JSON.stringify({ band, notes }));
    await p.click("#handBack"); await p.waitForTimeout(800);

    // an exam with a rubric not approved: the sentence, and Read unaffected
    await p.evaluate(async () => { const d = await (await (await (await navigator.storage.getDirectory()).getDirectoryHandle("DEMO101_exam")).getDirectoryHandle("grading")).getDirectoryHandle("rubric"), h = await d.getFileHandle("q01.json"), r = JSON.parse(await (await h.getFile()).text());
      r.status = "draft"; delete r.approved_by; delete r.approved_at; const w = await h.createWritable(); await w.write(JSON.stringify(r)); await w.close(); });
    await open("GradeLoop_reader.html"); await p.fill("#key", "INVENTED-NOT-A-KEY-0000"); await p.fill("#model", "claude-invented-1"); for (const c of await p.$$("[data-q]")) await c.check(); await p.waitForTimeout(300);
    const r2 = await p.evaluate(() => { const e = document.getElementById("suggestNeeds") || Object.assign(document.createElement("p"), { className: "hide", innerHTML: "<a></a>" }), s = document.getElementById("goSuggest"); return { shown: !e.classList.contains("hide"), text: e.textContent.replace(/\s+/g, " ").trim(), link: e.querySelector("a").getAttribute("href"), above: !!(e.compareDocumentPosition(s) & Node.DOCUMENT_POSITION_FOLLOWING), read: document.getElementById("goRead").getAttribute("aria-disabled"), suggest: s.getAttribute("aria-disabled") }; });
    check("W24f one rubric not approved: the sentence above Suggest, with its link to Grade; Suggest waits, Read does not", r2.shown && r2.text.startsWith(NEEDS) && r2.link === "GradeLoop_grade.html" && r2.above && r2.read !== "true" && r2.suggest === "true", JSON.stringify(r2));
    check("no page errors, and no request outside this computer", !errs.length && !outside.length, JSON.stringify([errs, outside]));
  } catch (e) { check("the run", false, e && e.stack); }
  finally { await b.close(); srv.close(); }
  const bad = results.filter(x => !x).length; console.log(bad ? `FAIL: ${bad} of ${results.length}` : `PASS: ${results.length} checks`); process.exit(bad ? 1 : 0);
})();
