// Check the rules for taking in an assignment's submissions (submission format 1.0, sections 3 and 5): gl_submissions.js and
// the submissions command of transformers/canvas.py. Order 0600 of 24 December 2026, D1 and D2.
//
//   cd <the GradeLoop folder>
//   node tests/check_submissions.js        (Node 22 or later and Python; no browser; a few seconds)
//
// Every student and answer is invented (numbers start with 99). Each planted fault must be found by its own step and no
// other: so each is also let in, and the rest of the file must then pass.
"use strict";
const fs = require("fs"), os = require("os"), path = require("path"), { spawnSync } = require("child_process");
const U = require("../gl_submissions.js"), F = require("./submissions_fixture.js");
const ROOT = path.resolve(__dirname, ".."), J = JSON.stringify, results = [];
const check = (name, ok, detail) => { results.push(!!ok); console.log(`${ok ? "PASS" : "FAIL"}  ${name}${!ok && detail !== undefined ? "  (" + (typeof detail === "string" ? detail : J(detail)) + ")" : ""}`); };
const ASG = U.assignmentOf(F.EXAM, F.RECORD, F.PUBLISHED);
const image = async b => { if (b[0] !== 0xff || b[1] !== 0xd8 || b.at(-1) !== 0xd9) throw new Error("not an image"); };
const run = (buf, letIn = [], o = {}) => { const blob = new Blob([buf]); return U.checkFile({ name: o.name || "x.bsz", size: blob.size, blob: async () => blob }, ASG, { image, letIn, ...o }); };

async function validFiles() {
  const ok = await run(F.bsz());
  check("V1 a file with every unit type is taken: typed, typed with a word count, typed and image, image", !ok.held && !ok.faults.length && !ok.dropped.length && !ok.unanswered.length && !ok.short.length
    && ok.answers.q00.text.startsWith("The gain") && ok.answers.q02.text && ok.answers.q02.images.length === 1 && ok.answers.q03.images.length === 1 && ok.version === 2 && !ok.earlier, ok);
  const em = await run(F.bsz({ answers: { q00: null, q01: "  \n " }, images: { q02: 0 } }));
  check("V2 an empty unit and one of spaces only are unanswered; typed text without its image is an answer", !em.held && J(em.unanswered) === '["q00","q01"]' && em.answers.q00.text === null, em);
  const sh = await run(F.bsz({ answers: { q01: "one two\nthree" } }));
  check("V3 fewer words than asked: taken in, and recorded with both numbers", !sh.held && J(sh.short) === '[{"unit":"q01","asked":5,"words":3}]', sh.short);
  const old = await run(F.bsz({ change: p => { p.assignment_fingerprint = F.OLD; } }));
  check("V4 an earlier version's fingerprint is taken in and marked with which", !old.held && old.version === 1 && old.earlier, old);
  const two = await run(F.bsz({ images: { q02: 2 } }));
  check("V5 two images in one unit are kept in order", !two.held && two.answers.q02.images.map(b => Buffer.from(b).includes("q02 1")).join() === "true,false", two.faults);
  check("V6 what the file says about itself is recorded", ok.stated.personal_info_confirmed === true && ok.stated.app_version === "0ac10db" && ok.stated.last_saved && ok.stated.personal_info_wording === "pi-1");
  check("V7 the ending is taken in capital letters", !(await run(F.bsz(), [], { name: "X.BSZ" })).held);
}

// G24 (E159): each typed answer against its own fingerprint in the file's list
async function typedFingerprints() {
  const N = (o = {}) => F.bsz({ typedList: true, ...o }), T = "5\u2220 30\u00B0\n", code = r => r.faults.map(f => f.code).join(), data = r => J(r.faults[0] && r.faults[0]);
  const good = await run(N({ answers: { q00: T, q01: "" } })), p0 = {}; N({ answers: { q00: T }, after: p => Object.assign(p0, p) });
  check("G24a a file with typed answers and pictures untouched passes, with no mark; the entry is the SHA-256 of the exact text", !good.held && !good.typed_unchecked && good.answers.q00.text === T && p0.files["q00.answer"] === "0d61c7a7b67ef5d6cdec17efa182b7fc87327e5686c815fd34540d17a3b6773b" && !("q03.answer" in p0.files), [good.faults, p0.files]);
  const edited = await run(N({ after: p => { p.submission_data.q00.answer += " and more"; } })), space = await run(N({ after: p => { p.submission_data.q00.answer += " "; } }));
  check("G24b a typed answer edited by hand is held as changed, one space too, and the record names the unit", [edited, space].every(r => r.held && code(r) === "files" && data(r).includes('"changed"') && data(r).includes('"q00"')), [edited.faults, space.faults]);
  const gone = await run(N({ after: p => { p.submission_data.q00.answer = null; } })), more = await run(N({ after: p => { p.submission_data.q03.answer = "typed later"; } })), cut = await run(N({ after: p => { delete p.files["q01.answer"]; } }));
  check("G24c an answer taken out, one put in, and one entry taken off the list are held", gone.held && data(gone).includes('"missing"') && more.held && data(more).includes('"extra"') && cut.held && data(cut).includes('"extra"'), [gone.faults, more.faults, cut.faults]);
  const old = await run(F.bsz()), oldBad = await run(F.bsz({ after: (p, e) => { e.find(x => x[0] === "q02_image_1.jpg")[1] = Buffer.from([0xff, 0xd8, 1, 0xff, 0xd9]); } })), none = await run(F.bsz({ answers: { q00: null, q01: null, q02: null } }));
  check("G24d a file made before the check is taken in and marked; its pictures are still checked; one with no typed answer has no mark", !old.held && old.typed_unchecked === true && oldBad.held && !none.held && !none.typed_unchecked, [old.faults, oldBad.faults, none]);
  const let1 = await run(N({ after: p => { p.submission_data.q00.answer = "changed"; } }), ["files"]);
  check("G24e the instructor can still let a changed file in, as with a changed picture", !let1.held && let1.answers.q00.text === "changed", let1.faults);
}

async function plantedFaults() {
  const jpg = "q02_image_1.jpg", at = (e, n) => e.find(x => x[0] === n), B = Buffer.from, EMPTY_JPG = B([0xff, 0xd8, 0xff, 0xd9]);
  const pay = (bytes, o) => F.bsz({ after: (p, e) => { if (bytes) e[0][1] = B(bytes); if (o) e[0][2] = o; } }), change = f => F.bsz({ change: f });
  const cases = [     // name, code, file, options, and what the record must say
    ["1a wrong ending", "ending", F.bsz(), { name: "x.zip" }],
    ["1b not a zip", "payload", B("not a zip at all, but long enough to look for one"), {}, "zip"],
    ["1b an empty file", "payload", Buffer.alloc(0), {}, "zip"],
    ["1b cut short", "payload", F.bsz().subarray(0, 700), {}, "zip"],
    ["1b no payload", "payload", F.bsz({ after: (p, e) => { e[0] = ["a.txt", B("x")]; } }), {}, "none"],
    ["1b two payloads", "payload", F.bsz({ after: (p, e) => { e.push(["second.json", B("{}")]); } }), {}, "several"],
    ["1b a name twice", "payload", F.bsz({ after: (p, e) => { e.push([jpg, B("other")]); } }), {}, "twice"],
    ["1b not plain JSON", "payload", pay("gb1:eyJhIjoxfQ=="), {}, "json"],
    ["1b JSON that is a list", "payload", pay("[]"), {}, "json"],
    ["1b not UTF-8", "payload", pay([0x7b, 0x22, 0xff, 0x22, 0x3a, 0x31, 0x7d]), {}, "json"],
    ["1b encrypted", "payload", pay(null, { flags: 1 }), {}, "json"],
    ["1b two names for one entry", "payload", pay(null, { localName: "z".repeat(F.STEM.length) + ".json" }), {}, "json"],
    ["1b more than 200 entries", "payload", F.bsz({ extra: Object.fromEntries(Array.from({ length: 200 }, (_, i) => [`n${i}.txt`, "x"])) }), {}, "size"],
    ["1b says it unpacks to more than 200 MB", "payload", pay(null, { size: 210 * 1024 * 1024 }), {}, "size"],
    ["1b unpacks to more than it says", "payload", pay(" ".repeat(5e6) + "{}", { size: 10 }), {}, "json"],
    ["2 no format", "format", change(p => { delete p.format; })],
    ["2 another format", "format", change(p => { p.format = "gradeloop-submission-2.0"; })],
    ["3 another assignment", "assignment", change(p => { p.assignment_fingerprint = F.OTHER; })],
    ["3 no fingerprint", "assignment", change(p => { delete p.assignment_fingerprint; })],
    ["4 a changed image with its old fingerprint", "files", F.bsz({ after: (p, e) => { at(e, jpg)[1] = Buffer.concat([B([0xff, 0xd8]), B("edited"), B([0xff, 0xd9])]); } }), {}, "changed"],
    ["4 an entry not in files", "files", F.bsz({ after: (p, e) => { e.push([F.STEM + "_answers.pdf", B("hello")]); } }), {}, "extra"],
    ["4 a listed entry that is absent", "files", F.bsz({ after: p => { p.files["gone.txt"] = "0".repeat(64); } }), {}, "missing"],
    ["4 no files list", "files", F.bsz({ after: p => { delete p.files; } }), {}, "none"],
    ["6a an unknown unit", "unit", change(p => { p.submission_data.q77 = { answer: "x", images_submitted: 0 }; })],
    ["6a an image for an unknown unit", "unit", F.bsz({ extra: { "q77_image_1.jpg": "x" } })],
    ["6a no submission_data", "unit", F.bsz({ images: { q02: 0, q03: 0 }, change: p => { delete p.submission_data; } })],
    ["6b too many images", "piece", F.bsz({ images: { q02: 3 } }), {}, "too_many_images"],
    ["6b an image in a typed unit", "piece", F.bsz({ images: { q00: 1 } }), {}, "image_not_taken"],
    ["6b text in an image unit", "piece", F.bsz({ answers: { q03: "typed here" } }), {}, "text_not_taken"],
    ["6b images_submitted does not match", "piece", change(p => { p.submission_data.q02.images_submitted = 2; }), {}, "image_count"],
    ["6b image numbers with a gap", "piece", F.bsz({ images: { q02: 0 }, extra: { "q02_image_2.jpg": EMPTY_JPG }, change: p => { p.submission_data.q02.images_submitted = 1; } }), {}, "image_count"],
    ["6b an image that cannot be read", "piece", F.bsz({ jpg: n => n === jpg ? B("this is no image") : null }), {}, "image_unreadable"],
    ["6b an answer that is not text", "piece", F.bsz({ answers: { q00: 42 } }), {}, "answer"],
    ["6c 4,001 characters", "length", F.bsz({ answers: { q00: "\u{1F600}".repeat(4001) } }), {}, "characters"],
    ["6c text that does not fit its page", "length", F.bsz(), { fits: async (t, u) => u.id !== "q00" }, "page"],
  ];
  const missed = [], leaked = [], hits = new Set();
  for (const [name, code, buf, o = {}, what] of cases) {
    const r = await run(buf, [], o); hits.add(code);
    if (r.held !== code || r.faults.some(f => f.code !== code) || r.answers || r.dropped.length || (what && !r.faults.some(f => f.what === what))) missed.push([name, r.held, r.faults]);
    const li = await run(buf, [code], o);
    if (code === "payload" ? li.held !== "payload" : li.held || li.faults.some(f => f.code !== code) || !li.answers) leaked.push([name, li.held, li.faults]);
  }
  check(`F1 each of ${cases.length} planted faults is held by its own step and no other`, !missed.length, missed);
  check("F2 let in, each goes on and meets no other fault; a file that cannot be opened cannot be let in", !leaked.length, leaked);
  check("F3 every step that holds has a planted fault", J([...hits].sort()) === J(U.STEPS.map(s => s[1]).filter(c => c !== "student").sort()), [...hits]);
  const cr = await run(F.bsz({ answers: { q00: "a\r\n".repeat(2000) } })), max = await run(F.bsz({ answers: { q00: "\u{1F600}".repeat(4000) } }));
  check("F4 4,000 characters pass: an emoji is one, and so is a line break", !cr.held && !max.held && cr.answers.q00.text === "a\n".repeat(2000), [cr.faults, max.faults]);
  const many = F.bsz({ answers: { q00: 42 }, change: p => { p.format = "x"; p.submission_data.q77 = {}; } }), got = [];
  let last; for (const l of [[], ["format"], ["format", "unit"], ["format", "unit", "piece"]]) { last = await run(many, l); got.push(last.held); }
  check("F5 three faults: each is met in its order, one let in at a time", J(got) === '["format","unit","piece",null]' && last.answers.q00.text === null && !("q77" in last.answers), got);
  const three = await run(F.bsz({ images: { q02: 3 } }), ["piece"]);
  check("F6 too many images, let in: the unit's pages are filled in order and no more", three.answers.q02.images.length === 2 && Buffer.from(three.answers.q02.images[1]).includes("q02 2"));
  const files = await run(F.bsz({ images: { q02: 1 }, after: (p, e) => { e.find(x => x[0] === "q02_image_1.jpg")[1] = B("edited"); e.push(["q02_image_2.jpg", B("x")], ["q77_image_1.jpg", B("x")]); p.files["q03_image_9.jpg"] = "0".repeat(64); p.files["gone.txt"] = "0".repeat(64); } }));
  const spots = files.faults.filter(f => f.code === "files").map(f => [f.entry, f.what, f.unit || ""].join(" ")).sort();
  check("F7 an image that is changed, extra or missing is recorded with its unit beside its entry; what belongs to no unit has none (interface 3.5)",
    J(spots) === J(["gone.txt missing ", "q02_image_1.jpg changed q02", "q02_image_2.jpg extra q02", "q03_image_9.jpg missing q03", "q77_image_1.jpg extra "]), files.faults);
}

async function dropped() {
  const SECRET = "Testfam0, Testgiv0";
  const id = await run(F.bsz({ extra: { "readme.txt": "x" }, change: p => { p.Student_Name = SECRET; p.submission_data.q00["e-mail"] = SECRET; p.extra = [{ deep: { "SIS User ID": SECRET } }]; p.submission_data.name = { answer: SECRET }; } }));
  const places = id.dropped.map(d => d.key || d.entry).sort();
  check("D1 identity keys at any depth and an unknown entry are dropped and recorded by place, never held", !id.held && !id.faults.length && J(places) === J(["Student_Name", "extra.0.deep.SIS User ID", "readme.txt", "submission_data.name", "submission_data.q00.e-mail"].sort()), [id.held, places]);
  check("D2 no dropped value is anywhere in what the check gives", !J(id).includes("Testfam"));
  check("D3 whole keys only: pdf_filename, course_code and surname are not identity keys; each of the sixteen is", !["pdf_filename", "course_code", "surname", "names"].some(U.isIdentityKey)
    && ["name", "student-name", "First Name", "LASTNAME", "full_name", "Email", "email_address", "sid", "student_id", "studentNumber", "sis_id", "sis_user_id", "NetID", "user id", "login_id", "canvas_id"].every(U.isIdentityKey));
}

function canvasNames() {
  const tmp = fs.mkdtempSync(path.join(os.tmpdir(), "gl_sub_"));
  try {
    const names = ["testfam1testgiv1_1201_77_a.bsz", "testfam2testgiv2_LATE_10240000001234567_78_b.bsz", "testfam9testgiv9_555_79_x_1201_80_y.bsz", "testfam3testgiv3_1203_81_c.bsz", "a.bsz",
      "anon_Ab3dE_82_d.bsz", "LATE_anon_Ab3dE_83_d.bsz", "testfam1testgiv1_1201_84_my_LATE_5_6_x.bsz"];
    fs.writeFileSync(path.join(tmp, "files.csv"), "file\n" + names.join("\n") + "\n");
    fs.writeFileSync(path.join(tmp, "e.csv"), 'Student,ID,SIS User ID,SIS Login ID,Section,Homework 1 (5)\nPoints Possible,,,,,30\n"Testfam1, Testgiv1",1201,990000001,t1,ENG 99,\n'
      + '"Testfam2, Testgiv2",10240000001234567,990000002,t2,ENG 99,\n"Testfam3, Testgiv3",1203,,t3,ENG 99,\n');
    const r = spawnSync("python", [path.join(ROOT, "transformers", "canvas.py"), "submissions", "files.csv", "e.csv"], { cwd: tmp, encoding: "utf8" });
    const rows = r.status ? [] : fs.readFileSync(path.join(tmp, "submissions.csv"), "utf8").trim().split(/\r?\n/).slice(1).map(l => l.split(",").slice(1));
    const want = [["990000001", "", "77", ""], ["990000002", "late", "78", ""], ["", "", "79", "student"], ["", "", "81", "student"], ["", "", "", "name"], ["", "", "82", "anonymous"], ["", "late", "83", "anonymous"], ["990000001", "", "84", ""]];
    check("C1 Canvas's names: the student, the late mark and the upload number; the student's own part of a name never decides", J(rows) === J(want), [r.stderr, rows]);
  } finally { fs.rmSync(tmp, { recursive: true, force: true }); }
}

function whichFile() {
  const R = (file, student_id, upload, why = "") => ({ file, student_id, upload, late: "", why }), P = (file, student_id, upload, outcome) => ({ file, student_id, upload, outcome });
  const fate = (rows, prior = [], graded = false) => U.sortOut(rows, prior, graded).map(x => x.fate + (x.why ? ":" + x.why : "")).join(" ");
  check("S1 two files from one student: the later upload is used, also when the numbers differ in length",
    fate([R("a", "1", "9"), R("b", "1", "10"), R("c", "2", "10240000000000001"), R("d", "2", "10240000000000002")]) === "not_used:earlier check not_used:earlier check");
  check("S2 the same download again changes nothing", fate([R("a", "1", "9"), R("n", "", "", "name")], [P("a", "1", "9", "kept_out"), P("n", "", "", "held")]) === "same same");
  check("S3 a newer file replaces before grading, and is only recorded after", fate([R("b", "1", "10")], [P("a", "1", "9", "taken_in")]) === "check" && fate([R("b", "1", "10")], [P("a", "1", "9", "let_in")], true) === "not_used:being_graded");
  check("S4 after grading has begun, a student who is not in yet is still taken", fate([R("b", "1", "10"), R("c", "2", "11")], [P("a", "1", "9", "held")], true) === "check check");
  check("S5 an older download does not put an older file back; a file with no known student is held", fate([R("z", "1", "8"), R("q", "", "5", "student")], [P("a", "1", "9", "taken_in")]) === "not_used:earlier held");
}

function numbersAndMap() {
  const used = new Set(); for (let i = 0; i < 999; i++) used.add(U.drawNumber(used, 40));
  let full = false; try { U.drawNumber(used, 40); } catch (e) { full = true; }
  check("N1 999 numbers, all different, 001 to 999; then it stops", used.size === 999 && [...used].every(n => /^\d{3}$/.test(n) && n !== "000") && full);
  const firsts = Array.from({ length: 200 }, () => +U.drawNumber(new Set(), 40)), up = firsts.filter((n, i) => i && n > firsts[i - 1]).length;
  check("N2 at random, in no order; four digits for a class above 500", up > 60 && up < 140 && /^\d{4}$/.test(U.drawNumber(new Set(), 501)), up);
  const csv = U.matchesCsv([{ number: "417", student_id: "990000001", outcome: "taken_in" }, { number: "032", student_id: "990000002", outcome: "let_in" }, { student_id: "990000003", outcome: "held" }], s => `Testfam${s.at(-1)}, Testgiv${s.at(-1)}`);
  check("N3 the name map is in the exam route's form, in number order, with only the files that are in",
    csv === 'exam_number,student_number,name,outcome\n032,990000002,"Testfam2, Testgiv2",matched\n417,990000001,"Testfam1, Testgiv1",matched\n', csv);
  const kinds = t => U.splitMath(t).map(s => s.kind[0]).join(""), T = ["a $x$ b $$y$$", "$5 or $6", "only $5", "$$a", "$$ $$ $", "a\n$x\n+y$", ""];
  check("M1 mathematics is split as the app splits it, and nothing is lost", J(T.map(kinds)) === J(["titd", "it", "t", "t", "dt", "ti", ""]) && T.every(t => U.splitMath(t).map(s => s.source).join("") === t), T.map(kinds));
}

function pageWords() {
  const h = fs.readFileSync(path.join(__dirname, "..", "GradeLoop_submissions.html"), "utf8"), words = JSON.parse(h.match(/const WORDS = (\{[\s\S]*?\n\});/)[1]), codes = U.STEPS.map(x => x[1] || x);
  const used = new Set([...h.matchAll(/data-w="([^"]*)"|\["(25 [a-z ]+)", |(?:W|stop|list)\("([^"]*)"/g)].map(m => m[1] || m[2] || m[3]).filter(k => !/ $/.test(k)));
  for (const c of codes) used.add("26 " + c).add(U.CANNOT_LET_IN.has(c) ? "27 cannot let in" : "27 means " + c);
  const none = [...used].filter(k => !words[k]), sign = Object.entries(words).filter(([, t]) => /[^\x20-\x7e]/.test(t)).map(x => x[0]);
  check("T1 every sentence the page can show is in its table of the coordinator's words, in plain characters (E107)", used.size > 45 && !none.length && !sign.length, [used.size, none, sign]);
}

(async () => {
  await validFiles(); await typedFingerprints(); await plantedFaults(); await dropped(); canvasNames(); whichFile(); numbersAndMap(); pageWords();
  const bad = results.filter(x => !x).length; console.log(bad ? `FAIL: ${bad} of ${results.length}` : `PASS: ${results.length} checks`); process.exit(bad ? 1 : 0);
})().catch(e => { console.log("FAIL  " + (e.stack || e)); process.exit(1); });
