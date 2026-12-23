# Help

**Using GradeLoop, step by step.**

GradeLoop takes a paper exam from the exam you write to the graded exams your students get back, in six steps. Everything runs in Google Chrome or Microsoft Edge on your own computer; the files stay on that computer, except the cut-out answers you yourself send, after confirming, to an AI service in the AI reader. Each GradeLoop page has a **Help** link that opens this page at its own step.

## The first time

**Installing GradeLoop** (getting it from GitHub, installing Python if needed, the first start) is set out click by click in `INSTALL.md`, in the GradeLoop folder and on GitHub. In short: double-click the starter for your system (`start_GradeLoop.cmd` on Windows, `start_GradeLoop.command` on macOS, `start_GradeLoop.sh` on Linux) and leave its window open; the first start downloads the libraries GradeLoop's pages run on (about 40 MB), and after that GradeLoop needs no network, except for the AI reader's calls. Closing the starter's window stops GradeLoop.

## Starting: the door and Your exams

**The door** is GradeLoop's first screen. It asks one thing: the folder that holds your exams. **Yes: open it** opens that folder; **No: help me make one** opens a window at Documents, where you press **New folder**, name it (for example `GradeLoop exams`) and press **Select Folder**. Your browser (Chrome or Edge) then asks to let GradeLoop see the folder: press **Allow**. GradeLoop refuses one exam's folder, the GradeLoop program folder and system folders here, each with a line saying why.

**Your exams** lists every exam in that folder by title and term, newest first, with the step each is at; **Open** shows its board. **A new exam** starts the check-in: how GradeLoop can help with your exam, a few questions, then **Register the exam**, which makes the exam's own folder, and the agreement to sign. **Only format an exam** is one page. Exams made before the check-in are listed by folder name under **Exams made before the check-in**, and open on **About**, as before.

**The board** shows the exam's steps, what is done and **You are here**, and one button, **Continue**, which opens the next step's page on this exam: nothing to choose.

## One folder for each exam

**The one rule: each exam has one folder, the exam folder, and it is the only folder you ever choose.** You make it, empty, in Author and Print, or the check-in makes it; GradeLoop makes every folder inside it, and every later step opens it by itself (the button names it, for example **Open DEMO101_exam**). You never choose a folder inside it.

**Make one new, empty folder for each exam,** in an ordinary folder such as Documents, for example `Documents\GradeLoop exams\EEC130B_Final_2026`. Keep exam folders outside the GradeLoop folder, so that a newer GradeLoop never touches them. Chrome and Edge refuse system folders (anything under AppData).

**Choosing a folder.** When a page asks for the exam folder, a window opens: go into the exam folder (or make it there with **New folder**), then press **Select Folder**. The first time for each folder, the browser asks two questions: whether the page may **view** the files (press **View files**), and then whether it may **save changes** (press **Save changes**, or **Allow**). GradeLoop reads and writes only inside the folder you chose.

**Documents in OneDrive or iCloud.** On many computers the Documents folder is copied to the cloud (on Windows, a cloud icon next to it in File Explorer means OneDrive). GradeLoop works there, but every file, student records included, is then copied to that cloud. Whether that is allowed for student records depends on your campus; if unsure, make the exam folders in a folder that is not synced, or ask your IT support. You make this one folder; GradeLoop makes the folders inside it, and everything for the exam stays there, from your exam file to the graded returns.

| Folder | Who puts it there | What it holds | Student names? |
|---|---|---|---|
| `author` | You (with **Add your exam files**) and Author | Your exam files, your LLM chat assistant's file `author_input.md`, the figures cut from your exam | No |
| `source` | Author, or you without Author | The exam pages as laid out (`exam_pages.pdf`), reference sheets in `source\formula` | No |
| `print` | Print | The print file `print_<code>_LEGAL.pdf`, and the box map `boxmap_<code>_NOT_FOR_STUDENTS.pdf`: every answer box labelled, for you and the graders (never print it for students; the solutions come later, at Grade) | No |
| `exam` | Print | The exam record Sort and match reads: which page is which, where each answer box is | No |
| `classlist` | You, after the exam | GradeLoop's class list, `classlist.csv` (`student_id`, `name`), or the gradebook export from your learning system, from which Sort and match makes `classlist.csv` with a transformer | **Yes** |
| `scans` | You, after the exam | The scanner's PDFs | **Yes** (front pages) |
| `identity`, `kept` | Sort and match | Who wrote which exam, front pages, exams not yet named | **Yes** |
| `output` | Sort and match | The answer pages without names (`output\bodies`), and the reports | No |
| `grading` | Sort and match (**In GradeLoop**); then the grading page and the AI reader | The answer pages by booklet number; the rubrics (`grading\rubric`), the AI readings (`grading\ai`), the grades (`grading\results`) | No |
| `gradescope` | Sort and match (**In Gradescope**) | One PDF per student, with a cover page, to upload to Gradescope; delete it once the upload is checked | **Yes** |
| `handoff` | The grading page | Grader packages (zips) for other graders, and the hand-back files they sent | No |
| `return` | Return | One graded PDF per student, `grades.csv`, and the file your learning system imports (for Canvas, `canvas_grades_import.csv`) | **Yes** |

**Other graders never get the exam folder.** On the grading page, the instructor makes a **grader package** for them: a zip, in `handoff`, with the answers to the questions they will grade, by booklet number, the approved rubrics and the AI readings; no names. The grader unzips it anywhere on their own computer (right-click, **Extract All**), opens GradeLoop's grading page, chooses the unzipped folder, grades, and presses **Make my hand-back file**: one small file, which they send back. The instructor adds it on the grading page (**Add a hand-back file**). Nothing has to be shared or synced.

**The exam folder holds student records** from the moment the class list and the scans go in. Keep it where your campus allows student records, and not in a folder synced to the cloud unless your campus allows student records there.

## Security reports and institutional approval

GradeLoop is software, provided at no cost, that runs on your computer. It is not a company or an online service: no company receives, stores or can see your students' work, so there is no company security report (such as SOC 2 or a HECVAT questionnaire) to give. What it does is set out in its public code and in [VERIFYING.md](VERIFYING.md), which anyone, including your campus security office, can check. **Whether your institution has reviewed GradeLoop, and whether the online AI service you use may receive student work, is your institution's decision, not GradeLoop's.** It is good to check whether your institution has a policy on which AI services may receive student work. Because the exam folder holds student records, it is advisable to run GradeLoop on a secure computer, managed by your institution's IT where that is offered, with the system, Ollama and your browser kept up to date. The check-in shows this, under **Before you sign.**, above the signature.

## Where am I?

Each exam's board shows where it stands (for an exam made before the check-in, About does), and Where am I? lists every step for this exam, grouped under the step names: done in green, the one thing to do next in red, what comes later in grey, with a button that goes straight to the next thing. On every step's page, the **Where am I?** button (top right, at the end of the step bar, which stays in view as you scroll) opens the same list beside the page; a red dot on the button means something is waiting. The step you are on opens up to one line per question. Every line links to the page where that thing is done.

**What kind of data each page holds.** Under the step bar, every page says in plain words what it holds: **This page holds names** (Sort and match, Name kept exams, Return), **This page may hold names** (Check for names: the answers are by booklet number, but until they are checked one may show a name a student wrote, so they are still student records), **No names on this page** (AI reader, Grade), or **No student work** (Author and Print). **Where am I?** tags each step the same way. Names leave the answers at the end of Sort and match, and come back to them in Return.

The list is worked out from the files in the exam folder each time it is shown; nothing is stored for it, so it is always as current as the folder. Graders working from a grader package do not see it.

## The project name

Every page shows which exam you are working on, in the step bar at the top: **Project:** and its name. Until you set one, GradeLoop suggests a name from the exam's course, title and term, marked *suggested*: press **Keep** to use it, or **Change** to type your own, for example "EEC 170 Midterm 2, Fall 2026". The name is kept in the exam folder, in `project.json`, so it is the same on every computer and for every grader. It also goes into the browser tab's title and into the files GradeLoop writes: the Sort and match step's record, grader packages and hand-back files, and the returned PDFs' properties. A grader working from a package sees the name but cannot change it. Never put student information in it.

## Finishing an exam

The last line of **Where am I?** is yours: **You: grades and graded exams to your students**. When you have imported the grades into your learning system and given each student their graded PDF, tick **Done** at the bottom of the Return page. GradeLoop writes `return\sent_to_lms.json` in the exam folder, and the board and **Where am I?** then say the exam is finished. If you make the returns again later (a grade changed), the line turns red again until you send the new grades and tick again. The exam folder holds student records: keep it where your campus requires, for as long as it requires, then delete it. Below the tick, **Make the record of use** writes your record of what GradeLoop sent and every sign-off (see **Your record of use**).

## Your record of use

**What it is.** One page, `record_of_use.html` in the exam folder, that says what GradeLoop sent to an online AI service, when, and to which service, and every sign-off: Author's content approval, the question check, and the print file's approval. For each run of the AI reader: the date and time, the step (Read or Suggest), the service and model, how many answers were sent, listed by question and booklet number, how many the check for names held back, and any calls that failed.

**Where.** Press **Make the record of use**, in the box on the AI reader page or at the bottom of the Return page, under **Finishing an exam**. GradeLoop builds the page from what it already keeps in the exam folder (the AI reader's call log in `grading\ai\log`, and the approvals) and opens it. Make it again at any time: it is rebuilt from the files each time.

**It stays with you.** GradeLoop reports to you, and to no one else: the record stays on this computer, in the exam folder, and GradeLoop sends it nowhere. It lists booklet numbers, so keep it with the exam folder, under the same rules.

**For a bug report.** **Copy for a bug report** copies a short summary made from the record: GradeLoop's version, the browser, and for each run the step, the settings, the counts, the timings and any error messages (with numbers and email addresses masked). It holds no answers, no AI replies, no names and no booklet numbers. Paste it into a bug report if you wish; the same summary is at the end of the record. Runs made by GradeLoop 1.0.0 show their held-back count as "not recorded": 1.0.0 did not log it.

## Coming back to an exam

- **Start GradeLoop the same way.** Each step reads what is already in the exam folder: nothing done is lost, and nothing is asked twice.
- **Every step offers to continue** with the exam folder you had open last (the button names it); Chrome asks once for permission again. For another exam, press **Choose another folder** and choose its exam folder.
- **A new exam is a new folder.** To build on an earlier exam, copy its `author` folder into the new exam's folder: Author reads it, and you change what differs (through your chat assistant, in the same way) and approve again.
- **Nothing is written until you approve.** Closing a tab before **Use these figures**, **Approve the content and continue**, **Sign off and save**, **Approve and make the print file** or **Confirm these calls and write** loses nothing.

## Author and Print

**When:** before the exam. **Bring:** your exam as a PDF (and the Word file, if you wrote it in Word; a separate file of figures is fine), and your LLM chat assistant (ChatGPT, Gemini, Copilot, Claude or another; it sees the exam only, never student data). **You get:** in `print`, the print file to send to print, and the box map.

**Preparing the exam's files first, with chat assistants:** one suggested route, with its prompts, is in [Preparing an exam for GradeLoop](prompts/stage1/PREPARING_AN_EXAM_FOR_GRADELOOP.md). The guide and its prompts are in the GradeLoop folder, under `prompts\stage1`.

**With a prepared folder (Bring in your exam):** if your exam, solutions and rubric are already Markdown files in the form of the input specification (`prompts\stage1\GRADELOOP_INPUT_SPEC_v0.6.md`), with any figures as images, answer "How does your exam come in?" at the check-in with the prepared folder. Your board then opens **Bring in your exam**:

1. **Choose your prepared folder.** GradeLoop copies its Markdown files, images and any reference-sheet PDF, byte for byte, into the exam folder (`record\pre_prepared`) and never changes your folder. It checks the copy against the specification, exactly and the same way every time, and lists what stops it, each in a sentence you can paste to the chat assistant that made the files. Fix the folder and check it again.
2. **The answer units.** Every place a student answers, with its points and its answer space (10 cm a part and 15 cm a question without parts, until you change it), how the answer arrives (handwritten, typed, or an image) and whether the AI reader may read it. An answer that arrives as an image starts as people only. A part whose words ask for a name or student ID carries the advice "Consider making this part non-AI (people only)."; you decide. Every change is recorded with your name and the time.
3. **The solutions and rubrics.** Read each unit's final answer and grading items, then approve them all at once, with your name. GradeLoop writes version 1 of the exam's record and checks its own files against it. Print then lays out that version, with no Author screens; it stops, and says why, if the files changed since the check, if the check did not pass, or if an answer space cannot fit a page.
4. **Your exam's zip.** Save it and keep it in place of your prepared folder: it holds your exam as it now stands, GradeLoop's records about the exam and, once printed, the booklet codes, and nothing about any student. Choose it again on the first screen to pick the exam up, on this computer or another; GradeLoop checks every file in it first.

**After the approval,** any change on the answer units makes a new version, checked again at once; nothing is edited in place. A rubric changed and approved again in Grade becomes a new version the next time you open Bring in your exam; one changed and not approved again stops the zip until it is approved. **Reference material** (a table or a formula sheet) goes under "Reference material" at the end of the exam and prints after the questions; a formula sheet you already have as a PDF is named there as `[REFERENCE SHEET: <file>.pdf]` and prints page for page after the exam pages. One such PDF per exam: combine several into one.

**With Author (a new exam):** choose a new, empty exam folder. Author opens at step 0:

1. **Add your exam files.**
2. **Box the figures:** drag a rectangle around each figure, type its question (and part), press **Add a figure**. Tick that every figure is boxed and press **Use these figures**, both at the top.
3. **Copy the prompt** and paste it into a new chat in your chat assistant, with your exam file attached.
4. **Paste the chat assistant's whole reply** in the box and press **Save**. If Author lists things only your chat assistant can fix, copy the list into the same chat, and paste the corrected reply back: one round each time.
5. **Read every exam page** against your exam, type your name and **Approve the content and continue**. Print continues with the questions check (for personal information), then the proof (Print's page check, Confirm and booklet 1) and the print file. Each screen names the task you are on, in the line under its title.

**Without Author:** put your own exam pages as one PDF in `source` (8.5 x 13 in pages, the top 50 mm empty, every answer area a drawn rectangle) and any reference sheets in `source\formula`, then choose the exam folder. Templates that follow these rules, for LaTeX and Word, are in the `templates` folder in the GradeLoop folder.

| Screen | Button | What the button does | When |
|---|---|---|---|
| Your exam | **Choose the exam folder** | An empty folder, or one with an `author` folder: opens Author. Otherwise reads the PDF in `source` and checks the PDF against the rules (page size, free margins, answer boxes) | Always, first |
| | Continue with *folder* (outlined) | Opens the exam folder you chose last, after a reload or the next day: Chrome asks once for permission again, and GradeLoop goes on from what is in the folder (the saved author input, the figures, the approvals). Nothing is chosen or pasted again | Coming back to an exam |
| Author, step 0 | Add your exam files (outlined) | Copies your exam (PDF, and Word if you wrote it in Word), and any file that holds its figures, into the `author` folder; the figures screen shows every PDF there | Before the chat assistant |
| | Box the figures (outlined) | Shows your exam; for each figure drag a rectangle around it (it stays blue), then type its question (and part) and press **Add a figure** or Enter (it turns green); tick that every figure is boxed and press **Use these figures**, both in the bar at the top. GradeLoop cuts them out as printed | Before the chat assistant, once per exam |
| | My exam has no figures (outlined) | Says so instead of boxing | An exam without figures |
| | **Copy the prompt** | Copies the prompt for your chat assistant, with the names of the figures you boxed; paste it into a new chat, with your exam file attached. If the chat assistant still leaves a figure line out, Author writes it in and lists it under Repaired automatically | After boxing the figures |
| | **Save it in the author folder and read it** | Saves the chat assistant's reply, pasted in the box, as `author\author_input.md` (keeping the earlier file as `author_input_previous.md`) and reads it | After each reply from your chat assistant |
| Author | **Copy the list** | One round of corrections: copy the list, paste it into the same chat in your chat assistant, copy the chat assistant's whole reply, paste it in the box at the bottom and press **Save**. Author reads it at once: a shorter list and another round, or on to the figures | Author found things only your chat assistant can fix |
| | Add a figure there (outlined) | For a figure in your exam that the chat assistant missed: pick its question or part, press the button, and drag its rectangle. Author writes the figure line into `author_input.md` itself (keeping the earlier file) and lists it under Repaired automatically | A figure in your exam is not listed |
| | Undo the last rectangle (outlined) | Takes back the last rectangle drawn, so that figure can be drawn again; Ctrl+Z does the same, and Esc cancels a rectangle while you drag. Clicking a rectangle on the page also picks that figure to draw again | A slip while marking figures |
| | **Use these figures** | Your exam is shown with each figure's rectangle in green; click a figure's name and drag its rectangle on the page. This button cuts every figure from your exam, as printed, into `author\figures` | The first time, and after **Check or redraw the figures** |
| | **Approve the content and continue** | Writes the exam pages into `source` and goes on to the check. Needs your name in "Content checked by" | Only after reading every exam page against your exam |
| | checking prompt (outlined) | Copies a prompt for a second chat assistant, in a separate chat, that compares the file with your exam question by question | Optional, before approving |
| | Paste a corrected file from your chat assistant (outlined) | Opens the paste box for a corrected reply | After a correction |
| | Read again (outlined) | Reads `author_input.md` again, for a file you saved yourself | After a correction |
| Questions | **Copy the prompt** | Copies the question-check prompt, with this exam's questions, for a chat assistant of your choice | Every exam, before the proof |
| | **Read the reply** | Reads the chat assistant's whole reply, pasted in the box, and shows its flags beside GradeLoop's. Refuses a reply that is blank, not in the format, missing a question, or for another exam, and says which | After pasting the reply |
| | **Sign off and save** | Writes `exam\question_check.json`: every question's fingerprint, both checks' flags and reasons, your decision on each flagged question, your name and the time, and the reply as pasted. Needs your name in "Questions checked by" and a decision on every flagged question | After deciding every flagged question |
| | **Continue** | Goes on to Proof: the page check, Confirm (names, points, page 2), then the proof. Shown only when the questions are signed off | Questions signed off |
| | Read the questions again (outlined) | Reads the questions again, after you changed one in your exam | After changing a question |
| | Back to Author, or Back to choosing the folder (outlined) | Back to the screen before the questions check: Author's content check for an exam made in Author; otherwise choosing the exam folder | To change the exam first |
| Proof: the page check | Back to Author (outlined) | Back to Author's content check, to change the exam pages; your name stays filled in | After Author, to change something |
| | **Continue** | Goes on to the answer boxes. Shown only when the check passes. A page that fails the check is shown here before the questions check, since the questions check names each question's answer boxes from these pages | Check passed |
| | Check again (outlined) | Reads the PDF again after you fixed the exam in Word or LaTeX | After fixing a problem |
| Confirm | **Make the proof** | Checks the boxes and page 2, then shows booklet 1 (the questions were checked before the page check) | After checking names, points, "people only", the instructions and statement for page 2, the scratch-page tick, and the exam code (the line under the form shows the booklet numbers, for example EXAMFN001 to EXAMFN200) |
| Proof | **Approve and make the print file** | First checks `exam\question_check.json`: refused while the questions are not signed off, a flagged question is not confirmed, or a question changed after sign-off. Then builds every booklet, checks every page of every booklet, and writes the print file and the box map. Needs your name in "Approved by" | Only after reading every proof page |
| | Back to the boxes (outlined) | Returns to Confirm to change names, points or the code | Something on the proof is wrong |

Send `print\print_<code>_LEGAL.pdf` to print, **double-sided** (flip on the long edge), on Legal paper. **Never send** `boxmap_<code>_NOT_FOR_STUDENTS.pdf`: the box map is for you and the graders.

### Checking the questions before printing

A question that asks students for personal information puts that information into their answers, and from there it could reach an AI model. So before the print file is made, GradeLoop checks every question, and you decide.

**What GradeLoop checks.** Every question's text: from your author input when you used Author, otherwise from the PDF's text layer. A page whose PDF has no text layer (a scan, or pages drawn as pictures) cannot be read: GradeLoop says so, and you check that page by sight. Two kinds of flag:

- **Firm:** the question asks for a name (the student's own, or a partner's or group member's), a student ID, an email address, a phone number, an address or a date of birth.
- **Soft:** the question *may* ask about personal circumstances: health, family, money, where the student lives or grew up, the student's age, or how the student feels. Check-in questions ("How do you feel today?", "What has been hard for you this week?") are flagged too: answers to them can hold health, mood, family or money matters, and should not go to an online AI service.

**What you do, at the Questions step:**

1. Read GradeLoop's flags: these come from fixed rules that look for words.
2. **Copy the prompt** and paste it into a chat assistant of your choice. Paste its whole reply back and press **Read the reply**. This is required: the rules read words only, and the chat assistant reads each question as a student would.
3. For every question either check flags, choose one of three: **confirmed** (it asks for no personal information); **changed** (you will change it); or **keep the question, but never send its answers** (the question stays on the exam, and its answer boxes are marked *graded by people only*, as the table shows; the AI reader never sends a people-only box, to read or to suggest, so the question is graded by hand, or not at all). Type your name and press **Sign off and save**.
4. If you changed a question, change it in your exam, press **Read the questions again**, and check again.

**The gate.** **Approve and make the print file** is refused while the questions are not signed off, a flagged question is neither confirmed nor kept with its answers never sent, a question kept that way has a box no longer graded by people only, or any question has changed since you signed off. Editing a question after sign-off brings the check back.

**What the check cannot do.** The rules miss indirect wording ("tell us a little about yourself"); that is why the chat assistant's reading is required, and why you decide. GradeLoop cannot prove that the reply you paste came from a chat assistant: pasting a real reply is your responsibility, and the record keeps the reply exactly as you pasted it. The check reads questions only: Check for names still checks every answer before anything is sent.

## Solutions and rubrics, before the exam is given

**When:** right after the print file, before the exam is given. That is the norm: solving the exam before it is given finds a wrong or unclear question while it can still be fixed, and the rubric is set before any student answer is seen. **Where:** the grading page (`GradeLoop_grade.html`), on the exam folder; **Continue** after the print file, on the board or in Where am I?, opens it. **Bring:** two different chat assistants (the check-in names them): one solves, the other checks and drafts the items.

For the whole exam at once, in four steps:

1. **A, the final answers:** copy one prompt with every question, paste it into the solving chat assistant, and paste its whole reply back.
2. **B, the check:** copy the questions and their solutions to the other chat assistant. For each question it answers agree, disagree or unsure. GradeLoop lists only the ones it did not agree with: for each, keep the final answer, correct it, or solve it again.
3. **C, the rubric items:** one prompt drafts every question's items, in the other chat assistant, from the scoring style and each question's points.
4. **D, approve once:** read every question's final answer and items, change any in its rubric, and press **Approve the solutions and rubrics of all** the questions. Your name and the time go into each rubric and into the record of use.

They are kept in `grading\rubric`; when the exam is scanned in, Sort and match keeps them.

**Putting it off.** **Make the solutions and rubrics later, after the exam is scanned in** records your choice in the exam folder (`solutions_deferred.json`, with your name and the date), and the board shows it. Make them before any AI assistance: the AI's suggested scores need the approved rubric, so the AI reader's **Suggest**, grading and grader packages wait, each saying why and naming the questions not yet approved. Check for names and the AI reader's **Read** (typing out the handwriting, with no grading) do not wait: they run on a scanned exam whether or not the solutions and rubrics are approved. An exam made before the check-in, or one graded outside GradeLoop, works as before.

## Sort and match

**When:** after the exam, once the booklets are scanned ([SCANNING.md](SCANNING.md) says how, and how long to allow). **Bring,** into the same exam folder: the class list, in `classlist`, and the scanner's PDFs (300 dpi greyscale), in `scans`. The `exam` folder is already there from Print. **You get:** every booklet in order and matched to its student, then either the files for Gradescope or the grading folder for your graders. The class list is either GradeLoop's `classlist.csv` (columns `student_id`, `name`, optionally `section`), or the gradebook export from your learning system (for Canvas: Grades, Export, Export Entire Gradebook). With an export, Sort and match shows **Make the class list from your learning system's export**: choose your system and press **Make the class list**. A transformer, a small program in GradeLoop's `transformers` folder, makes `classlist.csv` in the page, and the export stays as it is.

| Screen | Button | What the button does | When |
|---|---|---|---|
| Start | **Choose the exam folder** | Checks that the three parts are there (three green ticks) | Always, first |
| | **Start** | Reads every scan, puts the pages in order, and matches booklets to students | Three green ticks |
| Your calls | Void (blank or spoiled) (outlined) / **Void all ticked** | Marks a booklet that was not used | Only for unused booklets |
| | **Confirm this student** | Names the student you picked from the front page and the suggestions | A set-aside exam you can name |
| | Keep: the instructor names the student later (outlined) | Leaves the exam unnamed for now; the exam can be graded but not returned | You cannot tell who wrote the exam |
| Review | change (outlined) | Puts one booklet back, to decide again | A call was wrong |
| | **Confirm these calls and write** | Writes everything. Nothing is written before this button | The review list and "Exams to be written" are right |
| Done | **In GradeLoop** or **In Gradescope** | A choice: shows only the next step for that route. "Change" (outlined) undoes the choice | Press one |
| | **Make the Gradescope files** | One file per exam, with a printed cover, into the exam folder's `gradescope`; and the template for the Gradescope assignment, `gradescope_template.pdf`, into `output\gradescope_build`. Before and after uploading, follow the checks in [GRADESCOPE.md](GRADESCOPE.md) | Graded in Gradescope |
| | **Make the grading folder** | The answer pages, without names, into the exam folder's `grading` | Graded in GradeLoop |
| | Name the kept exams (outlined) | Opens Name kept exams | Only if you kept any exam |

At the end, four tiles show how the run went: **Start to written** (the time from Start to the files written), **Stops** (how many times the run stopped on an error), **Your clicks** and **Your hands-on time** (the time the page waited on you). The same figures are kept in `output\record.json`; [SCANNING.md](SCANNING.md) uses them to say how long to allow.

## Name kept exams

**When:** only if Sort and match kept an exam because it could not tell whose it is. **Bring:** the exam folder. **You get:** the exam named, so it can be returned. Until then it is graded with the others but not returned.

## Check for names

**When:** after Sort and match, before the AI reader. **Who:** the instructor. **Bring:** the exam folder, and Ollama with its model on this computer (below). **You get:** every answer checked, and any answer that shows a name, a number shaped like a student ID, or an email address held back.

GradeLoop uses two AIs, and says which each time: **the AI on this computer**, a small model that only looks for names, and **the online AI service** you name in the AI reader, which reads and suggests. This step uses only the first: nothing leaves your computer, and nothing the model reads is written down, only what kind of thing it saw.

**The switch.** **Check for names before anything is sent** is on unless you turn it off. While it is on, the AI reader sends an answer, to Read or to Suggest, only after it has been checked here. Turn it off only if you decide that answers may go to the online AI service without the check, for example on a computer without Ollama; the choice is written in the exam folder (`grading\ai\name_check.json`, which keeps every change with its time), with each Read and Suggest and in the call log, and **Where am I?** shows it.

**Check every answer on this computer** checks every answer of every question in one run. A bar shows the progress and the page how long is left; **Stop after this answer** keeps what is done. An answer already checked is checked again only if you tick **check again**; one you have cleared or kept out is not checked again. A held answer is listed under **Answers held back**: check it against the handwriting, then **Clear: a false alarm** or **Keep it out**. Until you decide, nothing about it is sent, to read or to suggest.

It needs Ollama (free, from ollama.com) and its model `qwen2.5vl:7b` (about 6 GB, downloaded once with `ollama pull qwen2.5vl:7b`); see `INSTALL.md`, part 4. The page says plainly if Ollama is not running or the model is missing. On a computer with an NVIDIA graphics card of 16 GB or more it takes about a second an answer; on a laptop without one, about 40 seconds an answer, so a whole final can take a day.

Tested in December 2026 on invented exams, written by hand with planted names, ID numbers and emails, among them hard cases (initials, crossed-out names, IDs split over two lines, written up the margin or upside down) and traps (Maxwell, Faraday, the speed of light written out in full): with this model it caught every planted item and flagged none of the traps. No check of handwriting is perfect; after Read, the AI reader checks every typed reading as well (AI reader).

## Choosing an AI service

GradeLoop's AI reader works with two online AI services. Whichever you choose, it sends answers with no names: one cut-out answer at a time, with the question it answers, the prompt, and (to suggest rubric items) the typed reading and the rubric. Nothing that names a student is sent, and nothing is sent until you have seen the request in full.

- **The Anthropic API** is Anthropic's own service for Claude models. You use an API key from your own Anthropic account, and that account pays for each call. Setup: [Anthropic's getting-started page](https://platform.claude.com/docs/en/get-started) (checked 21 December 2026). Pricing: [Anthropic's price page](https://platform.claude.com/docs/en/about-claude/pricing) (checked 21 December 2026).
- **Amazon Bedrock** runs Claude models inside an AWS account. You use a Bedrock API key from your institution's AWS account, and that account pays for each call. It is the route GradeLoop is built for when the keep-nothing protection is on: see Setting up Amazon Bedrock, under AI reader. Setup: [Amazon Bedrock API keys](https://docs.aws.amazon.com/bedrock/latest/userguide/api-keys.html) (checked 21 December 2026). Pricing: [Amazon Bedrock pricing](https://aws.amazon.com/bedrock/pricing/) (checked 21 December 2026).

The AI reader shows the cost of each run in plain terms, at the published price GradeLoop carries with the date it was checked; prices change, so the providers' own pages above are the ones to trust. Which service your institution allows for student work is for your institution to say.

## AI reader

**When:** after Check for names, before grading; optional. **Who:** the instructor. **Bring:** the exam folder (the page opens its `grading` folder), and an API key for the AI service your institution allows for student work: the Anthropic API, or Amazon Bedrock in your institution's own AWS account (a Bedrock API key, a US region, and a model ID that starts with `us.`). **You get:** in `grading\ai`, a typed reading of every answer and suggested rubric items, which the grading page shows beside the handwriting; and in `grading\ai\log`, one line for every call made: what was sent and what came back.

**The online AI service.** Type the model ID and paste your API key. The key stays in the page's memory only: it is never written to a file or to the browser's storage, and closing the page forgets it. **Test the connection** sends one line of text, no student work.

**What the AI service keeps.** GradeLoop keeps nothing online, but the AI service you choose may keep what it receives for a time. Choose a setting that keeps nothing, where the service offers one, and check your institution's agreement. As each service's own documentation describes it (December 2026; check the current pages):

- **Amazon Bedrock.** Bedrock has a data retention setting, per AWS Region, for the account or for a project. With the setting **none**, Bedrock writes no inputs or outputs to lasting storage and does not share them with the model's provider (the one exception the AWS terms describe is content that automated systems flag as possible child sexual abuse material). The setting applies only in the Region where it is set. If a model requires retention, Bedrock refuses the request with that setting, and the AI reader shows the error. [Amazon Bedrock: data retention](https://docs.aws.amazon.com/bedrock/latest/userguide/data-retention.html) **GradeLoop's advice, not Amazon's:** Amazon's page does not say how the setting applies when a US inference profile (a model ID starting `us.`, which GradeLoop requires) routes a request to another Region. As a precaution, GradeLoop advises setting **none** in every Region the profile can route to; Bedrock lists them for each profile. Your institution's AWS administrator sets this.
- **Anthropic API.** Anthropic's commercial data retention policy says that inputs and outputs are deleted automatically within 30 days, and that content its automated safety systems flag as violating its usage policy may be kept for up to two years. Its developer documentation describes the same arrangements in other words, so check both before relying on either. A zero data retention arrangement is made by agreement with Anthropic, not by a setting, and the documentation says an organization with that arrangement cannot call the API directly from a browser, which is how GradeLoop calls it. So with GradeLoop, the Anthropic API runs under the standard terms: kept for up to 30 days. [Anthropic: how long we store your organization's data](https://privacy.claude.com/en/articles/7996866-how-long-do-you-store-my-organization-s-data); [Anthropic: API and data retention](https://platform.claude.com/docs/en/build-with-claude/api-and-data-retention)

If your institution needs zero retention, Bedrock with the setting **none** is the option GradeLoop supports today.

**Setting up Amazon Bedrock.** If you use Bedrock, this is the setup GradeLoop is built for. Your institution's AWS administrator does most of it; check each point with them, and ask your institution's security office whether it requires more.

1. **Your institution's own AWS account,** under your institution's agreement with AWS, not a personal account.
2. **Data retention set to none** in the Region the AI reader calls, and in every Region the model's US inference profile can route requests to. Amazon's page says the setting applies only in the Region where it is set, so the Region the AI reader calls needs it like any other. Setting it in every Region the profile routes to is GradeLoop's precaution, because the page does not say how the setting applies across Regions ("What the AI service keeps", above). How to check and set it follows the list.
3. **Model invocation logging off,** so Bedrock keeps no log of what was sent.
4. **A US inference profile:** a model ID that starts with `us.`, so processing stays in the United States. The AI reader refuses any other model ID for Bedrock.
5. **Anything more your security office requires,** for example a service control policy that enforces the retention setting.

**Checking point 2 (GradeLoop's advice).** Amazon's pages list the destination Regions of only some US inference profiles, so the AWS account itself is the complete source, and no Region list in this help is complete. Your AWS administrator, with the AWS CLI version 2 and credentials for your institution's account, lists the Regions the AI reader can call (us-west-2, us-east-1 and us-east-2) and every destination Region of the active US inference profiles called from them, then reads each Region's setting with `aws bedrock get-account-data-retention --region <Region>`. The full PowerShell command, which does both, is in [VERIFYING.md, What GradeLoop does not control](https://github.com/GradeLoop/GradeLoop/blob/main/VERIFYING.md#what-gradeloop-does-not-control). Every Region must read `none`; a Region that does not is set with `aws bedrock put-account-data-retention --mode none --region <Region>`. These commands read and change settings only; they make no model call. They read the account's setting: where a Bedrock project is used, the project's own setting, if it is not `inherit`, comes first ([Amazon Bedrock: data retention](https://docs.aws.amazon.com/bedrock/latest/userguide/data-retention.html)).

**A stronger safeguard your AWS administrators may prefer (GradeLoop's advice).** A policy, such as a service control policy, that denies Bedrock model invocation in every Region whose setting is not `none`. Amazon's page on geographic cross-Region inference says that when such a policy blocks a destination Region, cross-Region inference fails when it tries to route there, even though the source Region is allowed. A request then fails rather than reaching a Region left at another setting. [Amazon Bedrock: Geographic cross-Region inference](https://docs.aws.amazon.com/bedrock/latest/userguide/geographic-cross-region-inference.html)

**Keeping the setting at `none` (GradeLoop's advice).** Your AWS administrators can also stop anyone changing the setting: an IAM policy or service control policy that denies `bedrock:PutAccountDataRetention`, `bedrock:CreateProject` and `bedrock:UpdateProject` when `bedrock:DataRetentionMode` is not `none` (condition `StringNotEquals` "none", with `Null` "false"), and the same three actions under `bedrock-mantle:` with `bedrock-mantle:DataRetentionMode`. Amazon's page says such a policy "prevents anyone in the organization from setting data retention to anything other than `none`", and that the condition keys "control which mode can be set, not where Amazon Bedrock stores retained inputs and outputs". Creating a project always sets a mode (`inherit` if none is given), so set `none` when creating a project, or the policy denies the request. [Amazon Bedrock: data retention](https://docs.aws.amazon.com/bedrock/latest/userguide/data-retention.html)

GradeLoop cannot see these settings from the browser; they are yours, and your institution's, to confirm. This is how GradeLoop is meant to be used with Bedrock, not a statement that any institution has approved it.

**Other AI services.** GradeLoop 1.1 connects to two online AI services only: the Anthropic API and Amazon Bedrock. The AI reader's security policy lists only these, the browser refuses any other, and no other page can reach an online service (VERIFYING.md, claim 1). Your institution may have agreements with others, for example Microsoft Azure AI, Google Vertex AI, or a model run on the institution's own computers. GradeLoop does not connect to these today.

GradeLoop is open source under the MIT License, so an institution may adapt it to another service. If you do, the adaptation and its consequences are yours: GradeLoop's checks cover GradeLoop as released, not a changed copy. Whatever service you use, with GradeLoop or anything else, these are the questions to settle first, with your institution's security and privacy offices:

1. **Whose account?** Your institution's own, under its agreement with the provider, not a personal one.
2. **What does the service keep, and for how long?** Prefer a setting that keeps nothing, and read the provider's own documentation, not a summary.
3. **Is your data used to train models?** It should not be.
4. **Where is it processed?** In a region your institution accepts.
5. **What is logged?** Turn off any logging of what is sent, unless your institution requires it.
6. **What goes out?** Send the least that does the job: with GradeLoop, one cut-out answer at a time, checked first on your computer for names written inside (Check for names, on by default).

If you adapt GradeLoop, run the checks in VERIFYING.md on your copy, and say in your own documentation what you changed.

**Read first.** Tick the questions and press **Read the handwriting (OCR) of the ticked questions**. Before anything is sent, the page shows the prompt in full (it is the file `prompts\read.md` in the GradeLoop folder), what each call carries (the question as printed and one cut-out answer; no names, no booklet numbers), and how many calls it makes. If you wish, **Look at the answers before they are sent** shows every answer: click any one you want kept, and it stays on your computer. Tick the confirmation and press **Send**. Reading needs no rubric.

**Graded by people only.** A question whose boxes are graded by people only (a box you ticked *people only* in Print, for any reason, or a question you kept with its answers never sent; a box with a drawing inside may go to the AI like any other unless you tick it) is never sent, to read or to suggest: its row says so and cannot be ticked.

**Check for names first.** While the check for names is on, Read sends only answers checked in Check for names; the box at the top of this page says how many are checked and links to it.

**Names written inside answers.** Answers held back in 3 are listed here too. The reader is told to write [NAME], [ID] or [EMAIL] instead of copying one, and to flag it. After reading, the page also checks every reading on your computer for those marks, an email address, and a number shaped like a student ID. A flagged answer is held back: nothing about it is sent, to read or to suggest (even with **read or suggest again** ticked), until you clear it as a false alarm or keep it out.

**Then suggest.** Once a question's rubric is approved with its final answer (Grade, **Write the rubric**), tick it and press **Suggest rubric items (AI assistance) for the ticked questions**. The prompt (`prompts\suggest.md`) is shown in full again; each call adds the typed reading and the rubric. Each answer is sent twice: where the two replies disagree, the answer is marked **Unsure**, with no suggestion, and the grader decides from the handwriting. If you change the rubric later, the page says so; suggest again.

## Grade

**When:** after Sort and match (and the AI reader, if you use it), if you grade in GradeLoop rather than in Gradescope. **Who:** the instructor first, for the rubrics; then the graders. **Bring:** the exam folder (instructor); a grader package (other graders). **You get:** a rubric for each question, in `grading\rubric`, and each question graded, in `grading\results`.

**The instructor opens the exam folder and sees _Rubrics and who grades what_ first.** One screen, in this order:

1. **Write and approve the rubric** of each question (**Write the rubric**). Choose how the score is counted: start from zero and add, or start from full marks and take off. Then type the items a grader looks for, each with its points; in the add way, a minus number takes points off (a missing unit, say). The page checks that the items can reach the question's full points. An item that gives 0 (nothing worth credit, or nothing to take off) is always there, so that every answer can be marked. Under the question, type **the final answer** (required): every grader sees it under the question while grading, and the AI reader is given it with the rubric; a rubric cannot be approved without it. A **worked solution** is optional and is shown to graders under the final answer. Press **Approve the rubric**, or **Save as a draft** to finish later. Adding or changing only the final answer or the worked solution of an approved rubric keeps it approved (the button reads **Save the final answer** or **Save the changes**); changing an item, or how the score is counted, asks for approval again. **Grading starts only once every question has an approved rubric with its final answer:** until then no question can be checked out and no grader package made.

   **The whole exam at once, with chat assistants (optional).** On _Rubrics and who grades what_, the box **Rubrics for the whole exam, with LLM chat assistants** does every question in four stages; A, B and C are each one copy and one paste. In each, name the chat you will use first: its box stays red, and the prompt cannot be copied nor the reply used, until you do. **Stage A, Every question's final answer:** for the questions with no final answer, press **Copy the solve prompt**, paste it into a new chat (with the image of any question that has a figure: **Copy …'s image**), and paste the whole reply back (**Use these solutions**). Each answer is saved as a draft, marked as solved by that chat. A question the chat could not solve is listed in red and left for you. **Stage B, Every solution checked, by a different chat assistant,** opens once every question has its final answer: press **Copy the check prompt**, paste it into a **different** chat (GradeLoop refuses the chat that solved the questions), and paste the reply back (**Use this check**). A solution that chat agrees with is marked as checked; only the others are listed, under **To settle**, each with its question, worked solution and the chat's reason. Settle each: tick **Keep this final answer: I have checked it, and it is correct**, or press **Wrong? Correct it in its rubric**, or **Clear this answer and solve again**, which sends it back to stage A. **Stage C, Every question's rubric items,** opens once every solution is checked: choose **How the score is counted**, press **Copy the draft prompt**, paste it into a chat that did not solve the questions (the one that checked them will do), and paste the reply back (**Use these drafts**). A question whose final answer the chat does not confirm is listed in red and left as it was. **Stage D, Approve the solutions and rubrics, once:** read each question's final answer, items and points, change any with **Change it in its rubric**, then press **Approve the solutions and rubrics of all … questions**, one approval for the whole exam. A reply that says a question could not be solved (a figure not attached, say) is never taken as a final answer.

   **Drafting the items with a chat assistant (optional).** In the rubric's stage **The items**, under **Or let an LLM chat assistant draft the items for you**, with the final answer already in stage 1, press **Copy the draft prompt** and paste it into the chat you use (ChatGPT, Claude, Gemini, Copilot, a campus one); if the question has a figure, the steps turn red: press **Copy the question image** and paste the picture into the same chat message before sending. The prompt holds the question's text from your exam, its points, your final answer and the way the score is counted; it holds no student work, and GradeLoop calls no service for this step. You can see and change the prompt before copying it (the template is `prompts\rubric_draft.md`). The AI writes an independent solution of its own, then compares its result with your final answer: if the two agree, it writes a worked solution and 2 to 6 items; if they do not, it says where they differ and writes no rubric. Paste the AI's whole reply and press **Use this draft**: the items and the worked solution are filled in, and you keep, change, remove or add items, then approve. If the AI does not reach your answer, nothing is filled in and its working is shown, so you can see which one is wrong. The rubric file records that it was drafted with a chat assistant and who approved it.

   **No final answer yet? A chat assistant can solve the question (optional).** The rubric page is laid out in numbered stages: 1 the final answer, 2 the check (only when an AI solved it), then how the score is counted, and the items. It opens at the first stage not done, outlined in gold; a finished stage folds to one line with **Change** to open it again. In the items, type what a grader looks for, one item to a row, and its points; **Or let an LLM chat assistant draft the items for you**, under the table, opens the AI route. The bar at the bottom of the page always shows what is still needed, and holds **Approve the rubric**, **Save as a draft** and **Back to the questions**. On **Who grades what**, the questions still to do are buttons in the red box at the top: press one to open its rubric. In stage 1, under **No final answer yet? Let an LLM chat assistant solve the question**, type which chat you will use (the box stays red, and **Copy the solve prompt** and **Use this solution** stay shut, until you do; type the chat you actually use, since GradeLoop goes by that name to keep the solving and drafting chats apart, and a name typed later corrects the record), press **Copy the solve prompt** (the template is `prompts\solve.md`; it holds the question only), paste it into a chat assistant, type which chat, and paste the whole reply back (**Use this solution**). The final answer and the worked solution are filled in, marked as solved by that chat and not yet checked: a red box asks you to check the solution, and the rubric cannot be approved until you tick **I have checked the worked solution, and the final answer is correct**. Then draft the items **in a different chat assistant**: the draft step works the problem again on its own, so the two chats check each other, and a disagreement is shown in red. GradeLoop asks which chat you will use and refuses the one that solved the question. **One chat assistant solves every question of an exam, and one other chat assistant drafts every question's items:** once a question names them, every other question opens with those two names filled in, and any other chat is refused, both when the prompt is copied and at approval. If an exam already mixes chats from before this rule, **Rubrics and who grades what** says so; a rubric approved then stays approved, and a question you open again is held to the rule. The rule is checked again at approval: when a chat assistant solved the question and a chat assistant drafted its items, both must be named and different, or the rubric is not approved. A rubric approved earlier that breaks the rule is shown as **draft again, in a different chat**, and grading waits for it. If you paste a reply that is not in GradeLoop's form (for example, the question pasted without the prompt), the whole reply becomes the worked solution and you type the final answer yourself.
2. **Choose who grades each question:** **Me** (you, on this computer), or **Another grader**, then type their name and press Enter. A red **You do this** box at the top lists what is still to do; it turns green when every question is graded. The line above every grading screen names the folder that is open; its **Change** button opens another.
3. **For each other grader, make their grader package** (the **Make … grader package** button in their question's row, which covers all their questions): a zip in the exam folder's `handoff`, with the answers to their questions by booklet number, the approved rubrics and the AI readings, and no names. Send it to them (Box or email). The grader unzips it (right-click, **Extract All**), opens the grading page, chooses the unzipped folder, and grades; the package carries the grader's name, a package shows only its own questions, and its rubrics cannot be changed. When every answer is graded, a red box asks the grader to press **Make my hand-back file** and send you that one file.

   **What other graders see of the AI's work** is yours to decide, for each exam, in the box below the question table: **the AI's typed reading of each answer** and **the AI's suggested rubric items** (and so its suggested score), each ticked or not; both are ticked until you change them. A grader package carries only what is ticked, and a grader's page shows only that (the grader's own switches for it are off and cannot be turned on). You, the instructor, always see both. The setting is kept in the exam folder (`grading\exam\grader_view.json`), with who changed it and when, every change kept. A package made before a change keeps what it had: the box names it, so you can make it again.
4. **Grade your own questions:** **Go to grading**, check out a question, grade every answer to it and hand it back. Keys 1 to 9 apply the rubric's items; with the AI reader's suggestions on, **A** accepts them. Graders see booklet numbers only, never names. A question given to another grader cannot be checked out here.
5. **Add each hand-back file** when it comes (**Add a hand-back file…**): its grades go into `grading\results`; where an answer was also graded here, the more recent grade counts, and the page lists any such answer. The Status column shows, for each question, what is still to do, in red, and what is done, in green. Return warns if a package has not come back.

**The same exam given before** (another section, another year): **Copy the rubrics from another exam folder…**, below the question table, and choose that exam's folder. Each rubric whose question has the same name and points comes in as a **draft**, with its final answer and items; a question that already has items or grades here is left alone. Check and approve each one yourself: a copy is never approved by the copy. The rubric records where it came from (`copied_from`).

**Changing a rubric later** is allowed: **Change the rubric** on _Rubrics and who grades what_. The page shows how many graded answers have each item. Every answer already graded is scored again by the rubric as it now is, on the grading page and in Return; nobody grades it again. A package already sent carries the rubric as it was: make it again for that grader if they have not started.


**Answers in doubt stay with you.** An answer held back for a possible name (3, or after reading), or kept out because it shows one, goes neither to the online AI service nor to another grader: a grader package leaves it out, and the page lists, by question and booklet number, the answers you grade yourself. A package carries only the cut-out answers to that grader's questions, never whole booklets: a grader sees no other question's answers. Once you clear an answer as a false alarm, the next package includes it. A grade in a hand-back file for an answer that was not in the package is not used.
## Return

**When:** after grading. **Bring:** the exam folder (with every grader package handed back). **You get,** in the exam folder's `return`: one graded PDF per student (their own pages, the score and comment on every answer, a cover with the total), and `grades.csv`, every student with a status (`graded`, `partial` or `no_exam`), each question's score and the total. Then, under **To your learning system**, a transformer makes the file your learning system imports. For Canvas: publish the exam's assignment first, export the gradebook again, choose that export, type the assignment's name and press **Make the file for your learning system**; then in Canvas, Grades, Import, choose `canvas_grades_import.csv` and check the preview before saving. Only fully graded students are in that file, because a blank cell in a Canvas import erases the grade already there. The steps, and how to write a transformer for another learning system, are in `transformers\TRANSFORMERS.md`.

## If unsure

Stop and ask before pressing a filled button. Each screen has one main button, filled blue; outlined buttons go back, change something, or serve a special case. When you ask anyone for help (a colleague, IT support or a chat assistant), describe the problem in words, without student names or numbers, and never send a screenshot of a page that shows them.

## More help

**Reporting a problem with an exam brought in from a prepared folder:** attach the exam's zip (Bring in your exam, Save your exam's zip). It shows exactly what GradeLoop had: your own files and GradeLoop's records about the exam, with booklet codes once printed, and no class list, scans, names or grades.

The GradeLoop repository on GitHub, `https://github.com/GradeLoop/GradeLoop`, has the full description (README), worked examples from real exams (`examples`), and a demo exam with an invented class list and scans, to try every step from Sort and match to returned grades without a real class (`demo`, with step-by-step instructions in its README). GradeLoop is provided as is, without support.
