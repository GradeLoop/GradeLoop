**Internal: not for publication.** GradeLoop project working document.

# GradeLoop 1.4: the release interface (proposal, step 1, no code)

**Written:** Monday 21 December 2026, by the GradeLoop Builder, on branch `work/release-next` from `v1.3` (`d9a4251`).

**For:** the coordinator to agree in writing; the Certifier to seal against; André Knoesen to rule on the choices in section 6.

**Governing:**
- the rulings register, E35 to E58, with A1 to A6 and the U rules of the 1.2 walk;
- the plan, `GRADELOOP_NEXT_RELEASE_PLAN_2026-12-21.md` (items P1 to P10, G1 to G14);
- `GRADELOOP_1.2_WALK_FINDINGS_2026-12-20.md`, sections 1 and 3;
- `docs/GRADELOOP_TODO.md` item 4;
- `docs/INTAKE_INTERFACE.md`, revision 11, as released in 1.3.

Line numbers are those of `d9a4251`.

**Terms.**
- *The board:* the exam's own page, on the check-in (`GradeLoop_checkin.html#board`), with its loop and Continue.
- *Where am I?:* the panel `gl_workspace.js` draws on each step page.
- *Prepared route:* an exam whose check-in says `exam.source: "prepared_folder"` (E17, E25); *Author route*, the other.
- *Version 1 certified:* `record\v1\exam_record.json` exists and the last run for the latest version in `record\certifications.json` is `ok` (interface section 4.3).
- *A hook:* an element, attribute or record field the Certifier's runner drives or reads; it is named here and kept.

**The release:** GradeLoop **1.4**, brought forward (E56). The release commit sets `gl_version.js` to 1.4 and adds GOVERNANCE's 1.4 row (the late-March spring release then needs a number of its own: section 6, C1). It is built and certified as one release, not piecemeal.

---

## 1. One end-to-end path (the test that would have caught P1)

**`tests/check_release_path.js`** (new; Playwright, one worker).

It starts at the door with the browser's storage cleared and reaches the print file of a prepared folder using **only the pages' own buttons and links**: no typed address, no `page.goto` after the first. Its steps:
1. The door (`index.html`): choose the exams folder, then "Start a new exam".
2. **The check-in:** "How does your exam come in?" (prepared folder), "What is it?" (exam), the services, the privacy level, the AI choice; Register; sign the agreement.
3. **The board:** Continue. It must open **Bring in your exam** (P1).
4. **Bring in your exam:**
   - choose the prepared folder (the demo's own files, as `tests/intake_demo.js` makes them);
   - Continue, These are right: continue;
   - Approve, with the name coming from the check-in (P9);
   - GradeLoop's check of its own files passes.
5. **Its Continue** (`#stepNext`, the continue bar every step page has) must now name **Proof** and open Print (P1).
6. **Print:** Continue, Make the proof, Approve and make the print file.
7. **The checks along the way:**
   - at every page: the header's Where am I? opens and names the same step as the board (P4, E58);
   - at the end: `exam\exam.json` exists, and the board names the next step after the print file.

**Planted faults the test must fail on:** the board's Continue opening Print on a prepared folder before version 1 is certified; the intake page without Where am I?.

---

## 2. Authoring part, P1 to P10

### P1. The board's Continue on a prepared folder

**Root cause.** The loop has one step for the whole authoring stage, `author`, whose page is fixed:
- `gl_workspace.js` line 59: `{ id: "author", ..., page: "GradeLoop_print.html" }`.
- **Done:** `examStatus` marks it from the Author route's files only. Line 545: `done: !!src`, where `src` is `source\exam_pages.pdf`. Line 547: the print file. Its `href` is `PAGES.print`.
- **Nothing reads the route or the intake's record.** Neither `examStatus`, `hereStep`/`continueStep` (lines 95 and 202) nor `nextStep` (line 944) looks at `checkin.json`'s `exam.source` or at `record\`.
- **The result:** on a prepared folder, "Exam written and checked" is never done until Print has written `source\exam_pages.pdf`, and every Continue (the board's, line 785 of `GradeLoop_checkin.html`, and each page's `#stepNext`) opens Print. That includes before Bring in your exam has made version 1.
- **The pages:** Print, opened then, finds no version and drops to its folder screen. The intake page (`GradeLoop_intake.html`) is not in `PAGES` (`gl_workspace.js` line 442), so no step can name it.

**Behaviour proposed** (`INTAKE_INTERFACE.md` section 1; E19, E25; HELP line 91):
- **Before version 1 is certified:** on the prepared route, the authoring step's page is **Bring in your exam**. The board's Continue, Where am I?'s link and every `#stepNext` open it, and the step's line reads "Bring in your exam: the folder, the answer units, one approval".
- **Once version 1 is certified (the last run of the latest version `ok`):** the next line is the Proof and its page is Print.
- **The zip screen:** it gains the way on, a quiet link "Go on to Proof" (`#toPrint`, `href="GradeLoop_print.html"`). The zip itself stays optional.
- **The Author route:** unchanged.

The fix is one level up: the step's page and its done test come from the route, in `examStatus`, and every Continue reads that one answer. There are no special cases in each Continue.

**Hooks:**
- `PAGES.intake = "GradeLoop_intake.html"`;
- `examStatus(...).items`: on the prepared route, a line `{ id: "intake", step: "1a", href: PAGES.intake, done: <version 1 certified> }` in place of "Exam written and checked";
- the board's `#bContinue` text "Continue: Bring in your exam" / "Continue: Author and Print";
- `#stepNext`'s `href`;
- `#toPrint` on `intake-zip`.

**Tests:**
- the path of section 1;
- `check_step_pages`, new checks: the board on a prepared folder at three states (no version; version 1 not passing; version 1 certified) gives Bring in your exam, Bring in your exam, Proof;
- the Author route as 1.3 (unchanged checks pass).

### P2. The privacy Level (E34, E53)

**Root cause.** Two places.
- **Switching off:** under Maximum, every protection switch is drawn disabled (`GradeLoop_checkin.html` line 391, `disabled: max`). So a protection cannot be switched off under Maximum at all, and the instructor has to find the Level box first.
- **Switching back on:** the rule is one way. `gl_checkin.js` line 141 turns every protection on when Level is Maximum, and `GradeLoop_checkin.html` line 420 does the same on choosing Maximum. Nothing sets Level back to Maximum when all five are on, so Level stays "Custom" with every protection on (the 1.3 walk's F2).

**Behaviour proposed (E53, as ruled):**
- The switches are always enabled.
- Under Maximum, switching one off moves Level to Custom, recorded as now (the check-in's change record). There is no lock (A6).
- Switching all five back on shows Maximum again.
- The rule lives in one place, `GLC.settle` (`gl_checkin.js`), as a two-way rule: Level is Maximum exactly when all five are on. The page draws from it.

**Hooks:** `#pr_level`'s value; each `[data-p="privacy.<key>"]` switch is enabled; `checkin.json` `privacy.level`.

**Tests (check_checkin):**
- Maximum, switch one off: Level Custom, the switch off, the change recorded;
- all five back on: Level Maximum;
- Custom with four on, then the fifth on: Maximum;
- the meter and badge follow.

### P3. Formulas on the approval page

**Root cause.** KaTeX is loaded on the intake page (`GradeLoop_intake.html` line 117), but only for the gate's maths check (`gl_intake.js` line 213, `renderToString` thrown away after the check). The approval table is built as escaped text:
- line 385: `${esc(fa)}` for the final answer;
- `sentenceList(r.items)` for the grading items.

Nothing renders the `$...$` in it. The page also links no KaTeX stylesheet (line 8 links only `gl_style.css`), so rendered maths would also need `lib/katex/katex.min.css`.

**Behaviour proposed:**
- **Where maths renders:** in the final answers and grading items on the approval screen, and in the answer-unit screen's words where they are shown, rendered with KaTeX in Print's options.
- **What is not touched:** the text stored is never changed, only what is shown.
- **One helper:** `GLI.mathHTML(text)` gives the escaped text with each `$...$` and `$$...$$` rendered. A formula KaTeX cannot read is shown as written, with the gate's own finding.

**Hooks:** `#approveBody td .katex` present for a unit whose final answer holds `$...$`; the page links `lib/katex/katex.min.css`.

**Tests (check_intake_page):** the ZZ999 folder's `$R = V/I$` shows as rendered maths (a `.katex` element) and its text is unchanged in the version.

### P4. Where am I? on Bring in your exam

**Root cause.**
- `whereInit` builds the button only on a page that `here()` knows: `gl_workspace.js` line 719, `if ((!here() && !onCheckin()) ...) return`.
- `here()` (line 684) knows only the pages in `PAGES` (line 442), which has no intake page.
- `PAGE_STEP` (line 445) and `DATA` (line 447) have no entry for it either.

**Behaviour proposed:** Bring in your exam has Where am I? like every step page, with its step lit and its data badge ("No student work on this page"). It comes with P1's `PAGES.intake`, the same one entry used everywhere.

**Hooks:** `#glwBtn` and `#glwPanel` on `GradeLoop_intake.html`.

**Tests:**
- `check_step_pages`: every step page, the intake page included, has `#glwBtn`, and its panel names the board's step;
- the path of section 1.

### P5. Rubric scoring, and who solved and drafted, from the prepared folder (E49; B5c)

**Root cause.** This was not built in 1.3 (E49 moved it). The check-in asks rubric scoring and who solves and drafts on every route (`gl_steps.js` prefill and `gl_checkin.js` REQUIRED), though on the prepared route the folder already says them.

**Behaviour proposed (the 1.2 walk, 06:51):**
- On the prepared route, the check-in does not ask rubric scoring or who solved and drafted.
- The intake reads them from the folder: the rubric's kind A/B (`GLI.gate`'s `kind`) and the notes section's "solved by" / "drafted by" lines (input spec 0.6, section 2).
- The intake shows them on the approval screen for the instructor to confirm.
- The check-in asks only what the folder cannot say.

**Hooks:** the check-in page `grading` has no scoring row on the prepared route (`[data-p="grading.scoring"]` absent); `exam_record.json` gains `rubric_kind` and `solved_by`, `drafted_by` (section 6, C4).

**Tests:** check_checkin (asked on Author, not on prepared); check_intake_page (kind and solver shown and recorded).

### P6. The agreement page (the 1.2 walk, 07:00 to 07:05)

**Root cause.** These are wordings, ruled and not built.

**Behaviour proposed:**
- a reminder at the top, "Check every line and change what is wrong.";
- "GradeLoop will send … with no names to <service>";
- "Keep a record of use" says what it is and where it is written (`record_of_use.html` in the exam folder);
- one name for the document, **agreement**, everywhere: the page, the board, HELP. There is no "service contract".

**Hooks:** `#agreementReminder`; `GLC.agreementLines(...).will` text; a grep of served files for "service contract" finds nothing.

**Tests:** check_checkin (the lines); a words check in check_step_pages (no "service contract").

### P7. Model lists from the service (E49)

**Root cause.** The lists are fixed in code: `GLC.MODELS` and `AI_SERVICES` in `gl_checkin.js`, and the reader's own list.

**Behaviour proposed:**
- the model list comes from the service;
- the "type its ID" box stays;
- the fixed list remains only as the fallback when no list can be had.

The check-in holds no key, so the list can be fetched only where a key is typed: section 6, C5.

**Hooks:** `[data-f="ai_<kind>_model"]` list source attribute `data-from="service"` or `"fallback"`.

**Tests:** a simulated service that lists two models: both offered; no answer: the fallback with the line saying so.

### P8. HELP: choosing an AI service (E49)

**Root cause.** It was not written.

**Behaviour proposed:** a short HELP section that covers:
- what each service is;
- who pays;
- what is sent (no names);
- setup and pricing only as dated links to the providers' own pages.

It contains nothing that goes stale.

**Hooks:** HELP anchor `#choosing-an-ai-service`.

**Tests:** a words check (the section exists; each link has a date).

### P9. The approver's name, once, from the check-in (the 1.2 walk, 09:44)

**Root cause.** Each approval asks for the name again:
- the intake (`#intakeBy`, prefilled but editable; `GradeLoop_intake.html` line 387);
- Print's `f_by` (`gl_steps.js` line 67);
- Grade's `rBy` (line 122).

The 1.2 walk recorded "andre" typed in place of the check-in's name.

**Behaviour proposed:**
- The name shown is the check-in's `persona.name`, read-only, with "Not you? Change it at the check-in." as a link.
- An exam with no check-in keeps a typed field (E15).

**Hooks:** `#intakeBy`, `#f_by` and `#rBy` read-only with `data-from="checkin"`.

**Tests:** check_intake_page, check_step_pages (read-only, value equals the check-in's name).

### P10. The layout code (E42)

**Root cause.** `GradeLoop_print.html` line 1076: `layout = sha(srcBytes + formulas + box geometry + scratch)`.
- `srcBytes` is the exam pages PDF that Print itself has just saved, and pdf-lib writes the save time into it (CreationDate and ModDate).
- So the same layout gets a new code each time it is made.
- This is why the 1.3 replay test (R2) had to leave `layout` out.

**Behaviour proposed:** the layout code is a hash of what decides the layout, never of a saved file's bytes:
- **the version:** the version fingerprint on the prepared route, or `source\` text and figure bytes on the Author route;
- **the geometry:** the box geometry and the page roles;
- **the reference sheets:** their bytes;
- **the settings:** Print's own settings.

The same layout then gives the same code. Which inputs count is section 6, C6.

**Hooks:** `exam.json` `layout`.

**Tests:**
- `check_intake_print` R2 compares **every** field, `layout` included;
- a test that makes the same proof twice gets the same code;
- a planted fault (the save time back in the hash) fails.

---

## 3. Grading part, G1 to G14

These pages change in this release, for the first time since 1.2 (E46 lifted by E52).

### G1. Blank boxes (E35 (3), (4))

**Root cause.** It was not built (E46 deferred it). Check for names reads every box, blank or not (`GradeLoop_names.html`).

**Behaviour proposed (E35):**
- Blank boxes are found by `GLW.trimBlank`, leaning to "not blank" when in doubt.
- They are shown on one page to confirm: **Look them over** or **Go ahead without looking**, recorded with name and time.
- A blank box is neither checked nor sent to the AI service.
- After the confirmation, Check for names starts at once with the estimate (G2).
- It is proven first on the Certifier's fixture (faint writing, one stroke, a small name in a corner).

**Hooks:**
- the screen `names-blank` (`data-gl-screen`);
- `#blankLook` and `#blankGo`;
- `grading\blank.json` `{ boxes: [...], confirmed: { by, at, choice } }`;
- the AI request never holds a blank box.

**Tests:** check_names (new):
- the fixture's three hard cases are "not blank";
- a truly empty box is blank;
- blank boxes are never in the check or the AI request.

### G2. Check for names presented as a precaution (E35 (1), (2))

**Root cause.** These are wordings and the estimate, not built.

**Behaviour proposed:**
- **The precaution line:** "It rarely finds one. Its value is the record: GradeLoop notes that every answer sent was checked, which you can show your campus."
- **The estimate before starting, from the real count:** "Answers to check: N, M blank boxes skipped; about T on this computer".
- **Measured time left** while it runs (U-9, U-10).
- **The rarely-needed button:** "Check every answer again" moves under Details, labelled "(rarely needed)".
- **What is counted:** answers, not questions ("10 exams, 5 answers each").
- **The Ollama line:** the requirement shows only when Ollama is missing, with the fix.

**Hooks:** `#namesEstimate`, `#namesProgress` (`data-done`, `data-total`); `#checkAgain` inside `details[data-gl-why]`.

**Tests:** check_names (the words, the counts, the estimate from the count).

### G3. The keep-nothing protection carried out: the Bedrock checklist (E50 (2), E54; TODO 4)

**Root cause.** The protection is worded, since 1.3, as the instructor's commitment; the AI reader does not act on it (E50 (2)).

**Behaviour proposed (E54, TODO 4):**
- **When it shows:** with `ai_keeps_nothing` on and Bedrock chosen, the AI reader shows the five points of HELP's "Setting up Amazon Bedrock" as a checklist.
- **How it is worded:** as the instructor's own confirmation, never as GradeLoop's check, with no claim of any institution's approval.
- **Before it is ticked:** nothing is sent until every point is ticked, once per exam folder.
- **The record:** the ticks, with name and time, go into the record of use.
- **The Anthropic API:** with the protection on, the reader refuses it, with the plain sentence of E50's correction ("This exam's check-in allows only an AI service set to keep nothing: Amazon Bedrock with retention set to none.").
- **With the protection off:** no checklist, and both services as 1.3.

**Hooks:**
- `#bedrockChecklist` with five `input[data-bedrock-point]`;
- the send button `aria-disabled` until all are ticked;
- `grading\bedrock_checklist.json` `{ points: [...], by, at }`;
- record of use, a line for it.

**Tests (check_reader, new):**
- with the protection on and Bedrock: no send before the ticks, then a send after;
- the Anthropic API refused, with the sentence;
- with the protection off: no checklist;
- planted fault: the checklist skipped with the protection on fails.

### G4. Three AI kinds, each with its service (E40, E46, E47 (3))

**Root cause.** This was deferred from 1.3. The check-in records `grading.ai_use` per kind (`gl_checkin.js`, `aiSettle`) since `8fb84b8`, but the AI reader still sends one request to one service (`GradeLoop_reader.html`), reading `grading.ai`.

**Behaviour proposed (E40, E47 (3)):**
- each kind that is on goes to its own service and model;
- the call asks only for what is on;
- reading (OCR) is first, and only for `arrives: handwritten`;
- categorizing and suggesting a grade run together from the approved rubric (E40).

**Hooks:** reader request records per kind in `grading\ai\qNN.json` (`kind`, `service`, `model`); the record of use, one line per kind.

**Tests (check_reader):**
- kinds split across two simulated services: each gets only its kind's request;
- a typed answer is not read;
- an image (not-AI) unit is not sent.

### G5. How every score was decided (E36)

**Root cause.**
- W1 (`e993e07`) stopped the bulk-accept overwrite, but the grades record has no `how` column. `grading\results\qNN.csv` carries the score only (`gl_workspace.js` reads columns up to 7, line 590).
- The bulk-accept button does not say its count.

**Behaviour proposed (E36):**
- **The record:** each score records `how` (`by hand`, `accepted AI, this answer`, `accepted AI, all at once`) and `ai_differs` (yes or no).
- **The button:** it gives the count it will fill.
- **Hand-graded answers:** they are marked "graded by you" and never touched.
- **The done line:** it says what was left alone.

**Hooks:** `results\qNN.csv` columns `how`, `ai_differs`; `#acceptAll` text with the count; `[data-graded-by="you"]`.

**Tests:** check_bulk_accept (extended): mixed hand and AI; the `how` column; hand scores untouched.

### G6. Return with ungraded answers (E37)

**Root cause.** It was not built. Return makes the files whatever is graded (`GradeLoop_return.html`).

**Behaviour proposed (E37):**
- Return stops, saying the usual path is left.
- **Go back and grade** is the main button.
- **Make them anyway** is a deliberate step, recorded with name and time (A6, U-13).
- The heading says "N returns made (partly graded)".

**Hooks:** `#returnStop`, `#goGrade` (`data-gl-primary`), `#makeAnyway`; the return record's `partly: true` with `by`, `at`.

**Tests (check_return, new or extended):** ungraded answers stop, both ways, the record.

### G7. Suggest grey until the rubrics are approved (the 1.2 walk, 09:42)

**Root cause.** `#goSuggest` (`GradeLoop_reader.html` line 70) is a plain button whatever the rubrics' state.

**Behaviour proposed:** grey (`GLW.need(..., "grey", <reason>)`) with the reason ("First approve the rubric of Q2, in Grade.") until each ticked question's rubric is approved.

**Hooks:** `#goSuggest[aria-disabled]` and its `data-why`.

**Tests:** check_reader.

### G8. Grade for a single grader (the 1.2 walk, 09:48, 09:56)

**Root cause.** Grade always offers check-out (`GradeLoop_grade.html` lines 105, 136, 1084 to 1085: "Check out", "free").

**Behaviour proposed:**
- When the check-in says no other graders, there is no check-out: a question shows "available".
- With other graders, a question shows "available" or "being graded by …" in place of "free" and "you have Q1".

**Hooks:** each question row's `data-state` (`available`, `being-graded`); no `[data-take]` with one grader.

**Tests:** check_step_pages (Grade, one grader and two).

### G9. Rubric approvals kept as history (the 1.2 walk, 10:01)

**Root cause.** Grade's approval overwrites `approved_by` and `approved_at` in `rubric\qNN.json`. The intake already writes `history` (interface section 3.4), but Grade does not append to it.

**Behaviour proposed:** every approval in Grade appends `{ status, by, at }` to the rubric file's `history`; nothing is overwritten.

**Hooks:** `rubric\qNN.json` `history`.

**Tests:** check_step_pages (Grade, approve twice: two history entries).

### G10. Cost in plain terms (the 1.2 walk, 09:41)

**Root cause.** After a run the reader shows token counts.

**Behaviour proposed:** "about $X at the service's published price, checked <date>", not tokens. Where the price comes from is section 6, C7.

**Hooks:** `#runCost`.

**Tests:** check_reader (the line from a simulated run's counts).

### G11. Three board and Grade wordings (the 1.2 walk)

**Root cause.** These are wordings and states, not built:
- "Totals so far" (`GradeLoop_grade.html` lines 140, 238) shows "–" with no word;
- Your exams lists exams made before the check-in under a separate heading;
- the Check-in point of such an exam looks undone.

**Behaviour proposed:**
- "–" is explained ("– : not graded yet");
- older exams are listed like new ones (title, term, next step, Open);
- the Check-in point of an exam made before the check-in is drawn as "not used", not undone (U-11).

**Hooks:** the totals legend `#totLegend`; Your exams rows `data-made="before-checkin"`; the loop point's class.

**Tests:** check_entrance / check_step_pages.

### G12. Continue after Check for names; the check-in's order (the 1.2 walk, 09:34 and 06:35)

**Root cause (to be confirmed by the new test before the fix; I state where it lies, not that I have seen it fail).**
- **The AI reader:** it is "optional" in `examStatus`, so `hereStep` skips it (line 98). It returns to it only when the next line is Grade (line 106).
- **The check-in's order:** the check-in's path when Grade or the AI reader is unticked comes from `stepPath` (line 70), whose order is STEPS' order. The walk saw Return and Check for names placed wrongly there.

**Behaviour proposed:** after Check for names, Continue names the AI reader whenever it is on the path; with Grade or the AI reader unticked, Return and Check for names follow in the loop's order.

**Tests:** check_step_pages, three paths.

### G13. Check for names skips units that are not AI; the blank-box skip (E45 (R6), E46)

**Root cause.** This was deferred from 1.3. Check for names reads every box, including people-only ones (`people_only: true` in `exam.json`), which are never sent.

**Behaviour proposed:** units marked people only, and blank boxes (G1), are not checked. The record says "every answer sent was checked".

**Hooks:** the names record `skipped: { people_only: n, blank: m }`.

**Tests:** check_names.

### G14. "Check against the class list too" removed (E55)

**Root cause.** `GradeLoop_reader.html` line 78: the `#addList` button and the text "and, if you add it, any name in the class list". A4 says no class-list comparison is needed.

**Behaviour proposed:** the button and its words go; the reader's own checks after reading stay.

**Hooks:** no `#addList`; a grep of served files for "class list too" finds nothing.

**Tests:** check_identity_pages (the words), check_reader.

---

## 4. E57 and E58

### E57. A demo booklet with a planted name

**What the demo needs:**
- one booklet of the demo exam (`demo\DEMO101_exam`, invented, no real student) whose answer to an AI unit carries a written, invented name;
- for example "A. Planted99" in 2(a)'s box, in handwriting the local model reads;
- everything else as now.

**How it shows:**
- **Certifier runs and tests:** Check for names holds that answer, with the staged local-model reply that marks it.
- **André Knoesen's walk:** the real local model must hold it. Whether one planted handwriting sample is reliable enough on an ordinary laptop is section 6, C8.
- **The AI reader:** it never sends that answer until it is cleared.

**Where it lives:**
- **The scan:** in the repository's demo folder, as the demo's other scans are, with its author in its metadata (rule 6 of `CLAUDE.md`) and a manifest row.
- **The Certifier's fixture copy:** in `certify\`, arranged through the coordinator.
- **The demo's README:** it says which booklet and why.

**Hooks:** the names record for that booklet `held: true`; the AI request has no entry for it.

**Tests:** check_no_data_kept and check_names (the hold end to end).

### E58. The solutions stage in Where am I?

**Root cause:**
- `renderStatus` (`gl_workspace.js` line 656) groups the panel's lines under the step names of `STEPS` (line 57). `STEPS` has no solutions stage: checkin, author, examday, scan and so on.
- `itemStep` (line 80) maps the solutions line to `"author"` unless the exam is scanned in.
- So the solutions line is drawn inside "Author and Print". It is not a stage of its own between the print file and Exam day, as the loop (E10, E16) and the task list (`gl_steps.js` TASKS: printfile, solutions, examday) have it.
- **It shows only after printing:** the line is added only when the exam is printed and graded here (`examStatus`, line ~551).

**Behaviour proposed:**
- the panel lists **Solutions and rubrics** as its own heading between the print file and Exam day, as the loop and the board do;
- the same name comes from `GLS.taskName("solutions")`;
- once scanned in, it is drawn at Grade (E16, unchanged).
- **On the prepared route:** the solutions are approved in the intake, so the stage shows done there (`ROUTE_SKIP`).

**Hooks:** `#glwPanel .glw-steph` with "Solutions and rubrics" between "Author and Print" and "Exam day".

**Tests:** check_step_pages (the panel's headings, in order, before and after the print file, on both routes).

---

## 5. The release commit (E56)

- **The version:** `gl_version.js` 1.4.
- **README:** "What is in this release".
- **CHANGELOG:** 1.4, every line saying whether it is safe to take mid-term.
- **GOVERNANCE:** the release table, 1.4 dated, and the spring release renumbered (C1).
- **VERIFYING:** claims for G1 (blank boxes never sent), G3 (nothing sent before the checklist when the protection is on) and G13, each with its code and test, in 1.3's form; the last commit changes only `VERIFYING.md`.

---

## 6. For André Knoesen's ruling

None of these is settled by a ruling I have read; I do not choose.

- **C1, GOVERNANCE (E56):** the spring release (late March 2027) becomes 1.5, or keeps another name?
- **C2, P1:** once version 1 is certified, should Continue go straight to Proof, or first to the zip screen (the zip saved, then Proof)?
- **C3, P3:** render formulas also on the answer-unit screen and in the gate's list of findings, or on the approval screen only?
- **C4, P5:**
  - When the folder's rubric kind and an earlier check-in answer disagree, the folder wins (E49 implies it). Confirm.
  - Where "solved by" is not in the folder, should the check-in ask it, or the approval screen?
- **C5, P7:** the check-in holds no AI key, so a list can be fetched only on the AI reader page.
  - **(a)** The check-in shows the last list fetched in this browser, with the fallback list, and the "type its ID" box.
  - **(b)** The check-in keeps the fixed list, and only the reader fetches.
- **C6, P10:** what the layout code covers.
  - On the prepared route, the version fingerprint plus the box geometry, the page roles, the reference sheets' bytes and Print's settings?
  - Codes already printed with 1.3 stay as they are (each exam keeps its own `exam.json`). Confirm that no migration is wanted.
- **C7, G10:** the price behind "about $X":
  - **(a)** a published price written into GradeLoop with the date it was checked, updated each release;
  - **(b)** typed by the instructor from the provider's page;
  - **(c)** no figure, only a link to the provider's price page.
- **C8, E57:** for André Knoesen's walk, the real local model must find the planted name.
  - **(a)** It is printed neatly in block letters, to make the hold sure.
  - **(b)** It is in ordinary handwriting, with a staged reply only in the Certifier's runs.
- **C9, G4:** with the three kinds on different services, categorizing and suggesting run together (E40). Confirm that they must also be on the same service, so that only reading may differ.
- **C10, G8:** one grader means "no other graders" at the check-in (the count 0, you grade too). Confirm that it is decided by the check-in, not by who has opened Grade.

---

## 7. Outside the interface (R7)

Proposed, and not built without a yes:
1. **One page list, `PAGES`, for every page,** with the intake page included (P1 and P4 need it). Every `here()`, `PAGE_STEP` and `DATA` reader then knows it; I name it so that the Certifier can check that no page list is kept elsewhere.
2. **`GLI.mathHTML`**, one helper for showing formulas (P3), placed in `gl_intake.js` so that other pages can use it later. Grade's rubric view is not changed in this release unless C3 says so.
3. **`tests/check_release_path.js`** as a test of its own (section 1), not folded into an existing test, so that a fault on the path names itself.
4. **`tests/check_names.js`, `tests/check_reader.js` and `tests/check_return.js`** as new test files for the grading pages, if no existing test covers the page; each runs with a simulated service and the demo exam, and none makes a real AI call.
