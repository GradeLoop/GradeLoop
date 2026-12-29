// The intake's gate (gl_intake.js, GLI.gate): every finding code of interface section 8, on an invented folder.
// Node only; no browser, no network, no model call. The folder is made here in memory: an invented exam with no
// real course, no real instructor's wording and no student data. Each case changes one thing and expects exactly
// its own finding codes. Run: node tests/check_intake_gate.js
const GLI = require("../gl_intake.js");
let ok = 0, n = 0;
const check = (t, c, d) => { n++; if (c) ok++; console.log((c ? "PASS  " : "FAIL  ") + t + (c || !d ? "" : "\n      " + d)); };

const { PNG, EXAM, SOL, RUB, folder } = require("./intake_fixture.js");
const codes = r => r.findings.map(f => f.kind + ":" + f.code).sort().join(" ");
const run = (title, change, want, extra) => {
  const f = folder(); change(f);
  const r = GLI.gate(f), got = codes(r);
  check(title, got === want && (!extra || extra(r)), `got [${got}] want [${want}]`);
  return r;
};

// T0: with no typesetter the gate refuses, by name, and never returns a pass (coordinator, 17:40)
{ let err = null, r = null;
  try { r = GLI.gate(folder(), { typesetter: null }); } catch (e) { err = e; }
  check("T0 with no mathematics typesetter the gate refuses to pass the folder: a named error with the plain sentence, no result",
    r === null && err && err.name === "GLITypesetterMissing" && /could not load its mathematics typesetter/.test(err.message), String(err)); }
{ let err = null; try { GLI.gate(folder()); } catch (e) { err = e; }
  if (err) { check("T1 KaTeX is in lib/katex (run python3 get_libraries.py first): the gate refuses without it, as T0 shows", false, String(err.message));
    console.log(`\nFAIL (${ok} of ${n} checks; the rest need lib/katex)`); process.exit(1); } }

// a clean folder
const clean = GLI.gate(folder());
check("G1 a clean folder: no finding, the three roles, three answer units with points, kind A, the figure found",
  clean.findings.length === 0 && clean.ok && clean.roles["ZZ999_exam.md"] === "exam" && clean.roles["ZZ999_solutions.md"] === "solutions" && clean.roles["ZZ999_rubric.md"] === "rubric"
  && clean.units.map(u => `${u.name}:${u.points}`).join(" ") === "1(a):4 1(b):6 2:20" && clean.kind === "A" && clean.total === 30 && clean.figures[0].file === "figures/Q2_1.png",
  JSON.stringify(clean.findings));
check("G2 the same folder gives the same result twice (E23)", JSON.stringify(GLI.gate(folder())) === JSON.stringify(clean));
check("G3 the units carry the final answers, the rubric's items and the worked solution",
  clean.units[2].final_rubric === "2 A" && clean.units[2].items.map(i => i.pts).join(",") === "10,10" && /Ohm/.test(clean.units[2].items[0].text) && /2 A through/.test(clean.units[2].solution));

// the stops of spec section 7
run("S1 no exam: no-exam", f => { f["ZZ999_exam.md"] = f["ZZ999_exam.md"].replace("## Exam details", "## Details"); }, "stop:no-exam");
run("S2 two exams: two-exams, naming both", f => { f["ZZ999_exam_copy.md"] = EXAM; }, "stop:two-exams", r => r.findings[0].files.length === 2);
run("S3 two solutions files: two-solutions; the one with the same units is marked", f => { f["ZZ999_solutions_old.md"] = SOL; }, "stop:two-solutions", r => r.labelsMatch["ZZ999_solutions_old.md"] && r.labelsMatch["ZZ999_solutions.md"]);
{ const f = folder(); f["ZZ999_solutions_old.md"] = SOL; const r = GLI.gate(f, { roles: { "ZZ999_solutions_old.md": "unused" } }); check("S4 the instructor sets the second solutions file to not used: the stop clears; the file is reported: only file-unused", codes(r) === "report:file-unused", codes(r)); }
run("S5 no solutions: no-solutions", f => { delete f["ZZ999_solutions.md"]; }, "stop:no-solutions");
run("S6 no rubric: no-rubric", f => { delete f["ZZ999_rubric.md"]; }, "stop:no-rubric");
run("S7 a part with no points: no-points, naming 1(b)", f => { for (const k of ["ZZ999_exam.md", "ZZ999_solutions.md", "ZZ999_rubric.md"]) f[k] = f[k].replace("**(b)** (6 points)", "**(b)**"); }, "stop:no-points", r => r.findings[0].units.join() === "1(b)");
run("S8 parts that do not add up to the question: parts-sum, naming 1", f => { f["ZZ999_exam.md"] = f["ZZ999_exam.md"].replace("## 1. Lamps (10 points)", "## 1. Lamps (12 points)"); }, "stop:parts-sum", r => r.findings[0].units.join() === "1");
run("S9 a stated total that differs: total-differs", f => { f["ZZ999_exam.md"] = f["ZZ999_exam.md"].replace("is 30.", "is 35."); }, "stop:total-differs");
run("S10 a unit missing from the rubric: labels-differ, naming it", f => { f["ZZ999_rubric.md"] = f["ZZ999_rubric.md"].replace(/\*\*\(b\)\*\* \(6 points\)[\s\S]*?(?=## 2)/, ""); }, "stop:labels-differ", r => r.findings[0].units.join() === "1(b)");
run("S11 the rubric gives other points: points-differ", f => { f["ZZ999_rubric.md"] = f["ZZ999_rubric.md"].replace("**(a)** (4 points)", "**(a)** (5 points)"); }, "stop:points-differ");
run("S12 no worked solution: no-solution, naming 1(a)", f => { f["ZZ999_solutions.md"] = f["ZZ999_solutions.md"].replace("**Solution:** P = V I = 6 times 2 = 12 W for the lamp.", ""); }, "stop:no-solution", r => r.findings[0].units.join() === "1(a)");
run("S13 no final answer in either file: no-final-answer (the spec rules over the prototype)", f => { for (const k of ["ZZ999_solutions.md", "ZZ999_rubric.md"]) f[k] = f[k].replace("Final answer: 12 W", ""); }, "stop:no-final-answer", r => r.findings[0].units.join() === "1(a)");
run("S14 no kind: no-kind", f => { f["ZZ999_rubric.md"] = f["ZZ999_rubric.md"].replace("Rubric kind: A (add up the items).", "Grading rubric."); }, "stop:no-kind");
run("S15 mixed kinds: mixed-kinds", f => { f["ZZ999_rubric.md"] = f["ZZ999_rubric.md"].replace("Rubric kind: A (add up the items).", "Rubric kind: A. Some parts are Kind: B."); }, "stop:kind-b-no-floor stop:mixed-kinds");
run("S16 kind A items that do not add up: kind-a-sum, naming 1(a)", f => { f["ZZ999_rubric.md"] = f["ZZ999_rubric.md"].replace("- (2 pts) 12 W", "- (3 pts) 12 W"); }, "stop:kind-a-sum", r => r.findings[0].units.join() === "1(a)");
run("S17 kind B with no floor: kind-b-no-floor", f => { f["ZZ999_rubric.md"] = f["ZZ999_rubric.md"].replace("Rubric kind: A (add up the items).", "Rubric kind: B (subtract).").replace(/- \((\d+) pts\)/g, "- −$1:"); }, "stop:kind-b-no-floor");
run("S18 kind B with its floor: no finding", f => { f["ZZ999_rubric.md"] = f["ZZ999_rubric.md"].replace("Rubric kind: A (add up the items).", "Rubric kind: B (subtract). A unit's score never goes below zero.").replace(/- \((\d+) pts\)/g, "- −$1:"); }, "");
run("S19 a figure with no image: figure-no-image", f => { delete f["figures/Q2_1.png"]; }, "stop:figure-no-image");
run("S20 an image used by neither file: image-unused, naming it", f => { f["figures/Q9_1.png"] = PNG; }, "stop:image-unused", r => r.findings[0].files.join() === "Q9_1.png");
run("S21 a solution figure in the exam: solution-figure-in-exam", f => { f["ZZ999_exam.md"] = f["ZZ999_exam.md"].replace("Find the current.", "Find the current.\n\n[FIGURE Q2_1_solution: the answer]"); }, "stop:solution-figure-in-exam");
run("S22 a solution figure with its old name: solution-figure-name", f => { f["ZZ999_solutions.md"] = f["ZZ999_solutions.md"].replace("SOLUTION FIGURE Q2_1_solution", "SOLUTION FIGURE Q2_1"); }, "stop:solution-figure-name");
run("S23 a solution figure with no blank figure: solution-figure-no-blank", f => { f["ZZ999_solutions.md"] = f["ZZ999_solutions.md"].replace("Q2_1_solution", "Q7_1_solution"); }, "stop:solution-figure-no-blank");
run("S24 a reference pointer with no reference material: reference-missing", f => { f["ZZ999_exam.md"] = f["ZZ999_exam.md"].replace("Find the current.", "Find the current. [REFERENCE: a table of resistors]"); }, "stop:reference-missing");
run("S25 the same pointer with the material handed out separately: no finding", f => { f["ZZ999_exam.md"] = f["ZZ999_exam.md"].replace("Find the current.", "Find the current. [REFERENCE: a table of resistors]").replace("END OF FILE", "## Reference material\n\nhanded out separately: a table of resistors\n\nEND OF FILE"); }, "");
run("S26 mathematics that does not typeset: math-error", f => { f["ZZ999_exam.md"] = f["ZZ999_exam.md"].replace("$2\\ \\text{A}$", "$\\frac{2$"); }, "stop:math-error");

// repairs and reports
run("R1 citation marks: repaired, no stop", f => { f["ZZ999_rubric.md"] = f["ZZ999_rubric.md"].replace("- (2 pts) 12 W", "- (2 pts) 12 W [cite: 3]"); }, "repair:citation-marks", r => !/cite/.test(r.texts["ZZ999_rubric.md"]));
run("R2 a file wrapped in a code block: repaired, no stop", f => { f["ZZ999_solutions.md"] = "```markdown\n" + SOL + "```\n"; }, "repair:code-block");
run("R3 a line asking for a student ID: asks-identity, no stop", f => { f["ZZ999_exam.md"] = f["ZZ999_exam.md"].replace("Find its power.", "Write your student ID, then find its power."); }, "report:asks-identity", r => r.ok && r.findings[0].units.join() === "1(a)");
run("R4 a page of the original paper: page-reference, no stop", f => { f["ZZ999_exam.md"] = f["ZZ999_exam.md"].replace("Find the current.", "Find the current, as on page 9."); }, "report:page-reference");
run("R5 different final answers: final-answers-differ, no stop", f => { f["ZZ999_solutions.md"] = f["ZZ999_solutions.md"].replace("Final answer: 3 ohm", "Final answer: three ohms"); }, "report:final-answers-differ");
run("R6 no END OF FILE: no-end-of-file, a report, not a stop (the spec rules over the prototype)", f => { f["ZZ999_exam.md"] = f["ZZ999_exam.md"].replace("END OF FILE", ""); }, "report:no-end-of-file", r => r.ok);
run("R7 a fourth level: labels-deep, no stop; each fourth-level item is a unit with level4", f => {
  const deep = "**(b)** (6 points)";
  f["ZZ999_exam.md"] = f["ZZ999_exam.md"].replace("**(a)** (4 points) Find its power.\n\n" + deep + " Find its resistance.", "### (a) (4 points)\n\nFind its power.\n\n### (b)\n\n#### i. (6 points)\n\nIts resistance.\n\n##### (A) (3 points)\n\nHot.\n\n##### (B) (3 points)\n\nCold.");
  for (const k of ["ZZ999_solutions.md", "ZZ999_rubric.md"]) f[k] = f[k].replace("**(a)** (4 points)", "### (a) (4 points)").replace(/\*\*\(b\)\*\* \(6 points\)[\s\S]*?(?=## 2)/, "### (b)\n\n#### i. (6 points)\n\n##### (A) (3 points)\n\nSolution: worked out hot here for the lamp in full.\n\nFinal answer: 3 ohm\n\n- (3 pts) hot\n\n##### (B) (3 points)\n\nSolution: worked out cold here for the lamp in full.\n\nFinal answer: 3 ohm\n\n- (3 pts) cold\n\n");
}, "report:labels-deep", r => r.units.filter(u => u.level4).map(u => u.name).join() === "1(b)(i)(A),1(b)(i)(B)" && /^Question 1 goes four levels deep\. GradeLoop's own labels go to three\./.test(r.findings[0].text));

// answer forms, labels, and every finding's words
run("F1 lettered choices: proposed as multiple choice", f => { f["ZZ999_exam.md"] = f["ZZ999_exam.md"].replace("Find its power.", "Which is its power? Mark one.\nA) 6 W\nB) 12 W\nC) 3 W"); }, "", r => r.units[0].form === "mc" && r.units[0].choices.join("") === "ABC");
run("F2 draw on the figure that follows: proposed as draw on the figure", f => { f["ZZ999_exam.md"] = f["ZZ999_exam.md"].replace("[FIGURE Q2_1: a resistor and a source]\n\nFind the current.", "On the figure below, mark the current.\n\n[FIGURE Q2_1: a resistor and a source]"); }, "", r => r.units[2].form === "draw_on_figure" && r.units[2].figure === "Q2_1");
{ const f = folder(); f["ZZ999_exam.md"] = f["ZZ999_exam.md"].replace("## 1. Lamps", "## Q1 Lamps").replace("## 2. A circuit", "## Problem II: A circuit");
  for (const k of ["ZZ999_solutions.md", "ZZ999_rubric.md"]) f[k] = f[k].replace("## 2. A circuit", "## Problem II: A circuit");
  const r = GLI.gate(f); check("L1 generic labels and the labels as written, side by side", r.ok && r.units.map(u => u.name + "/" + u.label_as_written).join(" ") === "1(a)/Q1(a) 1(b)/Q1(b) 2/Problem II", r.units.map(u => u.name + "/" + u.label_as_written).join(" ")); }
{ let all = [];
  for (const ch of [f => { f["ZZ999_exam_copy.md"] = EXAM; }, f => { delete f["figures/Q2_1.png"]; f["figures/Q9_1.png"] = PNG; }, f => { f["ZZ999_rubric.md"] = f["ZZ999_rubric.md"].replace("Rubric kind: A (add up the items).", "Rubric kind: B."); }]) { const f = folder(); ch(f); all = all.concat(GLI.gate(f).findings); }
  check("W1 every finding carries a full sentence over 20 characters (the Certifier's reading 7)", all.length >= 4 && all.every(f => typeof f.text === "string" && f.text.length > 20 && /[.]$/.test(f.text)), all.map(f => f.text).join(" | ")); }

// a figure's line, read in one place (the Certifier's 0832, fault 3): it ends at the bracket that ends the line
{ const f = t => [...t.matchAll(GLI.FIGLINE())].map(m => [m[1], m[2].trim()]), S = JSON.stringify;
  check("F3 a figure's line with brackets in its description is read whole; two lines are two figures; a description over two lines is one; words after the line, or an empty line within it, make it no figure line",
    S(f("[FIGURE Q1_1: the samples v[n] against n]")) === S([["Q1_1", "the samples v[n] against n"]]) && S(f("a\n\n  [FIGURE Q1_1: x[1]]  \n[FIGURE Q1_2: y]\nb")) === S([["Q1_1", "x[1]"], ["Q1_2", "y"]])
    && S(f("[FIGURE Q2_1: a circuit\nwith two loops]")) === S([["Q2_1", "a circuit\nwith two loops"]]) && !f("[FIGURE Q1_1: a] and more").length && !f("[FIGURE Q1_1: a\n\nb]").length); }

// the answer units as the screen starts them, and its changes (B3; sections 3.3 and 6.2)
{ const u = GLI.unitsFrom(clean, { services: { ai_grading: true }, grading: {} });
  check("U1 every unit at its default: 10 cm a part, 15 cm a question without parts, marked; handwritten by default; the gate's form; AI ticked when the check-in has AI",
    u.map(x => `${x.name}:${x.space_cm}:${x.space_defaulted}:${x.arrives}:${x.arrives_set_by}:${x.form}:${x.ai}`).join(" ") === "1(a):10:true:handwritten:default:written:true 1(b):10:true:handwritten:default:written:true 2:15:true:handwritten:default:written:true");
  check("U2 no AI in the check-in: no unit ticked (scope none)", GLI.unitsFrom(clean, { services: { ai_grading: false }, grading: {} }).every(x => !x.ai) && GLI.aiUse({ services: { ai_grading: false } }).scope === "none");
  const d = { labels: "generic", units: u, changes: [] };
  const s1 = ["image", "typed", "typed_and_image"].map(v => GLI.applyChange(d, "units[1].arrives", v, "A. Tester99", "2026-12-20T18:00:00Z")).join("");
  check("U3 an exam's answer is handwritten: a typed or image answer is not taken, and nothing changes (E135)", s1 === "" && d.changes.length === 0 && d.units[1].ai && d.units[1].arrives === "handwritten" && d.units[1].arrives_set_by === "default");
  // a version made before 1.5 can hold an image answer: people only stays, and putting it right does not tick it again
  const old = { labels: "generic", units: [{ ...d.units[1], n: 0, arrives: "image", arrives_set_by: "instructor", ai: false }], changes: [] }; GLI.applyChange(old, "units[0].arrives", "handwritten", "A. Tester99", "2026-12-20T18:01:00Z");
  check("U3b an exam unit from before 1.5 that says image can be put back to handwritten; its AI tick stays off; the change recorded with who and when", old.units[0].arrives === "handwritten" && !old.units[0].ai && old.changes.length === 1 && old.changes[0].from === "image" && old.changes[0].by === "A. Tester99" && !!old.changes[0].at);
  GLI.applyChange(d, "units[0].space_cm", "6", "A. Tester99", "2026-12-20T18:02:00Z"); GLI.applyChange(d, "labels", "as written", "A. Tester99", "2026-12-20T18:03:00Z");
  const bad = GLI.applyChange(d, "units[0].points", "-2", "A. Tester99", "2026-12-20T18:04:00Z");
  check("U4 an answer space changed is no longer GradeLoop's value; the labels choice renames every unit; a points value below zero is refused with a sentence",
    d.units[0].space_cm === 6 && !d.units[0].space_defaulted && d.units.every(x => x.name === x.label_as_written) && /above zero/.test(bad) && d.units[0].points === 4); }

// B4: version 1 and the shop files; Grade's own gate and the board read the intake's approval (coordinator, 18:21, proposal 2)

// revision 10 (E48): reference material and the reference-sheet PDF
const PDF0 = new TextEncoder().encode("%PDF-1.4 stand-in");
const withRef = (f, ref) => { f["ZZ999_exam.md"] = f["ZZ999_exam.md"].replace("END OF FILE", `## Reference material\n\n${ref}\n\nEND OF FILE`); };
run("RS1 a reference sheet named and present: no finding; the gate keeps it as the sheet", f => { withRef(f, "[REFERENCE SHEET: formula_sheet.pdf]"); f["formula_sheet.pdf"] = PDF0; }, "",
  r => r.sheet === "formula_sheet.pdf");
run("RS2 a reference sheet named and not in the folder: the stop reference-sheet-missing, naming it", f => withRef(f, "[REFERENCE SHEET: formula_sheet.pdf]"), "stop:reference-sheet-missing",
  r => /formula_sheet\.pdf, which is not in the folder/.test(r.findings[0].text));
run("RS3 two reference sheets named: the stop reference-sheet-many, telling the instructor to combine them into one PDF", f => { withRef(f, "[REFERENCE SHEET: a.pdf]\n[REFERENCE SHEET: b.pdf]"); f["a.pdf"] = PDF0; f["b.pdf"] = PDF0; },
  "stop:reference-sheet-many", r => /combine the sheets into one PDF/.test(r.findings[0].text));
run("RS4 a PDF the exam does not name: reported as file-unused, no stop", f => { f["old_sheet.pdf"] = PDF0; }, "report:file-unused", r => r.ok && r.findings[0].files[0] === "old_sheet.pdf");
{ const f = folder(); withRef(f, "A table of resistor colours.\n\n[FIGURE Q5_1: the colour table]\n\nhanded out separately: a calculator rule sheet\n\n[REFERENCE SHEET: formula_sheet.pdf]");
  f["formula_sheet.pdf"] = PDF0; f["figures/Q5_1.png"] = PNG;
  const g = GLI.gate(f), t = GLI.authorInput({ labels: "generic", units: GLI.unitsFrom(g, {}).map(u => ({ ...u, form: u.form || "written" })) }, g, {}, 2);
  check("RS5 the author input carries the reference text and its figure Q5_1 under \"## Reference material\", without the handed-out line or the sheet's own line, then \"## Reference sheets\" with pages 1-2 and the file (section 3.1.1)",
    g.ok && /## Reference material \(optional\)\n\nA table of resistor colours\.\n\n!\[\]\(figures\/Q5_1\.png\)\n\n## Reference sheets \(optional\)\n\npages: 1-2\nfile: formula_sheet\.pdf\n/.test(t) && !/handed out separately|REFERENCE SHEET/.test(t), t.slice(t.indexOf("## Reference"))); }
// E170: from a unit's words only the points phrase read as its points comes off; the instructor's own split stays (27 December 2026)
{ const split = (from, to) => { const f = folder(); f["ZZ999_exam.md"] = f["ZZ999_exam.md"].replace(from, () => to); const g = GLI.gate(f); return [g, GLI.authorInput({ labels: "generic", units: GLI.unitsFrom(g, {}).map(u => ({ ...u, form: u.form || "written" })) }, g, {}, 2)]; };
  const [g1, t1] = split("**(a)** (4 points) Find its power.", "**(a)** (4 points) Find its power (1 point) and its energy in an hour (3 points).");
  check("PW1 a part's own split of its points stays in the printed words; its label and its points come off once", g1.ok && t1.includes("points: 4\n") && t1.includes("\nFind its power (1 point) and its energy in an hour (3 points).\n") && !/\(4 points\)/.test(t1), t1);
  const [g2, t2] = split("Find the current.", "Find the current (15 points) and the power (5 points).");
  check("PW2 a question without parts, its points in the heading: every points phrase in its words stays", g2.ok && t2.includes("Find the current (15 points) and the power (5 points)."), t2);
  const [g3, t3] = split("**(b)** (6 points) Find its resistance.", "**(b)** Resistance, in ohms (6 points): find it to 2 digits (2 points). (6 points)");
  check("PW3 points a few words after the label come off there; the same number again at the end is the instructor's text and stays", g3.ok && t3.includes("\nResistance, in ohms: find it to 2 digits (2 points). (6 points)\n"), t3);
  const [g4, t4] = split("A lamp takes", "Show the unit in each part (1 point of each part's). (2 points) are for the units. A lamp takes");
  check("PW4 the words shared by the parts keep theirs", g4.ok && t4.includes("(2 points) are for the units. A lamp takes"), t4); }
// the zip's Markdown as the version stands (revision 10, section 5.2): only the points phrases change
{ const ex = folder()["ZZ999_exam.md"], g = GLI.gate(folder()), units = GLI.unitsFrom(g, {});
  const rec = { units: units.map(u => ({ ...u, points: u.name === "1(a)" ? 5 : u.points })), total: 31 };
  const r = GLI.rewritePoints(ex, rec), back = r.text.replace("**(a)** (5 points)", "**(a)** (4 points)").replace("## 1. Lamps (11 points)", "## 1. Lamps (10 points)").replace("is 31.", "is 30.");
  const f2 = folder(); f2["ZZ999_exam.md"] = r.text;
  for (const k of ["ZZ999_solutions.md", "ZZ999_rubric.md"]) f2[k] = GLI.rewritePoints(f2[k], rec).text;
  const g2 = GLI.gate(f2);
  check("RS6 a points change made in GradeLoop (1(a) 4 to 5): the exam's points phrases carry it in the instructor's style (1(a), question 1's own 11, the stated total 31); every other byte as brought; the gate reads the new points",
    JSON.stringify(r.changed) === '["1(a)","1","total"]' && back === ex && g2.units.find(u => u.name === "1(a)").points === 5, JSON.stringify([r.changed, g2.findings.map(x => x.code)])); }

const { memDir } = require("./intake_fixture.js");
const ci = { persona: { name: "A. Tester99" }, exam: { title: "Quiz", course: "ZZ 999", term: "Fall 2026", source: "prepared_folder", kind: "exam" },
  services: { grade: true, ai_grading: true, print: true, scan_in: true, return: true }, grading: { grade_in: "gradeloop" } };
const versionDone = (async () => {
  const draft = { labels: "generic", units: GLI.unitsFrom(clean, ci), changes: [] };
  ci.grading.ai = { service: "bedrock", region: "us-west-2", model: "us.anthropic.claude-opus-4-8" };
  const v = await GLI.makeVersion({ draft, gate: clean, ci, files: folder(), approval: { by: "A. Tester99", at: "2026-12-20T18:30:00Z" }, exam_id: "x99", made_by: { gradeloop: "test", fingerprint: "0".repeat(64) } });
  check("B1 version 1: the approval, the units, a version fingerprint over the canonical record; the rubric and approval files name the version by number only (revision 8)",
    v.record.version === 1 && v.record.approval.by === "A. Tester99" && v.record.units.length === 3 && /^[0-9a-f]{64}$/.test(await GLI.versionFingerprint(v.record))
    && Object.keys(v.shop).filter(k => /rubric|approval/.test(k)).every(k => /"exam_record": \{\s*"version": 1\s*\}/.test(v.shop[k]) && !/fingerprint/.test(v.shop[k])));
  // a part with sub-parts is not a unit: its words go under its first sub-part's heading, and no heading of its own (B4)
  { const f = folder(); f["ZZ999_exam.md"] = f["ZZ999_exam.md"].replace("**(a)** (4 points) Find its power.\n\n**(b)** (6 points) Find its resistance.", "### (a) (4 points)\n\nFind its power.\n\n### (b)\n\nAt full heat.\n\n#### i. (3 points)\n\nIts resistance.\n\n#### ii. (3 points)\n\nIts current.");
    for (const k of ["ZZ999_solutions.md", "ZZ999_rubric.md"]) f[k] = f[k].replace("**(a)** (4 points)", "### (a) (4 points)").replace(/\*\*\(b\)\*\* \(6 points\)[\s\S]*?(?=## 2)/, "### (b)\n\n#### i. (3 points)\n\nSolution: worked out in full for the lamp here.\n\nFinal answer: 3 ohm\n\n- (3 pts) right\n\n#### ii. (3 points)\n\nSolution: worked out in full for the lamp here.\n\nFinal answer: 2 A\n\n- (3 pts) right\n\n");
    const g2 = GLI.gate(f), vv = await GLI.makeVersion({ draft: { labels: "generic", units: GLI.unitsFrom(g2, ci), changes: [] }, gate: g2, ci, files: f, approval: { by: "A", at: "2026-12-20T18:40:00Z" }, exam_id: "x", made_by: {} });
    const t = vv.shop["author/author_input.md"];
    check("B1b a part with sub-parts: no heading of its own in the author input; its words under its first sub-part's heading; each sub-part \"### (b) (i)\" with its points (section 3.1.1)",
      g2.ok && !/^### \(b\)\s*$/m.test(t) && /### \(b\) \(i\)\nlabel: 1\(b\)\(i\)\npoints: 3\nanswer space: 10 cm\n\nAt full heat\.\n\nIts resistance\./.test(t) && /### \(b\) \(ii\)\nlabel: 1\(b\)\(ii\)/.test(t), t); }
  // B4b: GradeLoop checks its own files; each planted fault is found by its own code (section 7; V3, AI3)
  { const base = { ...v.shop, "record/v1/exam_record.json": JSON.stringify(v.record) }, enc = t => new TextEncoder().encode(t), dec = b => typeof b === "string" ? b : new TextDecoder().decode(b);
    const c0 = await GLI.certify(base, 1);
    check("C1 the clean version passes every check of section 7", c0.ok && c0.checks.length === 15 && c0.checks.every(c => c.ok) && GLI.CERT_OK === "GradeLoop checked its own files: everything is in place.");
    const plant = async (fn) => { const f = { ...base }; fn(f); const r = await GLI.certify(f, 1); return r.checks.filter(c => !c.ok).map(c => c.code).sort().join(","); };
    const ai = dec(base["author/author_input.md"]);
    const cases = [
      ["unit-missing", f => { f["author/author_input.md"] = enc(ai.replace(/### \(b\)\nlabel: 1\(b\)[\s\S]*?(?=## Question 2)/, "")); }, "content-changed,points-sum,unit-missing"],
      ["unit-extra", f => { f["author/author_input.md"] = enc(ai + "\n## Question 6\nlabel: 6\npoints: 5\nanswer space: 10 cm\n\nMore.\n"); }, "content-changed,points-sum,unit-extra"],
      ["points-sum", f => { f["author/author_input.md"] = enc(ai.replace("points: 20", "points: 21")); }, "content-changed,points-sum"],
      ["final-answer-missing", f => { const r = JSON.parse(dec(f["grading/rubric/q02.json"])); delete r.answer; f["grading/rubric/q02.json"] = enc(JSON.stringify(r)); }, "content-changed,final-answer-missing"],
      ["approval-missing", f => { const r = JSON.parse(dec(f["grading/rubric/q01.json"])); r.status = "draft"; f["grading/rubric/q01.json"] = enc(JSON.stringify(r)); }, "approval-missing,content-changed"],
      ["ai-use-incomplete", f => { const r = JSON.parse(dec(f["record/v1/exam_record.json"])); r.ai_use = { scope: "all", reading: { on: false }, categorizing: { on: true, service: "ollama", region: null }, suggesting: { on: true, service: "bedrock", region: "us-west-2", model: "m" } }; f["record/v1/exam_record.json"] = enc(JSON.stringify(r)); }, "ai-use-incomplete"],
      ["rubric-missing", f => { delete f["grading/rubric/q00.json"]; }, "approval-incomplete,content-changed,rubric-missing".split(",").filter(c => c !== "approval-incomplete").join(",")],
      ["figure-missing", f => { delete f["author/figures/Q2_1.png"]; }, "content-changed,figure-missing"] ];
    const bad = []; for (const [nm, fn, want] of cases) { const got = await plant(fn); if (got !== want) bad.push(`${nm}: got ${got} want ${want}`); }
    check("C2 each planted fault stops with its own code, every check listed (unit-missing, unit-extra, points-sum, final-answer-missing, approval-missing, ai-use-incomplete, rubric-missing, figure-missing; with content-changed where a shop file changed)", !bad.length, bad.join("; ")); }
  // the assessment folder as Print leaves it: exam\exam.json's boxes (a stand-in here, one per unit, as Print names them; B5 tests Print's own)
  const exam = { boxes: v.record.units.map(u => ({ name: u.name, points: u.points, people_only: !u.ai })) };
  const W = require("../gl_workspace.js");
  const ex = memDir("in99_exam", { ...v.shop, "checkin.json": JSON.stringify(ci), "exam/exam.json": JSON.stringify(exam) });
  const st = await W.solutionsState(ex), gt = await W.solutionsGate(ex), S = await W.examStatus(ex), item = S.items.find(i => i.id === "solutions");
  check("B2 Grade's gate opens on the intake's approval: GLW.solutionsState approved, GLW.solutionsGate ok with no line; the board's Solutions and rubrics item is done (S6, E25)",
    st.approved && st.missing.length === 0 && gt.ok === true && gt.line === "" && item && item.done === true, JSON.stringify({ st, gt, item }));
})();

// fingerprints (interface section 4.3)
(async () => {
  await versionDone;
  const a = await GLI.fingerprint({ "gl_files.json": "[]", "x.js": "one" }), b = await GLI.fingerprint({ "gl_files.json": "[]", "x.js": "one" }), c = await GLI.fingerprint({ "gl_files.json": "[]", "x.js": "onf" });
  check("P1 the same files give the same fingerprint; one changed file changes it", a === b && a !== c && /^[0-9a-f]{64}$/.test(a));
  check("P2 canonical JSON: keys sorted, no spaces", GLI.canonical({ b: 1, a: [2, { d: null, c: "x" }] }) === '{"a":[2,{"c":"x","d":null}],"b":1}');
  const fs = require("fs"), path = require("path"), ROOT = path.resolve(__dirname, ".."), LIST = JSON.parse(fs.readFileSync(path.join(ROOT, "gl_files.json"), "utf8"));
  const shipped = fs.readdirSync(ROOT).filter(f => /\.html$/.test(f) || /^gl_.*\.js$/.test(f) || f === "gl_style.css");
  check("P3 gl_files.json, the fixed list of GradeLoop's own shipped files, holds every page, every gl_*.js and the stylesheet, and every file it names exists",
    shipped.every(f => LIST.includes(f)) && LIST.every(f => fs.existsSync(path.join(ROOT, f))) && !LIST.includes("gl_files.json"), shipped.filter(f => !LIST.includes(f)).join(", "));
  const read = p => Promise.resolve(new Uint8Array(fs.readFileSync(path.join(ROOT, p)))), ver = require("../gl_version.js").version;
  const m1 = await GLI.madeBy(read, ver), m2 = await GLI.madeBy(read, ver);
  const changed = p => p === "gl_style.css" ? Promise.resolve(new TextEncoder().encode(fs.readFileSync(path.join(ROOT, p), "utf8") + " ")) : read(p);
  const m3 = await GLI.madeBy(changed, ver);
  check("P4 which GradeLoop made a record: its version and the fingerprint of its shipped files; the same files give the same fingerprint, one shipped file changed changes it (section 4.3)",
    m1.gradeloop === ver && m1.fingerprint === m2.fingerprint && m1.fingerprint !== m3.fingerprint && /^[0-9a-f]{64}$/.test(m1.fingerprint));
  console.log(`\n${ok === n ? "PASS" : "FAIL"} (${ok} of ${n} checks)`);
  process.exit(ok === n ? 0 : 1);
})();
