<p><img src="docs/logo.svg" alt="GradeLoop" width="64"></p>

# GradeLoop Help

**[Help for instructors](#what-gradeloop-is)** · **[Help for assistant graders](#for-assistant-graders)**

## What GradeLoop is

GradeLoop takes work your students write on paper, an exam, homework or a lab assignment, from the questions you wrote to the graded work your students get back. (This Help says "exam" for all three.)

GradeLoop has no server or cloud storage of GradeLoop's own: your students' scans, answers and grades are files in the exam folder on the instructor's computer, and GradeLoop puts no copy anywhere else. If you choose to grade in Gradescope, you upload the exams, with names, to Gradescope yourself; GradeLoop only makes the files.

Nothing of GradeLoop is on the web: no website, no online server, no account. GradeLoop is a local app that runs on your own computer. GradeLoop's pages appear in your web browser, but using the browser does not mean using the internet: the pages come from a small local server on your own computer (`127.0.0.1`, reachable from nothing else), not from the web.

GradeLoop **never** sends a student's name, ID, booklet number, whole page or grade anywhere. Students' names, IDs and work stay on the instructor's computer, with one exception, AI assistance, below. Assistant graders see answers by booklet number only.

Before you use any grading service, ask three questions: where are your students' scans stored, which AI companies see their work, and does a name a student writes inside an answer reach those companies? When you grade in GradeLoop, the answers are: the scans stay on your computer; only the one AI provider you choose sees cut-out answers; and no, with Check for names on, every answer is screened for names first.

GradeLoop reaches the internet only twice:

1. **In AI assistance, the one exception for student work.** AI assistance sends cut-out answers to the AI provider, one at a time, with no name, ID or booklet number. With Check for names on, every answer is first screened on the instructor's computer for names written inside.
2. **Only when you install or update GradeLoop,** at the first start, to download the libraries GradeLoop's pages run on (about 40 MB). Every later start downloads nothing.

**Who this Help is for.** This Help is written for **the instructor**: the person who runs the exam in GradeLoop, holds the exam folder, signs the check-in and decides every score. In this Help, "you" means the instructor. The instructor may share the grading with **assistant graders**, such as teaching assistants or readers. An assistant grader needs only one section: **For assistant graders**, near the end.

| | The instructor | An assistant grader |
|---|---|---|
| **Has** | The exam folder, with every student record: scans, class list, names, grades | Only a package: the answers to the questions assigned, by booklet number, with no names |
| **Does** | Every step in GradeLoop, and decides every score | Grades the questions assigned, and sends back the hand-back file |
| **Is responsible for** | Keeping the exam folder only where the institution allows student records; one copy of the class list; sending each assistant grader only their package; deleting the full scans and, in time, the exam folder | Keeping the package to themselves, and deleting the package once the hand-back file is sent |

## How GradeLoop works

You prepare your exam folder before GradeLoop. In GradeLoop there are eight basic steps, which may look like a lot. You will not get lost in them. From the check-in to Return, GradeLoop takes you through every step in turn, one page per step, and at each asks you only for what that step needs, including what you do yourself on exam day. The loop at the top of every page and **Where am I?** always show what is done and what comes next (see Navigation).

The steps in GradeLoop, in order:

1. Check-in
2. Typeset: bring in your exam, approve the solutions and rubrics, choose who grades, make the print file
3. Exam day and scanning
4. Sort and match
5. Check for names
6. AI assistance
7. Grade
8. Return

## Starting GradeLoop

Double-click the starter in the GradeLoop folder: `start_GradeLoop.cmd` on Windows, `start_GradeLoop.command` on macOS (on Linux, `sh start_GradeLoop.sh` in a terminal). A window opens, and your browser opens GradeLoop's first screen. Leave that window open: closing the window stops GradeLoop.

- **Use Google Chrome or Microsoft Edge.** Only those two can read and write your exam folders. If GradeLoop opened in another browser, paste `http://127.0.0.1:8765/` into Chrome or Edge.
- **Keep your exam folders outside the GradeLoop folder,** for example in `Documents\GradeLoop exams`, so that a newer GradeLoop never touches them.
- **For Check for names: install Ollama and the model,** once: Ollama from `https://ollama.com/download`, then `ollama pull qwen2.5vl:7b` (about 6 GB). You need Ollama and the model before any answer goes to AI assistance, not to print an exam. `INSTALL.md`, part 4, sets out every click.

## Navigation

GradeLoop is many steps over several weeks. Three things on every page tell you where you are, so you never need to remember.

**The loop.** At the top of every step's page, the loop shows all the steps as one circuit: done steps ticked, **You are here** under the current step, and the color of the line between steps telling you what the data holds there (purple: names present, on this computer only; light blue: booklet numbers only, what the AI provider and assistant graders see; gray: no student work yet).

**Where am I?** A panel docked on the right of every page with an exam open, open from the start. At its top: the small loop, with the page you are on marked, and the button for the next thing to do. Below: every step for this exam, what is done, and what comes later. The step you are on shows that step's progress, one line per question (on Check for names, for example, "10 of 49 answers checked"). Every line links to the page where that thing is done. The **×** folds the panel to a slim tab at the right edge; the tab opens the panel again, and GradeLoop remembers the choice on every page. On a narrow window, under 1280 pixels wide, the panel starts folded and, when opened, lies over the page. The button at the top is red when the next step is on another page, and opens that page; otherwise the button names what this page still needs and brings it into view. Under the button, **Your exams** and **This exam's board** go back to the list and to the board. The list is worked out from the files in the exam folder, so the list is always as current as the folder.

**Help.** The **Help** link in the header of every page opens this page at the step you are on.

### Your exams and the board

**The folder for your exams.** GradeLoop's first screen asks for one folder that will hold all your exams, for example `Documents\GradeLoop exams`. Press **Yes: open it** to choose an existing folder, or **No: help me make one** to make a new one. The browser then asks to let GradeLoop see the folder: press **Allow**. To use another folder later, press **Change** on Your exams, or **Yes: open a different folder** on GradeLoop's first screen.

**Your exams** lists every exam in that folder, with the step each exam is at, and an **Open** button for each. **A new exam** starts the check-in.

**The board** shows one exam's loop, what is done and **You are here**. **Continue** opens the next step's page on that exam. **Your exams**, at the bottom of the board, goes back to the list.

### Coming back to an exam

Start GradeLoop the same way, open **Your exams** and press **Open** on the exam. Each step reads what is already in the exam folder: nothing done is lost, and nothing is asked twice. Chrome may ask once more for permission to see the folder: press **Allow**.

### What each page holds

Under the loop, every page says in plain words what the page holds: **This page holds names** (Sort and match, Name kept exams, Return), **This page may hold names** (Check for names: the answers are by booklet number, but a student may have written a name inside one), **No names on this page** (AI assistance and Grade, unless an answer held for a possible name is shown: then **This page may hold names**), or **No student work** (the check-in, Typeset). **Where am I?** tags each step the same way.

## Prepare your exam folder

**What GradeLoop needs.** One folder holding your exam file, a figure image for each figure, the solutions file and the rubric file, all written to GradeLoop's specification, `GRADELOOP_INPUT_SPEC_v0.7.md` (in `prompts\stage1`, with GradeLoop). When you bring the folder in, GradeLoop checks every file against GradeLoop's specification and lists anything that does not meet the specification.

**What GradeLoop does not do.** GradeLoop does not write your questions, your solutions or your rubrics. GradeLoop lays out, prints, scans in and grades the exam you wrote.

**You stay in charge.** A chat assistant only prepares the files. You read every question, solution and rubric, change anything you wish, and nothing is used until you approve the final version in GradeLoop. The full route, with what to attach to each chat, is in **Preparing an exam for GradeLoop** (`prompts\stage1`).

### The exam file

1. **Write your questions first, yourself,** in whatever way you already do: by hand, in Word, in LaTeX, as a PDF. The questions are yours; a chat assistant never writes them.
2. **Then put your exam in GradeLoop's form.** Give **the exam prompt** (`GRADELOOP_PROMPT_A_EXAM`) and your exam as a PDF to a chat assistant, which copies your questions word for word into the exam file, to GradeLoop's specification. A figure that is handwritten, faint or marked up can be redrawn with **the figure prompt** (`GRADELOOP_PROMPT_B_FIGURE`).

### The solutions file and the rubric file

Start from what you have:

1. **Solutions already in your exam PDF.** **The solutions-from-PDF prompt** (`GRADELOOP_PROMPT_C_SOLUTIONS_FROM_PDF`) copies the solutions into the solutions file.
2. **Writing solutions and rubrics from scratch, with a chat assistant.** In two steps, in this order: first the solutions, then the rubrics, since each rubric is drafted from the checked solutions.
   1. **First, the solutions file.** Give **the solve prompt** (`GRADELOOP_PROMPT_D_SOLUTIONS`) and your exam file to one chat assistant, which solves every question. Then give **the check prompt** (`GRADELOOP_PROMPT_F_CHECK`) and those solutions to a different chat assistant, which checks every solution. You settle any disagreement.
   2. **Then, the rubric file.** Once every solution is settled, give **the rubric prompt** (`GRADELOOP_PROMPT_E_RUBRIC`) and the checked solutions to a chat assistant, which drafts a rubric for each question. You read every rubric.

Writing the solutions and rubrics before the exam is given finds a wrong or unclear question while the question can still be fixed, and sets each rubric before any student answer is seen.

### Reference material

A table or a formula sheet goes under "Reference material" at the end of the exam file and prints after the questions. A formula sheet you already have as a PDF is named there as `[REFERENCE SHEET: <file>.pdf]` and prints page for page after the exam pages; one such PDF per exam.

### A last check of the folder

Give **the tidy prompt** (`GRADELOOP_PROMPT_G_TIDY`) and the finished folder's files to the second chat assistant, which removes leftovers from the chats and checks that the exam file, the figures, the solutions file and the rubric file agree: the same labels, points that add up, every figure present, the same final answers. Anything the tidy prompt questions is listed for you to decide.

## Check-in

Once you have chosen the folder for your exams on GradeLoop's first screen, you will see **Your exams**: a list of all your exams, with a button **A new exam** at the top (see Navigation).

Press **A new exam** to start the check-in: a few short pages about the exam, ending with an agreement you sign.

Each page shows in red what is still missing. Four points the pages do not make obvious:

- **Chat assistants:** AI help with solutions and rubrics needs **two different** ones, one to solve and one to check.
- **Exam folder:** give the exam folder a short name, for example `DEMO101_final`.
- **Prepared folder:** for a homework or lab, you choose it here, and GradeLoop reads the course, term, title and due date from it. For an exam, you choose it later, at **Bring in your exam**.
- **Who solved the solutions, and who drafted the rubric:** asked once, for a prepared folder. The approval screen shows your answers, and the exam's record keeps them.
- **AI provider:** under the AI provider you choose, the check-in says in one line what that AI provider keeps (see **Choosing an AI provider**).

**The agreement:** read every line before signing.

## GradeLoop's four student privacy protections

Four protections keep students' names and work safe. All are on by default; you set them on the check-in's **Student privacy** page. GradeLoop carries out the first two. The other two are your commitments, which GradeLoop reminds you of.

| Protection | Who | What happens |
|---|---|---|
| Check the questions | GradeLoop | Every question is checked for wording that asks for personal information: at Bring in for a prepared folder, before printing for an exam made in Author. Always on for a homework or lab |
| Look for names in answers | GradeLoop | Before anything goes to an AI provider, every answer is checked on your computer for a name, ID or email. Always on for a homework or lab that uses AI assistance. With AI off, nothing goes to an AI provider and this check is not made |
| One copy of the class list | You | The class list lives in the exam folder only; you delete every other copy |
| Keep full scans safe for grade challenges | You | The full scans stay in the exam folder; at Return, GradeLoop reminds you to delete them |

**Level** reads **Maximum** with all four on. You may switch one off: Level then reads **Custom**, and the change is recorded.

## Security reports and institutional approval

GradeLoop is software, provided at no cost, that runs on your computer. GradeLoop is not a company or an online service: no company receives, stores or can see your students' work, so GradeLoop has no vendor security report of GradeLoop's own (such as SOC 2). An institution reviewing GradeLoop can answer the institution's own questionnaires, such as the HECVAT, from the public code and [VERIFYING.md](VERIFYING.md).

**Whether your institution has reviewed GradeLoop, and whether the AI provider you use may receive student work, is your institution's decision, not GradeLoop's.** It is good to check whether your institution has a policy on which AI providers may receive student work.

Because the exam folder holds student records, it is advisable to run GradeLoop on a secure computer, managed by your institution's IT where that is offered, with the system, Ollama and your browser kept up to date.

The check-in shows these points above the signature, under **Before you sign**.

## Typeset

Typeset turns your prepared folder into the booklets students write in: one booklet per student, each page with a QR code, and an answer box for every answer. You wrote the exam; this step lays the exam out and prints the booklets. Two pages: **Bring in your exam**, then **Print**.

### Bring in your exam

Press **Choose your prepared folder** and pick the folder, not a file in the folder. GradeLoop copies the folder into the exam folder, never changes your own folder, and checks the copy. If anything stops the exam, each problem is a sentence you can paste to the chat assistant that made the files.

GradeLoop's rules read the questions once, here. A question that asks for a name, partner, student ID, email, phone number, address or date of birth stops the folder. The rules can miss indirect wording. If a chat assistant prepared the folder by the fast route, its pre-check read the questions too; in every case, read them yourself.

**The answer units:** one row per answer box. To keep a box away from AI assistance, untick the **AI** box in that row. That box is then graded by people only. Press **These are right: continue**.

**Approve the solutions and rubrics** once, for the whole exam. GradeLoop records your name and the time.

**Who grades.** Right after the approval, choose who grades each question: **Me**, or **Assistant grader** and a name. When anyone else grades, also choose what assistant graders see of the AI's work: the typed reading and the suggested rubric items, the typed reading only, the suggested rubric items only, or neither. You are chosen for every question; change only the ones someone else grades. What assistant graders see is not chosen for you. Press **Save who grades**; GradeLoop records your choice with your name and the time.

You can come back to **Who grades** and change your answers at any time, also after the print file is made: **Change who grades**, on Grade, brings you here.

**Save your exam's zip** is optional: the zip holds your exam and GradeLoop's records about the exam, and nothing about any student.

### Print

**Check the questions** (an exam made in Author, when that protection is on): GradeLoop's rules flag any question that asks for personal information. Press **Copy the prompt**, give the prompt to a chat assistant, paste the chat assistant's whole reply back, then decide each flagged question and press **Sign off and save**.

**The proof** shows booklet 1 as booklet 1 will print. Read every page, then press **Approve and make the print file**.

**Send** `print\print_<code>_LEGAL.pdf` to print, **double-sided, flipped on the long edge, on Legal paper**. **Never send** `boxmap_<code>_NOT_FOR_STUDENTS.pdf`: the box map is for you and your assistant graders.

Once the print file is made, the exam is frozen. Only a question's rubric can still change, in Grade.

## Exam day and scanning

Exam day is yours: print the booklets, give the exam, scan the booklets.

Scan every booklet at 300 dpi grayscale (`SCANNING.md` says how, and how long to allow). Put the scanner's PDFs in the exam folder's `scans` folder.

Put the class list in the exam folder's `classlist` folder: the gradebook export from your learning system works unchanged (for Canvas: Grades, Export, Export Entire Gradebook). Then delete every other copy of the class list.

## Sort and match

Sort and match puts every scanned page back in the right booklet and matches each booklet to the right student, by the student ID bubbled on the front page.

Press **Make the class list** (Canvas is already chosen), then **Start**. Reading takes a few minutes.

A booklet Sort and match cannot match is shown with the booklet's front page and the closest students. For each one, choose **Confirm** (that student), **For the instructor: student not known**, **Void** (blank or spoiled) or **Not on the class list**. Nothing is written until **Confirm these calls and write**.

Then choose where you grade: **In GradeLoop**, then **Make the grading folder**; or **In Gradescope**, which makes one PDF per student for you to upload.

### Name kept exams

An exam kept for the instructor is graded with the others, but not returned until you name the student here: compare the exam's front page with the closest students, pick one and confirm.

## Check for names

Check for names looks at every answer, on the instructor's computer, for a name, a student ID or an email address a student wrote, and holds any answer where one is found, so that nothing like that is ever sent to the AI provider. Check for names uses a small AI model on that computer (Ollama); nothing leaves the computer.

**Typed answers of a homework or lab** get two more checks, also on your computer. Each is compared with your class list, and each is searched for labels such as "Partner:" or "Student ID". An answer that matches is held for you to look at. For a homework or lab the check cannot be switched off, and it needs the class list: without one, no typed answer is sent.

**Expect some false alarms in programming work.** An answer that mentions an email address, or a line that starts with "Name", is held. Press **Clear: a false alarm** and it is sent as usual.

Check for names opens on the **blank answer boxes** found. Blank boxes are neither checked nor sent. Press **Look them over** or **Go ahead without looking**; either starts the check, and your choice is recorded with your name and the time.

The check runs unattended, with an estimate from the real count: about a second an answer with an NVIDIA graphics card of 16 GB or more, about 40 seconds on a laptop without one. Leave the page open; **Stop after this answer** keeps what is done.

**Answers held back** are listed at the end. Look at each one on Grade, then press **Keep it out** or **Clear: a false alarm**. Until you decide, nothing about that answer is sent.

**Check for names rarely finds a name.** The check's value is the record that every answer sent was checked, which you can show your institution. Tested in December 2026 on invented handwritten exams with planted names, IDs and emails, including hard cases, the check held every planted item and flagged none of the traps; no check of handwriting is perfect.

**What Check for names needs:** Ollama and the model (see Starting GradeLoop).

## Choosing an AI provider

AI assistance uses Claude, an AI model made by Anthropic. GradeLoop reaches Claude through one of two **AI providers**: Amazon Bedrock or Anthropic's own API. Either way the model is the same Claude, but not the Claude chat app you may know: GradeLoop uses a key, under the AI provider's business terms, and the AI provider decides what is kept.

You pick the AI provider in the check-in, under **AI provider**. The main difference between the two is how long the AI provider may keep what is sent: Amazon Bedrock, set up to keep nothing, keeps nothing; the Anthropic API, as GradeLoop calls the API, keeps what is sent for up to 30 days, and longer in some cases.

**Zero retention** means the AI provider holds an answer only while the model works on the request, and once the reply is returned writes nothing of the request or the reply to storage. There is no period after use. Each AI provider names narrow exceptions: Amazon Bedrock, content Amazon's automated systems flag as child sexual abuse material; Anthropic, what is needed to comply with the law or combat misuse. See [Anthropic's API and data retention page](https://platform.claude.com/docs/en/build-with-claude/api-and-data-retention) (checked 23 December 2026) and Amazon's page, below.

Whichever you choose, AI assistance sends answers with no names: one cut-out answer at a time, with the answer's question, the prompt and, to suggest rubric items, the typed reading and the rubric. Nothing is sent until you have seen the request in full.

- **Amazon Bedrock** is Amazon's service for AI models from many companies, run inside an AWS account; that account pays for each call. GradeLoop uses Bedrock for Anthropic's Claude models. Bedrock has three advantages and one cost:
  - **Bedrock keeps nothing.** With the account's data retention set to none, AWS writes nothing of the request or the reply to storage, and Anthropic never receives either: see [Amazon Bedrock data retention](https://docs.aws.amazon.com/bedrock/latest/userguide/data-retention.html) (checked 23 December 2026). The work stays in the US Region you choose. On Bedrock, Amazon's setting is what counts: an agreement with Anthropic, such as zero retention, covers only Anthropic's own API, not Claude reached through Bedrock. A few of Anthropic's newest models need retention on; with retention set to none, Bedrock refuses them, so nothing is kept.
  - **One account can serve a whole department or unit.** The account is set up once, under your institution's agreement with AWS, with one bill. Each instructor gets a key from whoever runs the account, and needs no account of their own.
  - **Other companies' models are there too.** Which models the account can use, and the account's no-retention setting, are set by whoever runs the account, for every model in the account. GradeLoop calls only Claude models on Bedrock today: GradeLoop's requests are in the form Claude models take, and GradeLoop's prompts were tested only on Claude.
  - **Bedrock's cost is setup.** Someone with access to the AWS account sets the account up once (see **Setting up Amazon Bedrock**, under Reference). Setup: [Amazon Bedrock API keys](https://docs.aws.amazon.com/bedrock/latest/userguide/api-keys.html) (checked 23 December 2026). Pricing: [Amazon Bedrock pricing](https://aws.amazon.com/bedrock/pricing/) (checked 23 December 2026).
- **The Anthropic API** is Anthropic's own route to Claude models, and the quicker to start: you need only an API key from your own Anthropic account, and that account pays for each call. Anthropic deletes inputs and outputs within 30 days, and keeps them longer in some cases, such as to enforce Anthropic's usage policy: see [Anthropic's retention page](https://privacy.claude.com/en/articles/7996866) (checked 23 December 2026). Zero retention is not available on an ordinary account: Anthropic grants zero retention only to approved organizations, by agreement with Anthropic's account team. **Zero retention cannot be used with GradeLoop:** GradeLoop calls the Anthropic API from your browser, and Anthropic refuses browser requests from an organization with a zero-retention agreement ([Anthropic's API and data retention page](https://platform.claude.com/docs/en/build-with-claude/api-and-data-retention), checked 23 December 2026). So with GradeLoop, the Anthropic API keeps what is sent for up to 30 days, and longer in the cases Anthropic's page names. Setup: [Anthropic's getting-started page](https://platform.claude.com/docs/en/get-started) (checked 23 December 2026). Pricing: [Anthropic's price page](https://platform.claude.com/docs/en/about-claude/pricing) (checked 23 December 2026).

**The setting is yours to make.** The check-in says, under the AI provider you choose, what that AI provider keeps. Whether that suits your students' work is your decision and your institution's. GradeLoop cannot see an AI provider's settings, and asks nothing about them.

**What AI assistance costs.** For example, a course with three exams of 10 questions each costs about 1.50 to 2.40 dollars per student for the term, for reading and suggesting together, with Claude Opus 4.8 at December 2026 prices. This is an estimate, to be replaced by a measured figure. A smaller model costs less. After each run, AI assistance shows what the run cost, at the price GradeLoop carries and the date that price was checked. Prices change, so trust the providers' own pages.

**Other AI providers.** GradeLoop connects to these two AI providers because AI assistance was built and tested with them; GradeLoop does not favor either. The AI assistance page's security policy lists only these two, and the browser refuses any other (`VERIFYING.md`, claim 1). More AI providers will be added, each once tested in the same way.

## AI assistance

This is the step GradeLoop is built around. AI assistance does two things for you: AI assistance **reads** every answer into typed text, and **suggests** which rubric items each answer earns. In Grade you then check and decide, rather than read every page from scratch. You or your assistant graders still decide every score. You can skip the step and grade everything by hand.

AI assistance sends cut-out answers, with no names, to the AI provider you chose: first to read the handwriting (**Read**), then to suggest rubric items (**Suggest**).

**The key.** Type the model ID and paste your API key. The key stays in the browser's memory while GradeLoop is open, and is forgotten when you close GradeLoop or press **Forget the key**, under **Details**. **Test the connection**, also there, sends one line of text, no student work.

**Read.** Tick the questions and press **Read the handwriting (OCR) of the ticked questions**. Before anything is sent, the page shows the prompt in full (`prompts\read.md`), what each call carries and how many calls are made. A typed answer of an assignment uses `prompts\read_typed.md`, which says the text is typed. Open **Look at the answers before they are sent**, and click any answer you want kept on this computer. Then tick the confirmation and press **Send**.

**Names in a reading.** The AI model writes [NAME], [ID] or [EMAIL] instead of copying one. GradeLoop then checks every reading on the instructor's computer for those marks, email addresses and ID-shaped numbers, and holds any reading where one is found, as Check for names does.

**Suggest.** Tick the questions and press **Suggest rubric items (AI assistance) for the ticked questions** (`prompts\suggest.md`). Each answer is sent twice; where the two replies disagree, the answer is marked **Unsure**, with no suggestion. If you change a rubric later, suggest again.

**People only.** An answer box marked people only is never sent, to read or to suggest.

## Grade

Grade is where every answer gets a score, from the approved rubrics, by the instructor or by assistant graders the instructor names.

**Who grades what** was chosen at Typeset, under **Who grades**. On **Rubrics and who grades what**, the table shows each question's grader and status, and the red box says what to do next; the red box turns green when every question is graded. To change who grades, press **Change who grades**.

**Assistant graders** never get the exam folder. For each one, press **Make <name>'s package** in that assistant grader's row: a zip in the `handoff` folder with that assistant grader's answers by booklet number, the approved rubrics and the AI's work the instructor chose; no names. **Where packages go.** A package holds students' answers, so a package does not go by email. In your institution's secure storage (such as Box), keep one folder for the exam, and inside that folder one folder for each assistant grader, shared by name with that assistant grader only. Put each package in that assistant grader's folder; the assistant grader puts the hand-back file back in the same folder. GradeLoop does not check where a package goes.

If the answers were not checked for names, a student may have written a name in an answer; the package says so when it opens.

**Each assistant grader** installs GradeLoop, grades from the package and sends back a hand-back file. Each package holds `START_HERE.txt`, the assistant grader's guide to every step, from installing GradeLoop to the hand-back file. Add each hand-back file with **Add a hand-back file**.

**What assistant graders see of the AI's work** is the instructor's choice, made at Typeset under **Who grades**: the typed reading and the suggested rubric items, the typed reading only, the suggested rubric items only, or neither. The choice is stated in each package and in the record of use. The instructor always sees both.

**The instructor's own questions.** Press **Go to grading**, check out a question, grade every answer and hand the question back. Keys 1 to 9 apply the rubric's items; with suggestions on, **A** accepts the AI's suggestion.

**How each score was decided** is recorded: by hand, a suggestion accepted for one answer, or suggestions accepted for all at once, and whether the AI suggested otherwise. The accept-all button says how many answers the button fills, and never touches an answer marked **graded by you**.

**Answers held for a possible name** go neither to the AI provider nor to an assistant grader; the instructor grades them.

**Changing a rubric.** The instructor's **Change the rubric** scores every graded answer again by the new rubric; nobody grades again. A package already sent keeps the old rubric: make the package again if the assistant grader has not started.

**Every grade is recorded** in the exam folder, `grading\results`, with who gave the grade, when, and how the grade was decided; a changed grade is added, never overwritten. An assistant grader's grades carry the assistant grader's name, and reach the exam folder only when the instructor adds the hand-back file.

**The same exam given before:** **Copy the rubrics from another exam folder…** brings matching rubrics in as drafts, to check and approve.

## For assistant graders

This section is all you need to know to grade with GradeLoop.

**What you get.** The instructor puts a zip file, the package, in a folder shared with you by name in the institution's secure storage (such as Box). The package holds the answers to the questions you grade, each a cut-out image from a student's exam, by booklet number, with no student names. The package also holds the approved rubric for each question: a list of items, each worth some points, that an answer earns or does not. If the instructor chose, the package also holds the AI's typed reading of each answer and the rubric items the AI suggests. The AI only suggests: you decide every score.

### Grade

1. **Download the package** from the shared folder and **unzip the package** into a new, empty folder.
2. **Open the grading page:** in Google Chrome or Microsoft Edge, go to `http://127.0.0.1:8765/GradeLoop_grade.html`.
3. **Choose the unzipped folder** when the page asks for one, and press **Allow** when the browser asks. Your name comes from the package and goes with every grade you give.
4. **Check out a question.** The page lists your questions; press **Check out** beside one.
5. **Grade each answer.** Each answer is shown in the student's own handwriting, with the rubric's items as numbered buttons below. Press an item the answer earns; press again to take the item off. The score is worked out from the items. Click an answer twice to see the answer full size.
   - **If the AI's suggestion is shown,** the items the AI suggests have an outline. Press **A** to accept them, or press items yourself.
   - **Keyboard, if you prefer:** keys **1** to **9** press items 1 to 9; **Enter** moves to the next answer; **←** and **→** move back and forward.
   - Every grade is saved as you go.
6. **Hand the question back:** when every answer has a score, press **Done: hand this question back**. Then check out the next question.
7. **Make your hand-back file:** when all your questions are done, press **Make my hand-back file**, below the list, and put that file in the shared folder the package came from. The file holds only your grades.

### Afterwards

Keep the package to yourself: never email the package or the hand-back file. Delete the downloaded package and the unzipped folder from your computer once the instructor has your hand-back file. If a rubric changes, the instructor puts a new package in your folder.

## Return

Return prepares two separate submissions to your learning system, both from the exam folder's `return` folder: **the grades**, imported in one step, and **each student's graded exam**, attached to that student's record.

**Answers not yet graded.** If any answer is not graded, Return stops. **Go back and grade** is the usual choice; **Make them anyway** is a deliberate step, recorded with your name and the time.

### Submission 1: the grades

Return writes the grades in GradeLoop's standard form, `return\grades.csv`, for every learning system: one row for every student on the class list.

| Column | What the column holds |
|---|---|
| `student_id`, `name` | As on the class list |
| `status` | `graded` (every question graded), `partial` (some not graded yet) or `no_exam` (no exam matched to this student) |
| one column per question, named as on the exam (`Q1`, `2(a)`, …) | The score, or empty if not graded |
| `total` | Filled in only when `status` is `graded` |

For example (invented students):

```
student_id,name,status,Q1,Q2,Q3,total
99001,Ada Example,graded,8,6,10,24
99002,Ben Sample,partial,7,,9,
99003,Cal Invented,no_exam,,,,
```

**To Canvas.** GradeLoop comes with a **transformer** for Canvas: the transformer turns `grades.csv` into a file ready to import into Canvas.
1. Publish the exam's assignment, then export the gradebook again.
2. Under **To your learning system**, choose that export, type the assignment's name and the course's address, and press **Make the file for your learning system**.
3. In Canvas, Grades, Import, choose `canvas_grades_import.csv` and check the preview before saving.

`grades.csv` lists every student, with a status. The Canvas file keeps only the students whose status is `graded`, because a blank cell in a Canvas import erases the grade already there.

**Another learning system.** Convert `grades.csv` to that system's import format yourself: a chat assistant can write the conversion from this description and a blank example of your system's import file. Give the chat assistant neither the real `grades.csv` nor the real import file, because both hold students' names, IDs and grades. `transformers\TRANSFORMERS.md` explains how to add a transformer to GradeLoop.

### Submission 2: the graded exams

For each student, one PDF: the student's own pages, the score and comment on every answer, and a cover with the total. They go to the learning system separately from the grades.

**In Canvas,** each graded PDF goes on the student's record, where the student sees the PDF beside the grade: in SpeedGrader, as a file in a comment; or, if your institution allows this and the assignment accepts file uploads, with **Submit for Student** in the Gradebook. With the course's address typed under **To your learning system**, GradeLoop also makes `canvas_pdf_manifest.csv`: for each student, the PDF to attach and the SpeedGrader link that opens that student's record. You attach the PDFs one student at a time.

**In another learning system,** return the PDFs in that system's own way.

**Finishing.** When the grades are imported and each student has the graded PDF, tick **Done** at the bottom of the page. The board and **Where am I?** then show the exam as finished. If you make the returns again later (a grade changed), the line turns red until you send the new grades and tick again.

**Keep the exam folder** where your institution requires, for as long as the institution requires, then delete the folder.

## The record of use

The record of use is the instructor's record of how GradeLoop was used on an exam: what GradeLoop sent to an AI provider, when and to which AI provider, and every sign-off.

**Making the record.** Press **Make the record of use**, under **Details** on the AI assistance page or at the bottom of Return. GradeLoop builds the record from the exam folder each time, as one page, `record_of_use.html`, in the exam folder.

**What the record shows.** Every sign-off, with name and time, among them the choice of what assistant graders see; and for each run of AI assistance: the date and time, Read or Suggest, the AI provider and model, how many answers were sent (by question and booklet number), how many Check for names held, and any calls that failed.

**The record stays with the instructor.** GradeLoop sends the record nowhere. The record lists booklet numbers, so keep the record with the exam folder, under the same rules.

**For a bug report.** The button **Copy for a bug report** puts a short summary on your clipboard, ready to paste: GradeLoop's version, the browser, and for each run the step, the settings, the counts, the timings and any error messages, with numbers and email addresses masked. The summary holds no answers, no AI replies, no names and no booklet numbers.

## Reference

This last part of the Help covers two topics you will not need every day: what is inside an exam folder, and how an Amazon Bedrock account is set up for AI assistance. They are written here, at the end, so that the sections on the steps stay short.

### One folder for each exam

Only the instructor opens the exam folder: to put in the scans and the class list, to find the files Return makes, and to keep or delete the exam folder at the end. Assistant graders never get the exam folder. This section shows what each folder inside the exam folder holds, and which hold students' names. Keeping the exam folder safe is the instructor's responsibility (see **Who this Help is for**).


**Each exam has one folder, the exam folder.** The check-in makes the exam folder; GradeLoop makes every folder inside, and every step opens the exam folder for you. Keep exam folders outside the GradeLoop folder, so that a newer GradeLoop never touches them.

**The exam folder holds student records** from the moment the class list and the scans go in. Keep the exam folder where your institution allows student records. If your Documents folder is copied to the cloud (OneDrive or iCloud), every file is copied there too, student records included: make the exam folders in a folder that is not synced unless your institution allows student records in that cloud.

| Folder | Who puts files there | What the folder holds | Student names? |
|---|---|---|---|
| `record` | Bring in your exam | Your prepared folder as brought, and the exam's versions | No |
| `print` | Print | The print file and the box map | No |
| `exam` | Print | The exam record Sort and match reads | No |
| `classlist` | You, after the exam | The class list, or your learning system's export | **Yes** |
| `scans` | You, after the exam | The scanner's PDFs | **Yes** (front pages) |
| `identity`, `kept` | Sort and match | Who wrote which booklet; exams not yet named | **Yes** |
| `output` | Sort and match | The answer pages without names, and the reports | No |
| `grading` | Sort and match; then Grade and AI assistance | The answer pages by booklet number; the rubrics, the AI readings, the grades | No |
| `gradescope` | Sort and match, if you grade in Gradescope | One PDF per student, to upload; delete once the upload is checked | **Yes** |
| `handoff` | Grade | Packages for assistant graders, and their hand-back files | No |
| `return` | Return | The graded PDFs, `grades.csv`, and the file your learning system imports | **Yes** |

### Setting up Amazon Bedrock

This is for you, or whoever runs your AWS account, when you use Amazon Bedrock and want Bedrock to keep nothing. Whoever runs the AWS account does the setup. These are the five points; the two that make Bedrock keep nothing are 2 and 3:

1. **Your institution's own AWS account,** under your institution's agreement with AWS.
2. **Data retention set to none** in the Region AI assistance calls, and in every Region the model's US inference profile can route to.
3. **Model invocation logging off,** so Bedrock keeps no log of what was sent.
4. **A US inference profile:** a model ID that starts with `us.`.
5. **Anything more your security office requires.**

The commands to check and set point 2 in every Region, and a policy that stops anyone changing the setting, are in `VERIFYING.md`, under "What GradeLoop does not control".

## If unsure

Stop and ask before pressing a button you are unsure of. **Where am I?**, the panel on the right of every page with an exam open (or the tab at the right edge, when the panel is folded), shows what is done and what comes next. When you ask anyone for help, describe the problem in words, without student names or numbers, and never send a screenshot of a page that shows them.

## More help

**Reporting a problem.** Open an issue on GradeLoop's GitHub page, `https://github.com/GradeLoop/GradeLoop/issues`, and describe the problem in words: what you did, what you expected, and what happened. Name no student, and attach nothing from a real exam: an issue is public.

For example:

> **Sort and match stops partway.** GradeLoop 1.4.1, Windows 11, Chrome. On Sort and match I pressed **Start**. The page stopped at "Reading booklet 12 of 40" and stayed there for ten minutes. I expected all 40 booklets to be read. The same happens on the demo exam DEMO 101, at booklet 3 of 12: recording attached.

**To help solve the problem.** Run the same step on the demo exam **DEMO 101** ("Demo Final (synthetic)"), which comes with GradeLoop in the folder `demo\DEMO101_exam`: twelve invented students, their scanned booklets and their class list. `demo\README.md` gives the steps, from Sort and match to returned grades. Often this alone shows what went wrong. If the problem happens on DEMO 101 too, the problem is in GradeLoop: record the problem on DEMO 101, and attach the recording to the issue.

**Screen recordings are looked at only if they are made on DEMO 101.** Nothing in DEMO 101 is real, so the recording may show any page. Never record your own exam. A problem in a step DEMO 101 does not cover (the check-in or Typeset) is described in words.

**Recording the screen** needs no extra software, and is clearest with your voice saying what you expected:

- **Windows:** press **Win + Alt + R** to start and stop recording the window in front (Xbox Game Bar; **Win + Alt + M** turns the microphone on). The video is saved in `Videos\Captures`.
- **macOS:** press **Shift + Command + 5** and choose **Record Selected Portion** or **Record Entire Screen**; stop from the menu bar. The video is saved on the Desktop.
- **Linux:** most desktops have a recorder: on GNOME, press **Print Screen** and choose the video option; on KDE, use Spectacle.

The full description of GradeLoop is in GradeLoop's README, on `https://github.com/GradeLoop/GradeLoop`. GradeLoop is provided as is, without support: reports are welcome and considered as time allows.
