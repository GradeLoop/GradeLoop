> **Internal: not for publication.** GradeLoop project working document.

# Assignment route: the interface between Publish, the app and the intake

Sections 1 and 2 are written by Publish (`gl_publish.js`, `GradeLoop_print.html`). Section 3 is the intake's (`gl_submissions.js`, `GradeLoop_submissions.html`). For GradeLoop 1.5; agreed 24 December 2026 (coordinator's rulings of 06:12, 06:20, 06:30, 06:50 and 08:00). The exam route's own files are in `INTAKE_INTERFACE.md`.

**Terms.** *Unit:* one place where a student answers, one score. *Piece:* one part of a unit's answer: the typed text, or one image. *Student package:* the file Publish writes for students. *Body PDF:* `grading\bodies\<NNN>.pdf`, one student's answer pages, as Sort and match writes them. *Box:* one entry of `exam.json` `boxes`: a page and a rectangle.

**Four limits of the first release**

1. **An answer has one place, the same for every student.** A typed answer gets one full page and at most 4,000 characters. The intake sets a long one in smaller type, down to 8 pt; if it still does not fit, the file is held for the instructor. No answer is cut short silently.
2. **Images are graded by people only,** and that cannot be lifted. The typed piece of a unit keeps its AI tick.
3. **Check for names does not look at images.** The student's own confirmation in the app that no name is shown is the only step before an assistant grader sees one.
4. **Every page is 215.9 by 330.2 mm,** because Return places its marks by the height of the first page.

## 1. The student package

**One JSON file,** `<COURSE>_<title>_OPEN_IN_APP.json`: the name Fall's packages use, and the app finds the file by its content, not its name. UTF-8, no encryption. Figures are inside it.

```json
{
  "format": "gradeloop-student-package-1.0",
  "assignment_fingerprint": "<64 lowercase hex: the approved version's fingerprint>",
  "id": "<exam_id of the exam record>",
  "courseCode": "ENG6",
  "title": "Homework 1",
  "term": "Winter 2027",
  "kind": "homework",
  "inputMode": "electronic",
  "preamble": "<the Instructions, Markdown with $LaTeX$>",
  "problems": [
    { "id": "1", "name": "Problem 1: Common-emitter stage",
      "description": "<the question's stem, figures inline>",
      "subsections": [
        { "id": "q00", "name": "1(a)", "description": "<the part's words>", "points": 5,
          "submissionType": "Text", "max_characters": 4000 },
        { "id": "q01", "name": "1(b)", "description": "...", "points": 10,
          "submissionType": "Text", "minWords": 50, "max_characters": 4000 },
        { "id": "q02", "name": "1(c)", "description": "...", "points": 10,
          "submissionType": "Text and Image", "maxImages": 2, "max_characters": 4000 },
        { "id": "q03", "name": "1(d)", "description": "...", "points": 5,
          "submissionType": "Image", "maxImages": 1 } ] } ],
  "reference": "<Reference material as text and figures, or absent>"
}
```

**The rules**
1. **The key lists are closed.** A key not shown here is a fault, at every level. The package is built from this list, never by copying the exam record and removing things.
2. **A GradeLoop package is told from a Fall one by `format`,** and by nothing else.
3. **Unit ids** are `q00`, `q01`, and so on: the unit's place `n`, as in `grading\rubric\q00.json` (`GLI.qid`). They match `^q[0-9]{2,}$` and are safe in a file name (`q02_image_1.jpg`). The app copies them and never makes its own.
4. **Types:** `[typed]` is `Text`; `[image]` is `Image`; `[typed and image]` is `Text and Image`. `minWords` appears only when the tag gives a number. `maxImages` is 1 when the tag gives none, at most 5 for a unit, and at most 8 in all for an assignment (E143). A word count is at most 800.
   **`[handwritten]` is `Handwritten`** (1.6; the GradeLoop Assignment File, version 1.0; E187, E193, E194), with `max_pages`, always written, 1 to 20, and `page_group` (`g1`, `g2`, in order) for parts of one problem that share pages. It has no `max_characters`, `minWords` or `maxImages`. `inputMode` is `handwritten` when any unit is, otherwise `electronic`.
5. **A question without parts** is one problem with one subsection, whose description is empty; its words are the problem's.
6. **Sub-parts** are subsections of the same problem, named `1(a)(i)`. The words of the part above them come first in its first sub-part, as on the printed exam. For a GradeLoop package the app shows `name`, not "Part A, B, C" by position.
7. **Figures** are inline as `![<description>](data:image/png;base64,...)` on a line of their own (`figureBlocks.ts` in the app). Line breaks and `]` are taken out of a description, so the line stays one line.
8. **Never in the package:** a solution, final answer, rubric item, common error, solution figure, "Changes made", "Notes for the instructor", the instructor's name, an AI tick, or who grades what.

9. **What the text may hold:** plain text, math and figures. A simple list is written as plain lines. A table, or two dollar amounts on one line (which the app would read as math), is pointed out at the gate.
10. **`reference`** is shown after the last question. A reference sheet as a PDF is not in the package: Publish copies it beside the package, to go to Canvas too.
11. **Lettered choices** are shown as text, and the student types the letter.
12. **Size:** at most 1 MB. Publish stops above that.

**Checked by test, every release:** the package is built from specification 0.7's section 8 example, with a marker word planted in every solution, final answer, rubric item, note, solution figure's description and change row. None of the markers may appear in the file's bytes, and every key must be in the closed lists.

**A Fall version of the app would open this file** and would write a submission without `format`, which the intake holds (format 1.0, step 2).

## 2. What Publish leaves in the exam folder

| File | What |
|---|---|
| `record\v<k>\exam_record.json` | The approved version, as for an exam (`docs/INTAKE_INTERFACE.md` 3.3), with `kind` `homework` or `lab`. Units gain `min_words`, `max_images`, `max_characters` (null when not used), and `arrives` gains `typed_and_image`. A handwritten unit of an assignment also has `max_pages`, and `shares_page`: true when it is written on the same pages as the unit just above it, in the same problem and with the same `max_pages`; other units have neither |
| `exam\exam.json` | The layout the intake fills (below) |
| `exam\questions\q<NN>.png` | Each question as the student sees it: Grade and the AI step show it beside the answer. On the exam route Sort and match cuts these from the print file; an assignment has none, so Publish makes them |
| `publish\<COURSE>_<title>_OPEN_IN_APP.json` | The student package, to upload to Canvas |
| `publish\<the reference PDF's own name>` | A copy, when the folder has a reference sheet |
| `exam\publish.json` | A list, one entry for each Publish: `published_by`, `published_at`, the version's number and fingerprint, the package's file name and SHA-256, the reference PDF's name when there is one, the `layout`, `made_by` |
| `record\steps.json` | One step, `published`, with its time and who |
| `grading\rubric\q<NN>.json`, `solutions_approval.json` | As for an exam, already written at the approval |

**After Publish** the questions, points and types are frozen, as after the print file (E10). A rubric can still change in Grade and makes a new version. A second Publish adds an entry to `publish.json`, so the intake can tell an earlier version's fingerprint from a stranger's (format 1.0, step 3). Once submissions are taken in (`identity\submissions.json`), a Publish that would change the `layout` is refused, because the answers already taken in are on the old pages.

### `exam\exam.json`

```json
{ "code": "ENG6HW1", "title": "Homework 1", "course": "ENG 6", "term": "Winter 2027",
  "kind": "homework", "layout": "<8 hex>", "pages": 6, "identity": [],
  "page_roles": ["exam", "exam", "exam", "exam", "exam", "exam"],
  "paper": { "page": { "width": 215.9, "height": 330.2 } },
  "booklets": [], "printed_by": "GradeLoop publish",
  "exam_record": { "version": 1, "fingerprint": "<hex>" },
  "boxes": [
    { "page": 3, "rect_mm": [15, 20, 200.9, 312], "name": "1(c)", "wording": "1(c)", "points": 10,
      "people_only": false, "drawn": false, "unit_id": "q02", "answer_type": "typed and image",
      "form": "written",
      "pieces": [ { "kind": "typed", "page": 3, "rect_mm": [15, 20, 200.9, 312] },
                  { "kind": "image", "k": 1, "page": 4, "rect_mm": [15, 20, 200.9, 312] },
                  { "kind": "image", "k": 2, "page": 5, "rect_mm": [15, 20, 200.9, 312] } ] } ] }
```

(One of the four boxes of the example is shown: units 1(a) and 1(b) are on pages 1 and 2, and 1(d) on page 6.)

- **A typed box has no `arrives`** and has `answer_type` in its place, so AI assistance reads the printed text as it reads handwriting. The exam record keeps the true `arrives`.
- **One entry in `boxes` for each unit,** in the units' order, so `boxes[n]`, `units[n]` and `q<NN>.json` stay the same unit.
- **`page` and `rect_mm` are the piece that Check for names and the AI may see:** the typed piece where there is one, otherwise the first image, with `people_only: true`. Their code does not change.
- **`pieces`** is read by Grade only, by the assistant grader package, which must carry every piece, and by the intake, which fills them.
- **A handwritten unit** has `answer_type` `handwritten` and a piece of kind `page` for each page it may have. The parts of a page group each hold the whole page; their boxes add `page_group` and `page_holds`, the names of all its parts.
- **One page for each piece.** An image unit of up to 3 has three pages; an image the student did not add leaves its page white.
- **Pages count from 1, with no identity page.** The cover is page 1 of the body PDF, so page `k` is its page `k + 1` (`gl_answer_pages.js`, with `identity: []`). No exam released before 1.5 has an empty `identity`; the intake's tests cover it.

## 3. What the intake reads and writes

*Written by the INTAKE lane, 24 December 2026, with the coordinator's rulings of 06:30 applied. The body PDFs follow `exam.json` exactly; the intake makes no layout of its own.*

### 3.1 Canvas's download

| Fact | Source |
|---|---|
| One zip for the assignment; only a student's most recent submission is in it | Canvas's Instructor Guide, as quoted by a web search. The guide page itself was not opened |
| The zip is flat, with no folders for students | Canvas's published code, `lib/content_zipper.rb`, main branch, read 24 December |
| A file is named `<name>_<LATE_ if late><user number>_<upload number>_<the student's file name>`. The name part is small letters with spaces and punctuation removed | The same code |
| With anonymous grading on, the name is left out and the number becomes `anon_<code>` | The same code |
| The file's ending is kept | The same code |

**Not confirmed without a real download:** that UC Davis's Canvas runs this same code; that the user number equals the `ID` column of the gradebook export (`canvas.py` already uses that column for SpeedGrader links); that a higher upload number means a later upload; what Canvas does to a repeated file name; what group assignments give. The first test-week download settles these. **The intake never relies on the student's own part of the file name,** except its `.bsz` ending.

With anonymous grading on, no file can be matched. The intake then stops before writing anything and says so.

### 3.2 The checks, in order

The first check that fails holds the file, and its code is recorded.

| Step | Code | Held when |
|---|---|---|
| 0 | `student` | the name does not follow Canvas's form, or the student is not on the class list |
| 1a | `ending` | it does not end in `.bsz` |
| 1b | `payload` | it cannot be opened; it does not hold exactly one payload in plain JSON; or an entry name appears twice |
| 2 | `format` | `format` is not `gradeloop-submission-1.0`; what it carries is recorded |
| 3 | `assignment` | the fingerprint is not in `exam\publish.json`. An earlier version's is taken in, and marked with which |
| 4 | `files` | `files` is missing; a hash differs; an entry is not in `files`; or a listed entry is absent. The same for each typed answer, below |
| 5 | (none) | nothing is held. Identity-shaped keys, and entries that are in `files` but unknown, are dropped and recorded |
| 6 | `unit` | a key in `submission_data`, or a crop's `unit_id`, is not a unit of this assignment |
| 6 | `crop` | a crop has no `unit_id`, or its unit is not handwritten |
| 6+ | `picture` | a crop's picture is missing or cannot be opened, or a picture in `crops/` is named by no crop (E200) |
| 6+ | `piece` | too many images; a piece the unit's type does not take; `images_submitted` differs from the images present; an image that cannot be read |
| 6+ | `length` | text is over `max_characters`, or does not fit its page at 8 pt |
| 6a | `template` | a page's `template` and `layout_id` are not an accepted pair (`ANSWER_PAGES` in `gl_submissions.js`), or a crop's `page_file` is not in `pages` |
| 6b | `shared` | one page is under units that are not one page group of the approved assignment |
| 6c | `pages` | a unit has more crops than its `max_pages`; a page group has more pages than its maximum, each page counted once; or its parts do not all have the same pages |

**Typed answers (E159).** `files` also holds `"<unit>.answer"` for each answer that is a string: the SHA-256 of its exact text in UTF-8; `null` has no entry. An answer that differs from its entry, that has none while others do, or that is gone while its entry stays, is held under step 4. A file with typed answers and no such entry was made before this check: it is taken in, and marked. **This finds a file altered outside the app, unless someone made its fingerprints again on purpose, or took the entries of all typed answers off the list: such a file is only marked. It is not a signature.**

- **Late** is read from Canvas's mark, recorded, and never holds a file.
- **Two files from one student in one download:** the higher upload number is used and the other recorded. If the one used is held, the intake does not fall back to the other; the instructor sees both.
- **Fewer words than asked** is recorded and does not hold the file.
- **Size limits:** a file that unpacks to more than 200 MB, or has more than 200 entries (two more for each page a handwritten unit may have), is held at 1b, so one bad file cannot stop the page.
- **The zip reader is the intake's own.** It reads one entry at a time from the disk, and holds a file in which an entry name appears twice.

### 3.3 Letting a held file in

The instructor gives a name and a reason; the time is recorded. The file then continues through the remaining checks, and each further fault is shown and must be let in too.

| Held at | Let in means |
|---|---|
| `student` | the instructor picks the student from the class list. One who is not on it stays out of `grading`, as on the exam route |
| `ending`, `format`, `assignment`, `files` | what can be read is used; only units whose ids match are filled |
| `payload` | not possible: there is nothing to read |
| `unit` | the unknown unit is left out and recorded |
| `piece` | the readable pieces the unit has pages for are placed, in order; the rest are recorded |
| `crop`, `picture` | the crop is left out of the answers and listed |
| `template`, `shared` | the pages are used as labelled |
| `pages` | the first pages are placed, up to the unit's maximum |
| `length` | the text that fits is placed, and the page's last line says that the answer continues and is held by the instructor. The full text stays in the student's file |

A file kept out is recorded in the same way.

### 3.4 What the intake writes

| File | What |
|---|---|
| `submissions\` | The downloaded files, unchanged, as `scans` holds the scans. **Holds names** |
| `submissions\typed\<NNN>.json` | What each student typed, as text: `{ "gradeloop_answers": 1, "number", "text": { unit_id: text } }`. Grade shows this text, not a picture of the answer page. Never in `grading` or `output`: **a student can type a name in an answer**. An assistant grader package carries `answers\<NNN>.json` for its own questions, without the answers in doubt |
| `identity\matches.csv` | The name map, with the exam route's columns. Outcome `matched` for a file taken in or let in |
| `identity\submissions.json` | The record of every file (below). **Holds names** |
| `output\bodies\<NNN>.pdf`, `output\manifest.csv`, `output\record.json` | As the exam route. `record.json` holds counts and booklet numbers only |
| `grading\exam\exam.json`, `grading\exam\questions\` | Copied from `exam\`, unchanged |
| `grading\bodies\<NNN>.pdf` | Copied from `output\bodies` |
| `output\pages.json`, `grading\exam\pages.json` | From 1.6: for each booklet number and unit, `at`: the pages of that booklet's answer PDF that are the unit's, in order, also handwritten pages over the number allowed that the instructor let in (they stand after the layout's pages); `holds`, when a page was let in under parts that share none: the names of the parts on it. Numbers only, no names |
| `grading\checkout`, `grading\results` | Made if absent |
| `record\steps.json` | One step, `submissions_taken_in`, with its time and counts |

**Booklet numbers** are drawn at random from the unused numbers 001 to 999 (four digits for a class above 500), with the browser's cryptographic random numbers. A number stays with its student through `matches.csv`.

**`identity\submissions.json`**

```json
{ "gradeloop_submissions": 1,
  "takes": [ { "take": 1, "at": "<time>", "by": "<name>", "source": "submissions.zip", "files": 31, "made_by": {} } ],
  "files": [
    { "take": 1, "file": "<Canvas's file name>", "bytes": 48213, "sha256": "<hex>",
      "student_id": "<nine digits>", "late": false, "upload": 5678,
      "outcome": "taken_in | held | let_in | kept_out | not_used",
      "number": "417", "version": 1,
      "faults": [ { "step": "4", "code": "files", "entry": "q02_image_1.jpg", "unit": "q02" } ],
      "decisions": [ { "what": "let_in", "code": "files", "by": "<name>", "at": "<time>", "reason": "<text>" } ],
      "dropped": [ { "key": "submission_data.q00.email" } ],
      "unanswered": ["q03"], "short": [ { "unit": "q01", "asked": 50, "words": 31 } ],
      "stated": { "personal_info_confirmed": true, "personal_info_wording": "pi-1", "app_version": "<text>", "last_saved": "<text>" } } ] }
```

A dropped key is recorded by its place, never by its value. `not_used` is a second file, or a newer file from a student whose answers already have an AI reading or a grade: the intake only adds, so the earlier file stays and the newer one is recorded and shown. Before any reading or grade exists, a newer file replaces the earlier one. `stated` is what the file says about itself, recorded and not trusted.

**Nothing in `grading` or `output` carries a name, a student ID, a Canvas number, a Canvas file name or a file's hash.**

### 3.5 The answer pages

- **Every page is 215.9 by 330.2 mm.** Page 1 is the cover, with the exam route's words and the booklet number. Then one page for each piece, as `pieces` in `exam.json` says. The intake makes no layout of its own and stops if `exam.json` and the approved version disagree.
- **Typed text** is drawn by the browser at 300 dpi and placed as a picture: black Liberation Sans on white, with math set by KaTeX. It starts 8 mm below the box's top and stops 7 mm above its bottom, 5 mm in from each side, so Return's marks cover none of it. Line breaks and spaces are kept as typed; a long word is broken.
- **Math that will not typeset** is shown exactly as typed, with a mark the grader sees. The same holds for math that hides or recolors its content (`\phantom`, `\color` and the like), so nothing a student typed is invisible to the grader.
- **Size:** 10.5 pt, then 10, 9 and 8, the first that fits. The fit is measured on the drawn page.
- **Images** are redrawn upright on white, so nothing hidden in the photo is carried over, then placed whole at the largest size that fits.
- **An unanswered unit or piece is a white page,** so Check for names finds it blank by the rule it uses on the exam route.
- **What counts as math** follows the app's rule (`mathDelimiters.ts`), not Typeset's text rules, so `a**2 * b**3` stays as typed.
- **A character the shipped font lacks** (Liberation Sans has no ∠, ∥, emoji or Chinese) is drawn from the computer's own fonts; one that still cannot be drawn is printed as its code, `[U+4F60]`, never dropped.

**Measured from the shipped font's widths and these margins, for plain text of 4,000 characters** (no math, and not yet on a drawn page):

| Text | Lines at 10.5 pt (62 fit) | Lines at 8 pt (81 fit) |
|---|---|---|
| Ordinary prose | 39 | 29 |
| All capitals | 55 | 40 |
| Lines of 59 characters | 67: does not fit | 67: fits |
| Lines of 39 characters | 101: does not fit | 101: does not fit |

So the limit of 4,000 characters should hold for prose. **What can still fail is an answer of more than 81 short lines, such as pasted computer output, or one with much tall math. The app does not warn about either.** The intake holds it at 6c.
