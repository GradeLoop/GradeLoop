// Check the check-in (gl_checkin.js, GradeLoop_checkin.html) and its five fields in the record of use (gl_record_of_use.js).
//
//   cd <the GradeLoop folder>
//   node tests/check_checkin.js
//
// Needs Node 18 or later; nothing else. Step: the check-in. Invariants: 1, 4, 6 and 9.
// Why: the check-in writes checkin.json, which every later page will read (phase 2); what it holds, what it must never
// hold, and what the agreement and the record of use say about it are tested here from the rules in gl_checkin.js, with
// invented data only (the invented student "Ada Example", ID 990012345). The page itself is checked from its source for
// the names and controls the design gives; this test runs no browser.
//
// Each of these planted faults makes a check below fail (tests\README of the release round, and the work order):
//   an API key written into checkin.json (6a, 6c); a class-list name written into it (6b); a protection turned off
//   without the record of use noting it (4b); the same chat assistant saved for solutions and rubric items (2e);
//   Review changes keeping a change that empties a required field (7c).
// It ends with PASS or FAIL, one line per check.
"use strict";
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "..");
const C = require(path.join(ROOT, "gl_checkin.js")), GLR = require(path.join(ROOT, "gl_record_of_use.js"));
const results = [];
const check = (name, ok, detail = "") => results.push({ name, ok: !!ok, detail });
const NAME = "Ada Example", ID = "990012345";
const CLASS = `Student,ID,SIS User ID,SIS Login ID,Section\n"Example, Ada",1201,${ID},aexample,EEC 001 A01\n"Sample, Ben",1202,990012346,bsample,EEC 001 A01\n`;

// A full check-in, as the pages fill it on the demo exam (invented instructor and grader).
function filled() {
  const c = C.blank();
  Object.assign(c.persona, { name: "A. Instructor", institution: "UC Davis", department: "ECE", chat_assistants: ["Claude", "ChatGPT"], learning_system: "canvas" });
  c.persona.canvas = { course_address: "https://canvas.example.edu/courses/1234", assignment_name: "Final" };
  c.privacy.delete_scans_on = "2027-09-15";
  Object.assign(c.exam, { file: "exam/final_exam.tex", course: "EEC 1", term: "Winter 2027", title: "Final", folder_name: "EEC1_Final_WQ2027" });
  c.exam.page2.instructions = "Show your work.";
  Object.assign(c.exam.printing, { students: 60, extra_copies: 6, paper: "legal" });
  c.grading.graders = [{ name: "A. Grader", questions: [1, 2] }];
  return C.fillDefaults(c);
}
const NOW = new Date("2026-12-15T21:20:00Z");
const leaves = (o, p = "", out = {}) => { if (o && typeof o === "object" && !Array.isArray(o)) { for (const k of Object.keys(o)) leaves(o[k], p ? p + "." + k : k, out); } else out[p] = o; return out; };

(async () => {
  // 1. Every answer survives Save and a fresh "Pick up where you left off", in the field the design names
  const DESIGN_FIELDS = ["persona.name", "persona.institution", "persona.department", "persona.chat_assistants", "persona.learning_system", "persona.learning_system_other",
    "persona.canvas.course_address", "persona.canvas.assignment_name", "services.format_only", "services.print", "services.ai_solutions", "services.ai_rubrics",
    "services.scan_in", "services.grade", "services.ai_grading", "services.return", "privacy.level", "privacy.check_questions", "privacy.names_check", "privacy.hold_unsure",
    "privacy.ai_keeps_nothing", "privacy.one_class_list", "privacy.keep_scans", "privacy.delete_scans_on", "exam.file", "exam.course", "exam.term", "exam.title",
    "exam.folder_name", "exam.page2.signed_statement", "exam.page2.scratch_page", "exam.page2.instructions", "exam.printing.students", "exam.printing.extra_copies",
    "exam.printing.paper", "exam.printing.booklets", "grading.grade_in", "grading.gradescope", "grading.ai.service", "grading.ai.region", "grading.ai.model",
    "grading.graders", "grading.graders_see", "grading.scoring", "grading.solutions_by", "grading.rubric_items_by", "return.learning_system", "agreement"];
  const a = filled(), text = C.serialize(a, { now: NOW }), back = C.load(text), o = JSON.parse(text);
  check("1a every field the design names is in checkin.json, format 1", o.format === "gradeloop-checkin-1" && DESIGN_FIELDS.every(p => p.split(".").reduce((x, k) => x && k in x ? x[k] : undefined, o) !== undefined || p.split(".").reduce((x, k) => (x && typeof x === "object" && k in x) ? true : false, o)),
    DESIGN_FIELDS.filter(p => !p.split(".").reduce((x, k) => (x && typeof x === "object" && k in x) ? x[k] ?? true : undefined, o)).join(", "));
  const la = leaves(C.settle(JSON.parse(JSON.stringify(a)))), lb = leaves(back), diffs = Object.keys(la).filter(k => !/^saved_/.test(k) && JSON.stringify(la[k]) !== JSON.stringify(lb[k]));
  check("1b every answer is read back unchanged after Save", !diffs.length, diffs.join(", "));
  check("1c the sum, Return's learning system, saved_at and saved_by are written", o.exam.printing.booklets === 66 && o.return.learning_system === "canvas" && o.saved_by === "A. Instructor" && /^\d{4}-\d\d-\d\dT\d\d:\d\d:\d\d[+-]\d\d:\d\d$/.test(o.saved_at));
  const sha = await C.sha256(text), p = C.pickUp(text, { folder: "EEC1_Midterm_FQ2026", sha256: sha });
  check("1d Pick up: Persona, Services, Student privacy and Grading carried over; Paper and page 2 too",
    JSON.stringify(p.persona) === JSON.stringify(back.persona) && JSON.stringify(p.services) === JSON.stringify(back.services) && JSON.stringify(p.privacy) === JSON.stringify(back.privacy)
    && JSON.stringify(p.grading) === JSON.stringify(back.grading) && p.exam.printing.paper === "legal" && JSON.stringify(p.exam.page2) === JSON.stringify(back.exam.page2));
  check("1e Pick up: file, course, term, title, folder and printing numbers empty; nothing signed; started_from with the sha256",
    !p.exam.file && !p.exam.course && !p.exam.term && !p.exam.title && !p.exam.folder_name && p.exam.printing.students == null && p.exam.printing.extra_copies == null
    && p.agreement === null && p.started_from.exam_folder === "EEC1_Midterm_FQ2026" && p.started_from.sha256 === sha);
  const later = JSON.parse(text); later.future_section = { x: 1 }; later.persona.future_row = "kept";
  const kept = JSON.parse(C.serialize(C.load(later), { now: NOW }));
  check("1f fields of a later version are kept on save, not dropped", kept.future_section && kept.future_section.x === 1 && kept.persona.future_row === "kept");

  // 2. Required fields hold Next; conditional rows appear and disappear as the design says
  const b = C.fillDefaults(C.blank());
  check("2a a new check-in: Name, delete date, exam file, exam folder and Paper required; Next held on those pages",
    ["persona", "privacy", "exam"].every(pg => !C.pageReady(b, pg)) && C.pageReady(b, "services")
    && JSON.stringify(C.missing(b).map(m => m.label)) === JSON.stringify(["Name", "I will delete the full scans on", "Exam file", "Exam folder", "Paper"]));
  check("2b the filled check-in: every page ready, Review and sign available", ["persona", "services", "privacy", "exam", "grading"].every(pg => C.pageReady(a, pg)));
  const v = (f) => { const c = filled(); f(c); return c; };
  check("2c rows follow the answers: Canvas rows for Canvas; Other's row for Other; Printing only with Print with QR codes; Paper not required without it",
    C.show.canvas(a) && !C.show.learningOther(a) && C.show.learningOther(v(c => c.persona.learning_system = "other")) && !C.show.canvas(v(c => c.persona.learning_system = "paper"))
    && C.show.printing(a) && !C.show.printing(v(c => c.services.print = false)) && C.pageReady(v(c => { c.services.print = false; c.exam.printing.paper = ""; }), "exam"));
  check("2d Grading: Gradescope rows only for Gradescope; On paper hides everything below Grade in; None hides Region and Model; Anthropic hides Region",
    C.show.gradescope(v(c => c.grading.grade_in = "gradescope")) && !C.show.gradescope(a) && !C.show.belowGradeIn(v(c => c.grading.grade_in = "paper"))
    && !C.show.region(v(c => c.grading.ai.service = "none")) && !C.show.model(v(c => c.grading.ai.service = "none"))
    && !C.show.region(v(c => c.grading.ai.service = "anthropic")) && C.show.model(v(c => c.grading.ai.service = "anthropic")) && !C.show.aiService(v(c => c.services.ai_grading = false)));
  const same = v(c => { c.grading.solutions_by = "Claude"; c.grading.rubric_items_by = "Claude"; });
  check("2e the two-chat rule: the same chat assistant for solutions and rubric items holds Review and sign, with \"Pick two different chat assistants.\"",
    C.twoChatClash(same) && !C.pageReady(same, "grading") && C.problems(same, "grading").some(x => x.text === "Pick two different chat assistants.")
    && !C.twoChatClash(v(c => { c.grading.solutions_by = C.ME; c.grading.rubric_items_by = C.ME; })) && !C.twoChatClash(a));
  check("2f a model ID typed for Bedrock must start with \"us.\"", !C.pageReady(v(c => c.grading.ai.model = "anthropic.claude-x"), "grading") && C.pageReady(v(c => c.grading.ai.model = "us.anthropic.claude-x"), "grading"));
  check("2g Letter is not offered: a check-in saying letter is refused", !C.pageReady(v(c => c.exam.printing.paper = "letter"), "exam"));
  check("2h solutions and rubric items default to the first and second chat assistants ticked on Persona", a.grading.solutions_by === "Claude" && a.grading.rubric_items_by === "ChatGPT");

  // 3. The level, badge and meter follow the protections; a model not ready keeps the badge off Maximum
  const pr = f => { const c = filled(); f(c); return C.privacyState(c); };
  const m0 = pr(() => {}), m1 = pr(c => { c.privacy.level = "custom"; c.privacy.one_class_list = false; }), m6 = pr(c => { c.privacy.level = "custom"; for (const [k] of C.PROTECTIONS) c.privacy[k] = false; });
  check("3a all on: Maximum, step 0; one off: Custom 1 of 6, step 1; all off: Danger zone, step 6",
    m0.badge.kind === "maximum" && m0.step === 0 && m1.badge.text === "Custom: 1 of 6 protections off, noted in your record of use" && m1.step === 1
    && m6.badge.text.startsWith("Danger zone: every protection is off.") && m6.step === 6 && new Set([m0.shade, m1.shade, m6.shade]).size === 3);
  check("3b Maximum turns every protection on and locks them", (() => { const c = filled(); c.privacy.check_questions = false; c.privacy.level = "maximum"; return C.settle(c).privacy.check_questions === true && C.privacyState(c).count === 0; })());
  check("3c Hold back unsure pages cannot count as on without Look for names in answers", pr(c => { c.privacy.level = "custom"; c.privacy.names_check = false; }).off.map(x => x.key).join() === "names_check,hold_unsure");
  const src = fs.readFileSync(path.join(ROOT, "gl_checkin.js"), "utf8");
  check("3d the badge follows the switches only: privacyState takes the check-in alone, and nothing about the local model", C.privacyState.length === 1
    && C.privacyState(filled(), false).badge.kind === "maximum" && !/modelReady|not ready/.test(src));

  // 4. The record of use: the five fields, and nothing else new; the summary without any name
  const signed = filled(); signed.privacy.level = "custom"; signed.privacy.names_check = false;
  signed.agreement = { signed_by: "A. Instructor", signed_at: "2026-12-15T13:25:00-08:00", sha256: "0".repeat(64) };
  const st = JSON.parse(C.serialize(signed, { now: NOW }));
  const f = GLR.facts({ checkin: st, version: "test", browser: "TestBrowser/1.0", madeAt: "2026-12-15T22:00:00Z" });
  const html = GLR.recordHTML(f), sum = GLR.bugSummary(f);
  check("4a record: the check-in saved (time, by whom), the privacy level, each protection off, the delete date, the agreement signed (time, by whom)",
    html.includes(`Check-in saved</td><td>${st.saved_at.replace("T", " ")}, by A. Instructor`) && /Privacy level<\/td><td>custom/.test(html)
    && /Protections off<\/td><td>Look for names in answers; Hold back unsure pages/.test(html) && /2027-09-15/.test(html) && /Agreement signed<\/td><td>2026-12-15 13:25:00-08:00, by A\. Instructor/.test(html));
  const off = GLR.checkinFacts(st).protections_off, wantOff = C.privacyState(C.load(st)).off.map(x => x.label);
  check("4b every protection that is off is noted in the record of use, and only those", JSON.stringify(off) === JSON.stringify(wantOff) && off.length === 2
    && ["check_questions", "ai_keeps_nothing", "one_class_list", "keep_scans"].every(k => { const c = filled(); c.privacy.level = "custom"; c.privacy[k] = false; return GLR.checkinFacts(c).protections_off.length === 1; }));
  check("4c record: five check-in rows and nothing else new (the check-in table has five rows)", (html.match(/<h2>Check-in<\/h2>[\s\S]*?<\/table>/) || [""])[0].split("<tr>").length - 1 === 5
    && JSON.stringify(GLR.SUMMARY_FIELDS.checkin) === JSON.stringify(["checkin_saved_at", "privacy_level", "protections_off", "delete_scans_on", "agreement_signed_at"]));
  check("4d summary: the five fields with their times, and no name", [`checkin_saved_at: ${st.saved_at}`, "privacy_level: custom", "protections_off: Look for names in answers | Hold back unsure pages", "delete_scans_on: 2027-09-15", "agreement_signed_at: 2026-12-15T13:25:00-08:00"].every(x => sum.includes(x))
    && !/Instructor|A\. Grader|by /.test(sum.split("check-in")[1] || "x") && /no names/.test(sum.split("\n")[0]));
  check("4e an exam with no check-in: no check-in rows, the summary unchanged", (() => { const g = GLR.facts({ version: "t", browser: "b", madeAt: "m" }); return g.checkin === null && !/Check-in/.test(GLR.recordHTML(g)) && !/check-in/.test(GLR.bugSummary(g)); })());

  // 5. The agreement
  const L = C.agreementLines(a), all = [...L.will, ...L.you];
  check("5a it lists what the saved answers say: 66 booklets on Legal, Bedrock us-west-2 with retention none, the grader by name, the delete date",
    all.some(x => /print 66 booklets on Legal paper/.test(x.text)) && all.some(x => /Amazon Bedrock \(us-west-2\), model us\.anthropic\.claude-opus-4-8, for AI-assisted grading, only with retention set to none/.test(x.text))
    && all.some(x => /Send A\. Grader their grader package/.test(x.text)) && all.some(x => /Wednesday 15 September 2027/.test(x.text)));
  const noAI = C.agreementLines(v(c => { c.grading.ai.service = "none"; c.services.print = false; c.grading.graders = [{ name: "", questions: [] }]; })), allN = [...noAI.will, ...noAI.you].map(x => x.text).join(" ");
  check("5b and nothing else: no AI service, no printing and no grader when none was chosen", !/Bedrock|Anthropic|booklets|grader package/.test(allN) && /Use no AI service/.test(allN));
  check("5c each line links to the page that set it; the lines always true have no link", all.every(x => x.page === null ? /^Never send|^Keep a record of use/.test(x.text) : !!C.PAGE[x.page])
    && L.you.some(x => x.page === "before") && L.will.some(x => x.page === "exam") && L.will.some(x => x.page === "privacy") && L.will.some(x => x.page === "grading"));
  const sig = { signed_by: "A. Instructor", signed_at: "2026-12-15T13:25:00-08:00" }, ah = C.agreementHTML(a, sig), as = await C.sha256(ah);
  a.agreement = { ...sig, sha256: as };
  const reread = C.load(C.serialize(a, { now: NOW }));
  check("5d agreement.html: the name, the date and time, no script; its sha256 in checkin.json matches the file", ah.includes("Signed by <b>A. Instructor</b>, 2026-12-15T13:25:00-08:00") && !/<script/i.test(ah)
    && /default-src 'none'/.test(ah) && reread.agreement.sha256 === as && (await C.sha256(C.agreementHTML(reread, reread.agreement))) === as);
  const changed = C.load(C.serialize(a, { now: NOW })); changed.exam.printing.students = 70;
  check("5e a change after signing: the agreement no longer matches, so the page asks for a new signature", (await C.agreementCurrent(reread, C.sha256)) && !(await C.agreementCurrent(changed, C.sha256)));
  const page = fs.readFileSync(path.join(ROOT, "GradeLoop_checkin.html"), "utf8");
  check("5f the page: Sign waits for \"I agree\"; the old agreement.html is kept under its signing time before a new one is written",
    /id="bSign" disabled/.test(page) && /\$\("agree"\)\.onchange = \(\) => \{ \$\("bSign"\)\.disabled = !\$\("agree"\)\.checked/.test(page)
    && page.indexOf("agreement_${when}.html") > 0 && page.indexOf("agreement_${when}.html") < page.indexOf('GLW.writeFile(dir, "agreement.html"'));

  // 6. Never in checkin.json: a key, anything from the class list, a full path outside the exam folder
  const refuse = (f, opts) => { try { C.serialize(v(f), { now: NOW, ...opts }); return false; } catch (e) { return !!e.forbidden; } };
  check("6a an API key is refused, in any field: an Anthropic key, an AWS key, a Bedrock key, a field named key",
    refuse(c => c.exam.page2.instructions = "sk-ant-api03-" + "x".repeat(40)) && refuse(c => c.grading.ai.model = "AKIA" + "ABCDEFGHIJKLMNOP")
    && refuse(c => c.persona.department = "ABSK" + "Q".repeat(60)) && refuse(c => c.grading.ai.api_key = "abc123secret"));
  const names = C.classListNames(CLASS);
  check("6b a name or ID from the class list is refused (read in memory only, from the columns that name a student)",
    refuse(c => c.grading.graders = [{ name: NAME, questions: [1] }], { classNames: names }) && refuse(c => c.exam.page2.instructions = `Ask ${ID} first`, { classNames: names })
    && !refuse(c => c.exam.course = "EEC 001 A01", { classNames: names }) && !refuse(() => {}, { classNames: names }));
  const reply = `Here it is:\n\`\`\`json\n${JSON.stringify({ ...JSON.parse(text), grading: { ...JSON.parse(text).grading, ai: { ...JSON.parse(text).grading.ai, key: "sk-ant-" + "y".repeat(30) } } })}\n\`\`\``;
  check("6c a chat assistant's reply holding a key is refused before anything is shown", C.forbidden(C.parseReply(reply)).some(x => x.what === "a key" || /key/.test(x.what)));
  check("6d a full path outside the exam folder is refused; a path inside it is kept", refuse(c => c.exam.file = "C:\\Users\\someone\\exam.tex") && refuse(c => c.exam.file = "/home/someone/exam.tex")
    && refuse(c => c.exam.file = "../other/exam.tex") && !refuse(() => {}));
  check("6e the clean check-in holds no key, no class-list name and no path: written as it is", !C.forbidden(JSON.parse(text), { classNames: names }).length);

  // 7. Review changes
  const saved = C.load(text), prop = JSON.parse(text);
  prop.persona.department = "EE"; prop.privacy.level = "custom"; prop.privacy.keep_scans = false; prop.persona.name = "";
  const rows = C.diff(saved, prop), row = k => rows.find(r => r.path === k);
  check("7a only the entries that changed, one row each, with old and new", rows.length === 4 && row("persona.department").old === "ECE" && row("persona.department").new === "EE" && row("persona.department").keep);
  check("7b a change that lowers a protection or changes the level starts switched off", row("privacy.level").lowers && !row("privacy.level").keep && row("privacy.keep_scans").lowers && !row("privacy.keep_scans").keep);
  check("7c a change that empties a required field cannot be kept, even switched on: \"Required: fill this in on Persona.\"",
    row("persona.name").emptiesRequired && !row("persona.name").canKeep && row("persona.name").note === "Required: fill this in on Persona."
    && C.applyChanges(saved, prop, rows.map(r => ({ ...r, keep: true }))).persona.name === "A. Instructor");
  const ap = C.applyChanges(saved, prop, rows);
  check("7d Save keeps the rows switched on and nothing else", ap.persona.department === "EE" && ap.privacy.level === "maximum" && ap.privacy.keep_scans === true);
  check("7e the prompt carries the answers and asks for the whole file and nothing else", /Reply with the whole file/.test(C.changePrompt(saved, "Claude")) && C.changePrompt(saved).includes('"folder_name": "EEC1_Final_WQ2027"'));

  // 8. The page, from its source: the names and controls the design gives
  const labels = [...page.matchAll(/<label for="([^"]+)"[^>]*>([\s\S]*?)<\/label>/g)].map(m => [m[1], m[2].replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim()]);
  const named = t => labels.some(([, l]) => l.includes(t)) || page.includes(`aria-label="${t}`) || new RegExp(`>${t.replace(/[().]/g, "\\$&")}<`).test(page);
  const ROWS = ["Name", "Institution", "Department", "Chat assistants you can use", "Students see grades in", "Canvas course address", "Canvas assignment name", "Level",
    "I will delete the full scans on", "Exam file", "Course", "Term", "Title", "Exam folder", "Page 2: Signed statement", "Page 2: Scratch page", "Page 2: Instructions for students",
    "Printing: Number of students", "Printing: Number of extra copies", "Printing: Paper", "GradeLoop prints", "Grade in", "Gradescope: Course", "Gradescope: Assignment",
    "Gradescope: Upload folder", "AI-assisted grading: Service", "Region", "Model", "Graders", "Other graders see", "Rubric scoring", "Solutions solved by", "Rubric items drafted by", "I agree"];
  check("8a every row of the design has a control with its name", ROWS.every(named), ROWS.filter(r => !named(r)).join(", "));
  check("8b drop-downs are native selects; switches are checkboxes with role switch; the meter is a meter", (page.match(/<select /g) || []).length >= 12 && /role="switch"/.test(page) && /<meter /.test(page)
    && /class="sw" role="switch"/.test(page));
  check("8c the services and protections, by the design's names", [...C.SERVICES.map(s => s[1]), ...C.PROTECTIONS.map(s => s[1])].every(n => fs.readFileSync(path.join(ROOT, "gl_checkin.js"), "utf8").includes(`"${n}"`) || fs.readFileSync(path.join(ROOT, "gl_record_of_use.js"), "utf8").includes(`"${n}"`)));
  check("8d the booklet is named \"Page N of 5\"; 3b is reached by \"What the protections do\"; the buttons the design names",
    /`Page \$\{n \|\| 5\} of 5`/.test(page) && />What the protections do</.test(page) && ["Start fresh", "Pick up", "Only format an exam", "Change a few entries", "Show changes", "Discard all", "Create", "Copy this location", "Open the folder", "Got it, next", "Review and sign", "Sign and show my board", "Add reminder to my calendar", "Add grader"].every(t => page.includes(`>${t}<`)));
  check("8e Letter shown but unavailable; no exam date; no \"Choose one\"; no API key field", /<option value="letter" disabled>Letter/.test(page) && !/exam date|exam_date/i.test(page) && !/Choose one/.test(page) && !/type="password"/.test(page));
  check("8f the page connects to nothing outside, keeps nothing in localStorage, and carries the version slot",
    /connect-src 'self' blob: data:;/.test(page) && !/localStorage|sessionStorage/.test(page) && /<span class="gl-version"><\/span>/.test(page) && /<script src="gl_version\.js"><\/script>/.test(page));
  check("8h Persona's grey lines, as in the design (15:30 wording); no \"Help us add it\" row", page.includes(">GradeLoop recommends none over the others.<")
    && page.includes(">You get a scores spreadsheet (CSV) and a PDF per student; convert the spreadsheet for your system.<") && !/Help us add it|Until then/.test(page));
  // A. The local model is the instructor's job (ruling of 15 December 2026, 16:10)
  const namesPage = fs.readFileSync(path.join(ROOT, "GradeLoop_names.html"), "utf8");
  const LM = (namesPage.match(/const OLLAMA = "[^"]*", LOCAL_MODEL = "([^"]+)"/) || [])[1];
  const msg1 = (namesPage.match(/return "(Ollama is not running[^"]*)"/) || [])[1], msg2 = ((namesPage.match(/return `(Ollama is running, but the model[^`]*)`/) || [])[1] || "").replace(/\$\{LOCAL_MODEL\}/g, LM);
  check("A1 3b: the box \"Your job, before Check for names\", its three parts, and Check for names' two messages quoted exactly from GradeLoop_names.html",
    !!LM && !!msg1 && !!msg2 && page.includes("Your job, before Check for names") && ["Install it once:", "How it is used:", "What you will see if it is missing:"].every(t => page.includes(t))
    && page.includes(`"${msg1}"`) && page.includes(`"${msg2}"`) && page.includes(`ollama pull ${LM}`));
  check("A2 the check-in does not check the local model: no status line, no call to Ollama, no address for it",
    !/Checked on Check for names|11434|api\/tags|fetch\(/.test(page) && !/modelReady/.test(page));
  const withN = C.agreementLines(a).you, withoutN = C.agreementLines(v(c => { c.privacy.level = "custom"; c.privacy.names_check = false; })).you;
  check("A3 the agreement, You will: \"Install Ollama and qwen2.5vl:7b before Check for names\", linked to Student privacy, only with Look for names in answers on",
    withN.some(x => x.text === "Install Ollama and qwen2.5vl:7b before Check for names." && x.page === "privacy") && !withoutN.some(x => /Install Ollama/.test(x.text)));
  // B6. The Gradescope route (ruling of 15 December 2026, 16:10)
  const gs = v(c => c.grading.grade_in = "gradescope");
  check("B6 Gradescope hides the AI rows, Graders, Other graders see, Rubric scoring and the two solution rows; GradeLoop shows them",
    !C.show.aiService(gs) && !C.show.gradeloopRoute(gs) && !C.show.gradersSee(gs) && !C.show.solutionsBy(gs) && !C.show.rubricItemsBy(gs) && !C.twoChatClash(v(c => { c.grading.grade_in = "gradescope"; c.grading.solutions_by = c.grading.rubric_items_by = "Claude"; }))
    && C.show.gradeloopRoute(a) && C.show.solutionsBy(a) && C.show.rubricItemsBy(a) && C.show.gradersSee(a)
    && /<div data-show="gradeloopRoute">\s*<h2>Graders<\/h2>[\s\S]*id="g_score"[\s\S]*id="g_sol"[\s\S]*id="g_rub"[\s\S]*<\/div>\s*<\/div>/.test(page)
    && ![...C.agreementLines(gs).will, ...C.agreementLines(gs).you].some(x => /grader package|Approve the|Score with rubrics/.test(x.text)));
  const index = fs.readFileSync(path.join(ROOT, "index.html"), "utf8");
  check("8g the Home page links to the check-in", /<a href="GradeLoop_checkin\.html">Check-in[^<]*<\/a>/.test(index));

  // 10. Page sections and links to pages (the Certifier's D1 and D2, 15 December 2026). Root cause: one attribute,
  // data-page, marked both a page section and a link to a page, and refresh() wrote a problems box in every match.
  // Now a section carries data-section and nothing else does; a link carries data-goto.
  const sections = [...page.matchAll(/<(\w+)\b[^>]*\bdata-section="([^"]+)"[^>]*>/g)];
  const secBody = name => { const i = page.indexOf(`data-section="${name}"`); const j = page.indexOf("</section>", i); return i >= 0 && j > i ? page.slice(i, j) : ""; };
  const markerElsewhere = /data-section=/.test(page.replace(/<section\b[^>]*\bdata-section="[^"]+"[^>]*>/g, "")) || /data-section=\\?"\$\{/.test(page);
  check("10a every page section has its problems box; only <section> elements carry the section marker; links to pages use data-goto",
    sections.length === 5 && sections.every(m => m[1] === "section" && secBody(m[2]).includes(`data-problems="${m[2]}"`)) && !markerElsewhere
    && /querySelectorAll\("section\[data-section\]"\)/.test(page) && !/data-page=/.test(page) && /data-goto="\$\{x\.page\}"/.test(page),
    sections.filter(m => m[1] !== "section" || !secBody(m[2]).includes(`data-problems="${m[2]}"`)).map(m => m[2]).join(", ") + (markerElsewhere ? " marker outside a section" : ""));

  const ids = new Set([...page.matchAll(/\bid="([^"$]+)"/g)].map(m => m[1])), used = [...new Set([...page.matchAll(/\$\("([^"]+)"\)/g)].map(m => m[1]))];
  check("10b every element the page's script looks up by id exists in the page", used.length > 30 && used.every(u => ids.has(u)), used.filter(u => !ids.has(u)).join(", "));

  // 11. Create (the Certifier's D3 and D4, 15 December 2026). Root causes: a catch-all pattern for long strings in
  // KEY_PATTERNS took GradeLoop's own long folder names for secrets (D3); Create made the folder and copied the file
  // before the answers were checked, so a refused save left a folder with no checkin.json (D4).
  // A stand-in for the browser's folder handles, in memory: the same methods createExam uses.
  class Dir { constructor(name) { this.name = name; this.items = new Map(); }
    async getDirectoryHandle(n, o = {}) { if (!this.items.has(n)) { if (!o.create) throw Object.assign(new Error("NotFound"), { name: "NotFoundError" }); this.items.set(n, new Dir(n)); } return this.items.get(n); }
    async getFileHandle(n, o = {}) { if (!this.items.has(n)) { if (!o.create) throw Object.assign(new Error("NotFound"), { name: "NotFoundError" }); this.items.set(n, { kind: "file", data: "" }); }
      const f = this.items.get(n); return { createWritable: async () => ({ write: async d => { f.data = typeof d === "string" ? d : await d.text(); }, close: async () => {} }) }; }
    async *keys() { yield* this.items.keys(); } }
  const file = (name, text) => ({ name, text: async () => text });
  const eng6 = C.examDetails(fs.readFileSync(path.join(ROOT, "examples", "1_ENG6", "author_input.md"), "utf8"));
  const e6 = v(c => { c.exam.course = eng6.course; c.exam.term = eng6.term; c.exam.title = eng6.title; c.exam.file = ""; c.exam.folder_name = ""; });
  const e6name = C.folderName(e6), long = "A".repeat(30) + "_" + "b".repeat(29), longText = "Write clearly; show every step of your working in the answer box.".slice(0, 60);
  const tryCreate = async (...args) => { try { return await C.createExam(...args); } catch (e) { return { error: e.message }; } };
  const p1 = new Dir("GradeLoop exams"), r1 = await tryCreate(p1, e6name, e6, file("author_input.md", "# exam"), { now: NOW });
  const p2 = new Dir("GradeLoop exams"), r2 = await tryCreate(p2, long, v(c => { c.exam.page2.instructions = "x".repeat(60); }), null, { now: NOW });
  const p3 = new Dir("GradeLoop exams"), r3 = await tryCreate(p3, "EEC1_Final_WQ2027", v(c => { c.exam.page2.instructions = longText.padEnd(60, "x"); }), null, { now: NOW });
  const errs = [r1, r2, r3].map(r => r.error).filter(Boolean);
  check("11a a long exam name creates its folder and saves: the ENG 6 example, a 60-character folder name, a 60-character instructions text",
    !errs.length && e6name.length >= 40 && r1.dir.name === e6name && JSON.parse(p1.items.get(e6name).items.get("checkin.json").data).exam.folder_name === e6name
    && p1.items.get(e6name).items.get("exam").items.has("author_input.md") && long.length === 60 && JSON.parse(r2.text).exam.folder_name === long
    && JSON.parse(r2.text).exam.page2.instructions.length === 60 && JSON.parse(r3.text).exam.page2.instructions.length === 60, `${e6name} (${e6name.length}) ${errs.join("; ")}`);
  const p4 = new Dir("GradeLoop exams"); let refused = null;
  try { await C.createExam(p4, "EEC1_Final_WQ2027", v(c => { c.exam.page2.instructions = "key: sk-ant-api03-" + "z".repeat(40); }), file("final.tex", "x"), { now: NOW }); } catch (e) { refused = e; }
  check("11b answers that would be refused: Create makes no folder and copies nothing", !!refused && !!refused.forbidden && p4.items.size === 0);
  const p5 = new Dir("GradeLoop exams"); (await p5.getDirectoryHandle("EEC1_Final_WQ2027", { create: true })).items.set("x.txt", { kind: "file" }); let r5 = null;
  try { await C.createExam(p5, "EEC1_Final_WQ2027", a, null, { now: NOW }); } catch (e) { r5 = e; }
  check("11c a folder that exists and is not empty is refused, and nothing is written into it", !!r5 && /already exists/.test(r5.message) && p5.items.get("EEC1_Final_WQ2027").items.size === 1);
  check("11d the page creates only through GLC.createExam", /GLC\.createExam\(parent,/.test(page) && !/parent\.getDirectoryHandle\(name, \{ create: true \}\)/.test(page));

  // 9. The rest
  const cal = C.ics("2027-09-15");
  check("9a the calendar file: one all-day event on the date", /BEGIN:VCALENDAR\r\n/.test(cal) && (cal.match(/BEGIN:VEVENT/g) || []).length === 1 && cal.includes("DTSTART;VALUE=DATE:20270915") && cal.includes("DTEND;VALUE=DATE:20270916"));
  const bd = C.board(a), fo = C.board(v(c => c.services.format_only = true));
  check("9b the board: twelve squares in loop order, the route lit, the marker on Format once signed; format only: one square",
    bd.squares.length === 12 && bd.squares.map(s => s.name).join("|") === "Check-in|Format|Check questions|Print|Solutions and rubrics|Exam day|Scan in|Check names|Grade AI-assisted|Return|Record of use|Next exam"
    && bd.squares.every(s => s.lit) && bd.squares.find(s => s.here).name === "Format" && ["Claude", "ChatGPT", "Canvas", "QR codes", "Bedrock", "1 grader"].every(t => bd.tokens.includes(t))
    && fo.squares.length === 1 && fo.squares[0].name === "Format");
  check("9c the exam folder's suggested name, and Course, Term, Title read from GradeLoop's author input",
    C.folderName(a) === "EEC1_Final_WQ2027" && JSON.stringify(C.examDetails("# x\n\n## Exam details (required)\n\nexam title: Final\ncourse: EEC 1\nterm: Winter 2027\nbooklets: (set in GradeLoop Print)\n\n## Questions\n")) === JSON.stringify({ course: "EEC 1", term: "Winter 2027", title: "Final" }));
  const fmt = v(c => { c.services = { format_only: true, print: false, ai_solutions: false, ai_rubrics: false, scan_in: false, grade: false, ai_grading: false, return: false }; c.privacy.delete_scans_on = ""; c.exam.printing.paper = ""; });
  check("9d the format-only path: only Name, the exam file and the exam folder are required", JSON.stringify(C.missing(fmt).map(m => m.label)) === "[]" && JSON.stringify(C.missing(v(c => { c.services.format_only = true; c.persona.name = ""; })).map(m => m.label)) === '["Name"]');

  let pass = true;
  console.log("GradeLoop check-in test, from the files in", ROOT);
  for (const r of results) { console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name}${r.detail && !r.ok ? "\n        " + r.detail : ""}`); pass = pass && r.ok; }
  console.log(pass ? `\nPASS (${results.length} checks)` : `\nFAIL (${results.filter(r => !r.ok).length} of ${results.length} checks failed)`);
  process.exit(pass ? 0 : 1);
})().catch(e => { console.log("FAIL  the test stopped: " + (e && e.stack || e)); process.exit(1); });
