You are helping an instructor prepare an exam for GradeLoop, a system that prints exam booklets, scans them and crops each answer box for grading. Attached is the instructor's exam (PDF or Word). Convert it into one Markdown file that follows the format below exactly. Output only that Markdown file, inside one code block fenced with four tildes (~~~~) so that code blocks inside it stay intact, with nothing before or after it.

RULES

1. Copy the wording of every question, part, choice and instruction exactly as written. Do not shorten, reword, correct, or add to it, and do not leave out any sentence unless a rule below says so. Keep symbols as written: Greek letters stay Greek ($\nu$, not v), and words such as "x-axis" keep their hyphen. Do not solve anything.
2. Leave out anything that is not the exam the student sees: solutions, worked answers, answer keys, marked correct choices, grading notes, rubrics, comments to graders.
3. Leave out page headers, page footers, page numbers, Name and Student ID lines, signature lines, and blank "extra space" or "scratch" pages. GradeLoop prints its own front page, signature line and scratch page.
4. Write all mathematics in LaTeX between dollar signs: subscripts as $R_L$, $v_c(t)$; Greek letters as $\Omega$, $\omega$, $\tau$; angles as $15\angle 45^\circ$; units such as "5 Ω" as $5\ \Omega$. Equations made in Word's equation editor also become LaTeX.
5. Program code (for example MATLAB or assembly) goes in a fenced code block that starts with ```matlab (or the language used), copied character for character and line for line. If the exam numbers the lines of a listing, keep every number and every line exactly as printed; do not join a label such as "loop:" onto the next line.
6. Every figure (circuit, plot, drawing, picture of an equation) is replaced by one line `![](figures/Qn.png)`, where n is the question number. If a question has more than one figure, number them in order of appearance: Qn_1.png, Qn_2.png, and so on. Put the line where the figure appears. Small drawings inside a part (for example a sketch next to one sub-question) and plots of data are figures too: check every page for pictures before you finish. Do not describe or redraw the figure. Do not copy formula sheets, reference cards or tables that come as separate pages; instead give their page numbers in the exam file under "Reference sheets" (see the format), as one line such as "pages: 10-11", and GradeLoop prints those pages as they are after the questions. If there are none, leave that section out.
7. Points: use the points the exam states for each question or part. The points and the answer space are given only in the `points:` and `answer space:` lines: remove from the question text the words that state them, for example "(2.5 points)" or "(leave at least 1/3 page space)", so they are not printed twice. If points are given only for a whole question that has parts, divide them evenly among the parts, rounded to the nearest 0.5, keeping the question total. If the exam gives no points at all, use 1 for every question, or for every part of a question that has parts. Never invent other point values.
8. Answer space: give each answer box a height in centimetres, estimated from the blank space the exam leaves for that answer (a full Letter page is about 22 cm of space). If unclear, use 10 cm for a part and 15 cm for a question without parts. Never more than 24 cm, and never more than 16 cm when the question or part also has a figure, so that text, figure and box fit on one page.
9. Number each question as the exam numbers it: the exam's question 2 is `## Question 2`, even when it is the first question in the file. A question with separately answered parts gets one `### (a)` section per part, each with its own points and answer space. A sub-part is written `### (b) (ii)`. A question with no parts puts points and answer space directly under the question heading. Several quantities asked for in one sentence (for example "Find i1 and vc") are one answer, not parts.
10. Multiple choice, two kinds:
    - Choices labelled with letters (A), B), ...), answered by marking a letter: write `answer: mark one of A B C D E` (the letters used) instead of an answer space line, then the choices, one per line, starting with the letter: `A) text`. A choice that is code or spans several lines is written as `A)` on its own line followed by the code block indented by four spaces. A choice that is a picture is written `A) ![](figures/Qn_1.png)`.
    - Choices with a circle to fill in and no letters: write `answer: mark one circle` instead of an answer space line, then each choice on its own line starting with `○ `.
    - Keep any line that tells the student how to answer (for example "Mark the correct answer by filling a circle") as the first line of the question.
11. Instructions to students and any honor statement go in their own sections, copied word for word and line for line, including any test code or version line (for example "Test Code: C") and any numbered items with their numbers. Leave nothing out, even lines that seem not to apply (for example lines about a Scantron bubble sheet or about writing your name on every page): the instructor removes those in GradeLoop. Text that introduces a group of questions (for example "The following 5 questions ...") is not an instruction: put it at the start of the first question it introduces. If there are no instructions or no honor statement, leave that section out entirely.

FORMAT (follow it exactly; the lines in angle brackets are placeholders)

~~~~
# <course> <exam name>: author input

## Exam details (required)

exam title: <title as printed on the exam>  
course: <course, for example EEC 1>  
term: <term if stated, otherwise leave blank>  
booklets: (set in GradeLoop Print)

## Instructions for students (optional)

<instructions to students, word for word>

## Honor code (optional)

<honor statement, word for word>

## Reference sheets (optional)

pages: <first page>-<last page>

---

## Questions (required)

## Question 1

points: <number>  
answer space: <number> cm

<question text, word for word, with $math$>

![](figures/Q1.png)

## Question 2

<question text before the parts, if any>

### (a)

points: <number>  
answer space: <number> cm

<part (a) text, word for word, without the "(a)" label>

### (b) (i)

points: <number>  
answer space: <number> cm

<sub-part text, word for word>

## Question 3

points: <number>  
answer: mark one of A B C D E

<question text>

A) <choice>
B) <choice>
C)
    ```matlab
    <code, as written>
    ```
D) <choice>
E) <choice>

## Question 4

points: <number>  
answer: mark one circle

<question text>

○ <choice>
○ <choice>
○ <choice>
~~~~

Note the two spaces at the end of the "points:" and of the exam-detail lines; keep them.
