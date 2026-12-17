<p><img src="docs/logo.svg" alt="GradeLoop" width="64"></p>

# Verification

**Verifying GradeLoop's privacy claims.**

For IT and security reviewers: what GradeLoop claims about student data, why each claim holds, how to check each claim yourself (from a two-minute read of the source to an automated browser run), and what GradeLoop does not control.

## Terms used here

- **Exam folder:** the folder on the instructor's computer that holds everything for one exam: the exam, the scans, the class list, the grading files and the returns. The instructor chooses the folder; GradeLoop's pages read and write the folder through the browser's File System Access API, with the instructor's permission.
- **The six steps.** GradeLoop takes an exam through six steps, each a page in the browser:
  1. **Author and Print:** the exam is typed up and printed as one booklet per student.
  2. **Sort and match:** the scanned pages are put back in order from the QR code on each page, and each booklet is matched to its student from the ID bubbles on its front page. No AI of any kind is used: the QR codes and the bubbles are read by ordinary image processing on the instructor's computer, and anything uncertain is shown to a person.
  3. **Check for names:** the local model (below) checks every answer for a name, a student ID or an email.
  4. **AI reader:** a frontier model (below) types out each handwritten answer and suggests which rubric items the answer earns. The instructor may skip this step and have every answer graded from the handwriting alone, for example where the institution approves no AI service for student work.
  5. **Grade:** the instructor writes and approves the rubric and the final answer for each question; then each answer is graded on screen, and a person decides every score.
  6. **Return:** one graded PDF per student, and the grades file for the learning system.
- **The three kinds of AI model**, as in the README. Each kind has its own purpose and is limited in what that kind of model may see:
  - **LLM chat assistant. Purpose: two functions, both optional:** (a) **typing up the exam** in Author and Print, from the instructor's own file or handwritten draft; and (b) **helping draft each question's worked solution and rubric** in Grade, which the instructor checks and approves. The chat assistant is any LLM chat assistant the instructor already uses (ChatGPT, Gemini, Copilot, Claude or another), in its ordinary window, with no API key. The chat assistant is given the exam only, never student work.
  - **Local model. Purpose: checking every answer for a name, a student ID or an email** in Check for names, before anything is sent anywhere. The local model is a small model (`qwen2.5vl:7b`) that Ollama runs on the instructor's computer. The local model sees student work, which stays on that computer.
  - **Frontier model, through an online AI service. Purpose: two functions, in the AI reader:** (a) **reading the handwriting (OCR):** typing out each handwritten answer, mathematics included; and (b) **grading suggestions:** suggesting which rubric items each answer earns. A person decides every score. A frontier model is one of the most capable AI models (for example Claude), called with the instructor's own API key, through an online AI service that the institution should approve for this kind of student work: handwritten exam answers with no name, student ID or booklet number attached.
- **Cut-out answer:** the image of one answer box, cut from one scanned page, with no name, student ID or booklet number on the image or sent with the image.
- **Held back, kept out:** an answer stopped by Check for names or by the AI reader's own check is *held back*; an answer the instructor clicks out is *kept out*. Neither goes to the AI service or to another grader; the instructor grades it from the handwriting.
- **Grader package, hand-back:** a grader package is a zip file the instructor makes for another grader (a teaching assistant, for example); the hand-back is the one file of grades the grader returns.
- **Learning system:** the course site that holds the class list and the grades, for example Canvas. **SIS ID:** the student-information-system ID in its class list.
- **Folder handle:** the browser's stored reference to a folder the user chose, which lets a page ask to open that folder again. A handle records the folder's location and the permission, never the folder's files.
- **Content-Security-Policy (CSP):** a rule carried by each web page that lists where the page may connect, load images from, post forms to and open frames from. The browser enforces the list: a fetch, image, form post or frame to an address the policy does not list is refused, whatever the page's code tries. A CSP does not restrict the page navigating itself or opening a new tab; GradeLoop's code does neither to an outside address (check B lists every address in the scripts).

## How GradeLoop is built

GradeLoop is a set of web pages and their libraries. A small starter program serves them to the browser from the instructor's own computer, at `http://127.0.0.1:8765`, which nothing elsewhere on the network can reach. There is no GradeLoop server elsewhere, no account and no sign-in. All processing happens in the browser and, for Check for names, in Ollama, on the instructor's computer.

![Where data goes](docs/where_data_goes.svg)

**Where student data goes.** Student data leaves the instructor's computer only when the instructor sends it, in four ways:

1. **To a frontier model, through the online AI service the instructor chooses, if the instructor uses the AI reader:** cut-out answers, one per call, with no name, student ID or booklet number (claim 6 lists everything a call carries).
2. **To another grader, if the instructor shares the grading:** a grader package with the cut-out answers to that grader's questions by booklet number, their typed readings and suggestions if the instructor lets graders see them (a setting for each exam, kept in the exam folder), the rubrics, the final answers and the grades so far, and no student names. The instructor sends the package, for example by email or a shared drive, and the grader works on the grader's own computer.
3. **To Gradescope, only if the instructor chooses to grade there instead:** one PDF per student, the whole booklet with a cover page naming the student, uploaded by the instructor.
4. **To the students and the learning system, after Return:** one graded PDF per student and the grades import file, with names, uploaded by the instructor.

The exam itself, with no student work, goes to the chat assistant if the instructor uses one in Author and Print or in Grade. One thing comes in: the libraries, at the first start, each file checked against its SHA-256.

## The claims

| # | Claim | Why it holds | Check |
|---|---|---|---|
| 1 | Each page can connect only to GradeLoop on the instructor's computer, with two exceptions, each in its own step. **Check for names** may reach Ollama on the same computer (`http://127.0.0.1:11434`). The **AI reader** may reach the online AI service the instructor chooses: the Anthropic API (`https://api.anthropic.com`), or Amazon Bedrock in one of three US regions (`https://bedrock-runtime.us-west-2.amazonaws.com`, `us-east-1`, `us-east-2`). GradeLoop cannot tell whose account an API key belongs to; using an account the institution approves is the instructor's responsibility. | Every page carries a CSP that lists exactly these addresses; the browser refuses any other. | A, B, D |
| 2 | No page loads images, posts forms or opens frames from outside, and no page loads scripts or fonts from outside. There are no analytics and no tracking. | Every page's CSP sets `form-action 'none'`, `frame-src 'none'` and `object-src 'none'`, and allows images, scripts and fonts from GradeLoop itself only. The policies also allow inline scripts, `eval` and WebAssembly, because each page is a single file and Sort and match runs Python in the browser (Pyodide, with NumPy and OpenCV). Text from files and from the AI service is escaped before display. | A, B |
| 3 | The local server listens on 127.0.0.1 only, answers GET (and HEAD) only, refuses anything else, never lists a folder, and writes no file. The server hands out any file inside the GradeLoop folder and nothing outside the folder; keep exam folders outside the GradeLoop folder, as HELP.md says, so that no student file is ever served. Any program or user on the same computer can reach the server; nothing elsewhere on the network can. | The starters' code: `start_GradeLoop.ps1` (Windows), and the same Python server in `start_GradeLoop.command` (Mac) and `start_GradeLoop.sh` (Linux). | B |
| 4 | Student data stays in the exam folder. The browser keeps only: the folder handles of the exam folder and of the grader package chosen last; the grader's own name; display settings; the AI reader's service, model ID and AWS region (never the key); the learning-system settings typed on Return (assignment name, course address); "Done" ticks; and, in each tab's session storage, a random id for the tab, so each tab keeps its own exam (gone when the tab closes). No cookies, no cache storage, no service worker. | Every call to a browser storage API in the code is listed by the check script, with file and line. | B, E, H |
| 5 | The API key for the AI service is kept in the page's memory only: never written to a file or to browser storage, and sent only to the chosen service. Closing or reloading the page forgets the key. | The reader stores the service, the model ID and the AWS region, never the key. | B, E, F, H |
| 6 | Only the AI reader sends student work to an outside service, and only cut-out answers, one per call. A Read call carries the prompt, the question's name and points, the question as printed (an image cut from the blank exam) and one cut-out answer. A Suggest call also carries the approved rubric, the instructor's final answer and the typed reading from Read, and sends each answer twice. No call carries a name, student ID, email or booklet number. Before sending, the instructor sees the prompt in full and what each call adds, can look at every answer and keep any out, and must confirm. On Amazon Bedrock the model ID must be a US cross-region inference profile (an ID that starts with `us.`, which Bedrock processes in US regions only). | The reader's code and its CSP. | A, B, C |
| 7 | **Check for names** runs on the instructor's computer and sends nothing out. The local model looks at every cut-out answer and holds back any answer in which the model reports a name, a number shaped like a student ID, or an email; a held-back answer is not sent until a person clears it. The model is fixed to `qwen2.5vl:7b`, which Ollama runs locally. Only the kind of thing the model saw is written down, never the text. Check for names is on by default; the instructor can switch the check off, and that choice is recorded in the exam folder, every change with its time. While it is on, neither Read nor Suggest sends an answer that has not been checked. After Read, the AI reader also checks every typed reading on the instructor's computer for an email, a number shaped like a student ID, its own [NAME], [ID] or [EMAIL] marks and, if added, the class list's names; a flagged answer is not sent to Suggest until a person clears it. Neither check is perfect for handwriting. Keep Check for names on whenever the AI reader is used: Check for names is the only automatic check before an answer is first sent. How well it does can be measured with `tests/check_for_names`: 92 invented answer boxes with planted names, IDs and emails and with traps, and `run_check.py`, which runs the same model, instruction and rule as the page, on the instructor's own computer. | The page's CSP allows only `127.0.0.1:11434` beyond GradeLoop itself. | A, C, H |
| 8 | An answer held back or kept out goes to no AI service and to no other grader: the instructor grades it. A grader package carries cut-out answers to that grader's questions only, and no student names. | The grader package is built from the answers not held back or kept out; the hand-back's grade for a withheld answer is ignored. | C |
| 9 | GradeLoop itself uses the internet only to fetch its libraries: 10 libraries and 3 licence texts (46 files) from the addresses in `lib_sources.json` (registry.npmjs.org, github.com and its download redirect, raw.githubusercontent.com, cdn.jsdelivr.net), at the first start, and again only if a file in `lib` is missing or fails its SHA-256. A file whose SHA-256 differs is not saved. After that GradeLoop runs with no network, except the AI reader. | `get_libraries.py` and the starters. | C, G |
| 10 | **Before an exam can be printed, every question is checked for a request for personal information, and the instructor signs off.** Fixed rules flag each question **firm** (a name, own or a partner's; a student ID or login; an email; a phone number; an address; a date of birth) or **soft** (health; family; finances; where a student lives or grew up; age; feelings and wellbeing; a personal account such as "describe a time when you"). The instructor then pastes a prompt, with the exam's questions filled in, into a chat assistant of the instructor's choice and pastes the reply back; GradeLoop refuses a reply that is blank, not in the set format, missing a question, or does not match this exam's questions. For each question either check flags, and for each page with no text layer, the instructor decides, by name and with the time. GradeLoop cannot prove that the reply came from a chat assistant; it records the reply as pasted. | The rules are one list, `RULES`, in `gl_question_check.js`, one comment per rule; a test checks that every rule has its line in the prompt. The prompt is `prompts/question_check.md` and names no service. The sign-off is written to the exam folder as `exam\question_check.json`: per question its fingerprint (SHA-256 of the text), both checks' flags and reasons, the decision, by whom and when, and the reply as pasted. | I |
| 11 | **Print's approval is refused until every flagged question is resolved, and again whenever a question changes.** The gate refuses when there is no sign-off, the chat assistant's reply is missing, a question has been added, removed or changed since sign-off, a flagged question has no decision or is marked "changed", or a question kept with "never send its answers" has a box no longer graded by people only. That choice marks the question's answer boxes people only, and the AI reader never sends a box graded by people only, to read or to suggest. | One gate, `QC.gate` in `gl_question_check.js`, called by `questionGate()` at the top of Print's approval in `GradeLoop_print.html`, before anything is built or written; `exam\approval.json` is written in one place only. The AI reader chooses the answers it sends in one function, `planWork` in `GradeLoop_reader.html`, which skips every box marked `people_only` in `exam.json`. | I |
| 12 | **GradeLoop reports to the instructor, and to no one else.** On demand, GradeLoop writes `record_of_use.html` into the exam folder: for every AI reader run, when, which step, which service and model, the answers sent (by question and booklet number), the answers held back by Check for names or kept out, and every failed call with its error; and every sign-off (Author's content approval, the question check, Print's approval). The record stays on the instructor's computer; GradeLoop sends it nowhere. **Copy for a bug report** gives a summary built only from an allowed list of fields (version, browser, step, settings, counts, timings, error messages with numbers and email addresses masked), with no answers, AI replies, names or booklet numbers. | `gl_record_of_use.js`: the record is built from the files GradeLoop already keeps in the exam folder (`grading\ai\log`, the approvals, `exam\question_check.json`); the record page carries a CSP of `default-src 'none'`, so it runs no script and loads nothing; the summary's allowed list is one constant, `SUMMARY_FIELDS`. | J |
| 13 | **No page sends any image of the front page or the identity pages, or of the name and ID boxes, to an online service.** The AI reader cuts each answer from the answer pages only: the identity pages (the front page, and page 2 with the signature) are left out of the pages it reads, and each cut-out is the area of one answer box. Only the AI reader can reach an online service (claim 1). | One rule for the answer pages, `gl_answer_pages.js`, used by every page that writes, cuts or returns them: `answerPages` (line 16) lists the booklet pages an answer-page PDF holds, leaving out every page in `exam.identity`, and `bodyPage` (line 22) gives the PDF page that holds a box, or none for a box on an identity page. Sort and match writes each exam's answer pages in `buildBody` (`GradeLoop_scan_in.html:98`): page 1 is a cover with the booklet number only (line 107), then only the pages `answerPages` lists (line 110); those files are what the grading folder holds (`grading\bodies`, copied at line 685). The AI reader takes each box's page from `bodyPage` (`GradeLoop_reader.html:327`), and cuts nothing for a box with no page (line 328); the cut-out is the box's own rectangle with a 2 mm margin (line 335). The AI reader opens an exam folder or a grading folder only, never a grader package (line 173). | K |

## How to check

Each check is independent. Checks A, B and G read files; checks C to F are done by hand in the browser; checks H, I, J and K are automated. Run them on the demo exam (`demo/README.md`), which has invented students only.

**A. Read the policies (2 minutes).** Open any page's source (for example `GradeLoop_reader.html`) and find the line `http-equiv="Content-Security-Policy"`. Its `connect-src` lists where the page may connect.

**B. Run the check script (5 minutes; Python 3.8 or later, nothing to install).** From the GradeLoop folder: `python tools/check_privacy.py` on Windows, `python3 tools/check_privacy.py` on a Mac or Linux.

The script reads the source and reports four things: where each page may connect (from its CSP), every call to a browser storage API, what the local servers do, and every web address in the scripts. The report ends with PASS or FAIL. FAIL means a page may now connect, load images or open frames somewhere not on the list in claim 1, a page no longer sets `form-action`, `frame-src` or `object-src` to `'none'`, the code calls a browser storage API for something not on the list in claim 4, or a starter's server changed. The script checks these lists by reading the source; it does not test claims 5 to 8. We run the script before every release.

**C. Switch the network off (15 minutes).** Start GradeLoop once with the network on (the first start fetches the libraries). For Check for names, install Ollama and run `ollama pull qwen2.5vl:7b` beforehand (about 6 GB). Then switch the network off and run the demo exam from Sort and match to Return, following `demo/README.md`. Everything works except the AI reader and the instructor's own chat assistant, which need the network.

**D. Watch the network (15 minutes).** In Chrome or Edge, open the developer tools (F12), choose the Network tab, tick "Preserve log", and run the demo. Every request goes to `127.0.0.1`. If you use the AI reader, the only other address is the AI service, and only when you press Send or Test the connection (which sends one short line, no student work).

**E. Look at what the browser kept (5 minutes).** After running the demo, in the developer tools choose the Application tab and look under Local storage, Session storage, IndexedDB, Cookies and Cache storage for `http://127.0.0.1:8765`. Compare with claim 4.

**F. The API key.** In the AI reader, paste any made-up key, change the model ID, then reload the page. The key box is empty, and the Application tab (check E) shows the service, model ID and region only.

**G. The libraries.** `python get_libraries.py --check` (or `python3` on a Mac or Linux) checks every file in `lib` against its SHA-256 and downloads nothing.

**H. Run our browser test (about 3 minutes; Node 18 or later).** Run the test from a copy of the GradeLoop folder, since `npm install` adds `node_modules` and `package.json` to the folder it runs in:

```
npm install playwright@1.63.0
npx playwright install chromium
node tests/check_no_data_kept.js
```

Add `--show` to watch the run on screen, `--keep` to keep the browser profile and look through it yourself, and `--plant` to test the test: the test then stores two demo students' details in the browser before the end, and the run must FAIL and say where it found them.

**I. Run the question check test (1 minute; Node 18 or later).** From the GradeLoop folder, with `lib` present (the first start fetches it): `node tests/check_question_check.js`. The test runs the rules on a practice set of invented questions, checks that every rule has its line in the prompt, refuses replies in each wrong format, runs the gate on the demo exam (no sign-off, a flagged question without a decision, a question changed after sign-off, a question kept with "never send its answers" whose box is not people only, and a correct sign-off), and checks that the AI reader never sends a box graded by people only. The run ends with PASS or FAIL.

**J. Run the record of use test (1 minute; Node 18 or later).** From the GradeLoop folder: `node tests/check_record_of_use.js`. The test builds a record from a copy of the demo exam with a simulated AI reader run, plants a name, a student ID and booklet numbers, and checks that none of them reaches the bug-report summary. The run ends with PASS or FAIL.

**K. Run the identity pages test (1 minute; Node 18 or later).** From the GradeLoop folder, with `lib` present: `node tests/check_identity_pages.js`. The test runs Sort and match's `buildBody` and the answer-page rule (`gl_answer_pages.js`), as written, on an invented booklet with the demo exam's layout whose front page and page 2 say IDENTITY: the answer-page file holds no identity page, every answer box is cut from its own answer page, and a box placed on page 1 or 2 gets no page at all. It also fails if any page carries its own copy of the rule. The run ends with PASS or FAIL.

## Our own test, and its results

`tests/check_no_data_kept.js` (check H) is the test we run. The test serves the GradeLoop folder on the test machine, GET only, on its own port (8799), opens a fresh Chromium profile, and refuses and records every request to any address other than that machine. The test then runs the demo exam from Sort and match to Return: matching a booklet to its student by hand, Check for names, rubrics, grading, a grader package and its hand-back, Return and the grades file for Canvas. In the AI reader the test types a made-up API key but sends nothing. Afterwards the test reads everything the browser kept, closes the browser, and searches every file of the browser profile for every name, student ID, SIS ID and login in the demo class list, and for the made-up key.

The test checks claim 4, the storage part of claim 5, and claim 7 with staged replies. The test does not exercise the CSPs themselves (checks A, B and D do), Author and Print, or any call to an AI service.

Two things in the test stand in for real ones:
- **The exam folder.** A real exam folder is a folder on the instructor's disk, chosen with a click. A test cannot click a folder picker, so the test gives the page the browser's own private file system instead and copies the demo exam into it, straight from disk, not through the browser's cache. That one folder is where student data belongs, so the search leaves that folder out.
- **The local model.** The test needs no GPU and no Ollama: the test answers the page's calls to Ollama with staged replies, one of which reports a name. Everything the page does with the replies (holding back, clearing, recording) is real.

Result for GradeLoop 1.0.0, 12 December 2026:
- Requests: 157, all to the test machine: 106 to the test's GET-only server and 51 to the local model's address, answered by the staged replies. No request to any other address was attempted.
- What the browser kept: the exam folder's handle, the grader's own name, one display setting, the AI reader's service, model ID and region, and the Canvas assignment name and course address. Nothing else: no session storage, cookies, cache storage or service worker.
- Search of the browser profile (about 80 files, 12 MB) for the 60 names, IDs and logins of the 12 demo students, and for the made-up key: no match.
- With `--plant`, the same search found the planted details in local storage and in cache storage, and the run failed, as it should.

**The question check, measured before release (GradeLoop 1.1, 15 December 2026).** GradeLoop's certifier wrote 38 invented exam questions, with the expected answer for each, before the question check was built, and kept them from its builder; the set's SHA-256 and the time it was fixed (06:52 PST, one minute before the check's first commit) are in the certification record. Nine questions ask for something firmly identifying (a name, a partner's name, a student ID, an email, a phone number, an address, a signature, or part of a student ID or name), eleven invite personal matters (health, family, money, where a student lives, how a student feels), and eighteen only look similar ("name the law", "identify the component", a memory address, the format of an email address). The pass mark, set before the run: no firm question missed, at most one personal-matter question missed, at most three false alarms.

| Chat assistant used with the rules | Firm questions missed | Personal-matter questions missed | False alarms |
|---|---|---|---|
| Claude, Opus 5.5 | 0 of 9 | 0 of 11 | 2 of 18 |
| Gemini (model not recorded) | 0 of 9 | 0 of 11 | 2 of 18 |
| The rules alone (no pass mark) | 2 of 9 | 4 of 11 | 1 of 18 |

The rules alone miss indirect wording, which is why the chat assistant's reading is required and the instructor signs off on every flag. Results with another assistant may differ.

## Questions IT reviewers ask

**Does GradeLoop need administrator rights?** Not on Windows or Linux. GradeLoop is a folder: unzip the folder anywhere the instructor can write. On a Mac, installing Python once needs an administrator password. On Windows the starter runs Windows PowerShell for its own window only (`-ExecutionPolicy Bypass` applies to that process, not to the computer's policy); the script is not signed, so a computer whose execution policy is set by Group Policy (for example AllSigned) will refuse the script. Ollama, for Check for names, is a separate install.

**What does GradeLoop open on the network?** One port, 8765, on 127.0.0.1 only, while the starter's window is open (claim 3). Closing the window closes the port. Ollama listens on 127.0.0.1:11434 by default.

**What does GradeLoop write, and where?** The first start writes the libraries into the GradeLoop folder's `lib` folder (on Windows the download is unpacked in the system's temporary folder, which is then deleted). Everything else GradeLoop writes goes into the exam folder the instructor chose. The browser keeps the few items in claim 4. GradeLoop installs no service and changes no setting outside its own folder.

**Where is student data, and who deletes it?** On the instructor's computer, in the exam folder; GradeLoop keeps no other copy. Copies the instructor sends (grader packages, Gradescope uploads, returns, the learning-system file) and what the AI service keeps are outside the exam folder; see "What GradeLoop does not control". The instructor deletes the exam folder when the institution's retention period ends.

**Is anything logged?** Each step writes its own record into the exam folder. For the AI reader that record is in `grading\ai\log`, one file per run: a first line for the run (the step, service, address and model, how many answers it sends, and how many the check for names held back), one line per call (the time, service, address and model, the booklet number, the text sent, a SHA-256 of each image, and the reply in full), and one line per call that failed (the booklet number and the error). On request, the instructor's **record of use** (`record_of_use.html` in the exam folder) is built from these files and the approvals; it is a page with no script, written only to the exam folder, and its bug-report summary holds only the fields listed in `SUMMARY_FIELDS` in `gl_record_of_use.js` (no answers, no AI replies, no names, no booklet numbers). GradeLoop logs nothing anywhere else; the AI service and Ollama keep their own logs under their own terms. Python's file server, on a Mac or Linux, prints each request line in its window and keeps no log file.

**How are the libraries trusted?** Claim 9 and check G.

**How do updates arrive?** Only when the instructor downloads a new version. GradeLoop never updates itself and never checks for updates.

**How do I know my copy is the released one?** Each release on GitHub is tagged and lists the SHA-256 of its zip file; compare the zip you downloaded with `Get-FileHash` (Windows) or `shasum -a 256` (Mac, Linux).

**Does GradeLoop work without a network?** Yes, after the first start, for every step except the AI reader (check C).

**What does the AI service receive and keep?** What a call receives: claim 6. What the service keeps: "What GradeLoop does not control".

**What happens to the API key?** Claim 5 and check F.

**Who can see the exam folder?** Whoever can open that folder on that computer. GradeLoop adds no access of its own. The browser asks the instructor's permission to open the folder, unless the instructor chose "Allow on every visit". The stored folder handle belongs to the address `http://127.0.0.1:8765`, so do not run other local web servers on port 8765, and do not choose "Allow on every visit" on a shared computer.

**How do I report a security problem?** See [SECURITY.md](SECURITY.md).

**What if personal information about a student was sent to an AI service?** The instructor follows [INCIDENT.md](INCIDENT.md): stop sending, keep the record, report it to the institution the same day, and find the cause before sending again.

## What GradeLoop does not control

- **The AI service.** What the service keeps of what is sent is set by the service and the institution's agreement with the service, not by GradeLoop. Use the AI reader only with a service your institution approves for this kind of student work (handwritten exam answers with no name, student ID or booklet number attached). Before each run the reader asks the instructor to confirm that the service is one the institution allows for student work.
  - **Amazon Bedrock:** Amazon's data retention page says Bedrock's data retention setting is set per Region, for the account or a project, and applies only in the Region where it is set; under the setting `default`, AWS may keep inputs and outputs for abuse detection; under `none`, Bedrock writes no inputs or outputs to lasting storage, except content that automated systems flag as possible child sexual abuse material ([Amazon Bedrock: data retention](https://docs.aws.amazon.com/bedrock/latest/userguide/data-retention.html)). Amazon's page on geographic cross-Region inference adds that data stored for abuse detection is stored in the destination Region ([Amazon Bedrock: Geographic cross-Region inference](https://docs.aws.amazon.com/bedrock/latest/userguide/geographic-cross-region-inference.html)). GradeLoop's precaution: set `none` in every Region the model's US inference profile can route to, and keep model invocation logging off in the AWS account. The account's administrators set both, not GradeLoop. To read the setting in each Region, an administrator runs this command (PowerShell, AWS CLI version 2, credentials for the institution's account; it reads settings only and makes no model call). It lists every destination Region of the active US inference profiles called from the three Regions the AI reader can call, then each Region's setting; every Region must read `none`:

    ```powershell
    $src = "us-west-2","us-east-1","us-east-2"
    $dest = @{}
    foreach ($r in $src) {
      $ids = aws bedrock list-inference-profiles --region $r --type-equals SYSTEM_DEFINED --query "inferenceProfileSummaries[?status=='ACTIVE' && starts_with(inferenceProfileId, 'us.')].inferenceProfileId" --output text
      foreach ($id in ($ids -split '\s+' | Where-Object { $_ })) {
        $arns = aws bedrock get-inference-profile --region $r --inference-profile-identifier $id --query 'models[].modelArn' --output text
        foreach ($a in ($arns -split '\s+' | Where-Object { $_ })) { $dest[$a.Split(':')[3]] = $true }
      }
    }
    "Destination Regions of all US profiles: " + (($dest.Keys | Sort-Object) -join ", ")
    foreach ($d in ($dest.Keys | Sort-Object)) { "$d : " + (aws bedrock get-account-data-retention --region $d --output text) }
    ```

    A Region that does not read `none` is set with `aws bedrock put-account-data-retention --mode none --region <Region>`. HELP.md, "Setting up Amazon Bedrock", gives the same steps and a stronger safeguard: a policy that denies Bedrock model invocation in every Region not set to `none`.
  - **The Anthropic API:** GradeLoop sets no processing region; where data is processed and how long the data is kept follow the account's agreement with Anthropic. Anthropic's zero data retention arrangement cannot be used with GradeLoop: Anthropic's page says that an organization with that arrangement cannot call the API directly from a browser, which is how GradeLoop calls it ([Anthropic: API and data retention](https://platform.claude.com/docs/en/build-with-claude/api-and-data-retention)). So with GradeLoop the Anthropic API runs under Anthropic's standard terms (HELP.md, "What the AI service keeps"), and Bedrock with the setting `none` is the only zero-retention route GradeLoop supports today. The key is used directly from the browser page, which the API marks with the header `anthropic-dangerous-direct-browser-access`; use a key limited to this purpose and revoke the key after the run.
  - **Another service** is added to the reader together with its address in the reader's CSP; `tools/check_privacy.py` then lists that address, and fails until the address is added to the script's allowed list, so the change is always visible to a reviewer.
- **The computer.** The exam folder is an ordinary folder on the instructor's computer. Its protection (disk encryption, screen lock, backups, who else uses the computer) is the computer's. If the exam folder is inside a folder synced to the cloud (OneDrive, iCloud, Box Drive), every file in the exam folder, student records included, is copied to that cloud.
- **The browser.** Browser extensions the instructor has installed can read any page, GradeLoop's included. Browser features that send page text to the browser's maker, such as enhanced spell check or page translation, should be off in the profile used for GradeLoop. Use a browser profile without extensions or features you do not trust.
- **Copies the instructor makes.** Files copied or sent out of the exam folder (grader packages, returns, files sent by email, a shared drive or a USB stick) are outside GradeLoop. A grader keeps an unzipped package on the grader's own computer.
- **Gradescope, if chosen.** After Sort and match the instructor may grade in Gradescope instead. GradeLoop then makes one PDF per student, the whole booklet with a cover page naming the student; Check for names and the AI reader do not apply on that route, and what happens in Gradescope is under Gradescope's terms.
- **Ollama.** Check for names uses Ollama, installed separately by the instructor. GradeLoop sends answers to Ollama on the instructor's computer only, and asks for the local model `qwen2.5vl:7b` only. Ollama's own behavior is set by Ollama and its settings.
