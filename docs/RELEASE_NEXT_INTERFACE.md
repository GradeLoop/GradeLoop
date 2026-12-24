**Internal: not for publication.** GradeLoop project working document.

# GradeLoop 1.4: the release interface (revision 2, agreed; with the 12:43 readings)

**Written:** Monday 21 December 2026, by the GradeLoop Builder, on branch `work/release-next` from `v1.3` (`d9a4251`).

**Revisions:**
- **Revision 1:** `5673669`, 09:06.
- **Revision 2 (this one):** answers the coordinator's `2026-12-21_0925` (sections 1 to 6 of that note):
  - André Knoesen's rulings E59 to E62 are written in;
  - the coordinator's rulings C1, C3, C4, C6, C9 and C10 are written in;
  - the Certifier's hooks are adopted (section 0);
  - the exact words are given;
  - the existing test set is used for E35 and E57;
  - section 8 lists the changed behaviours;
  - section 6 now holds only what is still open.
- **Agreed:** revision 2, by the coordinator, 09:37, with C11 to C13. The Certifier sealed against it at `ade2e02` (12:38).
- **This text, the first build commit:** C11 to C13 and the seal's readings 1 to 7 are written in (sections 6, P5, P6).
- **Then:** the coordinator's additions A1 (G1, the ink rule) and A2 (G7, Suggest with nothing ticked) of 14:13.
- **Then:** the coordinator's fixes of 18:26 (F1 to F7, from the Certifier's interim on `7c1074b`) and the busy mark `data-gl-busy` (section 0).

**For:** the coordinator to agree in writing; the Certifier to seal against; André Knoesen to rule on what section 6 still holds.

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

**The release:** GradeLoop **1.4**, brought forward (E56). The release commit sets `gl_version.js` to 1.4 and adds GOVERNANCE's 1.4 row. The late-March spring release becomes **1.5** in GOVERNANCE (C1). It is built and certified as one release, not piecemeal.

---

## 0. Hooks the Certifier reads (adopted from the Certifier's needs file, coordinator section 5)

Every hook below is an attribute or id in the served pages, or a field in a file GradeLoop writes. None is changed after the seal without a new interface revision.

**On every step page:**
- `data-gl-screen="<screen>"` on the main section now shown. The screen names are those of `gl_steps.js` TASKS, plus the new ones named in this document: `intake-folder`, `intake-gate`, `intake-units`, `intake-approve`, `intake-zip`, `names-blank`, `names-check`, `reader-bedrock-checklist`, `return-stop`.
- `data-gl-continue="<screen it opens>"` on the board's Continue (`#bContinue`) and on each page's `#stepNext`.

**In Where am I? (`#glwPanel`):**
- each stage heading carries `data-gl-stage="<id>"`;
- the stage the exam is at carries `data-gl-here="true"` as well.

The stage list, word for word, in order, with its ids:

| `data-gl-stage` | Heading shown |
|---|---|
| `checkin` | Check-in |
| `author` | Author and Print |
| `solutions` | Solutions and rubrics |
| `examday` | Exam day |
| `scan` | Sort and match |
| `names` | Check for names |
| `reader` | AI reader |
| `grade` | Grade |
| `return` | Return |

Only the stages on the exam's path are listed (`stepPath`, as now). On the prepared route the `author` heading reads "Bring in your exam and Print" (P1).

**On the grading pages:**
- `data-gl-box="<booklet>/<unit>"` on each box of the blank-box page (G1), for example `data-gl-box="005/Q3"`;
- `data-gl-checking="<booklet>/<unit>"` on `#namesProgress` while each local-model call runs, and removed when it returns (G2, E57).

**The busy mark (coordinator, 18:26):**
- `data-gl-busy="1"` on `<body>` while a page works before showing its result, removed when it is done (nested work counts: the mark goes when the last piece ends);
- it is set while Check for names, the AI reader and Grade open a folder, while the blank-box page looks for blank boxes, while the AI reader fetches a model list, and while Print opens the folder chosen last (F7);
- a reader of the page waits until `body` has no `data-gl-busy` before reading what the page shows.

**Ids for the choices:**
- `#blankLook`, `#blankGo` (G1);
- `#bedrockPoint1` to `#bedrockPoint5` (G3);
- `#agreeLine-<n>` on each agreement line, numbered from 1 in the order shown (P6).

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
- **Once version 1 is certified (the last run of the latest version `ok`):** the board's Continue goes **straight to Proof** on Print (E59).
- **The zip screen:** "Save your exam's zip" stays an optional step there (E59). The screen also gains the way on, a link "Go on to Proof" (`#toPrint`, `href="GradeLoop_print.html"`).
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
- **Where maths renders (C3):** wherever exam text is shown in the intake. That is the approval screen (final answers, grading items), the answer-unit screen, and the gate's list of findings. It is rendered with KaTeX in Print's options.
- **What is not touched:** the text stored is never changed, only what is shown.
- **One helper:** `GLI.mathHTML(text)` gives the escaped text with each `$...$` and `$$...$$` rendered. A formula KaTeX cannot read is shown as written, with the gate's own finding.

**Hooks:**
- `.katex` inside `#approveBody`, inside `[data-gl-screen="intake-units"]` and inside `[data-gl-screen="intake-gate"]`'s findings, for text that holds `$...$`;
- the page links `lib/katex/katex.min.css`.

**Tests (check_intake_page):** the ZZ999 folder's `$R = V/I$` shows as rendered maths (a `.katex` element) on all three screens, and its text is unchanged in the version.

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
- The intake reads the rubric's kind A/B from the folder (`GLI.gate`'s `kind`). **The folder wins** over any earlier check-in answer (C4; E18, E49).
- **Reading 4 (coordinator, 12:43; ruled):** input spec 0.6 defines no "solved by" or "drafted by" lines. So in 1.4 the approval screen **always** asks "Solved by" and "Drafted by" on the prepared route:
  - the fields are `#solvedBy` and `#draftedBy`, both required (U-2, U-3);
  - Approve waits on them (`GLW.need`), with the reasons "Say who solved the questions." and "Say who drafted the rubrics.";
  - both are recorded with the approval.

  Reading them from the folder waits for a later input spec version.
- The check-in does not ask these on the prepared route.

**Hooks:**
- on the prepared route, the check-in page `grading` has no scoring row (`[data-p="grading.scoring"]` absent);
- `#solvedBy`, `#draftedBy` on `intake-approve`, always present on the prepared route;
- `record\vN\exam_record.json` gains three fields:
  - `rubric_kind` (`"A"` or `"B"`);
  - `solved_by`;
  - `drafted_by`.

  Each of the last two is `{ "name": <text>, "from": "approval" }`.

**Tests:** check_checkin (asked on Author, not on prepared); check_intake_page (kind and solver shown and recorded).

### P6. The agreement page (the 1.2 walk, 07:00 to 07:05)

**Root cause.** These are wordings, ruled and not built.

**Behaviour proposed:**
- a reminder at the top, "Check every line and change what is wrong.";
- "GradeLoop will send … with no names to <service>";
- "Keep a record of use" says what it is and where it is written (`record_of_use.html` in the exam folder);
- one name for the document, **agreement**, everywhere: the page, the board, HELP. There is no "service contract". The words that replace the 1.3 wording, exactly (reading 1, coordinator 12:43):

  | 1.3 | 1.4 |
  |---|---|
  | "Update the service contract" | "Update the agreement" |
  | "Your service contract" | "Your agreement" |
  | "Open the signed service contract" | "Open the signed agreement" |
  | "<Step> is not part of this exam's service contract." | "<Step> is not part of this exam's agreement." |

  The board's signed line reads "Signed. Your agreement is saved with this exam.", and the reader's "From your signed agreement.".

**The words, exactly (what the Certifier reads):**
- **`#agreementReminder`**, above the lines: "Check every line and change what is wrong."
- **Under "GradeLoop will"**, for each online service the exam uses, one line: "Send answers, with no names, to <service>." `<service>` is "the Anthropic API" or "Amazon Bedrock (<region>)". It goes after the AI line(s) and before "Never send cover pages, answers marked never send, or student names to an AI service.", which stays.
- **The record line:** "Keep a record of use: record_of_use.html in the exam folder, listing what was sent, to which service, and when." It replaces "Keep a record of use.".

**Hooks:**
- `#agreementReminder`;
- `#agreeLine-<n>` on each line (section 0);
- a grep of served files for "service contract" finds nothing.

**Tests:** check_checkin (the lines); a words check in check_step_pages (no "service contract").

### P7. Model lists from the service (E49)

**Root cause.** The lists are fixed in code: `GLC.MODELS` and `AI_SERVICES` in `gl_checkin.js`, and the reader's own list.

**Behaviour (E61):**
- **The AI reader** fetches the service's model list once the key is typed, with "Test the connection".
- **The check-in** shows the last list fetched in this browser, with the built-in list as the fallback.
- **The "type its ID" box** stays on both pages.
- **When the list cannot be had,** the line "Could not get the service's list; showing GradeLoop's own list." is shown.

**Where the last list is kept:** this browser's storage under `gradeloop.models.<service>`, as `{ "fetched_at": <time>, "ids": [...] }`. It holds model IDs only, never a key.

**The calls (the Certifier's stand-in answers these addresses):**
- **Anthropic API.**
  - Call: `GET https://api.anthropic.com/v1/models?limit=1000`, with the headers the reader already sends (`x-api-key`, `anthropic-version: 2023-06-01`, `anthropic-dangerous-direct-browser-access: true`).
  - Reply read: `{ "data": [ { "id", "display_name" } ], "has_more" }`. Only `id` is used; `display_name` is shown beside it.
  - Further pages: while `has_more`, it fetches again with `after_id=<last_id>`.
- **Amazon Bedrock.**
  - Call: `GET https://bedrock.<region>.amazonaws.com/inference-profiles?typeEquals=SYSTEM_DEFINED&maxResults=1000`, with `authorization: Bearer <key>`.
  - Reply read: `{ "inferenceProfileSummaries": [ { "inferenceProfileId", "inferenceProfileName", "status" } ], "nextToken" }`.
  - What is offered: only profiles whose id starts with `us.` and whose status is `ACTIVE`, the same rule the reader applies to a typed ID.

  **What this needs and what it does not know:**
  - The reader's security policy (`connect-src`) gains the three addresses `https://bedrock.us-west-2.amazonaws.com`, `https://bedrock.us-east-1.amazonaws.com` and `https://bedrock.us-east-2.amazonaws.com`. VERIFYING claim 1 is updated to list them.
  - Whether a Bedrock API key may call this list, and whether the address answers a browser, is not known from here. If either fails, the fallback applies.
  - The real call is seen first on André Knoesen's walk. The Certifier's run uses the stand-in only.

**Hooks:** each model list element carries `data-from="service"` or `data-from="fallback"`; `#modelListNote` holds the line above when the fallback is used.

**Tests:**
- a simulated service that lists two models: both offered, `data-from="service"`;
- no answer: the fallback, with the line;
- the check-in, after a fetch in the same browser: the fetched list;
- a non-`us.` Bedrock profile is never offered.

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

The same layout then gives the same code. These are the inputs, as ruled (C6). There is no migration: exams printed with 1.3 keep their own `exam.json` and its code.

**The field:** `exam.json` `layout`, a SHA-256 in hex. The fields hashed are written beside it, so the Certifier can recompute them, as `layout_inputs`: `{ "version_fingerprint" | "source_sha256", "boxes_sha256", "roles_sha256", "references_sha256", "settings_sha256" }`.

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

**The words:**
- **Heading:** "N answer boxes look blank".
- **The line:** "GradeLoop skips these: they are not checked for names and never sent to an AI service. When in doubt, it counts a box as written."
- **`#blankLook`:** "Look them over".
- **`#blankGo`:** "Go ahead without looking".
- **Under Look them over:** each box has a tick "This box has writing", which takes it out of the blank list.

**Hooks:**
- the screen `names-blank` (`data-gl-screen`), with one `[data-gl-box]` per blank box;
- `#blankLook` and `#blankGo`;
- the grading folder's `ai\blank.json`, holding:
  - `boxes`: `[ "<booklet>/<unit>", ... ]`;
  - `confirmed`: `{ "by", "at", "choice": "looked" | "without_looking", "unmarked": [ ... ] }`;
- the AI request never holds a blank box.

**A1, the ink rule (coordinator, 14:13; C13 written out):** a box is "not blank" if it holds any mark that is:
- darker than grey 170;
- at least 4 mm in from the box edge;
- at least 1 mm (4 pixels at 100 dpi) across, in either direction.

Otherwise the box is blank. This replaces 1.3's row rule ("more than 3 dark pixels in a row"), which calls a thin steep stroke blank. The thin stroke that showed it: 2 pixels wide and about 9.5 mm long, steep, so that each row of ink holds 2 to 3 pixels.

- **Where it lives:** `GLW.inkBlank(canvas, pxPerMm)` is the decision alone. `GLW.trimBlank` keeps 1.3's trimming of blank space for viewing, unchanged; only its `cut === "blank"` now comes from `inkBlank`.
- **Its callers:** Check for names (the blank-box page), the AI reader's look before sending, and Grade's answer cards. Only the "blank" label changes; the pictures are 1.3's.

**The ink rule on the existing test set** (coordinator section 3): `GLW.trimBlank` is run over all 92 boxes of `tests/check_for_names`.
- Every planted box (29), the faint and tiny ones included, must be "not blank".
- Every box with ordinary working must be "not blank".
- The truly empty boxes of set 1 must be blank.

**The truly empty boxes of set 1** are listed here as read from the images, for the Certifier to confirm from the images before the seal. To read them, all 53 unplanted boxes were drawn at full size and at half size, and each was measured for ink darker than grey level 140, 15 pixels in from the frame. Set 1 has 68 boxes: 15 planted, 4 with ordinary working, and 49 empty.

- **Working (4), must be "not blank":**
  - `QAF163_q1c` and `QAF163_q1g`: "True";
  - `QAF163_q2b`: a formula;
  - `QAF163_q2d`: one slanted stroke.
- **Empty (49), must be blank:**
  - QAF160: `q1c q1d q1f q1g q2a q2b q2c q2d q3a q3b q3c q3d q4a q4b` (14);
  - QAF161: `q1c q1d q1e q1f q1g q2a q2b q2c q2d q3a q3b q3c q3d q4a q4b` (15);
  - QAF162: `q1c q1d q1e q1f q1g q2a q2b q2c q2d q3a q3b q3c q3d q4a q4b` (15);
  - QAF163: `q3b q3c q3d q4a q4b` (5).
- **One to settle:** `QAF161_q1g` holds a speck of about 3 by 3 pixels at (382, 35), darkest 55. It is dust, not writing. For the ink rule, a mark this small counts as blank. This is the one place the rule leans to "blank", and only below a size the test fixes (a mark under 4 by 4 pixels at 100 dpi, about 1 mm). The Certifier's drawn "one stroke" case must stay "not blank" above it. This is put to the Certifier to confirm (section 6, C13).

**Tests (check_names, new):**
- the 92 boxes as above;
- the Certifier's drawn cases: faint, one stroke, a small name in a corner;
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

**The words, exactly:**
- **`#namesWhy`:** "It rarely finds one. Its value is the record: GradeLoop notes that every answer sent was checked, which you can show your campus."
- **`#namesEstimate`, before starting:** "Answers to check: N (E exams, A answers each), M blank boxes skipped; about T on this computer". T is measured from the first answers on this computer. Before any are measured it reads "about 45 seconds an answer on a laptop with no graphics card". That is the README's published figure, 43 to 46 seconds.
- **`#namesProgress`, while it runs:** "Checked D of N; about T left", with `data-done`, `data-total` and `data-gl-checking`.
- **`#checkAgain`:** "Check every answer again (rarely needed)", inside `details[data-gl-why]`.
- **`#ollamaNeed`:** shown only when Ollama or its model is missing, with the fix: "Install Ollama, then run: ollama pull qwen2.5vl:7b".

**Hooks:** `#namesWhy`, `#namesEstimate`, `#namesProgress`, `#checkAgain`, `#ollamaNeed`.

**Tests:** check_names (the words, the counts, the estimate from the count).

### G3. The keep-nothing protection carried out: the Bedrock checklist (E50 (2), E54; TODO 4)

Withdrawn in 1.4.1 (E110): GradeLoop checks, signs and blocks nothing for the AI provider.

**Root cause.** The protection is worded, since 1.3, as the instructor's commitment; the AI reader does not act on it (E50 (2)).

**Behaviour proposed (E54, TODO 4):**
- **When it shows:** with `ai_keeps_nothing` on and Bedrock chosen, the AI reader shows the five points of HELP's "Setting up Amazon Bedrock" as a checklist.
- **How it is worded:** as the instructor's own confirmation, never as GradeLoop's check, with no claim of any institution's approval.
- **Before it is ticked:** nothing is sent until every point is ticked, once per exam folder.
- **The record:** the ticks, with name and time, go into the record of use.
- **The Anthropic API:** with the protection on, the reader refuses it, with the plain sentence of E50's correction ("This exam's check-in allows only an AI service set to keep nothing: Amazon Bedrock with retention set to none.").
- **With the protection off:** no checklist, and both services as 1.3.

**The words, exactly.**
- **Heading:** "Your Bedrock setup, as you confirm it".
- **The line under it:** "GradeLoop cannot see these settings from the browser. Tick each point you have confirmed with your institution's AWS administrator."
- **The five points,** from HELP "Setting up Amazon Bedrock", shortened to one line each:
  1. `#bedrockPoint1`: "My institution's own AWS account, under its agreement with AWS."
  2. `#bedrockPoint2`: "Data retention set to none in the Region I call and every Region the profile routes to."
  3. `#bedrockPoint3`: "Model invocation logging off."
  4. `#bedrockPoint4`: "A US inference profile (a model ID starting with us.)."
  5. `#bedrockPoint5`: "Anything more my security office requires."
- **Below the points:** "Your confirmation, not GradeLoop's check."

**Hooks:**
- the screen `reader-bedrock-checklist`, with `#bedrockPoint1` to `#bedrockPoint5`;
- the send button `aria-disabled` until all are ticked, with `data-why` "Tick the five points of your Bedrock setup first.";
- the grading folder's `ai\bedrock_checklist.json`: `{ "points": [1,2,3,4,5], "by", "at" }`;
- the record of use: one line, "Bedrock setup confirmed by <name>, <time>: five points.".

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

**One service for categorizing and suggesting (C9):** categorizing and suggesting run together, on one service and model (E40). Only reading may go to a different one. The check-in refuses a different service or model for those two.

**The request addresses (what the stand-in answers):**

| Kind | Anthropic API | Amazon Bedrock |
|---|---|---|
| Reading | `POST https://api.anthropic.com/v1/messages` | `POST https://bedrock-runtime.<region>.amazonaws.com/model/<model>/invoke` |
| Categorizing and suggesting (one call) | `POST https://api.anthropic.com/v1/messages` | `POST https://bedrock-runtime.<region>.amazonaws.com/model/<model>/invoke` |

The body and headers are as in 1.3 (`GradeLoop_reader.html`, `service()`). Each request's system text names its kind on its first line (`GradeLoop kind: reading` or `GradeLoop kind: categorize_suggest`), so the stand-in can tell the two apart.

**Hooks:**
- per answer in the grading folder's `ai\qNN.json`, the entries `kind`, `service`, `model`, `region`;
- the record of use, one line per kind.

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

**The record:** `results\qNN.csv` keeps its eight columns (`exam_number,question,score,out_of,comment,grader,time,items`) and gains two at the end:
- **`how`:** `by_hand`, `accepted_ai_one` or `accepted_ai_all`;
- **`ai_differs`:** `yes` or `no`, whether the score differs from the AI's suggestion; empty when there was none.

Older files without them still read; a missing `how` is shown as "not recorded".

**The words:**
- **`#acceptAll`:** "Accept the AI's suggestion for N answers". It names the N answers it will fill, those with no score yet.
- **The marking on hand-graded answers:** "graded by you".
- **The done line:** "Filled N answers with the AI's suggestion; left M you graded by hand as they were."

**Hooks:** the new columns; `#acceptAll`; `[data-graded-by="you"]`; `#acceptDone`.

**Tests:** check_bulk_accept (extended): mixed hand and AI; the `how` column; hand scores untouched.

### G6. Return with ungraded answers (E37)

**Root cause.** It was not built. Return makes the files whatever is graded (`GradeLoop_return.html`).

**Behaviour proposed (E37):**
- Return stops, saying the usual path is left.
- **Go back and grade** is the main button.
- **Make them anyway** is a deliberate step, recorded with name and time (A6, U-13).
- The heading says "N returns made (partly graded)".

**The words:**
- **`#returnStop`:** "N answers are not graded yet. The usual path is to grade them first."
- **`#goGrade`:** "Go back and grade".
- **`#makeAnyway`:** "Make them anyway".
- **The heading after making them:** "N returns made (partly graded)".

**Hooks:**
- the screen `return-stop`;
- `#returnStop`, `#goGrade` (`data-gl-primary`), `#makeAnyway`;
- the return record, a new file `return\return_record.json`: `{ "partly": true, "ungraded": N, "by", "at" }`.

**Tests (check_return, new or extended):** ungraded answers stop, both ways, the record.

### G7. Suggest grey until the rubrics are approved (the 1.2 walk, 09:42)

**Root cause.** `#goSuggest` (`GradeLoop_reader.html` line 70) is a plain button whatever the rubrics' state.

**A2 (coordinator, 14:13):** when no question is ticked, `#goSuggest` stays grey, with the reason for the first AI-allowed question whose rubric is not approved: "First approve the rubric of <name>, in Grade." Once every AI-allowed question's rubric is approved, it is pressable.

**Behaviour proposed:** grey (`GLW.need(..., "grey", <reason>)`) until each ticked question's rubric is approved. The reason reads, exactly, "First approve the rubric of <question>, in Grade.", naming the first unapproved one.

**Hooks:** `#goSuggest[aria-disabled]` and its `data-why`.

**Tests:** check_reader.

### G8. Grade for a single grader (the 1.2 walk, 09:48, 09:56)

**Root cause.** Grade always offers check-out (`GradeLoop_grade.html` lines 105, 136, 1084 to 1085: "Check out", "free").

**Behaviour proposed:**
- **One grader (C10):** decided by the check-in alone (no other graders), not by who has opened Grade. Then there is no check-out, and every question shows "available".
- **With other graders:** a question shows "available" or "being graded by <name>", in place of "free" and "you have Q1".

**Hooks:** each question row's `data-state` (`available`, `being-graded`); no `[data-take]` with one grader.

**Tests:** check_step_pages (Grade, one grader and two).

### G9. Rubric approvals kept as history (the 1.2 walk, 10:01)

**Root cause.** Grade's approval overwrites `approved_by` and `approved_at` in `rubric\qNN.json`. The intake already writes `history` (interface section 3.4), but Grade does not append to it.

**Behaviour proposed:** every approval in Grade appends `{ status, by, at }` to the rubric file's `history`; nothing is overwritten.

**Hooks:** `rubric\qNN.json` `history`.

**Tests:** check_step_pages (Grade, approve twice: two history entries).

### G10. Cost in plain terms (the 1.2 walk, 09:41)

**Root cause.** After a run the reader shows token counts.

**Behaviour (E60):**
- **The line:** "about $X at the service's published price, checked <date>", not tokens.
- **The price:** a dated published price written into GradeLoop, updated each release.
- **Where it lives:** `gl_prices.js`, holding for each service and model `{ "input_per_mtok", "output_per_mtok", "checked": "<date>", "source": "<provider's price page>" }`.
- **For a model with no price there:** the line reads "price not in GradeLoop for this model; see <provider's price page>".

**Hooks:** `#runCost`; `GLP.price(service, model)`.

**Tests:**
- check_reader: the line from a simulated run's counts, with an invented price set in the test;
- a words check: every entry in `gl_prices.js` has `checked` and `source`.

### G11. Three board and Grade wordings (the 1.2 walk)

**Root cause.** These are wordings and states, not built:
- "Totals so far" (`GradeLoop_grade.html` lines 140, 238) shows "–" with no word;
- Your exams lists exams made before the check-in under a separate heading;
- the Check-in point of such an exam looks undone.

**Behaviour proposed:**
- "–" is explained: `#totLegend` reads "– : not graded yet";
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

**Hooks:** the grading folder's `ai\name_check.json` gains `skipped: { "people_only": [<unit>, ...], "blank": <count> }`. Its existing fields (`required`, `changed_at`, `history`) are kept.

**The traps (coordinator section 3):** set 2's 10 traps go through the stubbed path as ordinary answers. None is held, and each is sent.

**Tests:** check_names.

### G14. "Check against the class list too" removed (E55)

**Root cause.** `GradeLoop_reader.html` line 78: the `#addList` button and the text "and, if you add it, any name in the class list". A4 says no class-list comparison is needed.

**Behaviour proposed:** the button and its words go; the reader's own checks after reading stay.

**Hooks:** no `#addList`; a grep of served files for "class list too" finds nothing.

**Tests:** check_identity_pages (the words), check_reader.

---

## 4. E57 and E58

### E57. A demo booklet with a planted name (E62)

**The source:**
- **The box:** set 2's `B01` from `tests/check_for_names` ("Name: Sofia Alvarez", an invented name, then three lines of working). It is in ordinary handwriting, as E62 rules.
- **Its truth entry:** `set2/truth.json`, box `B01`, `expected: ["name"]`.
- **Its record:** the real local model held it on 12 and 13 December 2026 (`results_2026-12-13.txt`).

**Where it goes:**
- **Booklet:** **005** of `demo\DEMO101_exam`, the AI unit **Q3**. Booklet 005 is an ordinary booklet: it carries none of the demo's scan traps (002 upside down, 004 a page missing, 006 a page twice, 009 an ID one digit off).
- **The placement:** B01's name line only (its top strip, cropped at the line below "Name: Sofia Alvarez"). It goes into the top-left of 005's Q3 box, above that booklet's own working. Q3's working and its credit in the answer key stay as they are. Whether the whole of B01 should replace 005's Q3 answer instead is section 6, C11.

**What changes in the demo:**
- `scans\scan_batch1_SYNTHETIC.pdf` (the batch that holds booklet 005; to be confirmed when built) is rebuilt with that one page changed. Every other page stays byte for byte, checked by page hash before and after.
- `how_it_was_made\answer_key_who_wrote_which_booklet_SYNTHETIC.json` gains under `notes` the entry `"planted_name": { "booklet": "005", "unit": "Q3", "source": "tests/check_for_names/set2/B01", "truth": ["name"], "placement": "name line only, top left" }`.
- **The demo README:** says what to expect at Check for names. Booklet 005's Q3 is held, and the instructor clears it or leaves it out. Its walk-through gains that step.
- **Rule 6** (a test page committed only with its author in its metadata and a manifest row):
  - the rebuilt PDF's `Author`;
  - a new `demo\DEMO101_exam\scans\MANIFEST.md` row naming the source box and its truth entry.

  **Neither the test set's PNGs nor the demo's scan PDFs carry an author today** (checked: no `Artist`, no `Author`, no manifest file). The author of set 2's handwriting is not named in its README. So the E57 commit cannot meet rule 6 until André Knoesen says who wrote it: section 6, C12.

**How it shows:**
- **The Certifier's runs:** Check for names holds 005/Q3 with the stub keyed by `data-gl-checking="005/Q3"`. The report labels the run simulated and names the real test: André Knoesen's walk with the real model, and the test set's published result.
- **André Knoesen's walk:** the real local model holds it.
- **The AI reader:** it never sends that answer until it is cleared.
- **The Certifier's own `FX_NAMED`:** stays as well.

**Hooks:**
- the grading folder's `ai\qNN.json` for unit Q3 (NN its index, as `qid` gives it): for booklet 005, `held: true` until cleared;
- the AI request has no entry for 005/Q3 until it is cleared.

**Tests:** check_names and check_no_data_kept (the hold end to end, with the stub).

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

**Hooks:** `#glwPanel [data-gl-stage="solutions"]` between `[data-gl-stage="author"]` and `[data-gl-stage="examday"]` (section 0).

**Tests:** check_step_pages (the panel's headings, in order, before and after the print file, on both routes).

---

## 5. The release commit (E56)

- **The version:** `gl_version.js` 1.4.
- **README:** "What is in this release".
- **CHANGELOG:** 1.4, every line saying whether it is safe to take mid-term.
- **GOVERNANCE:** the release table, 1.4 dated, and the spring release renumbered (C1).
- **VERIFYING:** claims for G1 (blank boxes never sent), G3 (nothing sent before the checklist when the protection is on) and G13, each with its code and test, in 1.3's form; the last commit changes only `VERIFYING.md`.

---

## 6. Rulings, and what is still open

**Readings of the seal (coordinator, 12:43, R6), written in here as the first build commit:**
1. **P6:** the agreement words of P6's table.
2. **E59:** after the board's Continue on a certified version, Print's first screen is the question check (when the check-in's question check is on), Confirm or Proof. It is never Print's folder screen and never an Author screen.
3. **G1:** the ink rule's verdict is `GLW.trimBlank(...).cut === "blank"`, unchanged from 1.3.
4. **P5:** the approval screen always asks "Solved by" and "Drafted by" (P5 above).
5. **P10:** checked by its fields, by equality on a reprint, and by change when one answer space changes.
6. **Walk B:** Q4 is marked people only.
7. **G1:** the drawn faint case is grey 160 on white, and the ink rule must call it "not blank".

**Settled (written into the sections above):**

| Choice | Ruling | Where |
|---|---|---|
| C1 | The spring release is 1.5 | Release line, section 5 |
| C2 | E59: straight to Proof; the zip is optional | P1 |
| C3 | Formulas rendered wherever exam text shows in the intake | P3 |
| C4 | The folder wins; the approval screen asks what the folder lacks | P5 |
| C5 | E61: the reader fetches; the check-in shows the last list | P7 |
| C6 | The inputs as proposed; no migration | P10 |
| C7 | E60: a dated price in GradeLoop | G10 |
| C8 | E62: ordinary handwriting, from the test set | E57 |
| C9 | One service for categorizing and suggesting | G4 |
| C10 | One grader is decided by the check-in | G8 |

**C11 to C13, ruled (coordinator, 09:37):**
- **C11 (coordinator, R6): (a).** Booklet 005's Q3 carries B01's name line only, above its own working. The answer key's credit stays true.
- **C12 (André Knoesen, 09:36):** set 2 was written by hand by André Knoesen.
  - The rebuilt demo PDF and its manifest row name André Knoesen as author.
  - The same author goes on set 2's 24 PNGs and in `tests/check_for_names/set2/MANIFEST.md`.
  - Set 1 and the older demo scans are not changed in this release.
- **C13 (coordinator, R6, subject to the Certifier's confirmation):**
  - A mark under 4 by 4 pixels at 100 dpi counts as blank, so `QAF161_q1g` is blank and set 1 has 49 empty boxes.
  - Every larger mark is "not blank".
  - If the Certifier finds a planted or written box that the rule calls blank, the rule falls back to "any mark is not blank" (48 empty).

**As first written in revision 2 (kept for the record):**
- **C11, E57 (for André Knoesen, or the coordinator under R6):** booklet 005's Q3 carries:
  - **(a)** B01's name line only, above that booklet's own working, as proposed. The answer key's credit stays true.
  - **(b)** the whole B01 box in place of 005's Q3 answer. The answer key's Q3 credit for 005 then changes.
- **C12, E57 and rule 6 (for André Knoesen):** who wrote set 2 by hand? Rule 6 needs a name for the `Author` of the rebuilt demo PDF and the manifest row. The test set itself has no author recorded either. Rule 6 was added on 15 November and the set was committed in 1.0.0. Whether the set's PNGs and the existing demo scans also get their author now is outside this release unless André Knoesen says so (section 7, item 5).
- **C13, G1 (for the Certifier to confirm, then the coordinator):** the ink rule counts a mark under 4 by 4 pixels at 100 dpi as blank, so that dust (`QAF161_q1g`) is blank. Any larger mark is "not blank". Confirm, or rule that any mark at all is "not blank". In that case `QAF161_q1g` moves to the not-blank list and the set 1 empty count is 48.

---

## 7. Outside the interface (R7)

Items 1 to 4 were agreed by the coordinator (section 2 of the 09:25 note). Items 5 to 7 are new in revision 2 and are proposed, not built without a yes.

1. **Agreed: one page list, `PAGES`, for every page,** with the intake page included (P1 and P4 need it). Every `here()`, `PAGE_STEP` and `DATA` reader then knows it, and no page list is kept elsewhere.
2. **Agreed: `GLI.mathHTML`**, one helper for showing formulas (P3), in `gl_intake.js`. Grade's rubric view is not changed in this release.
3. **Agreed: `tests/check_release_path.js`** as a test of its own (section 1).
4. **Agreed: `tests/check_names.js`, `tests/check_reader.js` and `tests/check_return.js`** as new test files, each with a simulated service and the demo exam. None makes a real AI call.
5. **Proposed: author metadata for the files already committed.** Neither the 92 PNGs of `tests/check_for_names` nor the demo's two scan PDFs carry an author, and there is no manifest. Rule 6 asks this only of pages committed from 15 November on. Adding the author to these older files, with manifests, would make the whole repository meet rule 6. It needs the name of the writer (C12).
6. **Proposed: `gl_prices.js`** as a new shared module (G10, E60), loaded only by the AI reader.
7. **Proposed: the reader's security policy gains the three Bedrock list addresses** (P7, E61), with VERIFYING claim 1 updated to list them. This changes what the reader may reach, so it is named here as well as in P7.

---

## 8. What 1.4 changes from 1.2 and 1.3 (for the Certifier to mark "re-expected for 1.4")

Each line is a behaviour a 1.2 or 1.3 check expects, the change, and the ruling.

| # | Page | 1.2 or 1.3 behaviour | 1.4 behaviour | Ruling |
|---|---|---|---|---|
| 1 | Board, every `#stepNext` | Prepared route: Continue opens Print | Opens Bring in your exam until version 1 is certified, then Proof | E59, E19, E25 |
| 2 | Where am I? | Not on the intake page | On it | P4 (plan) |
| 3 | Where am I? | Solutions listed under "Author and Print", only after printing | Its own stage, "Solutions and rubrics" | E58 |
| 4 | Check-in, privacy | Switches disabled under Maximum; Level stays Custom with all five on | Switches always enabled; Level follows the five, both ways (until 1.4.1, E110) | E53, E34 |
| 5 | Intake, approval | Formulas as `$...$` text | Rendered (display only) | C3 |
| 6 | Check-in, grading | Rubric scoring and who solves asked on every route | Not asked on the prepared route | E49, C4 |
| 7 | Intake, approval | No solver or drafter field | Asked when the folder lacks it | C4 |
| 8 | Agreement | "Keep a record of use."; no reminder; no send line | The words of P6 | Plan P6 |
| 9 | Check-in, AI reader | Fixed model lists | Fetched list, fallback, ID box | E61 |
| 10 | Intake, Print, Grade | Approver's name typed at each approval | The check-in's name, read-only | Plan P9 |
| 11 | Print | `layout` changes with each save | Same layout, same code; `layout_inputs` written | E42, C6 |
| 12 | Check for names | Every box checked, people-only units included | Blank boxes and people-only units skipped, after the blank-box page | E35, E45 |
| 13 | Check for names | No estimate; "Check every answer again" shown plainly | Estimate from the count; the button under Details | E35 |
| 14 | AI reader | Bedrock sends with no checklist; the Anthropic API allowed with keep-nothing on | Checklist before sending; the Anthropic API refused with keep-nothing on (until 1.4.1, E110) | E50, E54 |
| 15 | AI reader | One request to one service | One request per kind on, to its own service | E40, E46, E47 |
| 16 | AI reader | `#addList`, "Check against the class list too" | Removed | E55 |
| 17 | AI reader | Suggest always pressable | Grey until rubrics are approved | Plan G7 |
| 18 | AI reader | Cost in tokens | "about $X at the service's published price, checked <date>" | E60 |
| 19 | Grade | `results\qNN.csv`, 8 columns | 10 columns (`how`, `ai_differs`) | E36 |
| 20 | Grade | Check-out and "free" with one grader | No check-out; "available" | C10 |
| 21 | Grade | Approval overwrites `approved_by`, `approved_at` | Appended to `history` | Plan G9 |
| 22 | Grade, board | "Totals so far" with an unexplained "–"; older exams apart; Check-in point undone | Legend; listed alike; "not used" | Plan G11 |
| 23 | Return | Files made whatever is graded | Stops; "Make them anyway" recorded | E37 |
| 24 | Demo | No planted name | Booklet 005, Q3 holds B01's name line | E57, E62 |
| 25 | `gl_version.js`, GOVERNANCE | 1.3; spring release unnumbered | 1.4; spring release 1.5 | E56, C1 |
| 26 | AI reader security policy | Anthropic API and Bedrock runtime only | Plus the three Bedrock list addresses | E61 |
