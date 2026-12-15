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

## Committing a change

Run `python tools/ship.py "<what changed, and why>"`, naming any new file after the message: `python tools/ship.py "<message>" docs/new_page.md` (in the video page repository, `python ..\GradeLoop\tools\ship.py "<message>"`). ship commits every change to files git already tracks, plus the new files named, and never a folder. ship checks the branch and that the two copies of the student-data guard are identical, moves an old git lock file aside, lists the files and asks for yes, runs the guard, commits, and prints the push command. ship stops with a plain message at the first failure and never pushes; pushing is the lead maintainer's.

By contributing, you agree that your contribution is published under the [MIT License](LICENSE), like the rest of GradeLoop.
