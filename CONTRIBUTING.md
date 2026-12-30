<p><img src="docs/logo.svg" alt="GradeLoop" width="64"></p>

# Contributing to GradeLoop

Fixes, improvements and new learning-system transformers are welcome.

1. **Read [PRINCIPLES.md](PRINCIPLES.md) first.** A change is judged by whom the change serves and whether the change keeps the GradeLoop principles; the invariants in [GOVERNANCE.md](GOVERNANCE.md) cannot be broken by any change.
2. **Open an issue before writing code,** saying what the change is for and whom the change serves, so that time is not spent on something that cannot go in. Security or student-data problems go privately, as [SECURITY.md](SECURITY.md) describes, never in a public issue.
3. **Fix the root cause, always.** Find why the fault happened, not only where the fault showed, and fix that. Name the root cause in the pull request and in the CHANGELOG line. A fix that adds a special case, a retry or another branch to code already fixed once is not accepted: look one level up.
4. **Keep each change small.** One change per pull request, with a line in [CHANGELOG.md](CHANGELOG.md) saying what changed and whether the change is safe to take mid-term.
5. **Never commit student data.** No real names, IDs, emails, scans, class lists or grades, not even in tests: use invented data, as `demo/` and `tests/check_for_names/` do.
6. **Every change must pass the release checks** described in [GOVERNANCE.md](GOVERNANCE.md) before going into a release.
7. **A transformer for another learning system** follows [transformers/TRANSFORMERS.md](transformers/TRANSFORMERS.md), and is one of the most useful contributions there is.

## How code is documented

- **Every file opens with a short header:** what the file does, which step of GradeLoop the file belongs to, and which invariants (see [GOVERNANCE.md](GOVERNANCE.md)) the file touches.
- **Every place that keeps a privacy promise is marked:** each network request, each read or write of student data, each use of browser storage, and the check for names carries a comment naming the invariant, for example `// Invariant 2: one cut-out answer per request, nothing identifying`.
- **Comments say why, not what, in plain words.** Old code is deleted, not left commented out.
- **Behavior and documents change together:** a change in what GradeLoop does updates [HELP.md](HELP.md), [VERIFYING.md](VERIFYING.md) when a privacy claim changes, and the CHANGELOG line, in the same change.

## The check-in

The check-in is the set of pages an instructor fills in before GradeLoop does anything for an exam; it writes one file, `checkin.json`, into the assessment folder. The design of record is `docs/CHECKIN_DESIGN_v2_2026-12-15.md`. In this first phase nothing else in GradeLoop reads `checkin.json`; each existing page will read it in a later change of its own.

- **Where the rules are.** Every rule of the check-in that is not drawing is in `gl_checkin.js` (GLC): the defaults, the route (`route`: which pages this exam needs), which rows apply (`show`), what is still red and so holds Next (`reds`, `nextAvailable`), the two-chat rule, the graders, the privacy badge, what may never be in `checkin.json` (`forbidden`), Create (`createExam`, which checks before it makes anything), Select this folder (`folderConfirmed`), reading format 1 (`upgrade`), the changes a chat assistant proposes (`diff`, `applyChanges`), the agreement and the board. `GradeLoop_checkin.html` draws the pages and calls these. The four protections, the rule for which are on, and dates written for people are in `gl_record_of_use.js` (`PROTECTIONS`, `protectionsOn`, `humanDate`), because the record of use reads them too; `gl_checkin.js` takes them from there. The page uses GradeLoop's own parts: the step pages' header, step bar, buttons and switch, and `gl_workspace.js`'s "You do this" boxes, red until done, then green.
- **Adding a row.** Add its field to `blank()` with its default, its name and page to `LABEL`, any condition to `show`, a line to `REQUIRED` if it is required, and its control to the page with a `<label>` holding the row's name, and `data-req` with its field if it can be red. `tests/check_checkin.js` checks that every row the design names has a control with that name.
- **Never in `checkin.json`:** an API key, anything from the class list or the scans, or a full path outside the assessment folder. `serialize` refuses to write a file that `forbidden` finds any of these in, and a reply pasted from a chat assistant is checked before anything is shown. The class list is read in the page's memory only, to check against.
- **Fields a later version adds** are kept on save, not dropped (`merge`).
- **The record of use** shows four check-in fields (`checkinFacts`); the bug-report summary shows them without any name (`SUMMARY_FIELDS.checkin`).
- **Tests:** `node tests/check_checkin.js`. It runs no browser: the page is checked from its source.

## The stylesheet

Every page links `gl_style.css`, the styles all pages share, before its own style block. A page's own block holds only what that page alone has.

- **A rule two pages share** goes in `gl_style.css`, not in either page. The values were settled once, in `docs/STYLESHEET_INVENTORY.md`: Print's look, and the value on most pages where Print has none.
- **A page's width** is its own: `html { --page-width: 1200px; }` in its own block (`--page-margin` and `--page-padding` likewise). The default is Print's 980px.
- **A class that means a different thing on two pages** (for example `.card`, `.steps`, `.check`) stays in each page's own block.
- **Tests:** `node tests/check_stylesheet.js` fails if a page does not link the stylesheet, repeats one of its selectors, or has a security policy that would block it.

## Committing a change

Run `python tools/ship.py "<what changed, and why>"`, naming any new file after the message: `python tools/ship.py "<message>" docs/new_page.md` (in the video page repository, `python ..\GradeLoop\tools\ship.py "<message>"`). ship commits every change to files git already tracks, plus the new files named, and never a folder. ship checks the branch and that the two copies of the student-data guard are identical, moves an old git lock file aside, lists the files and asks for yes, runs the guard, commits, and prints the push command. ship stops with a plain message at the first failure and never pushes; pushing is the lead maintainer's.

By contributing, you agree that your contribution is published under the [MIT License](LICENSE), like the rest of GradeLoop.
