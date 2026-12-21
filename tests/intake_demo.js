// The demo exam as a prepared folder (the input spec's form), made from the repository's own demo files:
// demo\DEMO101_exam\author\author_input.md (its questions and wording) and demo\DEMO101_rubrics\rubric\qNN.json (final
// answers and items). Synthetic: no real course, no real students. Used by tests/check_intake_print.js for E42: the
// print-shop part made from this folder must match the demo's own in questions, points and answer boxes.
"use strict";
const fs = require("fs"), path = require("path");
function demoPrepared(ROOT) {
  const ai = fs.readFileSync(path.join(ROOT, "demo/DEMO101_exam/author/author_input.md"), "utf8").replace(/\r\n?/g, "\n");
  const rub = n => JSON.parse(fs.readFileSync(path.join(ROOT, `demo/DEMO101_rubrics/rubric/q0${n}.json`), "utf8"));
  const sec = name => (ai.match(new RegExp("^## " + name + "[^\\n]*\\n([\\s\\S]*?)(?=^## |^---\\s*$)", "m")) || [, ""])[1].trim();
  const det = Object.fromEntries([...sec("Exam details").matchAll(/^(exam title|course|term):\s*(.*?)\s*$/gm)].map(m => [m[1], m[2]]));
  const qs = ai.slice(ai.search(/^## Question 1\s*$/m)).split(/^## Question (\d+)\s*$/m).slice(1);
  const exam = [], sol = [], rb = []; let n = 0;
  for (let k = 0; k < qs.length; k += 2) {
    const qn = qs[k], body = qs[k + 1];
    const [stem, ...parts] = body.split(/^### /m);
    const clean = t => t.replace(/^(points|answer space):.*$/gm, "").replace(/!\[\]\(figures\/Q3\.png\)/, "[FIGURE Q3_1: the RC circuit with its switch]").replace(/\n{3,}/g, "\n\n").trim();
    if (!parts.length) {
      const pts = +stem.match(/^points:\s*(\d+)/m)[1], r = rub(n++);
      exam.push(`## Question ${qn} (${pts} points)`, "", clean(stem), "");
      sol.push(`## Question ${qn} (${pts} points)`, "", `Solution: worked from the circuit, step by step, for question ${qn}.`, "", `Final answer: ${r.answer}`, "");
      rb.push(`## Question ${qn} (${pts} points)`, "", `Final answer: ${r.answer}`, "", ...r.items.filter(i => i.id !== "none").map(i => `- (${i.pts} pts) ${i.text}`), "");
      continue;
    }
    exam.push(`## Question ${qn}`, "", clean(stem), ""); sol.push(`## Question ${qn}`, ""); rb.push(`## Question ${qn}`, "");
    for (const p of parts) {
      const head = p.split("\n")[0].trim(), text = p.slice(p.indexOf("\n") + 1), pts = +text.match(/^points:\s*(\d+)/m)[1], r = rub(n++);
      exam.push(`### ${head} (${pts} points)`, "", clean(text), "");
      sol.push(`### ${head} (${pts} points)`, "", `Solution: worked from the circuit, step by step, for part ${head}.`, "", `Final answer: ${r.answer}`, "");
      rb.push(`### ${head} (${pts} points)`, "", `Final answer: ${r.answer}`, "", ...r.items.filter(i => i.id !== "none").map(i => `- (${i.pts} pts) ${i.text}`), "");
    }
  }
  const top = name => [`# ${det.course} ${det["exam title"]}: ${name}`, ""];
  const examMd = [...top("exam"), "## Changes made", "", "| What | Where |", "|---|---|", "| Points written in brackets | every question |", "",
    "## Exam details", "", `- Title: ${det["exam title"]}`, `- Course: ${det.course}`, `- Term: ${det.term}`, "", "## Instructions", "", sec("Instructions for students"), "", ...exam, "END OF FILE", ""].join("\n");
  return { "DEMO101_exam.md": examMd, "DEMO101_solutions.md": [...top("solutions"), ...sol, "END OF FILE", ""].join("\n"),
    "DEMO101_rubric.md": [...top("rubric"), "Rubric kind: A (add up the items).", "", ...rb, "END OF FILE", ""].join("\n"),
    "figures/Q3_1.png": new Uint8Array(fs.readFileSync(path.join(ROOT, "demo/DEMO101_exam/author/figures/Q3.png"))) };
}
if (typeof module !== "undefined") module.exports = { demoPrepared };
