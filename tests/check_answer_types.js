// How each answer arrives (input specification 0.7, sections 3 and 7): the gate reads the tag after a unit's points, stops
// on what GradeLoop does not take, and gives every unit its type and counts; the changes of the answer-unit screen; the
// record and its check. Node only; the folder is invented, in memory: no real course and no student.
//   node tests/check_answer_types.js
"use strict";
const GLI = require("../gl_intake.js");
let ok = 0, n = 0;
const check = (t, c, d) => { n++; if (c) ok++; console.log((c ? "PASS  " : "FAIL  ") + t + (c || !d ? "" : "\n      " + d)); };
const J = JSON.stringify;
// the specification's own assignment example (section 8), with its solutions and rubric
const PARTS = [["(a) (5 points) [typed]", "Is the stage inverting? Justify in one or two sentences."], ["(b) (10 points) [typed, at least 50 words]", "Explain how a 600 Ω source resistance changes the gain you would measure."],
  ["(c) (10 points) [typed and image, up to 2]", "Build the stage on your breadboard. Give the gain you measured, and add a photo of the circuit."], ["(d) (5 points) [image]", "Add a screenshot of your simulation's output."]];
const HEAD = "# Changes made\n\n| Where | Old text | New text | Why |\n|---|---|---|---|\n| none | | | |\n\n# Assignment details\n\nTitle: Homework 1\nCourse: ZZ 999\nTerm: Winter 2027\n\n";
const Q = p => HEAD + "## Problem 1: Common-emitter stage\n\nA common-emitter amplifier is biased at $I_C = 1$ mA.\n\n" + p.map(([h, w]) => `### ${h}\n\n${w}\n\n`).join("") + "END OF FILE\n";
const bare = p => p.map(([h]) => h.replace(/\s*\[.*$/, ""));
const S = p => "## Problem 1\n\n" + bare(p).map(h => `### ${h}\n\nSolution: the worked solution, in enough words to count.\n\nFinal answer: yes\n\n`).join("") + "END OF FILE\n";
const R = p => "Kind: A\n\n## Problem 1\n\n" + bare(p).map(h => `### ${h}\n\nFinal answer: yes\n\n- (${h.match(/\((\d+) p/)[1]} pt) the right answer\n\n`).join("") + "END OF FILE\n";
const folder = (p = PARTS) => ({ "hw_questions.md": Q(p), "hw_solutions.md": S(p), "hw_rubric.md": R(p) });
const tagged = t => PARTS.map(([h, w], i) => i ? [h, w] : [h.replace(/\s*\[.*$/, t ? " " + t : ""), w]);
const hw = (p, kind = "homework") => GLI.gate(folder(p), { kind });
const stops = r => r.stops.join(" ");

{ const r = hw(PARTS);
  check("A1 the specification's example passes as homework and as a lab; each unit has its type, its word count and its image count", r.ok && hw(PARTS, "lab").ok && r.work === "homework"
    && J(r.units.map(u => [u.name, u.arrives, u.arrives_set_by, u.min_words, u.max_images])) === J([["1(a)", "typed", "gate", null, null], ["1(b)", "typed", "gate", 50, null], ["1(c)", "typed_and_image", "gate", null, 2], ["1(d)", "image", "gate", null, 1]]), J([r.stops, r.units.map(u => [u.name, u.arrives, u.min_words, u.max_images])]));
  check("A2 \"Assignment details\" is read as \"Exam details\" is: the title, course and term", J(r.details) === J({ title: "Homework 1", course: "ZZ 999", term: "Winter 2027" }) && r.roles["hw_questions.md"] === "exam", J(r.details)); }
{ const r = hw(tagged(""));
  check("A3 a unit with no tag in an assignment is typed, and marked as filled in", r.ok && r.units[0].arrives === "typed" && r.units[0].arrives_set_by === "default", J(r.units[0])); }
check("A4 capitals and spaces in a tag do not matter", ["[Typed]", "[ TYPED ,at least  50   words ]", "[Typed And Image, Up To 2]", "[image,up to 3]"].every(t => hw(tagged(t)).ok) && hw(tagged("[ TYPED ,at least  50   words ]")).units[0].min_words === 50);
for (const [t, code] of [["[essay]", "tag-unknown"], ["[typed, at least 0 words]", "tag-unknown"], ["[image, up to 0]", "tag-unknown"], ["[typed, up to 2]", "tag-unknown"], ["[image and typed]", "tag-unknown"], ["[typed, at least fifty words]", "tag-unknown"], ["[]", "tag-unknown"],
  ["[code]", "tag-not-taken"], ["[File upload]", "tag-not-taken"], ["[MATLAB Grader]", "tag-not-taken"], ["[typed, at least 801 words]", "words-too-many"], ["[image, up to 6]", "images-too-many"], ["[typed and image, up to 6]", "images-too-many"]]) {
  const r = hw(tagged(t)), f = r.findings.find(x => x.kind === "stop");
  check(`A5 in an assignment, ${t} stops with ${code} alone, naming the unit and the tag`, stops(r) === code && f.units.join() === "Problem 1(a)" && f.text.includes(t.replace(/\s+/g, " ")) || (t === "[]" && stops(r) === code), J([r.stops, f]));
}
check("A6b at most 8 images in an assignment (E143): the example's 3 and 5 more pass; with 6 more, the images' limits are refused in all", hw(tagged("[image, up to 5]")).ok && (() => { const q = tagged("[image, up to 5]"); q[2] = [q[2][0].replace("up to 2", "up to 3"), q[2][1]]; const r = hw(q); return !r.ok && stops(r) === "images-too-many-in-all"; })());
check("A7 in an assignment, [handwritten] is taken (E187)", hw(tagged("[handwritten]")).ok && hw(tagged("[handwritten]")).units[0].arrives === "handwritten");
check("A7b [handwritten, up to N pages]: 1, 3 and 20 are taken, with the number; 21 stops as pages-too-many; 0, a word and a missing number are not tags", J(["[handwritten, up to 1 page]", "[Handwritten, up to 3 pages]", "[handwritten, up to 20 pages]"].map(t => hw(tagged(t)).units[0].max_pages)) === J([1, 3, 20]) && stops(hw(tagged("[handwritten, up to 21 pages]"))) === "pages-too-many" && ["[handwritten, up to 0 pages]", "[handwritten, up to three pages]", "[handwritten, up to pages]"].every(t => stops(hw(tagged(t))) === "tag-unknown"));
check("A6 at the limits: 800 words and 5 images are taken", hw(tagged("[typed, at least 800 words]")).ok && hw(tagged("[image, up to 5]")).ok);
{ const f = folder(); f["hw_questions.md"] = f["hw_questions.md"].replace("## Problem 1: Common-emitter stage", "## Problem 1: Common-emitter stage (30 points) [typed]"); const r = GLI.gate(f, { kind: "homework" });
  check("A7 a tag on a question that has parts stops: tag-on-parts", stops(r) === "tag-on-parts" && r.findings[0].units.join() === "Problem 1", J(r.stops)); }
{ const f = folder(); f["hw_solutions.md"] = f["hw_solutions.md"].replace("(a) (5 points)", "(a) (5 points) [essay]"); f["hw_rubric.md"] = f["hw_rubric.md"].replace("(b) (10 points)", "(b) (10 points) [image]"); const r = GLI.gate(f, { kind: "homework" });
  check("A8 a tag in the solutions or the rubric file is allowed and not read", r.ok && r.units[1].arrives === "typed", J(r.stops)); }
// a part written as a paragraph
{ const f = folder(); for (const k of Object.keys(f)) f[k] = f[k].replace(/^### \(([a-d])\)/gm, "($1)"); f["hw_questions.md"] = f["hw_questions.md"].replace(/^(\([a-d]\) .*\])\n\n/gm, "$1 "); const r = GLI.gate(f, { kind: "homework" });
  check("A9 a part written as a paragraph: the tag follows the points, and is not one of the part's words", r.ok && J(r.units.map(u => [u.arrives, u.min_words, u.max_images])) === J([["typed", null, null], ["typed", 50, null], ["typed_and_image", null, 2], ["image", null, 1]]) && r.units.every(u => !/\[/.test(u.text)), J([r.stops, r.units.map(u => u.text)])); }
{ const p = tagged(""); p[0][1] = "Read the current [in mA] from the plot. [FIGURE Q1_1: a plot]"; const f = folder(p); f["Q1_1.png"] = new Uint8Array([137, 80, 78, 71]);
  check("A10 square brackets in a part's words, and a figure's line, are not tags", GLI.gate(f, { kind: "homework" }).ok, J(GLI.gate(f, { kind: "homework" }).findings)); }

{ const p = tagged(""); p[0][1] = "One part costs $5 and the other $6. The supply gives $5\\ V$ and $6\\ V$."; p[1][1] = "The supply gives $5\\ V$ and $6\\ V$.\n\n| V | I |\n|---|---|\n| 1 | 2 |"; const r = hw(p), f = c => r.findings.filter(x => x.code === c).map(x => x.kind + x.units.join()).join();
  check("A11 two dollar amounts on one line, and a table, are pointed out without stopping, each naming its part; formulas beside each other are not", r.ok && f("dollar-amounts") === "reportProblem 1(a)" && f("table") === "reportProblem 1(b)", J(r.findings)); }

// an exam: answered by hand only (E135)
const exam = p => { const f = folder(p); f["hw_questions.md"] = f["hw_questions.md"].replace("# Assignment details", "# Exam details"); return GLI.gate(f); };
const plain = PARTS.map(([h, w]) => [h.replace(/\s*\[.*$/, ""), w]);
check("E1 an exam with a typed, an image or a typed and image unit stops: exam-not-handwritten, naming each", stops(exam(PARTS)) === "exam-not-handwritten" && exam(PARTS).findings[0].units.length === 4, J(exam(PARTS).stops));
check("E1b an exam with a number of pages in its tag stops too", (() => { const p = plain.map((x, i) => i ? x : [x[0] + " [handwritten, up to 3 pages]", x[1]]); return stops(exam(p)) === "exam-not-handwritten"; })());
check("E2 an exam with [handwritten], or with no tag, passes, and its units are what 1.4.2 made of them", (() => { const a = exam(plain), b = exam(plain.map(([h, w]) => [h + " [handwritten]", w])); return a.ok && b.ok && J(a.units) === J(b.units) && !("arrives" in a.units[0]) && !("max_images" in GLI.unitsFrom(b, {})[0]); })());
// brackets that are no answer tag, at the end of an exam's heading (coordinator, 24 December 2026, 19:50): part of the heading, as in 1.4.2
{ const ends = (x, f = exam) => f(plain.map(([h, w], i) => [i ? h : h + " " + x, w])), was = J(exam(plain).units.map(u => [u.name, u.points, u.text]));
  for (const x of ["[12 V]", "[code]", "[essay]", "[see Figure 2]"]) { const r = ends(x);
    check(`E3 an exam with ${x} at a heading's end passes, with the same units and no finding of its own; the same heading in an assignment is refused`, r.ok && J(r.units.map(u => [u.name, u.points, u.text])) === was && r.findings.length === exam(plain).findings.length && !hw(plain.map(([h, w], i) => [i ? h : h + " " + x, w])).ok, J([r.stops, r.units[0]])); }
  check("E4 an exam with [typed] or [image, up to 2] on one unit is still refused: exam-not-handwritten", ["[typed]", "[image, up to 2]"].every(x => stops(ends(x)) === "exam-not-handwritten"));
  const par = (v, kind) => { const f = folder(plain); for (const k of Object.keys(f)) f[k] = f[k].replace(/^### \(([a-d])\)/gm, "($1)"); f["hw_questions.md"] = f["hw_questions.md"].replace("(a) (5 points)", "(a) (5 points) " + v); return GLI.gate(f, kind ? { kind } : {}); };
  check("E5 in a part written as a paragraph the bracket stays one of an exam's words; in an assignment it is refused", par("[12 V]").ok && par("[12 V]").units[0].text.includes("[12 V]") && stops(par("[12 V]", "homework")) === "tag-unknown", J(par("[12 V]").units[0]));
  const onQ = (kind, x = "[12 V]") => { const f = folder(plain); f["hw_questions.md"] = f["hw_questions.md"].replace("Common-emitter stage\n", "Common-emitter stage " + x + "\n"); return GLI.gate(f, kind ? { kind } : {}); };
  check("E6 on a question with parts: an exam passes, an assignment is refused", onQ().ok && stops(onQ("homework")) === "tag-on-parts", J([onQ().stops, onQ("homework").stops]));
  check("E7 [handwritten] on a question with parts: an exam passes, unchanged; an assignment is refused; [typed] there is refused on both", onQ("", "[handwritten]").ok && J(onQ("", "[handwritten]").units) === J(exam(plain).units) && [onQ("homework", "[handwritten]"), onQ("", "[typed]"), onQ("homework", "[typed]")].every(r => stops(r) === "tag-on-parts"), J(onQ("", "[handwritten]").stops)); }

// the answer-unit screen's changes
const CI = { exam: { kind: "homework", title: "Homework 1", course: "ZZ 999", term: "Winter 2027" }, services: { ai_grading: true }, grading: { ai: { service: "anthropic", model: "claude-opus-5-5" } } };
const start = () => ({ labels: "generic", units: GLI.unitsFrom(hw(PARTS), CI), changes: [] }), at = "2026-12-24T16:00:00Z", ch = (d, f, v) => GLI.applyChange(d, f, v, "A. Tester99", at);
{ const d = start();
  check("U1 the units start with the folder's types; the typed piece has its AI tick, an image alone has none; 4,000 characters for a typed answer; no answer space", J(d.units.map(u => [u.arrives, u.ai, u.max_characters, u.space_cm])) === J([["typed", true, 4000, null], ["typed", true, 4000, null], ["typed_and_image", true, 4000, null], ["image", false, null, null]]), J(d.units)); 
  ch(d, "units[0].arrives", "typed_and_image"); ch(d, "units[0].max_images", "3"); ch(d, "units[1].arrives", "image");
  check("U2 a changed type brings its own counts, and an image alone loses the tick; every change is recorded", J([d.units[0].max_images, d.units[1].min_words, d.units[1].max_images, d.units[1].max_characters, d.units[1].ai]) === J([3, null, 1, null, false])
    && J(d.changes.map(c => c.field)) === J(["units[0].arrives", "units[0].max_images", "units[0].max_images", "units[1].arrives", "units[1].min_words", "units[1].max_images", "units[1].ai"]) && d.units[1].arrives_set_by === "instructor", J([d.units.slice(0, 2), d.changes.map(c => c.field)]));
  ch(d, "units[3].max_images", "2"); const before = J(d.units), n8 = d.changes.length;   // 3 + 1 + 2 + 2: eight
  check("U2b eight images in all (E143): one more, by a count, is refused with a line, and nothing changes", ch(d, "units[2].max_images", "3").length > 3 && ch(d, "units[1].max_images", "2").length > 3 && d.changes.length === n8 && J(d.units) === before);
  check("U3 an image's tick cannot be put on (E139); 6 images, 801 words, and a part of a word are refused; nothing changes", [ch(d, "units[3].ai", true), ch(d, "units[3].max_images", "6"), ch(d, "units[2].min_words", "801"), ch(d, "units[2].min_words", "1.5")].every(s => s.length > 3) && J(d.units) === before);
  ch(d, "units[2].min_words", "100"); ch(d, "units[2].min_words", "");
  check("U4 a word count can be set and taken away", d.units[2].min_words === null && d.changes.at(-2).to === 100); }
// ---- handwritten (E187, E193, E194; the order of 29 December 2026, 15:22, P1 and P2)
const HAND = [["(a) (5 points) [handwritten]", "The first."], ["(b) (5 points) [handwritten]", "The second."], ["(c) (5 points) [Handwritten]", "The third."], ["(d) (5 points) [typed]", "The fourth."]];
const two = f => { for (const k of Object.keys(f)) f[k] = f[k].replace(/### \(c\)/, "## Problem 2\n\n### (c)"); return f; }, hand = () => ({ labels: "generic", units: GLI.unitsFrom(GLI.gate(two(folder(HAND)), { kind: "homework" }), CI), changes: [] });
{ const g = GLI.gate(two(folder(HAND)), { kind: "homework" });
  check("H1 a handwritten assignment, mixed with a typed part, passes the gate; each handwritten unit has one page, shared with no other part, and its AI tick", g.ok && J(hand().units.map(u => [u.name, u.arrives, u.max_pages, u.shares_page, u.ai])) === J([["1(a)", "handwritten", 1, false, true], ["1(b)", "handwritten", 1, false, true], ["2(c)", "handwritten", 1, false, true], ["2(d)", "typed", undefined, undefined, true]]), J([g.stops, hand().units]));
  const d = hand(), before = J(d.units);
  check("H2 pages of 0, 21, a half, none or a word are refused with a line; on a typed unit nothing happens; nothing changes", ["0", "21", "1.5", "", "x"].every(v => /1 to 20/.test(ch(d, "units[0].max_pages", v))) && ch(d, "units[3].max_pages", "2") === "" && J(d.units) === before && !d.changes.length);
  check("H3 the first part has none above it, a part of another problem and a typed part cannot share: refused, and nothing changes", [0, 2].every(i => /same problem/.test(ch(d, `units[${i}].shares_page`, true))) && ch(d, "units[3].shares_page", true) === "" && J(d.units) === before);
  ch(d, "units[0].max_pages", "3"); ch(d, "units[1].shares_page", "true");
  check("H4 a part joined to the one above it takes that one's maximum; a change of either changes both; the AI ticks stay (E200), and one taken off is off for both, because the page goes whole", J(d.units.slice(0, 2).map(u => [u.max_pages, u.shares_page, u.ai])) === J([[3, false, true], [3, true, true]]) && (ch(d, "units[1].max_pages", "2"), d.units[0].max_pages === 2 && d.units[1].max_pages === 2) && ch(d, "units[0].ai", false) === "" && !d.units[0].ai && !d.units[1].ai && d.units[2].ai && J(GLI.pageRuns(d.units).map(r => r.map(u => u.name))) === J([["1(a)", "1(b)"], ["2(c)"], ["2(d)"]]), J(d.units.slice(0, 2)));
  const again = hand(); for (const c of JSON.parse(J(d.changes))) ch(again, c.field, c.to);
  check("H5 the recorded changes, made again one by one, give the same units", J(again.units) === J(d.units) && J(again.changes) === J(d.changes), J([again.changes.length, d.changes.length]));
  ch(d, "units[0].arrives", "typed");
  check("H6 the first of a group made typed: the group ends, and the typed unit has no pages", d.units[0].max_pages === null && d.units[1].shares_page === false && GLI.pageRuns(d.units).every(r => r.length === 1), J(d.units.slice(0, 2))); }

// the record and GradeLoop's check of its own files
(async () => {
  const files = folder(), g = GLI.gate(files, { kind: "homework" }), draft = start(), approval = { by: "A. Tester99", at };
  const enc = Object.fromEntries(Object.entries(files).map(([k, v]) => [k, new TextEncoder().encode(v)]));
  const v = await GLI.makeVersion({ draft, gate: g, ci: CI, files: enc, approval, exam_id: "x99", made_by: { gradeloop: "test", fingerprint: "0" } });
  const all = r => ({ ...v.shop, "record/v1/exam_record.json": J(r) }), c = await GLI.certify(all(v.record), 1);
  check("R1 the record of an assignment names its kind, and each unit's type and counts; GradeLoop's check of its own files passes", v.record.kind === "homework" && J(v.record.units.map(u => [u.arrives, u.min_words, u.max_images, u.max_characters])) === J([["typed", null, null, 4000], ["typed", 50, null, 4000], ["typed_and_image", null, 2, 4000], ["image", null, 1, null]]) && c.ok, J(c.checks.filter(x => !x.ok)));
  const bad = []; for (const [i, k, val] of [[0, "arrives", "handwritten"], [1, "min_words", 900], [2, "max_images", 0], [3, "ai", true], [3, "max_images", null], [0, "max_characters", 9000]]) { const r = JSON.parse(J(v.record)); r.units[i][k] = val; const x = await GLI.certify(all(r), 1); if (x.checks.filter(y => !y.ok).map(y => y.code).join() !== "unit-incomplete") bad.push([i, k, val, x.checks.filter(y => !y.ok).map(y => y.code)]); }
  check("R2 each planted fault in a unit's type or counts stops the check with unit-incomplete", !bad.length, J(bad));
  // the same for a handwritten one
  { const f = two(folder(HAND)), gh = GLI.gate(f, { kind: "homework" }), dh = hand(); ch(dh, "units[0].max_pages", "2"); ch(dh, "units[1].shares_page", true);
    const e = Object.fromEntries(Object.entries(f).map(([k, x]) => [k, new TextEncoder().encode(x)])), mk = (d, version, based_on, rubrics) => GLI.makeVersion({ draft: d, gate: gh, ci: CI, files: e, approval, exam_id: "x99", version, based_on, changes: d.changes, rubrics, made_by: { gradeloop: "test", fingerprint: "0" } }), h = await mk(dh, 1, null), of = r => ({ ...h.shop, "record/v1/exam_record.json": J(r) }), ch1 = await GLI.certify(of(h.record), 1);
    check("R3 a handwritten assignment's record names each unit's pages and sharing, a typed unit's neither, and passes GradeLoop's check", ch1.ok && J(h.record.units.map(u => [u.max_pages, u.shares_page])) === J([[2, false], [2, true], [1, false], [undefined, undefined]]), J(ch1.checks.filter(x => !x.ok)));
    const wrong = []; for (const [i, k, x] of [[0, "max_pages", 0], [2, "max_pages", 1.5], [2, "max_pages", 21], [1, "max_pages", 1], [2, "shares_page", true], [3, "max_pages", 1], [3, "shares_page", true], [0, "ai", false]]) { const r = JSON.parse(J(h.record)); r.units[i][k] = x; const y = await GLI.certify(of(r), 1); if (!y.checks.some(z => !z.ok && z.code === "unit-incomplete")) wrong.push([i, k, x]); }
    check("R4 each planted fault in pages or sharing stops the check: 0, a half, 21, two maximums in one group, a group across two problems, pages on a typed unit, sharing on a typed unit, one AI tick on a shared page and one off", !wrong.length, J(wrong));
    const nx = { labels: "generic", units: JSON.parse(J(h.record.units)), changes: [] }; ch(nx, "units[2].arrives", "typed"); ch(nx, "units[3].arrives", "handwritten"); const h2 = await mk(nx, 2, 1, Object.fromEntries(h.record.units.map(u => [GLI.qid(u.n), JSON.parse(h.shop[`grading/rubric/${GLI.qid(u.n)}.json`])]))), c2 = await GLI.certify({ ...h2.shop, "record/v1/exam_record.json": J(h.record), "record/v2/exam_record.json": J(h2.record) }, 2);
    check("R5 a second version, one unit from handwritten to typed and one the other way: its changes and its contents agree", c2.ok, J(c2.checks.filter(x => !x.ok))); }
  console.log(ok === n ? `\nPASS: ${n} checks` : `\nFAIL (${n - ok} of ${n} checks failed)`); process.exit(ok === n ? 0 : 1);
})();
