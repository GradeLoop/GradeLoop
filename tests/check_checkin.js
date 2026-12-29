// Check the check-in (gl_checkin.js, GradeLoop_checkin.html) and its four fields in the record of use (gl_record_of_use.js).
//
//   cd <the GradeLoop folder>
//   node tests/check_checkin.js
//
// Needs Node 18 or later; nothing else. Step: the check-in. Invariants: 1, 4, 6 and 9. Design of record:
// docs\CHECKIN_DESIGN_v2_2026-12-15.md. Invented data only (the invented student "Ada Example", ID 990012345).
// The rules are tested from gl_checkin.js; the page is checked from its source; this test runs no browser. Folder
// handles are an in-memory stand-in with the methods the page uses (getDirectoryHandle, getFileHandle, keys, isSameEntry).
//
// Each planted fault of the design's done-when 8 makes a check below fail: a key in checkin.json (6a, 6c); a class-list
// name in it (6b); a protection off without the record of use noting it (4b); the same chat assistant for solutions
// and rubric items (2e); Review keeping an emptying change (7c); Graders accepting 0 (5a); Select this folder going
// green for another folder (4d); a red element left while Next is available (3b).
// It ends with PASS or FAIL, one line per check.
"use strict";
const fs = require("fs"), path = require("path");
const ROOT = path.resolve(__dirname, "..");
const C = require(path.join(ROOT, "gl_checkin.js")), GLR = require(path.join(ROOT, "gl_record_of_use.js"));
const page = fs.readFileSync(path.join(ROOT, "GradeLoop_checkin.html"), "utf8");
const results = [];
const check = (name, ok, detail = "") => results.push({ name, ok: !!ok, detail });
const NAME = "Ada Example", ID = "990012345";
const CLASS = `Student,ID,SIS User ID,SIS Login ID,Section\n"Example, Ada",1201,${ID},aexample,EEC 001 A01\n"Sample, Ben",1202,990012346,bsample,EEC 001 A01\n`;
const NOW = new Date("2026-12-15T21:20:00Z");

// A full check-in, as the pages fill it (invented instructor), on the ENG 6 example's details
function filled() {
  const c = C.blank();
  Object.assign(c.persona, { name: "A. Instructor", institution: "UC Davis", department: "ECE", chat_assistants: ["Claude", "Gemini"], learning_system: "canvas" });
  Object.assign(c.exam, { source: "author", kind: "exam", file: "author/author_input.md", course: "Engineering 6", term: "Winter 2020", title: "Engineering 6 Final Examination", folder_name: "Engineering6_FinalExamination_WQ2020" });
  Object.assign(c.exam.printing, { students: 60, extra_copies: 2 });
  return C.fillDefaults(C.settle(c));
}
const v = f => { const c = filled(); f(c); return C.settle(c); };
const raw = f => { const c = filled(); f(c); return c; };      // as the page holds it while typing, before a save settles it
const leaves = (o, p = "", out = {}) => { if (o && typeof o === "object" && !Array.isArray(o)) { for (const k of Object.keys(o)) leaves(o[k], p ? p + "." + k : k, out); } else out[p] = o; return out; };
// the in-memory stand-in for the browser's folder handles
class Dir { constructor(name) { this.name = name; this.items = new Map(); this.kind = "directory"; }
  async getDirectoryHandle(n, o = {}) { if (!this.items.has(n)) { if (!o.create) throw Object.assign(new Error("NotFound"), { name: "NotFoundError" }); this.items.set(n, new Dir(n)); } return this.items.get(n); }
  async getFileHandle(n, o = {}) { if (!this.items.has(n)) { if (!o.create) throw Object.assign(new Error("NotFound"), { name: "NotFoundError" }); this.items.set(n, { kind: "file", data: "" }); }
    const f = this.items.get(n); return { createWritable: async () => ({ write: async d => { f.data = typeof d === "string" ? d : await d.text(); }, close: async () => {} }) }; }
  async isSameEntry(other) { return other === this; }
  async *keys() { yield* this.items.keys(); } }
const file = (name, text) => ({ name, text: async () => text });
const sub = (d, n) => (d && d.items.get(n)) || new Dir("(missing)");      // a folder the check expects, or an empty stand-in, so a missing one fails its check

(async () => {
  // 1. Coming in: the person's state decides, without asking
  // The door (design 2a, section 1) replaces state a's one button: nothing handed over shows the door's two buttons
  check("1a state a: nothing handed over from the door: Welcome, with the door's two buttons",
    /go\("welcome"\);\n\}\)\(\);/.test(page) && /<h1 tabindex="-1">Welcome to GradeLoop\.<\/h1>/.test(page) && /<button id="bYes">Yes: open it<\/button><button class="quiet" id="bNo">No: help me make one<\/button>/.test(page));
  // Assessments in GradeLoop (design 2a, section 2) replaces Which exam?: the list is GLC.yourExams, newest first (check_entrance Y1 to Y4)
  check("1b state b: Assessments in GradeLoop, with Check in an assessment first, the list (read again each time it is shown, newest first), Only format an exam, the folder's name and Change",
    page.indexOf('id="bNew">Check in an assessment') < page.indexOf('id="examList"') && page.indexOf('id="examList"') < page.indexOf('id="bFormat">Only format an exam')
    && /if \(v === "which"\) listExams\(\);/.test(page) && /withCheckin\.sort\(\(a, b\) => b\.at - a\.at\)/.test(fs.readFileSync(path.join(ROOT, "gl_checkin.js"), "utf8")) && page.includes("No exams in this folder yet.")
    && /GradeLoop's working folder is <b id="parentName"><\/b> <button class="quiet small" id="bChangeParent">Change<\/button>/.test(page));
  // the board (design 2a, section 4) renames Change a few entries "Update the agreement"
  check("1c state c: an exam with a checkin.json opens its board, you are here from the assessment folder's state, with Update the agreement",
    /h\.getFileHandle\("checkin\.json"\)/.test(page) && /async function openExam[\s\S]*?GLW\.examStatus\(dir\)[\s\S]*?go\("board"\)/.test(page) && page.includes('id="bToChange">Update the agreement'));
  check("1d state d: Only format an exam is the one-page path", /\$\("bFormat"\)\.onclick[\s\S]*?format_only: true[\s\S]*?go\("format"\)/.test(page) && JSON.stringify(C.route(v(c => c.services.format_only = true))) === '["format"]');

  // 2. Routes; every answer survives Save and reopening
  const r = f => C.route(v(f));
  check("2a each route shows only its pages: all on; no student work skips Student privacy; Scan in off skips Before Scan in; Grade off skips Grading",
    JSON.stringify(C.route(filled())) === '["services","persona","privacy","exam","before","grading"]'
    && JSON.stringify(r(c => Object.assign(c.services, { scan_in: false, grade: false, ai_grading: false, return: false }))) === '["services","persona","exam"]'
    && !r(c => c.services.scan_in = false).includes("before") && !r(c => c.services.grade = false).includes("grading"));
  check("2b the booklet counts only this route's pages: \"Page N of M\"", JSON.stringify(C.booklet(filled(), "exam")) === '{"show":true,"n":4,"m":6}' && /`Page \$\{Math\.min\(n, m\)\} of \$\{m\}`/.test(page));
  const text = C.serialize(filled(), { now: NOW }), o = JSON.parse(text), back = C.load(text);
  const DESIGN_FIELDS = ["persona.name", "persona.institution", "persona.department", "persona.chat_assistants", "persona.learning_system", "persona.learning_system_other",
    "services.format_only", "services.print", "services.ai_solutions", "services.ai_rubrics", "services.scan_in", "services.grade", "services.ai_grading", "services.return",
    "privacy.level", ...C.PROTECTIONS.map(p => "privacy." + p[0]), "exam.file", "exam.course", "exam.term", "exam.title", "exam.folder_name", "exam.page2.signed_statement",
    "exam.page2.scratch_page", "exam.printing.students", "exam.printing.extra_copies", "exam.printing.paper", "exam.printing.booklets",
    "grading.grade_in", "grading.gradescope", "grading.ai.service", "grading.ai.region", "grading.ai.model",
    "grading.scoring", "grading.solutions_by", "grading.rubric_items_by", "return.learning_system", "agreement"];
  const has = p => { let x = o; for (const k of p.split(".")) { if (!x || typeof x !== "object" || !(k in x)) return false; x = x[k]; } return true; };
  check("2c checkin.json is format 2 and holds every field the design names, and none it removed", o.format === "gradeloop-checkin-2" && DESIGN_FIELDS.every(has)
    && !has("persona.canvas") && !has("privacy.delete_scans_on") && !has("grading.graders_see") && !("graders" in o.grading), DESIGN_FIELDS.filter(p => !has(p)).join(", "));
  const la = leaves(filled()), lb = leaves(back), diffs = Object.keys(la).filter(k => !/^saved_/.test(k) && JSON.stringify(la[k]) !== JSON.stringify(lb[k]));
  check("2d every answer is read back unchanged after Save, and the sum and Return's learning system are written", !diffs.length && o.exam.printing.booklets === 62 && o.return.learning_system === "canvas", diffs.join(", "));
  const sf = C.startFrom(text, { ...C.blank().services, ai_grading: false }, { folder: "EEC1_Midterm_FQ2026", sha256: "a".repeat(64) });
  check("2e Start from the answers of: the later pages filled, Services kept as chosen, the exam's own fields empty, nothing signed",
    JSON.stringify(sf.persona) === JSON.stringify(back.persona) && sf.services.ai_grading === false && !sf.exam.file && !sf.exam.folder_name && sf.exam.printing.students == null
    && sf.exam.printing.paper === "legal" && sf.agreement === null && sf.started_from.exam_folder === "EEC1_Midterm_FQ2026");
  const later = JSON.parse(text); later.future_section = { x: 1 };
  check("2f fields of a later version are kept on save", JSON.parse(C.serialize(C.load(later), { now: NOW })).future_section.x === 1);
  check("2g rows follow the answers: chat assistants only when solutions, rubrics or Check the questions needs one; Students see grades in only with Return",
    C.show.chats(filled()) && !C.show.chats(v(c => { c.services.ai_solutions = c.services.ai_rubrics = false; c.privacy.level = "custom"; c.privacy.check_questions = false; }))
    && C.show.learningSystem(filled()) && !C.show.learningSystem(v(c => c.services.return = false)));

  // 3. Red until done; Next held while anything is red; Paper starts on Legal
  const b0 = C.blank(), ui0 = {}, uiAll = { created: true, scans: true };
  const keys = (c, pg, u) => C.reds(c, pg, u).map(x => x.key).join(",");
  check("3a a new check-in: Name red on Persona, and the chat assistants (AI help with solutions and rubrics needs two, ruling of 16:52); the exam file, Create, students and extra copies red on Exam Profile; Select this folder red on Before Scan in, for the scans only: nothing asks about a class list (E178); Paper on Legal",
    keys(b0, "persona", ui0) === "persona.name,persona.chat_assistants" && keys(b0, "services", ui0) === "exam.kind" && keys(b0, "exam", ui0) === "exam.source,exam.printing.students,exam.printing.extra_copies,create" && keys({ ...b0, exam: { ...b0.exam, source: "author" } }, "exam", ui0) === "exam.file,exam.printing.students,exam.printing.extra_copies,create"
    && keys(b0, "before", ui0) === "scans" && !/<b>The class list\.<\/b>|data-select="classlist"|locClass/.test(page) && b0.exam.printing.paper === "legal" && !/<option value=""><\/option>/.test(page));
  // 3a2 (André Knoesen, 18:36): 1.2's behaviour pinned. A check-in from before this release has no exam.source: it loads as
  // Author and an exam, shows exactly 1.2's reds on the exam page, and its agreement's AI line is 1.2's, word for word.
  { const old = JSON.parse(C.serialize(C.settle(C.blank()), { now: NOW })); delete old.exam.source; delete old.exam.kind; delete old.grading.ai_use;
    const o = C.load(old), f12 = JSON.parse(C.serialize(filled(), { now: NOW })); delete f12.exam.source; delete f12.exam.kind; delete f12.grading.ai_use;
    const line = l => l.text, ag = C.agreementLines(f12).will.map(line).find(t => /AI-assisted grading/.test(t));
    const pf = v(c => { c.exam.source = "prepared_folder"; c.exam.file = ""; });
    check("3a2 a check-in from before this release: Author and an exam; exactly 1.2's reds on the exam page; the agreement's AI line as 1.2 wrote it. On the prepared route, the exam file and the figures question are neither shown nor red",
      o.exam.source === "author" && o.exam.kind === "exam" && keys(o, "exam", ui0) === "exam.file,exam.printing.students,exam.printing.extra_copies,create"
      && ag === "Use Amazon Bedrock (us-west-2), model us.anthropic.claude-opus-4-8, for AI-assisted grading."   // changed on purpose (20:52): retention is the instructor's commitment, under You will
      && !C.show.examFile(pf) && !C.reds(pf, "exam", uiAll).some(x => x.key === "exam.file") && C.show.examFile(filled()), keys(o, "exam", ui0) + " | " + ag); }
  const states = [b0, filled(), v(c => c.persona.name = ""), v(c => c.grading.rubric_items_by = c.grading.solutions_by), v(c => c.grading.ai.model = "x")];
  const uis = [{}, uiAll, { created: true }, { created: true, scans: true }, { fileChosen: true }];
  check("3b Next is available exactly when nothing on the page is red, on every page, in every state tried", states.every(c => uis.every(u => ["services", "persona", "privacy", "exam", "before", "grading", "format"]
    .every(pg => C.nextAvailable(c, pg, u) === (C.reds(c, pg, u).length === 0)))) && !C.nextAvailable(filled(), "exam", {}) && C.nextAvailable(filled(), "exam", uiAll));
  check("3c a chosen exam file is green before Create copies it; the filled check-in has no red on any page", !C.reds(b0, "exam", { fileChosen: true }).some(x => x.key === "exam.file")
    && ["services", "persona", "privacy", "exam", "before", "grading"].every(pg => !C.reds(filled(), pg, uiAll).length));
  const reqs = new Set([...page.matchAll(/data-req="([^"]+)"/g)].map(m => m[1]));
  const allRedKeys = new Set(); for (const c of states) for (const u of uis) for (const pg of ["persona", "exam", "before", "grading", "format"]) for (const x of C.reds(c, pg, u)) allRedKeys.add(x.key);
  check("3d the page: every red the rules can give has an element that turns red and green; Next held by the page's one state; red and green from it",
    [...allRedKeys].every(k => reqs.has(k)) && /if \(btn\) GLW\.hold\(btn, GLC\.holdLine\(st\.reds\), /.test(page)
    && /const pg = sec\.dataset\.section, st = GLC\.pageState\(C, pg, ui\);/.test(page) && /GLW\.need\(el, k === "red" \? "need" : k === "green" \? "isdone" : ""\)/.test(page)
    && !/\(required\)|Choose one/.test(page), [...allRedKeys].filter(k => !reqs.has(k)).join(", "));

  // 3d2 (coordinator, 18:41): a filled check-in on the prepared route has no red on any page, and Register the exam makes the
  // folder with no exam file in it: the hidden fields are not still required
  { const pf = v(c => { c.exam.source = "prepared_folder"; c.exam.file = ""; c.exam.figures = null; c.exam.solved_by = { who: "me" }; c.exam.drafted_by = { who: "Claude" }; });
    const pd = new Dir("GradeLoop exams"); let made = null; try { made = await C.createExam(pd, C.folderName(pf), pf, null, { now: NOW }); } catch (e) { made = { error: e }; }
    const d = made && made.dir ? pd.items.get(made.dir.name) : null;
    check("3d2 a filled check-in on the prepared route (no exam file, no figures answer): no red on any page; Register the exam makes the folder with no exam file",
      ["services", "persona", "privacy", "exam", "before", "grading"].every(pg => !C.reds(pf, pg, uiAll).length) && !made.error && d && d.items.has("checkin.json")
      && [...sub(d, "author").items.keys()].length === 0 && JSON.parse(d.items.get("checkin.json").data).exam.source === "prepared_folder", made && made.error && made.error.message); }
  // F1 of 21:50 (reading 4, P5): the saved checkin.json of a prepared-route exam holds no scoring, no "solved by" and no
  // "drafted by" from the check-in's hidden controls, whether the exam is registered or saved again after the page set them;
  // on the Author route they are still saved
  { const pf = v(c => { c.exam.source = "prepared_folder"; c.exam.file = ""; c.exam.figures = null; c.services.grade = true; c.grading.grade_in = "gradeloop"; c.services.ai_solutions = true; c.services.ai_rubrics = true; });
    const pd = new Dir("GradeLoop exams"); let made = null; try { made = await C.createExam(pd, C.folderName(pf), pf, null, { now: NOW }); } catch (e) { made = { error: e }; }
    const d = made && made.dir ? pd.items.get(made.dir.name) : null, saved = d ? JSON.parse(d.items.get("checkin.json").data).grading : {};
    const again = JSON.parse(C.serialize(C.fillDefaults({ ...pf, grading: { ...pf.grading, scoring: "subtract", solutions_by: "Claude", rubric_items_by: "Gemini" } }), { now: NOW })).grading;
    const au = JSON.parse(C.serialize(C.fillDefaults(v(c => { c.services.grade = true; c.grading.grade_in = "gradeloop"; c.grading.scoring = "subtract"; })), { now: NOW })).grading;
    const none = g => !("scoring" in g) && !("solutions_by" in g) && !("rubric_items_by" in g);
    check("F1-2150 the saved checkin.json on the prepared route holds no grading.scoring, solutions_by or rubric_items_by (registered, and saved again after they were set); on the Author route scoring is saved",
      d && none(saved) && none(again) && au.scoring === "subtract" && typeof au.solutions_by === "string", JSON.stringify({ saved, again, au: au.scoring }));
    const lines = C.agreementLines ? C.agreementLines(C.load(d.items.get("checkin.json").data)) : null;
    check("F1-2150 the prepared route's agreement does not state a scoring taken from the hidden control",
      !lines || [...lines.will].some(x => x.text === "Score with the rubrics of your prepared folder, as you approve them on Bring in your exam.") && ![...lines.will].some(x => /start at 0|start at full marks/.test(x.text)), lines ? JSON.stringify(lines.will.map(x => x.text)) : ""); }
  // 3e (B4c, André Knoesen 15:14 and 18:36): the AI choice per kind, kept in step with 1.2's fields
  // 1.4 (C9, E40): categorizing and suggesting run together on one service and model; only reading may differ
  { const c = filled(); C.aiChange(c, "ai_reading", false); C.aiChange(c, "ai_categorizing_service", "anthropic");
    const u = c.grading.ai_use, said = c => C.agreementLines(c).will.map(x => x.text).filter(t => /model/.test(t));
    const r = filled(); C.aiChange(r, "ai_reading_service", "anthropic"); C.aiChange(r, "ai_suggesting_service", "anthropic"); C.aiChange(r, "ai_categorizing_service", "bedrock");
    const ur = r.grading.ai_use, lines = said(r);
    const n = filled(); C.aiChange(n, "ai_scope", "none");
    check("3e the AI choice: each kind on or off (grading.ai_use); categorizing and suggesting on one service and model, reading on its own (C9); a kind off names none; the agreement one line per kind when the services differ; scope None turns AI off",
      u.scope === "all" && JSON.stringify(u.reading) === '{"on":false}' && u.categorizing.service === "anthropic" && u.suggesting.service === "anthropic" && u.categorizing.region === null && said(c).length === 1
      && lines.length === 3 && /: use the Anthropic API, model \S+\.$/.test(lines[0]) && lines.slice(1).every(t => /: use Amazon Bedrock \(us-west-2\), model \S+\.$/.test(t))
      && ur.reading.service === "anthropic" && ur.categorizing.service === "bedrock" && ur.suggesting.service === "bedrock" && ur.categorizing.model === ur.suggesting.model
      && n.grading.ai_use.scope === "none" && n.services.ai_grading === false, JSON.stringify(u) + " | " + JSON.stringify(ur) + " | " + lines.join(" / ")); }
  // 4. Create makes nothing when refused; Select this folder turns green only for the right folder
  const tryCreate = async (...a) => { try { return await C.createExam(...a); } catch (e) { return { error: e }; } };
  const p1 = new Dir("GradeLoop exams"), r1 = await tryCreate(p1, C.folderName(filled()), filled(), file("author_input.md", "# exam"), { now: NOW });
  const made = p1.items.get(r1.dir && r1.dir.name) || new Dir("none");
  check("4a Create makes the folder with author, scans and classlist, the copy and checkin.json (format 2), and no assessment folder", !r1.error && ["author", "scans", "classlist", "checkin.json"].every(n => made.items.has(n))
    && !made.items.has("exam") && sub(made, "author").items.has("author_input.md") && JSON.parse(made.items.get("checkin.json").data).format === "gradeloop-checkin-2");
  const p2 = new Dir("GradeLoop exams"), r2 = await tryCreate(p2, "EEC1_Final_WQ2027", v(c => c.exam.title = "key: sk-ant-api03-" + "z".repeat(40)), file("final.tex", "x"), { now: NOW });
  check("4b answers that would be refused: Create makes no folder and copies nothing", !!r2.error && !!r2.error.forbidden && p2.items.size === 0);
  const p3 = new Dir("GradeLoop exams"), long60 = "A".repeat(30) + "_" + "b".repeat(29), r3 = await tryCreate(p3, long60, v(c => c.exam.title = "T".repeat(60)), null, { now: NOW });
  check("4c a long folder name (60 characters) and a long title (60) create and save; no catch-all for long strings", !r3.error && JSON.parse(r3.text).exam.folder_name === long60);
  const ex = new Dir("Engineering6_FinalExamination_WQ2020"), scans = await ex.getDirectoryHandle("scans", { create: true }), other = new Dir("scans"), cls = await ex.getDirectoryHandle("classlist", { create: true });
  check("4d Select this folder: green for this exam's own folder, never for another folder of the same name or the other job's folder",
    await C.folderConfirmed(scans, scans) && !(await C.folderConfirmed(other, scans)) && !(await C.folderConfirmed(cls, scans)) && !(await C.folderConfirmed(null, scans))
    && /ui\[which\] = await GLC\.folderConfirmed\(got, want\)/.test(page) && /GLW\.pick\("folder", \{ startIn: want/.test(page));
  check("4e Before Scan in: Select this folder replaces Copy this location and Open the folder; Got it, next held until it is green",
    (page.match(/>Select this folder</g) || []).length === 1 && !/Copy this location|Open the folder/.test(page) && page.includes("A window opens at the scans folder. <b>Add nothing now: just press Select Folder.</b>"));

  // 5. Graders: changed on purpose (E106). The check-in asks nothing about them; Who grades, on Bring in your exam, does
  const old14 = n => { const o = JSON.parse(C.serialize(filled(), { now: NOW })); o.grading.graders = { count: n, instructor_grades: true }; o.grading.graders_see = "reading"; return o; };
  check("5a the check-in asks nothing about graders: no field, no problem, no line in the agreement, no token on the board", !/g_count|g_you|g_see|Other graders see|You grade too/.test(page) && !("graders" in C.blank().grading) && !("graders_see" in C.blank().grading)
    && !C.problems(filled(), "grading").length && !C.agreementLines(filled()).you.some(x => /grade;|You grade\.|package/.test(x.text)) && !C.board(filled()).tokens.some(t => /grade/i.test(t) && /You/.test(t)));
  check("5b an older file's values stay as they are, whatever they are, change no answer and are no change to review", [0, 1, 3].every(n => { const o = old14(n), c = C.load(JSON.stringify(o)), again = JSON.parse(C.serialize(c, { now: NOW }));
    return again.grading.graders.count === n && again.grading.graders_see === "reading" && C.nextAvailable(c, "grading", uiAll) && JSON.stringify(C.agreementLines(c)) === JSON.stringify(C.agreementLines(filled())) && !C.diff(JSON.stringify(o), JSON.stringify(filled())).some(x => /graders/.test(x.path)); }));

  // 6. The record of use: four fields; the summary shows no name
  const signed = v(c => { c.privacy.level = "custom"; c.privacy.names_check = false; c.agreement = { signed_by: "A. Instructor", signed_at: "2026-12-15T19:02:31-08:00", sha256: "0".repeat(64) }; });
  const st = JSON.parse(C.serialize(signed, { now: NOW })), f = GLR.facts({ checkin: st, version: "test", browser: "TestBrowser/1.0", madeAt: "2026-12-15T22:00:00Z" });
  const html = GLR.recordHTML(f), sum = GLR.bugSummary(f), tbl = (html.match(/<h2>Check-in<\/h2>[\s\S]*?<\/table>/) || [""])[0];
  check("6a record: the check-in saved (time, by whom), the privacy level, each protection off, the agreement signed (time, by whom), dates written for people",
    tbl.includes(`Check-in saved</td><td>${GLR.humanDate(st.saved_at)}, by A. Instructor`) && /Privacy level<\/td><td>custom/.test(tbl) && /Protections off<\/td><td>Look for names in answers<\/td>/.test(tbl)
    && tbl.includes("Agreement signed</td><td>Tuesday 15 December 2026, 7:02 PM, by A. Instructor"));
  check("6b four rows and nothing else new; no delete date", tbl.split("<tr>").length - 1 === 4 && JSON.stringify(GLR.SUMMARY_FIELDS.checkin) === JSON.stringify(["checkin_saved_at", "privacy_level", "protections_off", "agreement_signed_at"]) && !/delete/i.test(tbl));
  check("6c the summary: the four fields, no name", [`checkin_saved_at: ${st.saved_at}`, "privacy_level: custom", "protections_off: Look for names in answers\n", "agreement_signed_at: 2026-12-15T19:02:31-08:00"].every(x => sum.includes(x))
    && !/Instructor|by /.test(sum.split("check-in")[1] || "x") && /no names/.test(sum.split("\n")[0]));
  const offRec = GLR.checkinFacts(st).protections_off, wantOff = C.privacyState(C.load(st)).off.map(x => x.label);
  check("4b-record every protection that is off is noted in the record of use, and only those", JSON.stringify(offRec) === JSON.stringify(wantOff)
    && ["check_questions", "one_class_list", "keep_scans"].every(k => GLR.checkinFacts(v(c => { c.privacy.level = "custom"; c.privacy[k] = false; })).protections_off.length === 1));

  // 7. A format 1 checkin.json opens and saves as format 2 (the shape of the test folder's file from André Knoesen's
  // run: the format 1 writer's own output, with the empty grader row of finding 18; invented values)
  const f1 = { format: "gradeloop-checkin-1", saved_at: "2026-12-15T19:02:31-08:00", saved_by: "A. Instructor", started_from: null,
    persona: { name: "A. Instructor", institution: "UC Davis", department: "ECE", chat_assistants: ["Claude", "Gemini"], learning_system: "canvas", learning_system_other: "", canvas: { course_address: "", assignment_name: "Final" } },
    services: { format_only: false, print: true, ai_solutions: true, ai_rubrics: true, scan_in: true, grade: true, ai_grading: true, return: true },
    privacy: { level: "maximum", check_questions: true, names_check: true, hold_unsure: true, ai_keeps_nothing: true, one_class_list: true, keep_scans: true, delete_scans_on: "2027-09-15" },
    exam: { file: "exam/author_input.md", course: "Engineering 6", term: "Winter 2020", title: "Engineering 6 Final Examination", folder_name: "Engineering6_Engineering6FinalExamination_WQ2020",
      page2: { signed_statement: true, scratch_page: true, instructions: "" }, printing: { students: 60, extra_copies: 2, paper: "legal", booklets: 62 } },
    grading: { grade_in: "gradeloop", gradescope: null, ai: { service: "bedrock", region: "us-west-2", model: "us.anthropic.claude-opus-4-8" }, graders: [{ name: "", questions: [] }],
      graders_see: "reading_and_suggestions", scoring: "add", solutions_by: "Claude", rubric_items_by: "Gemini" },
    return: { learning_system: "canvas" }, agreement: { signed_by: "A. Instructor", signed_at: "2026-12-15T19:03:10-08:00", sha256: "1".repeat(64) } };
  const up = JSON.parse(C.serialize(C.load(JSON.stringify(f1)), { now: NOW }));
  const up2 = C.load({ ...f1, grading: { ...f1.grading, graders: [{ name: "A. Grader", questions: [1] }, { name: "", questions: [] }] } });
  check("7a a format 1 file opens and saves as format 2: the removed fields gone, the grader list a count (at least 1), everything format 2 uses kept",
    up.format === "gradeloop-checkin-2" && !("canvas" in up.persona) && !("delete_scans_on" in up.privacy) && up.grading.graders.count === 1 && up.grading.graders.instructor_grades === true
    && up2.grading.graders.count === 2 && up.exam.printing.booklets === 62 && up.persona.name === "A. Instructor" && up.grading.rubric_items_by === "Gemini" && up.agreement.sha256 === "1".repeat(64));

  // Never in checkin.json (rule 11), Review changes, the agreement, the local model, the Gradescope route
  const refuse = (fn, opts) => { try { C.serialize(v(fn), { now: NOW, ...opts }); return false; } catch (e) { return !!e.forbidden; } };
  check("6a-key an API key is refused, in any field: an Anthropic key, an AWS key, a Bedrock key, a field named key",
    refuse(c => c.exam.title = "sk-ant-api03-" + "x".repeat(40)) && refuse(c => c.grading.ai.model = "AKIA" + "ABCDEFGHIJKLMNOP")
    && refuse(c => c.persona.department = "ABSK" + "Q".repeat(60)) && refuse(c => c.grading.ai.api_key = "abc123secret"));
  const names = C.classListNames(CLASS);
  check("6b-class a name or ID from the class list is refused (read in memory only)", refuse(c => c.persona.department = NAME, { classNames: names }) && refuse(c => c.exam.title = `Ask ${ID} first`, { classNames: names })
    && !refuse(c => c.exam.course = "EEC 001 A01", { classNames: names }) && !refuse(() => {}, { classNames: names }));
  const reply = `Here:\n\`\`\`json\n${JSON.stringify({ ...o, grading: { ...o.grading, ai: { ...o.grading.ai, key: "sk-ant-" + "y".repeat(30) } } })}\n\`\`\``;
  check("6c-reply a chat assistant's reply holding a key is refused before anything is shown", C.forbidden(C.parseReply(reply)).length > 0);
  check("6d-path a full path outside the assessment folder is refused", refuse(c => c.exam.file = "C:\\Users\\someone\\exam.tex") && refuse(c => c.exam.file = "../other/exam.tex") && !refuse(() => {}));
  const same = v(c => { c.grading.solutions_by = "Claude"; c.grading.rubric_items_by = "Claude"; });
  check("2e-chat the two-chat rule: the same chat assistant for solutions and rubric items is red, \"Pick two different chat assistants.\"",
    C.twoChatClash(same) && !C.nextAvailable(same, "grading", uiAll) && C.problems(same, "grading").some(x => x.text === "Pick two different chat assistants."));
  const saved = C.load(text), prop = JSON.parse(text);
  prop.persona.department = "EE"; prop.privacy.level = "custom"; prop.privacy.keep_scans = false; prop.persona.name = "";
  const rows = C.diff(saved, prop), row = k => rows.find(x => x.path === k);
  check("7b-review only the entries that changed; lowering starts off; an emptying change cannot be kept, even switched on",
    rows.length === 4 && row("persona.department").keep && !row("privacy.level").keep && !row("privacy.keep_scans").keep && row("persona.name").note === "Required: fill this in on Persona.");
  check("7c-review Review keeps no change that empties a required field", C.applyChanges(saved, prop, rows.map(x => ({ ...x, keep: true }))).persona.name === "A. Instructor"
    && C.applyChanges(saved, prop, rows).persona.department === "EE");
  const L = C.agreementLines(filled()), all = [...L.will, ...L.you];
  // changed on purpose (E110): nothing is signed about what an AI provider keeps
  check("8a the agreement lists the saved answers: 62 booklets on Legal, Bedrock us-west-2; no line about what the service keeps; no delete-date line",
    all.some(x => /print 62 booklets on Legal paper/.test(x.text)) && all.some(x => /^Use Amazon Bedrock \(us-west-2\), model us\.anthropic\.claude-opus-4-8, for AI-assisted grading\.$/.test(x.text))
    && !all.some(x => /retention|keeps? nothing/.test(x.text))
    && !all.some(x => /Delete the full scans/.test(x.text)));
  // two protections made true (André Knoesen, 20:47 and 20:52)
  const oldC = C.load(JSON.stringify({ ...JSON.parse(C.serialize(filled(), { now: NOW })), privacy: { level: "custom", check_questions: true, names_check: true, hold_unsure: false, ai_keeps_nothing: true, one_class_list: true, keep_scans: true } }));
  check("8d \"Hold back unsure pages\" is gone: not a protection, not on the check-in page, not in the agreement; a check-in saved with hold_unsure loads without error, counts four, and is saved again without the key",
    !GLR.PROTECTIONS.some(([k]) => k === "hold_unsure") && GLR.PROTECTIONS.length === 4 && !/hold_unsure|Hold back unsure|unsure pages/i.test(page)
    && !all.some(x => /unsure/i.test(x.text)) && !("hold_unsure" in oldC.privacy) && C.privacyState(oldC).onCount === 4 && !/hold_unsure/.test(C.serialize(oldC, { now: NOW })));
  // changed on purpose (E110): the protection "keeps nothing" is gone. An older file keeps its stored value, which nothing reads
  check("8e the protections are four: \"keeps nothing\" is on no page and in no agreement; an older file's stored value stays in the file, changes no answer, is no change to review, and Level follows the four",
    !GLR.PROTECTIONS.some(([k]) => k === "ai_keeps_nothing") && !("ai_keeps_nothing" in C.blank().privacy) && !/ai_keeps_nothing|set to keep nothing/.test(page) && [true, false].every(val => {
      const o = C.load(JSON.stringify({ ...JSON.parse(C.serialize(filled(), { now: NOW })), privacy: { level: val ? "maximum" : "custom", check_questions: true, names_check: true, ai_keeps_nothing: val, one_class_list: true, keep_scans: true } }));
      return o.privacy.level === "maximum" && JSON.parse(C.serialize(o, { now: NOW })).privacy.ai_keeps_nothing === val && C.diff(JSON.stringify(o), JSON.stringify(filled())).every(x => !/keeps/.test(x.path))
        && JSON.stringify(C.agreementLines(o)) === JSON.stringify(C.agreementLines(filled())); }));
  const stored = { ...JSON.parse(C.serialize(filled(), { now: NOW })), privacy: { level: "custom", check_questions: true, names_check: true, ai_keeps_nothing: false, one_class_list: true, keep_scans: true } }, facts = GLR.checkinFacts(stored);
  const lev = (level, off) => GLR.checkinFacts({ ...stored, privacy: { ...stored.privacy, ...(level === undefined ? {} : { level }), ...(off ? { [off]: false } : {}) } });
  // changed on purpose (E121): the record says what GradeLoop did, and what the file said besides
  const allOn = f => f.privacy_level === "maximum" && !f.protections_off.length;
  check("8g a check-in that says Maximum with any one protection off: all four are on, as on the pages, and the one in the file is named beside it; any other stored level with all four on reads Maximum",
    C.PROTECTIONS.every(([k, l]) => { const f = lev("maximum", k), t = GLR.recordHTML(GLR.facts({ checkin: { ...stored, privacy: { ...stored.privacy, level: "maximum", [k]: false } } })); return allOn(f) && JSON.stringify(f.kept_on) === JSON.stringify([l]) && t.includes(`None. Every protection is on.<br>The check-in's file had these switched off; GradeLoop kept them on: ${l}.</td>`); }) && !lev("maximum").kept_on.length && ["custom", "", "high", null].every(v => lev(v).privacy_level === "maximum")
    && GLR.checkinFacts({ ...stored, services: { ...stored.services, format_only: true } }).privacy_level === "" && GLR.checkinFacts({ saved_at: "", privacy: {} }).privacy_level === "", JSON.stringify([lev("maximum", "keep_scans"), lev(null)]));
  const hw = kind => ({ ...stored, exam: { ...stored.exam, source: "prepared_folder", kind }, privacy: { level: "custom", check_questions: false, names_check: false, one_class_list: true, keep_scans: false } }), hf = [hw("homework"), hw("lab"), hw("exam")].map(x => [C.recordFields(x), GLR.checkinFacts(x)]);
  check("8h a homework or lab whose file has the two locked checks off: the record lists neither as off and names both as kept on, read raw or through the check-in; what may be off is listed; an exam lists all three",
    hf.every(([a, b]) => JSON.stringify(a) === JSON.stringify(b)) && hf.slice(0, 2).every(([a]) => a.privacy_level === "custom" && JSON.stringify(a.protections_off) === JSON.stringify(["Keep the files students handed in safe for grade challenges"]) && JSON.stringify(a.kept_on) === JSON.stringify(["Check the questions", "Look for names in answers"])) && hf[2][0].protections_off.length === 3 && hf[2][0].protections_off[2] === "Keep full scans safe for grade challenges" && !hf[2][0].kept_on.length, JSON.stringify(hf));
  check("8f the record of use works the level out from the four, never the stored one", facts.privacy_level === "maximum" && !facts.protections_off.length && GLR.checkinFacts({ ...stored, privacy: { ...stored.privacy, keep_scans: false } }).privacy_level === "custom", JSON.stringify(facts));
  check("8b each line links to the page that set it; the lines always true have no link", all.every(x => x.page === null ? /^Never send|^Keep a record of use/.test(x.text) : !!C.PAGE[x.page]));
  const sig = { signed_by: "A. Instructor", signed_at: "2026-12-15T19:02:31-08:00" }, ah = C.agreementHTML(filled(), sig), as = await C.sha256(ah);
  const a2 = filled(); a2.agreement = { ...sig, sha256: as }; const changed = C.load(C.serialize(a2, { now: NOW })); changed.exam.printing.students = 70;
  check("8c agreement.html: the title without the doubled course, signed \"Tuesday 15 December 2026, 7:02 PM\", no script; its sha256 matches; a change asks for a new signature",
    ah.includes("Your exam's agreement: Engineering 6 Final Examination, Winter 2020") && ah.includes("Signed by <b>A. Instructor</b>, Tuesday 15 December 2026, 7:02 PM.") && !/<script/i.test(ah)
    && (await C.agreementCurrent(C.load(C.serialize(a2, { now: NOW })), C.sha256)) && !(await C.agreementCurrent(changed, C.sha256)));
  check("8d the page: Sign waits for I agree; the old agreement.html is kept under its signing time", /GLW\.hold\(\$\("bSign"\), miss \|\| \(\$\("agree"\)\.checked \? "" : "Still to do: I agree"\)/.test(page) && /\$\("agree"\)\.onchange = signHold;/.test(page)
    && page.indexOf("agreement_${when}.html") > 0 && page.indexOf("agreement_${when}.html") < page.indexOf('GLW.writeFile(at, "agreement.html"'));
  check("8e the suggested folder name leaves out the doubled course (finding 11)", C.folderName(filled()) === "Engineering6_FinalExamination_WQ2020"
    && C.folderName(v(c => { c.exam.course = "EEC 1"; c.exam.title = "Final"; c.exam.term = "Winter 2027"; })) === "EEC1_Final_WQ2027");
  const namesPage = fs.readFileSync(path.join(ROOT, "GradeLoop_names.html"), "utf8");
  const LM = (namesPage.match(/const OLLAMA = "[^"]*", LOCAL_MODEL = "([^"]+)"/) || [])[1];
  const msg1 = (namesPage.match(/return "(Ollama is not running[^"]*)"/) || [])[1], msg2 = ((namesPage.match(/return `(Ollama is running, but the model[^`]*)`/) || [])[1] || "").replace(/\$\{LOCAL_MODEL\}/g, LM);
  check("A1 3b: \"Your job, before Check for names\", its three parts, and Check for names' two messages quoted exactly from GradeLoop_names.html",
    !!LM && !!msg1 && !!msg2 && page.includes("Your job, before Check for names") && ["Install it once:", "How it is used:", "What you will see if it is missing:"].every(t => page.includes(t))
    && page.includes(`"${msg1}"`) && page.includes(`"${msg2}"`));
  check("A2 the check-in connects to nothing and does not check the local model", /connect-src 'self' blob: data:;/.test(page) && !/11434|api\/tags|fetch\(|XMLHttpRequest/.test(page));
  check("A3 You will: Install Ollama and qwen2.5vl:7b before Check for names, with Look for names on", L.you.some(x => x.text === "Install Ollama and qwen2.5vl:7b before Check for names." && x.page === "privacy")
    && !C.agreementLines(v(c => { c.privacy.level = "custom"; c.privacy.names_check = false; })).you.some(x => /Install Ollama/.test(x.text)));
  const gs = v(c => c.grading.grade_in = "gradescope");
  check("B6 Gradescope hides the AI rows, Graders, Other graders see, Rubric scoring and the two solution rows",
    !C.show.aiService(gs) && !C.show.gradeloopRoute(gs) && !C.show.solutionsBy(gs) && !C.show.rubricItemsBy(gs) && C.show.gradeloopRoute(filled()));

  // E1 to E3: Create puts the exam file where Print's Author looks for it (André Knoesen, 16 December 2026, 04:40)
  const pA = new Dir("GradeLoop exams"), rA = await tryCreate(pA, "ENG6_Final_WQ2020", filled(), file("eng6_final_exam.md", "## Exam details\n"), { now: NOW });
  const pB = new Dir("GradeLoop exams"), rB = await tryCreate(pB, "EEC1_Final_WQ2027", filled(), file("Final exam.pdf", "%PDF"), { now: NOW });
  const dA = pA.items.get("ENG6_Final_WQ2020") || new Dir("none"), dB = pB.items.get("EEC1_Final_WQ2027") || new Dir("none");
  check("E1 Create makes author, scans and classlist and never exam, and puts the exam file in author only",
    !rA.error && !rB.error && [dA, dB].every(d => ["author", "scans", "classlist", "checkin.json"].every(n => d.items.has(n)) && !d.items.has("exam") && d.items.size === 4)
    && [...sub(dB, "author").items.keys()].join() === "Final exam.pdf" && sub(dB, "scans").items.size === 0 && sub(dB, "classlist").items.size === 0);
  check("E2 an .md file is the author input: saved as author/author_input.md, whatever its own name", [...sub(dA, "author").items.keys()].join() === "author_input.md"
    && C.authorName("Midterm.MD") === "author_input.md" && C.authorName("Final exam.pdf") === "Final exam.pdf");
  const fileOf = d => JSON.parse(d.items.get("checkin.json").data).exam.file;
  check("E3 exam.file names the place the file went, on Create and on a file chosen after Create (one rule, GLC.authorPath)",
    fileOf(dA) === "author/author_input.md" && fileOf(dB) === "author/Final exam.pdf" && C.authorPath("Final exam.pdf") === "author/Final exam.pdf"
    && /const f = examFile; try \{ const au = [^\n]*GLW\.writeFile\(au, GLC\.authorName\(f\.name\), f\); \} catch \(e\) \{[^\n]*return; \} if \(me !== turn\) return; C\.exam\.file = GLC\.authorPath\(f\.name\);/.test(page)
    && !/getDirectoryHandle\("exam"/.test(page) && !/"exam\/"/.test(page) && page.includes("copied into the assessment folder's author folder when you press Register the exam")      /* Create renamed Register the exam (design 2a, section 7) */);

  // F1 to F8: the work order of 05:50 and its addenda 1 to 5 (rulings 10 and 11)
  check("F1 the exam file window accepts exactly .pdf, .docx and .md, and photos of a handwritten draft (.jpg, .jpeg, .png, .heic; ruling of 21:03), on Your exam and the format-only page (one list, GLC.EXAM_FILE_TYPES)",
    JSON.stringify(Object.values(C.EXAM_FILE_TYPES).flat().sort()) === '[".docx",".heic",".jpeg",".jpg",".md",".pdf",".png"]' && (page.match(/accept: GLC\.EXAM_FILE_TYPES/g) || []).length === 1
    && /\$\("bFile"\)\.onclick = \$\("bFFile"\)\.onclick = pickExamFile;/.test(page) && !/\.tex"|\.txt"|text\/x-tex|text\/plain/.test(page));
  const INFO = "Your exam as it stands now, as a PDF or Word file, or photos of a handwritten draft. A rough draft is fine.\n"
    + "Where GradeLoop meets it: in Author, your chat assistant turns your exam into GradeLoop's format, and you check and finish every question there. Nothing is final until you approve the print file.\n"
    + "If your exam has figures, Author cuts them from a PDF. If you wrote the exam in Word, provide the Word file now and add a PDF of it in Author.\n"
    + "Already have GradeLoop's author file (.md)? If your chat assistant has already written it with GradeLoop's prompt, choose that file instead. Author then opens at its review step.";
  const boxes = [...page.matchAll(/<div class="([^"]*)" id="(\w+)" data-fileinfo role="note"><\/div>/g)], infoBtns = [...page.matchAll(/data-info="(\w+)" aria-expanded="false" aria-controls="\1">What file to provide<\/button>/g)];
  check("F2 What file to provide: on both pages, closed at start, opened and closed by its button, the text word for word",
    C.FILE_INFO.map(([b, t]) => b + t).join("\n") === INFO && boxes.length === 2 && boxes.every(m => m[1].split(" ").includes("hide")) && infoBtns.length === 2
    && infoBtns.map(m => m[1]).sort().join() === boxes.map(m => m[2]).sort().join() && /box\.classList\.toggle\("hide"\)/.test(page)
    && /el\.innerHTML = GLC\.FILE_INFO\.map\(\(\[b, t\]\) => `<p><b>\$\{esc\(b\)\}<\/b>\$\{esc\(t\)\}<\/p>`\)/.test(page));
  check("F3 the box is information only: no red element in it, and it does not hold Next", boxes.every(m => !/data-req/.test(m[0]))
    && JSON.stringify(C.reds(C.blank(), "exam", {})) === JSON.stringify(C.reds(C.blank(), "exam", {})) && !/fileInfo|FILE_INFO/.test(fs.readFileSync(path.join(ROOT, "gl_checkin.js"), "utf8").split("function reds")[1].split("function pageState")[0]));
  const visible = page.replace(/<!--[\s\S]*?-->/g, "").replace(/\/\*[\s\S]*?\*\//g, "").replace(/(^|[^:"'`])\/\/[^\n]*/g, "$1");
  check("F4 no Letter choice, and no choice of paper (E164); no visible text names an internal document (To-Do, a work order, a ruling, a finding)",
    !/<option[^>]*>[^<]*Letter/i.test(page) && !/exam\.printing\.paper/.test(page) && !/To-Do|work order|\bruling\b|\bfinding\b/i.test(visible));
  check("F5 the row is labelled Paper size and says Legal; a file that says letter is read, saved and agreed as Legal, and is told apart (E164)", page.includes('<span>Paper size</span><b id="paperSays">GradeLoop prints on Legal paper.</b>') && !C.REQUIRED.some(r => r[0] === "exam.printing.paper")
    && (() => { const l = JSON.parse(text); l.exam.printing.paper = "letter"; const t = JSON.stringify(l), o = C.load(t); return C.saidLetter(t) && !C.saidLetter(text) && o.exam.printing.paper === "legal" && JSON.parse(C.serialize(o, { now: NOW })).exam.printing.paper === "legal" && JSON.stringify(C.agreementLines(o)) === JSON.stringify(C.agreementLines(text)) && JSON.stringify(C.agreementLines(o)).includes("on Legal paper"); })()
    && C.LABEL["exam.printing.paper"][0] === "Paper size" && !/>Paper</.test(page));
  const kept = JSON.parse(C.serialize(C.load({ ...JSON.parse(text), exam: { ...JSON.parse(text).exam, page2: { signed_statement: true, scratch_page: true, instructions: "Show your work." } } }), { now: NOW }));
  check("F6 Instructions for students has left Your exam; the check-in no longer writes it, and a file that holds it keeps it on save",
    !/Instructions for students|e_ins|exam\.page2\.instructions/.test(page) && !("instructions" in C.blank().exam.page2) && !("instructions" in JSON.parse(C.serialize(filled(), { now: NOW })).exam.page2)
    && kept.exam.page2.instructions === "Show your work.");
  check("F7 the line beside Select this folder, word for word, with \"Add nothing now: just press Select Folder.\" in bold (H4)",
    page.includes('<span class="muted">A window opens at the scans folder. <b>Add nothing now: just press Select Folder.</b></span>'));
  const fnBody = n => (page.match(new RegExp("async function " + n + "\\([^)]*\\) \\{[\\s\\S]*?\\n\\}")) || [""])[0];
  check("F8 the check-in hands its assessment folder to the step pages: exam-folder set (and grade-package cleared) after Create, the format-only Create and opening an exam",
    /async function rememberExamFolder\(h\) \{ await GLW\.DB\.set\("exam-folder", h\); await GLW\.DB\.set\("grade-package", null\); \}/.test(page)
    && /dir = r\.dir;[^\n]*await rememberExamFolder\(dir\);/.test(fnBody("create")) && /dir = x\.h;[^\n]*await rememberExamFolder\(dir\);/.test(fnBody("openExam"))
    && /\$\("bFCreate"\)\.onclick = \(\) => create\("f_folder"\);/.test(page) && /\$\("bCreate"\)\.onclick = \(\) => create\("e_folder"\);/.test(page));

  // D5 to D10: the coordinator's work order of 21:35 (Certifier's certificate of 459433f, and the coordinator's walk-through)
  // 1. Buttons: the check-in's base styles come from gl_style.css, the stylesheet every page shares (To-Do item 9,
  // work order of 16 December, 11:05; replaces the byte copy of Print's first style block)
  const rule = (css, sel) => { const m = css.match(new RegExp("(?:^|\\n|\\}|;)\\s*" + sel.replace(/[.:]/g, "\\$&") + "\\s*\\{([^}]*)\\}")); return m ? m[1].trim() : null; };
  const styles = [...page.matchAll(/<style>([\s\S]*?)<\/style>/g)].map(m => m[1]), ownCss = styles.join("\n");
  const sheetPath = path.join(ROOT, "gl_style.css"), sheet = fs.existsSync(sheetPath) ? fs.readFileSync(sheetPath, "utf8") : "";
  check("D5 buttons: the check-in links gl_style.css once, before its own style block, and holds no base rule of its own",
    (page.match(/<link rel="stylesheet" href="gl_style\.css">/g) || []).length === 1 && page.indexOf('<link rel="stylesheet" href="gl_style.css">') < page.indexOf("<style>")
    && !!rule(sheet, "button") && ["body", "button", "button.quiet", "button:disabled"].every(sel => rule(ownCss, sel) === null),
    `own rules: ${["body", "button", "button.quiet", "button:disabled"].filter(sel => rule(ownCss, sel) !== null).join(", ")}`);
  check("D11 the shared stylesheet holds .hide { display:none !important; }, so the check-in's hide wins over its own classes that set display (Certifier T28)",
    /(^|\n)\s*\.hide\s*\{\s*display\s*:\s*none\s*!important\s*;?\s*\}/.test(sheet) && rule(ownCss, ".hide") === null);
  // 2. The booklet follows the route at every moment, on every page
  const svc = v(c => Object.assign(c.services, { scan_in: false, grade: false, ai_grading: false, return: false }));
  const refreshSrc = (page.match(/function refresh\(\) \{[\s\S]*?\n\}/) || [""])[0];
  check("D6 the booklet follows every Services switch at once: Services and the later pages agree on M", C.booklet(svc, "services").m === 3 && C.booklet(svc, "exam").m === 3
    && C.booklet(filled(), "services").m === 6 && /drawBooklet\(GLC\.booklet\(C, view\)\);/.test(refreshSrc));
  // 3. A refused save is red, and holds Next
  const keyIns = v(c => c.exam.title = "sk-ant-api03-" + "x".repeat(40));      // the key in Title (Instructions for students left the check-in, ruling 11)
  check("D7 a key in Title is red on Exam Profile and holds Next, with Create already pressed",
    !C.nextAvailable(keyIns, "exam", uiAll) && C.pageState(keyIns, "exam", uiAll).state("exam.title") === "red" && /data-req="exam\.title"/.test(page)
    && !C.nextAvailable(v(c => c.persona.department = NAME), "persona", { ...uiAll, classNames: C.classListNames(CLASS) }));
  // 4. Every colour and Next from the one state: no separate path
  check("D8 every colour and Next come from GLC.pageState only; Created is green", (refreshSrc.match(/\.disabled = /g) || []).length === 2
    && !/GLC\.(reds|nextAvailable)\(/.test(refreshSrc) && !/ui\.(scans|classlist)/.test(refreshSrc)
    && C.pageState(filled(), "exam", uiAll).state("create") === "green" && /button\.isdone:disabled \{ opacity:1; \}/.test(fs.readFileSync(path.join(ROOT, "gl_style.css"), "utf8"))
    && ["services", "persona", "privacy", "exam", "before", "grading", "format"].every(pg => states.every(c => uis.every(u => { const st = C.pageState(c, pg, u); return st.next === !st.reds.length && st.reds.every(r => st.state(r.key) === "red"); }))));
  // 5. "Provide exam file" once on Exam Profile; the button reads Choose
  const examSec = page.slice(page.indexOf('id="v-exam"'), page.indexOf("</section>", page.indexOf('id="v-exam"')));
  check("D9 Provide exam file appears once on Exam Profile, as the row's label; the button reads Choose", (examSec.match(/Provide exam file/g) || []).length === 1 && />Choose<\/button>/.test(examSec));
  // 6. An empty field that nothing asks for yet is neither red nor green
  check("D10 the empty Assessment folder box before Create is neither red nor green; after Create it is green",
    C.pageState(C.blank(), "exam", {}).state("exam.folder_name") === "none" && C.pageState(filled(), "exam", uiAll).state("exam.folder_name") === "green"
    && C.pageState(C.blank(), "exam", {}).state("exam.title") === "none");

  // 9. GradeLoop's own parts (rule 1), and the page's structure
  check("9a the one header (addendum 5, C4): GradeLoop Check-in, the line, Help; no numbered step bar and no Home on the check-in (the board and its loop lead on)", /<header class="top"><h1 class="word">GradeLoop Check-in<\/h1><span class="links"><span class="net" id="glNet" role="status" aria-live="polite">Working on this computer: nothing sent<\/span><a href="help\.html" target="_blank" rel="noopener">Help<\/a><\/span><\/header>/.test(page)
    && !/<nav class="glsteps"/.test(page) && !/>Home</.test(page));
  check("9b gl_workspace.js's You do this boxes (red until done, green) driven by the page, its switch, its buttons and messages; no tick boxes kept in the browser",
    (page.match(/class="youdo" data-auto/g) || []).length >= 2 && !/class="youdo"(?! data-auto)/.test(page) && /GLW\.done\(\$\("ydScans"\), st\.state\("scans"\) === "green"\)/.test(page) && /class="tog/.test(page)
    && /<script src="gl_workspace\.js"><\/script>/.test(page) && !/sessionStorage/.test(page)
    // 1.4 (E61): the browser keeps only the model list AI assistance fetched, read here; nothing else
    && (page.match(/localStorage\.[a-zA-Z]+\(/g) || []).length === (page.match(/localStorage\.getItem\("gradeloop\.models\." \+ v\)/g) || []).length);
  check("9c every row of the design has a control with its name", ["Name", "Institution", "Department", "Chat assistants you can use", "Students see grades in", "Level", "Provide exam file", "Course", "Term", "Title",
    "Assessment folder", "Signed statement", "Scratch page", "Number of students", "Number of extra copies", "Paper size", "GradeLoop prints", "Grade in", "Gradescope course",
    "Gradescope assignment", "Upload folder", "AI provider", "Region", "Model", "Rubric scoring", "Solutions solved by", "Rubric items drafted by", "I agree",
    "Copy the check-in details of"].every(t => page.includes(`>${t}<`) || page.includes(`"${t}"`) || page.includes(`>${t} `)));
  check("9d removed: Canvas course address and assignment name, the delete date and its calendar, the grader list", !/Canvas course address|Canvas assignment name|delete_scans_on|I will delete|Add reminder|\.ics/.test(page));
  const sections = [...page.matchAll(/<(\w+)\b[^>]*\bdata-section="([^"]+)"[^>]*>/g)];
  const secBody = n => { const i = page.indexOf(`data-section="${n}"`), j = page.indexOf("</section>", i); return i >= 0 && j > i ? page.slice(i, j) : ""; };
  const markerElsewhere = /data-section=/.test(page.replace(/<section\b[^>]*\bdata-section="[^"]+"[^>]*>/g, ""));
  check("10a every page section has its problems box; only <section> elements carry the section marker; links to pages use data-goto",
    sections.length === 7 && sections.every(m => m[1] === "section" && secBody(m[2]).includes(`data-problems="${m[2]}"`)) && !markerElsewhere && !/data-page=/.test(page) && /data-goto="\$\{x\.page\}"/.test(page));
  const ids = new Set([...page.matchAll(/\bid="([^"$]+)"/g)].map(m => m[1])), used = [...new Set([...page.matchAll(/\$\("([^"]+)"\)/g)].map(m => m[1]))];
  check("10b every element the page's script looks up by id exists in the page", used.length > 30 && used.every(u => ids.has(u)), used.filter(u => !ids.has(u)).join(", "));
  // About (about.html) is removed (addendum 6, D1): it only forwards to the door, so 10c and H1 to H3, which read
  // About's "This exam" (Open the check-in), become one check: the door opens the check-in, for an exam or a new one
  const door = fs.readFileSync(path.join(ROOT, "index.html"), "utf8"), about = fs.readFileSync(path.join(ROOT, "about.html"), "utf8");
  check("10c the door opens the check-in (Assessments in GradeLoop, or a new exam); about.html only forwards to the door",
    /location\.href = "GradeLoop_checkin\.html#" \+ \(make \? "new" : "exams"\);/.test(door) && /<meta http-equiv="refresh" content="0; url=index\.html">/.test(about) && /<body><\/body>/.test(about));
  // H4 to H7: addendum 2, from the third Chrome run
  const FB = { name: "EEC1_Midterm_FQ2026", all: true }, end = " filled from EEC1_Midterm_FQ2026. Update anything that has changed.";
  const ALL_VIEWS = ["which", "welcome", "services", "persona", "privacy", "protections", "exam", "before", "grading", "agreement", "board", "format", "change", "review"];
  check("H4 the Filled from banner says what it filled, on About you, Student privacy and Grading only; None fills About you only",
    C.filledBanner(FB, "persona") === "Your name, institution, department, chat assistants and learning system are" + end
    && C.filledBanner(FB, "privacy") === "Your privacy choices are" + end && C.filledBanner(FB, "grading") === "Your grading choices are" + end
    && ALL_VIEWS.filter(v => C.filledBanner(FB, v)).join() === "persona,privacy,grading"
    && ALL_VIEWS.filter(v => C.filledBanner({ name: "X", all: false }, v)).join() === "persona" && ALL_VIEWS.every(v => C.filledBanner(null, v) === "")
    && /\$\("banner"\)\.textContent = GLC\.filledBanner\(filledFrom, v\);/.test(page) && /\$\("banner"\)\.classList\.toggle\("hide", !GLC\.filledBanner\(filledFrom, view\) \|\| !show\)/.test(page)
    && !/banner = `|\bbanner = "/.test(page));
  check("H5 the suggested assessment folder name avoids a folder already in the exams folder: _2, then _3; any case",
    C.freeFolderName("EEC1_Final_WQ2027", []) === "EEC1_Final_WQ2027" && C.freeFolderName("EEC1_Final_WQ2027", ["EEC1_Final_WQ2027"]) === "EEC1_Final_WQ2027_2"
    && C.freeFolderName("EEC1_Final_WQ2027", ["eec1_final_wq2027", "EEC1_Final_WQ2027_2"]) === "EEC1_Final_WQ2027_3"
    && /const suggestedName = \(\) => GLC\.freeFolderName\(GLC\.folderName\(C\), taken\);/.test(page) && !/= GLC\.folderName\(C\)/.test(page)
    && /for await \(const \[n, h\] of parent\.entries\(\)\) if \(h\.kind === "directory"\) taken\.push\(n\);/.test(page));
  const createFn = (page.match(/async function create\(nameInput\) \{[\s\S]*?\n\}/) || [""])[0];
  check("H6 a refused Create shows its message in the Assessment folder row, under the box, on both pages, and nothing in the top line",
    /<span class="err" id="eCreateMsg" role="alert"><\/span>/.test(page) && /<span class="err" id="fCreateMsg" role="alert"><\/span>/.test(page)
    && /catch \(e\) \{ \$\(nameInput === "f_folder" \? "fCreateMsg" : "eCreateMsg"\)\.textContent = e\.message; return; \}/.test(createFn)
    && !/say\([^)]*true\)/.test(createFn.split("catch (e)")[1].split("\n")[0]) && /createSay\(""\)/.test(createFn)
    && /\$\(id\)\.addEventListener\("input", \(\) => createSay\(""\)\)/.test(page)
    /* "Registered: ..." said once, under the Assessment folder row, not in the top line (design 2a, section 7, finding 7) */
    && !/say\(/.test(createFn) && /const created = dir \? `Registered: \$\{dir\.name\}/.test(page));
  check("10d the page creates only through GLC.createExam", /GLC\.createExam\(parent,/.test(page) && !/parent\.getDirectoryHandle\(name, \{ create: true \}\)/.test(page));

  // homework and labs, published from a prepared folder (coordinator, 24 December 2026, 23:05); an exam keeps every byte
  const kind = (k, src = "prepared_folder", f = () => {}) => { const c = filled(); c.exam.source = src; c.exam.kind = k; Object.assign(c.exam.printing, { students: null, extra_copies: null }); f(c); return C.settle(c); };
  check("11a homework and a lab do not ask for a scans folder; an exam does, and so does a homework made with Author, on paper",
    ["homework", "lab"].every(k => !C.route(kind(k)).includes("before")) && C.route(kind("exam")).includes("before") && C.route(kind("homework", "author")).includes("before"));
  { const c = kind("homework"), mem = {}; C.printFollows(c, mem); const off = c.services.print; c.exam.kind = "lab"; C.printFollows(c, mem, true); const lab = c.services.print; c.exam.kind = "exam"; C.printFollows(c, mem, true);
    const d = kind("exam"); d.services.print = false; const m2 = {}; d.exam.kind = "homework"; C.printFollows(d, m2); d.exam.kind = "exam"; C.printFollows(d, m2, true);
    const e = kind("homework"), m3 = {}; C.printFollows(e, m3); C.tick(e, "print", true); C.printFollows(e, m3, true); const kept = e.services.print, g = kind("exam"); C.printFollows(g, {});
    check("11b Print booklets goes off with homework, stays off for a lab, and comes back as it was for an exam; a tick the instructor puts on again is kept; an exam's is not touched",
      off === false && lab === false && c.services.print === true && !("printWas" in mem) && d.services.print === false && kept === true && g.services.print === true); }
  check("11c the copy counts are not asked for on homework, with Print booklets ticked or not; an exam's are",
    [true, false].every(t => { const c = kind("homework", "prepared_folder", x => { x.services.print = t; }); return !C.show.printing(c) && !C.reds(c, "exam", { created: true }).some(r => /printing/.test(r.key || r.path || "")); })
    && C.show.printing(kind("exam")) && C.reds(kind("exam"), "exam", { created: true }).filter(r => /printing\.(students|extra)/.test(r.key || r.path || "")).length === 2, JSON.stringify(C.reds(kind("exam"), "exam", { created: true })));
  check("11d homework keeps its Submission step without Print booklets; an exam without it has none, as before",
    C.pathOf(kind("homework", "prepared_folder", x => { x.services.print = false; })).includes("examday") && C.board(kind("homework", "prepared_folder", x => { x.services.print = false; })).steps.some(s => s.name === "Submission")
    && !C.pathOf(kind("exam", "prepared_folder", x => { x.services.print = false; })).includes("examday"));
  check("11e no line of a homework's agreement links to the page it does not have", (() => { const L = C.agreementLines(kind("homework")).you, x = L.find(y => y.step === "scan"); return L.every(y => y.page !== "before") && x && x.text === "After the due date, download the submissions and the gradebook export from Canvas. Put the gradebook export in the classlist folder, take the submissions in on Take in student files, and delete every other copy of the gradebook export."; })() && C.agreementLines(kind("exam")).you.some(x => x.page === "before"));

  { const T = c => { const L = C.agreementLines(c); return L.will.map(x => x.text); }, hw = T(kind("homework")), on = T(kind("homework", "prepared_folder", x => { x.services.print = true; })), ex = T(kind("exam")), sg = { signed_by: "A. Tester99", signed_at: NOW.toISOString() };
    check("11f what the instructor signs for homework is true of homework: nothing printed, scanned or booked; an exam's lines are 1.4.2's",
      ["Format the assignment.", "Check every question for personal information before the assignment can be published.", "Check each student file handed in, keep names apart, and lay out the answers by number, on this computer.", "Keep a record of use: record_of_use.html in the assessment folder, listing what was sent, to which AI provider, and when."].every(x => hw.includes(x) && on.includes(x)) && !hw.concat(on).some(x => /scan|booklet|print/i.test(x))
      && ["Check every question for personal information before the exam can be printed.", "Put every scanned page back in its booklet and match each booklet to its student, on this computer.", "Keep a record of use: record_of_use.html in the assessment folder, listing what was sent, to which AI provider, and when."].every(x => ex.includes(x))
      && C.agreementHTML(kind("lab"), sg).includes("<h1>Your assignment's agreement:") && C.agreementHTML(kind("exam"), sg).includes("<h1>Your exam's agreement:"), JSON.stringify(hw)); }
  check("11h Typeset's line on the board, on homework", require("../gl_workspace.js").stepOf({ work: true }, "author").needs === "GradeLoop checks your prepared assignment and its answer units; you approve them and publish the student file." && /^GradeLoop lays out your prepared exam/.test(require("../gl_workspace.js").stepOf({}, "author").needs));
  check("11g the board's words at Check-in, on homework", C.board(kind("homework")).needs === "Answer the questions this assignment needs, then review and sign its agreement." && C.board(kind("exam")).needs === "Answer the questions this exam needs, then review and sign its agreement.");

  let pass = true;
  console.log("GradeLoop check-in test, from the files in", ROOT);
  for (const x of results) { console.log(`${x.ok ? "PASS" : "FAIL"}  ${x.name}${x.detail && !x.ok ? "\n        " + x.detail : ""}`); pass = pass && x.ok; }
  console.log(pass ? `\nPASS (${results.length} checks)` : `\nFAIL (${results.filter(x => !x.ok).length} of ${results.length} checks failed)`);
  process.exit(pass ? 0 : 1);
})().catch(e => { console.log("FAIL  the test stopped: " + (e && e.stack || e)); process.exit(1); });
