# GradeLoop Assignments: Quick Start

Version 0.3, 1 January 2027. For GradeLoop 1.6.0.

You have a homework or lab assignment to use in GradeLoop. These are your next steps:

1. **On your computer:** place, at minimum, your questions and figures in a folder. Handwritten is fine. You can also add your solutions and rubric, if you have them.
2. **With the chat assistant of your choice:** turn your questions and figures into the files GradeLoop needs. If you do not have solutions and a rubric yet, you and the chat assistant generate both together.
3. **In GradeLoop:** bring in the files. GradeLoop checks that the files are in the right format. You then review the questions, solutions and rubric one final time, and approve.
4. **In your learning management system,** such as Canvas: post the assignment for your students.

Please note: GradeLoop is intentionally not set up to grade program code, because there are better tools for that.

**Everything you need, one click away**

**GradeLoop:** [get GradeLoop](https://github.com/GradeLoop/GradeLoop) and [the installation guide](https://github.com/GradeLoop/GradeLoop/blob/v1.6.2/INSTALL.md)

**For your students:** [the GradeLoop Student Submission app](https://gradeloop.github.io/GradeLoop-Student-Submission/)

| Prompt | Used in Part 2 | The file you download |
|:---|:---|:---|
| [Question prompt](https://github.com/GradeLoop/GradeLoop/blob/v1.6.2/prompts/stage1/GRADELOOP_PROMPT_A_ASSIGNMENT_v0.19.md) | Step 1 | GRADELOOP_PROMPT_A_ASSIGNMENT_v0.19.md |
| [Figure prompt](https://github.com/GradeLoop/GradeLoop/blob/v1.6.2/prompts/stage1/GRADELOOP_PROMPT_B_FIGURE_v0.17.md) | Step 2 | GRADELOOP_PROMPT_B_FIGURE_v0.17.md |
| [Your own solution prompt](https://github.com/GradeLoop/GradeLoop/blob/v1.6.2/prompts/stage1/GRADELOOP_PROMPT_C_SOLUTIONS_FROM_PDF_v0.17.md) | Step 3 | GRADELOOP_PROMPT_C_SOLUTIONS_FROM_PDF_v0.17.md |
| [New solution prompt](https://github.com/GradeLoop/GradeLoop/blob/v1.6.2/prompts/stage1/GRADELOOP_PROMPT_D_SOLUTIONS_v0.17.md) | Step 3 | GRADELOOP_PROMPT_D_SOLUTIONS_v0.17.md |
| [Rubric prompt](https://github.com/GradeLoop/GradeLoop/blob/v1.6.2/prompts/stage1/GRADELOOP_PROMPT_E_RUBRIC_v0.17.md) | Step 4 | GRADELOOP_PROMPT_E_RUBRIC_v0.17.md |

## Part 1, on your computer: place your questions and figures in a folder

Make a new folder, and name the folder after your course and the assignment. From here on, this guide uses `ENGR101_Lab1` as the example. Wherever you see `ENGR101_Lab1`, use the name of your own folder.

Place in the folder:

- **At minimum: your questions and figures.** Handwritten questions and hand-drawn figures are enough, scanned to a PDF. Word, PDF and LaTeX work too. Nothing has to be final yet.
- **Only in your LMS, or only in your head?** Type the questions into a file first (Word or plain text is fine), and place that file in the folder. That file is what you attach in Part 2.
- **Your solutions and rubric, if you have them.** If not, the chat assistant helps you generate solutions and a rubric in Part 2.

Inside `ENGR101_Lab1`, make an empty folder named `prepared`. You now have two folders:

- `ENGR101_Lab1`: what you start with.
- `ENGR101_Lab1\prepared`: the finished files you make in Part 2. GradeLoop reads only the finished files.

## Part 2, with your chat assistant: make the files

Open the chat assistant of your choice. A free version is often good enough: you do not need a paid plan to start. You and the chat assistant now work together, first on your questions and figures, and then on your solutions and rubric. The chat assistant drafts, and you approve.

**Install GradeLoop first,** because the prompts come with GradeLoop. A prompt is a file of instructions for the chat assistant. The links are in the box on page 1.

You now have a folder named `GradeLoop-main`, usually in Documents. **Do not save anything there:** your own work goes in `ENGR101_Lab1`.

**The prompts are listed in the box on page 1.** Click a prompt to open the file on GitHub, press the download button at the top right of the file (**Download raw file**), and attach the downloaded file to your chat. The same files are in your `GradeLoop-main` folder, under `prompts\stage1`.

**Important: start a new chat whenever a step says so.** In the same chat, the chat assistant leans on everything said before, and a mistake in one step carries over into the next. In a new chat, the chat assistant looks at your files fresh, and is more likely to notice a mistake.

**Step 1. Questions.** The goal: one questions file, saved in `ENGR101_Lab1\prepared`. This is how:

- Start a new chat. Attach your questions and the [Question prompt](https://github.com/GradeLoop/GradeLoop/blob/v1.6.2/prompts/stage1/GRADELOOP_PROMPT_A_ASSIGNMENT_v0.19.md), and type: "Follow the attached instructions."
- Answer what the chat assistant asks, such as an unclear word in your handwriting or missing points. Every part needs points, even for a practice assignment with no grade: give each part 1 point.
- The finished questions file starts with the list of changes, then the assignment's details, then your instructions, if there are any, and then one heading for each question, with its points. [See an example](https://github.com/GradeLoop/GradeLoop/blob/v1.6.2/demo/DEMO101_homework/prepared/demo_hw1_questions.md).
- Keep to the questions. Lab instructions, deadlines and how to hand in stay on your course page. If your document has them, tell the chat assistant to leave them out.
- For each part, choose how students answer: typed, an image, both, or written by hand on the answer page. An image can be a photo, a plot or a screenshot. For a part written by hand, choose how many pages a student may use.

**Step 2. Figures.** The goal: each figure as an image, saved in `ENGR101_Lab1\prepared` under the name used in the questions file, such as `Q1_1.png`. This is how:

- **A clean figure:** take a screenshot.
- **A hand-drawn figure:** start a new chat. Attach the figure and the [Figure prompt](https://github.com/GradeLoop/GradeLoop/blob/v1.6.2/prompts/stage1/GRADELOOP_PROMPT_B_FIGURE_v0.17.md), and type: "Follow the attached instructions." The chat assistant redraws the figure. Compare the new drawing with your own.

**Step 3. Solutions.** The goal: one solutions file, approved by you and saved in `ENGR101_Lab1\prepared`. This is how:

- **You have solutions, handwritten or typed:** go back to the chat from Step 1. Attach a PDF of your solutions, with your rubric if you have one, and [Your own solution prompt](https://github.com/GradeLoop/GradeLoop/blob/v1.6.2/prompts/stage1/GRADELOOP_PROMPT_C_SOLUTIONS_FROM_PDF_v0.17.md), and type: "Follow the attached instructions." The chat assistant copies your solutions and rubric, and marks anything unreadable. Check the copy, and approve.
- **You do not have solutions yet:** start a new chat. Attach the [New solution prompt](https://github.com/GradeLoop/GradeLoop/blob/v1.6.2/prompts/stage1/GRADELOOP_PROMPT_D_SOLUTIONS_v0.17.md), the questions file and the figures, and type: "Follow the attached instructions." The chat assistant drafts the solutions. Check every solution, and approve.
- **Either way:** for a question with no single right answer, such as a question about the student, the solution says what a complete answer contains.

**Step 4. Rubric.** The goal: one rubric file, approved by you and saved in `ENGR101_Lab1\prepared`. This is how:

- Start a new chat. Attach the [Rubric prompt](https://github.com/GradeLoop/GradeLoop/blob/v1.6.2/prompts/stage1/GRADELOOP_PROMPT_E_RUBRIC_v0.17.md), the questions file, the figures and the solutions file, and type: "Follow the attached instructions."
- If your solutions came with a rubric, the chat assistant keeps your rubric, word for word. If not, the chat assistant drafts one, and you approve.
- To give credit for any answer at all, choose add points for each step, with one step: "(1 point) any answer".
- Read every rubric, and correct what you need to, before you approve.

## Part 3, in GradeLoop: bring in the files

**Step 1. Open.** Start GradeLoop, which opens in your browser. GradeLoop asks for the working folder, where GradeLoop keeps all your assessments. The first time, press "No: help me make one". After that, press "Yes: open it". Then press "Check in an assessment".

**Step 2. Check in.** Choose homework or a lab, and answer the short pages. On "Your assignment", press "Choose your prepared folder" and choose `ENGR101_Lab1\prepared`. Then press "Register the assignment".

**Step 3. Sign.** Press "Next", then "Review and sign". Read and sign the agreement, and press "Sign and show my board".

**Step 4. Bring in.** Press "Continue: Bring in your assignment". GradeLoop checks that your files are in the right format, and lists anything to correct.

**Step 5. Review and approve.** You review everything one final time. Look over the points and how students answer each part, and press "These are right: continue". Read every final answer and rubric, and press "Approve the solutions and rubrics".

**Step 6. Choose who grades.** Press "Save who grades", then "Save your assignment's zip". The zip is your own copy of the finished assignment.

**Step 7. Publish.** Press "Publish the student file". The student file is the one file your students open: your questions and figures, with no solutions and no rubric. GradeLoop saves the student file in the assignment's `publish` folder. The name ends in `_OPEN_IN_APP.json`. In the app, students call this file **the assignment file**. Please leave the student file unchanged: GradeLoop uses the contents to match your students' work to your questions.

## Part 4, in your learning management system: post the assignment

**A look before you post.** Opening the student file yourself is a good idea, in the same app your students use: [the GradeLoop Student Submission app](https://gradeloop.github.io/GradeLoop-Student-Submission/). You see the questions, figures and formulas exactly as your students will. To change a question, correct the files in `ENGR101_Lab1\prepared` and check in the folder as a new assignment.

**Posting.** In Canvas:

1. Create the assignment, and allow "File Uploads". Tick "Restrict Upload File Types" and type `bsz`, so that students cannot hand in another kind of file by mistake.
2. If you see anonymous grading, leave anonymous grading off. Otherwise, GradeLoop cannot tell which student handed in which file.
3. Upload the student file to the assignment.
4. If any part is written by hand, give your students [the answer page](https://gradeloop.github.io/GradeLoop-Student-Submission/answer-page/GradeLoop_answer_page_GBGEN2.pdf) to print, for example as a second file in the assignment. Only work on this page can be handed in for a part written by hand.
5. Paste the message below into the assignment's description, where students see the message each time they open the assignment.

> **Hand in the `.bsz` file. Nothing else can be graded.**
>
> 1. Download the assignment file attached here (its name ends in `_OPEN_IN_APP.json`).
> 2. Open the app: [https://gradeloop.github.io/GradeLoop-Student-Submission/](https://gradeloop.github.io/GradeLoop-Student-Submission/), press **Open assignment file**, and choose the file.
> 3. Answer the questions. For a part you write by hand: print [the answer page](https://gradeloop.github.io/GradeLoop-Student-Submission/answer-page/GradeLoop_answer_page_GBGEN2.pdf), write inside the box, and photograph the page in the app. Then press **Download**. The app saves one file ending in `.bsz`. Do not open or rename it.
> 4. Upload the `.bsz` file here.

After the due date, open the assignment in GradeLoop and press "Continue: Take in".

**Changes in version 0.3**

- Part 1: what to do when your questions are only in your LMS, or only in your head.
- Part 2, Step 1: every part needs points, even for practice.
- Part 2, Step 1: what the finished questions file looks like. *(For André Knoesen's yes)*
- Part 2, Step 3: solutions for a question with no single right answer. *(For André Knoesen's yes)*
- Part 2, Step 4: credit for any answer at all. *(For André Knoesen's yes)*
- Part 3, Step 7: what students call the file in the app.
- Part 4: the message to students uses the words of the student app's January 2027 update.
