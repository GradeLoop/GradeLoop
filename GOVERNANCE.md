<p><img src="docs/logo.svg" alt="GradeLoop" width="64"></p>

# GradeLoop Governance

## Roles

GradeLoop is run through three roles, so the work can pass from one person to another. Who holds each role now is at the end of this page.

| Role | Responsible for |
|---|---|
| **Lead maintainer** | Decides what goes into each release, rules on the invariants below, and receives private security reports |
| **Maintainer** | Builds and fixes GradeLoop and sorts requests |
| **Checker** | Runs the release checks and never checks a release they built |

AI agents assist each role. The person in the role decides and is responsible, as [GradeLoop Principles](PRINCIPLES.md) principle 1 requires.

## The invariants

An invariant is a rule no release may break. A change to any of the nine invariants below needs a written ruling by the lead maintainer, published in the CHANGELOG.

1. Names and student IDs never leave the instructor's computer.
2. The AI provider receives one cut-out answer per request, with no name, ID, booklet number or file name, and no image metadata.
3. While the check for names is on, AI assistance sends no answer that has not been checked on the computer or cleared by a person.
4. The check for names is on by default; switching the check off is recorded, with the time, in the assessment folder.
5. Each GradeLoop page connects only to the computer itself; the AI assistance page also to the AI providers listed in the page's policy, and no others.
6. No API key is written to a file or to the browser's storage.
7. The AI's readings and suggestions never reach a returned exam, the grades file, a learning-system file or a Gradescope file; assistant graders see the readings and suggestions only as the instructor's setting for the exam allows.
8. A person decides every score.
9. No student data in the repository.

## Who GradeLoop is for

| | Who | What they do | What they need from GradeLoop |
|---|---|---|---|
| 1 | **The instructor** | Runs the whole loop for a course: the exam, the scans, the rubrics, the return | Everything, one step at a time, with GradeLoop always saying what comes next |
| 2 | **The assistant grader** (a teaching assistant or reader) | Grades the questions the instructor assigns, by booklet number | Only that: open the package, grade those questions, send the grades back. Nothing else on screen |
| 3 | **Exam-day staff** | Count the booklets back in, scan the booklets, perhaps run Sort and match | Clear steps, counts that add up, and a call only when something is missing |
| 4 | **The student** | Writes the exam; gets the graded exam back | A fair grade, privacy kept, and a returned exam that explains the score |
| 5 | **The campus reviewer** (IT, privacy office) | Decides whether GradeLoop may be used | Claims they can check for themselves |
| 6 | **The contributor** (at any institution) | Adds a learning-system transformer, or fixes something | Clear rules, and a gate their change must pass |

**Development focuses on the instructor and the assistant grader.** The other users are served by documents and by the release gate rather than by new screens: exam-day staff by [SCANNING.md](SCANNING.md), the campus reviewer by [VERIFYING.md](VERIFYING.md), the contributor by [CONTRIBUTING.md](CONTRIBUTING.md).

## Requests

GradeLoop is provided as is, without support or warranty (see the [README](README.md)). Requests are welcome and are considered as time allows.

- **Ideas, problems and questions:** open an issue on GitHub. Say whom the request is for (instructor, assistant grader, exam-day staff, student, reviewer, contributor) and what happens now.
- **Anything about security or student data:** never in a public issue. Report the problem privately, as [SECURITY.md](SECURITY.md) describes.
- **Before each release,** every open issue is sorted by two questions:
  1. Whom does the issue serve? The instructor and the assistant grader come first.
  2. Does the issue make the first hour harder, or touch an invariant? Then the issue is declined, or waits for a ruling.
- Each issue then gets one answer: in the next release, in a later release, welcome as someone else's contribution ([CONTRIBUTING.md](CONTRIBUTING.md)), or not for GradeLoop, with the reason.

## Releases

**One feature release before each term, fixes only during the term.**

| Version | Contains | When to take the release |
|---|---|---|
| 1.1, 1.2 … (a feature release) | New features; assessment folders made by an earlier 1.x still open and work | Between terms |
| 1.2.1, 1.2.2 … (a fix release) | Fixes only: the same screens, steps and files | Any time, even mid-term |
| 2.0 (a major release) | Only if assessment folders would have to change; announced well ahead | Between terms, after reading the release notes |

**Use one version for a whole term.** Schools run on different calendars, so choose the release that comes out before your term starts and keep that release until the term ends, taking fix releases if you wish. Every release stays available on the GitHub Releases page, so you can keep yours while newer ones come out.

Fixes to privacy or security problems are made in a new release, for the latest release only. Older releases keep working but receive no fixes.

Planned:

| Release | Date | |
|---|---|---|
| 1.1 | Tuesday 15 December 2026 | First improvements and fixes |
| 1.1.1 | Thursday 17 December 2026 | Security fix: the PDF library's fault (GHSA-wgrm-67xf-hhpq) |
| 1.2 | Sunday 20 December 2026 | The release for terms starting in January 2027 |
| 1.3 | Monday 21 December 2026 | The prepared-folder intake, before terms start in January 2027 |
| 1.4 | Monday 21 December 2026 | The way through: Continue on a prepared folder, the blank-box page, the keep-nothing protection carried out, grading by kind |
| 1.4.1 | Thursday 24 December 2026 | Ready for colleagues: Help rewritten with its contents in view; a guide for assistant graders; Who grades chosen at the intake; what each AI provider keeps; the new names |
| 1.4.2 | Thursday 24 December 2026 | Another exams folder can be opened |
| 1.5 | Monday 28 December 2026 | Homework and labs |
| 1.5.1 | Monday 28 December 2026 | Fix: AI assistance refuses a provider it cannot use |
| 1.6.0 | Wednesday 30 December 2026 | Homework and labs answered by hand; grading made easier to follow; accessibility (WCAG 2.1 A and AA rules). It holds the changes of 1.5.2, which was not released |
| 1.6.1 | Friday 1 January 2027 | A photo the student kept although the app could not read it never goes to an AI provider; the README brought up to date; two Quick Starts |
| 1.6.2 | Friday 1 January 2027 | The prompts for the questions file ask for the title, course and term with their labels, as GradeLoop reads them |

## Before any release goes out

Each release must pass a set of checks run by the checker, separately from the people who built the release: the privacy invariants above, the demo exam from start to finish, the check for names test sets, installation from GitHub, and `python tools/check_advisories.py`, which lists every published security advisory for a library GradeLoop pins. The checks, and the record of each release's result, are being set up for 1.1 and will be published alongside the releases. The [CHANGELOG](CHANGELOG.md) says, for every release, whether the release is safe to take mid-term.

## Who holds each role now

| Role | Held by |
|---|---|
| Lead maintainer | André Knoesen, Electrical and Computer Engineering, University of California, Davis |
| Maintainer | André Knoesen, Basheer Ammar |
| Checker | Being set up for release 1.1 |

When a role changes hands, the table is updated and the change noted in the CHANGELOG.
