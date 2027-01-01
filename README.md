<p><img src="docs/logo.svg" alt="GradeLoop" width="72"></p>

# GradeLoop

**Exams, homework and labs, with AI help at every step: from your questions to your gradebook.** Built to respect student privacy. Names and IDs stay on your computer. The AI provider gets only answers, one at a time, with no name, ID or booklet number, each screened first on your computer for names written inside, unless, for an exam, you switch that off: from a paper exam, the answer cut out of the scanned page; from a homework or lab, the answer's text, or the writing area of its photographed page. Assistant graders see answers by booklet number only.

GradeLoop is open-source software from the University of California, developed at UC Davis, for instructors who give exams on paper, and homework or labs online. The software itself costs nothing. GradeLoop is a local app: it runs on your own computer and uses your browser as its screen. There is no website, no online server and no account, and no student file leaves your computer unless you send it. Students prepare homework and labs in a separate web page, the GradeLoop Student Submission app: it makes a file on the student's own device, which the student hands in through the course's learning management system; the app sends no answer anywhere.

**[Watch the videos](#videos)**: what GradeLoop is in three minutes, then a full introduction, then each step.

**Start here:**

| You are | Start with |
|---|---|
| An instructor | [Watch the videos](#videos), then [INSTALL.md](INSTALL.md) and the demo exam |
| Preparing a homework or lab | [GradeLoop Assignments: Quick Start](QUICK_START_ASSIGNMENTS.md) |
| Preparing an exam | [GradeLoop Exams: Quick Start](QUICK_START_EXAMS.md) |
| A student handing in work | [The GradeLoop Student Submission app](https://gradeloop.github.io/GradeLoop-Student-Submission/) |
| An assistant grader with a package | [ASSISTANT_GRADERS.md](ASSISTANT_GRADERS.md) |
| Staff scanning exams | [SCANNING.md](SCANNING.md) |
| Reviewing GradeLoop for your institution | [VERIFYING.md](VERIFYING.md) |
| If personal information was sent to an AI provider | [INCIDENT.md](INCIDENT.md) |
| Wanting to contribute | [CONTRIBUTING.md](CONTRIBUTING.md) |

The principles GradeLoop is built on: [PRINCIPLES.md](PRINCIPLES.md). Who GradeLoop is for, and how requests and releases are handled: [GOVERNANCE.md](GOVERNANCE.md).

![An exam in GradeLoop, in six steps, in this order: Typeset, Sort and match, Check for names (on this computer), AI assistance, Grade, Return, and back to the students; or, after Sort and match, grade in Gradescope](docs/gradeloop_stages.svg)

## From your questions to the printed exam

**You start with your own questions, in any form:** written by hand, in Word or in LaTeX. With GradeLoop's published prompts, the chat assistant you already use turns the questions, solutions and rubric into files in GradeLoop's input format ([the input specification](prompts/stage1/GRADELOOP_INPUT_SPEC_v0.7.md)), with each figure as an image, in one folder: the "prepared" folder. You read and correct everything ([Help: Prepare to use GradeLoop](HELP.md#prepare-to-use-gradeloop)).

**Bring in your exam.** GradeLoop copies the prepared folder and checks every file. It then shows every place a student answers for you to confirm, and takes one approval of the solutions and rubrics. Print shows a proof of the first booklet, exactly as it will print, and makes one numbered booklet for each student. Each change after the approval is a new, checked version. You get the exam back as a zip that holds the exam and GradeLoop's records about it, never anything about a student.

**Or let GradeLoop format the exam with you (Author).** This is the other choice at the check-in, for an exam only. It can start from a Word file, a PDF, or, as here, a problem written by hand with a hand-drawn figure, photographed with a phone on a desk, shadows and all. No scanner, and nothing typed or redrawn by the instructor.

**The instructor's handwritten problem, with its hand-drawn figure:**

<p align="center"><img src="docs/example_1a_handwritten_photo.jpg" width="400" alt="Phone photo of a handwritten exam problem about a two-element antenna array, with a hand-drawn figure"></p>

<p align="center"><img src="docs/example_1b_handwritten_photo.jpg" width="400" alt="Phone photo of the handwritten parts (a) to (d), 2.5 points each, with a note to leave a third of a page for each answer"></p>

**How it gets into the exam.** The instructor gives the photos and GradeLoop's prompt to the LLM chat assistant they already use (here Claude), which types the wording, mathematics and points into GradeLoop's input file. The figure is not redrawn: the instructor drags a box around it on the photo, and GradeLoop cuts it out exactly as drawn. GradeLoop checks the AI's reply (here it asked for one correction: the draft numbered its only problem "2"), lays out the page, and the instructor reads and approves it.

**The same problem in the printed exam:** typed wording, the hand-drawn figure as drawn, a QR code that names the exam, booklet and page, and an answer box for each part, sized from the draft's "leave at least 1/3 page".

<p align="center"><img src="docs/example_3_question_page.png" width="440" alt="The problem as GradeLoop prints it: QR code, the typed problem with the hand-drawn figure, and the answer box for part (a)"></p>

Every step is in [examples/5_EEC130B_handwritten](examples/5_EEC130B_handwritten/): the photos, the AI's first reply, GradeLoop's correction message, the corrected input, and [the whole printed booklet](examples/5_EEC130B_handwritten/print_sample.pdf) (PDF).

## On exam day, and after

**Every booklet gets a front page.** The student fills in the ID as bubbles and writes the name in boxes; Sort and match reads the bubbles to match each booklet to its student. Here, filled in by hand for an invented student, and scanned.

<p align="center"><img src="docs/example_2_front_page.png" width="440" alt="A front page filled in by hand: student ID bubbles and digits, and the name in capitals, with the QR code"></p>

**Sort and match.** After the exam, the booklets are scanned (300 dpi grayscale), in any order and either way up. Scanning is the slowest step and the one most likely to go wrong; [SCANNING.md](SCANNING.md) says how to do it reliably and how long to allow. Sort and match, on the instructor's computer, puts every page back in its booklet from the QR codes and matches each booklet to its student from the bubbles, using the class list (GradeLoop's own `classlist.csv`, made from the gradebook export of the course's learning system; see [Learning systems](#learning-systems-canvas-and-others)). It asks a person only about what it cannot settle: a missing page, an unused booklet, an ID it cannot match. Here, both booklets were matched with no question asked. Sort and match then makes the grading folder, inside the assessment folder: the answer pages by booklet number, with no names. Taking the front page off is not quite enough, because students sometimes write their name or ID inside an answer; how GradeLoop deals with that is in [Names written inside answers](#names-written-inside-answers).

**The solutions and rubrics, before grading.** Grading starts only once every question has an approved rubric with its final answer. The rubric holds the items a grader looks for, each with its points. With a prepared folder, the solutions and rubrics come in with the exam, and the instructor approves them once, before anything is printed ([Help: Bring in your exam](HELP.md#bring-in-your-exam)). A rubric can still be changed on the grading page: every graded answer is then scored again by the new rubric. The solutions and rubrics can be the instructor's own, or be drafted with a chat assistant: one chat assistant solves every question, a different one checks the solutions, and the instructor settles any disagreement and reads every rubric. No student work is given to a chat assistant. An exam made with Author gets its solutions and rubrics on the grading page, by copy and paste with a chat assistant of the instructor's choice, and they are approved there.

**Grading on screen.** A grader checks out one question and sees it as printed at the top, then every student's answer below, by booklet number only, never by name. Clicking a rubric item, or pressing its number key, scores the answer. In the picture, the problem above has been answered by hand on two booklets (invented students), scanned, and read in by Sort and match. Above each handwritten answer is a typed reading of it, mathematics included, as AI assistance shows it: the grader checks it against the handwriting, and grades the handwriting. In this picture the two readings were typed in for illustration, not made by an AI assistance run.

<p align="center"><img src="docs/example_4_grading.png" width="760" alt="The GradeLoop grading page: the handwritten problem at the top, two handwritten answers to part (a) by booklet number, each with a typed reading above it, its score and rubric buttons"></p>

**Reading the picture.** Part (a) asks for the field at point A. The rubric the instructor wrote for it has two items, "Phase difference right: ψ = α + kd cos φ" (1.5 points) and "Field right, with units" (1 point), plus "Nothing worth credit" (0). Under each answer, a **green** button is a rubric item the grader has applied, a **white** one is not, and the score is on the right, next to the booklet number.

**Correct answer:** ψ = α + kd cos φ = 90° + 90° = 180° at A, so the two fields cancel: **E = 0**.

Answer 001 is right: 2.5 of 2.5. Answer 002 takes the phase as α − kd cos φ, gets 0° and so 2 mV/m: 0 of 2.5.

**AI assistance, between Sort and match and Grade.** A frontier model, called by the app with the instructor's own API key, reads every cut-out answer (the typed reading above) and then suggests which rubric items apply. Before any call, the app shows the prompt in full and what will be sent, and the instructor confirms. See [Reading and suggesting with AI](#reading-and-suggesting-with-ai).

**A person decides every score.** AI assistance only suggests rubric items; the grader accepts or changes each suggestion, and grades from the handwriting.

**Assistant graders.** The instructor makes a package for each assistant grader: a zip with the answers to that assistant grader's questions, by booklet number, the approved rubrics and, as the instructor chose under Who grades, the typed reading, the suggested rubric items, both or neither; no names. The instructor puts the package in a folder in the institution's secure storage shared with that assistant grader only, never by email. The assistant grader grades in GradeLoop and puts back one small file of grades, which the instructor adds.

**One folder for each exam.** Everything for an exam, from the exam file to the graded returns, lives in one folder that the instructor chooses once; GradeLoop makes and finds every folder inside it, and every step opens it by itself ([Help: one folder for each exam](HELP.md#one-folder-for-each-exam)). GradeLoop's first screen, the door, asks once for the folder that holds your exams; **Assessments in GradeLoop** then lists them, and each exam's board shows where it stands, step by step, with one Continue to the next step; on every step's page, the **Where am I?** button shows the same list ([Help: Where am I?](HELP.md#navigation)). The step bar also names the exam you are working on: its title and term from the check-in, or, for an exam made before the check-in, the name kept in its assessment folder.

**Return.** When every question is graded, Return makes one graded PDF per student, with the score and comment on every answer and the total on a cover page, and the grades file to import into the gradebook. Names rejoin the grades only here, on the instructor's computer.

## Homework and labs

A homework or a lab goes through the same check-in, the same **Bring in** and the same grading as an exam. No paper, no scans and no booklets: students answer in an app of their own.

**What students can be asked for.** For each part, the instructor chooses how the answer arrives: typed, an image, typed with an image, or written by hand. An image is always graded by people only.

**Publish.** GradeLoop makes the one file every student opens, with the questions and figures and without the solutions or rubrics. The instructor posts that file in the course's learning management system.

**The student's side.** Each student opens the file in the [GradeLoop Student Submission app](https://gradeloop.github.io/GradeLoop-Student-Submission/), a web page, and types answers, adds images, or writes by hand on an answer page and photographs it. The app sends no answer anywhere ([VERIFYING.md, check T](VERIFYING.md)). The app makes one file, whose name ends in `.bsz`, and the student hands that file in through the learning management system.

**Take in student files.** The instructor downloads the submissions and the gradebook export, and chooses both. On the instructor's computer, GradeLoop checks each file, matches it to its student, and lays out the answers by number, with no names. A file GradeLoop cannot be sure of is held, with the reason, for the instructor to decide. GradeLoop 1.6 reads submissions as Canvas names them in its download.

**Then as for an exam:** Check for names, AI assistance if the instructor uses it, Grade and Return. For a homework or a lab, the check for names cannot be switched off while AI assistance is used. To try it with an invented homework, see [demo/DEMO101_homework](demo/DEMO101_homework/README.md).

## Does it work?

On two final exams in December 2026, 294 booklets in all, Sort and match took about 20 minutes of computer time and about 3 minutes of a person's time. It matched every booklet to the same student as a slower route, checked fully by hand, that had taken several hours. Print and Sort and match have been used on engineering exams at UC Davis since Fall 2026. What has been tried of the other steps is in [What is in this release](#what-is-in-this-release).

You can run every test we run: `node tests/run_all.js`, about 25 minutes on a computer with two processor cores ([VERIFYING.md](VERIFYING.md), check H, says what to install). It shows a line as each test file starts and ends. A test file that takes twice its normal time is stopped, and the run fails and names it.

## Try it in 15 minutes

1. **Install:** follow [INSTALL.md](INSTALL.md), click by click for Windows, macOS and Linux. **GradeLoop is a local app: it runs on your computer and uses your browser as its screen; nothing of it is on the web.** A small local server on your computer hands it its pages:
   - **Windows:** Windows PowerShell, already on every Windows computer. Nothing to install, no administrator rights.
   - **Mac:** Python 3. Most Macs do not have it yet: install it once (about 5 minutes, [INSTALL.md](INSTALL.md) shows how), which asks for the Mac's password; on a Mac your campus manages, ask IT.
   - **Linux:** Python 3, already on most Linux computers.
2. **Run the demo exam:** [demo/](demo/) has an invented exam, class list and scans. Its README takes you from Sort and match to returned grades, without printing or scanning anything.
3. **Your own exam:** [HELP.md](HELP.md) says what to bring to each step and where everything is kept. The same help opens from every GradeLoop page.

**You need:** Google Chrome or Microsoft Edge (Firefox and Safari cannot yet read and write folders on your computer); on a Mac or Linux computer, Python 3.8 or later (see above); for your own exams, a sheet-fed document scanner that scans both sides in one pass and writes 300 dpi grayscale PDF (see [SCANNING.md](SCANNING.md): scanning is the slowest step, about an hour for 100 booklets), a handheld QR reader for counting the booklets as they come back (strongly recommended; SCANNING.md says why), and a class list exported from your gradebook (Canvas today).

## Videos

Short narrated videos, with captions (CC). Start with the first two; go further only as far as you need.

**What GradeLoop is**

| Video | For | Length |
|---|---|---|
| [GradeLoop in Three Minutes](https://video.ucdavis.edu/media/GradeLoop+in+Three+Minutes/1_3112yuvh) | Instructors: the whole loop, the busy work GradeLoop takes on, and what happens to student information | 3:08 |
| [An Introduction for Instructors](https://video.ucdavis.edu/media/GradeLoop%3A+An+Introduction+for+Instructors/1_ad9uog07) | Instructors deciding whether GradeLoop fits their course: how it works, step by step, and what you can trust. Follows "GradeLoop in Three Minutes" | 11:59 |

**Using GradeLoop**

| Video | What it shows | Length |
|---|---|---|
| [Preparing an Assignment](https://video.ucdavis.edu/media/GradeLoop%3A+Preparing+an+Assignment/1_i6wx0dca) | A homework or lab, from your material to the file your students open in the GradeLoop Student Submission app | 7:25 |
| [Example: Preparing One Real Exam](https://video.ucdavis.edu/media/GradeLoop%3A+Example%2C+Preparing+One+Real+Exam/1_706znagl) | A real exam, from the instructor's own material to printed booklets | 7:22 |
| [With an AI Helper](https://video.ucdavis.edu/media/GradeLoop%3A+With+an+AI+Helper/1_sbpuchd5) | Writing solutions and rubrics with your own chat assistant, guided by GradeLoop's prompts | 6:07 |
| [Your Own Solutions and Rubrics](https://video.ucdavis.edu/media/GradeLoop%3A+Your+Own+Solutions+and+Rubrics/1_8xfgoqjp) | Bringing in solutions and rubrics you already have, in your own words | 3:41 |
| [For Assistant Graders](https://video.ucdavis.edu/media/GradeLoop%3A+For+Assistant+Graders/1_6d7ys09y) | For the graders an instructor shares the work with: grading on screen, by booklet number | 6:15 |

The videos are narrated by "Anna", a synthetic voice, and were made with the help of AI.

## Student privacy

**Why it matters.** Frontier AI models, such as Gemini, ChatGPT and Claude, can now read handwriting, mathematics included, and can help prepare and grade exams. But graded exams are student records, protected in the United States by FERPA: a student's name, ID and graded work may go only where the institution allows. Sending scanned exams to an AI provider sends student records outside the university.

**How GradeLoop deals with it.** GradeLoop uses frontier models where they help, and is built for student privacy. Names and IDs stay on your computer. The AI provider gets only answers, one at a time, with no name, ID or booklet number, each screened first on your computer for names written inside, unless, for an exam, you switch that off: from a paper exam, the answer cut out of the scanned page; from a homework or lab, the answer's text, or the writing area of its photographed page. Assistant graders see answers by booklet number only. In more detail:

- **Frontier models see the exam, not the students.** The chat assistant that helps prepare the exam is given the exam, its solutions and its rubric, never student work.
- **No online server holds student data.** Scans, class lists and grades stay in folders on the instructor's computer. No file leaves it unless a person sends it.
- **Names are separated from the answers at the first step.** Sort and match reads the front page on the instructor's computer; from then on, answers travel by booklet number only. Assistant graders never see names: each gets a package, a zip of the answers to that assistant grader's questions by booklet number, and sends back one small file of grades. Names rejoin the grades only at Return.
- **The student ID is read from bubbles, not handwriting, with no AI involved.** Anything uncertain is shown to a person, never guessed.
- **When an AI model reads answers** (AI assistance), it sees one answer at a time and the question it answers, with no name and no booklet number, through an AI provider the instructor chooses, which should be one the institution approves for this kind of student work. The instructor sees the prompt and what will be sent, and confirms, before any call.

**Security reports and institutional approval.** GradeLoop is software, provided at no cost, that runs on your computer, not a company or an online service, so no company holds your students' work, and GradeLoop has no vendor security report of its own (such as SOC 2). An institution reviewing GradeLoop can answer its own questionnaires, such as the HECVAT, from the public code and [VERIFYING.md](VERIFYING.md). Whether the AI provider you use may receive student work is your institution's decision. It is good to check whether your institution has a policy on which AI providers may receive student work. Because the assessment folder holds student records, it is advisable to run GradeLoop on a secure computer, managed by your institution's IT where that is offered, with the system, Ollama and your browser kept up to date.

### What GradeLoop never sends

- **The front page, and any page with a name, ID or signature, never goes to an AI provider.** Only answers are sent; from a paper exam, each is cut out, and only from the answer pages ([VERIFYING.md, claims 6 and 13](VERIFYING.md#the-claims)).
- **Matching scans to students happens on your computer, with no AI provider.** Sort and match reads the booklet number and the student ID bubbles itself; the page cannot connect anywhere else ([claim 1](VERIFYING.md#the-claims)).
- **Only answers are sent, one at a time, with no name, ID or booklet number** ([claim 6](VERIFYING.md#the-claims)). From a paper exam, an answer is cut out of the scanned page. From a homework or a lab, a typed answer is sent as text, and an answer written by hand as the writing area of each of its pages, with the work of any other part that shares the page.
- **Each answer is first checked on your computer for a name, student ID or email written inside,** and held back if one is found. The check is on unless you switch it off, and switching it off is recorded ([claim 7](VERIFYING.md#the-claims)). For a homework or a lab the check cannot be switched off (from 1.5), and each typed answer is also compared with the class list on the instructor's computer.
- **GradeLoop itself keeps nothing online.** It has no online server, no account and no cloud storage; student data stays in your assessment folder ([claims 4 and 9](VERIFYING.md#the-claims)).

### Names written inside answers

Taking the front page off is not enough. Students sometimes write their name, student ID or email inside an answer, out of habit or to be sure the page is credited to them, and that answer then identifies the student wherever it goes, including to an AI provider. Removing names from the identity pages alone does not catch this. GradeLoop deals with it in layers, because no single step catches everything:

1. **Do not invite it.** No question asks for a name or ID, and the front page tells students to keep their name, ID and email off every other page.
2. **Keep the pages with names at home.** The front page and the signed instructions page never leave the instructor's computer; answers go on by booklet number only.
3. **A machine looks first, on the instructor's computer (Check for names).** A small AI model running locally (Ollama) looks at every answer before anything is sent, and holds back any that shows a name, a number shaped like a student ID, or an email address. Nothing leaves the computer. It is required before AI assistance sends anything, unless the instructor switches it off, and that choice is recorded. For a homework or a lab the check cannot be switched off (from 1.5), and each typed answer is also compared with the class list on the instructor's computer. Tested on 92 invented answer boxes, 29 with a planted name, ID or email (some hidden in hard ways) and 10 traps such as Maxwell's equations and the speed of light written out: it held every planted answer and none of the others. The test sets, and a script that reruns them with GradeLoop's own check on your computer, are in [tests/check_for_names](tests/check_for_names/).
4. **The instructor confirms before anything leaves, and the app checks what comes back.** Before sending, AI assistance shows the prompt and what each call carries, and the instructor confirms; the instructor may also look through the answers and click out any, which then stays on the computer. The AI is told never to copy a name, ID or email but to mark it [NAME], [ID] or [EMAIL] and flag it. After reading, the app checks every typed reading on the instructor's computer for those marks, email addresses and numbers shaped like a student ID.
5. **A person decides on each flagged answer:** clear a false alarm with one click, or keep the answer away from the AI provider and grade it from the handwriting. A flagged answer is not sent, to read or to suggest, until it is cleared.

For handwriting no check is perfect, which is why the first two layers matter.

**Check it yourself.** [VERIFYING.md](VERIFYING.md) shows where data goes, states each privacy claim, why it holds, answers the questions IT reviewers ask, and says how to check each claim: `python tools/check_privacy.py` reads the source and prints where every page may connect and everything the browser keeps, and the demo exam runs with the network switched off, except AI assistance.

### See it for yourself

| Video | Link |
|---|---|
| Part 1 of 3: no internet connection, AI assistance off (recorded with 1.5.1) | [Watch](https://video.ucdavis.edu/media/GradeLoop+1.5.1%2C+Part+1+of+3%3A+no+internet+connection/1_krhxb506) |
| Part 2 of 3: grading a lab assignment, with no internet connection (recorded with 1.5.1) | [Watch](https://video.ucdavis.edu/media/GradeLoop+1.5.1%2C+Part+2+of+3%3A+grading+a+lab+assignment/1_69yt7ss0) |
| Part 3 of 3: what leaves the computer with AI assistance on (recorded with 1.5.1) | [Watch](https://video.ucdavis.edu/media/GradeLoop+1.5.1%2C+Part+3+of+3%3A+What+leaves+the+computer/1_07xf9kk3) |

All three were recorded with GradeLoop 1.5.1 and invented students. GradeLoop still sends answers only to the AI provider, only during AI assistance, and adds no name or student ID to them. For a paper exam, what is sent has not changed. For homework and labs, two things changed in 1.6: a handwritten answer sends the writing area of each of its pages, and a typed answer is sent as its text with a picture, only for a suggested score. To see it with the current version, follow checks C and D in [VERIFYING.md](VERIFYING.md#how-to-check).

[More on privacy and the design](#privacy-in-detail) is below. This describes the design and is not legal advice: whether a use meets an institution's rules is for that institution to decide.

## What is in this release

GradeLoop 1.6.1, 1 January 2027. What changed, release by release: [CHANGELOG.md](CHANGELOG.md).

| Step | Status |
|---|---|
| Check-in, and the board that shows where each assessment stands | Since 1.2 |
| Bring in: a prepared folder (questions, solutions and rubric) checked, confirmed and approved once | Since 1.3 for an exam; since 1.5 for a homework or a lab. The Author route, for an exam only, is still there |
| Print | In use on exams since Fall 2026 |
| Sort and match, with the hand-off to Gradescope (good practice for the upload: [GRADESCOPE.md](GRADESCOPE.md)) | In use on exams since Fall 2026 |
| Homework and labs: Publish, the GradeLoop Student Submission app, Take in student files | Typed and image answers since 1.5; **answers written by hand since 1.6.** Tested with invented students |
| Check for names: a local model looks for names before anything is sent; needs Ollama | Tested on invented exams and on GradeLoop's own test set (92 handwritten boxes). Typed answers since 1.5; every page of a handwritten homework or lab since 1.6 |
| AI assistance: read, then suggest | Tested against a simulated AI provider, and with the Anthropic API on the demo exam. Two AI providers: the Anthropic API, and Amazon Bedrock in the institution's own AWS account (tested against a simulated Bedrock) |
| Grade and Return | Tried on one exam and on the demo exam. **New in 1.6:** a grading status panel, and an answer not graded yet looks not graded |
| Learning systems (class list in, grades out) | Generic files, and a transformer for Canvas, tested on Canvas sandbox courses with a few students |

With AI assistance's suggestions on, the grading page puts similar answers next to each other (all correct, right idea, no credit, unsure), so a run of alike answers can be graded in a row.


---

## How it works

### Paper that describes itself

Paper exams are hard to process because the work before grading is fiddly: booklets come back in any order, pages are scanned upside down or twice, and each answer has to be found on the right page and tied to the right student. A mistake there reaches a student as a wrong grade.

GradeLoop prints the exam so that each page says what it is:

- **A QR code on every graded page**, naming the exam, the booklet and the page. Feeding order, upside-down pages, rescans and loose sheets stop mattering.
- **A unique number for each booklet.** Every booklet printed is known, so a missing page or booklet is reported, never guessed.
- **A front page made for machine reading:** the student ID as a grid of bubbles, the same digits in boxes, and the name in capitals. Only the bubbles are read; the written digits and name are shown to a person when there is any doubt.
- **Answer boxes at recorded positions,** so each answer is cut from exactly the right place.

### Preparing the exam with a chat assistant

You need not learn GradeLoop's input format. **For a prepared folder,** the prompts are in [prompts/stage1](prompts/stage1/): for the questions (one for an exam, one for an assignment), a figure, the solutions (copied from your PDF, or new ones), a check of the solutions, the rubric, and a last tidy-up. [Help](HELP.md#way-2-with-an-ai-helper) says which to give when, and GradeLoop checks the finished folder.

**On the Author route,** Author hands you one prompt for every exam. Paste it into the chat assistant you already use, in its ordinary chat window: no API and no key, and a free version is often enough (we tested Gemini, ChatGPT, Microsoft 365 Copilot and a small model run on a laptop), attach your exam, and paste the reply back. Author checks the reply, repairs small slips, and lists anything it cannot fix in words you can send back to the chat. Figures are cut from your exam exactly as printed, never redrawn. Read every page before you approve: no check replaces reading the wording. The prompt and five worked examples, four from real exams and one from a handwritten draft, are in [examples/](examples/).

**Or lay out the pages yourself.** Write the exam in LaTeX or Word from a template in [templates/](templates/), with each answer area a drawn box, and give GradeLoop Print the PDF; Print checks it page by page against a short list of rules (page size, free margins for the QR code, boxes) and goes on from there. No chat assistant is needed on this route.

### Privacy in detail

GradeLoop keeps AI models in three kinds, by what each may see:

| Kind | Where it runs | What it may see | Used for |
|---|---|---|---|
| **A. LLM chat assistant** (ChatGPT, Gemini, Copilot, Claude or another) | Anywhere, the instructor's choice: the ordinary chat window, no API and no key; a free version is often enough | The exam only, never student work | Preparing the questions; helping draft each question's worked solution and rubric, which the instructor checks and approves |
| **B. Local model** | On the instructor's computer only | Student work, which never leaves that computer | Flagging names written inside answers before anything is sent (on by default; the instructor can switch the check off (not for a homework or lab), but should keep the check on whenever AI assistance is used) |
| **C. Frontier model, through an AI provider** | Online, by API calls from the app (no chat window): a frontier model (for example Claude), through an AI provider the institution should approve for this kind of student work; what is kept is set by the AI provider's terms and the institution's agreement | One answer at a time and the question it answers; no name, no booklet number; only after the instructor has seen the prompt and confirmed | Reading handwriting (OCR), then suggesting rubric items (see [Reading and suggesting with AI](#reading-and-suggesting-with-ai)) |

Names written inside answers are dealt with in five layers; see [Names written inside answers](#names-written-inside-answers).

### Reading and suggesting with AI

Handwritten answers in engineering and science are hard to read by machine: equations, subscripts, arrows, crossed-out working and small sketches. In our tests, only frontier models, the most capable AI models, read them reliably, so AI assistance uses one (kind C above), reached through an AI provider the institution should approve for this kind of student work. GradeLoop offers two: the Anthropic API, and Amazon Bedrock in the institution's own AWS account. Both are set up for Anthropic's Claude. Other frontier models can be expected to work well too; using one today needs a change to the code, and an option to choose another model is planned. The app reaches the model by **API calls**, one call per answer for each step, not through a chat window: no person pastes student work into a chat, and every call is made the same way, with the same prompt. **You provide the API key** (an Anthropic API key, or a Bedrock API key): GradeLoop comes with none. The key you paste is kept in the browser's memory only while GradeLoop is open, on every page and tab; it is forgotten about 15 seconds after the last GradeLoop tab closes, or at once when you press Forget the key, and it is never written to a file. It is never kept in the browser's storage either, and it is sent only to the AI provider you chose.

The AI works in **two separate steps**, each with its own prompt:

1. **Read.** The model transcribes each cut-out handwritten answer exactly as written, mathematics in LaTeX, without correcting the student and without seeing the rubric. A typed answer of an assignment is not read: its text is already here. This is the typed reading shown above each answer on the grading page. It can run as soon as the answers are cut out.
2. **Suggest.** The model compares the reading, or a typed answer's own text, and the answer itself, with the instructor's approved rubric and says, for each item, met, not met or partly met. Each answer is sent twice; where the two replies disagree, or an item is only partly met, the answer is marked Unsure and gets no suggestion. The grader accepts or changes each suggestion; the score is always the grader's, worked out from the rubric.

**Why two steps:** the grader can check the reading against the handwriting on its own, before any judgment is involved; a reading error is not hidden inside a grade; and when the instructor changes the rubric, only the second step runs again, not the reading.

**The prompts are published:** [prompts/read.md](prompts/read.md) and [prompts/suggest.md](prompts/suggest.md), with [prompts/read_pages.md](prompts/read_pages.md) and [prompts/suggest_pages.md](prompts/suggest_pages.md) for a homework or a lab written by hand, and, for the instructor's own chat assistant, [prompts/solve.md](prompts/solve.md), [prompts/rubric_draft.md](prompts/rubric_draft.md) and, for the whole exam at once, [prompts/solve_all.md](prompts/solve_all.md) and [prompts/rubric_draft_all.md](prompts/rubric_draft_all.md), so that anyone can read exactly what the model is asked to do. Before any API call is made, the app shows the prompt in full, with what each call adds to it and how many calls there will be, and the instructor confirms. Every call is written to a log in the grading folder (`ai\log`): the text sent, a fingerprint (SHA-256) of each image, the model, and the reply.

### Learning systems: Canvas and others

GradeLoop does not depend on any learning management system (LMS), the course site where students and grades live. It reads one generic class list, `classlist\classlist.csv` (columns `student_id`, `name` and, optionally, `section`), and writes one generic grades file, `return\grades.csv` (each student's `status`, `graded`, `partial` or `no_exam`, a score for every question, and the total). A **transformer**, a small Python program in [transformers/](transformers/), converts between those files and one LMS. It runs inside GradeLoop's pages, in the browser's own Python, with nothing to install and nothing sent anywhere, and also from a command line.

GradeLoop ships one, [transformers/canvas.py](transformers/canvas.py), for Canvas, tested on UC Davis Canvas sandbox courses. It writes only fully graded students, because a blank cell in a Canvas import erases the grade already there. Writing one for another LMS is described in [transformers/TRANSFORMERS.md](transformers/TRANSFORMERS.md); sharing it with the project is welcome.

### Equipment we use

Named for information only, not as an endorsement; anything that does the same job will do. How we count, cut and scan, and how long it takes: [SCANNING.md](SCANNING.md).

| Job | What we use | What else works |
|---|---|---|
| Counting booklets as they come back | A Zebra DS2208 handheld 2D barcode reader | Any QR reader that types what it reads |
| Cutting off the stapled strip | A guillotine stack cutter | Any cutter that cuts a packet of booklets cleanly |
| Scanning | A Ricoh fi-8170 sheet-fed scanner, 300 dpi grayscale PDF | Any sheet-fed document scanner that scans both sides in one pass and writes 300 dpi grayscale PDF; not a copier that turns each sheet over |
| Class list and grades | Canvas: its gradebook export and import, through `transformers/canvas.py` | Any learning system, with a transformer for it (see [Learning systems](#learning-systems-canvas-and-others)) |
| Grading, for some courses | Gradescope | GradeLoop's own grading, or any service that takes one PDF per student |

## Support, license and credits

**GradeLoop is provided as is, without support or warranty.** Fixes and suggestions are welcome and will be considered as time allows. The instructor who runs GradeLoop is responsible for the student records it handles, and for the terms of any AI provider used with student work. **Security reports:** privately through GitHub, as [SECURITY.md](SECURITY.md) describes; reports are answered even though support is not offered.

MIT License. Copyright © 2026 The Regents of the University of California, Davis. See [LICENSE](LICENSE). The outside libraries GradeLoop's pages run on are downloaded from their own projects at first start and keep their own licenses; see [THIRD_PARTY_NOTICES.md](THIRD_PARTY_NOTICES.md).

Created by André Knoesen and Basheer Ammar, Department of Electrical and Computer Engineering, University of California, Davis, with the instructors, teaching assistants and students of the Fall 2026 courses who used GradeLoop.
