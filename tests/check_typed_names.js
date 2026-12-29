// Typed work: the check for names cannot be switched off, and each typed answer is also compared with the class list
// (E155, 26 December 2026; order 1205, G19 and G20), and held for a label that points to a person (E156; order 1842, G22). Steps: Check for names, AI assistance, Where am I?
//   node tests/check_typed_names.js       (Playwright, one worker; GL_CHROME=<path> runs it with that Chrome)
// The homework, the class list (IDs start with 99) and the answers are invented. The local model and the AI provider are
// stand-ins: every request is recorded, none leaves this computer, and the key is "INVENTED-NOT-A-KEY-0000". Serves this
// folder on http://127.0.0.1:8833, GET only. Ends with PASS or FAIL.
"use strict";
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http"), GLN = require("../gl_class_match.js");
const PLAIN0 = "The gain is -200, so the output is inverted.";
const ROOT = path.resolve(__dirname, ".."), PORT = 8833, B = `http://127.0.0.1:${PORT}/`, HW = "tn99_homework", EX = "tn99_exam", J = JSON.stringify;
const DIGEST = "5ced39dfa4bac325dc183dd1e4febaa1c46b3ea28bce48896c8e69c1e79611cc", MATCH = "matches the class list";
let ok = 0, n = 0;
const check = (t, c, d) => { n++; if (c) ok++; console.log((c ? "PASS  " : "FAIL  ") + t + (c || !d ? "" : "  (" + d + ")")); };

// ---------------------------------------------------------------- the comparison alone
const LIST = 'student_id,name,section\n990000001,"O\'Testfam, Priyanka Anne",A\n990000002,"M\u00fcller-Testova, Will",A\n990000003,"Do, An",A\n990000004,"\u6d4b\u8bd5, \u5c0f\u660e",A\n990000005,"Birch-Holt, Jos\u00e9",A\n';
{ const L = GLN.parse(LIST), run = (S, want) => S.filter(t => GLN.matches(t, L) !== want);
  const yes = ["thanks to priyanka", "PRIYANKA helped", "O'Testfam did this", "o\u2019testfam", "Priyanka Anne O'Testfam", "PriyankaAnne", "priyankaotestfam", "Will helped me", "An Do", "muller", "Testova", "\u5c0f\u660e", "990000001", "my ID: 990-000-002", "99 0000 003", "priyanka_o", "jose", "Jos\u00e9", "Holt", "birch and I"];
  const no = ["the current will do", "an ohm is a unit", "$\\min(x) + \\sin(x)$", "V = IR = 5 V", "9900 and 0001", "", "the gain is -200"];
  const y = run(yes, true), z = run(no, false);
  check(`M1 a first name, a last name, a full name or an ID on the list is found: any case, accents aside, run together, or with dashes and spaces (${yes.length} samples)`, !y.length, J(y));
  check(`M2 ordinary words and mathematics are not: "will", "an" and "do" are names only with a capital letter (GLN.COMMON in gl_class_match.js, the published list; ${no.length} samples)`, !z.length, J(z));
  const own = ["priyanka", "Priyanka", "PRIYANKA", "Holt", "holt", "O'Testfam", "o\u2019testfam", "M\u00fcller", "jose", "Will", "WILL", "Birch-Holt", "PriyankaAnne", "Do"].flatMap(w => ["'", "\u2019", "\u2018"].map(q => `the figure is ${w}${q}s work`)).concat(["PRIYANKA'S PLOT", "priyanka\u2019s.", "(Holt's)"]), w2 = run(own, true);
  const not = run(["the function's value", "it's a stage", "Kirchhoff's law", "the willow's leaf", "the stage's gain", "holtz's coil", "let's see", "the will's text", "the will\u2019s text", "do's and don'ts", "an's"], false);
  check(`M4 a first or last name followed by 's, with a straight or a curly apostrophe, is found in any case; a common word or a two-letter name needs its capital here too (${own.length} samples); other words with 's are not`, !w2.length && !not.length, J([w2, not]));
  check(`M2b the published list of common words (${GLN.COMMON.size}) is used as it is written: each word counts with a capital letter and not without`, [...GLN.COMMON].every(w => { const l = GLN.parse(`student_id,name\n990000001,"Zzztest, ${w}"`), W = w[0].toUpperCase() + w.slice(1); return w.length > 1 && !GLN.matches(`x ${w} y`, l) && GLN.matches(`x ${W} y`, l); }));
  check("M3 a list that is empty, has no people, lacks a column, has a person with no name or is cut short is not usable", ["", "\n", "student_id,name\n", "id,who\n990000001,A", "student_id,name\n990000001,", 'student_id,name\n990000001,"Testfam, A'].every(t => GLN.parse(t) === null)); }

// ---------------------------------------------------------------- the labels alone (G22)
{ const ORDER = ["Name", "Partner", "Partners", "Student ID", "SID", "ID number", "Email", "E-mail", "Worked with", "Group members", "Teammate", "Lab partner"];
  const S = GLN.LABELS.flatMap(l => [l, l + ":", l.toLowerCase(), l.toUpperCase() + ":", l + " bobbo", l + ": bobbo", l + " Bobbo", `We finished. ${l} Bobbo`, `The gain is -200.\n${l}: bobbo`, `The gain is -200.\n${l} bobbo`, `The gain is -200. ${l}: bobbo`]), miss = S.filter(t => !GLN.labels(t));
  check(`G1 the published labels are the twelve ruled; each is found alone and with a nickname after it, in any case, with and without the colon, at the start of a line and after a space (${S.length} samples)`, J(GLN.LABELS) === J(ORDER) && !miss.length, J(miss));
  const more = ["my name is bobbo", "reach me at bobbo@example.com", "Email - bobbo"], lost = more.filter(t => !GLN.labels(t)); check("G1b so are my name, an email address itself, and a dash after the label", !lost.length, J(lost));
  const no = ["the name of the function", "The name of the function is gain.", "an ID of 5", "an inside diameter ID of 5 mm", "the function name f is short", "the variable name Vout is used", "Name three laws.", "Name the three laws.", "filename: x", "a side of 5 mm", 'name = "x"', "the email server is slow", "we worked with matrices", "a function that sends an email", "all group members of the ring", "the drain current I_D = 5 mA", PLAIN0], wrong = no.filter(t => GLN.labels(t));
  check(`G2 the same words used as ordinary words are not labels (${no.length} samples)`, !wrong.length, J(wrong)); }

const png = b => fs.readFileSync(path.join(ROOT, "tests", "check_for_names", "set2", b + ".png")).toString("base64"), PIC = png("B06");
const CLASS = 'student_id,name,section\n990000001,"Testfam1, Testgiv1",A\n990000002,"Testfam2, Testgiv2",A\n990000003,"Testfam3, Testgiv3",A\n', PLAIN = PLAIN0;
const TEXT = { 1: "It was testgiv2 and I together.", 2: "As Testfam3 said, the gain is -200.", 3: "Testgiv1 Testfam1 and I found -200.", 4: "990 000 002 is my number.", 5: "Outsider99 helped me.", 6: PLAIN };
(async () => {
  const types = { ".html": "text/html", ".js": "text/javascript", ".mjs": "text/javascript", ".css": "text/css", ".json": "application/json", ".woff2": "font/woff2", ".md": "text/markdown", ".svg": "image/svg+xml", ".wasm": "application/wasm" };
  const srv = http.createServer((q, r) => { const f = path.join(ROOT, path.normalize(decodeURIComponent(q.url.split("?")[0]))); if (q.method !== "GET" || !f.startsWith(ROOT) || !fs.existsSync(f) || !fs.statSync(f).isFile()) { r.writeHead(404); return r.end(); }
    r.writeHead(200, { "content-type": types[path.extname(f)] || "application/octet-stream", "cache-control": "no-store" }); r.end(fs.readFileSync(f)); });
  await new Promise(r => srv.listen(PORT, "127.0.0.1", r));
  const b = await chromium.launch(process.env.GL_CHROME ? { executablePath: process.env.GL_CHROME, args: ["--no-sandbox"] } : {}), errs = [], local = [], online = [], other = [];
  try {
    const p = await (await b.newContext({ viewport: { width: 1280, height: 900 } })).newPage(); p.on("pageerror", e => errs.push(e.message)); p.setDefaultTimeout(15000);
    let model = () => [];      // the names the stand-in for the local model reports, by box
    await p.route(u => !u.href.startsWith(B) && !/^(blob|data):/.test(u.href), async r => { const u = r.request().url(), body = r.request().postData() || "", json = (o, headers) => r.fulfill({ contentType: "application/json", headers, body: J(o) });
      if (u.startsWith("http://127.0.0.1:11434/api/tags")) return json({ models: [{ name: "qwen2.5vl:7b", digest: DIGEST }] });
      if (u.startsWith("http://127.0.0.1:11434/api/chat")) { const box = await p.evaluate(() => document.getElementById("namesProgress").getAttribute("data-gl-checking")); local.push({ box, body }); return json({ done_reason: "stop", message: { content: J({ handwriting: "x", names: model(box), numbers: [], emails: [] }) } }); }
      const cors = { "access-control-allow-origin": "*", "access-control-allow-headers": "*", "access-control-allow-methods": "GET, POST" };
      if (r.request().method() === "OPTIONS") return r.fulfill({ status: 204, headers: { ...cors, "access-control-allow-headers": "content-type, x-api-key, anthropic-version, anthropic-dangerous-direct-browser-access" } });
      if (u.startsWith("https://api.anthropic.com/v1/messages")) { online.push(body); return json({ content: [{ type: "text", text: "invented reading\n@@FLAGS none\n@@END" }], usage: { input_tokens: 9, output_tokens: 9 }, stop_reason: "end_turn" }, cors); }
      other.push(u); return r.abort(); });
    const until = async (fn, a, ms = 30000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(fn, a)) return true; await p.waitForTimeout(100); } return false; };
    const put = (dir, f, t) => p.evaluate(async ([dir, f, t]) => { let d = await (await navigator.storage.getDirectory()).getDirectoryHandle(dir, { create: true }); const s = f.split("/"); for (const q of s.slice(0, -1)) d = await d.getDirectoryHandle(q, { create: true });
      const data = t.png ? Uint8Array.from(atob(t.png), c => c.charCodeAt(0)) : t.text; const w = await (await d.getFileHandle(s.at(-1), { create: true })).createWritable(); await w.write(data); await w.close(); }, [dir, f, typeof t === "string" ? { text: t } : t]);
    const read = (dir, f) => p.evaluate(async ([dir, f]) => { try { let d = await (await navigator.storage.getDirectory()).getDirectoryHandle(dir); const s = f.split("/"); for (const q of s.slice(0, -1)) d = await d.getDirectoryHandle(q); return JSON.parse(await (await (await d.getFileHandle(s.at(-1))).getFile()).text()); } catch (e) { return null; } }, [dir, f]);
    const drop = (dir, f) => p.evaluate(async ([dir, f]) => { try { let d = await (await navigator.storage.getDirectory()).getDirectoryHandle(dir); const s = f.split("/"); for (const q of s.slice(0, -1)) d = await d.getDirectoryHandle(q); await d.removeEntry(s.at(-1), { recursive: true }); } catch (e) { /* not there */ } }, [dir, f]);
    const open = async (page, dir = HW, kind = "exam") => { await p.goto(B + page + "?noauto=1&k=" + Math.random()); await p.waitForTimeout(500); await p.evaluate(async ([dir, kind]) => { let h = await (await navigator.storage.getDirectory()).getDirectoryHandle(dir); if (kind === "grading") h = await h.getDirectoryHandle("grading"); await openFolder(h, kind); }, [dir, kind]); await until(() => !document.body.hasAttribute("data-gl-busy")); await p.waitForTimeout(200); };
    const run = async (again = false) => { await p.evaluate(a => { document.getElementById("localMsg").textContent = ""; document.getElementById(a ? "checkAgain" : "goLocal").click(); }, again); await until(() => { const e = document.getElementById("localMsg"); return /^Checked|^Every answer has/.test(e.textContent) || (e.className === "err" && e.textContent); }); await p.waitForTimeout(200); return p.textContent("#localMsg"); };
    const answers = async () => (await read(HW, "grading/ai/q00.json") || { answers: {} }).answers, heldNow = async () => Object.entries(await answers()).filter(([, a]) => a.held).map(([k]) => k).join();
    // A typed answer goes out only with Suggest (E47 (4), 1.5.2), which asks about each twice; the exam's handwritten ones with Read. As a person presses it: what the page said, and how many requests went out
    const tryRead = async dir => { await open("GradeLoop_reader.html", dir); await until(() => document.querySelectorAll("[data-q]").length > 0); const was = online.length; await p.fill("#key", "INVENTED-NOT-A-KEY-0000"); await p.evaluate(() => document.querySelectorAll("[data-q]").forEach(x => { x.checked = true; x.dispatchEvent(new Event("change", { bubbles: true })); }));
      await p.evaluate(go => { document.getElementById("again").checked = true; document.getElementById(go).click(); }, dir === HW ? "goSuggest" : "goRead"); await p.waitForTimeout(500); const said = (await p.textContent("#err2")).trim(), third = await p.isVisible("#v3");
      if (third) { await p.evaluate(() => { document.getElementById("cOk").checked = true; document.getElementById("cOk").dispatchEvent(new Event("change", { bubbles: true })); document.getElementById("lookBox").open = true; }); await p.waitForTimeout(1500); await p.evaluate(() => document.getElementById("send").click()); await p.waitForTimeout(2500); }
      return { said, sent: (online.length - was) / (dir === HW ? 2 : 1) }; };

    // ---------------------------------------------------------------- the two folders
    await p.goto(B + "GradeLoop_names.html?noauto=1"); await p.waitForTimeout(600);
    for (const [dir, kind] of [[HW, "homework"], [EX, "exam"]]) {
      const ck = await p.evaluate(([dir, kind]) => { const c = GLC.blank(); c.persona.name = "A. Tester99"; Object.assign(c.exam, { source: "prepared_folder", kind, course: "DEMO 101", title: "Work", term: "Winter 2027", folder_name: dir }); c.services.ai_grading = true;
        const K = { on: true, service: "anthropic", region: null, model: "claude-invented-1" }; c.grading.ai = { service: "anthropic", region: "", model: K.model }; c.grading.ai_use = { scope: "all", reading: { ...K }, categorizing: { ...K }, suggesting: { ...K } }; GLC.settle(c); GLC.aiSettle(c);
        if (kind === "homework") { c.privacy.level = "custom"; c.privacy.names_check = false; } return JSON.stringify(c); }, [dir, kind]);      // the homework's protection off, as a hand edit leaves it
      await put(dir, "checkin.json", ck); await put(dir, "classlist/classlist.csv", CLASS);
      await put(dir, "grading/exam/exam.json", J({ code: "TN99", course: "DEMO 101", kind, pages: 1, identity: [], crops: "crops", boxes: [{ name: "1(a)", points: 10, page: 1, rect_mm: [15, 20, 200, 180], region_id: "q00", unit_id: "q00", people_only: false, ...(kind === "homework" ? { answer_type: "typed" } : {}) }] }));
      for (const k of Object.keys(TEXT)) { await put(dir, `grading/crops/${k}/q00.png`, { png: PIC }); if (kind === "homework") await put(dir, `submissions/typed/${k}.json`, J({ gradeloop_answers: 1, number: k, text: { q00: TEXT[k] } })); }
      if (kind === "homework") await put(dir, "grading/rubric/q00.json", J({ question: "1(a)", points: 10, mode: "add", answer: "invented", status: "approved", approved_by: "A. Tester99", approved_at: "2026-12-26T08:00:00Z", items: [{ id: "i1", text: "invented item", pts: 10 }, { id: "none", text: "Nothing worth credit", pts: 0 }] }));
      await put(dir, "grading/ai/name_check.json", J({ required: false, changed_at: "2026-12-26T09:00:00Z", history: [] })); await put(dir, "grading/ai/blank.json", J({ boxes: [], confirmed: { by: "A. Tester99", at: "2026-12-26T09:00:00Z", choice: "looked", unmarked: [] } }));
    }

    // ---------------------------------------------------------------- G19: no switch, and one found off opens nothing
    await open("GradeLoop_names.html"); const sw = () => p.evaluate(() => ({ seen: document.getElementById("gateTog").offsetParent !== null || document.getElementById("gateConfirm").offsetParent !== null, on: document.getElementById("gate").checked, text: document.getElementById("gateText").textContent, band: (document.body.innerText.match(/.{0,60}\b(is|was) (switched|turned) off.{0,30}/) || [false])[0] }));
    const s1 = await sw(); check("L1 a homework: Check for names shows no switch and no way to confirm Off, with name_check.json and the check-in both edited to off", !s1.seen && s1.on && /cannot be switched off/.test(s1.text) && !s1.band, J(s1));
    await p.evaluate(() => { const g = document.getElementById("gate"); g.checked = false; g.dispatchEvent(new Event("change")); }); await p.waitForTimeout(300);
    check("L2 the hidden switch, set off from outside, turns itself back on and writes nothing", (await sw()).on && (await read(HW, "grading/ai/name_check.json")).changed_at === "2026-12-26T09:00:00Z");
    const r0 = await tryRead(HW); check("L3 AI assistance refuses the six typed answers, none checked, and no request leaves", r0.sent === 0 && /6 typed answers have not been checked/.test(r0.said) && !/switch the check off/.test(r0.said) && !(await p.evaluate(() => document.getElementById("nameBox").textContent)).includes("switched off"), J(r0));
    const S = await p.evaluate(async d => { const h = await (await navigator.storage.getDirectory()).getDirectoryHandle(d), s = await GLW.examStatus(h), i = s.items.find(x => x.id === "names"); return { path: s.path, done: i && i.done, detail: i && i.detail }; }, HW);
    check("L4 Where am I? keeps the step on the path, not done, and does not say it is off", S.path.includes("names") && S.done === false && !/off/.test(S.detail), J(S));

    // the record of use, made on its own page (E121)
    const record = async dir => { await open("GradeLoop_reader.html", dir); await p.evaluate(() => { window.open = () => null; document.querySelector('[data-glr="make"]').click(); }); await until(() => /^Written/.test(document.querySelector('[data-glr="msg"]').textContent));
      return p.evaluate(async d => { const t = await (await (await (await (await navigator.storage.getDirectory()).getDirectoryHandle(d)).getFileHandle("record_of_use.html")).getFile()).text(), x = new DOMParser().parseFromString(t, "text/html"), row = n => { const td = [...x.querySelectorAll("td")].find(e => e.textContent === n); return td ? td.nextElementSibling.innerHTML : ""; }; return [row("Privacy level"), row("Protections off")]; }, dir); };
    const KEPT = l => `None. Every protection is on.<br>The check-in's file had these switched off; GradeLoop kept them on: ${l}.`, rh = await record(HW);
    check("U1 the record of use of a homework whose check-in has the check off: every protection is on, and a second line says what the file had", J(rh) === J(["maximum", KEPT("Look for names in answers")]), J(rh));
    const ek = await read(EX, "checkin.json"); await put(EX, "checkin.json", J({ ...ek, privacy: { ...ek.privacy, level: "maximum", keep_scans: false } })); const re = await record(EX); await put(EX, "checkin.json", J({ ...ek, privacy: { ...ek.privacy, level: "custom", keep_scans: false } })); const rc = await record(EX); await put(EX, "checkin.json", J(ek)); const rn = await record(EX);
    check("U2 an exam: Maximum with one protection off has all four on, and says what the file had (E121); Custom lists it as off, and nothing more; none off, nothing more", J([re, rc, rn]) === J([["maximum", KEPT("Keep full scans safe for grade challenges")], ["custom", "Keep full scans safe for grade challenges"], ["maximum", "None. Every protection is on."]]), J([re, rc, rn]));

    // the check-in
    await p.goto(B + "GradeLoop_checkin.html?noauto=1"); await p.waitForTimeout(600); await p.evaluate(async d => { await openExam({ h: await (await navigator.storage.getDirectory()).getDirectoryHandle(d), name: d }); go("privacy"); }, HW); await p.waitForTimeout(300);
    const c1 = await p.evaluate(() => ({ sw: !!document.getElementById("pr_names_check"), line: (document.getElementById("namesLocked") || {}).textContent, on: C.privacy.names_check, saved: JSON.parse(GLC.serialize(C)).privacy.names_check, others: document.querySelectorAll("#protSwitches input").length }));
    check("L5 the check-in of a homework has no switch for it, and reads and saves it as on whatever the file says; the switches a homework may use stay", !c1.sw && /always on/.test(c1.line || "") && c1.on && c1.saved && c1.others === 2, J(c1));
    const c2 = await p.evaluate(() => { startNew(); C.persona.name = "A. Tester99"; go("privacy"); document.getElementById("pr_names_check").click(); const off = C.privacy.names_check; go("exam"); const s = (i, v) => { const e = document.getElementById(i); e.value = v; e.dispatchEvent(new Event("input", { bubbles: true })); }; s("e_source", "prepared_folder"); s("e_kind", "exam"); const exam = C.privacy.names_check, seen = () => document.getElementById("namesAlways").offsetParent !== null, quiet = !seen(); s("e_kind", "homework"); return { off, exam, hw: C.privacy.names_check, quiet, says: seen(), sw: !!document.getElementById("pr_names_check") }; });
    check("L6 switched off before the work is said to be a homework: on again as soon as it is, and the page says so; an exam keeps its choice", c2.quiet && c2.says && c2.off === false && c2.exam === false && c2.hw === true && !c2.sw, J(c2));

    // ---------------------------------------------------------------- G20: no usable list, or no text: nothing is checked
    for (const [what, f] of [["missing", () => drop(HW, "classlist/classlist.csv")], ["empty", () => put(HW, "classlist/classlist.csv", "")], ["with no person on it", () => put(HW, "classlist/classlist.csv", "student_id,name\n")], ["cut short", () => put(HW, "classlist/classlist.csv", CLASS.slice(0, 40))]]) {
      await f(); local.length = 0; await open("GradeLoop_names.html"); const m = await run(), r = await tryRead(HW);
      check(`C1 the class list ${what}: Check for names says so and checks nothing; AI assistance sends nothing`, /class list is missing, empty or cannot be read/.test(m) && !local.length && !Object.values(await answers()).some(a => a.local) && r.sent === 0, J({ m, l: local.length, r })); }
    await put(HW, "classlist/classlist.csv", CLASS); await drop(HW, "submissions/typed/6.json"); await open("GradeLoop_names.html"); const m6 = await run();
    check("C2 the typed text of an answer missing: it says what to do and checks nothing", /typed text of some answers is not here/.test(m6) && !local.length, m6); await put(HW, "submissions/typed/6.json", J({ text: { q00: TEXT[6] } }));
    await open("GradeLoop_names.html", HW, "grading"); const mg = await run(); check("C3 the grading folder opened alone: the assessment folder is asked for, and nothing is checked", /Open the assessment folder/.test(mg) && !local.length, mg);

    // ---------------------------------------------------------------- G20: a match with either is held
    await open("GradeLoop_names.html"); model = box => box === "5/1(a)" ? ["Outsider99"] : []; const said = await run(), A = await answers();
    check("C4 the local model saw nothing in 1 to 4: a first name, a last name, a full name and an ID from the class list are each held by the comparison alone", ["1", "2", "3", "4"].every(k => A[k].held && J(A[k].local.found) === J([MATCH]) && A[k].held_reason === MATCH), J(A));
    check("C5 a name that is not on the list is held by the local model, and a plain answer by neither", A[5].held && J(A[5].local.found) === J(["a name"]) && !A[6].held && J(A[6].local.found) === "[]" && await heldNow() === "1,2,3,4,5" && /5 held back/.test(said), said);
    const kept = J(await read(HW, "grading/ai/q00.json")) + J(await read(HW, "grading/ai/name_check.json")) + await p.evaluate(() => document.body.innerText);
    check("C6 neither the files kept nor the page name anyone from the class list", !/Testfam|Testgiv|99000000/i.test(kept));
    check("C7 the local model was asked once for each answer, and no name or ID from the class list is in the requests", local.length === 6 && !local.some(x => /Testfam|Testgiv|99000000/i.test(x.body)));
    const r1 = await tryRead(HW); check("C8 AI assistance sends the one plain answer; no name or ID from the class list is in the request", r1.sent === 1 && !/Testfam|Testgiv|99000000/i.test(online.join()), J(r1));

    // ---------------------------------------------------------------- the class list changes after the check
    await put(HW, "classlist/classlist.csv", CLASS + '990000009,"Inverted, Zed",A\n'); local.length = 0; await open("GradeLoop_names.html");
    check("C9 a student added later: opened again, every answer is compared with the new list without the local model, and a new match is held", await heldNow() === "1,2,3,4,5,6" && !local.length, await heldNow());
    await p.click('[data-clear="0|6"]'); await p.waitForTimeout(300); await open("GradeLoop_names.html"); check("C10 an answer a person cleared stays cleared", (await answers())[6].cleared === true && !(await answers())[6].held);
    await p.evaluate(async d => { const h = await (await (await (await navigator.storage.getDirectory()).getDirectoryHandle(d)).getDirectoryHandle("grading")).getDirectoryHandle("ai"), f = await h.getFileHandle("q00.json"), j = JSON.parse(await (await f.getFile()).text()); j.answers = { 6: { local: { model: "qwen2.5vl:7b", at: "2026-12-20T09:00:00Z", found: [] } } }; const w = await f.createWritable(); await w.write(JSON.stringify(j)); await w.close(); }, HW);
    const r2 = await tryRead(HW); check("C11 an answer checked by the local model but never compared with the class list is not sent", r2.sent === 0 && /6 typed answers have not been checked/.test(r2.said), J(r2));

    // ---------------------------------------------------------------- G22: a label is held, with a name beside it or not
    const LAB = { 1: "The gain is -200.\nPartner:", 2: "worked with bobbo on this", 3: "Name bobbo\nThe gain is -200.", 4: "Student ID", 5: "The name of the function is gain, an ID of 5.", 6: "e-mail: bobbo" };
    for (const [k, t] of Object.entries(LAB)) await put(HW, `submissions/typed/${k}.json`, J({ text: { q00: t } })); await put(HW, "classlist/classlist.csv", CLASS); await drop(HW, "grading/ai/q00.json");
    local.length = 0; online.length = 0; model = () => []; await open("GradeLoop_names.html"); await run(); const G = await answers(), shown = await p.evaluate(() => document.body.innerText);
    check("G3 the local model saw nothing: the five answers with a label are held, each with the ruled reason, and the ordinary use of name and ID is not", await heldNow() === "1,2,3,4,6" && ["1", "2", "3", "4", "6"].every(k => G[k].held_reason === "has a label for a name") && shown.includes("has a label for a name"), J(G));
    const r4 = await tryRead(HW); check("G4 only the answer without a label is sent, and no sample text is in any request or kept file", r4.sent === 1 && !/bobbo|Partner:|worked with/i.test(online.map(x => JSON.parse(x).messages.flatMap(m => m.content.filter(c => c.type === "text").map(c => c.text)).join("")).join() + local.map(x => x.body.replace(/"images":\[[^\]]*\]/, "")).join() + J(await read(HW, "grading/ai/q00.json"))), J(r4));

    // ---------------------------------------------------------------- a handwritten exam is as before
    await open("GradeLoop_names.html", EX); const s2 = await sw(); check("E1 a handwritten exam keeps its switch, off as it was left", s2.seen && !s2.on && /Off:/.test(s2.text), J(s2));
    const r3 = await tryRead(EX); check("E2 and AI assistance sends its answers, saying that the check was turned off, as in 1.4.2", r3.sent === 6, J(r3));
    check("E3 no page error, and nothing was asked of any other address", !errs.length && !other.length, J([errs, other]));
  } catch (e) { check("the test ran to its end", false, e.message.slice(0, 600)); } finally { await b.close(); srv.close(); }
  console.log(`\n${ok === n ? "PASS" : "FAIL"}: ${ok} of ${n} checks`); process.exit(ok === n ? 0 : 1);
})();
