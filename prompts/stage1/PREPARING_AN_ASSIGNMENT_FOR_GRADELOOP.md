# Preparing an assignment for GradeLoop

GradeLoop publishes an assignment to students, takes in what they hand in through the GradeLoop Student Submission app, and grades it. It does not write the assignment. It needs the assignment as one folder of plain files, the same form as an exam, described in `prompts\stage1\GRADELOOP_INPUT_SPEC_v0.7.md`. How you make the folder is up to you. If you already have your own way, keep it.

The route below is the exam route in [The AI helper route: preparing an exam for GradeLoop](PREPARING_AN_EXAM_FOR_GRADELOOP.md), with the same prompts. Read that guide for the steps; this page says only what is different for an assignment.

## What GradeLoop needs from you

One folder holding:

| File | What it is |
|---|---|
| `<assignment>.md` | The assignment as Markdown (plain text with simple marks for headings, and LaTeX for mathematics) |
| `figures\` | One image per figure, named `Q1_1.png` and so on, matching the assignment file |
| `Solutions.md` | A worked solution and final answer for every part |
| `<assignment>_rubric.md` | A grading rubric for every part |

## What is different from an exam

1. **Nothing is printed.** There is no booklet, no front page and no answer space on paper. Students open the assignment in the GradeLoop Student Submission app and hand in through your learning system.
2. **One prompt differs: the first.** At step 2, attach the assignment prompt, `prompts\stage1\GRADELOOP_PROMPT_A_ASSIGNMENT_v0.18.md`, in place of the exam prompt. All the other prompts serve both. At every step, type: "Follow the attached instructions."
3. **Each answer can say how it arrives.** At the end of a part's heading you may add a tag: `[typed]`, `[typed, at least 50 words]`, `[image]`, `[image, up to 3]`, `[typed and image]`, `[handwritten]`, or `[handwritten, up to 3 pages]`. For a handwritten part, students write by hand on the answer page and photograph the page in the GradeLoop Student Submission app. With no tag, GradeLoop takes the part as typed and shows you which parts it filled in, so you can change any of them on the answer-unit screen. You do not have to add tags in the chat.
4. **The limits for an assignment.** A typed answer holds at most about 800 words; a part takes at most 5 images, and the whole assignment at most 8; no code, file uploads or MATLAB Grader answers. GradeLoop's check names any part beyond these and says why.
5. **Every part needs points.** Many assignments give none. Add them to each part before the solutions and rubric are made; GradeLoop stops a folder without them. Label parts (a), (b), and sub-parts (i), (ii), not (1), (2).
6. **Say the rubric's kind in the file.** At step 6 (prompt E), make sure the rubric file has the line "Kind: A" (add points for each step reached) or "Kind: B" (start from full points and subtract). GradeLoop stops a rubric without it.
7. **If a part asks for a photo or a sketch, add an image tag** (`[image]`, or `[typed and image]`), or set it on the answer-unit screen. Without one, the part is taken as typed and the student cannot add the image.
8. **Take out lines about handing in on paper,** such as "write your name on each page", "staple", "scan and upload" or "submit to Gradescope". Students hand in through the GradeLoop Student Submission app, and GradeLoop stops a folder that asks for a name.
9. **Questions that ask for something personal come first.** At step 2 the prompt tells the assistant: "Before you write any file, list every place that asks a student for a name, student ID, email, phone number, address, date of birth or signature, or about their health, family, money or where they live, with a suggested rewording; change nothing until the instructor has ruled on each."
10. **"Assignment details"** takes the place of "Exam details" at the top of the file. GradeLoop fills the course, term and instructor from its own check-in, so this section is only a fallback.

## Bring the folder to GradeLoop

At the check-in, choose homework or a lab. On **Your assignment**, press **Choose your prepared folder**. At **Bring in your assignment**, GradeLoop checks the whole folder and gives a plain list of anything to fix. Once you approve the solutions and rubric, the next step is Publish.
