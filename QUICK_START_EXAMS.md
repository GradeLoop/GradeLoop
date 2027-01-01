# GradeLoop Exams: Quick Start

Version 0.1, 1 January 2027. For GradeLoop 1.6.0.

You have an exam to give on paper, and to grade in GradeLoop. These are your next steps:

1. **On your computer:** place, at minimum, your questions and figures in a folder. Handwritten is fine. You can also add your solutions and rubric, if you have them.
2. **With the chat assistant of your choice:** turn your questions and figures into the files GradeLoop needs. If you do not have solutions and a rubric yet, you and the chat assistant generate both together.
3. **In GradeLoop:** bring in the files, review everything one final time, and approve. GradeLoop then lays out the booklets.
4. **On paper:** print the booklets, give the exam, and scan the booklets for grading.

Please note: GradeLoop is intentionally not set up to grade program code, because there are better tools for that.

**Everything you need, one click away**

**GradeLoop:** [get GradeLoop](https://github.com/GradeLoop/GradeLoop) and [the installation guide](https://github.com/GradeLoop/GradeLoop/blob/v1.6.2/INSTALL.md)

**For exam day:** [the scanning guide](https://github.com/GradeLoop/GradeLoop/blob/v1.6.2/SCANNING.md)

| Prompt | Used in Part 2 | The file you download |
|:---|:---|:---|
| [Question prompt](https://github.com/GradeLoop/GradeLoop/blob/v1.6.2/prompts/stage1/GRADELOOP_PROMPT_A_EXAM_v0.18.md) | Step 1 | GRADELOOP_PROMPT_A_EXAM_v0.18.md |
| [Figure prompt](https://github.com/GradeLoop/GradeLoop/blob/v1.6.2/prompts/stage1/GRADELOOP_PROMPT_B_FIGURE_v0.17.md) | Step 2 | GRADELOOP_PROMPT_B_FIGURE_v0.17.md |
| [Your own solution prompt](https://github.com/GradeLoop/GradeLoop/blob/v1.6.2/prompts/stage1/GRADELOOP_PROMPT_C_SOLUTIONS_FROM_PDF_v0.17.md) | Step 3 | GRADELOOP_PROMPT_C_SOLUTIONS_FROM_PDF_v0.17.md |
| [New solution prompt](https://github.com/GradeLoop/GradeLoop/blob/v1.6.2/prompts/stage1/GRADELOOP_PROMPT_D_SOLUTIONS_v0.17.md) | Step 3 | GRADELOOP_PROMPT_D_SOLUTIONS_v0.17.md |
| [Check prompt](https://github.com/GradeLoop/GradeLoop/blob/v1.6.2/prompts/stage1/GRADELOOP_PROMPT_F_CHECK_v0.17.md) | Step 4 | GRADELOOP_PROMPT_F_CHECK_v0.17.md |
| [Rubric prompt](https://github.com/GradeLoop/GradeLoop/blob/v1.6.2/prompts/stage1/GRADELOOP_PROMPT_E_RUBRIC_v0.17.md) | Step 5 | GRADELOOP_PROMPT_E_RUBRIC_v0.17.md |
| [Tidy prompt](https://github.com/GradeLoop/GradeLoop/blob/v1.6.2/prompts/stage1/GRADELOOP_PROMPT_G_TIDY_v0.18.md) | Step 6 | GRADELOOP_PROMPT_G_TIDY_v0.18.md |

## Part 1, on your computer: place your questions and figures in a folder

Make a new folder, and name the folder after your course and the exam. From here on, this guide uses `ENGR101_Midterm` as the example. Wherever you see `ENGR101_Midterm`, use the name of your own folder.

Place in the folder:

- **At minimum: your questions and figures.** Handwritten questions and hand-drawn figures are enough, scanned to a PDF. Word, PDF and LaTeX work too. Nothing has to be final yet.
- **Only in your LMS, or only in your head?** Type the questions into a file first (Word or plain text is fine), and place that file in the folder. That file is what you attach in Part 2.
- **Your solutions and rubric, if you have them.** If not, the chat assistant helps you generate solutions and a rubric in Part 2.

Inside `ENGR101_Midterm`, make an empty folder named `prepared`, and inside `prepared` an empty folder named `figures`. The finished files you make in Part 2 go in `prepared`. GradeLoop reads only the finished files.

You do not need a front page, a table of points or blank space for answers. GradeLoop makes these.

## Part 2, with your chat assistant: make the files

Open the chat assistant of your choice. You and the chat assistant now work together, first on your questions and figures, and then on your solutions and rubric. The chat assistant drafts, and you approve.

**Install GradeLoop first,** because the prompts come with GradeLoop. A prompt is a file of instructions for the chat assistant. The links are in the box on page 1.

You now have a folder named `GradeLoop-main`, usually in Documents. **Do not save anything there:** your own work goes in `ENGR101_Midterm`.

**The prompts are listed in the box on page 1.** Click a prompt to open the file on GitHub, press the download button at the top right of the file (**Download raw file**), and attach the downloaded file to your chat. The same files are in your `GradeLoop-main` folder, under `prompts\stage1`.

**Important: start a new chat whenever a step says so.** In the same chat, the chat assistant leans on everything said before, and a mistake in one step carries over into the next. In a new chat, the chat assistant looks at your files fresh, and is more likely to notice a mistake.

**Step 1. Questions.** The goal: one questions file, saved in `ENGR101_Midterm\prepared`. This is how:

- Start a new chat. Attach your exam and the [Question prompt](https://github.com/GradeLoop/GradeLoop/blob/v1.6.2/prompts/stage1/GRADELOOP_PROMPT_A_EXAM_v0.18.md), and type: "Follow the attached instructions."
- The chat assistant first gives you a copy of the exam as written, and then asks about anything unclear: a symbol, missing points, a line such as "see page 9". You decide.
- Save the final file, not the copy as written. Every change is listed at the top.

**Step 2. Figures.** The goal: each figure as an image, saved in `ENGR101_Midterm\prepared\figures` under the name used in the questions file, such as `Q1_1.png`. This is how:

- **A clean figure:** take a screenshot.
- **A hand-drawn figure:** go back to the chat from Step 1. Attach a screenshot of the figure and the [Figure prompt](https://github.com/GradeLoop/GradeLoop/blob/v1.6.2/prompts/stage1/GRADELOOP_PROMPT_B_FIGURE_v0.17.md), and type which figure this is, such as "This is figure Q1_1." The chat assistant redraws the figure. Compare the new drawing with your own.

**Step 3. Solutions.** The goal: one solutions file, approved by you and saved in `ENGR101_Midterm\prepared`. This is how:

- **Your solutions are in the exam's PDF:** go back to the chat from Step 1. Attach [Your own solution prompt](https://github.com/GradeLoop/GradeLoop/blob/v1.6.2/prompts/stage1/GRADELOOP_PROMPT_C_SOLUTIONS_FROM_PDF_v0.17.md), and type: "Follow the attached instructions." The chat assistant copies your solutions, and never corrects a solution. If your solutions are in a separate file, attach that file too.
- **You do not have solutions yet:** start a new chat. Attach the [New solution prompt](https://github.com/GradeLoop/GradeLoop/blob/v1.6.2/prompts/stage1/GRADELOOP_PROMPT_D_SOLUTIONS_v0.17.md), the questions file and the figures, and type: "Follow the attached instructions." Add any final answers you already have. Check every solution, and approve.

**Step 4. Check the solutions.** Recommended. Start a new chat, in a different chat assistant if you can. Attach the [Check prompt](https://github.com/GradeLoop/GradeLoop/blob/v1.6.2/prompts/stage1/GRADELOOP_PROMPT_F_CHECK_v0.17.md), the questions file, the figures and the solutions file, and type: "Follow the attached instructions." You settle every difference.

**Step 5. Rubric.** The goal: one rubric file, approved by you and saved in `ENGR101_Midterm\prepared`. Start a new chat. Attach the [Rubric prompt](https://github.com/GradeLoop/GradeLoop/blob/v1.6.2/prompts/stage1/GRADELOOP_PROMPT_E_RUBRIC_v0.17.md), the questions file, the figures and the solutions file, and type: "Follow the attached instructions." Choose the kind of rubric: add points for each step, or take off points for each mistake. Read every rubric, and correct what you need to, before you approve.

**Step 6. Tidy.** Recommended. Start a new chat. Attach the [Tidy prompt](https://github.com/GradeLoop/GradeLoop/blob/v1.6.2/prompts/stage1/GRADELOOP_PROMPT_G_TIDY_v0.18.md) and all the finished files, and type: "Follow the attached instructions." The chat assistant removes leftovers from the chats, and lists anything that does not match between the files.

## Part 3, in GradeLoop: from your files to the booklets

**Step 1. Open.** Start GradeLoop, which opens in your browser. GradeLoop asks for the working folder, where GradeLoop keeps all your assessments. The first time, press "No: help me make one". After that, press "Yes: open it". Then press "Check in an assessment".

**Step 2. Check in.** Choose "An exam", untick "AI help with solutions and rubrics" (your folder has both), and answer the short pages. On "Your exam", choose "A prepared folder (exam, solutions and rubric, ready)", and give the number of students and of extra copies. Then press "Register the exam".

**Step 3. Sign.** GradeLoop shows you where your scans go after the exam: press "Select this folder", then "Got it, next". Press "Review and sign". Read and sign the agreement, and press "Sign and show my board".

**Step 4. Bring in.** Press "Continue: Bring in your exam", then "Choose your prepared folder", and choose `ENGR101_Midterm\prepared`. GradeLoop checks that your files are in the right format, and lists anything to correct.

**Step 5. Review and approve.** You review everything one final time. Look over the points and the space for each answer, and press "These are right: continue". Read every final answer and rubric, and press "Approve the solutions and rubrics".

**Step 6. Choose who grades.** Press "Save who grades", then "Save your exam's zip". The zip is your own copy of the finished exam.

**Step 7. Make the booklets.** Confirm the exam's details, and press "Make the proof". The proof is the first booklet, exactly as the booklet will print. Read every page, then press "Approve and make the print file". After this, the questions can no longer change.

## Part 4, on paper: print, give the exam, and scan

**Print.** In the exam's `print` folder, send the file ending in `_LEGAL.pdf` to print: Legal paper, double-sided, flipped on the long edge, stapled at the top. **Never print a file ending in `NOT_FOR_STUDENTS.pdf`:** those are for you and your graders.

**Give the exam.** Students write in the answer boxes, and fill in their student ID on the front page.

**Scan.** Plan about two hours for one person, for a class of 200. Read [the scanning guide](https://github.com/GradeLoop/GradeLoop/blob/v1.6.2/SCANNING.md) before exam day. In short:

1. Count the booklets, and put each stack of 10 in an envelope.
2. Cut off the top strip of each stack along the dashed line, staples included.
3. Scan in grayscale at 300 dpi, one file for each stack, into the `scans` folder.

Download the gradebook export from your learning management system. Then open the exam in GradeLoop, and press the red button, which is always the next step. GradeLoop puts every page back in the right booklet, and matches each booklet to a student.

**New in version 0.1:** questions that are only in your LMS, or only in your head (Part 1).
