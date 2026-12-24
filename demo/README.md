# Try GradeLoop on a demo exam

This folder lets you run GradeLoop from Sort and match to returned grades without printing or scanning anything. Everything in it is invented: the exam, the twelve students, their ID numbers and their answers. Every scanned page is stamped "SYNTHETIC TEST PAGE: NO REAL STUDENT".

## What is here

| Folder | What it is |
|---|---|
| `DEMO101_exam` | An exam folder exactly as GradeLoop Print leaves it, plus what an instructor adds after the exam: the class list in `classlist` and the scanner's two PDFs in `scans` |
| `DEMO101_rubrics` | Approved rubrics for the demo exam, to copy in on Grade instead of making the solutions and rubrics yourself |
| `how_it_was_made` | Who wrote which booklet, to check GradeLoop's work. The scans were made by printing the demo exam to PDF, writing invented answers onto its pages as images, and saving them as 300 dpi greyscale PDF; every page is stamped "SYNTHETIC TEST PAGE: NO REAL STUDENT" |

The demo exam is "Demo Final (synthetic)", DEMO 101: four questions, five answer boxes, 100 points. Twelve booklets were printed. Ten students wrote the exam; two booklets came back unused.

## Before you start

Install and start GradeLoop as [INSTALL.md](../INSTALL.md) describes. Then copy the folder `DEMO101_exam` into a folder for your exams, here `Documents\GradeLoop exams`, so that GradeLoop writes its results into the copy and this folder stays as it is. On Windows, in PowerShell, from the GradeLoop folder:

```powershell
New-Item -ItemType Directory -Force "$env:USERPROFILE\Documents\GradeLoop exams" | Out-Null
Copy-Item .\demo\DEMO101_exam "$env:USERPROFILE\Documents\GradeLoop exams\DEMO101_exam" -Recurse
```

On macOS or Linux, in Terminal, from the GradeLoop folder:

```sh
mkdir -p ~/Documents/"GradeLoop exams"
cp -R demo/DEMO101_exam ~/Documents/"GradeLoop exams"/DEMO101_exam
```

`Documents\GradeLoop exams\DEMO101_exam` is the **exam folder**. GradeLoop makes every folder inside it, and every step's page opens it with one button, **Open DEMO101_exam**.

Do not run Print on the demo folder: Print would make new booklets, and the scans would no longer match them.

## The run, step by step

**The door, Your exams and the board.** GradeLoop's first screen, the door, asks for the folder that holds your exams: press **Yes: open it** and choose `Documents\GradeLoop exams`. **Your exams** opens. The demo exam was made before the check-in, so it is under **Exams made before the check-in**: open that and press **DEMO101_exam**. Its board opens: the exam's steps, what is done, **You are here**, and **Continue**, which opens the next step's page on this exam. The board, and the **Where am I?** button on every step's page, show where the demo exam stands at any point; come back to the board and press **Continue** after each step below.

**Sort and match.** Press **Continue** (the first time, a page may instead offer **Choose the exam folder**: choose `Documents\GradeLoop exams\DEMO101_exam`). The demo's class list is a Canvas gradebook export, so the first time Sort and match shows **Make the class list from your learning system's export**, with Canvas chosen: press **Make the class list**. It writes `classlist\classlist.csv`, and the checklist turns green. Press **Start**. Reading takes a few minutes. Then GradeLoop asks you three things:

- Exam 004 is missing its last page. Carry on: the returned exam gets a page saying so.
- Booklets 011 and 012 are unused. Leave both ticked and press **Void all ticked**.
- Exam 009's bubbled ID number is one digit off. Press **For the instructor: student not known**. You will name it in Name kept exams.

Check your calls, then press **Confirm these calls and write**. Then choose where the exam is graded:

- **In Gradescope:** GradeLoop makes one PDF per student with a cover page, ready to upload, in the exam folder's `gradescope`. You can look at them without uploading anything.
- **In GradeLoop:** press **Make the grading folder**. GradeLoop makes it inside the exam folder, as `grading`. The rest of this run grades in GradeLoop.

What you should see: 9 booklets matched by their bubbled numbers. Booklet 002 was fed upside down and booklet 006 has page 2 twice. GradeLoop sorts out both by itself.

**Name kept exams.** Press **Continue** on the board, then **Open DEMO101_exam**. Exam 009 is shown with its front page and the closest student on the class list, Testfam08. Pick that student and confirm.

**The solutions and rubrics.** For a real exam they are made right after the print file, before the exam is given ("Solutions and rubrics, before the exam is given", in [HELP.md](../HELP.md)). The demo exam was printed before the check-in, so here you make them now, in Grade, before any AI grading: open the Grade page, type your name, and press **Open DEMO101_exam**. The first screen is **Rubrics and who grades what**.

- **The shortcut:** press **Copy the rubrics from another exam folder…**, below the table, and choose `DEMO101_rubrics` in the GradeLoop folder's `demo` folder. All five come in as drafts; press each question in the red box, read its rubric, and press **Approve the rubric** in the bar at the bottom.
- **Or make them yourself:** press **Write the rubric** beside each question, type the final answer (for example Question 1: $I = 1$ A, $V = 8$ V; 2(a): $2\,\Omega$; 2(b): $18$ W; Question 4: $V_{th} = 5$ V, $R_{th} = 2.5\,\Omega$), write two or three items, and approve. To try the AI draft, open **Or let an LLM chat assistant draft the items for you**, copy the prompt into any chat assistant, and paste its reply back.

**Check for names.** Press **Continue** on the board, then **Open DEMO101_exam**, and press **Check every answer on this computer**. It needs Ollama and its model ([INSTALL.md](../INSTALL.md)); it runs whether or not the rubrics are approved. Booklet 005 has an invented name written in its Question 3 box (a planted test, E57). Check for names should hold that answer back; clear it or leave it out, and AI assistance never sends it before you do.

**AI assistance (optional; needs an API key).** Press **Open DEMO101_exam**. Choose the AI provider, type the model ID, paste your API key and press **Test the connection**. Tick every question and press **Read the handwriting (OCR) of the ticked questions**: read the prompt, tick the confirmation and press **Send** (50 calls). Reading needs no rubric. Then press **Suggest rubric items (AI assistance) for the ticked questions** (100 calls: each answer twice): the AI's suggested scores need the approved rubrics, so Suggest waits until they are. The demo costs well under a dollar. Without a key, skip this step: grading works the same, without typed readings and suggestions.

**Grade.** Back on the Grade page (**Open DEMO101_exam**), on **Rubrics and who grades what**:

- **Who grades:** press **Who grades** in the red box, give Question 4 to an assistant grader named `Sam`, choose what Sam sees of the AI's work, and save. On **Rubrics and who grades what**, press **Make Sam's package** in Question 4's row: a zip appears in `Documents\GradeLoop exams\DEMO101_exam\handoff`.
- Press **Go to grading** and grade your own questions: check out each one; keys 1 to 9 apply the rubric's items, Enter moves to the next answer. Hand each question back when it is done.

**Then play Sam.** Unzip the package (right-click, **Extract All**) into, say, `Documents\Sam_package`. On the Grade page, press **Change** on the line at the top, then **Choose another folder**, and choose `Documents\Sam_package`: only that question is there, and the page grades as Sam, the name in the package. Grade Question 4 and press **Make my hand-back file**. Then press **Change** again and **Choose another folder**, choose `Documents\GradeLoop exams\DEMO101_exam`, press **Add a hand-back file…** and choose the `handback_….json` file in `Documents\Sam_package`. The question's status turns green.

**Return.** Press **Continue** on the board, then **Open DEMO101_exam**. Press **Make the returns**. In `Documents\GradeLoop exams\DEMO101_exam\return` you get one graded PDF per student, and `grades.csv` with all twelve students: ten `graded` and the two who did not sit the exam `no_exam`. Under **To your learning system**, Canvas is chosen: press **Choose the export…** and choose the demo's own export, `Documents\GradeLoop exams\DEMO101_exam\classlist\Grades-DEMO_101_001_FQ_2026_SYNTHETIC.csv`; type `Demo Final` as the assignment's name and, if you like, any course address such as `https://canvas.example.edu/courses/12345`. Press **Make the file for your learning system**. You get `canvas_grades_import.csv` with the ten graded students only, and `canvas_pdf_manifest.csv` with each student's PDF and SpeedGrader link. Nothing is sent to Canvas: importing is a step you take in Canvas yourself.

## Checking GradeLoop's work

`how_it_was_made/answer_key_who_wrote_which_booklet_SYNTHETIC.json` gives the ID number of the student who wrote each booklet, and lists the traps built into the scans. Compare it with `identity\matches.csv` in your copy of the exam folder.

## Starting again

Delete your copy `Documents\GradeLoop exams\DEMO101_exam` (and `Documents\Sam_package`, if you tried a package), and copy the demo folder again.
