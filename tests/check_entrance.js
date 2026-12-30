// Check the entrance (phase 2a): the step names, About, the door, Assessments in GradeLoop, the services, the board, the step page
// opening on the exam, and the check-in fixes.
//
//   cd <the GradeLoop folder>
//   node tests/check_entrance.js
//
// Needs Node 18 or later; nothing else. Step: the check-in, and the start of every step. Design of record:
// docs\drafts\CHECKIN_ENTRANCE_DESIGN_2026-12-16.md (approved 16 December 2026, 11:31), with the coordinator's rulings
// of 12:55. Invented exams only. The rules are tested from gl_workspace.js and gl_checkin.js, loaded in Node; the pages
// are checked from their source; this test runs no browser. Folder handles are an in-memory stand-in.
//
// The planted faults of the design's done-when 9 each make a check below fail: the door depending on the stored folder
// (D3); a step name differing between the board and Where am I? (S2, S3); Continue opening another exam (B3); "Start
// from" shown on a change (V4); the meter counting protections off (X1); an exam without checkin.json missing from Your
// exams (Y2).
// It ends with PASS or FAIL, one line per check.
"use strict";
const fs = require("fs"), path = require("path"), crypto = require("crypto");
const ROOT = path.resolve(__dirname, "..");
const W = require(path.join(ROOT, "gl_workspace.js")), C = require(path.join(ROOT, "gl_checkin.js"));
const read = f => fs.readFileSync(path.join(ROOT, f), "utf8");
const checkin = read("GradeLoop_checkin.html");
const results = [];
const check = (name, ok, detail = "") => results.push({ name, ok: !!ok, detail });
const sha = t => crypto.createHash("sha256").update(t, "utf8").digest("hex");

// the in-memory stand-in for the browser's folder handles: folders, and files with text and a time
class Dir {
  constructor(name) { this.name = name; this.kind = "directory"; this.items = new Map(); }
  dir(n) { if (!this.items.has(n)) this.items.set(n, new Dir(n)); return this.items.get(n); }
  put(n, text, at = 1) { this.items.set(n, { kind: "file", name: n, text, at }); return this; }
  async *entries() { for (const [k, v] of this.items) yield [k, v.kind === "directory" ? v : { kind: "file", name: k }]; }
  async *keys() { yield* this.items.keys(); }
  async getDirectoryHandle(n, o = {}) { const x = this.items.get(n); if (x && x.kind === "directory") return x; if (o.create) return this.dir(n); throw Object.assign(new Error("NotFound"), { name: "NotFoundError" }); }
  async getFileHandle(n) { const x = this.items.get(n); if (!x || x.kind !== "file") throw Object.assign(new Error("NotFound"), { name: "NotFoundError" });
    return { kind: "file", name: n, getFile: async () => ({ name: n, lastModified: x.at, text: async () => x.text }) }; }
}

// An invented exam's check-in, as the pages fill it
function filled(f) {
  const c = C.blank();
  Object.assign(c.persona, { name: "A. Instructor", institution: "UC Davis", department: "ECE", chat_assistants: ["Claude", "Gemini"], learning_system: "canvas" });
  Object.assign(c.exam, { file: "author/author_input.md", course: "DEMO 101", term: "Winter 2027", title: "Final Exam", folder_name: "DEMO101_FinalExam_WQ2027" });
  Object.assign(c.exam.printing, { students: 40, extra_copies: 2 });
  if (f) f(c);
  return C.fillDefaults(C.settle(c));
}
// An assessment folder holding a check-in, signed or not, with the folders Create makes
function examFolder(name, c, { signed = false } = {}) {
  const d = new Dir(name); d.dir("author"); d.dir("scans"); d.dir("classlist");
  if (signed) { const sig = { signed_by: "A. Instructor", signed_at: "2026-12-16T09:00:00-08:00" }, html = C.agreementHTML(c, sig); c.agreement = { ...sig, sha256: sha(html) }; d.put("agreement.html", html); }
  d.put("checkin.json", JSON.stringify(c), 5);
  return d;
}

(async () => {
  // ------------------------------------------------------------------ 1. Step names: one table
  const TABLE = ["Check-in", "Hand out", "Submission", "Take in", "Check for names", "AI assistance", "Grade", "Return"];
  check("S1 one table of step names, in gl_workspace.js, as the ruled table (E192), the same for an exam and an assignment: " + TABLE.join(", "), JSON.stringify(W.STEPS.map(s => s.name)) === JSON.stringify(TABLE)
    && W.STEPS.filter(s => s.page).every(s => fs.existsSync(path.join(ROOT, s.page))) && W.STEP.examday.page === null);
  const P = f => C.pathOf(filled(f)).map(id => W.STEP[id].name).join(", ");
  check("S1b the path follows the design's table: Submission with Print booklets; Check for names with Scan in and Look for names on; AI assistance with Grade and AI suggestions",
    P() === TABLE.join(", ") && !P(c => c.services.print = false).includes("Submission") && !P(c => { c.privacy.level = "custom"; c.privacy.names_check = false; }).includes("Check for names")
    && !P(c => c.services.ai_grading = false).includes("AI assistance") && P(c => c.services.format_only = true) === "Check-in, Hand out"
    && !P(c => Object.assign(c.services, { scan_in: false })).includes("Take in"));
  // the board, Where am I? and the exam's state: the same names and the same "you are here"
  const signedEx = examFolder("DEMO101_FinalExam_WQ2027", filled(), { signed: true }), unsigned = examFolder("DEMO101_Midterm_WQ2027", filled());
  const S1 = await W.examStatus(signedEx), S0 = await W.examStatus(unsigned);
  const B1 = C.board(JSON.parse(await (await (await signedEx.getFileHandle("checkin.json")).getFile()).text()), S1), B0 = C.board(filled(), S0);
  const hereOf = S => (W.hereLine(S).match(/You are here: <a [^>]*>([^<]+)<\/a>/) || [])[1];
  check("S2 the board and Where am I? give the same \"you are here\", by the same name: Check-in before signing, Hand out after",
    B0.hereName === "Check-in" && hereOf(S0) === "Check-in" && B1.hereName === "Hand out" && hereOf(S1) === "Hand out", `${B0.hereName}/${hereOf(S0)} ${B1.hereName}/${hereOf(S1)}`);
  // 1.4 (E58, section 8 #3): Solutions and rubrics is a stage of its own, between Typeset and Exam day
  const heads = [...W.renderStatus(S1, null, true).matchAll(/<li class="glw-steph" data-gl-stage="[a-z]+"(?: data-gl-here="true")?>([^<]+)<\/li>/g)].map(m => m[1]);
  const TABLE14 = [...TABLE.slice(0, 2), "Solutions and rubrics", ...TABLE.slice(2)];
  check("S3 Where am I? keeps every line, grouped under the stage names, in the table's order, with Solutions and rubrics between Hand out and Submission (E58)", heads.length >= 7 && heads.every(h => TABLE14.includes(h))
    && heads.every((h, i) => !i || TABLE14.indexOf(h) > TABLE14.indexOf(heads[i - 1])) && heads.indexOf("Solutions and rubrics") === heads.indexOf("Hand out") + 1
    && (W.renderStatus(S1, null, true).match(/class="glw-(done|next|later|opt|info)/g) || []).length === S1.items.length, heads.join(", "));
  check("S3b the board's steps carry the table's names, for every route tried", [() => {}, c => c.services.print = false, c => c.services.format_only = true, c => c.services.grade = false]
    .every(f => { const b = C.board(filled(f)); return b.steps.every(x => x.name === W.STEP[x.id].name); }));
  const OLD = ["Check questions", "Solutions and rubrics", "Grade AI-assisted", "Next exam", "Check names"];
  check("S4 the board's old names (Format, Check questions, Solutions and rubrics, Grade AI-assisted, Next exam, Record of use) are gone from the board and the check-in",
    !OLD.some(n => checkin.includes(n) || read("gl_checkin.js").includes(`"${n}"`)) && !/"Record of use"|\["format", "Format"/.test(read("gl_checkin.js")) && !/STATUS_SQUARE/.test(read("gl_checkin.js")));

  // ------------------------------------------------------------------ 2. The loop (addendum 5, C3; About is removed, addendum 6, D1)
  // One drawing, GLW.loopSVG, for the door, the board and every step page; About's checks (A1 to A5) now read it.
  const ws = read("gl_workspace.js"), css = read("gl_style.css");
  const pts = svg => [...svg.matchAll(/<g class="st ([^"]*)" id="lp-(\w+)" data-step="\w+" data-t="([^"]+)"/g)].map(m => ({ cls: m[1].split(" "), id: m[2], name: m[3] }));
  const boardOf = (S, B) => W.loopSVG({ mode: "board", here: B.here, S: { path: B.path, items: S.items, title: [B.title, B.term].filter(Boolean).join(", "), name: S.name } });
  const L1 = boardOf(S1, B1), L0 = boardOf(S0, B0);
  check("A1 the loop is one drawing, GLW.loopSVG in gl_workspace.js, from the step table; the board draws it with its key; no page holds a loop of its own",
    /function loopSVG\(o = \{\}\)/.test(ws) && /const pts = STEPS\.filter\(drawn\)\.map\(/.test(ws) && /<ul class="key">/.test(L1) && /<figure class="loop" id="boardPath"/.test(checkin)
    && /GLW\.drawLoop\(\$\("boardPath"\), \{ mode: "board"/.test(checkin) && fs.readdirSync(ROOT).filter(f => /\.html$/.test(f)).every(f => !/<svg viewBox="-150 -44 1110 464"/.test(read(f))));
  check("A2 the loop's steps carry the table's names, Check-in first, the same on every page", JSON.stringify(pts(L1).map(x => x.name)) === JSON.stringify(TABLE), pts(L1).map(x => x.name).join(", "));
  check("A3 the Check-in point: on the loop before Typeset, opening the check-in on the board; the next step before signing, done after",
    pts(L1)[0].id === "checkin" && pts(L1)[1].id === "author" && /<g class="st next" id="lp-checkin"[^>]*><a href="GradeLoop_checkin\.html">/.test(L0)
    && pts(L1)[0].cls.includes("done") && pts(L0)[0].cls.includes("next")
    && S1.items.find(x => x.id === "checkin").done === true && S0.items.find(x => x.id === "checkin").done === false && !(await W.examStatus(new Dir("DEMO101_Quiz_FQ2026"))).items.some(x => x.id === "checkin"));
  // the coordinator's fixes of 15:30 (3 and 5): the name in the loop's middle, and its "You are here"
  const folder40 = "DEMO101_FinalExamination_SectionA_WQ2027", ln = W.loopName({ name: folder40 }), lt = W.loopName({ name: folder40, title: "Engineering 6 Final Examination, Winter 2027" });
  const breaks = ln.split("<wbr>");
  check("A4 the name in the loop wraps at a word or after an underscore, never inside a word: the title and term for an exam with a check-in, else the folder name",
    folder40.length === 40 && /\.loop \.midbox b, \.loop \.midbox span \{ overflow-wrap:normal; word-break:normal; hyphens:none; \}/.test(css)
    && breaks.length === (folder40.match(/_/g) || []).length + 1 && breaks.slice(0, -1).every(p => p.endsWith("_")) && breaks.join("") === folder40
    && lt === "Engineering 6 Final Examination, Winter 2027" && !lt.includes("<wbr>") && S1.title === "DEMO 101 Final Exam, Winter 2027" && /<b>DEMO 101 Final Exam, Winter 2027<\/b>/.test(L1));
  check("A5 \"You are here: <step name>\" is the board's answer, said once: in the board's line under the loop, not inside it (addendum 17, L2), and in Where am I?'s",
    !L1.includes("You are here") && !L0.includes("You are here") && checkin.includes("`You are here: ${B.hereName}`") && W.loopMidHTML(S1).includes(`You are here: ${B1.hereName}<`)
    && !/"Next: " \+ esc\(S\.next\.title/.test(ws));

  // ------------------------------------------------------------------ 3. The door (index.html)
  const doorPage = read("index.html");
  const visible = h => h.replace(/<!--[\s\S]*?-->/g, "").replace(/<script[\s\S]*?<\/script>/g, "").replace(/<style[\s\S]*?<\/style>/g, "").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
  const DOOR_WORDS = ["Working on this computer: nothing sent", "Help", "Exams and assignments, graded on your own computer.", "All you need to start is your exam: a PDF, a Word file, or photos of a handwritten draft.", "GradeLoop keeps its own copy of each assessment in an assessment folder, inside GradeLoop's working folder.",
    "Do you already have GradeLoop's working folder?", "Yes: open it", "No: help me make one",
    "A window opens at Documents. Press New folder, name it, for example GradeLoop working folder, then press Select Folder.",
    "Your browser (Chrome or Edge) asks to let GradeLoop see that folder. Press Allow. GradeLoop reads and writes only inside it.", "What GradeLoop does"];
  check("D1 the door: its header, both buttons and their lines, as written; What GradeLoop does closed, with what About said, Help in a new tab, and no link to About (addendum 6, D1)",
    DOOR_WORDS.every(w => visible(doorPage).includes(w)) && /<details><summary>What GradeLoop does<\/summary>/.test(doorPage) && !/about\.html/.test(doorPage.replace(/<!--[\s\S]*?-->/g, ""))
    && visible(doorPage).includes("Students write on paper.") && /More in <a href="help\.html" target="_blank" rel="noopener">Help<\/a>/.test(doorPage)
    && (doorPage.match(/<li>/g) || []).length === 3 && !visible(doorPage).includes("Welcome to GradeLoop."), DOOR_WORDS.filter(w => !visible(doorPage).includes(w)).join(" | "));
  const progDir = new Dir("GradeLoop-1.1").put("gl_workspace.js", "").put("start_GradeLoop.cmd", "").put("index.html", "");
  const withAuthor = new Dir("DEMO101_Final"); withAuthor.dir("author");
  const R = async d => W.examsFolderRefusal(d);
  check("D2 the refusals, each with its own line: one exam's folder, the GradeLoop program folder, a system folder; an ordinary folder is taken",
    await R(signedEx) === W.DOOR.exam && await R(withAuthor) === W.DOOR.exam && await R(progDir) === W.DOOR.program && await R(new Dir("Windows")) === W.DOOR.system
    && await R(new Dir("C:\\")) === W.DOOR.system && await R(new Dir("Program Files")) === W.DOOR.system && await R(new Dir("GradeLoop exams")) === ""
    && W.DOOR.exam === "This is one assessment folder. Choose GradeLoop's working folder, the one that holds it."
    && /<\/div>\n  <p class="err" id="refuse" role="alert"><\/p>/.test(doorPage) && /if \(r\.msg\) \{ \$\("refuse"\)\.textContent = r\.msg; return; \}/.test(doorPage));
  const exams = new Dir("GradeLoop exams");
  let picked = 0;
  const pick = async () => { picked++; return exams; }, yes = async () => true, no = async () => false;
  const a = await W.openExamsFolder({ stored: null, pick, permit: yes });
  const b = await W.openExamsFolder({ stored: new Dir("GradeLoop exams (old)"), pick, permit: async h => h === exams });
  const pickedBefore = picked, c3 = await W.openExamsFolder({ stored: exams, pick, permit: yes });
  check("D3 the door works the same with the browser's storage empty: the folder window, Allow, and on; a folder still held only saves the window",
    a.h === exams && !a.msg && b.h === exams && picked === pickedBefore && c3.h === exams && (await W.openExamsFolder({ stored: null, pick: async () => null, permit: yes })).h === undefined
    && (await W.openExamsFolder({ stored: null, pick, permit: no })).msg === W.DOOR.denied
    && /stored: make \|\| other \? null : stored/.test(doorPage) && /GLW\.DB\.get\("exams-parent"\)\.then\(h => \{ if \(h && h\.name\) \{ stored = h;/.test(doorPage));
  check("D4 the door hands the folder to the check-in within the visit: Assessments in GradeLoop after Yes, the services for a new one after No",
    /await GLW\.setExamsFolder\(r\.h\);\s*location\.href = "GradeLoop_checkin\.html#" \+ \(make \? "new" : "exams"\);/.test(doorPage)
    && /if \(want === "new"\) \{ await listExams\(\); startNew\(\); return; \}/.test(checkin) && /startIn: "documents"/.test(doorPage));
  const plain = h => visible(h).replace(/Chrome or Edge/g, "");
  check("D5 no page text names one browser alone: the door and the check-in say Chrome or Edge", !/\b(Chrome|Edge)\b/.test(plain(doorPage)) && !/\b(Chrome|Edge)\b/.test(plain(checkin)));

  // ------------------------------------------------------------------ 4. Assessments in GradeLoop
  const parent = new Dir("GradeLoop exams");
  const older = examFolder("DEMO101_Midterm_WQ2027", filled(c => { c.exam.title = "Midterm"; }), { signed: true }); older.items.get("checkin.json").at = 3;
  const newer = examFolder("DEMO101_FinalExam_WQ2027", filled(), {}); newer.items.get("checkin.json").at = 9;
  const old11 = new Dir("DEMO101_Quiz_FQ2026"); old11.dir("author"); old11.dir("classlist");
  parent.items.set(older.name, older); parent.items.set(newer.name, newer); parent.items.set(old11.name, old11); parent.dir("Pictures"); parent.put("notes.txt", "x");
  const Y = await C.yourExams(parent);
  check("Y1 Assessments in GradeLoop: each exam with a checkin.json, newest first, by its name (course and title) and term, with the step it is at",
    JSON.stringify(Y.withCheckin.map(x => [x.title, x.term, x.next])) === JSON.stringify([["DEMO 101 Final Exam", "Winter 2027", "next: Check-in"], ["DEMO 101 Midterm", "Winter 2027", "next: Hand out"]]),
    JSON.stringify(Y.withCheckin.map(x => [x.title, x.term, x.next])));
  check("Y2 an exam made before the check-in (no checkin.json) is listed under \"Exams made before the check-in\"; a folder that is not an exam is not",
    JSON.stringify(Y.before.map(x => x.name)) === '["DEMO101_Quiz_FQ2026"]');
  const allDone = { items: [{ id: "checkin", done: true }, { id: "author", done: true }, { id: "print", done: true }] };
  check("Y3 an exam whose every step on its path is done reads \"done\"", C.board(filled(c => c.services.format_only = true), allDone).here === "done");
  check("Y4 the page: Check in an assessment (large, navy) first, the list with Open (outlined: one strong button on the screen, W10), the closed box of older exams opening their board (addendum 5, C2), Only format an exam (outlined), Change opening the folder window (E127)",
    /<h1 tabindex="-1">Assessments in GradeLoop<\/h1>/.test(checkin) && /<button class="big" id="bNew">Check in an assessment<\/button>/.test(checkin) && /button\.big \{ font-size:18px;/.test(checkin)
    && /<details id="beforeBox" class="hide"><summary>Exams made before the check-in<\/summary>/.test(checkin) && /return openLegacy\(before\[\+b\]\);/.test(checkin) && /data-made="before-checkin"/.test(checkin) && !/about\.html/.test(checkin)
    && /<button class="quiet" id="bFormat">Only format an exam<\/button>/.test(checkin) && /\$\("bChangeParent"\)\.onclick = async \(\) => \{\n  \$\("changeRefuse"\)\.textContent = "";\n  const r = await GLW\.openExamsFolder\(\{ pick:/.test(checkin)
    && /<button class="small quiet" data-exam="\$\{i\}" aria-label="\$\{esc\(openWho\(x\)\)\}">Open<\/button>/.test(checkin) && /\$\{esc\(x\.next\)\}/.test(checkin));
  check("Y5 no Project bar on the door or any check-in page", JSON.stringify(W.NO_PROJECT) === '["index.html","GradeLoop_checkin.html"]'
    && /if \(NO_PROJECT\.includes\(location\.pathname\.split\("\/"\)\.pop\(\) \|\| "index\.html"\)\) return null;/.test(read("gl_workspace.js")));

  // ------------------------------------------------------------------ 5. The services: "How can GradeLoop help with your exam?"
  const TICK_WORDS = [["Format exam for printing", "Your draft becomes GradeLoop's exam pages; you check every question."], ["Print booklets", "One booklet per student, with QR codes."],
    ["AI help with solutions and rubrics", "Your chat assistants draft; you approve."], ["Scan in", "Pages back in their booklets, matched to students."],
    ["Grade", "You decide every score."], ["Return to students", "Graded PDFs and a grades file for your learning system."]];
  check("V1 the six ticks, each with its line, as written; Format exam for printing always ticked and cannot be unticked",
    JSON.stringify(C.TICKS.map(t => [t[1], t[2]])) === JSON.stringify(TICK_WORDS) && /`How can GradeLoop help with your \$\{GLC\.isWork\(C\) \? "assignment" : "exam"\}\?`/.test(checkin)
    && /\$\{k === "format" \? "disabled" : ""\}/.test(checkin) && C.ticked(C.blank(), "format") && C.tick(C.blank(), "format", false).services.format_only === false && !/What do you want to do\?/.test(checkin));
  const t = (key, on, base) => C.tick(base || C.blank(), key, on).services;
  check("V2 the ticks set checkin.json's fields as the design's table says; Grade's switch \"with AI suggestions\" is on by default, shown only with Grade ticked",
    t("ai_help", false).ai_solutions === false && t("ai_help", false).ai_rubrics === false && t("ai_help", true, C.tick(C.blank(), "ai_help", false)).ai_rubrics === true
    && t("grade", false).ai_grading === false && t("grade", true, C.tick(C.blank(), "grade", false)).ai_grading === true && t("print", false).print === false
    && t("scan_in", false).scan_in === false && t("return", false).return === false && C.AI_SUGGESTIONS === "with AI suggestions"
    && C.show.aiSuggestions(C.blank()) && !C.show.aiSuggestions(C.tick(C.blank(), "grade", false)) && /<div class="sw" data-show="aiSuggestions">/.test(checkin));
  const routes = [() => {}, c => C.tick(c, "print", false), c => C.tick(c, "grade", false), c => C.tick(c, "scan_in", false), c => { c.services.ai_grading = false; }];
  check("V3 Your path is redrawn on every tick and matches the board's path for the same answers",
    /if \(el\.dataset && el\.dataset\.tick\) \{ GLC\.tick\(C, el\.dataset\.tick, el\.checked\); fill\(\); return; \}/.test(checkin)
    && /\$\("svcPath"\)\.innerHTML = GLC\.pathOf\(C\)\.map\(id => `<span>\$\{esc\(GLW\.stepOf\(\{ work: GLC\.isWork\(C\) \}, id\)\.name\)\}<\/span>`\)/.test(checkin)
    && routes.every(f => { const c = filled(f); return JSON.stringify(C.pathOf(c)) === JSON.stringify(C.board(c).steps.map(x => x.id)); }));
  // words 1.0 with the additions of 24 December, 16:10: two steps, three small lines of the loop; an exam's as ever
  { const hw = filled(c => { c.exam.source = "prepared_folder"; c.exam.kind = "homework"; }), ex = filled(() => {}), nm = c => C.board(c).steps.map(x => x.name), svg = c => W.loopSVG({ mode: "board", S: { path: C.pathOf(c), work: C.isWork(c), items: [], name: "zz99" } });
    const old = ["one booklet per student", "students write the exam", "scans in order, names apart"], neu = ["one student file for all", "students hand in their files", "names kept apart"], shown = t => t.replace(/ data-[td]="[^"]*"/g, "").replace(/aria-label="[^"]*"/, "");
    check("V3b homework or a lab: the board and the loop have the same step names as an exam's (E192), with the coordinator's small lines, and nowhere the exam's; an exam keeps its own", JSON.stringify(nm(hw)) === JSON.stringify(TABLE) && JSON.stringify(nm(ex)) === JSON.stringify(TABLE)
      && neu.every(x => shown(svg(hw)).includes(">" + x + "<")) && old.every(x => !shown(svg(hw)).includes(x)) && old.every(x => shown(svg(ex)).includes(">" + x + "<")) && neu.every(x => !svg(ex).includes(x)), JSON.stringify([nm(hw), nm(ex)]));
    // the coordinator's 1930 of the same day: the pointed-at sentences, what Hand in needs, the finished lines, the panel's stage
    const st = (c, work, items) => ({ path: C.pathOf(c), work, route: "prepared_folder", items, name: "zz99" }), day = [{ id: "checkin", done: true }, { id: "intake", done: true }, { id: "print", done: true }, { id: "inputs", done: false, title: "x" }], end = [{ id: "sent", done: true }];
    const all = (c, work) => [svg(c), W.loopMidHTML(st(c, work, end)), W.hereLine(st(c, work, end)), W.renderStatus(st(c, work, [{ id: "checkin", done: true, title: "x", detail: "", state: "done" }]), null, true), C.board({ ...c, agreement: { signed_by: "A. Tester99", signed_at: "2026-12-24T09:00:00Z" } }, st(c, work, day)).needs].join("\n");
    const N = ["Your assignment becomes one student file.", "each hand in one file through Canvas.", "GradeLoop checks each student file, keeps names apart,", "This assignment is finished.", "<b>This assignment is finished:</b>", "Upload the student file to the assignment in Canvas"], E = ["Your exam becomes numbered booklets", "The students write the exam;", "Every scanned page back in its booklet", "This exam is finished.", "<b>This exam is finished:</b>", "Print the booklets and give the exam."], a = all(hw, true), b = all(ex, false);
    check("V3c and in what they say: the pointed-at sentences, the finished lines and what Submission needs; an exam keeps its own", N.every(x => a.includes(x) && !b.includes(x)) && E.every(x => b.includes(x) && !a.includes(x)), JSON.stringify([N.filter(x => !a.includes(x)), E.filter(x => !b.includes(x)), E.filter(x => a.includes(x))])); }
  check("V4 \"Start from the answers of\" only for a new exam, never on a change (finding 8)",
    /\$\("startFromRow"\)\.classList\.toggle\("hide", !\(mode === "new" && earlier\.length\)\);/.test(checkin) && (checkin.match(/startFromRow"\)\.classList/g) || []).length === 1
    && /\$\("bOnPages"\)\.onclick = \(\) => \{ mode = "change";/.test(checkin));
  const svcKeys = o => Object.keys(o.services).sort().join(",");
  check("V5 checkin.json stays format 2: the services screen writes the same fields", svcKeys(JSON.parse(C.serialize(C.tick(filled(), "grade", false)))) === svcKeys(C.blank())
    && C.FORMAT === "gradeloop-checkin-2");

  // ------------------------------------------------------------------ 6. The board
  const IDS = ["checkin", "author", "print", "inputs", "scan", "names", "reader", "rubric", "grade", "return", "sent"];
  // on the path, AI assistance is a step like the others (N8, ruling of 27 December 2026, 08:05); off it, its step is passed over
  const mkS = (doneUpTo, extra = {}) => { const k = IDS.indexOf(doneUpTo); const items = IDS.map((id, i) => ({ id, title: id, done: i <= k || !!extra[id], optional: false }));
    const S = { name: "x", items }; S.next = items.find(it => !it.done && !it.optional) || null; return S; };
  const full = filled(), signedFull = JSON.parse(await (await (await signedEx.getFileHandle("checkin.json")).getFile()).text());
  const Bday = C.board(signedFull, mkS("print")), Brd = C.board(signedFull, mkS("names")), Bdone = C.board(signedFull, mkS("sent", { reader: true }));
  check("B1 the board's heading is the exam's name (course and title, then term: GLC.examName, addendum 17, D1), never its folder name", C.board(full).title === "DEMO 101 Final Exam" && [C.board(full).title, C.board(full).term].join(", ") === C.examName(full) && C.board(full).term === "Winter 2027"
    && /\$\("boardTitle"\)\.textContent = \[B\.title, B\.term\]\.filter\(Boolean\)\.join\(", "\);/.test(checkin) && !/boardTitle"\)\.textContent = [^;]*dir\.name/.test(checkin.replace(/function drawLegacyBoard\(\) \{[\s\S]*?\n\}/, "")));
  check("B2 the path: done steps filled, the current one marked \"You are here: <step name>\"",
    JSON.stringify(B1.steps.slice(0, 3).map(x => x.state)) === '["done","here","later"]' && /`You are here: \$\{B\.hereName\}`/.test(checkin)
    && JSON.stringify(pts(L1).filter(x => B1.path.includes(x.id)).slice(0, 3).map(x => x.cls[0])) === '["done","next","later"]' && /\.loop \.st\.done circle \{ fill:var\(--ok\);/.test(css));
  check("B3 Continue: <step name> hands this exam to the step page and opens it; at Submission it goes on to Take in",
    B1.continueName === "Hand out" && B1.page === "GradeLoop_print.html" && Bday.hereName === "Submission" && Bday.continueName === "Take in" && Bday.page === "GradeLoop_scan_in.html"
    && /await rememberExamFolder\(dir\); location\.href = boardB\.page;/.test(checkin) && /`Continue: \$\{B\.continueName\}`/.test(checkin)
    && checkin.includes("Opens on this exam. Nothing to choose.") && /async function rememberExamFolder\(h\) \{ await GLW\.DB\.set\("exam-folder", h\);/.test(checkin));
  check("B4 AI assistance comes before Grade when it is on the path; Return after Grade; every step done ends the path",
    Brd.hereName === "AI assistance" && Brd.page === "GradeLoop_reader.html" && Bdone.here === "done" && Bdone.continueTo === null
    && C.board(filled(c => c.services.ai_grading = false), mkS("names")).hereName === "Grade");
  check("B5 the closed box Your agreement (with agreement.html), What this step needs from you, Update the agreement and Assessments in GradeLoop",
    /<details id="contract"><summary>Your agreement<\/summary>/.test(checkin) && /<p class="needs" id="bdNeeds"><\/p>/.test(checkin)
    && /id="bAgreement">Open the signed agreement<\/button>/.test(checkin) && /id="bToChange">Update the agreement<\/button><button class="quiet small" data-go="which">Assessments in GradeLoop<\/button>/.test(checkin)
    && W.STEPS.every(x => x.needs && x.needs.length > 20) && B1.needs === W.STEP.author.needs);
  const hereName = S => (W.hereLine(S).match(/You are here: <a [^>]*>([^<]+)<\/a>/) || [])[1];
  const withPath = (S, c) => Object.assign(S, { path: C.pathOf(c) });
  check("B6 Where am I? on the board gives the same answer as \"you are here\", at every step tried",
    [["print", Bday], ["names", Brd]].every(([u, B]) => hereName(withPath(mkS(u), signedFull)) === B.hereName) && /<p class="glw-nextline glw-alldone">/.test(W.hereLine(withPath(mkS("sent", { reader: true }), signedFull)))
    && /GLW\.where\(\{ folder: dir \}\);\n\}/.test(checkin));

  // ------------------------------------------------------------------ 7. The step page opens on the exam handed over
  // (the coordinator's ruling 1 of 12:55: Print already does; the pages on gl_workspace.js's bar do the same; Grade asks
  // for the grader's name first)
  const ws7 = read("gl_workspace.js"), print = read("GradeLoop_print.html");
  check("P1 Print opens on the exam handed over (exam-folder) when the browser reports it allowed, with no press",
    /const h = \(await GLW\.DB\.get\("exam-folder"\)\) \|\| \(await GLW\.DB\.get\("print-root"\)\);/.test(print)     // GLW.DB: the tab's own exam (addendum 6, D3)
    && /auto = !\/\[\?&\]noauto\\b\/\.test\(location\.search\) && \(await h\.queryPermission\(\{ mode: "readwrite" \}\)\) === "granted";/.test(print)
    && /if \(auto\) \{ try \{ await \$\("resume"\)\.onclick\(\); \} finally \{ firstScreen\(\); \} \}/.test(print));   // F7 of 18:26: walked in check_intake_print
  const barPages = ["GradeLoop_scan_in.html", "GradeLoop_names.html", "GradeLoop_reader.html", "GradeLoop_return.html", "GradeLoop_match.html"];
  check("P2 Scan in, Check for names, AI assistance, Return and Name kept exams open the exam handed over with no press: gl_workspace.js's bar opens exam-folder by itself when allowed",
    /const key = opts\.key \|\| "exam-folder"/.test(ws7) && /if \(remembered && opts\.auto !== false && !\/\[\?&\]\(noauto\|package\)\\b\/\.test\(location\.search\)\) try \{\s*if \(\(await remembered\.queryPermission\(\{ mode \}\)\) === "granted" && \(!opts\.canAuto \|\| opts\.canAuto\(\)\) && accept\.includes\(\(await kind\(remembered\)\)\.kind\)\) go\(remembered, true\);/.test(ws7)
    && barPages.every(p => { const m = read(p).match(/GLW\.bar\(\$\("wsBar"\), \{[^\n]*/); return m && !/auto: false|canAuto|key: "/.test(m[0]); }));
  check("P3 Grade keeps its rule: the grader's name first (phase 2b prefills it)", /canAuto: \(\) => !!\$\("grader"\)\.value\.trim\(\)/.test(read("GradeLoop_grade.html")));
  check("P4 the step page's Project bar names the exam that was handed over (finding 3): the folder bar's exam first, then the handed-over exam-folder",
    /remembered = h;[\s\S]{0,400}projH = h; projKind = k\.kind; projDraw\(\);/.test(ws7) && /let h = projH, k = projKind;\s*if \(!h\) \{ const f = await whereFolder\(\);/.test(ws7));

  // ------------------------------------------------------------------ 8. Fixes on the check-in pages (fourth run)
  const custom = filled(c => { c.privacy.level = "custom"; c.privacy.names_check = false; });
  // changed on purpose (E110): four protections, "keeps nothing" removed; Look for names off is one off
  check("X1 the privacy meter counts protections on: \"4 of 4 protections on\", full at Maximum (finding 6; four protections, E110)",
    C.privacyState(filled()).onCount === 4 && C.privacyState(filled()).meterText === "4 of 4 protections on" && C.privacyState(custom).onCount === 3
    && C.privacyState(custom).meterText === "3 of 4 protections on" && /\$\("meter"\)\.value = ps\.onCount;/.test(checkin) && /max="4" low="1" high="3" optimum="4" aria-label="Protections on"/.test(checkin));
  const fmt = checkin.slice(checkin.indexOf('id="v-format"'), checkin.indexOf("</section>", checkin.indexOf('id="v-format"')));
  check("X2 the format-only page: the Assessment folder row laid out as on Your exam, in its own box, \"Registered: ...\" said once, under the row (finding 7)",
    /<\/div>\n  <div class="box grid2">\n    <label for="f_folder">Assessment folder<\/label><span><input type="text" id="f_folder"[^>]*> <button class="small" id="bFCreate" data-req="create">Register the exam<\/button><\/span>\n    <span><\/span><span class="err" id="fCreateMsg" role="alert"><\/span>\n  <\/div>\n  <p class="muted" id="fCreatedLine"><\/p>/.test(fmt)
    && !/say\(`(Created|Registered)/.test(checkin));
  const sig = { signed_by: "A. Instructor", signed_at: "2026-12-16T09:00:00-08:00" }, before9 = filled(), after9 = filled(c => c.exam.printing.students = 50);
  const ch = C.changedLines(C.agreementHTML(before9, sig), C.agreementLines(after9));
  check("X3 signing again: each line that changed since the last signature is marked \"changed\" (a dark edge); unchanged lines plain (finding 9)",
    ch.size === 1 && [...ch][0].startsWith("Format the exam and print 52 booklets") && C.changedLines(null, C.agreementLines(after9)).size === 0
    && C.changedLines(C.agreementHTML(before9, sig), C.agreementLines(before9)).size === 0
    && /<li id="agreeLine-\$\{\+\+nLine\}"\$\{changed\.has\(x\.text\) \? ' class="changed"' : ""\}>/.test(checkin) && /li\.changed \{ border-left:4px solid var\(--accent\);/.test(checkin));
  const ws8 = read("gl_workspace.js");
  check("X4 Where am I? on every check-in page, for the exam the check-in has open (finding 10)",
    /if \(\(!here\(\) && !onCheckin\(\)\) \|\| document\.getElementById\("glwBtn"\)\) return;/.test(ws8) && /const h = onCheckin\(\) \? whereH : await DB\.get\("exam-folder"\);/.test(ws8)
    && /if \(v !== "board"\) GLW\.where\(\{ folder: dir \}\);/.test(checkin) && /document\.body\.append\(pan, btn\);/.test(ws8));
  check("X5 Create is renamed Register the exam; \"Created\" becomes \"Registered\"",
    (checkin.match(/data-req="create">Register the exam<\/button>/g) || []).length === 2 && /dir \? "Registered" : "Register the exam"/.test(checkin)
    && C.reds(C.blank(), "exam", {}).some(r => r.key === "create" && r.text === "Register the exam") && !/>Create<|"Create"|Created:/.test(checkin));
  check("X6 Scan in's step pills have no \"›\" between steps (the stylesheet review)", !/\.steps span \+ span::before/.test(read("GradeLoop_scan_in.html")));

  // ------------------------------------------------------------------ the coordinator's fixes of 15:30 (1 and 2)
  // No page text in the check-in names agreement.html or checkin.json: its HTML (comments removed), the strings its
  // script shows (the file operations and comments removed), and the messages gl_checkin.js gives the page.
  const ckScript = (checkin.match(/<script>\n"use strict";([\s\S]*?)<\/script>/) || [, ""])[1]
    .replace(/\/\/[^\n]*/g, "").replace(/getFileHandle\("(agreement\.html|checkin\.json)"\)/g, "").replace(/writeFile\(at, "(agreement\.html|checkin\.json)"/g, "").replace(/removeEntry\("agreement\.html"\)/g, "");
  const ckHtml = checkin.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<!--[\s\S]*?-->/g, "");
  let replyErr = ""; for (const t of ["no json here", "{ not json }"]) { try { C.parseReply(t); } catch (e) { replyErr += e.message; } }
  const fileNames = /agreement\.html|checkin\.json/;
  check("N1 no page text in the check-in names agreement.html or checkin.json: \"Signed. Your agreement is saved with this exam.\", \"Open the signed agreement\"",
    !fileNames.test(ckHtml) && !fileNames.test(ckScript) && !fileNames.test(replyErr) && !fileNames.test(C.reds(filled(c => c.exam.title = "sk-ant-api03-" + "x".repeat(40)), "exam", { created: true }).map(r => r.text).join(" "))
    && checkin.includes('say("Signed. Your agreement is saved with this exam.");') && checkin.includes(">Open the signed agreement</button>"),
    [fileNames.test(ckHtml) && "html", fileNames.test(ckScript) && "script", fileNames.test(replyErr) && "reply"].filter(Boolean).join(", "));

  // ------------------------------------------------------------------ the Certifier's run of f12d9a6, fault 2
  const fnOf = (src, re) => (src.match(re) || [""])[0];
  const createFn = fnOf(checkin, /async function create\(nameInput\) \{[\s\S]*?\n\}/), openFn = fnOf(checkin, /async function openExam\(x\) \{[\s\S]*?\n\}/);
  check("X7 right after Register the exam (Your exam and the format-only page, one function), and on opening an exam, Where am I? shows on that page",
    /await rememberExamFolder\(dir\);\n  GLW\.where\(\{ folder: dir \}\);/.test(createFn) && /await rememberExamFolder\(dir\); if \(me !== turn\) return;\n  GLW\.where\(\{ folder: dir \}\);/.test(openFn)
    && /\$\("bCreate"\)\.onclick = \(\) => create\("e_folder"\);/.test(checkin) && /\$\("bFCreate"\)\.onclick = \(\) => create\("f_folder"\);/.test(checkin)
    && /function where\(opts = \{\}\) \{[^\n]*if \("folder" in opts\) whereH = opts\.folder \|\| null; whereRefresh\(\); \}/.test(read("gl_workspace.js")));

  // ------------------------------------------------------------------ André Knoesen's Chrome run of f1c23a7 (fixes of 18:45 and 18:47)
  const twin = new Dir("GradeLoop exams");
  for (const [nm, at] of [["Engineering6_FinalExamination_WQ2020_3", 3], ["Engineering6_FinalExamination_WQ2020_4", 4]]) {
    const d = examFolder(nm, filled(c => { c.exam.title = "Engineering 6 Final Examination"; c.exam.term = "Winter 2020"; c.exam.folder_name = nm; })); d.items.get("checkin.json").at = at; twin.items.set(nm, d); }
  const TW = (await C.yourExams(twin)).withCheckin;
  const rowOf = x => `<div class="exrow"><div><b>${x.title}</b>${x.term ? ` <span>${x.term}</span>` : ""}<span class="exfolder">${x.name}</span></div>`;
  check("K1 Assessments in GradeLoop: under the title and term, each row names its assessment folder in small grey text, so two exams of the same title and term differ",
    TW.length === 2 && TW[0].title === TW[1].title && TW[0].term === TW[1].term && rowOf(TW[0]) !== rowOf(TW[1])
    && checkin.includes('`<div class="exrow"><div><b>${esc(x.title)}</b>${x.term ? ` <span>${esc(x.term)}</span>` : ""}<span class="exfolder">${esc(x.name)}</span>${x.progress || ""}</div>')
    && /\.exrow \.exfolder \{ display:block; font-size:13px; color:var\(--muted\); \}/.test(checkin));
  check("K2 \"Start from the answers of\": each choice reads \"<title>, <term> (<folder name>)\"",
    C.examChoice(TW[0]) === "DEMO 101 Engineering 6 Final Examination, Winter 2020 (Engineering6_FinalExamination_WQ2020_4)"
    && /earlier\.map\(\(x, i\) => `<option value="\$\{i\}">\$\{esc\(GLC\.examChoice\(x\)\)\}<\/option>`\)/.test(checkin));
  const boardSec = checkin.slice(checkin.indexOf('<section id="v-board"'), checkin.indexOf("</section>", checkin.indexOf('<section id="v-board"')));
  const order = ['id="boardTitle"', 'id="boardPath"', 'id="boardHere"', 'id="bdNeeds"', 'id="bContinue"', 'id="contLine"', '<details id="contract">', 'id="bToChange"'].map(t => boardSec.indexOf(t));
  const beforeNeeds = boardSec.slice(0, boardSec.indexOf('id="bdNeeds"'));
  check("K3 the board, top to bottom: heading, path, You are here, the step's needs (plain, no box), Continue, its line, the agreement box, then the two links, smaller",
    order.every((x, i) => x >= 0 && (!i || x > order[i - 1])) && (beforeNeeds.match(/<details/g) || []).length === (beforeNeeds.match(/<\/details>/g) || []).length
    && !boardSec.includes("needsBox") && /<button class="quiet small" id="bToChange">/.test(boardSec), order.join(","));
  check("K4 Hand out's needs line, as written", W.STEP.author.needs === "GradeLoop lays out your prepared exam with an answer box for every answer; you check the questions and approve the print file.");
  check("K5 the header of the door and the check-in: the label \"Working on this computer: nothing sent\" beside Help, in place of the old line (E186); the door's two grey lines one size",
    [doorPage, checkin].every(h => /<span class="links"><span class="net" id="glNet" role="status" aria-live="polite">Working on this computer: nothing sent<\/span><a href="help\.html" target="_blank" rel="noopener">Help<\/a><\/span><\/header>/.test(h))
    && /\.door p\.muted\{font-size:15px;margin:6px 0 0\}/.test(doorPage) && (doorPage.match(/<p class="muted">/g) || []).length === 4);     // phase 2b: "All you need to start is your exam" first (ruling of 21:03)

  // ------------------------------------------------------------------ the door with the loop (work order of 19:25, design's Amendment to section 1)
  const at = t => doorPage.indexOf(t);
  const ord = ['<header class="top">', "<h1>Exams and assignments, graded on your own computer.</h1>", '<figure class="loop"', "<h2>Do you already have GradeLoop's working folder?</h2>",
    'id="bYes"', 'id="bNo"', '<p class="err" id="refuse"', '<p class="muted">All you need to start is your exam', '<p class="muted">GradeLoop keeps its own copy of each assessment in an assessment folder', '<p class="muted">A window opens at Documents',
    '<p class="muted">Your browser (Chrome or Edge)', "<details><summary>What GradeLoop does</summary>"].map(at);
  check("L1 the door, top to bottom: header, headline, the loop, the question and both buttons, the grey lines (the first: all you need to start is your exam; then GradeLoop's working folder), What GradeLoop does",
    ord.every((x, i) => x >= 0 && (!i || x > ord[i - 1])), ord.join(","));
  const dsvg = W.loopSVG({ mode: "door" });
  check("L2 the door's loop is the one loop (GLW.drawLoop, addendum 5, C3; tests/door_loop.js retired): the eight points and the Check-in point; no link inside it, no key",
    /<figure class="loop" id="doorLoop"/.test(doorPage) && /GLW\.drawLoop\(\$\("doorLoop"\), \{ mode: "door" \}\);/.test(doorPage) && !fs.existsSync(path.join(ROOT, "tests", "door_loop.js"))
    && JSON.stringify(pts(dsvg).map(x => x.id)) === JSON.stringify(W.STEPS.map(x => x.id)) && !/<a[\s>]/.test(dsvg) && !/class="key"/.test(dsvg)
    && !/<style>[\s\S]*\.seg[\s\S]*<\/style>/.test(doorPage) && /\.door \.loop\{max-width:760px;/.test(doorPage));
  check("L3 \"Start here\": the Check-in point a plain dark dot, no state in gold, no tick, a station's size, its label; the middle reads \"Every exam or assignment starts at Check-in\" and \"then follows the loop, one step at a time.\"",
    /<g class="st lit start" id="lp-checkin"/.test(dsvg) && />Start here<\/text>/.test(dsvg) && /\.loop \.st\.start circle \{ fill:var\(--accent\); stroke:var\(--accent\); \}/.test(css)
    && dsvg.includes("<b>Every exam or assignment starts at Check-in</b><span>then follows the loop, one step at a time.</span>")
    && (() => { const g = (dsvg.match(/<g class="st lit start" id="lp-checkin"[\s\S]*?<\/g>/) || [""])[0], r0 = (g.match(/<circle [^>]*r="(\d+)"/) || [])[1],
         r1 = (dsvg.match(/<g class="st lit" id="lp-author"[^>]*>\s*<circle [^>]*r="(\d+)"/) || [])[1];
         return !!g && !/class="n"|✓/.test(g) && !!r0 && r0 === r1; })());

  // ------------------------------------------------------------------ addendum 7, E5: an exam to name is a task, not the next step
  {
    const ex = examFolder("DEMO101_Final_E5", filled(), { signed: true });
    ex.dir("print").put("print_DEMO101FN_LEGAL.pdf", "%PDF"); ex.dir("exam").put("exam.json", JSON.stringify({ code: "DEMO101FN", boxes: [] }));
    ex.dir("scans").put("scan_batch1.pdf", "%PDF"); ex.dir("classlist").put("classlist.csv", "Student,ID\n");
    ex.dir("output").put("record.json", JSON.stringify({ decisions: { "009": "keep" } }));
    ex.dir("identity").put("matches.csv", "exam_number,student_number,name,outcome\n001,990000001,A,matched\n009,,,NEEDS INSTRUCTOR REVIEW\n");
    ex.dir("grading").dir("exam").put("exam.json", JSON.stringify({ code: "DEMO101FN", boxes: [] }));
    const S = await W.examStatus(ex), at = W.hereStep(S, S.path), task = S.items.find(it => it.id === "match"), n = await W.nextStep(ex);
    const ret = read("GradeLoop_return.html");
    check("E5 one exam not yet named: Sort and match's Continue names the next step on the path (not Sort and match), the exam to name stays a red line of its own (Where am I?, the board), and Return still holds it back",
      !!task && task.task && !task.done && task.state === "task" && at !== "scan" && n.id === at && n.name !== "Sort and match" && W.STEP[at].name === n.name
      && W.tasksOf(S).length === 1 && /Open the Match page/.test(W.taskLine(task)) && /class="glw-task/.test(W.renderStatus(S, null, true))
      && /<div id="boardTasks"><\/div>/.test(checkin) && /function drawTasks\(\) \{ \$\("boardTasks"\)\.innerHTML = GLW\.gradeProgress\(status\) \+ GLW\.tasksOf\(status\)/.test(checkin)
      && /toReturn = matches\.filter\(x => x\.outcome === "matched" && \(!ONLY \|\| RETALL \|\| ONLY\.has\(x\.sid\)\)\);/.test(ret), `here ${at}, next ${n.name}, task ${JSON.stringify(task)}`);
  }

  // ------------------------------------------------------------------ the end
  let failed = 0;
  for (const r of results) { if (!r.ok) failed++; console.log(`${r.ok ? "PASS" : "FAIL"}  ${r.name}${!r.ok && r.detail ? "  (" + r.detail + ")" : ""}`); }
  console.log(failed ? `\nFAIL (${failed} of ${results.length} checks failed)` : `\nPASS (${results.length} checks)`);
  process.exit(failed ? 1 : 0);
})().catch(e => { console.log("FAIL  the test stopped: " + (e && e.stack || e)); process.exit(1); });
