> **Internal: not for publication.** GradeLoop project working document.

# The prepared-folder intake: interface proposal, revision 2

**Written:** Sunday 20 December 2026, by the GradeLoop Builder. **Revision 2** applies the rulings of 14:45 (R3, E42), 14:47 to 14:56 (the terms, versions and the post-prepared folder, E43) and 15:02 to 15:05 (R4 to R8). Revision 1 is commit `872590f`.
**Purpose:** for the Certifier to add what it needs to observe (section 12), and for André Knoesen to rule on **the exam record spec, version 1.0** (section 3) and the points marked **For a ruling**.
**Order:** Order 2 of `DRAFT_WORKORDERS_NEXT_RELEASE_INTAKE_2026-12-19.md`, "First, the interface".
**Governing:** rulings register E17 to E43, A1 to A6, S5 to S7; `GRADELOOP_EXAM_INPUT_SPEC_v0.4.md` (the input spec); `GRADELOOP_GATE_PROTOTYPE_v0.4.py` (the gate's reference); `GRADELOOP_1.2_WALK_FINDINGS_2026-12-20.md` (UI rules U-1 to U-14).
**Base:** branch `work/intake` from `work/stepin` at `22f3770`. No code.

## Terms (E43)

- **Pre-prepared folder:** the folder as the instructor brought it. It passes **the gate** (the input spec, version 0.4). GradeLoop never changes it.
- **The gate:** GradeLoop's exact check of a pre-prepared folder (input spec, section 7). The same folder always gives the same result.
- **Answer unit:** a question without parts, a part, or a sub-part; each has its own points and its own answer box.
- **Exam record** (version 1, 2, ...): the pre-prepared folder, rubrics included, plus GradeLoop's metadata (units, labels, points, answer spaces, answer types, AI ticks, the approval). For homework it is the assignment record. It is **certified** against **the exam record spec** (section 3) before anything leaves for a shop.
- **The exam record spec:** one spec in two parts: what the print shop lays out from (section 3.1) and what the grading shop grades from (section 3.2).
- **New version:** any change after certification makes a new version, never an edit in place. Examples: a rubric edited in grading (E14); an answer space or an AI tick changed. Each version is certified again automatically.
- **Print record:** what the print shop made from a certified version: today `exam\exam.json` (pages, boxes, booklets, codes). It names the version and fingerprint it came from.
- **Post-prepared folder:** the latest certified version, written back out in the input spec's form (exam, solutions, rubrics with any edits, figures), with the print record and the records about the exam, given to the instructor **as one zip file** (section 5).
- **Fingerprint:** a SHA-256 of a file's bytes, or, for a version, of the version's canonical content (section 4.2).
- **Layout code:** the eight characters every printed page's QR code carries after the exam code.

## Summary

| # | What | Where |
|---|---|---|
| **For a ruling** | **The exam record spec, version 1.0** (formerly R1 and R2) | Section 3 |
| **For a ruling** | How a post-prepared folder is recognised, and where GradeLoop resumes | Section 5.4 |
| **For a ruling** | How each record names the GradeLoop version and commit that made it | Section 4.3 |
| Ruled (E42) | Certified up to the print shop; R3 withdrawn; the demo's part | Section 9 |
| Ruled (E43) | The terms, versions, certification runs, the post-prepared folder | Sections 4 and 5 |
| Ruled (R4) | Labels: GradeLoop's generic labels by default; the instructor's labels as written, one choice for the whole exam | Section 3.1.2 |
| Ruled (R5) | Draw-on-the-figure answers print the figure inside the answer box | Section 3.1.1 |
| Ruled (R6) | Check for names skips units that are not AI | Section 6.3 |
| Ruled (R7) | The question check of E41 uses GradeLoop's fixed rules, as advice; no AI call | Section 6.4 |
| Ruled (R8) | Homework and labs recorded as the kind of work; only exams print in this release | Section 1 |

## 1. Where the intake lives, and how the board names it

**A new step page, `GradeLoop_intake.html`**, used when the check-in says the exam comes as a pre-prepared folder. Print's Author step is not changed; it stays for exams already in progress (E27 (2)).

- **The check-in** gains one question, "How does your exam come in?": **A prepared folder** (the stage 1 files, or a post-prepared folder GradeLoop gave back) or **Author, as before**. It is stored as `checkin.json` `exam.source`: `"prepared_folder"` or `"author"`. A check-in from before this release has no `exam.source`, which is read as `"author"`, so 1.1 and 1.2 exams work as they do (E15).
- **The kind of work** (exam, homework, lab assignment) is recorded from the check-in (E18) in `checkin.json` `exam.kind`. **In this release only an exam goes on to print (R8).** For homework or a lab, the intake runs to a certified record, then says plainly that the student package is not in this release.
- **The board and the strip (E5, `gl_steps.js` TASKS)** name the intake's tasks in plain words, in this order:
  1. **Bringing in your exam:** the folder and the gate.
  2. **Checking the answer units:** the answer-unit screen.
  3. **Approving the solutions and rubrics:** the one approval, then the certification of version 1.
  4. Then Print's existing tasks: **Checking questions for personal information** (if on), **Proof**, **Print file**.

  "Formatting your exam", "Marking the figures" and "Checking every question" are not on this route (E17). The loop step keeps its name, **Author and Print**; its page is the intake page until version 1 is certified, then Print.

**The intake page's screens.** Each follows U-1 to U-14: one sentence, one large button near the top, a one-line why, the rest folded under "What happens and why".

| Screen | `data-gl-screen` | The one action |
|---|---|---|
| The folder | `intake-folder` | **Choose your prepared folder** (a folder or a GradeLoop zip); with none yet, **How to prepare it** (the guide in `prompts\stage1\`, B6b) |
| The gate | `intake-gate` | **Continue** when nothing stops it; otherwise the list of what to fix, as text to paste to a chat assistant, and **Check the folder again** |
| The answer units | `intake-units` | **These are right: continue**; any unit changeable in place |
| The approval | `intake-approve` | **Approve the solutions and rubrics**, the approver's name from the check-in (walk finding, 09:44) |
| The zip | `intake-zip` | **Save your exam's zip** (section 5) |

## 2. From the pre-prepared folder to the shops

The intake does not change Print's layout or Grade's grading. It writes the files they already read, as the exam record spec says.

| From | To |
|---|---|
| The pre-prepared folder, every `.md` and image, as chosen | `record\pre_prepared\`, byte for byte, with its fingerprints; never changed; the originals on the instructor's disk untouched |
| The gate's result, the roles chosen | `record\gate.json` |
| The answer units, as confirmed | the exam record, version 1 (section 3.3) |
| The exam's questions, parts, points and text | `author\author_input.md` (section 3.1) |
| The figures | `author\figures\`, byte for byte (section 3.1) |
| The rubric file, the solutions file, the approval | `grading\rubric\qNN.json` and `solutions_approval.json` (section 3.2) |

`grading\rubric` is written before scan-in, as Grade's solutions stage writes it today; Sort and match keeps it (E10). The solutions stage therefore shows done for an intake exam, and S6's gate on Suggest and grading opens on the intake's approval.

**Print on an intake exam:**
- It reads `author\author_input.md` and `author\figures\` as now and lays out the pages, after checking that they belong to a certified version (section 4).
- Then it runs the personal-information check (if on), Proof and Print file, without the Author screens.
- Print's per-box **people only** tick shows the version's AI tick, not editable there; a link opens the answer-unit screen, where a change makes a new version.

## 3. The exam record spec, version 1.0 (for a ruling)

One spec in two parts. GradeLoop checks every version against it (section 4) before anything leaves for a shop.

### 3.1 The print-shop part

#### 3.1.1 `author\author_input.md`

The author-input form Print reads today (`GLA.read`), with the additions marked **new**:

```
# <course> <title>: author input

## Exam details (required)

exam title: <from the check-in (E8)>
course: <from the check-in>
term: <from the check-in, "Fall 2026">
labels: generic | as written                       <- new (R4): one choice for the whole exam

## Instructions for students (optional)

<the exam file's "Instructions"; a sentence giving the original page count is left out and reported>

## Questions (required)

## Question <n>
label: <the label printed for this question>       <- new (R4)
<the question's stem, the instructor's words>

### (a)
label: <the label printed for this part>           <- new (R4)
points: <p>
answer space: <s> cm                               (a written answer)
answer: mark one of A B C D                        (multiple choice, in place of answer space)
answer: draw on figure Q<n>_<k>                    <- new (R5), in place of answer space
<the part's words, its points phrase "(5 pts.)" taken out (N1)>
![](figures/Q<n>_<k>.png)                          (each [FIGURE Qn_k: ...] placeholder, where it stood)

## Reference material (optional)
<as the exam file has it; "handed out separately: ..." is not printed>
```

**The rules:**
- **Numbers:** `<n>` is the question's place in the exam, 1, 2, 3 in order, whatever its own label says.
- **Sub-parts:** they are `### (a) (ii)`. A question without parts carries its own `points:` and `answer space:` under `## Question <n>`.
- **Labels:** every `label:` line holds the label to print, from the choice in section 3.1.2. Print prints it in place of "Question <n>" (a Print change, R4).
- **Draw on the figure (R5):** `answer: draw on figure Q<n>_<k>` prints that figure inside the unit's answer box, and the box's height is the figure's. The figure is not printed again elsewhere (a Print change).
- **Text:** copied word for word, except that the points phrase is taken out, citation marks are removed (the gate's repairs), and each figure placeholder becomes a figure line.

#### 3.1.2 Labels (R4, amends E6)

- **Default, `generic`:** GradeLoop's own labels, at the exam's own depth: `1`, `1(a)`, `1(a)(i)`, with questions numbered 1, 2, 3 in order, parts (a), (b), sub-parts (i), (ii).
- **`as written`:** exactly the labels the instructor sent in, for the whole exam, even if the first is "Question 5" or "Problem I".
- **On the answer-unit screen:** both labels are shown side by side, and the choice is one control for the whole exam, recorded in the exam record.
- **More than three levels:** no refusal. GradeLoop says: "Question 4 goes four levels deep. GradeLoop's own labels go to three. Use your own labels as written, or change the question in your files." The choice is recorded, and GradeLoop goes along with it (A6).
- **One label everywhere:** the label printed is the unit's `name` in the print record (`exam.json` `boxes[n].name`), in `grading\rubric\qNN.json` `question`, on every grading screen, and in the solutions and rubric files of the post-prepared folder.

#### 3.1.3 `author\figures\`

Each exam figure, as `Q<n>_<k>.png` (or `.jpg`, `.jpeg`), byte for byte from the pre-prepared folder. Solution figures are not copied here: they are never printed.

### 3.2 The grading-shop part

#### 3.2.1 `grading\rubric\q<NN>.json`, one per answer unit (NN is the unit's place, two digits)

The form Grade, the AI reader and Return read today, with the fields marked **new**:

```json
{ "question": "<the unit's printed label>", "points": 15,
  "mode": "add",
  "items": [ { "id": "i1", "text": "<what earns it>", "pts": 5 },
             { "id": "none", "text": "Nothing worth credit", "pts": 0 } ],
  "answer": "<the rubric's final answer (E26)>",
  "solution": "<the worked solution>",
  "answer_solutions": "<the solutions file's final answer, when worded differently>",
  "common_errors": "<the rubric's \"Common errors to watch for\", if any>",
  "status": "approved", "approved_by": "<name>", "approved_at": "<ISO time>",
  "approved_with": "the whole exam, at once (intake)",
  "exam_record": { "version": 1, "fingerprint": "<hex>" },
  "history": [ { "status": "approved", "by": "<name>", "at": "<ISO time>", "version": 1 } ] }
```

The new fields are `answer_solutions`, `common_errors`, `exam_record` and `history`.

**The rules:**
- **Kind A (add):** `mode: "add"`. The items are in the order written, ids `i1`, `i2`, and so on, each `pts` positive, adding up exactly to `points`.
- **Kind B (subtract):** `mode: "subtract"`. Each deduction `- −2: what loses it` is an item with `pts: -2`, and the `none` item reads "Nothing to take off". The floor at zero is Grade's score rule (`rubScore`, `Math.max(0, ...)`), as the rubric file states.
- **Final answer:** `answer` is the rubric's final answer. Where only the solutions file has one, `answer` is that one.
- **A later edit (E14):** that question is approved again, and the edit makes a new version (section 4). Every approval is kept in `history` (walk finding, 10:01).

#### 3.2.2 `solutions_approval.json` in the exam folder

As 1.2 writes it, with **new** `"via": "intake"` and `"exam_record": { "version", "fingerprint" }`.

#### 3.2.3 The answer units, for Check for names, the AI reader and Grade

`exam\exam.json` `boxes[n]`:
- `name`, `points` and `people_only`, as 1.2 reads them; `people_only` is the opposite of the unit's AI tick.
- **New:** `answer` (`"written"`, `"mc"`, `"draw_on_figure"`) and `image_answer`.
- **New:** `exam.json` names its `exam_record` `{ version, fingerprint }`, which makes it the print record (E43).

### 3.3 The exam record's metadata: `record\v<k>\exam_record.json`

```json
{ "gradeloop_exam_record": "1.0", "exam_id": "<a random id, made once per exam record>",
  "version": 1, "based_on": null, "kind": "exam",
  "pre_prepared": { "fingerprint": "<hex>", "files": { "<name>": "<sha256>" } },
  "labels": "generic",
  "units": [
    { "n": 0, "name": "1", "label_generic": "1", "label_as_written": "Question 1",
      "question": "1", "part": null, "sub": null,
      "points": 20, "space_cm": 10, "space_defaulted": false,
      "answer": "written", "choices": [], "figure": null,
      "ai": true, "image_answer": false, "flags": [] } ],
  "total": 100, "stated_total": 100,
  "ai_use": { "scope": "all", "reading": true, "grading": true },
  "approval": { "by": "<name>", "at": "<ISO time>" },
  "content": { "author/author_input.md": "<sha256>", "author/figures/Q3_1.png": "<sha256>",
               "grading/rubric/q00.json": "<sha256>" },
  "changes": [ { "field": "units[1].space_cm", "from": 10, "to": 6, "by": "<name>", "at": "<ISO time>" } ],
  "made_by": { "gradeloop": "<version>", "build": "<commit>" } }
```

**The rules:**
- `n` is the unit's place, the order of the boxes Print lays out: `exam.json` `boxes[n]` and `q<NN>.json` (NN = n) are the same unit.
- `name` is the printed label (section 3.1.2).
- `space_defaulted` marks GradeLoop's default (10 cm a part, 15 cm a question without parts, E26).

## 4. Versions and certification (E39, E43)

### 4.1 Making a version

- **Version 1** is made at the approval.
- **A new version** is made whenever, after a certification, anything in section 3 changes: an answer space, an answer type, an AI tick, the labels choice, a rubric edited and approved again in Grade (E14).
- **Never an edit in place:** a new version is a new folder `record\v<k>\` with its `exam_record.json` (`based_on: k−1`, and `changes` saying what changed, by whom, when). The shop files (`author\`, `grading\rubric\`) are rewritten from it.
- **Grade's rubric editor** calls the intake module to make the new version when it saves an approved rubric (a Grade change, named in its commit).

### 4.2 Certifying a version

- **When:** each version is certified automatically as soon as it is made, against the exam record spec (section 7 lists the checks, each with a code).
- **The fingerprint:** the SHA-256 of the version's `exam_record.json` written canonically (keys sorted, no spaces), which holds every content file's SHA-256.
- **The run is recorded:** each certification run is added to `record\certifications.json`: when, the version, the fingerprint, each check passed or failed, and the GradeLoop version and build.
- **Nothing uncertified leaves:** Proof and the print file go only from a certified version. Print checks that `author\` matches the latest certified version's `content` fingerprints before Proof; a mismatch stops it: "The exam's files have changed since GradeLoop last checked them."

### 4.3 Which GradeLoop made a record (for a ruling)

Every record (the gate's result, each version, each certification run, the print record) carries `made_by: { gradeloop, build }`.
- `gradeloop` is `gl_version.js`'s version.
- **`build`, proposed:** at release, the candidate's commit is written into `gl_version.js` as `build`, in the last commit, which changes only `VERIFYING.md` and `gl_version.js`. A commit cannot name its own hash, so `build` names the candidate, as `VERIFYING.md` already does. A working copy that is not a release shows `build: "unreleased"`.

## 5. The post-prepared folder, given back as a zip (E43)

### 5.1 When and what it is called

- **When:** after the certification of version 1, and again after each new version.
- **The page says, plainly:** "Keep this zip in place of your prepared folder: it holds your exam as it now stands, with the print record, so you can pick it up again without going through the steps again."
- **The name:** `<exam name>_v<k>_gradeloop.zip`, made from the exam's name with only letters, digits, spaces and `. _ -`.
- **The record:** its fingerprint (the zip's bytes) is added to `record\given_back.json` with the version and the time.

### 5.2 What the zip holds

```
<name>_exam.md            the exam, in the input spec's form, as the version stands
<name>_solutions.md       the solutions
<name>_rubric.md          the rubric, with any edits (kind A or B, as in the rubric files)
figures\Q<n>_<k>.png ...  the figures, byte for byte
gradeloop\manifest.json   every file in the zip with its SHA-256; the exam_id, the version, the version's fingerprint;
                          GradeLoop's version and build; when it was written
gradeloop\exam_record.json        the version given back (section 3.3)
gradeloop\versions\v1.json ...    every earlier version, with what changed, by whom, when
gradeloop\gate.json               the gate's result on the pre-prepared folder
gradeloop\certifications.json     every certification run
gradeloop\print_record.json       exam\exam.json, if the exam has been printed (booklet codes only)
gradeloop\checkin.json            the check-in's choices for this exam (no student data)
gradeloop\pre_prepared\...        the pre-prepared folder as brought, byte for byte, for replay
```

**Records:** the records about the exam itself, each naming the GradeLoop version and build that made it, so the record can be replayed on the same code, from the pre-prepared folder to the print record (section 5.6).

### 5.3 What it never holds (E43 item 5)

No student data, ever: no class list, scans, names, booklet-to-student matches, grades, record of use, Check for names' results, or who graded what. The zip is written from a fixed list of what may go in (section 5.2), never by copying the exam folder.

**A test** plants a class list, a scan and a grades file in the exam folder and checks that none reaches the zip.

### 5.4 Picking up again (for a ruling)

**Recognised by:** the instructor chooses the zip on the intake's folder screen (or a folder unzipped from it). GradeLoop recognises a post-prepared folder by `gradeloop\manifest.json` with `"gradeloop_post_prepared": 1`.

**The checks, in order (E43 item 4):**
1. **Against its own list:** every file in the zip is checked against the manifest's SHA-256s, with nothing missing and nothing extra. This check works on any computer.
2. **Against the exam folder:** if this computer has an exam folder with the same `exam_id`, the zip's version and fingerprint must be that exam's **last version given back** (`record\given_back.json`).
3. **The gate:** the gate runs on the zip's top-level files (the post-prepared folder must pass it, item 2 below).

**If anything differs:** GradeLoop stops and says which:
- "A file inside this zip was changed after GradeLoop wrote it: <file>."
- "This is not the last version GradeLoop gave you for this exam: it is version 2; the last is version 3."
- "This zip is for another exam."

It then offers **Take it in as a new prepared folder** (A6): through the gate and the answer-unit screen, the approval, and certification as version 1 of a new exam record, with `based_on: "a changed zip of <exam_id> v<k>"`. It never resumes from something it did not certify.

**Where GradeLoop resumes, proposed:**
- **In the same exam folder** (the last version given back): at the step the board names, with that version as the current one. The checks above have shown the zip is that version, so nothing is copied back.
- **On another computer, or in a new exam:** a new exam folder is made, with the check-in filled from `gradeloop\checkin.json` for the instructor to read and sign as usual. The exam record is restored with its versions and certifications, and GradeLoop resumes at **Proof**, with the version certified again on this computer first and the run recorded. The print record, if there is one, is kept with the records; a new print file is made only if the instructor goes on through Proof.

### 5.5 It passes the gate itself (E43 item 2)

- **When:** each time a zip is written, before it is given to the instructor.
- **What runs:** GradeLoop runs its own gate on the zip's top-level files and figures (the gate reads only `.md` files and `figures\`, so `gradeloop\` is not read).
- **What must hold:** the result must be no stop, the same answer units, labels and points as the version, and the same rubric items and final answers.
- **On a failure:** something was lost between the folder and the exam record. GradeLoop stops, does not give the zip, and says what differs.

### 5.6 Replay (E43 item 7)

From `gradeloop\pre_prepared\` and the version's recorded choices (`changes`, the labels choice, the AI ticks, the approval), GradeLoop on the same build reproduces the exam record and, through Print, a print record.

**A test** replays a zip and compares the print record field for field. The layout code is the one exception, listed as such in the test: it hashes the print file's bytes, which carry the save time (the layout-code fault, filed for Print in a later release, E42).

### 5.7 The zip is what a user sends for help (E43 item 8)

- **HELP:** the section on reporting a problem says to attach the exam's zip, and why that is safe: it holds no student data, only the instructor's own files, GradeLoop's records about the exam, and booklet codes.
- **"Copy for a bug report":** the existing control points to the zip and where it is.

## 6. The AI metadata (E40) and the question check (E41)

### 6.1 The check-in's AI choice

```json
"grading": { "ai_use": { "scope": "all" | "some" | "none", "reading": true, "grading": true }, ... }
```

- `reading` is the AI reader's Read (OCR).
- `grading` is categorizing and suggesting, which always run together from the approved rubric (E40).
- The check-in selects nothing per question (A3).
- **With `scope: "none"`:** no AI tick and no AI panel anywhere.
- **With `reading` false:** Read is not offered. **With `grading` false:** neither Suggest nor the categories are offered.
- **For 1.2's code:** `services.ai_grading` is kept in step (true when `grading` is true and `scope` is not `"none"`), so 1.2 code that reads it is unchanged.
- **For a check-in from before this release:** it has no `ai_use`, which is read as `{ scope: services.ai_grading ? "all" : "none", reading: same, grading: same }`.

### 6.2 The answer-unit screen's tick

- **Where it is kept:** one AI tick per unit, in the exam record (`units[n].ai`).
- **When it shows:** only with `scope` `"some"` or `"all"`. Every tick starts ticked, except an image answer, which starts unticked (S5).
- **A change:** after certification, a change makes a new version.
- **At print:** `exam.json` `people_only` is set to `!ai`.

### 6.3 Who reads the tick (R6, ruled)

- **The AI reader and Grade:** they already skip `people_only` boxes; no change.
- **Check for names:** it checks only units with `ai` true, since nothing else is ever sent, and its record says how many answers it left out as people only.

### 6.4 The question check after the AI selection (E41, R7, ruled)

- **When it runs:** as soon as the AI selection is made, and again whenever a unit is made non-AI.
- **What it runs:** GradeLoop's fixed rules (`gl_question_check.js`, `QC.checkQuestion`), on the text of every unit still AI. There is no AI call.
- **What it shows:** each flagged unit with "Consider making this part non-AI (people only)." This is advice only (A6). It is kept in `units[n].flags`.
- **The chat-assistant check:** it stays Print's protection, before Proof, when the check-in has it on, as in 1.2.

## 7. The certification's checks (E39 (c))

A failure stops before Proof, in plain words. Each check has a code.

**The print-shop part:**
- `author\author_input.md` reads with no problems: every unit of the version is one of its units, none missing or extra (`unit-missing`, `unit-extra`).
- Points add up to each question, to the exam and to any stated total (`points-sum`).
- Every unit has points, answer space or another answer type, its label and its AI tick (`unit-incomplete`).
- Defaults are marked (`default-unmarked`).
- Every figure line has its image (`figure-missing`).
- `content` fingerprints match the files (`content-changed`).

**The grading-shop part:**
- Every unit has `q<NN>.json` (`rubric-missing`).
- Each has `mode`, and items that add up for kind A (`items-sum`).
- Each has its final answer (`final-answer-missing`).
- Each is approved (`approval-missing`).
- Its `question` and `points` match the unit (`rubric-mismatch`).
- `solutions_approval.json` names every unit (`approval-incomplete`).

**On screen:** "certified" never appears (input spec, section 7). The screen says "GradeLoop checked its own files: everything is in place."

## 8. The gate (B2)

- **Where it runs:** in the browser, in a module of its own, `gl_intake.js` (`GLI`), read by the intake page and by Node tests. No Python and no model call.
- **What it follows:** the prototype rule for rule, and input spec section 7.
- **What it returns:** `{ roles, units, findings, repairs, reports }`. Each finding is `{ kind: "stop" | "repair" | "report", code, files, units, text }`, where `text` is the plain sentence the instructor can paste to a chat assistant.
- **Codes:**
  - stops: `no-exam`, `two-exams`, `no-solutions`, `two-solutions`, `no-rubric`, `two-rubrics`, `no-points`, `parts-sum`, `total-differs`, `labels-differ`, `points-differ`, `no-solution`, `no-final-answer`, `no-kind`, `mixed-kinds`, `kind-a-sum`, `kind-b-no-floor`, `figure-no-image`, `image-unused`, `solution-figure-in-exam`, `solution-figure-name`, `solution-figure-no-blank`, `reference-missing`, `math-error`;
  - repairs: `citation-marks`, `code-block`;
  - reports: `asks-identity`, `page-reference`, `final-answers-differ`, `no-end-of-file`, `file-unused`, `labels-deep` (more than three levels, R4).
- **It is exact:** the same folder gives the same result, in the same order, every time.

## 9. The demo, and what this release certifies (E42)

**Certified up to the print shop.** The intake release is certified up to the exam record's print-shop part. Nothing after the print shop is retested in this release; scan-in onward stays as in 1.2.

**The demo:** `DEMO101_prepared` (the Certifier's fixture C1e) must give a print-shop part matching the demo's own in questions, points and answer boxes:
- five units, in the demo's order;
- points 20, 15, 15, 25, 25;
- answer spaces Q1 10 cm, 2(a) 6 cm, 2(b) 6 cm, Q3 10 cm, Q4 10 cm, set on the answer-unit screen as an instructor would (the defaults give other boxes);
- the figure `Q3.png`, byte for byte.

**Labels:** with the labels `generic`, the names are `1`, `2(a)`, `2(b)`, `3`, `4`; the demo's own record names them `Q1`, `2(a)`, `2(b)`, `Q3`, `Q4`. The match is by question, part and points, not by the printed name, unless the Certifier wants the fixture made with labels `as written` and the instructor's labels set to the demo's.

**The layout-code fault** is not changed in this release (E42).

## 10. What does not change

Exam day, scan-in, Sort and match, the AI reader, Grade's grading and Return, except:
- R6, Check for names skipping non-AI units;
- R4 and R5, the Print additions;
- Grade's rubric editor making a new version (section 4.1).

Each change is named in its commit. Also unchanged: the Author route (E27 (2)), every 1.2 test, and exams from 1.1 and 1.2, which keep working (E15).

## 11. Hooks for the Certifier's runner (to observe, never to shortcut)

- **Screens:** each screen is a `section` with `data-gl-screen` (section 1), and its one primary button has `data-gl-primary`.
- **The gate's list:** `<ol id="gateList">`, one `<li>` per finding with `data-kind` and `data-code`. The roles table has `<tr data-file="<name>" data-role="<role>">`, each with a role `<select>`.
- **The answer units:** `<tr data-unit="<n>">` with fields `data-f="points|space_cm|answer|ai"`; defaulted values carry `data-defaulted`. The labels choice is `#labelsChoice`, with both labels shown per row (`data-label-generic`, `data-label-as-written`).
- **The approval:** `#intakeApprove`. The certification list is `<ol id="certList">` with `data-code` and `data-ok`.
- **The zip:** `#zipSave`. The pick-up checks' result is `<ol id="zipCheck">` with `data-code` (`zip-file-changed`, `zip-not-last`, `zip-other-exam`, `zip-ok`).
- **Read-only state:** `window.GLI.last`, a frozen copy of the last gate result, version, certification run and zip check. Nothing in it can be written back, and no hook skips a screen.
- **Required fields:** they carry the red outline (`need`) until filled, and the primary button waits (U-2).

## 12. For the Certifier to add

The Certifier writes here what its runner needs that section 11 does not give, and the fixtures' names. Both then agree, in writing.
