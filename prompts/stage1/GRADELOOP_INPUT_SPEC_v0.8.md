# The GradeLoop folder: specification

**Version 0.8, 1 January 2027.** (Version 0.8 changes one thing in 0.7: section 2 says that each line of the details starts with its label, as GradeLoop has always read them. Version 0.7 added one thing to 0.6: a tag on each answer unit saying how the answer arrives, so that one folder can make an exam, a homework assignment or a lab assignment. Version 0.6 allowed a reference sheet as a PDF.) For instructors, and for anyone preparing work for GradeLoop by their own route. The prompts in this folder produce files in this form; prompt S brings files made any other way into it.

## What this is

GradeLoop lays out, prints or publishes, takes in and grades an exam or an assignment. It does not write it. It reads the content from one folder of plain files, in the form described here, the same form for every kind of work; you say in the check-in which kind it is. Before it does anything with the folder, GradeLoop checks the whole folder against this specification and tells you plainly what, if anything, to fix.

An **exam** is printed, answered by hand in class, and scanned in. An **assignment** (homework or lab) is published to students, who answer in the GradeLoop Student Submission app and hand in through your learning system.

**Terms.**
- *Markdown:* plain text with a few marks for headings and lists; any text editor opens it. Files end in `.md`.
- *LaTeX:* mathematics written as text, between dollar signs, for example `$R_L = 5\ \Omega$`.
- *Answer unit:* one place where a student answers: a question without parts, a part, or a sub-part. Each gets its own points and its own answer.

## 1. What the folder holds

| File | Required | What it is |
|---|---|---|
| The questions | yes | A Markdown file: what the student sees, with a "Changes made" table at the top |
| The solutions | yes | A Markdown file: a worked solution for every answer unit |
| The rubric | yes | A Markdown file: a final answer and grading items for every answer unit |
| The figures | when there are figures | One image per figure, PNG or JPEG, named as the questions name it (`Q4_1.png`), in the folder or in a `figures` folder inside it |
| A reference sheet as a PDF | no | A PDF in the folder, named in "Reference material" (section 4); printed page for page on an exam |

File names are your choice: GradeLoop goes by what each file contains, shows you what it takes each file to be, and lets you change it. Other files in the folder (such as an "as written" copy) are left alone and never printed or published. Nothing about any student is ever in this folder.

## 2. The questions file

From the top:
- **"Changes made"**: a table of every change made to your original wording, kept as the record and never printed. A section "Notes for the instructor" may come before it; it is never printed either.
- **"Exam details"** (or "Assignment details"): each on a line of its own, with these labels exactly: `Title:`, `Course:`, `Term:` and `Instructor:` (if given). "Assignment details" may also hold `Due: YYYY-MM-DD`, the due date in Canvas. A line without its label is not read. For a homework or a lab, GradeLoop reads title, course, term and the due date at its check-in, when you choose the folder, and you correct anything wrong there. For an exam, GradeLoop takes them from its own check-in, and this section is a fallback; "Exam details" may hold `Exam date: YYYY-MM-DD`, which is kept in the file but not read yet.
- **"Instructions"** (optional): printed on page 2 of an exam's booklet, or shown at the top of an assignment.
- **The questions**, in order.
- **"Reference material"** (optional), at the end.
- The line `END OF FILE`.

## 3. Questions, parts and points

**A question** starts with a heading carrying your own number, as you write it: `## 1.`, `## Question 1`, `## Problem 1: A charged disk`, `# Problem II`. GradeLoop uses its own labels, following the depth of your questions: `1`, `1(a)`, `1(a)(i)`. If you prefer, choose to keep your own labels exactly as written.

**A part** is a letter in brackets, `(a)` to `(h)`, as a heading (`### (a)`) or at the start of a paragraph (`(a) (5 pts.) True or False? ...`). **A sub-part** is a small Roman numeral, `i.` or `(ii)`, as a heading under its part. A question with parts is not itself an answer unit, and neither is a part with sub-parts.

**Points** go in brackets in the heading or right after the label: `(3 points)`, `(1 point)`, `(5 pts.)`, `(1 pt.)`; decimals are allowed. If a question states its own points, its parts must add up to them; if the instructions state a total, all answer units must add up to it.

**How the answer arrives.** At the end of an answer unit's heading, after its points, a tag in square brackets says how the student hands in the answer:

| Tag | The student |
|---|---|
| `[handwritten]` or `[handwritten, up to 3 pages]` | writes by hand: in the printed booklet (exam), or on the answer page, photographed in the app (assignment). In an assignment each unit has its own page, one unless a number is given; an exam takes `[handwritten]` only |
| `[typed]` | types the answer in the app |
| `[typed, at least 50 words]` | types it, and the app shows the number of words asked for |
| `[image]` or `[image, up to 3]` | adds one photo or screenshot, or up to the number given |
| `[typed and image]` or `[typed and image, up to 2]` | types an answer and adds photos to it: one answer, one score |

For example: `### (b) (10 points) [typed, at least 50 words]`. **An exam is answered by hand only:** every unit of an exam is `[handwritten]`, or has no tag. **With no tag,** GradeLoop takes a unit as handwritten in an exam and typed in an assignment, and shows you which units it filled in, so you can change any of them.

**Limits for an assignment** (GradeLoop's check refuses anything beyond them, and says which unit and why):
- a typed answer holds at most about 800 words (4,000 characters); a tag may ask for at most 800 words;
- a unit takes at most 5 images, and the whole assignment at most 8;
- a handwritten unit takes at most 20 pages;
- answers are handwritten, typed, images, or typed with images;
- no code, file uploads or MATLAB Grader answers;
- a tag goes on an answer unit, never on a question that has parts.

The tag says only how the answer arrives. **Whether AI may see an answer is not in the file:** you choose that for each unit on GradeLoop's answer-unit screen. A photo or screenshot answer is graded by people only in this release: GradeLoop does not send images to the AI.

**Answer space** (exams) is not given in the file. GradeLoop gives each part 10 cm and each question without parts 15 cm, and shows you every answer unit on one screen where you can change any of them.

**How the student answers on paper:** a written answer box, unless the part has lettered choices (`A) ...`, one per line: multiple choice) or tells the student to sketch, draw or mark on a figure that follows it (the figure is then the answer area, and must be blank). GradeLoop proposes this for each unit, and you confirm it on the same screen.

## 4. Figures and reference material

**In the questions,** each figure is a line on its own, where the figure belongs: `[FIGURE Q4_1: what the figure shows]`. The name is `Qn_k`, with an underscore: question n, its k-th figure (`Q4_1`, `Q4_2`), also when a question has only one. The image file has the same name (`Q4_1.png` or `.jpg` or `.jpeg`). GradeLoop prints or publishes the image; the description is the record of what it shows.

**A solution drawn on a figure** (a sketched curve on a blank grid) appears only in the solutions file, as `[SOLUTION FIGURE Q6_2_solution: what it shows]`, named after the question's figure with `_solution` added. When more than one part draws on the same figure, add the part: `Q4_2_solution_a`, `Q4_2_solution_b`. An image of it is optional; a description is enough. It is never printed or published.

**Reference material** (a formula sheet, a graph, a table) goes under "Reference material" at the end of the questions, and is printed after the questions. A question may point to it with `[REFERENCE: what it is]`. A reference sheet you already have as a PDF (a formula sheet, say) can go in the folder as it is: under "Reference material" write `[REFERENCE SHEET: formula_sheet.pdf]`, and GradeLoop prints its pages, unchanged, after the questions. Material you hand out separately is written `handed out separately: <what it is>`, and is not printed. **A chart students draw on** (such as a Smith chart) is not reference material: it is a figure in its own question.

## 5. The solutions file

The same questions and parts as the questions file, with the same labels. Under each answer unit: a worked solution, after "Solution:" (or "Worked solution:"), and a "Final answer:" line where there is one. It ends with `END OF FILE`. It is never printed or published.

## 6. The rubric file

The same questions and parts as the questions file, with the same labels, ending with `END OF FILE`. At the top it states one kind for the whole exam or assignment:
- **Kind A:** each answer unit starts at zero, and items add points: `- (2 pt) what earns them`. The items of a unit add up exactly to its points.
- **Kind B:** each answer unit starts at full points, and items take points off, under "Deductions:": `- −2: what loses them`. The file states that a unit's score never goes below zero.

Under each answer unit: "Final answer:" and the answer, then the items, and optionally "Common errors to watch for". Where the solutions and the rubric word a final answer differently, the rubric's is the one used for grading; GradeLoop shows you both when you approve the rubric. It is never printed or published.

## 7. What GradeLoop checks

Before it does anything with the folder, GradeLoop checks it, exactly and the same way every time. It does not judge whether a question or a solution is right; that stays with you.

**It stops, and lists what to fix, when:**
- the questions, the solutions or the rubric is missing, or two files could be the same one (it asks you to choose);
- an answer unit has no points, or points do not add up as section 3 says;
- the questions, solutions and rubric do not have the same answer units, or give different points for one;
- an answer unit has no worked solution, or no final answer in either the solutions or the rubric;
- the rubric states no kind, or mixes kinds; kind A items do not add up; kind B does not state the floor at zero;
- **on an assignment, a tag is not one of those in section 3** (for example code, a file upload or MATLAB Grader, which GradeLoop does not take). On an exam, square brackets ending a heading that are not a known tag are part of the heading;
- **an exam has a unit tagged typed, image, typed and image, or with a number of pages** (it says: an exam is printed and answered by hand; change the unit to handwritten, or make this an assignment);
- a figure has no image, an image is not used, or a solution figure is misnamed or appears in the questions;
- a `[REFERENCE: ...]` pointer has no reference material and nothing handed out separately;
- mathematics does not typeset.

**It repairs, and tells you:** citation marks left by a chat assistant, such as `[cite: 2]`; a file wrapped in a code block.

**It points out, without stopping:** a line asking for a name, student ID or signature (GradeLoop makes its own front page or name check); a reference to a page of the original paper ("see page 9"); final answers worded differently in the solutions and the rubric; a file that does not end with `END OF FILE`, which may have been cut off.

After the check, you confirm the answer units on one screen and approve the solutions and rubric once, with your name and the time recorded. Then come the proof and the print file for an exam, or the student package for an assignment.

## 8. Two short examples

**An exam.** The questions file:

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

No unit has a tag, so both are handwritten. The rubric file:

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

**An assignment.** The questions file, after "Changes made":

````
# Assignment details

Title: Lab 2
Course: EEC 110A
Term: Winter 2027
Due: 2027-01-29

## Problem 1: Common-emitter stage

A common-emitter amplifier is biased at $I_C = 1$ mA with $R_C = 4.7\ \text{k}\Omega$.

### (a) (5 points) [typed]

Is the stage inverting? Justify in one or two sentences.

### (b) (10 points) [typed, at least 50 words]

Explain how a 600 Ω source resistance changes the gain you would measure.

### (c) (10 points) [typed and image, up to 2]

Build the stage on your breadboard. Give the gain you measured, and add a photo of the circuit.

### (d) (5 points) [image]

Add a screenshot of your simulation's output.

END OF FILE
````

Its solutions and rubric files have the same headings, as for an exam.
