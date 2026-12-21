// The intake's gate (gl_intake.js, GLI.gate): every finding code of interface section 8, on an invented folder.
// Node only; no browser, no network, no model call. The folder is made here in memory: an invented exam with no
// real course, no real instructor's wording and no student data. Each case changes one thing and expects exactly
// its own finding codes. Run: node tests/check_intake_gate.js
const GLI = require("../gl_intake.js");
let ok = 0, n = 0;
const check = (t, c, d) => { n++; if (c) ok++; console.log((c ? "PASS  " : "FAIL  ") + t + (c || !d ? "" : "\n      " + d)); };

const PNG = new Uint8Array([137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 0]);   // a stand-in image: the gate reads names, not pixels
const EXAM = `# ZZ 999 Quiz (invented): exam

## Notes for the instructor

Invented for GradeLoop's tests.

## Changes made

| What | Where |
|---|---|
| None | none |

## Exam details

- Title: Quiz (invented)
- Course: ZZ 999
- Term: Fall 2026

## Instructions

Answer in the boxes. The total number of points is 30.

## 1. Lamps (10 points)

A lamp takes $2\\ \\text{A}$ from a $6\\ \\text{V}$ source.

**(a)** (4 points) Find its power.

**(b)** (6 points) Find its resistance.

## 2. A circuit (20 points)

[FIGURE Q2_1: a resistor and a source]

Find the current.

END OF FILE
`;
const SOL = `# ZZ 999 Quiz (invented): solutions

## 1. Lamps (10 points)

**(a)** (4 points)

**Solution:** P = V I = 6 times 2 = 12 W for the lamp.

Final answer: 12 W

**(b)** (6 points)

**Solution:** R = V / I = 6 / 2 = 3 ohm for the lamp.

Final answer: 3 ohm

## 2. A circuit (20 points)

**Solution:** I = V / R = 10 / 5 = 2 A through the resistor.

[SOLUTION FIGURE Q2_1_solution: the current marked]

Final answer: 2 A

END OF FILE
`;
const RUB = `# ZZ 999 Quiz (invented): rubric

Rubric kind: A (add up the items).

## 1. Lamps (10 points)

**(a)** (4 points)

Final answer: 12 W

- (2 pts) P = V I
- (2 pts) 12 W

**(b)** (6 points)

Final answer: 3 ohm

- (3 pts) R = V / I
- (3 pts) 3 ohm

## 2. A circuit (20 points)

Final answer: 2 A

- (10 pts) Ohm's law
- (10 pts) 2 A

END OF FILE
`;
const folder = () => ({ "ZZ999_exam.md": EXAM, "ZZ999_solutions.md": SOL, "ZZ999_rubric.md": RUB, "figures/Q2_1.png": PNG });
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

// fingerprints (interface section 4.3)
(async () => {
  const a = await GLI.fingerprint({ "gl_files.json": "[]", "x.js": "one" }), b = await GLI.fingerprint({ "gl_files.json": "[]", "x.js": "one" }), c = await GLI.fingerprint({ "gl_files.json": "[]", "x.js": "onf" });
  check("P1 the same files give the same fingerprint; one changed file changes it", a === b && a !== c && /^[0-9a-f]{64}$/.test(a));
  check("P2 canonical JSON: keys sorted, no spaces", GLI.canonical({ b: 1, a: [2, { d: null, c: "x" }] }) === '{"a":[2,{"c":"x","d":null}],"b":1}');
  console.log(`\n${ok === n ? "PASS" : "FAIL"} (${ok} of ${n} checks)`);
  process.exit(ok === n ? 0 : 1);
})();
