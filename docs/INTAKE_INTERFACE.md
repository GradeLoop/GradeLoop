> **Internal: not for publication.** GradeLoop project working document.

# The prepared-folder intake: interface proposal

**Written:** Sunday 20 December 2026, by the GradeLoop Builder, for the Certifier to add what it needs to observe, and for André Knoesen to rule on the two hand-over specs (E39) and the points marked **For a ruling**.
**Order:** Order 2 of `DRAFT_WORKORDERS_NEXT_RELEASE_INTAKE_2026-12-19.md`, "First, the interface" (coordinator, 20 December, 14:35).
**Governing:** rulings register E17 to E41, A1 to A6, S5 to S7; `GRADELOOP_EXAM_INPUT_SPEC_v0.4.md` (the input spec); `GRADELOOP_GATE_PROTOTYPE_v0.4.py` (the gate's reference); `GRADELOOP_1.2_WALK_FINDINGS_2026-12-20.md` (UI rules U-1 to U-14, section 3).
**Base:** branch `work/intake` from `work/stepin` at `22f3770`. No code in this commit.

**Terms.**
- *Prepared folder:* the instructor's folder for one exam as stage 1 leaves it: the exam, solutions and rubric Markdown files, the figures, the record files (input spec, sections 2 to 6).
- *The gate:* GradeLoop's exact check of the whole prepared folder before anything else (input spec, section 7).
- *Answer unit:* a question without parts, a part, or a sub-part; each has its own points and its own answer box (input spec, section 4).
- *Author input:* `author\author_input.md`, the file Print lays out from today (Print's reader, `GLA.read`).
- *Hand-over spec:* the written form of what GradeLoop gives one of its two shops (E20): the print shop (Print's layout) or the grading shop (Grade, the AI reader, Check for names). GradeLoop checks its own output against it (E39 (c)).
- *Layout code:* the eight characters every printed page's QR code carries after the exam code (`GB1-<exam>-<booklet>-<page>-<pages>-<layout>`); Sort and match places each scanned page by it.

## Summary of what is asked

| # | For a ruling | The Builder proposes |
|---|---|---|
| R1 | Print-shop hand-over spec, version 1.0 (section 4) | As written |
| R2 | Grading-shop hand-over spec, version 1.0 (section 5) | As written |
| R3 | The demo's existing scans cannot be matched as E31 requires: the layout code is a hash of the laid-out pages' PDF bytes, which differ on every lay-out (section 3) | Option (a): a layout code from the geometry, and the demo's scans made once more from the new print file by the demo's own script |
| R4 | The instructor's question labels in print ("Problem I" is printed as "Question 1" today) (section 4.3) | A `label:` line in the author input, printed as written (E6) |
| R5 | "Draw on the figure" as an answer type (input spec, section 4) needs a Print addition (section 4.3) | The figure printed inside the answer box |
| R6 | Check for names on non-AI units (section 6.3) | Skip them: they are never sent |
| R7 | The question check of E41, without a chat assistant (section 6.4) | GradeLoop's fixed rules run at once as advice; the chat-assistant check stays Print's protection |
| R8 | Homework and lab assignments (the kind of work from the check-in, E18) | Recorded; only exams go on to print in this release |

## 1. Where the intake lives, and how the board names it

**A new step page, `GradeLoop_intake.html`**, used when the check-in says the exam comes as a prepared folder. Print's Author step is not changed and stays for exams already in progress (E27 (2)).

- **The check-in** gains one question, "How does your exam come in?": **A prepared folder** (the stage 1 files) or **Author, as before** (E27). Stored as `checkin.json` `exam.source`: `"prepared_folder"` or `"author"`. A check-in written before this release has no `exam.source` and is read as `"author"`, so 1.1 and 1.2 exams work as they do (E15).
- **The board and the strip (E5, `gl_steps.js` TASKS)** name the intake's tasks in plain words, in this order, for a prepared-folder exam:
  1. **Bringing in your exam:** the folder and the gate.
  2. **Checking the answer units:** the answer-unit screen.
  3. **Approving the solutions and rubrics:** the one approval, then content certification (E39 (c)).
  4. Then Print's existing tasks: **Checking questions for personal information** (if on), **Proof**, **Print file**.

  "Formatting your exam", "Marking the figures" and "Checking every question" are not on this route (E17). The loop step keeps its name, **Author and Print**, on both routes; its page is the intake page until the approval is done, then Print.
- **Continue** on the board opens the intake page while any intake task is open, then Print.

**Screens of the intake page.** Each follows U-1 to U-14: one sentence, one large button near the top, a one-line why, the rest folded under "What happens and why":

| Screen | `data-gl-screen` | The one action |
|---|---|---|
| The folder | `intake-folder` | **Choose your prepared folder**, or, with none yet, **How to prepare it** (opens the guide in `prompts\stage1\`, B6b) |
| The gate | `intake-gate` | **Continue** when nothing stops it; otherwise the list of what to fix, as text the instructor can paste to a chat assistant, and **Check the folder again** |
| The answer units | `intake-units` | **These are right: continue**; any unit changeable in place |
| The approval | `intake-approve` | **Approve the solutions and rubrics**, with the approver's name from the check-in (walk finding, 09:44) |

## 2. From the prepared folder to what Print and Grade use today

The intake does not change Print's layout or Grade's grading. It writes the files they already read, to the two hand-over specs (sections 4 and 5).

| From the prepared folder | To | Spec |
|---|---|---|
| The folder, every `.md` and image, as chosen | `intake\folder\`, byte for byte; the originals untouched (B1) | (copy) |
| The exam file's questions, parts, points, text | `author\author_input.md` | Print-shop hand-over, 4.1 |
| `figures\Qn_k.png` (or `.jpg`) | `author\figures\Qn_k.png`, byte for byte | 4.2 |
| Each answer unit, as confirmed on the answer-unit screen | `intake\units.json` | 4.3 |
| The rubric file, the solutions file, the approval | `grading\rubric\qNN.json`, and `solutions_approval.json` in the exam folder | Grading-shop hand-over, 5.1 and 5.2 |
| The gate's findings, the roles chosen, the files' fingerprints | `intake\intake.json` | 4.4 |

`grading\rubric` is written before scan-in, as Grade's solutions stage does today; Sort and match keeps it (E10). The solutions stage (addendum 18) therefore shows done for an intake exam, and S6's gate on Suggest and grading opens on the intake's approval.

**Print on an intake exam** reads `author\author_input.md` and `author\figures\` as it does now, and lays out the pages. Then it goes to the personal-information check (if on), Proof and Print file. It skips the Author screens (format rounds, figure screen, content check), because `intake\intake.json` holds the approval in their place. Print's per-box **people only** tick shows the value from `intake\units.json`, not editable there; a link opens the answer-unit screen, the one place it is set.

## 3. The demo's existing scans (E31): a ruling is needed

E31 asks that an exam made from `DEMO101_prepared` take the existing synthetic scans in `demo\DEMO101_exam\scans\` through Sort and match to Return.

**What the code shows:**
- Every printed page's QR code carries the layout code (`GradeLoop_print.html`, `payload`: `GB1-${code}-${token}-${k}-${N}-${layout}`).
- Sort and match places pages by that code (`sortmatch/pages.py`, `bundle.py`).
- The layout code is the first eight hex digits of the SHA-256 of the laid-out pages' PDF bytes, the reference sheets and the box positions (`config()`, `const layout = ...`).
- The laid-out pages are pictures drawn in the browser and saved by pdf-lib, with the save time inside, so the same exam laid out twice gives two layout codes.
- The demo's scans carry `9C71A3BA`, from the print of 11 December.

So no exam laid out again, from any route, can carry `9C71A3BA`, and the demo's scans cannot be matched to it. This is a 1.2 fact as much as an intake one.

**Options:**
- **(a), proposed:** the layout code is computed from what decides where things are on the page: the page count, the page roles, each box's rectangle to 0.1 mm, the scratch-page setting and the reference-sheet page count. It is no longer computed from the PDF bytes. The same exam then gives the same code every time. The demo's scans are made once more from the new print file by the demo's own synthetic-scan maker (`demo\how_it_was_made`); the answers drawn and the traps (004's missing page, 002 upside down, 006's doubled page, 009's bubbled ID one digit off, 011 and 012 unused) stay exactly as they are. That is a change to the test set, so it is for André Knoesen to rule (E31 says no new scans).
- **(b):** E31's full path runs in two halves. The intake route goes from `DEMO101_prepared` to a print file whose `exam.json` must match the demo's `exam\exam.json` in everything but the layout code (pages, page roles, booklets `001` to `012`, box names, points and rectangles within 0.5 mm). Then the existing scans go from Sort and match to Return on the demo's own exam record, as in 1.2. Nothing in the test set changes, but no single exam goes the whole path.
- **(c):** Sort and match accepts a second layout code that the exam record names as "the same layout". This weakens the check that a page belongs to this print, so it is not proposed.

**For either (a) or (b), what makes the layout match:**
- **Exam code:** `DEMO101FN`, from the check-in's course and the exam's kind, as today.
- **Booklets:** `001` to `012` (Print's booklet numbers are plain: `prefix: ""`).
- **Page 2:** the same instructions and the standard statement.
- **Answer spaces:** set on the answer-unit screen to the demo's: Q1 10 cm, 2(a) 6 cm, 2(b) 6 cm, Q3 10 cm, Q4 10 cm. The defaults (15 cm for a question without parts, 10 cm for a part, E26) would give other boxes; the input spec gives no answer space from the folder (section 4).
- **The figure:** `Q3.png`, byte for byte.

The Certifier's C1e fixture and C3 runner set the spaces as an instructor would.

## 4. Hand-over spec 1: to the print shop, version 1.0 (for a ruling, R1)

What Print lays out from, for an exam that came in as a prepared folder. GradeLoop writes these files, then checks them against this spec (section 7) before Proof.

### 4.1 `author\author_input.md`

The author-input form Print reads today (`GLA.read`), with two additions marked **new**:

```
# <course> <title>: author input

## Exam details (required)

exam title: <from the check-in (E8)>
course: <from the check-in>
term: <from the check-in, "Fall 2026">

## Instructions for students (optional)

<the exam file's "Instructions", with a sentence giving the original page count left out and reported (input spec, section 3)>

## Questions (required)

## Question <n>
label: <the question's number as the instructor wrote it, "Problem I", "1.">      <- new (R4)
<the question's stem, the instructor's words>

### (a)
points: <p>
answer space: <s> cm                      (a written answer)
answer: mark one of A B C D               (multiple choice; in place of answer space)
answer: draw on figure Q<n>_<k>           <- new (R5), in place of answer space
<the part's words; its points phrase "(5 pts.)" taken out, N1>
![](figures/Q<n>_<k>.png)                 (each [FIGURE Qn_k: ...] placeholder, where it stood)

## Reference material (optional)
<as the exam file has it: figures and text; "handed out separately: ..." is not printed>
```

**The rules:**
- `<n>` is the question's number as an integer: a Roman numeral is turned into one (input spec, section 4). `label:` keeps the number as written. Print prints the `label:` when present, and "Question <n>" when not, as today.
- Sub-parts are `### (a) (ii)` (Print's reader takes `(a)(ii)` as the unit label).
- A question without parts carries its own `points:` and `answer space:` under `## Question <n>`.
- Text is copied word for word, with only these changes: the points phrase taken out (Print gives points from the `points:` line), the citation marks removed (the gate's repairs), and each figure placeholder turned into the figure line.
- The file ends with a newline; no `END OF FILE`.

### 4.2 `author\figures\`

Each exam figure as `Q<n>_<k>.png` (or `.jpg`, `.jpeg`), byte for byte from the prepared folder. Solution figures are not copied here: they are never printed (input spec, section 5).

### 4.3 `intake\units.json`, the answer units' metadata (print-shop and grading-shop)

```json
{ "gradeloop_units": "1.0", "exam_kind": "exam",
  "units": [
    { "n": 0, "name": "Q1", "label": "Question 1", "question": "1", "part": null, "sub": null,
      "points": 20, "space_cm": 10, "space_defaulted": false,
      "answer": "written",            // "written" | "mc" | "draw_on_figure"
      "choices": [],                  // for "mc": ["A","B","C","D"]
      "figure": null,                 // for "draw_on_figure": "Q4_2"
      "ai": true,                     // E40: the unit's one AI tick; people_only in exam.json is its opposite (A1)
      "ai_set_by": "default",         // "default" | "instructor" (recorded when changed)
      "image_answer": false,          // S5: image answers start with ai false
      "flags": [] }                   // E41 advice, e.g. "asks for a student ID"
  ],
  "total": 100, "stated_total": 100,
  "confirmed_by": "<name>", "confirmed_at": "<ISO time>",
  "changes": [ { "unit": "2(a)", "field": "space_cm", "from": 10, "to": 6, "by": "<name>", "at": "<ISO time>" } ] }
```

**The rules:**
- `n` is the unit's place in the exam, and the order of the boxes Print lays out. `exam.json` `boxes[n]` and `grading\rubric\q<NN>.json` (NN = n, two digits) are the same unit.
- `name` is the short name the existing pages use. A question without parts is `Q` and its number as written (`Q1`, `QI`). A part is the number and part (`2(a)`). A sub-part is `3(a)(ii)`.
- `label` is shown on screen and kept as written (E6).

### 4.4 `intake\intake.json`, the record of the intake

The prepared folder's name. Each file with its role (proposed and chosen), its SHA-256 and whether it is used. The gate's findings, each with its code. The repairs made. The input spec version read (`0.4`) and the hand-over spec versions written (`print 1.0`, `grading 1.0`). Who chose each role and when.

### 4.5 What Print writes, unchanged

Print writes `exam\exam.json`, the exam record, `approval.json` and the print file as in 1.2. `exam.json` `boxes[n].people_only` is `!units[n].ai`.

## 5. Hand-over spec 2: to the grading shop, version 1.0 (for a ruling, R2)

### 5.1 `grading\rubric\q<NN>.json`, one per answer unit

The form Grade, the AI reader and Return read today, with the fields marked **new**:

```json
{ "question": "2(a)", "points": 15,
  "mode": "add",                                   // kind A -> "add"; kind B -> "subtract"
  "items": [ { "id": "i1", "text": "<what earns it>", "pts": 5 },
             { "id": "none", "text": "Nothing worth credit", "pts": 0 } ],
  "answer": "<the rubric's final answer (E26)>",
  "solution": "<the worked solution, from the solutions file>",
  "answer_solutions": "<the solutions file's final answer, when worded differently>",   // new
  "status": "approved", "approved_by": "<name>", "approved_at": "<ISO time>",
  "approved_with": "the whole exam, at once (intake)",
  "source": { "rubric_file": "<name>", "rubric_sha256": "<hex>", "solutions_file": "<name>", "solutions_sha256": "<hex>" },   // new
  "common_errors": "<the rubric's \"Common errors to watch for\", if any>",            // new, shown to graders
  "history": [ { "status": "approved", "by": "<name>", "at": "<ISO time>", "with": "the whole exam, at once (intake)" } ] }   // new (walk finding 10:01)
```

**The rules:**
- **Kind A (add):** items in the order written, ids `i1`, `i2`, and so on, each `pts` positive. They add up exactly to `points` (the gate stops otherwise).
- **Kind B (subtract):** each deduction an item with `pts` negative (`- −2: what loses it` gives `pts: -2`). The text is "Nothing to take off" on the `none` item. The floor at zero is Grade's score rule (`rubScore`: `Math.max(0, ...)`), as the rubric file states.
- **Final answer:** `answer` is the rubric's final answer. Where only the solutions file has one, `answer` is that and `answer_solutions` is absent.
- **A later edit** to one rubric follows E14 as built in 1.2: that question is approved again, and each approval is added to `history`.

### 5.2 `solutions_approval.json` in the exam folder

As 1.2 writes it (`approved_by`, `approved_at`, `before_exam`, `questions`, `after_edits`), with **new** `"via": "intake"` and the two files' SHA-256.

### 5.3 The answer units, for Check for names, the AI reader and Grade

`exam\exam.json` `boxes[n]`:
- `name`, `points` and `people_only`, as 1.2 reads them.
- **new** `answer` (`"written"`, `"mc"`, `"draw_on_figure"`) and `image_answer`, copied from `intake\units.json` at print.

No reader changes for the AI tick: `people_only` is the one field every page already reads.

## 6. The AI metadata (E40) and the question check (E41)

### 6.1 The check-in's AI choice

Stored in `checkin.json`:

```json
"grading": { "ai_use": { "scope": "all" | "some" | "none", "reading": true, "grading": true }, ... }
```

- `reading` is the AI reader's Read (OCR).
- `grading` is categorizing and suggesting, which always run together from the approved rubric (E40).
- The check-in selects nothing per question (A3); it decides which panels appear.
- **Read from it:** with `scope: "none"`, no AI tick appears on the answer-unit screen and no AI panel anywhere: the AI reader is off the exam's path; Grade shows no categories or suggestions. With `reading` false, Read is not offered; with `grading` false, Suggest and the categories are not offered.
- `services.ai_grading` (1.2) is kept in step (`grading` and `scope` not `"none"`), so 1.2 code that reads it is unchanged.
- **For a check-in written before this release:** `ai_use` is absent and read as `{ scope: services.ai_grading ? "all" : "none", reading: same, grading: same }`.

### 6.2 The answer-unit screen's tick

- One AI tick per unit, in `intake\units.json` `units[n].ai`, shown only with `scope` `"some"` or `"all"`.
- With `"all"`, every tick starts ticked; with `"some"`, every tick starts ticked and the instructor unticks what the AI must not see (E40).
- An image answer starts unticked (S5).
- Unticking or ticking is recorded in `changes` with name and time.
- At print, `exam.json` `people_only = !ai`.

### 6.3 Who reads the tick (for a ruling, R6)

- **The AI reader and Grade:** they already skip `people_only` boxes (`planWork`, Grade's AI panels); no change.
- **Check for names:** today it checks every answer. **Proposed:** it checks only units with `ai` true, since nothing else is ever sent. Fewer answers, less time (E35 (2)). Its record says how many answers were left out as people only.

### 6.4 The question check after the AI selection (E41) (for a ruling, R7)

- **When it runs:** as soon as the AI selection is made on the answer-unit screen, and again whenever a unit is made non-AI.
- **What it runs:** GradeLoop's fixed rules (`gl_question_check.js`, `QC.checkQuestion`: firm and soft flags) on the text of every unit still AI.
- **What it shows:** each flagged unit with "Consider making this part non-AI (people only)." This is advice only (A6). It is kept in `units[n].flags`.
- **The chat-assistant check:** the full personal-information check with a chat assistant's reading stays Print's protection, run before Proof when the check-in has it on, as in 1.2.

## 7. Content certification (E39 (c)), before Proof

After the approval, GradeLoop checks its own output. A failure stops before Proof, in plain words. Each check has a code the Certifier can read.

- **The print shop:**
  - `author\author_input.md` read by `GLA.read` with no problems; every unit in `units.json` is one of its units, and none missing or extra (`unit-missing`, `unit-extra`).
  - Points add up to each question and to the exam, and to any stated total (`points-sum`).
  - Every unit has points, answer space or another answer type, and its AI tick (`unit-incomplete`).
  - Defaults are marked (`space_defaulted`).
  - Every figure line has its image (`figure-missing`).
  - The approval is in `intake\intake.json` (`approval-missing`).
- **The grading shop:**
  - Every unit has `q<NN>.json` (`rubric-missing`).
  - Each has `mode` and items: kind A items add up (`items-sum`).
  - Each has its final answer (`final-answer-missing`).
  - Each is approved (`approval-missing`).
  - Its `question` and `points` match the unit (`rubric-mismatch`).
  - `solutions_approval.json` names every unit.

The certification is written to `intake\certified.json`: each check, passed or failed, and the hand-over spec versions. The word "certified" never appears on screen (input spec, section 7); the screen says "GradeLoop checked its own files: everything is in place."

## 8. The gate (B2)

- **Where it runs:** in the browser, in a module of its own, `gl_intake.js` (`GLI`), like `gl_question_check.js`: one file, read by the intake page and by Node tests. No Python and no model call.
- **What it does:** it follows the prototype (`GRADELOOP_GATE_PROTOTYPE_v0.4.py`) rule for rule, and the input spec section 7.
- **What it returns:** `{ roles, units, findings, repairs, reports }`. Each finding is `{ kind: "stop" | "repair" | "report", code, files, units, text }`. `text` is the plain sentence shown, which the instructor can paste to a chat assistant.
- **Codes:** they follow the spec's list: `no-exam`, `two-exams`, `no-solutions`, `two-solutions`, `no-rubric`, `two-rubrics`, `no-points`, `parts-sum`, `total-differs`, `labels-differ`, `points-differ`, `no-solution`, `no-final-answer`, `no-kind`, `mixed-kinds`, `kind-a-sum`, `kind-b-no-floor`, `figure-no-image`, `image-unused`, `solution-figure-in-exam`, `solution-figure-name`, `solution-figure-no-blank`, `reference-missing`, `math-error`; repairs `citation-marks`, `code-block`; reports `asks-identity`, `page-reference`, `final-answers-differ`, `no-end-of-file`, `file-unused`.
- **It is exact:** the same folder gives the same result, in the same order, every time.

## 9. Hooks for the Certifier's runner (to observe, never to shortcut)

- **Each screen:** a `section` with `data-gl-screen` (section 1). Its one primary button has `data-gl-primary`.
- **The gate's list:** `<ol id="gateList">`, one `<li>` per finding with `data-kind` and `data-code`; the roles table has `<tr data-file="<name>" data-role="<role>">` with a role `<select>`.
- **The answer-unit table:** `<tr data-unit="<name>">`, with fields `data-f="points|space_cm|answer|ai"`; defaulted values carry `data-defaulted`.
- **The approval:** `#intakeApprove`; the certification list is `<ol id="certList">` with `data-code` and `data-ok`.
- **Read-only state:** `window.GLI.last`, a frozen copy of the last gate result, units and certification, for the runner to read. Nothing in it can be written back, and no hook skips a screen.
- **Required fields:** they carry GradeLoop's red outline (`need`) until filled, and the primary button waits (U-2, B5b).

## 10. What does not change

Exam day, scan-in, Sort and match, Check for names (except R6, if ruled), the AI reader, Grade's grading, Return, the Author route (E27 (2)), and every 1.2 test. Exams from 1.1 and 1.2 keep working (E15).

## 11. For the Certifier to add

Anything the runner needs to observe that is not in section 9, and the fixtures' names, are to be written here by the Certifier before both agree, in writing.
