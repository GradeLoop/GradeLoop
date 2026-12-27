// A homework or a lab that asks students for a name, a partner, a student ID, an email, a phone number, an address or a date of
// birth, in a question or in its general instructions, cannot be published (E157, E160, 26 December 2026; orders 1843 and 2010): the question check has no switch; Bring in stops at
// such a question; it has no confirm button; and Publish refuses it.
//   node tests/check_no_name_questions.js       (Playwright, one worker; GL_CHROME=<path> runs it with that Chrome)
// The folders live in the browser's private storage; the homework is invented and there is no student. The chat assistant is a
// stand-in (tests/question_reply.js). Serves this folder on http://127.0.0.1:8835, GET only. Ends with PASS or FAIL.
"use strict";
const { chromium } = require("playwright");
const fs = require("fs"), path = require("path"), http = require("http"), crypto = require("crypto"), QC = require("../gl_question_check.js"), GLI = require("../gl_intake.js"), { replyFor, signOff } = require("./question_reply.js");
const ROOT = path.resolve(__dirname, ".."), PORT = 8835, B = `http://127.0.0.1:${PORT}/`, J = JSON.stringify;
const WORDS = "This homework or lab asks students for a name, partner, student ID, email, phone number, address or date of birth. It cannot ask for these. Reword it, then check again.";
let ok = 0, n = 0;
const check = (t, c, d) => { n++; if (c) ok++; console.log((c ? "PASS  " : "FAIL  ") + t + (c || !d ? "" : "  (" + d + ")")); };
// an invented homework of two problems; ask: the words of the second
const H = "(a) (5 points)", kit = (ask, instr = "") => ({
  "hw1_questions.md": `# Changes made\n\n| Where | Old | New | Why |\n|---|---|---|---|\n| none | | | |\n\n# Assignment details\n\nTitle: Homework 1\nCourse: ZZ 999\nTerm: Winter 2027\n\n${instr ? `# Instructions\n\n${instr}\n\n` : ""}## Problem 1: A stage\n\nA stage is biased at $I_C = 1$ mA.\n\n### ${H} [typed]\n\nFind the gain.\n\n## Problem 2: A report\n\nYou measured the stage in the lab.\n\n### ${H} [typed]\n\n${ask}\n\nEND OF FILE\n`,
  "hw1_solutions.md": [1, 2].map(k => `## Problem ${k}\n\n### ${H}\n\nSolution: the worked solution, in enough words to count.\n\nFinal answer: yes\n\n`).join("") + "END OF FILE\n",
  "hw1_rubric.md": "Kind: A\n\n" + [1, 2].map(k => `## Problem ${k}\n\n### ${H}\n\nFinal answer: yes\n\n- (5 pt) the right answer\n\n`).join("") + "END OF FILE\n" });

// ---------------------------------------------------------------- the rule alone
{ const yes = ["Write your name at the top.", "Who was your lab partner?", "Who did you work with?", "Who were your group members?", "List your lab partners.", "Name your teammates.", "Who helped you with this lab?", "Give the names of all the students in your group.", "Give the names of your group members.", "State your student ID.", "Write your email address.", "Write your phone number.", "What is your home address?", "Give your date of birth.", "Give your cell number.", "Give your current mailing address.", "When were you born?", "What is your phone?",
    "Do not write your name here. Write your partner's name.", "Do not use pencil and write your name.", "Do not write in pencil and write your name.", "Do not forget to write your name.", "Do not use email in your program.", "Write a program that sends an email.", "Write a function that checks a login."], no = ["Name the three laws.", "Write the name of the function.", "Find the gain. Do not write your name in your answer.", "Do not include your name, student ID or email. Find the gain.", "Don\u2019t give your partner's name.", "Use your phone's sensor to record the acceleration.", "Is the phone's sensor accurate?", "Print the memory address of x.", "Give the local address of the variable.", "Compute the birthday problem for 23 people.", "Find the gain.", "Who was James Clerk Maxwell?", "Give all steps of your work.", "List all members of the array."];
  check(`R1 the rule finds a question that asks for a name, a partner, a student ID, an email, a phone number, an address or a date of birth (${yes.length} samples), and no other (${no.length})`, yes.every(t => QC.mayNotAsk(QC.checkQuestion(t), null, t)) && !no.some(t => QC.mayNotAsk(QC.checkQuestion(t), null, t)), J([yes.filter(t => !QC.mayNotAsk(QC.checkQuestion(t), null, t)), no.filter(t => QC.mayNotAsk(QC.checkQuestion(t), null, t))]));
  const none = { rules: [] }; check("R2 the chat assistant's firm flag counts too when its reason names one of these, a phone number too; a soft flag never, nor a firm one for another reason", QC.mayNotAsk(none, { flag: "firm", reason: "asks for the student's name and ID" }) && QC.mayNotAsk(none, { flag: "firm", reason: "asks for a phone number" }) && QC.mayNotAsk(none, { flag: "firm", reason: "asks for a date of birth" }) && !QC.mayNotAsk(none, { flag: "firm", reason: "asks about health" }) && !QC.mayNotAsk(none, { flag: "soft", reason: "may lead to a name" })); }
{ const yes = ["Write your name at the top.", "Answer all.\nPut your name and student ID on the first line.", "List your lab partner's name.", "State who you worked with.", "Include your email address.", "Email: ____", "Name:", "Student ID: ______", "Write your section and email at the top.", "Give your phone number.", "Give your home address.", "Write your date of birth.", "Do not write in pencil and write your name on each page.", "Do not forget to write your name."],
    no = ["Answer in the app. Use $g_m$ where you can.", "Do not write your name, student ID or email in your answers.", "Don\u2019t put your name in an answer.", "Never include your phone number or address.", "Email the instructor if you have questions.", "Give your answers in volts and email me with questions.", "Log in to Canvas and download the file.", "Use your campus login to open the app.", "You may work with a partner.", "Show your work. Name each variable.", "You may use your phone to photograph a drawing.", "No cell phones are allowed.", "Instructor: A. Tester99\nEmail: a.tester99@example.com", "Check your email for the grade.", ""];
  const y = yes.filter(t => !QC.mayNotInstruct(t)), z = no.filter(t => QC.mayNotInstruct(t));
  check(`R3 the general instructions: a request for a name, a partner, an email, a phone number and the others is found (${yes.length} samples); ordinary instructions pass, and so does "Do not write your name" (${no.length})`, !y.length && !z.length, J([y, z]));
  const md = "# T\n\n## Instructions for students (optional)\n\nWrite your name.\n\n---\n\n## Questions (required)\n\n## Question 1\n\nx\n"; check("R4 the instructions are read from the author input, up to its next section", QC.instructionsFromAuthor(md) === "Write your name." && QC.instructionsFromAuthor("# T\n\n## Questions (required)\n") === ""); }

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
    const make = (kind, FILES) => p.evaluate(async ([FILES, kind]) => { const o = await navigator.storage.getDirectory();
      const put = async (d, nm, t) => { const w = await (await d.getFileHandle(nm, { create: true })).createWritable(); await w.write(t); await w.close(); };
      const ex = await o.getDirectoryHandle(kind, { create: true }); for (const s of ["author", "classlist"]) await ex.getDirectoryHandle(s, { create: true });
      const c = GLC.blank(); c.persona.name = "A. Tester99"; c.exam.source = "prepared_folder"; c.exam.solved_by = { who: "me" }; c.exam.drafted_by = { who: "Claude" }; c.exam.kind = "homework"; c.privacy.level = "custom"; c.privacy.check_questions = false;      // off, as a hand edit leaves it
      c.exam.course = "ZZ 999"; c.exam.title = "Homework 1"; c.exam.term = "Winter 2027"; c.services.ai_grading = true;
      await put(ex, "checkin.json", JSON.stringify(c, null, 2)); const pr = await o.getDirectoryHandle("hw99_prepared", { create: true }); for (const [k, v] of Object.entries(FILES)) await put(pr, k, v); }, [FILES, kind]);
    const until = async (fn, arg, ms = 20000) => { const t = Date.now(); while (Date.now() - t < ms) { if (await p.evaluate(fn, arg)) return true; await p.waitForTimeout(120); } return false; };
    const json = (f, rel) => p.evaluate(async ([f, rel]) => { let d = await (await navigator.storage.getDirectory()).getDirectoryHandle(f); const q = rel.split("/"); try { for (const x of q.slice(0, -1)) d = await d.getDirectoryHandle(x); return JSON.parse(await (await (await d.getFileHandle(q.at(-1))).getFile()).text()); } catch (e) { return null; } }, [f, rel]);
    const gateDone = () => until(() => document.querySelector("#gateList[data-gl-done]") && !document.querySelector("#sGate[data-gl-busy]"));
    const bring = async (kind, FILES, old = false) =>      // old: brought in and approved with a GradeLoop that did not ask this on Bring in
      { await p.goto(B + "GradeLoop_intake.html?noauto=1&k=" + kind); await p.waitForTimeout(600); await make(kind, FILES); if (old) await p.evaluate(() => { QC.mayNotAsk = () => false; QC.mayNotInstruct = () => false; }); await p.evaluate(k => window.__pick.push(k, "hw99_prepared"), kind);
      await p.click("[data-choose]"); await until(() => document.querySelector('section[data-gl-screen="intake-folder"]:not(.hide)')); await p.click("#folderPick"); await gateDone(); };
    const codes = () => p.evaluate(() => [...document.querySelectorAll("#gateList li[data-kind=stop]")].map(li => li.dataset.code).join());
    const rows = () => p.evaluate(() => [...document.querySelectorAll("#unitsBody tr")].map(t => { const v = f => { const e = t.querySelector(`[data-f="${f}"]`); return e ? (e.type === "checkbox" ? e.checked : e.value) : null; }; return [t.dataset.name, v("arrives"), v("min_words"), v("max_images"), v("ai"), !!t.querySelector("[data-defaulted-type]"), v("space_cm"), v("form")]; }));

    const vis = s => p.evaluate(s => { const e = document.querySelector(s); return !!e && !e.classList.contains("hide"); }, s);
    const approve = async (f, FILES, old) => { await bring(f, FILES, old); await p.click("#gateContinue"); await until(() => document.querySelector('section[data-gl-screen="intake-units"]:not(.hide)')); await p.click("#unitsContinue"); await until(() => document.querySelector("#sApprove:not(.hide)")); await p.click("#intakeApprove"); await until(() => /everything is in place/.test(document.getElementById("certSay").textContent)); };
    const typeset = async f => { await p.goto(B + "GradeLoop_print.html?noauto=1&t=" + Math.random()); await p.waitForTimeout(900); await p.evaluate(f => window.__pick.push(f), f); await p.click("#choose"); await until(() => ["#vP", "#vQ", "#v3"].some(s => !document.querySelector(s).classList.contains("hide")), null, 40000); await until(() => document.querySelector("#qPrompt").textContent.includes("ITEM 1")); await p.waitForTimeout(300); };
    const write = (f, rel, o) => p.evaluate(async ([f, rel, t]) => { let d = await (await navigator.storage.getDirectory()).getDirectoryHandle(f); const q = rel.split("/"); for (const x of q.slice(0, -1)) d = await d.getDirectoryHandle(x, { create: true }); const w = await (await d.getFileHandle(q.at(-1), { create: true })).createWritable(); await w.write(t); await w.close(); }, [f, rel, J(o)]);
    // Publish pressed from its own screen, however the person got there
    const press = async f => { await p.evaluate(async () => { await openPublish(); }); await until(() => document.querySelectorAll("#pubPages canvas").length === 2); await p.evaluate(() => document.getElementById("publish").click()); await until(() => document.querySelector("#pubNext").innerHTML || !document.querySelector("#pubStop").classList.contains("hide"), null, 40000); return { stop: await p.textContent("#pubStop"), made: await json(f, "exam/publish.json") }; };

    // Bring in, before the approval (ruling of 19:05)
    await bring("nn99_early", kit("Who was your lab partner?")); const g0 = await p.evaluate(() => ({ stops: [...document.querySelectorAll('#gateList li[data-kind="stop"]')].map(e => [e.dataset.code, e.textContent.replace(/\s+/g, " ")]), go: !document.getElementById("gateContinue").classList.contains("hide") }));
    check("N0 Bring in stops at such a question before the approval, names it, and gives the same words; there is no Continue", g0.stops.length === 1 && g0.stops[0][0] === "asks-name" && g0.stops[0][1].includes(WORDS) && /2\(a\)/.test(g0.stops[0][1]) && !g0.go, J(g0));
    const stopsNow = () => p.evaluate(() => ({ stops: [...document.querySelectorAll('#gateList li[data-kind="stop"]')].map(e => [e.dataset.code, e.textContent.replace(/\s+/g, " ")]), go: !document.getElementById("gateContinue").classList.contains("hide") }));
    const CONTACT = [["phone", "Write your phone number."], ["home", "What is your home address?"], ["birth", "Give your date of birth."]], bad = [];
    for (const [f, ask] of [...CONTACT, ["mail", "Write a program that sends an email."]]) { await bring("nq99_" + f, kit(ask)); const g = await stopsNow(); if (g.go || g.stops.length !== 1 || g.stops[0][0] !== "asks-name" || !g.stops[0][1].includes(WORDS) || !/2\(a\)/.test(g.stops[0][1])) bad.push([ask, g]); }
    check("N0b Bring in stops at a phone number, an address and a date of birth too, and at a question that mentions email", !bad.length, J(bad));
    await bring("nq99_not", kit("State the gain. Do not write your name in your answer.")); const nt = await stopsNow();
    check('N0f a question that says "Do not write your name" passes Bring in', nt.go && !nt.stops.length, J(nt));
    const INSTR = [["name", "Write your name at the top."], ["partner", "State who your lab partner was."], ["email", "Include your email address."], ["phone", "Give your phone number."]]; bad.length = 0;
    for (const [f, t] of INSTR) { await bring("ni99_" + f, kit("State the gain.", t)); const g = await stopsNow(); if (g.go || g.stops.length !== 1 || g.stops[0][0] !== "asks-name" || !g.stops[0][1].includes("Instructions: " + WORDS)) bad.push([t, g]); }
    await bring("ni99_fine", kit("State the gain.", "Answer in the app. Do not write your name in an answer. Email the instructor with questions.")); const fine = await stopsNow();
    check("N0c Bring in reads the general instructions: a name, a partner, an email and a phone number are each stopped; ordinary instructions pass", !bad.length && fine.go && !fine.stops.length, J([bad, fine]));
    const open = (k => (f => ({ ...k, "hw1_questions.md": f(k["hw1_questions.md"]) })))(kit("State the gain.")), OPEN = [["lines", t => t.replace("You measured the stage", "Write your name first. You measured the stage")], ["above", t => t.replace("# Changes made", "Write your name first.\n\n# Changes made")]]; bad.length = 0;
    for (const [f, how] of OPEN) { await bring("no99_" + f, open(how)); const g = await stopsNow(); if (g.go || g.stops.length !== 1 || g.stops[0][0] !== "asks-name" || !g.stops[0][1].includes(WORDS)) bad.push([f, g]); }
    { const at = ["### (a)", "#### (i)", "##### A. (5 points)"], deep = s => s.replace(/### \(a\) \(5 points\)( \[typed\])?/g, (m, t) => `${at[0]}\n\n${at[1]}${t ? "\n\nWrite your name first." : ""}\n\n${at[2]}${t || ""}`), g = GLI.gate(Object.fromEntries(Object.entries(kit("State the gain.")).map(([k, v]) => [k, deep(v)])), { kind: "homework" }), st = g.findings.filter(x => x.kind === "stop"); if (st.length !== 1 || st[0].code !== "asks-name") bad.push(["deep", st]); }
    check("N0e the opening lines of a problem are read, at every level, and any words above the first problem", !bad.length, J(bad));
    await bring("nh99_title", (k => ({ ...k, "hw1_questions.md": k["hw1_questions.md"].replace(`### ${H} [typed]\n\nState`, `### ${H} Your lab partner's name [typed]\n\nState`) }))(kit("State the gain."))); const ti = await stopsNow();
    check("N0d a part's title is read too", !ti.go && ti.stops.length === 1 && ti.stops[0][0] === "asks-name", J(ti));
    for (const [f, ask] of [["nn99_name", "Write your name."], ["nn99_partner", "Who was your lab partner?"], ...CONTACT.map(([f, a]) => ["nn99_" + f, a])]) {
      await approve(f, kit(ask), true); await typeset(f);
      const t0 = await vis("#vQ"), reply = replyFor(await p.textContent("#qPrompt")); await p.fill("#qReply", reply); await p.click("#qRead"); await p.waitForTimeout(300);
      const s = await p.evaluate(() => ({ radios: document.querySelectorAll("#qRows input").length, said: [...document.querySelectorAll("[data-may-not]")].map(e => e.textContent), sign: document.getElementById("qSign").getAttribute("aria-disabled"), go: document.getElementById("qProof").getAttribute("aria-disabled") }));
      await p.evaluate(() => { document.getElementById("qSign").click(); document.getElementById("qProof").click(); }); await p.waitForTimeout(400); const out = await press(f);
      check(`N1 "${ask}": the check opens although the check-in was edited to off; the question has the ruled words and no button to confirm it; Sign off, Continue and Publish are all refused`, t0 && s.radios === 0 && J(s.said) === J([WORDS]) && s.sign === "true" && s.go === "true" && out.made === null && /not been checked/.test(out.stop), J({ t0, s, out }));
    }
    await typeset("nn99_partner");
    // a record made by hand: signed, nothing flagged, the right fingerprints
    const rec = await p.evaluate(async r => { const cur = await currentQuestions(), prints = await QC.fingerprints(cur.questions, shaText), rows = cur.questions.map(() => ({ flag: "none", reason: "" })); return QC.record({ source: cur.source, questions: cur.questions, prints, rulesFlags: cur.questions.map(() => ({ flag: "none", reasons: [] })), reply: r, parsed: { rows }, decisions: {}, by: "A. Tester99", at: "2026-12-26T19:00:00Z" }); }, "BEGIN");
    await write("nn99_partner", "exam/question_check.json", rec); const forged = await press("nn99_partner");
    check("N2 a record written by hand that says the question was not flagged does not let Publish go ahead", forged.made === null && forged.stop.includes(WORDS), J(forged));
    // the instructions, on a folder approved with an older GradeLoop: Publish reads them again
    bad.length = 0; for (const [f, t] of INSTR) { const x = "np99_" + f; await approve(x, kit("State the gain.", t), true); await typeset(x); await p.fill("#qReply", replyFor(await p.textContent("#qPrompt"))); await p.click("#qRead"); await p.waitForTimeout(300); await p.click("#qSign"); await p.waitForFunction(w => document.querySelector("#qStatus").textContent.includes(w), WORDS, { timeout: 8000 }).catch(() => {});
      const said = await p.textContent("#qStatus"), out = await press(x); if (!said.includes("Instructions: " + WORDS) || out.made !== null || !out.stop.includes("Instructions: " + WORDS)) bad.push([t, said, out]); }
    check("N2b Publish reads the general instructions again: a name, a partner, an email and a phone number are each refused, with the ruled words, on the question check and on Publish", !bad.length, J(bad));
    // Publish's own last refusal, shown alone (ruling of 21:50): approved without the questions being read, a record signed by hand, and
    // the question check's gate taken out of the page. What is left is Publish reading the approved words itself
    bad.length = 0; for (const [f, k] of [["ask", kit("Write your name first.")], ["phone", kit("Write your phone number.")], ["instr", kit("State the gain.", "Write your name at the top.")]]) { const x = "nz99_" + f; await approve(x, k, true); await typeset(x);
      await write(x, "exam/question_check.json", rec); await p.evaluate(() => { QC.gate = () => ({ ok: true, problems: [] }); }); const out = await press(x); if (out.made !== null || !out.stop.includes(WORDS) || /changed after/.test(out.stop)) bad.push([f, out]); }
    check("N2c with every stop before it taken away, Publish itself still refuses, with the ruled words: a question and the instructions", !bad.length, J(bad));
    const ck = await json("nn99_partner", "checkin.json"); check("N3 the check-in on disk still says off, and that opened nothing", ck.privacy.check_questions === false);

    await approve("nn99_good", kit("State the gain you measured.")); await typeset("nn99_good"); await signOff(p); await until(() => !document.querySelector("#vP").classList.contains("hide")); const good = await press("nn99_good");
    check("N4 the question reworded, checked again and signed off: Publish goes ahead", good.made && good.made.length === 1 && !(await vis("#pubStop")), J(good));

    await p.goto(B + "GradeLoop_checkin.html?noauto=1"); await p.waitForTimeout(600); await p.evaluate(async () => { await openExam({ h: await (await navigator.storage.getDirectory()).getDirectoryHandle("nn99_good"), name: "nn99_good" }); go("privacy"); }); await p.waitForTimeout(300);
    const c = await p.evaluate(() => ({ sw: !!document.getElementById("pr_check_questions"), line: (document.getElementById("questionsLocked") || {}).textContent, saved: JSON.parse(GLC.serialize(C)).privacy.check_questions, others: document.querySelectorAll("#protSwitches input").length }));
    check("N5 the check-in of a homework has no switch for the question check, and saves it as on; the other two switches stay", !c.sw && /always on/.test(c.line || "") && c.saved === true && c.others === 2, J(c));
    const e = await p.evaluate(() => { startNew(); C.persona.name = "A. Tester99"; Object.assign(C.exam, { source: "prepared_folder", kind: "exam" }); GLC.settle(C); fill(); go("privacy"); document.getElementById("pr_check_questions").click(); return { off: C.privacy.check_questions === false, line: !!document.getElementById("questionsLocked") }; });
    check("E1 an exam keeps the switch", e.off && !e.line, J(e));
    check("N6 no page error", !errs.length, J(errs));
  } catch (e) { check("the test ran to its end", false, e.message.slice(0, 600)); } finally { await b.close(); srv.close(); }
  // an exam with the same question: confirmed by the instructor, as before
  { let all = true, off = []; for (const text of ["Write your name.", "Write your phone number.", "What is your home address?", "Give your date of birth."]) { const qs = [{ item: 1, label: "Question 1", text, noText: false }], sha = async t => crypto.createHash("sha256").update(t).digest("hex"), prints = await QC.fingerprints(qs, sha), rec = QC.record({ source: "author", questions: qs, prints, rulesFlags: [QC.checkQuestion(qs[0].text)], reply: "x", parsed: { rows: [{ flag: "none", reason: "" }] }, decisions: { 1: "confirmed" }, by: "A. Tester99", at: "x" });
    if (!(QC.gate(rec, prints, "author", [], { instructions: "Write your name at the top." }).ok && !QC.gate(rec, prints, "author", [], { work: true, questions: qs }).ok)) { all = false; off.push(text); } }
    check("E2 on an exam the same question, confirmed, passes the gate as before; on a homework the same record does not", all, J(off)); }
  console.log(`\n${ok === n ? "PASS" : "FAIL"}: ${ok} of ${n} checks`); process.exit(ok === n ? 0 : 1);
})();
