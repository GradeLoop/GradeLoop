# The GradeLoop exam folder: specification

**Version 0.6, 20 December 2026.** (Version 0.6 adds one thing to 0.5: a reference sheet may be a PDF. Version 0.5 changed how questions are labelled.) For instructors, and for anyone preparing an exam for GradeLoop by their own route. The prompts in this folder produce files in this form; prompt S brings files made any other way into it.

## What this is

GradeLoop lays out, prints, scans in and grades an exam. It does not write it. It reads the exam's content from one folder of plain files, in the form described here. Before it does anything with the folder, GradeLoop checks the whole folder against this specification and tells you plainly what, if anything, to fix.

**Terms.**
- *Markdown:* plain text with a few marks for headings and lists; any text editor opens it. Files end in `.md`.
- *LaTeX:* mathematics written as text, between dollar signs, for example `$R_L = 5\ \Omega$`.
- *Answer unit:* one place where a student answers: a question without parts, a part, or a sub-part. Each gets its own points and its own answer box.

## 1. What the folder holds

| File | Required | What it is |
|---|---|---|
| The exam | yes | A Markdown file: what the student sees, with a "Changes made" table at the top |
| The solutions | yes | A Markdown file: a worked solution for every answer unit |
| The rubric | yes | A Markdown file: a final answer and grading items for every answer unit |
| The figures | when the exam has figures | One image per figure, PNG or JPEG, named as the exam names it (`Q4_1.png`), in the folder or in a `figures` folder inside it |
| A reference sheet as a PDF | no | A PDF in the folder, named in the exam's "Reference material" (section 4); printed page for page |

File names are your choice: GradeLoop goes by what each file contains, shows you what it takes each file to be, and lets you change it. Other files in the folder (such as an "as written" copy) are left alone and never printed. Nothing about any student is ever in this folder.

## 2. The exam file

From the top:
- **"Changes made"**: a table of every change made to your original wording, kept as the record and never printed. A section "Notes for the instructor" may come before it; it is never printed either.
- **"Exam details"**: title, course, term, instructor. GradeLoop takes these from its own check-in; this section is a fallback.
- **"Instructions"** (optional): printed on page 2 of the booklet.
- **The questions**, in order.
- **"Reference material"** (optional), at the end.
- The line `END OF FILE`.

## 3. Questions, parts and points

**A question** starts with a heading carrying your own number, as you write it: `## 1.`, `## Question 1`, `## Problem 1: A charged disk`, `# Problem II`. GradeLoop prints its own labels, following your exam's depth: `1`, `1(a)`, `1(a)(i)`. If you prefer, choose to keep your own labels exactly as written.

**A part** is a letter in brackets, `(a)` to `(h)`, as a heading (`### (a)`) or at the start of a paragraph (`(a) (5 pts.) True or False? ...`). **A sub-part** is a small Roman numeral, `i.` or `(ii)`, as a heading under its part. A question with parts is not itself an answer unit, and neither is a part with sub-parts.

**Points** go in brackets in the heading or right after the label: `(3 points)`, `(1 point)`, `(5 pts.)`, `(1 pt.)`; decimals are allowed. If a question states its own points, its parts must add up to them; if the instructions state a total, all answer units must add up to it.

**Answer space** is not given in the file. GradeLoop gives each part 10 cm and each question without parts 15 cm, and shows you every answer unit on one screen where you can change any of them.

**How the student answers:** a written answer box, unless the part has lettered choices (`A) ...`, one per line: multiple choice) or tells the student to sketch, draw or mark on a figure that follows it (the figure is then the answer area, and must be blank). GradeLoop proposes this for each unit, and you confirm it on the same screen.

## 4. Figures and reference material

**In the exam,** each figure is a line on its own, where the figure belongs: `[FIGURE Q4_1: what the figure shows]`. The name is `Qn_k`, with an underscore: question n, its k-th figure (`Q4_1`, `Q4_2`), also when a question has only one. The image file has the same name (`Q4_1.png` or `.jpg` or `.jpeg`). GradeLoop prints the image; the description is the record of what it shows.

**A solution drawn on a figure** (a sketched curve on a blank grid) appears only in the solutions file, as `[SOLUTION FIGURE Q6_2_solution: what it shows]`, named after the exam's figure with `_solution` added. When more than one part draws on the same figure, add the part: `Q4_2_solution_a`, `Q4_2_solution_b`. An image of it is optional; a description is enough. It is never printed in the exam.

**Reference material** (a formula sheet, a graph, a table) goes under "Reference material" at the end of the exam, and is printed after the questions. A question may point to it with `[REFERENCE: what it is]`. A reference sheet you already have as a PDF (a formula sheet, say) can go in the folder as it is: under "Reference material" write `[REFERENCE SHEET: formula_sheet.pdf]`, and GradeLoop prints its pages, unchanged, after the questions. Material you hand out separately is written `handed out separately: <what it is>`, and is not printed. **A chart students draw on** (such as a Smith chart) is not reference material: it is a figure in its own question.

## 5. The solutions file

The same questions and parts as the exam, with the same labels. Under each answer unit: a worked solution, after "Solution:" (or "Worked solution:"), and a "Final answer:" line where there is one. It ends with `END OF FILE`.

## 6. The rubric file

The same questions and parts as the exam, with the same labels, ending with `END OF FILE`. At the top it states one kind for the whole exam:
- **Kind A:** each answer unit starts at zero, and items add points: `- (2 pt) what earns them`. The items of a unit add up exactly to its points.
- **Kind B:** each answer unit starts at full points, and items take points off, under "Deductions:": `- −2: what loses them`. The file states that a unit's score never goes below zero.

Under each answer unit: "Final answer:" and the answer, then the items, and optionally "Common errors to watch for". Where the solutions and the rubric word a final answer differently, the rubric's is the one used for grading; GradeLoop shows you both when you approve the rubric.

## 7. What GradeLoop checks

Before it does anything with the folder, GradeLoop checks it, exactly and the same way every time. It does not judge whether a question or a solution is right; that stays with you.

**It stops, and lists what to fix, when:**
- the exam, the solutions or the rubric is missing, or two files could be the same one (it asks you to choose);
- an answer unit has no points, or points do not add up as section 3 says;
- the exam, solutions and rubric do not have the same answer units, or give different points for one;
- an answer unit has no worked solution, or no final answer in either the solutions or the rubric;
- the rubric states no kind, or mixes kinds; kind A items do not add up; kind B does not state the floor at zero;
- a figure has no image, an image is not used, or a solution figure is misnamed or appears in the exam;
- a `[REFERENCE: ...]` pointer has no reference material and nothing handed out separately;
- mathematics does not typeset.

**It repairs, and tells you:** citation marks left by a chat assistant, such as `[cite: 2]`; a file wrapped in a code block.

**It points out, without stopping:** a line asking for a name, student ID or signature (GradeLoop makes its own front page); a reference to a page of the original paper ("see page 9"); final answers worded differently in the solutions and the rubric; a file that does not end with `END OF FILE`, which may have been cut off.

After the check, you confirm the answer units on one screen and approve the solutions and rubric once, with your name and the time recorded. Then come the proof and the print file.

## 8. A short example

The exam file:

````
# Changes made

| Where | Old text | New text | Why |
|---|---|---|---|
| 1(b) | recieved | received | Spelling |

# Exam details

Title: Quiz 2
Course: EEC 130B
Term: Winter 2027

## 1.

A plane wave travels in free space.

[FIGURE Q1_1: the wave's direction and the boundary at z = 0]

### (a) (2 points)

What is the wave's frequency?

### (b) (3 points)

What fraction of the power is received in region 2?

END OF FILE
````

The rubric file:

````
Kind: B. A part's score never goes below zero.

## 1.

### (a) (2 points)

Final answer: $f = 3\ \text{GHz}$

Deductions:
- −1: wrong units
- −2: wavelength used as frequency

### (b) (3 points)

Final answer: $0.89$

Deductions:
- −2: reflection coefficient wrong
- −1: power taken as $|\Gamma|$ instead of $|\Gamma|^2$

END OF FILE
````

The solutions file has the same headings, with "Solution:" and "Final answer:" under each part. The figure is the image file `Q1_1.png`.
