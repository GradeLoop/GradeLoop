# Try GradeLoop on a demo exam

This folder lets you run GradeLoop from Sort and match to returned grades without printing or scanning anything. Everything in it is invented: the exam, the twelve students, their ID numbers and their answers. Every scanned page is stamped "SYNTHETIC TEST PAGE: NO REAL STUDENT".

## What is here

| Folder | What it is |
|---|---|
| `DEMO101_exam` | An exam folder exactly as GradeLoop Print leaves it, plus what an instructor adds after the exam: the class list in `classlist` and the scanner's two PDFs in `scans` |
| `DEMO101_rubrics` | Approved rubrics for the demo exam, to copy in on **5 Grade** instead of writing them |
| `how_it_was_made` | Who wrote which booklet, to check GradeLoop's work. The scans were made by printing the demo exam to PDF, writing invented answers onto its pages as images, and saving them as 300 dpi greyscale PDF; every page is stamped "SYNTHETIC TEST PAGE: NO REAL STUDENT" |

The demo exam is "Demo Final (synthetic)", DEMO 101: four questions, five answer boxes, 100 points. Twelve booklets were printed. Ten students wrote the exam; two booklets came back unused.

## Before you start

Install and start GradeLoop as [INSTALL.md](../INSTALL.md) describes. Then copy the folder `DEMO101_exam` to your Documents folder, so that GradeLoop writes its results into the copy and this folder stays as it is. On Windows, in PowerShell, from the GradeLoop folder:

```powershell
Copy-Item .\demo\DEMO101_exam "$env:USERPROFILE\Documents\DEMO101_exam" -Recurse
```

On macOS or Linux, in Terminal, from the GradeLoop folder:

```sh
cp -R demo/DEMO101_exam ~/Documents/DEMO101_exam
```

`Documents\DEMO101_exam` is the **exam folder**: the only folder you choose. GradeLoop makes every folder inside it, and every step after the first opens it with one button, **Open DEMO101_exam**.

Do not run Print on the demo folder: Print would make new booklets, and the scans would no longer match them.

## The run, step by step

At any point, the Home page (press **Open DEMO101_exam** there) or the **Where am I?** button at the top right of every step's page shows where the demo exam stands and what to do next.

**2 Sort and match.** On the Home page, open **2 Sort and match**, press **Choose the exam folder** and choose `Documents\DEMO101_exam` (next time the button reads **Open DEMO101_exam**). The demo's class list is a Canvas gradebook export, so the first time Sort and match shows **Make the class list from your learning system's export**, with Canvas chosen: press **Make the class list**. It writes `classlist\classlist.csv`, and the checklist turns green. Press **Start**. Reading takes a few minutes. Then GradeLoop asks you three things:

- Exam 004 is missing its last page. Carry on: the returned exam gets a page saying so.
- Booklets 011 and 012 are unused. Leave both ticked and press **Void all ticked**.
- Exam 009's bubbled ID number is one digit off. Press **For the instructor: student not known**. You will name it in step 2b.

Check your calls, then press **Confirm these calls and write**. Then choose where the exam is graded:

- **In Gradescope:** GradeLoop makes one PDF per student with a cover page, ready to upload, in the exam folder's `gradescope`. You can look at them without uploading anything.
- **In GradeLoop:** press **Make the grading folder**. GradeLoop makes it inside the exam folder, as `grading`.

What you should see: 9 booklets matched by their bubbled numbers. Booklet 002 was fed upside down and booklet 006 has page 2 twice. GradeLoop sorts out both by itself.

**2b Name kept exams.** Open **2b** (from the Home page) and press **Open DEMO101_exam**. Exam 009 is shown with its front page and the closest student on the class list, Testfam08. Pick that student and confirm.

**4 AI reader (optional; needs an API key).** Open **4 AI reader** and press **Open DEMO101_exam**. Choose the service, type the model ID, paste your API key and press **Test the connection**. Tick every question and press **Read the handwriting (OCR) of the ticked questions**: read the prompt, tick the confirmation and press **Send** (50 calls). Once you have approved the rubrics in step 5, come back and press **Suggest rubric items (AI grading) for the ticked questions** (100 calls: each answer twice). The demo costs well under a dollar. Without a key, skip this step: grading works the same, without typed readings and suggestions.

**5 Grade.** Open **5 Grade**, type your name, and press **Open DEMO101_exam**. The first screen is **Rubrics and who grades what**:

- **To skip writing rubrics:** press **Copy the rubrics from another exam folder…**, below the table, and choose `DEMO101_rubrics` in the GradeLoop folder's `demo` folder. All five come in as drafts; press each question in the red box, read its rubric, and press **Approve the rubric** in the bar at the bottom. Or write them yourself:
- Press **Write the rubric** beside each question, type the final answer (for example Question 1: $I = 1$ A, $V = 8$ V; 2(a): $2\,\Omega$; 2(b): $18$ W; Question 4: $V_{th} = 5$ V, $R_{th} = 2.5\,\Omega$), write two or three items, and approve. To try the AI draft, open **Or let an LLM chat assistant draft the items for you**, copy the prompt into any chat assistant, and paste its reply back. Grading opens once all five rubrics are approved.
- For one question, press **Another grader**, type a name, say `TA One`, press Enter, and then press **Make TA One's grader package** in that row: a zip appears in `Documents\DEMO101_exam\handoff`.
- Press **Go to grading** and grade your own questions: check out each one; keys 1 to 9 apply the rubric's items, Enter moves to the next answer. Hand each question back when it is done.

**Then play the other grader.** Unzip the package (right-click, **Extract All**) into, say, `Documents\TA_package`. In **5 Grade**, press **Change** on the line at the top, then **Choose another folder**, and choose `Documents\TA_package`: only that question is there, and the page grades as TA One, the name in the package. Grade it and press **Make my hand-back file**. Then press **Change** again and **Choose another folder**, choose `Documents\DEMO101_exam`, press **Add a hand-back file…** and choose the `handback_….json` file in `Documents\TA_package`. The question's status turns green.

**6 Return.** Open **6 Return** and press **Open DEMO101_exam**. Press **Make the returns**. In `Documents\DEMO101_exam\return` you get one graded PDF per student, and `grades.csv` with all twelve students: ten `graded` and the two who did not sit the exam `no_exam`. Under **To your learning system**, Canvas is chosen: press **Choose the export…** and choose the demo's own export, `Documents\DEMO101_exam\classlist\Grades-DEMO_101_001_FQ_2026_SYNTHETIC.csv`; type `Demo Final` as the assignment's name and, if you like, any course address such as `https://canvas.example.edu/courses/12345`. Press **Make the file for your learning system**. You get `canvas_grades_import.csv` with the ten graded students only, and `canvas_pdf_manifest.csv` with each student's PDF and SpeedGrader link. Nothing is sent to Canvas: importing is a step you take in Canvas yourself.

## Checking GradeLoop's work

`how_it_was_made/answer_key_who_wrote_which_booklet_SYNTHETIC.json` gives the ID number of the student who wrote each booklet, and lists the traps built into the scans. Compare it with `identity\matches.csv` in your copy of the exam folder.

## Starting again

Delete your copy `Documents\DEMO101_exam` (and `Documents\TA_package`, if you tried a package), and copy the demo folder again.
