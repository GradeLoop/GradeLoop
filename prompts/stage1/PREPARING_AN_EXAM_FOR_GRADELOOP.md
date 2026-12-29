# The AI helper route: preparing an exam for GradeLoop

GradeLoop lays out, prints, scans in and grades an exam. It does not write the exam. It needs the exam's content as a small set of files, and how you produce them is up to you. If you already have your own way, keep it. This guide describes one route that worked well in trials on real exams: it uses two chat assistants (for example Gemini and Claude) (time to run an exam through the prompts, from the PDF to the finished folder: TBD).

## What GradeLoop needs from you

One folder holding:

| File | What it is |
|---|---|
| `<exam>.md` | The exam as Markdown (plain text with simple marks for headings, and LaTeX for mathematics) |
| `figures\` | One image per figure, named `Q1_1.png`, `Q4_2.jpg` and so on, matching the exam file. A solution drawn on a figure is named after that figure with `_solution` added (`Q6_2_solution.png`) and is used only in the solutions |
| `Solutions.md` | A worked solution and final answer for every part |
| `<exam>_rubric.md` | A grading rubric for every part |

GradeLoop makes its own front page, points table and answer spaces, and collects the course, term and instructor when you bring the exam in.

## Four principles

1. **The words are yours.** The assistants copy, suggest and ask; nothing in your exam changes unless you agree to it, and every change is listed so you can see it.
2. **One prompt, one file back.** Each step is a single prompt, attached as a file. If a result is wrong, do not correct it with follow-up messages: fix what you gave it and start a new chat.
3. **Use the strongest assistant you have, and check when it matters.** With the strongest model, a second check is most likely not needed, but it is good practice: a different assistant, in a new chat, checks the solutions. In the trials the check caught wrong solutions from a weaker model, and unclear questions.
4. **Check every file is whole.** Each file an assistant gives you ends with the line `END OF FILE`. If that line is missing, the file was cut off: ask again.

## The prompts

All prompts are files you attach to the chat, with one line typed alongside:

| Prompt | Use | File |
|---|---|---|
| A | The exam PDF into Markdown, with your questions answered along the way | `prompts\stage1\GRADELOOP_PROMPT_A_EXAM_v0.17.md` |
| B | Redraw a figure that is handwritten, faint or marked up | `prompts\stage1\GRADELOOP_PROMPT_B_FIGURE_v0.16.md` |
| C | Copy solutions that are already in the PDF | `prompts\stage1\GRADELOOP_PROMPT_C_SOLUTIONS_FROM_PDF_v0.16.md` |
| D | Work the solutions when you have none | `prompts\stage1\GRADELOOP_PROMPT_D_SOLUTIONS_v0.16.md` |
| F | Check the solutions, with a different assistant | `prompts\stage1\GRADELOOP_PROMPT_F_CHECK_v0.16.md` |
| E | Draft the rubric | `prompts\stage1\GRADELOOP_PROMPT_E_RUBRIC_v0.16.md` |
| G | Tidy the finished folder, with the second assistant | `prompts\stage1\GRADELOOP_PROMPT_G_TIDY_v0.16.md` |

## What to attach at each step

**Which assistant (from the trials of 19 December 2026).** Use the strongest model you have access to for every step. Assistant 1, which copies the exam and writes or copies the solutions, is Claude: it copies from the PDF's own text, where another assistant read the page images and introduced misreadings. Steps 5 and 7 (check and tidy) are recommended, not required: done by a different assistant, for example Gemini with "Deeper analysis" chosen (not "Everyday help"), a checker that reads differently is more likely to catch what the copier got wrong.

Always attach exactly these files, and nothing else: an extra file (an older version, the "as written" copy, another exam's figures) is the most common way an assistant goes wrong. Each chat starts new unless the table says otherwise.

| Step | Chat | Attach | Type |
|---|---|---|---|
| 2. Exam (prompt A) | New, assistant 1 | The exam PDF; prompt A | "Follow the attached instructions." |
| 3. A messy figure (prompt B) | Same chat as step 2 | Prompt B; the screenshot of that one figure | "This is figure Q1_1." |
| 4. Solutions in the PDF (prompt C) | Same chat as step 2 | Prompt C | "Follow the attached instructions." |
| 4. No solutions (prompt D) | New, assistant 1 | Prompt D; the final exam `.md`; every figure image | "Follow the attached instructions. My final answers: ..." (or "none") |
| 5. Check (prompt F) | New, assistant 2 | Prompt F; the final exam `.md`; every figure image; the solutions `.md` | "Follow the attached instructions." |
| 6. Rubric (prompt E) | New, either assistant | Prompt E; the final exam `.md`; every figure image; the checked solutions `.md` | "Follow the attached instructions." |
| 7. Tidy (prompt G) | New, assistant 2 | Prompt G; the final exam `.md`; every figure image; the solutions `.md`; the rubric `.md` | "Follow the attached instructions." |

Never attach the "as written" copy after step 2: it is only the record of what the PDF said. "Every figure image" means the files in the exam's `figures` folder, all named after their placeholders (`Q1_1.png`, `Q4_2.jpg` and so on).

## The route, step by step

### 1. Make the exam's folder

Make one folder for the exam, with a `figures` folder inside it. Everything below is saved there. For example, as used for the EEC 130A Final:

```
C:\Users\<you>\Documents\Exams\EEC130A_Final\
    130aExamAsWritten.md
    130aExamFinal.md
    Solutions.md
    eec_130a_final_exam_rubric.md
    figures\
        Q1_1.png
        Q2_1.png
        Q3_1.png
        Q4_1.png
        Q4_2.jpeg
```

Chat downloads land in `C:\Users\<you>\Downloads\`; move each file into the exam's folder as soon as it arrives, so files from different exams are never mixed.

### 2. Turn the exam into Markdown (prompt A)

In a new chat, attach the exam PDF and prompt A (`prompts\stage1\GRADELOOP_PROMPT_A_EXAM_v0.17.md`), and type: "Follow the attached instructions."

The assistant then:

1. Gives you **the exam as written**: a faithful copy, with no corrections. Keep it; you do not need to read it. It is the record of what the PDF said, so any later change can be checked against it.
2. Shows the **clear errors** it proposes to fix (typos, grammar, symbols lost in the PDF's text) and asks whether any should be left as they are.
3. Asks its **questions one at a time**, with lettered choices you can answer with a letter: notation that differs between parts, points that do not add up, lines that refer to the original paper (such as "write your name below" or "see page 9"), parts without letters, reference sheets, and anything else that needs your decision.
4. After your last answer, gives the **final file**, with a table at the top listing every change, old text and new.

Read the final file yourself. If you spot something, fix it in the file and add a line to its change table.

### 3. The figures

Each figure in the final file is a placeholder line such as `[FIGURE Q1_1: ...]`, saying what the figure shows. For each one:

1. Take a screenshot of the figure from the PDF (table below).
2. If it is clean, the screenshot is the figure. Only if it is handwritten, faint or has solution marks on it, use prompt B (`prompts\stage1\GRADELOOP_PROMPT_B_FIGURE_v0.16.md`) in the same chat (type "This is figure Q1_1" with the screenshot attached) and compare the redraw with the original, label by label.
3. Name the file exactly as its placeholder (`Q1_1.png`) and move it from `C:\Users\<you>\Pictures\Screenshots\` into the exam's `figures` folder.
4. Open each image once and check it shows what its placeholder describes. In the trials, figures taken from the wrong PDF went unnoticed until an assistant pointed them out.

| System | Keys | Where the screenshot is saved |
|---|---|---|
| Windows 11 | Windows + Shift + S | `C:\Users\<you>\Pictures\Screenshots` |
| macOS | Command + Shift + 4 | The Desktop (Command + Shift + 5 changes the folder) |
| Linux, GNOME | Print Screen | `~/Pictures/Screenshots` |
| Linux, KDE | Print Screen (Spectacle) | `~/Pictures` by default |

### 4. Solutions

**If the PDF has solutions:** in the chat from step 2, attach prompt C (`prompts\stage1\GRADELOOP_PROMPT_C_SOLUTIONS_FROM_PDF_v0.16.md`) and type "Follow the attached instructions." It copies them under the same part labels, and never corrects them.

**If it has none:** in a new chat, attach prompt D (`prompts\stage1\GRADELOOP_PROMPT_D_SOLUTIONS_v0.16.md`), the final exam file and all figures, and type: "Follow the attached instructions. My final answers: ..." Give any final answers you already have, or write "none". Answers you give are binding: the assistant must reach them, and says so plainly if it cannot. This matters most for numerical problems, such as reading a Smith chart, where in the trials an assistant gave confident wrong answers in two runs out of three.

### 5. Check the solutions with a different assistant (prompt F)

In a chat with a different assistant from the one that wrote the solutions, attach prompt F (`prompts\stage1\GRADELOOP_PROMPT_F_CHECK_v0.16.md`), the exam file, the figures and the solutions file, and type "Follow the attached instructions." It works every part independently and gives you a table: agree or not, and where not, the step that differs and a check you can do yourself.

You settle every disagreement. If the check shows a question is unclear, fix the exam file first, then rerun prompt D with the settled answers given as final answers.

### 6. Rubric (prompt E)

In a new chat, attach prompt E (`prompts\stage1\GRADELOOP_PROMPT_E_RUBRIC_v0.16.md`), the exam file, the figures and the checked solutions, and type "Follow the attached instructions." It asks which kind of rubric you want:

- **A)** add points for each step reached, or
- **B)** start from full points and subtract for each mistake.

These are the two kinds GradeLoop reads. Whichever you choose matters less than every grader applying it the same way. Read the rubric and its notes; it lists any solution it doubts, without changing it.

### 7. Tidy the folder (prompt G)

In a chat with the second assistant (for example Claude), attach prompt G (`prompts\stage1\GRADELOOP_PROMPT_G_TIDY_v0.16.md`), the exam file, the figures, the solutions and the rubric, and type "Follow the attached instructions." It fixes only a short fixed list (citation marks and other chat leftovers, a chart students draw on that is still a reference instead of a figure, notes that no longer apply), lists every change, and reports without changing: name or ID lines, words like "below" or "page 9", and any mismatch in labels, points, figure names or final answers between the files. Settle what it reports, then save the files it returns.

### 8. Bring the folder to GradeLoop

The folder now holds the exam, its figures, the solutions and the rubric. GradeLoop checks the whole folder before it does anything with it: the same labels in every file, points that add up, every figure present and used, a final answer and a rubric for every part. Anything prompt G missed is caught there, with a plain list of what to fix.

## What the trials taught

These came up on real exams on 19 December 2026 and are already handled by the prompts, but they are worth knowing:

- **A restored symbol can change the question.** One assistant "repaired" $\mu_0\epsilon_0$ into $\sqrt{\mu_0/\epsilon_0}$, which reverses a true or false answer. The prompts now ask instead of fixing; decide it from the PDF.
- **Assistants miscount.** One reported a problem's points as adding to 21 when they add to 25, and built a question on it. The prompts now show every sum.
- **Files get cut off** when an assistant prints a file in the chat instead of attaching it. Hence the `END OF FILE` line.
- **Confidence labels are not evidence.** Wrong answers were marked "fairly sure". The second assistant's check is what caught them.
- **An assistant may hand back a picture instead of a file.** One drew a typeset grading key as an image. The prompts now ask for text only; if it happens, start a new chat with any image mode switched off.
- **Chat leftovers end up in files**, such as citation marks `[cite: 2]`. Prompt G removes them, and GradeLoop's check catches any that remain.
