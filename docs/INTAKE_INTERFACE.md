> **Internal: not for publication.** GradeLoop project working document.

# The prepared-folder intake: interface, revision 11

**Written:** Sunday 20 December 2026, by the GradeLoop Builder; section 12 by the GradeLoop Certifier. **Revision 11** (coordinator, 20:56; André Knoesen, 20:51 to 20:52) freezes the exam once it is printed: after a print file, only a rubric may change (section 4.5), and the one way back is a deliberate, recorded Go back to Proof. **Revision 10** (coordinator, 19:18 and 19:24; André Knoesen, 19:16 and 19:17; E48) adds Print's printing of reference material, as text and figures and as a reference-sheet PDF (sections 3.1.1, 8 and 10), gives Print's two plain stops on the intake route their codes (section 4.2), and names input spec 0.6; its second commit (coordinator, 19:28) adds the rubric and approval files to the zip (Z1, section 5.2), proposes how the zip's Markdown files are rewritten from the version (section 5.2, for a yes), and answers the Certifier's question on how its runner reads the printed reference pages (section 3.1.1). **Revision 9** names one working file GradeLoop writes, `record\units_draft.json` (section 11 and N4; section 5.3), and cites the rulings register for the labels (E44) and for points R5 to R8 (E45) (coordinator, 18:28 and 17:29). **Revision 8** (`f18676b`) answered the Certifier's eight readings of its seal (16:44; section 12.6), takes the version fingerprint out of the rubric and approval files (section 3.2), names input spec 0.5, says the spec rules over the prototype (section 8), and says what happens when a unit is changed to an image answer (section 6.2). **Revision 7** (`6e0be60`, sealed by the Certifier at `d8bd2b3`): adds two hook lines the Certifier asked for (sections 4.2 and 11) and this header. **Revision 6** (`2c6885a`) inserted the Certifier's own 12.4, renamed fixture V4 to the Certifier's name, and made a rubric changed and not approved stop the zip only, not Proof (E47 (5)). **Revision 5** (`075100e`) added the Certifier's section 12 (15:25) with the Builder's answers (now section 12.5), and André Knoesen's confirmation of 15:32 on rubric versions (section 4.1). **Revision 4** applied E46 (André Knoesen, 15:24): this release stops at the print shop (sections 6 and 10). **Revision 3** applied André Knoesen's rulings of 15:11 to 15:16 on revision 2: the exam record spec is approved with four changes (resuming from the zip, which GradeLoop made a record, three AI kinds each with its own service, and how an answer arrives). Revision 4 is commit `9606dec`; revision 3 is `f4e714b`; revision 2 is `8052263` (rulings E42, E43, R4 to R8); revision 1 is `872590f`.
**Status:** agreed by the Builder and the Certifier in writing (sections 12.3 to 12.5). No code until the Certifier has sealed C1 to C4.
**Order:** Order 2 of `DRAFT_WORKORDERS_NEXT_RELEASE_INTAKE_2026-12-19.md`, "First, the interface".
**Governing:** rulings register E17 to E48, A1 to A6, S5 to S7; `GRADELOOP_INPUT_SPEC_v0.6.md` (the input spec, in `prompts\stage1\`; version 0.5 changed only the labels sentence, E44; version 0.6 adds only the reference-sheet PDF, E48); `GRADELOOP_GATE_PROTOTYPE_v0.4.py` (the gate's reference); `GRADELOOP_1.2_WALK_FINDINGS_2026-12-20.md` (UI rules U-1 to U-14).
**Base:** branch `work/intake` from `work/stepin` at `22f3770`. No code.

## Terms (E43)

- **Pre-prepared folder:** the folder as the instructor brought it. It passes **the gate** (the input spec, version 0.6). GradeLoop never changes it.
- **The gate:** GradeLoop's exact check of a pre-prepared folder (input spec, section 7). The same folder always gives the same result.
- **Answer unit:** a question without parts, a part, or a sub-part; each has its own points and its own answer box.
- **Exam record** (version 1, 2, ...): the pre-prepared folder, rubrics included, plus GradeLoop's metadata (units, labels, points, answer spaces, how each answer arrives and its form, AI ticks, the approval). For homework it is the assignment record. It is **certified** against **the exam record spec** (section 3) before anything leaves for a shop.
- **The exam record spec:** one spec in two parts: what the print shop lays out from (section 3.1) and what the grading shop grades from (section 3.2).
- **New version:** any change after certification makes a new version, never an edit in place. Examples: a rubric edited in grading (E14); an answer space, how an answer arrives, or an AI tick changed. Each version is certified again automatically.
- **Print record:** what the print shop made from a certified version: today `exam\exam.json` (pages, boxes, booklets, codes). It names the version and fingerprint it came from.
- **Post-prepared folder** (the suitcase): the latest certified version, written back out in the input spec's form (exam, solutions, rubrics with any edits, figures), with the print record and the records about the exam, given to the instructor **as one zip file** (section 5).
- **Fingerprint:** a SHA-256 of a file's bytes; for a version, of the version's canonical content (section 4.2); for GradeLoop itself, of its own shipped files (section 4.3).
- **Step record:** each step taken on the exam (the gate, each version, each certification run, the approval, Proof, the print file, the answer on resuming), with its date and time, who, and which GradeLoop (section 4.4).
- **AI kinds:** the three things an AI may do with an answer: **reading** (turning handwriting into text, OCR), **categorizing** (sorting answers by the rubric's items) and **suggesting** (proposing a score from the approved rubric). Each is on or off, and each names its own service and model (section 6.1).
- **How an answer arrives** (`arrives`): `handwritten`, `typed` or `image` (a photo or screenshot). **Its form** (`form`): `written`, `mc` (multiple choice) or `draw_on_figure`. Two fields of each answer unit (section 3.3).
- **Layout code:** the eight characters every printed page's QR code carries after the exam code.

## Summary

| # | What | Where |
|---|---|---|
| Ruled (15:11) | **The exam record spec, version 1.0**: approved, with the four changes below | Section 3 |
| Ruled (15:11) | Resuming from the zip: every step dated; the question "Has this exam already been given to students?"; never Proof by default | Sections 4.4 and 5.4 |
| Ruled (15:12) | Which GradeLoop made a record: its version and the fingerprint of its own shipped files | Section 4.3 |
| Ruled (15:14) | Three AI kinds (reading, categorizing, suggesting), each on or off, each with its own service and model | Section 6.1 |
| Ruled (15:16) | How the answer arrives (`arrives`) and its form (`form`): two fields per unit (A5) | Section 3.3 |
| Ruled (E42) | Certified up to the print shop; R3 withdrawn; the demo's part | Section 9 |
| Ruled (E43) | The terms, versions, certification runs, the post-prepared folder | Sections 4 and 5 |
| Ruled (E44) | Labels: GradeLoop's generic labels by default; the instructor's labels as written, one choice for the whole exam | Section 3.1.2 |
| Ruled (E45 (R5)) | Draw-on-the-figure answers print the figure inside the answer box | Section 3.1.1 |
| Ruled (E45 (R6), 15:14); moved (E46) | Check for names skips units that are not AI, and covers every kind sent to an outside service: the following release | Section 6.3 |
| Ruled (E46, 15:24) | This release stops at the print shop: the exam record carries every ruled field now; no page after the print shop changes | Section 10 |
| Ruled (E45 (R7)) | The question check of E41 uses GradeLoop's fixed rules, as advice; no AI call | Section 6.4 |
| Ruled (E45 (R8)) | Homework and labs recorded as the kind of work; only exams print in this release | Section 1 |

## 1. Where the intake lives, and how the board names it

**A new step page, `GradeLoop_intake.html`**, used when the check-in says the exam comes as a pre-prepared folder. Print's Author step is not changed; it stays for exams already in progress (E27 (2)).

- **The check-in** gains one question, "How does your exam come in?": **A prepared folder** (the stage 1 files, or a post-prepared folder GradeLoop gave back) or **Author, as before**. It is stored as `checkin.json` `exam.source`: `"prepared_folder"` or `"author"`. A check-in from before this release has no `exam.source`, which is read as `"author"`, so 1.1 and 1.2 exams work as they do (E15).
- **The kind of work** (exam, homework, lab assignment) is recorded from the check-in (E18) in `checkin.json` `exam.kind`. **In this release only an exam goes on to print (E45 (R8)).** For homework or a lab, the intake runs to a certified record, then says plainly that the student package is not in this release.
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

## 3. The exam record spec, version 1.0 (approved 15:11, with the changes of 15:11 to 15:16)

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
labels: generic | as written                       <- new (E44): one choice for the whole exam

## Instructions for students (optional)

<the exam file's "Instructions"; a sentence giving the original page count is left out and reported>

## Questions (required)

## Question <n>
label: <the label printed for this question>       <- new (E44)
<the question's stem, the instructor's words>

### (a)
label: <the label printed for this part>           <- new (E44)
points: <p>
answer space: <s> cm                               (a written answer)
answer: mark one of A B C D                        (multiple choice, in place of answer space)
answer: draw on figure Q<n>_<k>                    <- new (E45 (R5)), in place of answer space
<the part's words, its points phrase "(5 pts.)" taken out (N1)>
![](figures/Q<n>_<k>.png)                          (each [FIGURE Qn_k: ...] placeholder, where it stood)

## Reference material (optional)
<as the exam file has it, text and figure lines; the "[REFERENCE SHEET: ...]" line and
 "handed out separately: ..." lines are left out>                    <- printed (revision 10, E48)

## Reference sheets (optional)                                       <- revision 10 (E48): 1.2's form
pages: 1-<the PDF's page count>
file: <name>.pdf                                                     (the PDF is copied to author\<name>.pdf)
```

**The rules:**
- **Numbers:** `<n>` is the question's place in the exam, 1, 2, 3 in order, whatever its own label says.
- **Sub-parts:** they are `### (a) (ii)`. A question without parts carries its own `points:` and `answer space:` under `## Question <n>`.
- **Labels:** every `label:` line holds the label to print, from the choice in section 3.1.2. Print prints it in place of "Question <n>" (a Print change, E44).
- **Draw on the figure (E45 (R5)):** `answer: draw on figure Q<n>_<k>` prints that figure inside the unit's answer box, and the box's height is the figure's. The figure is not printed again elsewhere (a Print change).
- **Reference material (revision 10, E48; ruled (a), André Knoesen, 19:16):** Print prints the `## Reference material` section after the last question, on the exam pages, under the heading "Reference material", as text and figures (each figure line as in a question), with no answer box and no points. "handed out separately: <what it is>" lines are not printed. Today Print reads this section and prints nothing of it; this is a Print change, named in its commit.
- **A reference-sheet PDF (revision 10, E48, André Knoesen, 19:17):** a PDF in the folder named under "Reference material" as `[REFERENCE SHEET: <file>.pdf]` goes into `record\pre_prepared\` and the version's `content` like any other file, is copied byte for byte to `author\<file>.pdf`, and is named in the author input in 1.2's form: `## Reference sheets`, `pages: 1-<n>` (every page, `n` read from the PDF when the version is made) and `file: <file>.pdf`. Print then prints its pages as 1.2 prints reference sheets: unchanged, uncoded, after the exam pages, starting on a sheet of their own. **Order:** reference text first (on the exam pages), then the PDF's pages. **One PDF in this release:** 1.2's form names one file; a second `[REFERENCE SHEET: ...]` line stops the gate (`reference-sheet-many`, section 8). Its `[REFERENCE SHEET: ...]` line is not printed as text.
- **How the Certifier's runner reads the printed reference pages (revision 10; the print record, not the print file):** `exam\exam.json` already lists, in print order, `page_roles` (the coded pages) and `uncoded_pages` (after them); each page of a reference-sheet PDF is `"formula"` there, in the PDF's order, and scratch pages are `"scratch"`. A booklet's page k is coded page k for k up to `pages`, and uncoded page k − `pages` after that. **Proposed, for a yes (one added field, read by nothing after the print shop):** `exam.json` gains `reference: { text_pages: [<booklet pages carrying the reference text>], sheet_pages: [<booklet pages of the PDF, in its order>], file: "<file>.pdf" | null, sheet_pages_in_file: [1, 2, ...] }`, so "after the questions, in order, page for page" is read directly: every `text_pages` entry is at or after the last question's page, every `sheet_pages` entry is after every coded page, and `sheet_pages_in_file` is 1 to n in order.
- **Text:** copied word for word, except that the points phrase is taken out, citation marks are removed (the gate's repairs), and each figure placeholder becomes a figure line.

#### 3.1.2 Labels (E44, amends E6)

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
  "exam_record": { "version": 1 },
  "history": [ { "status": "approved", "by": "<name>", "at": "<ISO time>", "version": 1 } ] }
```

The new fields are `answer_solutions`, `common_errors`, `exam_record` and `history`.

**Which version a rubric file belongs to (revision 8, the Certifier's reading 5):** a rubric file names its version by number only, `exam_record: { version: k }`, never by the version's fingerprint. The link runs one way: the version's `content` holds each rubric file's SHA-256, taken over the file's bytes as written, whole, with nothing left out; the version's fingerprint covers `content` (section 4.2). A file cannot carry the fingerprint of a record that holds the file's own hash, so revision 7's `fingerprint` here made a circle; the number is known before the file is written and hashed, so none remains. The print record, made after the version, still names both number and fingerprint (section 3.2.3).

**The rules:**
- **Kind A (add):** `mode: "add"`. The items are in the order written, ids `i1`, `i2`, and so on, each `pts` positive, adding up exactly to `points`.
- **Kind B (subtract):** `mode: "subtract"`. Each deduction `- −2: what loses it` is an item with `pts: -2`, and the `none` item reads "Nothing to take off". The floor at zero is Grade's score rule (`rubScore`, `Math.max(0, ...)`), as the rubric file states.
- **Final answer:** `answer` is the rubric's final answer. Where only the solutions file has one, `answer` is that one.
- **A later edit (E14):** that question is approved again, and the edit makes a new version (section 4). Every approval is kept in `history` (walk finding, 10:01).

#### 3.2.2 `solutions_approval.json` in the exam folder

As 1.2 writes it, with **new** `"via": "intake"` and `"exam_record": { "version" }`, by number only, for the same reason as the rubric files (section 3.2.1). It is in `content` like them.

#### 3.2.3 The answer units, for Check for names, the AI reader and Grade

`exam\exam.json` `boxes[n]`:
- `name`, `points` and `people_only`, as 1.2 reads them; `people_only` is the opposite of the unit's AI tick.
- **New:** `arrives` (`"handwritten"`, `"typed"`, `"image"`) and `form` (`"written"`, `"mc"`, `"draw_on_figure"`), copied from the unit (section 3.3). In this release every unit of a printed exam is `handwritten`.
- **New:** `exam.json` names its `exam_record` `{ version, fingerprint }`, which makes it the print record (E43).

### 3.3 The exam record's metadata: `record\v<k>\exam_record.json`

```json
{ "gradeloop_exam_record": "1.0", "exam_id": "<a random id, made once per exam record>",
  "version": 1, "based_on": null, "kind": "exam",
  "pre_prepared": { "fingerprint": "<hex>", "files": { "<name>": "<sha256>" } },
  "labels": "generic",
  "units": [
    { "n": 0, "name": "1", "label_generic": "1", "label_as_written": "Question 1",
      "question": "1", "part": null, "sub": null, "level4": null,
      "points": 20, "space_cm": 10, "space_defaulted": false,
      "arrives": "handwritten", "arrives_set_by": "default",
      "form": "written", "choices": [], "figure": null,
      "ai": true, "flags": [] } ],
  "total": 100, "stated_total": 100,
  "ai_use": { "scope": "all",
              "reading":      { "on": true,  "service": "<service>", "region": "<region>", "model": "<model>" },
              "categorizing": { "on": true,  "service": "<service>", "region": "<region>", "model": "<model>" },
              "suggesting":   { "on": false } },
  "approval": { "by": "<name>", "at": "<ISO time>" },
  "content": { "author/author_input.md": "<sha256>", "author/figures/Q3_1.png": "<sha256>",
               "grading/rubric/q00.json": "<sha256>" },
  "changes": [ { "field": "units[1].space_cm", "from": 10, "to": 6, "by": "<name>", "at": "<ISO time>" } ],
  "made_by": { "gradeloop": "<version>", "fingerprint": "<hex>" } }
```

**The rules:**
- `n` is the unit's place, the order of the boxes Print lays out: `exam.json` `boxes[n]` and `q<NN>.json` (NN = n) are the same unit.
- `name` is the printed label (section 3.1.2).
- `space_defaulted` marks GradeLoop's default (10 cm a part, 15 cm a question without parts, E26).
- **`arrives` and `form` are two fields, not one (A5).**
  - `arrives`: its default comes from the kind of work (an exam: `handwritten`); the gate may propose another where the folder says so; the instructor confirms it on the answer-unit screen. `arrives_set_by` is `"default"`, `"gate"` or `"instructor"`.
  - `form`: from the folder (`answer: mark one of`, `answer: draw on figure`), otherwise `written`.
  - **What follows from `arrives`, with the unit's AI tick on:** `handwritten` is read by the AI (reading, OCR) before categorizing or suggesting; `typed` needs no reading call, and its text goes to Check for names as text (S4) and on to categorizing and suggesting; `image` starts not-AI (S5).
- **`ai_use`** is the check-in's choice, carried in every version (section 6.1). A kind that is off has no service or model and is neither requested nor stored.

## 4. Versions and certification (E39, E43)

### 4.1 Making a version

- **Version 1** is made at the approval.
- **A new version** is made whenever, after a certification, anything in section 3 changes: an answer space, how an answer arrives or its form, an AI tick, the labels choice, a rubric edited and approved again in Grade (E14; see below for this release).
- **Never an edit in place:** a new version is a new folder `record\v<k>\` with its `exam_record.json` (`based_on: k−1`, and `changes` saying what changed, by whom, when). The shop files (`author\`, `grading\rubric\`) are rewritten from it.
- **A rubric edited in Grade, in this release (E46):** Grade's page does not change, so Grade's rubric editor does not make the version. **Confirmed (André Knoesen, 15:32):** the intake makes it instead. Whenever the intake page opens, and before any zip is written or Proof runs, it compares `grading\rubric\` with the last version's `content` fingerprints; a rubric approved again in Grade then becomes a new version, certified as usual, with `changes` naming the rubric and the approval from its `history`. A rubric changed but not approved again stops the zip with "Question <label>'s rubric was changed in Grade and not approved again." (`data-code="rubric-not-approved"`) In the following release, Grade's rubric editor calls the intake module itself.

### 4.2 Certifying a version

- **When:** each version is certified automatically as soon as it is made, against the exam record spec (section 7 lists the checks, each with a code).
- **The fingerprint:** the SHA-256 of the version's `exam_record.json` written canonically (keys sorted, no spaces), which holds every content file's SHA-256.
- **The run is recorded:** each certification run is added to `record\certifications.json`: when, the version, the fingerprint, each check passed or failed, and which GradeLoop ran it (`made_by`, section 4.3).
- **Nothing uncertified leaves:** Proof and the print file go only from a certified version. **Print's stops on the intake route, each with its code** (revision 10; shown in `#intakeStop` on `print-confirm`, with `data-code`): `content-changed` (below); `not-certified`, "GradeLoop's last check of its own files for this version did not pass. Open Bring in your exam and check them again there." (no certification run for the latest version, or its last run failed); `layout-failed`, "Print cannot lay out this version: <Print's own reasons>." (Print's reading of `author\author_input.md` gives problems, which would otherwise fail silently; and, the Certifier's reading 12, an answer space that cannot fit a page with its words, such as 40 cm: on this route Print never makes a box smaller than the version says, which 1.2's layout does to fit a page, and stops instead). Print checks that `author\` matches the latest certified version's `content` fingerprints before Proof; a mismatch stops it: "The exam's files have changed since GradeLoop last checked them." On the intake route this stop shows on Print's `print-confirm` screen (`#v3`, the screen whose button makes the proof), with `data-code="content-changed"`, before Proof; it is not part of the `author-content` screen, which never shows on this route.

### 4.3 Which GradeLoop made a record (ruled, 15:12)

Every record (the gate's result, each version, each certification run, each step record, the print record, the zip's manifest) carries `made_by: { gradeloop, fingerprint }`.
- `gradeloop` is `gl_version.js`'s version.
- `fingerprint` is the SHA-256 of GradeLoop's own shipped files, computed when GradeLoop starts, over a fixed list: each listed file's path and SHA-256, one line each, in the list's order, hashed together. The list is itself a shipped file (`gl_files.json`) and is the first entry. Nothing is written into `gl_version.js`; the last commit of a release still changes only `VERIFYING.md`.
- **Replay** (section 5.6) takes the GradeLoop whose files give the same fingerprint.
- **A test** changes one shipped file in a copy and checks that the fingerprint changes; and checks that the same files give the same fingerprint twice.

### 4.4 Every step is recorded with its date and time (ruled, 15:11)

Each step on the exam is added to `record\steps.json`: `{ step, at, by, version, made_by, result }`, where `step` is one of `gate`, `version`, `certification`, `approval`, `proof`, `print_file`, `zip_given`, `resumed`, `given_to_students`, `back_to_proof` (revision 11, section 4.5). `at` is the date and time; `by` is the name from the check-in. The zip carries this record (section 5.2).

### 4.5 After the print file, the exam is frozen (revision 11; André Knoesen, 20:51 to 20:52; E10)

The hand-over to the print shop is the contract. Once the print file is made, only a rubric may change, in Grade, as the exception (E14, E40, E47 (5)).

- **When it is frozen:** the steps record has a `print_file` step with no `back_to_proof` step after it.
- **What is frozen:** the answer-unit screen (every field of every unit) and the labels choice are read-only, and no change on them makes a version. The screen says, in one plain line: "This exam is printed. Its questions, points and answer spaces are fixed. Only a rubric can still change, in Grade." The solutions and rubrics screen, Check again, and Save your exam's zip stay as they are.
- **The one way to change the exam after printing:** **Go back to Proof**, a deliberate step (A6), on the answer-unit screen while it is frozen, and on the zip screen after "No" to "Has this exam already been given to students?" (section 5.4). It says "Papers already printed would no longer match a new print.", is recorded in the steps record as `back_to_proof` with who and when (from the zip screen, the `given_to_students` step is recorded as well), and then unfreezes the answer-unit screen. The next print file freezes it again.
- **A rubric approved again in Grade** still becomes a new version (section 4.1, E47 (5)). It is the only version made after printing without going back to Proof, and it does not unfreeze anything.
- **Hooks:** the frozen answer-unit screen carries `data-gl-frozen` on its `section`, and its line is `#frozenSay`; Go back to Proof is `#goBackToProof` on the answer-unit screen and `#backToProof` on the zip screen. A frozen field is `disabled`.
- **The confirmation (the Certifier's reading 16; A6):** either Go back to Proof opens one confirmation, `#backToProofAsk`, which says "Papers already printed would no longer match a new print." Its button `#backToProofConfirm` records the step and unfreezes; `#backToProofCancel` ("Keep the exam as printed") records nothing and leaves the exam frozen. Nothing is recorded before the confirmation.
- **Tests:** after the print file, a change typed on the answer-unit screen is refused (the field is disabled, no version is made); Go back to Proof records `back_to_proof` and a change then makes the next version, checked at once; a rubric approved again in Grade after printing makes a new version while the screen stays frozen.

## 5. The post-prepared folder, given back as a zip (E43)

### 5.1 When and what it is called

- **When:** after the certification of version 1, and again after each new version.
- **The page says, plainly:** "Keep this zip in place of your prepared folder: it holds your exam as it now stands, with the print record, so you can pick it up again without going through the steps again."
- **The name:** `<exam name>_v<k>_gradeloop.zip`, made from the exam's name with only letters, digits, spaces and `. _ -`.
- **The record:** its fingerprint (the zip's bytes) is added to `record\given_back.json` with the version and the time.

### 5.2 What the zip holds

```
<exam file>.md            the exam, in the input spec's form, as the version stands, under the name the gate took
                          it by (the Certifier's L1 finding, 21 December: a name made from the exam folder's can carry
                          "as written", which the gate sets aside, input spec 0.6 section 1)
<solutions file>.md       the solutions, under the name the gate took them by
<rubric file>.md          the rubric, with any edits (kind A or B, as in the rubric files)
figures\Q<n>_<k>.png ...  the figures, byte for byte
<file>.pdf                the reference-sheet PDF the version prints, byte for byte, at the zip's top level (revision 10,
                          the Certifier's reading 11), where the gate finds it again
gradeloop\manifest.json   every file in the zip with its SHA-256; the exam_id, the version, the version's fingerprint;
                          made_by (GradeLoop's version and fingerprint); when it was written
gradeloop\steps.json              every step with its date and time: gate, versions, certifications, approval,
                                  Proof, print file, zips given, resumptions (section 4.4)
gradeloop\exam_record.json        the version given back (section 3.3)
gradeloop\rubric\q<NN>.json      the version's rubric files, byte for byte, with any edits and their history (Z1, revision 10)
gradeloop\solutions_approval.json the version's approval file, byte for byte (Z1, revision 10)
gradeloop\versions\v1.json ...    every earlier version, with what changed, by whom, when
gradeloop\gate.json               the gate's result on the pre-prepared folder
gradeloop\certifications.json     every certification run
gradeloop\print_record.json       exam\exam.json, if the exam has been printed (booklet codes only)
gradeloop\checkin.json            the check-in's choices for this exam (no student data)
gradeloop\pre_prepared\...        the pre-prepared folder as brought, byte for byte, for replay
```

**Restored as they are (Z1, revision 10; coordinator, 19:28; E43 "rubrics with any edits"):** picking up in a new exam folder copies `gradeloop\rubric\q<NN>.json` to `grading\rubric\` and `gradeloop\solutions_approval.json` to the exam folder, byte for byte; nothing is made again from the rubric Markdown. With them the version's `content` fingerprints hold on another computer, and the version is certified again there as section 5.4 says. (There is no "held" state and no code for one.)

**The three Markdown files are rewritten from the version (proposed, revision 10; not built before the coordinator's yes).** E43: the zip holds the exam as it now stands, in the input spec's form. What the input spec can carry, and so what is rewritten:
- **Points:** in `<name>_exam.md` and `<name>_solutions.md`, each answer unit's points phrase (the one the gate read: `(5 pts.)`, `(3 points)`, `(1 pt.)`, in the heading or right after the label) becomes the version's points, in the instructor's own style (`pts.` stays `pts.`, `points` stays `points`, `1 point` singular). A question's own stated points, and a total stated in the instructions, are rewritten to the version's sums where the gate read them.
- **The rubric:** `<name>_rubric.md` is written from the version's rubric files (kind, each unit's items with their points and words, final answers, with any edits), as now.
- **Everything else is the instructor's words, byte for byte:** every other character of the exam and solutions files is unchanged, as the test checks (the rewritten file, with the changed points phrases put back, equals the brought file).
- **What the spec cannot carry stays in the records only:** the answer space, how an answer arrives, the AI ticks and the labels choice (the spec gives none of these), and a form changed from what the words propose (multiple choice or draw-on-figure is read from the words; GradeLoop does not rewrite the words). On picking up, the version comes from `gradeloop\exam_record.json`, never from the Markdown, so nothing is lost; the gate run of section 5.5 then checks units, labels and points against the version.
- **A test:** change 2(a)'s points after certification (and its rubric items to match, approved again); the zip's exam, solutions and rubric carry the new points, its gate gives the version's points, and every other byte of the exam and solutions files is as brought.

**Records:** the records about the exam itself, each naming the GradeLoop version and fingerprint that made it, so the record can be replayed on the same code, from the pre-prepared folder to the print record (section 5.6).

### 5.3 What it never holds (E43 item 5)

No student data, ever: no class list, scans, names, booklet-to-student matches, grades, record of use, Check for names' results, or who graded what. Nor GradeLoop's working files, such as `record\units_draft.json`. The zip is written from a fixed list of what may go in (section 5.2), never by copying the exam folder.

**A test** plants a class list, a scan and a grades file in the exam folder and checks that none reaches the zip.

### 5.4 Picking up again (ruled, 15:11)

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

**Where GradeLoop resumes:**
- **The folder:** in the same exam folder (the last version given back), with that version as the current one; nothing is copied back. On another computer, or in a new exam, a new exam folder is made with the check-in filled from `gradeloop\checkin.json` for the instructor to read and sign as usual; the exam record is restored with its versions, certifications and steps, and the version is certified again on this computer, the run recorded.
- **With no print record:** at the step the board names from the steps record (Proof at the latest).
- **With a print record:** GradeLoop shows what it knows, from the steps record ("Printed on <date>, <n> booklets"), and asks: **"Has this exam already been given to students?"**
  - **Yes:** the print record is restored as the print, and GradeLoop resumes at Exam day or scan-in. Reprinting needs a deliberate choice, with a plain warning: "Papers already given to students would no longer match a new print."
  - **No:** the instructor chooses to keep that print, or to go back to Proof.
  - **The answer** is recorded in the steps record (`given_to_students`, with name and time) (A6).
  - **Never Proof by default:** no button is preselected and nothing moves until the instructor answers.

### 5.5 It passes the gate itself (E43 item 2)

- **When:** each time a zip is written, before it is given to the instructor.
- **What runs:** GradeLoop runs its own gate on the zip's top-level files and figures (the gate reads only `.md` files and `figures\`, so `gradeloop\` is not read).
- **What must hold:** the result must be no stop, the same answer units, labels and points as the version, and the same rubric items and final answers.
- **On a failure:** something was lost between the folder and the exam record. GradeLoop stops, does not give the zip, and says what differs.

### 5.6 Replay (E43 item 7)

From `gradeloop\pre_prepared\` and the version's recorded choices (`changes`, the labels choice, the AI ticks, the approval), the GradeLoop whose files give the recorded fingerprint (section 4.3) reproduces the exam record and, through Print, a print record.

**A test** replays a zip and compares the print record field for field. The layout code is the one exception, listed as such in the test: it hashes the print file's bytes, which carry the save time (the layout-code fault, filed for Print in a later release, E42).

### 5.7 The zip is what a user sends for help (E43 item 8)

- **HELP:** the section on reporting a problem says to attach the exam's zip, and why that is safe: it holds no student data, only the instructor's own files, GradeLoop's records about the exam, and booklet codes.
- **"Copy for a bug report":** the existing control points to the zip and where it is.

## 6. The AI metadata (E40) and the question check (E41)

### 6.1 The check-in's AI choice: three kinds, each with its own service (ruled, 15:14; E40)

```json
"grading": { "ai_use": {
    "scope": "all" | "some" | "none",
    "reading":      { "on": true,  "service": "bedrock", "region": "<region>", "model": "<model>" },
    "categorizing": { "on": true,  "service": "ollama",  "region": null,       "model": "<local model>" },
    "suggesting":   { "on": false } }, ... }
```

- **The three kinds:** `reading` is the AI reader's Read (OCR); `categorizing` sorts answers by the rubric's items; `suggesting` proposes a score from the approved rubric. Each is on or off on its own.
- **Each kind names its own service and model**, so each can go to a different service: for example no reading at all, and categorizing done by a local model in Ollama. A service is either **outside** (it sends answers off this computer) or **local** (it sends nothing out); GradeLoop keeps a fixed list of which services are local.
- **What is not chosen** is neither requested nor stored: the AI call asks only for the kinds that are on, and a kind that is off has no service, model or results anywhere. **The AI reader's part is the following release (E46):** in this release the reader keeps one service and asks as in 1.2, from `grading.ai` kept in step (below).
- **In this release** the check-in may offer one service and model for all three kinds; the exam record, and the code that reads it, keep a service per kind.
- The check-in selects nothing per question (A3).
- **With `scope: "none"`:** every kind is off; no AI tick and no AI panel anywhere.
- **For 1.2's code:** `services.ai_grading` and `grading.ai {service, region, model}` are kept in step (true when any kind is on and `scope` is not `"none"`; the service of the first kind that is on), so 1.2 code that reads them is unchanged.
- **For a check-in from before this release:** it has no `ai_use`, which is read as `scope: services.ai_grading ? "all" : "none"`, with all three kinds on or off together and each kind's service and model from `grading.ai`.

### 6.2 The answer-unit screen's tick

- **Where it is kept:** one AI tick per unit, in the exam record (`units[n].ai`).
- **When it shows:** only with `scope` `"some"` or `"all"`. Every tick starts ticked, except a unit whose answer arrives as an `image`, which starts unticked (S5).
- **A unit changed to `image` after its tick was set** (revision 8, S5, A6): the tick is taken off when `arrives` becomes `image`, and the screen says so beside the unit: "An image answer starts as people only." Ticking it again is a deliberate step, recorded in the version's `changes` with who and when (`units[n].ai`, `from` false, `to` true). Changing `arrives` back from `image` does not tick it again by itself. After certification each change makes a new version, as any change does (fixture `R4_image_people_only`).
- **What a tick sends:** the kinds that are on, by how the answer arrives (section 3.3): a `handwritten` answer is read first, then categorized or suggested; a `typed` answer skips reading.
- **A change:** after certification, a change makes a new version.
- **At print:** `exam.json` `people_only` is set to `!ai`.

### 6.3 Who reads the tick (E45 (R6), ruled 15:14; the following release, E46)

**In this release:** the AI reader, Grade and Check for names keep their 1.2 behaviour. Of the exam record's AI fields they read only `people_only` in `exam.json`, from the AI tick, as 1.2 already does. **In the following release**, tested together with the page redesign:

- **The AI reader and Grade:** they already skip `people_only` boxes; no change.
- **Check for names:** it checks only units with `ai` true, and only for the kinds that go to an **outside** service; a kind run by a local service sends nothing out and needs no check. What it checks is what would be sent: the reading of a `handwritten` answer, the text of a `typed` answer (S4). Its record says how many answers it left out as people only, and which kinds it covered.

### 6.4 The question check after the AI selection (E41; E45 (R7), ruled)

- **When it runs:** as soon as the AI selection is made, and again whenever a unit is made non-AI.
- **What it runs:** GradeLoop's fixed rules (`gl_question_check.js`, `QC.checkQuestion`), on the text of every unit still AI. There is no AI call.
- **What it shows:** each flagged unit with "Consider making this part non-AI (people only)." This is advice only (A6). It is kept in `units[n].flags`.
- **The chat-assistant check:** it stays Print's protection, before Proof, when the check-in has it on, as in 1.2.

## 7. The certification's checks (E39 (c))

A failure stops before Proof, in plain words. Each check has a code. A run lists **every** check that fails, not only the first, so a planted fault is found by its own code whatever else it disturbs (N11).

**The print-shop part:**
- `author\author_input.md` reads with no problems: every unit of the version is one of its units, none missing or extra (`unit-missing`, `unit-extra`).
- Points add up to each question, to the exam and to any stated total (`points-sum`).
- Every unit has points, answer space or another form, how its answer arrives, its label and its AI tick (`unit-incomplete`).
- Every kind that is on names a service and model; every kind that is off has none (`ai-use-incomplete`).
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

**The version's own record (1.4, F14):**
- The version's `changes` agree with its units, its labels choice and its rubrics, and with the version before it (`changes-mismatch`). For each unit's points, answer space, how its answer arrives, its form and its AI tick, and for the labels choice: the version holds the last value recorded, the version before held the first value recorded as `from`, and a value that differs from the version before is recorded. For each rubric: a recorded change happened, and a change that happened is recorded; GradeLoop's own stamp on the file (the unit's name, its points, the version's number) is not a change. Version 1, or a version whose predecessor's record is not at hand, is compared with its recorded values only. The AI tick is not compared where the check-in has no AI.
- Its words on screen: "Version <k> and its own record of changes disagree. <what disagrees>. Open the answer units, set each one named here as you want it, and GradeLoop makes a new version." What disagrees names the unit, for example: "1(a), whether the AI may read it: the record says it was changed to no, but this version holds yes". On opening the exam again, from the recorded run: "This version does not hold the changes its own record says were made."

**On screen:** "certified" never appears (input spec, section 7). The screen says "GradeLoop checked its own files: everything is in place."

## 8. The gate (B2)

- **Where it runs:** in the browser, in a module of its own, `gl_intake.js` (`GLI`), read by the intake page and by Node tests. No Python and no model call.
- **What it follows:** input spec section 7, and the prototype rule for rule where they agree. **Where they differ, the spec rules** (revision 8): a unit with no final answer in either file stops, `no-final-answer` (the prototype gives only notes, X13); an exam without `END OF FILE` is reported, `no-end-of-file`, not a stop (the prototype stops, X16).
- **Depth (revision 8, the Certifier's reading 2):** depth is read from the headings' nesting, not from the label's style. A question is the top heading; a part is the next level (a heading `(a)`, or a paragraph starting `(a)`); a sub-part is a heading one level below its part (`i.`, `(ii)`). Any heading one level below a sub-part is a **fourth level**, whatever its label (`##### (A)` under `#### i.` in fixture L2). A sub-part with fourth-level headings is not an answer unit; each fourth-level item is. The gate reports `labels-deep` (no stop); the unit's place carries `level4` (section 3.3) and the answer-unit row `data-level4`; in `author\author_input.md` the item is `### (b) (iii) (A)`.
- **What it returns:** `{ roles, units, findings, repairs, reports }`. Each finding is `{ kind: "stop" | "repair" | "report", code, files, units, text }`, where `text` is the plain sentence the instructor can paste to a chat assistant.
- **Codes:**
  - stops: `no-exam`, `two-exams`, `no-solutions`, `two-solutions`, `no-rubric`, `two-rubrics`, `no-points`, `parts-sum`, `total-differs`, `labels-differ`, `points-differ`, `no-solution`, `no-final-answer`, `no-kind`, `mixed-kinds`, `kind-a-sum`, `kind-b-no-floor`, `figure-no-image`, `image-unused`, `solution-figure-in-exam`, `solution-figure-name`, `solution-figure-no-blank`, `reference-missing`, `reference-sheet-missing` (revision 10: a `[REFERENCE SHEET: <file>.pdf]` line names a PDF that is not in the folder), `reference-sheet-many` (revision 10: more than one reference-sheet PDF named; one in this release), `math-error`;
  - repairs: `citation-marks`, `code-block`;
  - reports: `asks-identity`, `page-reference`, `final-answers-differ`, `no-end-of-file`, `file-unused` (revision 10: this includes a PDF the exam does not name), `labels-deep` (more than three levels, E44).
- **It is exact:** the same folder gives the same result, in the same order, every time.

## 9. The demo, and what this release certifies (E42)

**Certified up to the print shop.** The intake release is certified up to the exam record's print-shop part. Nothing after the print shop is retested in this release; scan-in onward stays as in 1.2.

**The demo:** `DEMO101_prepared` (the Certifier's fixture C1e) must give a print-shop part matching the demo's own in questions, points and answer boxes:
- five units, in the demo's order;
- points 20, 15, 15, 25, 25;
- answer spaces Q1 10 cm, 2(a) 6 cm, 2(b) 6 cm, Q3 10 cm, Q4 10 cm, set on the answer-unit screen as an instructor would (the defaults give other boxes);
- the figure, named `Q3_1.png` as the spec names figures (in the pre-prepared folder's `figures\` and in `author\figures\`), with the bytes of the demo's `Q3.png`.

**Labels:** with the labels `generic`, the names are `1`, `2(a)`, `2(b)`, `3`, `4`; the demo's own record names them `Q1`, `2(a)`, `2(b)`, `Q3`, `Q4`. The match is by question, part and points, not by the printed name, unless the Certifier wants the fixture made with labels `as written` and the instructor's labels set to the demo's.

**The layout-code fault** is not changed in this release (E42).

## 10. What does not change (E46)

**This release stops at the print shop.** No page after the print shop changes: exam day, scan-in, Sort and match, Check for names, the AI reader, Grade and Return stay as in 1.2. The changes in Print are E44 (labels), E45 (R5) (the figure inside the answer box), and, in revision 10, E48 (the reference material printed: its text and figures after the questions, and a reference-sheet PDF named in the author input in 1.2's form, section 3.1.1), each named in its commit; and the codes of Print's two plain stops (section 4.2).

**The exam record carries every ruled field now** (the three AI kinds each with its service and model, `arrives`, `form`, the labels choice, the steps record). Nothing after the print shop reads them yet, except what 1.2 already reads: `people_only` in `exam.json`, from the AI tick.

**Moved to the following release**, tested there together with the page redesign:
- E45 (R6): Check for names skipping non-AI units, and covering only the kinds sent to an outside service (section 6.3), and the blank-box skip (E35);
- the AI reader asking only for the kinds that are on, each from its own service and model (section 6.1);
- Grade's rubric editor making a new version itself (section 4.1; in this release the intake makes it);
- Grade's record and the bulk-accept wording (E36), and Return's stop (E37).

Also unchanged: the Author route (E27 (2)), every 1.2 test, and exams from 1.1 and 1.2, which keep working (E15).

## 11. Hooks for the Certifier's runner (to observe, never to shortcut)

- **Screens:** each screen is a `section` with `data-gl-screen` (section 1), and its one primary button has `data-gl-primary`.
- **The gate's list:** `<ol id="gateList">`, one `<li>` per finding with `data-kind` and `data-code`. The roles table has `<tr data-file="<name>" data-role="<role>">`, each with a role `<select>`.
- **The answer units:** `<tr data-unit="<n>">` with fields `data-f="points|space_cm|arrives|form|ai"`; defaulted values carry `data-defaulted`. The labels choice is `#labelsChoice`, with both labels shown per row (`data-label-generic`, `data-label-as-written`).
- **The approval:** `#intakeApprove`. The certification list is `<ol id="certList">` with `data-code` and `data-ok`.
- **The zip:** `#zipSave`. The pick-up checks' result is `<ol id="zipCheck">` with `data-code` (`zip-file-changed`, `zip-not-last`, `zip-other-exam`, `zip-ok` (no other codes: a zip in a new exam folder is taken up, revision 10), and, when **Save your exam's zip** stops on a rubric changed in Grade and not approved again, `rubric-not-approved`, section 4.1). The question on resuming is `#givenToStudents`, with `data-answer="yes|no"` on its two buttons, neither preselected.
- **The frozen exam (revision 11, section 4.5):** `section[data-gl-screen="intake-units"][data-gl-frozen]`, `#frozenSay`, `#goBackToProof`, `#backToProof`, the confirmation `#backToProofAsk` with `#backToProofConfirm` and `#backToProofCancel`; the step `back_to_proof`.
- **Print's stops on the intake route:** `#intakeStop` with `data-code` `content-changed`, `not-certified` or `layout-failed` (section 4.2, revision 10).
- **Read-only state:** `window.GLI.last`, a frozen copy of the last gate result, version, certification run, zip check and GradeLoop's own fingerprint (`made_by`). Nothing in it can be written back, and no hook skips a screen.
- **Going back to a screen:** every control that returns to an earlier intake screen carries `data-gl-goto="<that screen's data-gl-screen>"`; back to the answer units is `data-gl-goto="intake-units"` (the Certifier's reading 3).
- **Required fields:** they carry the red outline (`need`) until filled, and the primary button waits (U-2).

## 12. What the Certifier's runner needs, and the fixtures

Written by the GradeLoop Certifier, 20 December 2026, 15:25, for revision 3 (`f4e714b`); added here as it stands. The rule it gives holds for every hook: a hook lets the runner *see* what a person sees, or put a file where a person would choose one. No hook skips a screen, writes a record, or decides anything.

### 12.1 What the runner needs beyond section 11

| # | Need | Why the runner needs it |
|---|---|---|
| N1 | **Choosing a folder.** The intake page takes the prepared folder only through `window.showDirectoryPicker()`, called when the person presses **Choose your prepared folder**. | The runner replaces that one function with the browser's private file system, as 1.2's tests do. A person still presses the button. |
| N2 | **Choosing a zip.** The zip is chosen only through `<input type="file" id="zipPick" accept=".zip">`, opened by **Choose your prepared folder** or its own button. | The runner gives it a file the way a person would (Playwright `setInputFiles`). |
| N3 | **Saving the zip.** **Save your exam's zip** (`#zipSave`) gives the zip as a browser download, with the suggested name of section 5.1. If GradeLoop uses `showSaveFilePicker`, it falls back to a download when that function is missing. | The runner catches the download and reads its bytes. It does not reach into GradeLoop's memory for them. |
| N4 | **Files, not only memory.** Every record named in sections 2 to 5 is written as a plain file in the chosen exam folder, at the paths given: `record\pre_prepared\`, `record\gate.json`, `record\v<k>\exam_record.json`, `record\certifications.json`, `record\steps.json`, `record\given_back.json`, `author\author_input.md`, `author\figures\`, `grading\rubric\q<NN>.json`, `solutions_approval.json`, and, after Print, `exam\exam.json`. Also, added in revision 9: `record\units_draft.json`, the answer-unit screen's values and their changes before the approval; it starts again when the gate's result changes, and becomes version 1 of the exam record at the approval (section 4.1). | The runner reads these files after each step. They are its main evidence; `GLI.last` is only a cross-check. |
| N5 | **Busy and done.** A screen that is working carries `data-gl-busy` on its `section` and drops it when done. When the gate finishes, `#gateList` carries `data-gl-done`, and so does `#certList` when the certification finishes. | The runner waits on what the page shows, not on a guessed time. |
| N6 | **Each gate finding** (`#gateList li`) also carries `data-files` (the file names, comma-separated) and `data-units` (the unit labels it names, as written, comma-separated). Repairs and reports are in the same list, with `data-kind="repair"` or `data-kind="report"`. The list's order is the gate's order. | Each faulted fixture must stop on exactly its fault: the code, the file and the unit. The order is compared between two runs (N12). |
| N7 | **Choosing between two candidates** (`two-exams`, `two-solutions`, `two-rubrics`). The roles table's `<select>` has `data-f="role"`. The candidate whose labels match the exam carries `data-labels-match` on its row. | The runner chooses as a person would, and checks that the gate names the matching one. |
| N8 | **Answer-unit rows.** Each `tr[data-unit]` also carries `data-name` (the printed label), `data-question`, `data-part` and `data-sub` (the unit's place, as in `exam_record.json`). Each field is an `input` or `select` whose value the runner reads. The labels choice `#labelsChoice` is a `select` with the values `generic` and `as written`. The labels-deep message carries `data-code="labels-deep"`. | Matching the demo by question, part and points (E42, E44), and the four-level case (R4). |
| N9 | **The question check's advice** (E41) shows in the unit's row as an element with `data-flag="asks-identity"` and the advice text. It shows again, or stays, after another unit is unticked. | The E41 fixture: flagged at selection, and again after another unit is made non-AI. |
| N10 | **The approver.** The name field on the approval screen is `#intakeBy`, prefilled from the check-in. The approval writes `approved_by` and `approved_at` to the files of N4. | The approval is checked with its name and time, against the run's own clock window. |
| N11 | **Checking again.** On the certification screen, **Check again** (`#certAgain`) runs the certification again on the files as they are now, recording the run, as a person would after a repair. On Print, the content check of section 4.2 shows its stop with `data-code="content-changed"`. | The runner plants each output fault of B4b in the exam folder's files (a unit missing from the metadata, an extra unit, points that do not add up, a rubric file without its final answer, a missing approval), as a disk fault would. It then presses **Check again**, and reads the stop and its code. It never edits GradeLoop's memory. |
| N12 | **The same folder twice.** **Check the folder again** runs the gate afresh. | The runner runs the gate twice on the same folder and compares `#gateList` (codes, files, units, order) and `record\gate.json` (E23: the same result every time). |
| N13 | **The check-in's AI choice** (E40, section 6.1) has these fields: `data-f="ai_scope"` with values `all`, `some` and `none`, and the kinds `data-f="ai_reading"`, `data-f="ai_categorizing"` and `data-f="ai_suggesting"`, each with its service and model fields beside it. | The three AI fixtures set the scope and the kinds through the check-in, as a person would. |
| N14 | **The UI rules (B5b, U-1 to U-14)** on each intake screen: exactly one visible `[data-gl-primary]`; the one-line why marked `data-gl-oneline`; "What happens and why" as `<details data-gl-why>`; required fields carrying `need` until filled, with the primary button waiting. | The runner checks the rules per screen; these marks let it find them without reading the layout. |
| N15 | **Not on this route** (E17): with `exam.source: "prepared_folder"`, Print shows no `author-format` screen, no figure screen and no content check. The runner reads `data-gl-screen` values as Print shows them, and expects none of those three. | B5's "no Author format round, no figure screen and no content check". |
| N16 | **Node.** `gl_intake.js` loads in Node (`require`) and exposes `GLI.gate(files)`, where `files` maps each name to its text (Markdown) or bytes (images), and `GLI.fingerprint(files)` (section 4.3). | A second reading of each fixture's gate result, compared with the screen's. It is never the evidence for a screen. |

### 12.2 The fixtures

All are invented, with no real exam and no real instructor's wording. They live in the Certifier's record at `certify\intake\fixtures\<name>\`. The runner copies each one into the browser's private file system for a run; nothing is added to the repository.

#### C1, the clean folders: each passes the prototype gate with no stop

| Name | Shape (modelled on) |
|---|---|
| `F1_numbered_kindB` | "1." headings, bold-paragraph parts, kind B with the floor, one solution figure with its image (EEC 130B's shape) |
| `F2_problem_smith` | "Problem 1: title (25 pts.)", paragraph parts, a Smith-chart-style figure drawn on (`answer` draw on figure), solution figures `Q4_2_solution_a` and `_b` given as descriptions only (EEC 130A Final's shape) |
| `F3_hash_subparts_kindA` | "## 1." with `### (a)` and `#### i.` sub-parts, kind A, no figures, final answers in the rubric only (EEC 170's shape) |
| `F4_roman_noparts` | "# Problem I (30 points)", no parts (ENG 17's shape) |
| `DEMO101_prepared` | The demo exam (`demo\DEMO101_exam\author\author_input.md`, figure `Q3.png`) with solutions and a rubric to the spec, taken from `demo\DEMO101_rubrics\` and its answer key. Five units; points 20, 15, 15, 25, 25; matched to the demo by question, part and points (section 9) |

#### C2, the faulted copies: one fault each, from a clean folder

| Name | Fault | Expected |
|---|---|---|
| `X01_two_solutions` | Two solutions files, same labels | stop `two-solutions` |
| `X02_second_exam` | A second exam's three files in the folder | stop `two-exams` (and its rubric `two-rubrics`) |
| `X03_kindB_no_floor` | Kind B with no floor | stop `kind-b-no-floor` |
| `X04_kindA_sum` | Kind A items of one unit not adding up | stop `kind-a-sum`, that unit |
| `X05_part_no_points` | A part with no points | stop `no-points`, that unit |
| `X06_parts_sum` | A question's parts not adding to its points | stop `parts-sum`, that question |
| `X07_total_differs` | A stated total that differs | stop `total-differs` |
| `X08_label_missing_rubric` | A unit missing from the rubric | stop `labels-differ`, that unit |
| `X09_figure_no_image` | A figure placeholder with no image | stop `figure-no-image` |
| `X10_image_unused` | An image used by neither file | stop `image-unused` |
| `X11_solution_figure_old_name` | A solution figure named `Q6_2` | stop `solution-figure-name` |
| `X12_reference_missing` | `[REFERENCE: ...]` with no reference material | stop `reference-missing` |
| `X13_no_final_answer` | A unit with no final answer in either file | stop `no-final-answer`, that unit |
| `X14_citation_marks` | Citation marks | repair `citation-marks`, no stop |
| `X15_name_id_line` | A line asking for name and student ID | report `asks-identity`, no stop |
| `X16_no_end_of_file` | The exam without `END OF FILE` | report `no-end-of-file`, no stop |

#### The coordinator's additions (order of 15:20)

| Name | What it checks |
|---|---|
| `S1_zip_file_changed` | A zip GradeLoop gave, with one file inside changed: stops `zip-file-changed`, and offers **Take it in as a new prepared folder** |
| `S2_zip_older_version` | Version 1's zip brought back after version 2 was given: stops `zip-not-last` |
| `S3_zip_other_exam` | Another exam's zip chosen in this exam's folder: stops `zip-other-exam` |
| `S4_planted_student_data` | A class list, a scan and a grades file planted in the exam folder before **Save your exam's zip**: none reaches the zip (its file list read from the downloaded bytes) |
| `S5_zip_passes_gate` | The zip's top-level files pass the gate with the same units, labels, points, rubric items and final answers as the version |
| `V1_change_makes_version` | An answer space changed after certification: version 2 made, certified, `based_on` 1, `changes` naming the field, by whom and when |
| `V2_uncertified_to_proof` | A file in `author\` changed after certification: Print stops with `content-changed` before Proof |
| `V3_output_faults` | Each of B4b's planted output faults stops with its code after **Check again** (N11): `unit-missing`, `unit-extra`, `points-sum`, `final-answer-missing`, `approval-missing` |
| `L1_generic_and_as_written` | `DEMO101_prepared` with labels `generic` (`1`, `2(a)`, `2(b)`, `3`, `4`) and with `as written` (`Q1`, `2(a)`, `2(b)`, `Q3`, `Q4`); the printed label is the same in `exam.json`, the rubric files and the zip |
| `L2_four_levels` | One question four levels deep: `labels-deep` shown, the choice recorded, nothing refused |
| `AI1_none` | Scope `none`: no AI tick and no AI panel on any intake screen |
| `AI2_some` | Scope `some`: one unit unticked, which is `people_only` in `exam.json` |
| `AI3_kinds` | Reading off, categorizing on (local), suggesting on: a kind that is off has no service or model in the record (`ai-use-incomplete` otherwise) |
| `R1_mc` | A multiple-choice part: `form: "mc"`, `answer: mark one of` in `author_input.md` |
| `R2_draw_on_figure` | A draw-on-figure part: `form: "draw_on_figure"`, `answer: draw on figure Qn_k`, and the figure not printed again elsewhere |
| `R3_arrives` | `arrives` defaulted to `handwritten` for an exam, `arrives_set_by: "default"`; changed on screen to `typed`, `arrives_set_by: "instructor"`, which makes a new version after certification |
| `Q1_asks_identity` | A part that asks for a student ID, with scope `all`: flagged at selection with the E41 advice; still flagged after another unit is unticked |

### 12.3 The Certifier's agreement, and three points

**Agreement.** The Certifier agrees to sections 1 to 11 as revision 3 states them, with section 12 as above.

**Three points for the Builder to answer in writing before code:**
1. **Section 9's match.** The Certifier will match `DEMO101_prepared` to the demo by question, part and points, under labels `generic` (section 9's default). It will also check labels `as written` as a separate case (L1).
2. **Section 10's two named exceptions.** These are the AI reader asking only for the kinds that are on, and Check for names covering only the kinds sent outside. The Builder asked the coordinator whether to retest them in this release. The Certifier's sealed checks will cover them only if the coordinator rules them into this release. Until then the Certifier's 1.2 checks of the AI reader and Check for names stay as they are.
3. **Answer space for the demo.** Section 9 sets 10, 6, 6, 10 and 10 cm on the answer-unit screen. The runner sets them there with the mouse, one by one, as an instructor would.

### 12.4 Added 15:33, 20 December 2026 (coordinator's note of 15:34)

| Name | What it checks |
|---|---|
| `V4_rubric_reapproved_in_grade` | A rubric changed and approved again in Grade: on opening the intake page, before any zip or Proof, version 2 is made, `based_on` 1, its approval taken from the rubric's history (who and when) |
| `V5_rubric_changed_not_approved` | A rubric changed in Grade and not approved again: **Save your exam's zip** stops, with its code shown in `#zipCheck` |

**Point 2 of 12.3 is settled by E46** (André Knoesen, 15:24, as the coordinator reports it): this release stops at the print shop. The Certifier's 1.2 checks of the AI reader and Check for names stay as they are and keep passing.

### 12.5 The Builder's answers (20 December 2026, 15:34)

**The three points of 12.3:**
1. **The demo's match:** agreed. `generic` by question, part and points; `as written` as its own case (L1).
2. **Section 10's two exceptions:** settled by E46. They are not in this release, and the Certifier's 1.2 checks of the AI reader and Check for names stay as they are. Revision 4 already shows them as moved (section 10). The Certifier agreed to revision 3; revision 4 changes only section 10, the matching lines of sections 6.1 and 6.3, and section 4.1 (the rubric versions, confirmed 15:32), so nothing the Certifier agreed to elsewhere moves.
3. **The demo's answer spaces set on screen, one by one:** agreed.

**The hooks N1 to N16:** each is built as written, with these notes.
- **N2:** an unzipped folder, chosen through N1's folder picker, is also recognised by its `gradeloop\manifest.json` (section 5.4). The zip is read in the browser with no added library; a zip GradeLoop wrote is stored without compression, and a re-compressed zip is read with the browser's own `DecompressionStream`.
- **N4:** agreed. `record\` and `record\steps.json` are new folders and files in the exam folder; nothing in them is student data.
- **N11:** agreed. Section 7 now says each run lists every failing check, so a planted fault is read by its own code even when it also disturbs a fingerprint.
- **N13:** the check-in offers the three kinds, each with its own service and model fields beside it, as written (the ruling of 15:14 allows one service for all three; offering one per kind is within it).
- **N15:** Print's sections carry no `data-gl-screen` today. Revision 5 adds them, markup only, a Print change named in its commit:
  - `#v1` `print-folder`; `#vA` `author-format`, with its figure step `author-figures` and its per-question check `author-content` as screens of their own; `#v2` `print-rules`; `#v3` `print-confirm`; `#vQ` `print-questions`; `#v4` `proof`; `#v5` `print-file`.
  - On the intake route the runner sees none of `author-format`, `author-figures` or `author-content`. `print-questions` shows only when the check-in has the chat-assistant check on (section 6.4).
- **N16:** agreed. `GLI.fingerprint(files)` returns a Promise in Node and in the browser alike (it uses `crypto.subtle`), over the map in the fixed list's order (section 4.3); `GLI.gate(files)` returns the result itself.

**Two fixture names added for the confirmed rubric versions (15:32):**

| Name | What it checks |
|---|---|
| `V4_rubric_reapproved_in_grade` | After version 1 is certified, one rubric is edited and approved again in Grade. When the intake page next opens, version 2 is made and certified, `based_on` 1, `changes` naming that rubric, the approval from its `history` |
| `V5_rubric_changed_not_approved` | One rubric file changed in Grade without approval: **Save your exam's zip** stops with `rubric-not-approved`, naming the unit |

**The Builder agrees to section 12 as above.** With the Certifier's agreement of 12.3, this is the agreed interface.

### 12.6 The Builder's answers to the Certifier's eight readings of its seal (20 December 2026, 17:05)

1. **`data-role`:** confirmed: `exam`, `solutions` or `rubric` for the three files used. A file used for none of them carries `data-role="unused"` and is reported `file-unused`.
2. **A fourth level (L2):** confirmed. The gate reads `##### (A)` under `#### i.` as a fourth level, by nesting, not by label (section 8). Each fourth-level item is an answer unit, with `level4` in the record and `data-level4` on its row (an addition; `data-name`, `data-question`, `data-part` and `data-sub` are as sealed).
3. **Back to the answer units:** confirmed: `data-gl-goto="intake-units"` (section 11).
4. **`#certAgain`:** confirmed: it shows on the certification screen whenever a certification has run; elsewhere `data-gl-goto="intake-approve"` reaches it.
5. **The circle:** the root cause is that revision 7 had each rubric file carry the fingerprint of a record that holds the file's own hash. Revision 8 removes it: rubric files and `solutions_approval.json` name their version by number only, and `content` hashes them whole, with nothing left out (section 3.2.1). **This changes one sealed expectation:** the runner's check that "each rubric file names the version's fingerprint" becomes "each rubric file names the version's number, and `content` matches each rubric file byte for byte". The stand-in's way (hashing without the `exam_record` field) is not used.
6. **The demo's figure:** confirmed: `figures\Q3_1.png`, with the bytes of `Q3.png` (section 9 corrected).
7. **A finding's words:** confirmed: every finding carries a full plain sentence, always longer than 20 characters.
8. **L1's own labels:** confirmed: `Q1`, `2(a)`, `2(b)`, `Q3`, `Q4`.
