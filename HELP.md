<p><img src="docs/logo.svg" alt="GradeLoop" width="64"></p>

# GradeLoop Help

**[Help for instructors](#who-this-help-is-for)** · **[Help for assistant graders](#for-assistant-graders)**

## Who this Help is for

This Help is written for **the instructor**: the person who runs the assessment in GradeLoop, holds its folder, signs the check-in and decides every score. In this Help, "you" means the instructor. The instructor may share the grading with **assistant graders**, such as teaching assistants or readers. An assistant grader needs only one section: **For assistant graders**, near the end.

## What GradeLoop is

GradeLoop is open-source software that helps instructors grade exams and assignments, on their own computer. The loop in its name is the whole round trip: GradeLoop takes an assessment, an exam or an assignment (a homework or a lab), from the questions you write to the graded work your students get back. GradeLoop does the busy work around grading, such as typesetting, sorting pages to each student and question, returning the graded work and preparing grades for your learning management system; the grading is yours, and you decide every score. AI assistance is there if you want it, and only if you turn it on.

- **An exam** is printed, answered by hand on paper, and scanned.
- **An assignment** is published as one file. Students open that file in the **GradeLoop Student Submission app**, a web page where they type their answers and add images, or photograph pages they wrote by hand, and hand in through your learning management system. GradeLoop 1.6 reads assignment submissions as Canvas names them in its download.

### Where GradeLoop runs

GradeLoop is a local app: it runs on your own computer. It has no website, no online server, no cloud storage and no account. Its pages appear in your web browser, but they come from your own computer, not from the internet. Your students' submissions and grades are files in the folder for that assessment, on your computer, and GradeLoop puts no copy anywhere else.

### Check for names, before anything is sent

**Check for names** runs on your computer before any answer is sent to the AI provider, if you use AI assistance; nothing is sent for the check itself. With it on, every answer is screened for names, ID numbers and email addresses, and an answer where one is found is held back for you. Where your institution does not require the check, you can switch it off for an exam at the check-in; GradeLoop records that you did. For an assignment that uses AI assistance, the check is always on.

**Plan the computer for Check for names, above all for handwritten work.** The check runs a local AI model that reads each answer, and reading handwriting needs computing power: about 1 second a handwritten answer on a computer with an NVIDIA graphics card of 16 GB or more, and about 40 seconds an answer on a laptop without one. A laptop can do it, but for a large class it takes hours: 200 students with 10 answers each is about 22 hours at 40 seconds an answer. For handwritten work, plan on a computer with such a card, or plan for the time. Your institution may instead run the check for you on a machine it manages; then the answers go to that machine for the check, and nowhere else.

### What leaves your computer

GradeLoop **never** sends a student's name, ID, booklet number, the front page or a grade anywhere. Assistant graders see answers by booklet number only.

While you work, GradeLoop goes online for one thing only: **AI assistance, if you choose it.** GradeLoop sends answers to the one AI provider you chose, one at a time, with no name, ID or booklet number. Setting up the provider also sends one line of text, with no student work, to test the connection, and asks the provider for its list of models.

**The label at the top right of every page shows whether anything is being sent.** It says **Working on this computer: nothing sent** while nothing leaves your computer. While AI assistance sends answers, it says **Sending to** and the name of the AI provider, on every GradeLoop page you have open.

## Prepare to use GradeLoop

**In a hurry?** With an exam, [GradeLoop Exams: Quick Start](QUICK_START_EXAMS.md) takes you from your questions to the printed booklets. With a homework or a lab, [GradeLoop Assignments: Quick Start](QUICK_START_ASSIGNMENTS.md) takes you from your questions to the posted assignment. This section says the same in full.

### Step 1: Create your "prepared" folder for this assessment

Create a folder for this assessment only. This Help calls it your "prepared" folder. When you are done, it will hold:

- **Your questions,** in one file (the exam file or the assignment file)
- **Your figures,** one image for each figure, named after its question (for example `Q1_1.png`, the first figure of question 1)
- **Your solutions,** in one file
- **Your rubric,** in one file
- **Your reference material** (optional): a table or formula sheet at the end of the questions file, or a formula sheet you already have as a PDF; the input format says how

All of them are written to GradeLoop's input format, `GRADELOOP_INPUT_SPEC_v0.8.md` (in the `prompts\stage1` folder of GradeLoop, the folder you installed it in, or on GradeLoop's GitHub page). When you bring the folder in, GradeLoop checks every file against the input format and lists anything that does not meet it.

### Step 2: Write the questions

**For any assessment, write your questions any way you like,** by hand, in Word or in LaTeX, and save them as a PDF. You always write the questions. Students answer an assignment in the GradeLoop Student Submission app: typed, as an image, or written by hand on an answer page and photographed. So an assignment has additional requirements; see [Preparing an assignment for GradeLoop](prompts/stage1/PREPARING_AN_ASSIGNMENT_FOR_GRADELOOP.md). If you reuse questions that were not written for GradeLoop, take out instructions like "write your name on each page" or "scan and upload".

**Give every part its points.** GradeLoop stops a folder in which a part has no points.

**Label parts (a), (b), (c), and sub-parts (i), (ii), (iii).** GradeLoop does not read a sub-part labeled (1) or (2).

### Step 3: Prepare the solutions

**Prepare a solution for every question before students see the questions.** That way you find a wrong or unclear question while it can still be fixed.

### Step 4: Prepare the rubrics

**Prepare a rubric for every question,** so that each rubric is set before any student answer is seen. A rubric either **adds** points for what an answer earns, starting from zero, or **takes off** points for what is wrong, starting from full marks. The rubric file says which: "Kind: A" adds, "Kind: B" takes off. One rubric file is all one kind. The kind decides what you click on Grade.

### Assistance to prepare solutions and rubrics: two ways

Both ways end in the same place: a solutions file and a rubric file in GradeLoop's input format (Step 1). Neither way is better than the other. On both, you check, can change and approve every solution and rubric in GradeLoop before any is used, and a chat assistant is given your questions, solutions and rubrics only, never any student's work.

### Way 1: Your own solutions and rubrics

1. Open your chat assistant and attach two things: your questions, solutions and rubric, and GradeLoop's input format, the file [`GRADELOOP_INPUT_SPEC_v0.8.md`](prompts/stage1/GRADELOOP_INPUT_SPEC_v0.8.md) (in `prompts\stage1`, in the GradeLoop folder).
2. Paste this line. It is also in [`PASTE_THIS_MESSAGE.md`](prompts/stage1/PASTE_THIS_MESSAGE.md), in `prompts\stage1`, beside the input format, to copy from:

> Put my exam or assignment, solutions and rubric into the attached GradeLoop format. Change only the form: keep my words, numbers and points exactly as I wrote them, and list anything you could not place.

3. Save the files the chat assistant gives you in one folder, with your figures as images, and read them against your own.

You can also write the files yourself: the input format is a text document that says how.

### Way 2: With an AI helper

This way is a good one if you have not used a chat assistant much, or would just like a hand. The prompts are in `prompts\stage1`, in the GradeLoop folder; the full route, with what to attach to each chat, is in [The AI helper route](prompts/stage1/PREPARING_AN_EXAM_FOR_GRADELOOP.md), and an assignment follows the same route.

1. **The file with your questions.** Give **the exam prompt** ([`GRADELOOP_PROMPT_A_EXAM`](prompts/stage1/GRADELOOP_PROMPT_A_EXAM_v0.18.md)) and your questions as a PDF to a chat assistant, which copies them word for word into one file. For an assignment, give **the assignment prompt** ([`GRADELOOP_PROMPT_A_ASSIGNMENT`](prompts/stage1/GRADELOOP_PROMPT_A_ASSIGNMENT_v0.19.md)) in place of the exam prompt. All the other prompts serve both. A figure that is handwritten, faint or marked up can be redrawn with **the figure prompt** ([`GRADELOOP_PROMPT_B_FIGURE`](prompts/stage1/GRADELOOP_PROMPT_B_FIGURE_v0.17.md)).
2. **The solutions file.** Give **the solve prompt** ([`GRADELOOP_PROMPT_D_SOLUTIONS`](prompts/stage1/GRADELOOP_PROMPT_D_SOLUTIONS_v0.17.md)) and that file to one chat assistant, which solves every question. Then give **the check prompt** ([`GRADELOOP_PROMPT_F_CHECK`](prompts/stage1/GRADELOOP_PROMPT_F_CHECK_v0.17.md)) and those solutions to a different chat assistant, which checks every solution. You settle any disagreement. If your PDF already holds the solutions, **the solutions-from-PDF prompt** ([`GRADELOOP_PROMPT_C_SOLUTIONS_FROM_PDF`](prompts/stage1/GRADELOOP_PROMPT_C_SOLUTIONS_FROM_PDF_v0.17.md)) copies them instead.
3. **The rubric file.** Once every solution is settled, give **the rubric prompt** ([`GRADELOOP_PROMPT_E_RUBRIC`](prompts/stage1/GRADELOOP_PROMPT_E_RUBRIC_v0.17.md)) and the checked solutions to a chat assistant, which drafts a rubric for each question. You read every rubric.

### Step 5: Pre-check the folder

Way 1 or Way 2 puts your files into GradeLoop's format, and you correct everything there. The pre-check is the final check, by a fresh pair of eyes, before you bring the folder into GradeLoop. It is done before GradeLoop, by your chat assistant, and is its advice only. Give **the tidy prompt** ([`GRADELOOP_PROMPT_G_TIDY`](prompts/stage1/GRADELOOP_PROMPT_G_TIDY_v0.18.md)) and the finished folder's files to a chat assistant, a different one if you used one to prepare them, which removes leftovers from the chats and checks that the questions, the figures, the solutions file and the rubric file agree: the same labels, points that add up, every figure present, the same final answers. Anything the tidy prompt questions is listed for you to decide. GradeLoop makes a check of its own when you bring the folder in.

**Why two checks.** Each does a different job. The pre-check is a chat assistant's judgment on what the files say: a rubric that mixes the two kinds, a question that asks for a name. Being an AI, it can miss things, so it is advice. GradeLoop's check is code, the same every time, on the rules the files must follow, and it is the one that decides. When the pre-check has done its job, GradeLoop's check usually finds nothing left to fix.

### Step 6: Have these ready

Have these ready before you open GradeLoop, so that no step stops to ask where something is.

**Before the check-in:**

- **Your "prepared" folder:** the folder from Step 1, with the questions, figures, solutions and rubric in GradeLoop's input format.
- **GradeLoop's working folder:** if you do not have one yet, create one, outside the GradeLoop folder, for example `Documents\GradeLoop working folder`. GradeLoop needs this folder: its first screen asks for it, as "a folder for your exams and assignments". GradeLoop keeps its own copy of each assessment there, in an assessment folder it makes, with the scans, the students' work and the grades. GradeLoop copies your prepared folder there and never changes anything in your prepared folder itself.
- **The details of the assessment** that the check-in asks for: the course (for example DEMO 101), the term (Winter 2027) and the title (Homework 3); for an assignment, the due date too.
- **Who grades what:** the names of any assistant graders, and the questions each one grades.
- **For AI assistance in grading, if you use it:** an account with your AI provider and its key, which GradeLoop asks for on the AI assistance page. For handwritten work, a computer with an NVIDIA graphics card of 16 GB or more, so that Check for names runs in reasonable time.

**When the work comes in:**

- **For an exam:** a printer or print service that prints double-sided on Legal paper, and a scanner for the completed booklets. GradeLoop lays the booklets out on Legal paper because each booklet is stapled at the top, and the top is cut off before scanning.
- **For an assignment:** an assignment in your learning management system that accepts file uploads, with anonymous grading off (see **Publish**).
- **The class list:** your learning management system's gradebook export, downloaded when you collect the work, so it is current (for Canvas: Grades, Export, Export Entire Gradebook).

## How GradeLoop works

You prepare a folder with your questions, solutions and rubric before GradeLoop. In GradeLoop there are eight basic steps, which may look like a lot. You will not get lost in them. From the check-in to Return, GradeLoop takes you through every step in turn, one page per step, and at each asks you only for what that step needs, including what you do yourself outside GradeLoop. The loop at the top of the page and **Where am I?** show what is done and what comes next (see Navigation).

The steps fall into four stages, and the rest of this Help follows them:

- **Stage 1: Check in.** Step 1.
- **Stage 2: Typeset and publish.** Step 2.
- **Stage 3: Take in the work.** Steps 3 to 5.
- **Stage 4: Grade and return.** Steps 6 to 8.

**For an exam,** in order:

1. Check-in
2. Typeset: bring in your exam, approve the solutions and rubrics, choose who grades, make the print file
3. Exam day and scanning
4. Sort and match
5. Check for names (only with AI assistance)
6. AI assistance (optional)
7. Grade
8. Return

**For an assignment,** in order:

1. Check-in
2. Bring in your assignment and Publish: approve the solutions and rubrics, choose who grades, make the file students open in the GradeLoop Student Submission app
3. Hand in: students hand in through your learning management system
4. Take in student files
5. Check for names (only with AI assistance)
6. AI assistance (optional)
7. Grade
8. Return

## Navigation

**On every page except Grade,** two things tell you where you are and what comes next:

- **The loop,** at the top, shows all the steps as one circuit: done steps ticked, and **You are here** under the step you are on.
- **Where am I?,** the collapsible panel on the right, lists every step, what is done and what comes next; every line links to the page where it is done. A button in the panel takes you to the next thing to do.

**On Grade,** the **Grading status** panel on the right shows how far the grading has got, and the loop is put away while you grade a question, to give the answers room (see Grade).

**Help,** in the header of every page, opens this page at the step you are on.

### Assessments in GradeLoop, and the board

**GradeLoop's working folder.** GradeLoop's first screen asks where GradeLoop's working folder is, the one folder where GradeLoop keeps its copy of every exam and assignment, for example `Documents\GradeLoop working folder` (Step 6). Press **Yes: open it** to choose an existing folder, or **No: help me make one** to make a new one. The browser then asks to let GradeLoop see the folder: press **Allow**. To use another folder later, press **Change** on **Assessments in GradeLoop**, or **Yes: open a different folder** on GradeLoop's first screen.

**Assessments in GradeLoop** lists every assessment in that folder, with the step each is at, and an **Open** button for each. **Check in an assessment** starts the check-in, for an exam or an assignment.

**The board** shows the loop of one assessment, what is done and **You are here**. **Continue** opens the next step's page. For an assignment, the board also holds **Due date in Canvas**, which you can set or change at any time; the date is a reminder to you, and changes nothing in Canvas. **Assessments in GradeLoop**, at the bottom of the board, goes back to the list.

### Coming back to an assessment

Start GradeLoop, open **Assessments in GradeLoop** and press **Open** beside the assessment. Each step reads what is already in the assessment folder: nothing done is lost, and nothing is asked twice. Chrome may ask once more for permission to see the folder: press **Allow**.

### What every screen tells you

GradeLoop's screens show three things, so you always know where you are and what you are looking at.

1. At the top right, whether anything is being sent. **Working on this computer: nothing sent** means nothing leaves your computer. **Sending to** and the AI provider's name means AI assistance is sending answers, with no names.
2. Under the loop, whether the screen shows student names:
   - **This page holds names**: Sort and match, Name kept exams, Take in student files, Return.
   - **This page may hold names**: Check for names, because a student may have written a name inside an answer; also AI assistance and Grade, when an answer held for a possible name is shown.
   - **No names on this page**: AI assistance and Grade.
   - **No student work**: the check-in, Typeset, Publish.
3. On the right, **Where am I?** If you get lost, open it: it lists every step, what is done and what comes next, with the same names label for each step. It is on every screen except Grade, which has its Grading status panel instead (see Navigation).

### Keyboard and screen reader

GradeLoop aims to work fully with a keyboard alone and with a screen reader, to the accessibility standard WCAG 2.1, levels A and AA. Before every release, an automatic accessibility check looks at every page, in light and in dark, and a failure stops the release. Marking a figure on a scanned page still needs a mouse or a touchpad. A student's handwritten or photographed answer is shown as a picture, labeled with its number. A pass by a person, with a keyboard alone and with a screen reader, is recorded in `docs\ACCESSIBILITY.md`, in the GradeLoop folder, once it is done; the details are there too.

## Stage 1: Check in

<p><img src="docs/help_loop_stage1.svg" alt="The loop of eight steps, with Check-in lit and an arrow, You are here: stage 1 of 4, Check in." width="640"></p>

You tell GradeLoop about the assessment, and sign its agreement.

### Check-in

GradeLoop first asks where GradeLoop's working folder is (Step 6). Once you have pointed GradeLoop to it, you see the screen **Assessments in GradeLoop**: every exam and assignment in the working folder, with a button **Check in an assessment** at the top (see Navigation).

Now check in your assessment: press **Check in an assessment**. The check-in is a few short pages, ending with an agreement you sign. The first question, **What is it?**, asks what kind of assessment it is: **An exam**, **Homework** or **A lab assignment**. The pages that follow ask only what that kind needs: who you are, student privacy, the details of the assessment, grading, and last the agreement.

Each page shows in red what is still missing. These points the pages do not make obvious:

- **Chat assistants:** AI help with solutions and rubrics needs **two different** ones, one to solve and one to check. If you bring your own solutions and rubrics, untick **AI help with solutions and rubrics**.
- **with AI suggestions,** under **Grade:** untick this to use no AI assistance. Nothing is then sent to an AI provider.
- **Assessment folder**: give the folder a short name, for example `DEMO101_final`.
- **Prepared folder:** for an assignment, you choose it here, on **Your assignment**, with **Choose your prepared folder**. GradeLoop reads the course, term, title and due date from it; correct anything wrong, then press **Register the assignment**. For an exam, you choose the folder later, at **Bring in your exam**.
- **Who solved the solutions, and who drafted the rubric:** asked once, for a prepared folder. The approval screen shows your answers, and the record keeps them.
- **AI provider:** under the AI provider you choose, the check-in says in one line what that AI provider keeps (see **Choosing an AI provider**). Your key is not asked for here.

**The agreement:** read every line, tick **I agree** and press **Sign and show my board**. If something changes later, **Update the agreement** is on the board.

### GradeLoop's four student privacy protections

Four protections keep students' names and work safe. All are on by default; you set them on the check-in's **Student privacy** page. GradeLoop carries out the first two. The other two are your commitments, which GradeLoop reminds you of.

| Protection | Who | What happens |
|---|---|---|
| Check the questions | GradeLoop | Every question is checked for wording that asks for personal information: at Bring in for a prepared folder, before printing for an exam made in Author. Always on for an assignment |
| Look for names in answers | GradeLoop | Before anything goes to an AI provider, every answer is checked on your computer for a name, ID or email. Always on for an assignment that uses AI assistance. With AI off, nothing goes to an AI provider and this check is not made |
| One copy of the class list | You | The class list lives in the assessment folder only; you delete every other copy |
| Keep full scans safe for grade challenges (for an assignment: the files students handed in) | You | They stay in the assessment folder; at Return, GradeLoop reminds you to delete them |

**GradeLoop has four gates,** each a check that student information must pass. Three are named at the top of their part of a page: **Gate 1: before printing, no question asks for personally identifiable information** (for an assignment, **before publishing**), on Bring in; **Gate 3: before anyone grades, no answer shows a student's name, ID or email**, on Check for names; and **Gate 4: the last check before anything goes to the AI provider**, on AI assistance. Gate 2, where only the answers are cut out, has no screen, because it asks nothing of you: for an exam on paper, the front page and signature page never leave Sort and match, and only the answer boxes are cut out, filed by booklet number; for an assignment, the app's name page and any field that looks like an identity are dropped, and only the answers go on. PII, personally identifiable information, is anything that says who a person is.

**Level** reads **Maximum** with all four on. You may switch one off: Level then reads **Custom**, and the change is recorded.

## Stage 2: Typeset and publish

<p><img src="docs/help_loop_stage2.svg" alt="The loop of eight steps, with Typeset lit and an arrow, You are here: stage 2 of 4, Typeset and publish." width="640"></p>

GradeLoop lays out what you wrote: for an exam, the booklets you print; for an assignment, the file students open.

### Typeset

Typeset lays out what you wrote. For an exam, there are two pages: **Bring in your exam**, then **Print**, which makes one booklet per student, each page with a QR code, and an answer box for every answer. For an assignment, the first page is **Bring in your assignment** and works the same way; then comes **Publish**, below.

### Bring in your exam

Press **Choose your prepared folder** and pick the folder, not a file in the folder. GradeLoop copies the folder into the assessment folder, never changes your prepared folder, and checks the copy. For an assignment you chose the folder at the check-in, and GradeLoop checks that one. If nothing stops your folder, press **Continue**. If anything does, each problem is a sentence that says what to change, and that you can paste to the chat assistant that made the files.

**Gate 1: before printing, no question asks for personally identifiable information** (for an assignment, **before publishing**). GradeLoop's rules read the questions once, here. A question that asks for a name, partner, student ID, email, phone number, address or date of birth stops the folder. A question that only mentions the student's name can stop the folder too, for example "crop your name out of the screenshot". Say what the picture should show instead: "Crop the screenshot to show only the result." The rules can miss indirect wording. So read the questions yourself too.

**The answer units:** one row for every place a student answers, with its points. For an assignment, the row also says how the answer arrives, how many words are asked for and how many images are allowed. Change anything that is not right. GradeLoop prints its own labels, so your "Problem 1" becomes "Question 1". If your text refers to "Problem 3", choose **Your own, exactly as written** beside **Labels students see** (for an exam, **Labels printed on the exam**). To keep an answer away from AI assistance, untick the **AI** box in that row. That answer is then graded by people only. An answer that is an image is always graded by people only, and so is the image part of a typed and image answer. Press **These are right: continue**.

**The solutions and rubrics.** Read each unit's final answer and grading items, then press **Approve the solutions and rubrics** once, for the whole assessment. GradeLoop records your name and the time. After the approval, a rubric can be changed on Grade.

**Who grades.** Right after the approval, choose who grades each question: **Me**, or **Assistant grader** and a name. When anyone else grades, also choose what assistant graders see of the AI's work: the typed reading and the suggested rubric items, the typed reading only, the suggested rubric items only, or neither. You are chosen for every question; change only the ones someone else grades. What assistant graders see is not chosen for you. Press **Save who grades**; GradeLoop records your choice with your name and the time.

You can come back to **Who grades** and change your answers at any time, also after the print file is made or the assignment is published: **Change who grades**, on Grade, brings you here.

**Save your exam's zip** (for an assignment, **Save your assignment's zip**): the zip holds your files and GradeLoop's records about them, and nothing about any student. Keep the zip in place of your prepared folder.

### Print

**Check the questions** (an exam made in Author, when that protection is on): GradeLoop's rules flag any question that asks for personal information. Press **Copy the prompt**, give the prompt to a chat assistant, paste the chat assistant's whole reply back, then decide each flagged question and press **Sign off and save**.

**The proof** shows booklet 1 as booklet 1 will print. Read every page, then press **Approve and make the print file**.

**Send** `print\print_<code>_LEGAL.pdf` to print, **double-sided, flipped on the long edge, on Legal paper**. **Never send** `boxmap_<code>_NOT_FOR_STUDENTS.pdf`: the box map is for you and your assistant graders.

Once the print file is made, the exam is frozen. Only a question's rubric can still change, in Grade.

### Publish

An assignment goes through the same check-in and the same **Bring in** as an exam. Publish then takes the place of printing; Hand in and Take in student files, in Stage 3, take the place of exam day and Sort and match.

Publish makes the one file every student opens in the GradeLoop Student Submission app. The file holds the questions and figures. Your solutions and rubric are not in the file; they stay on your computer.

1. Look over the questions as shown, then press **Publish the student file**.
2. GradeLoop saves the file in the assessment folder's `publish` folder. The file's name ends in `_OPEN_IN_APP.json`.
3. In Canvas, allow **File Uploads** for the assignment, and **leave anonymous grading off**. With anonymous grading on, the files students hand in carry no student numbers, and GradeLoop cannot match a file to a student.
4. Upload the student file to the assignment in Canvas, and tell students to open the file in the GradeLoop Student Submission app.

GradeLoop puts nothing in Canvas for you. If you change an answer unit after publishing, publish again and replace the file in Canvas. Students who opened the earlier file can still hand in, and GradeLoop records which version each student used. To change the words of a question, correct your prepared folder and set it up as a new assignment. Once student files are taken in, GradeLoop refuses to publish a change that would move the answers on the page.

## Stage 3: Take in the work

<p><img src="docs/help_loop_stage3.svg" alt="The loop of eight steps, with Exam day, Sort and match and Check for names lit and an arrow, You are here: stage 3 of 4, Take in the work." width="640"></p>

The students' work comes back into GradeLoop: for an exam, the scanned booklets; for an assignment, the files students handed in. With AI assistance, GradeLoop then checks the answers for names.

### Exam day and scanning

Exam day is yours: print the booklets, give the exam, scan the booklets.

Scan every booklet at 300 dpi grayscale, and put the scanner's PDFs in the assessment folder's `scans` folder.

`SCANNING.md`, in the GradeLoop folder, sets out the whole day, from what we learned scanning the Fall 2026 exams:

- Before the day: the scanner you need (one that reads both sides of a sheet in one pass), the setting that matters most (grayscale, never black-and-white), and the supplies, including one envelope for every 10 booklets.
- Count the booklets with a QR reader, staples still on.
- Cut off the strip at the top of page 1, along the dashed line, one stack of 10 at a time, with a professional heavy-duty guillotine paper cutter, the kind sold by its stack capacity (for example, 400 sheets).
- Clean the scanner glass, scan one stack of 10 per file, and finish.
- How long it takes: about two hours for one person, for a class of 200.
- What has gone wrong for us, and the fix.

Put the class list in the assessment folder's `classlist` folder: the gradebook export from your learning system works unchanged (for Canvas: Grades, Export, Export Entire Gradebook). Then delete every other copy of the class list.

### Sort and match

Sort and match puts every scanned page back in the right booklet and matches each booklet to the right student, by the student ID bubbled on the front page.

Press **Make the class list** (Canvas is already chosen), then **Start**. Reading takes a few minutes.

A booklet Sort and match cannot match is shown with the booklet's front page and the closest students. For each one, choose **Confirm** (that student), **For the instructor: student not known**, **Void** (blank or spoiled) or **Not on the class list**. Nothing is written until **Confirm these calls and write**.

Then choose where you grade: **In GradeLoop**, then **Make the grading folder**; or **In Gradescope**, which makes one PDF per student for you to upload.

### Name kept exams

An exam kept for the instructor is graded with the others, but not returned until you name the student here: compare the exam's front page with the closest students, pick one and confirm.

### Hand in

This part happens outside GradeLoop. Each student opens the file in the GradeLoop Student Submission app, answers, downloads one file whose name ends in `.bsz`, and uploads that file to the assignment in Canvas.

After the due date, download two things from Canvas:

1. **The submissions,** as one zip file (on the assignment's page, **Download Submissions**).
2. **The gradebook export** (Grades, Export, Export Entire Gradebook).

### Take in student files

Take in student files checks each file, matches each file to a student, and lays out the answers by number, with no names. If a student handed in more than one file, the latest is used.

1. **Choose the gradebook export.** GradeLoop makes the class list from the export at once, and shows **Class list:** with the number of students. If GradeLoop says **This is not a CSV file**, choose the gradebook export you downloaded from Canvas. A gradebook export already in the assessment folder's `classlist` folder is used without asking.
2. **Choose the zip file from Canvas.** If you already unpacked it, choose the folder instead.
3. **See what was taken in.** Counts at the top say how many files were taken in, late, held for you, kept out and not used, and how many students have no file. The lists below give the details.
4. **Decide about each held file.** GradeLoop holds a file it cannot be sure of, and says why: for example, the file is for a different assignment, part of the file changed after the app made the file, or no student on the class list matches.
   - **To use the file:** choose the student, if GradeLoop asks, and a reason, then press **Let in**. **Let in** stays gray until both are chosen. GradeLoop uses what can be read. The decision is saved when the file is listed under **Let in by you**.
   - **To leave the file out:** press **Keep out**, then pick a reason. **Undo** takes the decision back, until grading begins.

**Late files** are taken in like the others, and listed under **Handed in late**.

**Students who must hand in again.** Keep a file out because it is the wrong file, cannot be opened or is empty, or for a reason you type yourself, and the student is listed under **Hand in again**. For a damaged file, press **Ask to hand in again**. Return has an email ready for each of these students; GradeLoop sends nothing, so you copy the email into your own.

**More files later.** Download the submissions again and choose the new zip. Files already taken in are left as they are, and only what is new is read. Before grading begins, a student's newer file takes the place of the earlier one. Once grading has begun, a newer file from a student already taken in is not used; that student is listed, so that you can look at the file yourself.

When you are done, delete every other copy of the gradebook export and of the zip.

### Check for names

When you use AI assistance, Check for names looks at every answer, on your computer, for a name, a student ID or an email address a student wrote, and holds any answer where one is found, so that nothing like that is ever sent to the AI provider. Check for names uses a small AI model on your computer (Ollama); nothing leaves your computer.

**Typed answers of an assignment** get two more checks, also on your computer. Each typed answer is compared with your class list, and each is searched for labels such as "Partner:" or "Student ID". An answer that matches is held for you to look at. For an assignment that uses AI assistance the check cannot be switched off, and it needs the class list: without one, no typed answer is sent. Images are not checked, because no image of an assignment is sent.

**Expect some false alarms in programming work.** An answer that mentions an email address, or a line that starts with "Name", is held. Press **Clear: a false alarm** and it is sent as usual.

Check for names (**Gate 3: before anyone grades, no answer shows a student's name, ID or email**) opens on the **blank answer boxes** found. Blank boxes are neither checked nor sent. Press **Look them over** or **Go ahead without looking**; either starts the check, and your choice is recorded with your name and the time.

The check runs unattended, with an estimate from the real count: about a second an answer with an NVIDIA graphics card of 16 GB or more, about 40 seconds on a laptop without one. Leave the page open; **Stop after this answer** keeps what is done.

**Answers held back** are listed at the end, each with the reason. Press **Show the answer** to look. A held answer is **Kept out** unless you change it: the answer never goes to the AI provider, and you grade it yourself on Grade. If what was seen is not a person, press **Clear: a false alarm**, and the answer is sent as usual.

**Check for names rarely finds a name.** The check's value is the record that every answer sent was checked, which you can show your institution. Tested in December 2026 on invented handwritten exams with planted names, IDs and emails, including hard cases, the check held every planted item and flagged none of the traps; no check of handwriting is perfect.

**What Check for names needs:** Ollama and its model `qwen2.5vl:7b` (about 6 GB), installed once, before any answer goes to AI assistance; `INSTALL.md`, part 4, sets out every click.

## Stage 4: Grade and return

<p><img src="docs/help_loop_stage4.svg" alt="The loop of eight steps, with AI assistance, Grade and Return lit and an arrow, You are here: stage 4 of 4, Grade and return." width="640"></p>

You grade, with AI suggestions if you chose them, and return the grades and the graded work.

### Choosing an AI provider

AI assistance uses Claude, an AI model made by Anthropic. GradeLoop reaches Claude through one of two **AI providers**: Amazon Bedrock or Anthropic's own API. Either way the model is the same Claude, but not the Claude chat app you may know: GradeLoop uses a key, under the AI provider's business terms, and the AI provider decides what is kept.

You pick the AI provider in the check-in, under **AI provider**. The main difference between the two is how long the AI provider may keep what is sent: Amazon Bedrock, set up to keep nothing, keeps nothing; the Anthropic API, as GradeLoop calls the API, keeps what is sent for up to 30 days, and longer in some cases.

**Zero retention** means the AI provider holds an answer only while the model works on the request, and once the reply is returned writes nothing of the request or the reply to storage. There is no period after use. Each AI provider names narrow exceptions: Amazon Bedrock, content Amazon's automated systems flag as child sexual abuse material; Anthropic, what is needed to comply with the law or combat misuse. See [Anthropic's API and data retention page](https://platform.claude.com/docs/en/build-with-claude/api-and-data-retention) (checked 23 December 2026) and Amazon's page, below.

Whichever you choose, AI assistance sends answers with no names: one answer at a time, with the answer's question, the prompt and, to suggest rubric items, the typed reading, the rubric and your final answer. Nothing is sent until you have seen the request in full.

- **Amazon Bedrock** is Amazon's service for AI models from many companies, run inside an AWS account; that account pays for each call. GradeLoop uses Bedrock for Anthropic's Claude models. Bedrock has three advantages and one cost:
  - **Bedrock keeps nothing.** With the account's data retention set to none, AWS writes nothing of the request or the reply to storage, and Anthropic never receives either: see [Amazon Bedrock data retention](https://docs.aws.amazon.com/bedrock/latest/userguide/data-retention.html) (checked 23 December 2026). The work stays in the United States: AWS may run a call in the Region you choose or in another US Region (see **Setting up Amazon Bedrock**). On Bedrock, Amazon's setting is what counts: an agreement with Anthropic, such as zero retention, covers only Anthropic's own API, not Claude reached through Bedrock. A few of Anthropic's newest models need retention on; with retention set to none, Bedrock refuses them, so nothing is kept.
  - **One account can serve a whole department or unit.** The account is set up once, under your institution's agreement with AWS, with one bill. Each instructor gets a key from whoever runs the account, and needs no account of their own.
  - **Other companies' models are there too.** Which models the account can use, and the account's no-retention setting, are set by whoever runs the account, for every model in the account. GradeLoop calls only Claude models on Bedrock today: GradeLoop's requests are in the form Claude models take, and GradeLoop's prompts were tested only on Claude.
  - **Bedrock's cost is setup.** Someone with access to the AWS account sets the account up once (see **Setting up Amazon Bedrock**, under Reference). Setup: [Amazon Bedrock API keys](https://docs.aws.amazon.com/bedrock/latest/userguide/api-keys.html) (checked 23 December 2026). Pricing: [Amazon Bedrock pricing](https://aws.amazon.com/bedrock/pricing/) (checked 23 December 2026).
- **The Anthropic API** is Anthropic's own route to Claude models, and the quicker to start: you need only an API key from your own Anthropic account, and that account pays for each call. Anthropic deletes inputs and outputs within 30 days, and keeps them longer in some cases, such as to enforce Anthropic's usage policy: see [Anthropic's retention page](https://privacy.claude.com/en/articles/7996866) (checked 23 December 2026). Zero retention is not available on an ordinary account: Anthropic grants zero retention only to approved organizations, by agreement with Anthropic's account team. **Zero retention cannot be used with GradeLoop:** GradeLoop calls the Anthropic API from your browser, and Anthropic refuses browser requests from an organization with a zero-retention agreement ([Anthropic's API and data retention page](https://platform.claude.com/docs/en/build-with-claude/api-and-data-retention), checked 23 December 2026). So with GradeLoop, the Anthropic API keeps what is sent for up to 30 days, and longer in the cases Anthropic's page names. Setup: [Anthropic's getting-started page](https://platform.claude.com/docs/en/get-started) (checked 23 December 2026). Pricing: [Anthropic's price page](https://platform.claude.com/docs/en/about-claude/pricing) (checked 23 December 2026).

**The setting is yours to make.** The check-in says, under the AI provider you choose, what that AI provider keeps. Whether that suits your students' work is your decision and your institution's. GradeLoop cannot see an AI provider's settings, and asks nothing about them.

**What AI assistance costs.** For example, a course with three exams of 10 questions each costs about 1.50 to 2.40 dollars per student for the term, for reading and suggesting together, with Claude Opus 4.8 at December 2026 prices. This is an estimate, to be replaced by a measured figure. A smaller model costs less. After each run, AI assistance shows what the run cost, at the price GradeLoop carries and the date that price was checked. Prices change, so trust the providers' own pages.

**Other AI providers.** GradeLoop connects to these two AI providers because AI assistance was built and tested with them; GradeLoop does not favor either. The AI assistance page's security policy lists only these two, and the browser refuses any other (`VERIFYING.md`, claim 1). More AI providers will be added, each once tested in the same way.

### AI assistance

This is the step GradeLoop is built around. AI assistance does two things for you: AI assistance **reads** every answer into typed text, and **suggests** which rubric items each answer earns. In Grade you then check and decide, rather than read every page from scratch. You or your assistant graders still decide every score. You can skip the step and grade everything by hand.

AI assistance sends answers, with no names, to the AI provider you chose: first to read the handwriting (**Read**), then to suggest rubric items (**Suggest**). While answers are on their way, the label at the top right of every page says **Sending to** and the AI provider's name. When the label is back to **Working on this computer: nothing sent**, nothing is being sent.

**The key.** Type the model ID and paste your API key. The key stays in the browser's memory while GradeLoop is open, and is forgotten when you close GradeLoop or press **Forget the key**, under **Details**. **Test the connection**, also there, sends one line of text, no student work.

**Read.** Tick the questions and press **Read the handwriting (OCR) of the ticked questions**. Before anything is sent, the page (**Gate 4: the last check before anything goes to the AI provider**) shows the prompt in full (`prompts\read.md`), what each call carries and how many calls are made. A typed answer of an assignment is not read, because its text is already here; **Suggest** uses that text. Open **Look at the answers before they are sent**, and click any answer you want kept on this computer. Then tick the confirmation and press **Send**.

**Names in a reading.** The AI model writes [NAME], [ID] or [EMAIL] instead of copying one. GradeLoop then checks every reading on your computer for those marks, email addresses and ID-shaped numbers, and holds any reading where one is found, as Check for names does.

**Suggest.** Tick the questions and press **Suggest rubric items (AI assistance) for the ticked questions** (`prompts\suggest.md`). Each answer is sent twice; where the two replies disagree, the AI is **unsure**, and makes no suggestion. Grade marks that answer **AI unsure: check this**. If you change a rubric later, suggest again.

**People only.** An answer marked people only, and every image of an assignment, is never sent, to read or to suggest.

### Grade

Grade is where every answer gets a score, from the approved rubrics, by the instructor or by assistant graders the instructor names. The AI never gives a score: at most, the AI suggests.

### Who grades what

**Who grades what** was chosen under **Who grades**, when you brought your folder in. On **Rubrics and who grades what**, the table shows each question's rubric, grader and status, and the red box says what to do next; the red box turns green when every question is graded. To change who grades, press **Change who grades**.

### Grade a question

1. Press **Go to grading**. The list shows every question; press **Grade** beside one.
2. **How to grade** says in two lines what to click. The box is open the first time, and folded after; press it to open it again.
3. **Read the answer, and click what applies.** What you click depends on the rubric's kind; the table below says which. Click an item again to take it back. The score is worked out from the items.
4. **An answer is graded when it turns green** and the line is gone. Full marks on a rubric that takes off points are not a grade until you click **Nothing to take off**.
5. When every answer is green, go on with the button in the **Grading status** panel, on the right.

| The rubric | An answer not graded yet shows | Click |
|---|---|---|
| **Takes off points,** starting from full marks | Full marks, and the line "Not graded yet: click Nothing to take off, or pick what to take off" | What to take off, or **Nothing to take off** for full marks, or **Zero** for 0 |
| **Adds points,** starting from zero | A dash, and the line "Not graded yet: click what the answer earns, or Nothing worth credit" | What the answer earns, or **Nothing worth credit** for 0 |

Every grade is saved as you go. If the computer cannot save a grade, for example because the disk is full, the page says **Not saved** and why, the answer counts as not graded, and the question stays open until the grade is saved.

**A typed answer** is shown as the student's own text. Any images the student added are shown with it. Click a picture twice to see it full screen; from the keyboard, press Enter on the picture, and Escape to close it.

**Keyboard, if you prefer:** with an answer selected, keys **1** to **9** press items 1 to 9; with suggestions shown, **A** accepts the AI's suggestion; **Enter** moves to the next answer; **←** and **→** move back and forward. A rubric item is pressed with its number or the space bar. With a screen reader, Enter on a rubric item that is not chosen gives it; on one that is chosen, Enter keeps it and goes to the next answer. To move without grading, use the right arrow key in focus mode. On any other button, **Enter** presses that button.

### Grading status

On Grade, this panel on the right takes the place of **Where am I?**

- **Where you are:** the question, and which answer of how many.
- **One button to go on:** **Next student** while answers are left, then **Next question**, then **Done: hand this question back**.
- **Not graded yet:** how many answers are left, for this question and for the whole assessment, and for each question in the list. Press the count to go to the next answer not graded. At zero it says **All graded**.
- **AI unsure:** how many answers the AI could not decide on. **Show unsure answers first** puts them at the top.
- **Back to the exam's board.**

The **×** folds the panel to a tab at the right edge; the tab opens the panel again.

### The AI's suggestions

With **Show AI suggestions** ticked, the items the AI suggests have an outline. Check each against the answer, then accept or change. An answer marked **AI unsure: check this** has no suggestion: grade it from the answer.

**How each score was decided** is recorded: by hand, a suggestion accepted for one answer, or suggestions accepted for all at once, and whether the AI suggested otherwise. The accept-all button says how many answers the button fills, and never touches an answer marked **graded by you**.

**Answers held for a possible name** go neither to the AI provider nor to an assistant grader; the instructor grades them.

### Changing a rubric

The instructor's **Change the rubric** scores every graded answer again by the new rubric; nobody grades again. A package already sent keeps the old rubric: make the package again if the assistant grader has not started.

**The same questions given before:** **Copy the rubrics from another assessment folder…** brings matching rubrics in as drafts, to check and approve.

### Sharing the grading

**Assistant graders** never get the assessment folder. For each one, press **Make <name>'s package** in that assistant grader's row: a zip in the `handoff` folder with that assistant grader's answers by number, the approved rubrics and the AI's work the instructor chose; no names. **Where packages go.** A package holds students' answers, so a package does not go by email. In your institution's secure storage (such as Box), keep one folder for the assessment, and inside that folder one folder for each assistant grader, shared by name with that assistant grader only. Put each package in that assistant grader's folder; the assistant grader puts the grades file in the same folder. GradeLoop does not check where a package goes.

What the instructor and an assistant grader each hold, do and are responsible for:

| | The instructor | An assistant grader |
|---|---|---|
| **Has** | The assessment folder, with every student record: students' submissions, class list, names, grades | Only a package: the answers to the questions assigned, by booklet number, with no names |
| **Does** | Every step in GradeLoop, and decides every score | Grades the questions assigned, and sends back the grades file |
| **Is responsible for** | Keeping the folder only where the institution allows student records; one copy of the class list; sending each assistant grader only their package; deleting the full scans (for an assignment, the files students handed in) and, in time, the folder | Keeping the package to themselves, and deleting the package once the instructor has the grades file |

If the answers were not checked for names, a student may have written a name in an answer; the package says so when it opens.

**Each assistant grader** installs GradeLoop, grades from the package and sends back a grades file. Each package holds `START_HERE.txt`, the assistant grader's guide to every step, from installing GradeLoop to sending back the grades. Bring in each grades file with the button **Bring in Sam's grades…**, which shows the assistant grader's name (with more than one, **Bring in an assistant grader's grades…**). If two people graded the same answer, the newer grade counts.

**Use the same release.** Ask assistant graders to install the release you have. A grades file made in 1.5.2 must be brought in with 1.5.2 or later: an older GradeLoop reads an answer given **Zero** as not graded.

**What assistant graders see of the AI's work** is the instructor's choice, made under **Who grades**: the typed reading and the suggested rubric items, the typed reading only, the suggested rubric items only, or neither. The choice is stated in each package and in the record of use. The instructor always sees both.

### What is recorded

**Every grade is recorded** in the assessment folder, `grading\results`, with who gave the grade, when, and how the grade was decided; a changed grade is added, never overwritten. An assistant grader's grades carry the assistant grader's name, and reach the assessment folder only when the instructor brings in the grades file.

### Return

Return prepares two separate things for your learning system, both from the assessment folder's `return` folder: **the grades**, imported in one step, and **each student's graded submission**, attached to that student's record. The list at the top says what is ready and what is still waiting. Press **Make the returns**.

**Answers not yet graded.** If any answer is not graded, Return stops. **Go back and grade** is the usual choice; **Make them anyway** is a deliberate step, recorded with your name and the time.

**When the returns are made,** the page says how many graded PDFs are saved, and in which folder. Open that folder in File Explorer (Finder on a Mac) to attach the PDFs. Once you have made the file for Canvas, the page says where that file is too.

**Hand in again** (assignments). For each student whose file you kept out and who must hand in again, Return shows an email ready to copy. Fill in the new date and who to contact. GradeLoop sends nothing: paste each email into your own.

### First: the grades

Return writes the grades in GradeLoop's standard form, `return\grades.csv`, for every learning system: one row for every student on the class list.

| Column | What the column holds |
|---|---|
| `student_id`, `name` | As on the class list |
| `status` | `graded` (every question graded), `partial` (some not graded yet) or `no_exam` (no submission from this student) |
| one column per question, named as in the assessment (`Q1`, `2(a)`, …) | The score, or empty if not graded |
| `total` | Filled in only when `status` is `graded` |

For example (invented students):

```
student_id,name,status,Q1,Q2,Q3,total
99001,Ada Example,graded,8,6,10,24
99002,Ben Sample,partial,7,,9,
99003,Cal Invented,no_exam,,,,
```

**To Canvas.** GradeLoop comes with a **transformer** for Canvas: the transformer turns `grades.csv` into a file ready to import into Canvas.
1. In Canvas, publish the assignment that holds the grades, then export the gradebook again.
2. Under **To your learning system**, choose that export, type the assignment's name and the course's address, and press **Make the file for your learning system**.
3. In Canvas, Grades, Import, choose `canvas_grades_import.csv` and check the preview before saving.

`grades.csv` lists every student, with a status. The Canvas file keeps only the students whose status is `graded`, because a blank cell in a Canvas import erases the grade already there.

**Another learning system.** Convert `grades.csv` to that system's import format yourself: a chat assistant can write the conversion from this description and a blank example of your system's import file. Give the chat assistant neither the real `grades.csv` nor the real import file, because both hold students' names, IDs and grades. `transformers\TRANSFORMERS.md` explains how to add a transformer to GradeLoop.

### Second: the graded submissions

For each student, one PDF: the student's own pages, the score and comment on every answer, and a cover with the total. They go to the learning system separately from the grades.

**In Canvas,** each graded PDF goes on the student's record, where the student sees the PDF beside the grade: in SpeedGrader, as a file in a comment; or, if your institution allows this and the assignment accepts file uploads, with **Submit for Student** in the Gradebook. With the course's address typed under **To your learning system**, GradeLoop also makes `canvas_pdf_manifest.csv`: for each student, the PDF to attach and the SpeedGrader link that opens that student's record. You attach the PDFs one student at a time.

**In another learning system,** return the PDFs in that system's own way.

**Finishing.** When the grades are imported and each student has the graded PDF, tick **Done** at the bottom of the page. The board and **Where am I?** then show it as finished. If you make the returns again later (a grade changed), the line turns red until you send the new grades and tick again.

**Keep the assessment folder** where your institution requires, for as long as the institution requires, then delete the folder.

## For assistant graders

This section is all you need to know to grade with GradeLoop.

**What you get.** The instructor puts a zip file, the package, in a folder shared with you by name in the institution's secure storage (such as Box). The package holds the answers to the questions you grade, by number, with no student names: a cut-out image of handwriting from an exam, or the text and images of an assignment. The package also holds the approved rubric for each question: a list of items, each worth some points, that are added or taken off. If the instructor chose, the package also holds the AI's typed reading of each answer and the rubric items the AI suggests. The AI only suggests: you decide every score.

### Grade

1. **Download the package** from the shared folder and **unzip the package** into a new, empty folder.
2. **Open the grading page:** in Google Chrome or Microsoft Edge, go to `http://127.0.0.1:8765/GradeLoop_grade.html`.
3. **Choose the unzipped folder** when the page asks for one, and press **Allow** when the browser asks. Your name comes from the package and goes with every grade you give.
4. **Check out a question.** The page lists your questions; press **Check out** beside one.
5. **Grade each answer.** Each answer is shown as the student gave it, with the rubric's items as numbered buttons below. **How to grade**, at the top, says what to click:
   - **A rubric that adds points** starts from zero: click what the answer earns, or **Nothing worth credit** for 0.
   - **A rubric that takes off points** starts from full marks: click what to take off, or **Nothing to take off** for full marks, or **Zero** for 0. The full marks shown at the start are not a grade until you click.
   - Click an item again to take it back. An answer is graded when it turns green. Every grade is saved as you go; if the page says **Not saved**, the page also says why.
   - **If the AI's suggestion is shown,** the items the AI suggests have an outline. Press **A** to accept them, or press items yourself. An answer marked **AI unsure: check this** has no suggestion.
   - Click a picture twice to see it full screen.
   - **Keyboard, if you prefer:** keys **1** to **9** press items 1 to 9; **Enter** moves to the next answer; **←** and **→** move back and forward.
6. **Go on with the button on the right.** The **Grading status** panel shows how many answers are not graded yet. Its button says **Next student**, then **Next question**, which hands the question back and opens your next one, then **Done: hand this question back**.
7. **Send back your grades:** when all your questions are done, press **Make the file with my grades**, below the list, and put that file in the shared folder the package came from. The file holds only your grades.

### Afterwards

Keep the package to yourself: never email the package or your grades file. Delete the downloaded package and the unzipped folder from your computer once the instructor has your grades file. If a rubric changes, the instructor puts a new package in your folder.

## The record of use

The record of use is the instructor's record of how GradeLoop was used on one assessment: what GradeLoop sent to an AI provider, when and to which AI provider, and every sign-off.

**You do not have to make the record.** GradeLoop writes the record each time you make the returns, and again when you tick **Done**. The record is one page, `record_of_use.html`, in the assessment folder.

**What the record shows.** Every sign-off, with name and time, among them the choice of what assistant graders see; and for each run of AI assistance: the date and time, Read or Suggest, the AI provider and model, how many answers were sent (by question and booklet number), how many Check for names held, and any calls that failed.

**The record stays with the instructor.** GradeLoop sends the record nowhere. The record lists booklet numbers, so keep the record with the assessment folder, under the same rules.

**To report a problem.** Press **Report a problem**, at the bottom right of every page, then **Yes, report a problem**. Reports go on GradeLoop's public GitHub page, where anyone can read them, and need a free GitHub account. Press **Copy the summary and open GitHub**: GradeLoop copies a short summary and opens GradeLoop's issue page in a new tab, where you paste the summary. GradeLoop sends nothing itself. Do not post a security or privacy problem there: use **Report a vulnerability**, on GradeLoop's GitHub Security tab, which only the maintainer sees. The summary holds GradeLoop's version, the browser, and for each run the step, the settings, the counts, the timings and any error messages, with numbers and email addresses masked. The summary holds no answers, no AI replies, no names and no booklet numbers.

## Security reports and institutional approval

GradeLoop is free software that runs on your computer. It is not a company or an online service, so it has no vendor security report (such as SOC 2). GradeLoop itself receives nothing; if you turn on AI assistance, answers with no names go to the AI provider you choose. What GradeLoop does is set out in its public code and in [VERIFYING.md](VERIFYING.md): a list of every claim GradeLoop makes about what it sends and stores, each with a check anyone can run. Because the assessment folder holds student records, run GradeLoop on a secure computer, managed by your institution's IT where that is offered, with the system and your browser kept up to date.

An institution reviewing GradeLoop can answer the institution's own questionnaires, such as the HECVAT, from the public code and VERIFYING.md. It is good to check whether your institution has a policy on which AI providers may receive student work.

The check-in shows these points above the signature, under **Before you sign**.

## Reference

This last part of the Help covers two topics you will not need every day: what is inside the assessment folder, and how an Amazon Bedrock account is set up for AI assistance. They are written here, at the end, so that the sections on the steps stay short.

### One folder for each exam

Only the instructor opens the assessment folder: to put in the scans and the class list, to find the file to publish, to find the files Return makes, and to keep or delete it at the end. Assistant graders never get the assessment folder. This section shows what each folder inside holds, and which hold students' names. Keeping the assessment folder safe is the instructor's responsibility (see **Who this Help is for**).


**Each assessment has one folder.** The check-in makes the folder; GradeLoop makes every folder inside, and every step opens the folder for you. Keep these folders outside the GradeLoop folder, so that a newer GradeLoop never touches them.

**The assessment folder holds student records** from the moment the class list and the students' work go in. Keep the assessment folder where your institution allows student records. If your Documents folder is copied to the cloud (OneDrive or iCloud), every file is copied there too, student records included: make them in a folder that is not synced unless your institution allows student records in that cloud.

| Folder | Who puts files there | What the folder holds | Student names? |
|---|---|---|---|
| `record` | Bring in your exam | Your prepared folder as brought, and its versions | No |
| `print` | Print | The print file and the box map | No |
| `publish` | Publish (assignment) | The student file, to upload to your learning system | No |
| `exam` | Print, or Publish | The record the later steps read | No |
| `classlist` | You, after the exam; for an assignment, Take in student files | The class list, or your learning system's export | **Yes** |
| `scans` | You, after the exam | The scanner's PDFs | **Yes** (front pages) |
| `submissions` | Take in student files (assignment) | The files students handed in, as downloaded, and their typed answers | **Yes** |
| `identity`, `kept` | Sort and match, or Take in student files | Who wrote which booklet or file; exams not yet named | **Yes** |
| `output` | Sort and match, or Take in student files | The answer pages without names, and the reports | No |
| `grading` | Sort and match, or Take in student files; then Grade and AI assistance | The answer pages by number; the rubrics, the AI readings, the grades | No |
| `gradescope` | Sort and match, if you grade in Gradescope | One PDF per student, to upload; delete once the upload is checked | **Yes** |
| `handoff` | Grade | Packages for assistant graders, and the grades files they send back | No |
| `return` | Return | The graded PDFs, `grades.csv`, and the file your learning system imports | **Yes** |

### Setting up Amazon Bedrock

This part is for the person who runs your institution's AWS (Amazon Web Services) account. That person sets Bedrock up once, before any instructor uses GradeLoop with Bedrock. If you are an instructor, give this part to that person.

Keep to this order. The key comes last, so no answer can be sent before every setting is in place. The commands for step 3 are in `VERIFYING.md`, under "What GradeLoop does not control".

1. **The account.** Use your institution's own AWS account, under your institution's agreement with AWS. The account often belongs to a group of accounts, an AWS Organization. The cloud team that runs the group can set limits for every account in the group, called service control policies. Ask the cloud team before you start.
2. **The Region and the model.** GradeLoop calls Bedrock in one of three US Regions: `us-west-2`, `us-east-1` or `us-east-2`. The model is named by a **US inference profile ID,** which starts with `us.`. AWS may run a call in any of several US Regions, the profile's **destination Regions**. The profile's details list them; write them down. Choose a model that can be used with data retention set to `none`. Claude Opus 4.8, which GradeLoop fills in, is one. Do not use a profile that starts with `global.`: a global profile can send a call outside the United States.
3. **Data retention set to `none`.** This setting decides what Bedrock itself keeps.
   - Set `none` in the Region GradeLoop calls **and in every destination Region**. A Region that nobody has set follows the model's own default, which may keep data.
   - Bedrock has two endpoints, `bedrock-runtime` and `bedrock-mantle`, each with a setting of its own. GradeLoop calls `bedrock-runtime`. Set both.
   - A project's setting overrides the account's. Every project, including the built-in project named `default`, must be at `inherit` or `none`.
4. **Model invocation logging off,** in each of those Regions. With logging on, Bedrock delivers a copy of each call to the account's own storage. Turning logging off does not change what AWS keeps; step 3 does that. CloudTrail, AWS's record of activity in the account, still notes the time, the caller, the model and the Region of each call, not the content.
5. **Access to the model,** in the Region GradeLoop calls and in the destination Regions. The first call to a model needs permissions that GradeLoop's own identity should not have, so an administrator makes that call, with a line of text and no student work. For some Claude models, AWS first asks for a description of the intended use. See [Amazon Bedrock model access](https://docs.aws.amazon.com/bedrock/latest/userguide/model-access.html).
6. **An identity for GradeLoop alone.** Create one IAM identity (a named user in AWS) for GradeLoop. Never use a person's login or the root account.
   - **Allow only what GradeLoop needs:** `bedrock:InvokeModel` on the `us.` profile and on the model in each destination Region; `bedrock:CallWithBearerToken`, for the use of a key; and, if you like, `bedrock:ListInferenceProfiles`, so that GradeLoop can show the account's list of models (without that permission, GradeLoop shows a list of GradeLoop's own). AWS's ready-made policy `AmazonBedrockLimitedAccess` allows far more.
   - **Deny the rest in so many words:** every `global.` profile, Bedrock outside the US Regions, `bedrock-mantle`, and any change to data retention.
   - These limits hold for this identity only. An administrator can still change the settings. A service control policy limits administrators too; AWS publishes one that refuses any retention setting but `none`: see [Amazon Bedrock data retention](https://docs.aws.amazon.com/bedrock/latest/userguide/data-retention.html).
7. **A check before the first call.** AWS's IAM policy simulator tells you what the identity may do, without calling a model. Check that the `us.` profile is allowed, and that a `global.` profile, a Region outside the US and a change to data retention are denied.
8. **The key.** Only now, make a Bedrock API key for that identity, with a short expiry that your institution chooses. A Bedrock API key is not an AWS access key pair; do not make an access key pair. The person who grades pastes the key into GradeLoop, and GradeLoop forgets the key when GradeLoop is closed. Treat the key as a password, and set the key to inactive when nobody is grading. AWS has two kinds of key, and recommends the short-term kind, which lasts at most 12 hours, for regular use: see [Amazon Bedrock API keys](https://docs.aws.amazon.com/bedrock/latest/userguide/api-keys.html).
9. **A written record.** Write down each setting, in each Region, with the date, the name of the person who checked, and the output of the commands. Check again when you change the model, because another profile can have other destination Regions.
10. **Anything more your security office requires.**

## If unsure

Stop and ask before pressing a button you are unsure of. **Where am I?**, the panel on the right of every page with an assessment open (or the tab at the right edge, when the panel is folded), shows what is done and what comes next. On Grade, the **Grading status** panel does. When you ask anyone for help, describe the problem in words, without student names or numbers, and never send a screenshot of a page that shows them.

**If a page cannot open or save your folder,** check that GradeLoop is open in Google Chrome or Microsoft Edge: only those two can read and write your folders. If it opened in another browser, paste `http://127.0.0.1:8765/` into Chrome or Edge.

## More help

**Reporting a problem.** Open an issue on GradeLoop's GitHub page, `https://github.com/GradeLoop/GradeLoop/issues`, and describe the problem in words: what you did, what you expected, and what happened. Name no student, and attach nothing from a real assessment: an issue is public.

For example:

> **Sort and match stops partway.** GradeLoop 1.5.2, Windows 11, Chrome. On Sort and match I pressed **Start**. The page stopped at "Reading booklet 12 of 40" and stayed there for ten minutes. I expected all 40 booklets to be read. The same happens on the demo exam DEMO 101, at booklet 3 of 12: recording attached.

**To help solve the problem.** Run the same step on the demo exam **DEMO 101** ("Demo Final (synthetic)"), which comes with GradeLoop in the folder `demo\DEMO101_exam`: twelve invented students, their scanned booklets and their class list. `demo\README.md` gives the steps, from Sort and match to returned grades. Often this alone shows what went wrong. If the problem happens on DEMO 101 too, the problem is in GradeLoop: record the problem on DEMO 101, and attach the recording to the issue.

**Screen recordings are looked at only if they are made on DEMO 101.** Nothing in DEMO 101 is real, so the recording may show any page. Never record your own. A problem in a step DEMO 101 does not cover (the check-in or Typeset) is described in words.

**For an assignment,** use the demo homework, `demo\DEMO101_homework`, in the same way: six invented students, with a `README.md` that gives the steps from the check-in to Return.

**Recording the screen** needs no extra software, and is clearest with your voice saying what you expected:

- **Windows:** press **Win + Alt + R** to start and stop recording the window in front (Xbox Game Bar; **Win + Alt + M** turns the microphone on). The video is saved in `Videos\Captures`.
- **macOS:** press **Shift + Command + 5** and choose **Record Selected Portion** or **Record Entire Screen**; stop from the menu bar. The video is saved on the Desktop.
- **Linux:** most desktops have a recorder: on GNOME, press **Print Screen** and choose the video option; on KDE, use Spectacle.

The full description of GradeLoop is in GradeLoop's README, on `https://github.com/GradeLoop/GradeLoop`. GradeLoop is provided as is, without support: reports are welcome and considered as time allows.
