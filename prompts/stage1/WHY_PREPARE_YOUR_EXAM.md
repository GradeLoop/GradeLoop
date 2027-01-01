# Bringing your exam to GradeLoop: why, and how

*For instructors. One page. The full guide is "The AI helper route: preparing an exam for GradeLoop", in the same folder.*

## What GradeLoop does, and what it does not

GradeLoop lays out your exam, prints the booklets, reads in the scanned pages after the exam, and supports grading and returning the work to students. It does not write your exam. Before GradeLoop can do anything, it needs your exam's content as a small folder of plain files:

1. the exam, as a text file (Markdown);
2. an image of each figure (PNG or JPEG, named `Q4_1.png`, `Q4_2.png` and so on);
3. a worked solution and final answer for every part;
4. a rubric for every part.

## Why this step is needed

- **GradeLoop works from text, not from a PDF.** A PDF or Word file shows a page; GradeLoop needs to know where each question and part begins, how many points it carries, and where each figure goes, so it can give every answer its own box, and later match every answer to its question for grading.
- **Grading needs the solutions and rubric first.** Grading in GradeLoop, and its AI suggestions above all, cannot start until you have approved a solution and rubric for every part. Making them before the exam is given is the norm; you may put it off, but grading waits for it.
- **Every grader then applies the same rubric.** Whether you grade alone or with assistant graders, the rubric you approve is the one everyone uses.
- **It checks your exam before students see it.** In trials on real exams, this step found points that did not add up, questions that could be read two ways, and, in one exam, a handwritten solution that did not match how its question was worded. Each was found before the exam was printed.

## How

**If you already have your own way** of producing these files, use it. The files must end up in GradeLoop's form, though: it reads the exam, solutions and rubric as Markdown files laid out in a set way, described in the specification (`prompts\stage1\GRADELOOP_INPUT_SPEC_v0.8.md`). So, as the last step before you bring them to GradeLoop, give your files to the chat assistant of your choice with **prompt S** (`prompts\stage1\GRADELOOP_PROMPT_S_TO_SPEC`). It changes the form only, copies your words exactly, and asks you about anything it cannot place.

**Otherwise, use the prompts that come with GradeLoop**, which produce that form directly (folder `prompts\stage1`), with the chat assistant you already use. Each prompt is a file you attach, with one line typed:

![From your exam to a GradeLoop folder: prompts A to G](STAGE1_STEPS.svg)

| Step | Prompt | What you do |
|---|---|---|
| 1 | A | Attach your exam as a PDF, made any way: from Word or LaTeX, or a scan of a typed or handwritten exam. Answer its questions, one at a time; it changes nothing in your wording without your answer, and lists every change |
| 2 | B | Each figure is an image file, PNG or JPEG, named as the exam file names it: `Q4_1.png` is question 4's first figure. A clean figure is just a screenshot from the PDF; use prompt B only to redraw one that is handwritten or marked up |
| 3 | C or D | C copies solutions already in your PDF; D works them out, held to any final answers you give |
| 4 | F | Optional, recommended for numerical work: a second assistant checks the solutions |
| 5 | E | Choose how points are scored: given for each correct step (starting from zero), or taken off for each mistake (starting from full points). It drafts a rubric for every part, or keeps yours word for word |
| 6 | G | A final tidy of the folder |

Then bring the folder to GradeLoop. It checks the whole folder (labels, points, figures, a solution and rubric for every part), tells you plainly what to fix if anything, shows every answer's points and space for you to adjust, and asks you to approve the solutions and rubric once. Then come the proof and the print file.

**Time to run your exam through the prompts above, from the PDF to the finished folder:** TBD. **The words stay yours:** every change is listed, and you decide each one.

**To see it done:** the video "Preparing an exam for GradeLoop" follows one real exam through every step.
