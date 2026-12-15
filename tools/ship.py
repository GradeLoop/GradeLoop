"""Commit a GradeLoop change in one command, stopping with a plain message at the first failure.

    python tools/ship.py "<commit message>"      (Windows: py tools\\ship.py "<commit message>"; Python 3.8 or later)

Run in the GradeLoop repository, or by path in the video page repository
(python ..\\GradeLoop\\tools\\ship.py "<message>"). Commits only what is already staged with `git add`
(ruling by the lead maintainer, 14 December 2026), so nothing is swept into a commit by accident.

Step: none of the six GradeLoop steps; ship is for maintainers committing a change.
Invariants: invariant 9 (no student data in the repository). ship runs the student-data guard on what is staged
and commits only when the guard passes; ship never overrides the guard and never changes the guard's allowlist.

Why: committing by hand, step by step, failed in many ways (a stale lock file, the guard stopping halfway, a push
from the wrong folder), with no one place that knew the order. ship does every step in order and stops at the
first failure. ship never pushes, forces or deletes: the last line is the push command, for the lead maintainer.

The steps, each printing one line, done or the reason for stopping:
  1. The folder is a GradeLoop repository (the guard and its allowlist in .githooks/) on branch main.
  2. A git lock file left from an earlier git command (over 60 seconds old) is moved aside, never deleted.
     A newer lock may belong to a git command still running, so ship stops instead.
  3. The staged files are listed, and ship asks for "yes".
  4. The student-data guard checks what is staged.
  5. The commit is made with the message given.
  6. One line is printed: cd to the repository, then git push.
Exit status: 0 committed, 1 stopped (nothing committed).
"""
import os
import subprocess
import sys
import time

STALE_SECONDS = 60
GUARD = os.path.join(".githooks", "student_data_guard.py")
ALLOWLIST = os.path.join(".githooks", "student_data_allowlist.txt")


def git(*args, cwd=None):
    r = subprocess.run(["git", *args], cwd=cwd, capture_output=True, text=True)
    return r.returncode, r.stdout.strip(), r.stderr.strip()


def done(step, text="done"):
    print("%s: %s" % (step, text))


def stop(step, reason):
    print("%s: STOPPED. %s" % (step, reason))
    print("Nothing was committed.")
    sys.exit(1)


def main(argv):
    if len(argv) != 1 or not argv[0].strip():
        stop("0 Commit message", 'Give the message in quotes: python tools/ship.py "What changed, and why"')
    message = argv[0].strip()

    step = "1 Repository and branch"
    code, top, _ = git("rev-parse", "--show-toplevel")
    if code != 0:
        stop(step, "This folder is not a git repository. Go to the GradeLoop or video page folder and run ship again.")
    top = os.path.normpath(top)
    if not (os.path.isfile(os.path.join(top, GUARD)) and os.path.isfile(os.path.join(top, ALLOWLIST))):
        stop(step, "%s is not a GradeLoop repository: %s and %s are missing." % (top, GUARD, ALLOWLIST))
    code, branch, _ = git("symbolic-ref", "--short", "-q", "HEAD", cwd=top)
    if branch != "main":
        stop(step, "The branch is %s, not main. Run: git switch main" % (branch or "not a branch (detached)"))
    done(step, "done (%s, branch main)" % top)

    step = "2 Lock files"
    _, git_dir, _ = git("rev-parse", "--absolute-git-dir", cwd=top)
    locks = []
    for folder, _, files in os.walk(git_dir):
        locks += [os.path.join(folder, f) for f in files if f.endswith(".lock")]
    now = time.time()
    young = [p for p in locks if now - os.path.getmtime(p) < STALE_SECONDS]
    if young:
        stop(step, "%s is under %d seconds old: a git command may still be running. Wait, then run ship again."
             % (os.path.relpath(young[0], top), STALE_SECONDS))
    moved = []
    for p in locks:
        target = os.path.join(git_dir, "stale-%s-%s" % (os.path.relpath(p, git_dir).replace(os.sep, "_"),
                                                        time.strftime("%Y%m%d-%H%M%S")))
        os.replace(p, target)
        moved.append("%s moved to %s" % (os.path.relpath(p, top), os.path.relpath(target, top)))
    done(step, "; ".join(moved) + " (old lock files, moved aside, not deleted)" if moved else "done (none)")

    step = "3 Files to commit"
    _, staged, _ = git("diff", "--cached", "--name-status", cwd=top)
    if not staged:
        stop(step, "Nothing is staged. Stage the files to commit with: git add <file> ... then run ship again.")
    lines = staged.splitlines()
    print("%s: %d staged:" % (step, len(lines)))
    for line in lines:
        print("    " + line.replace("\t", "  "))
    try:
        answer = input("Type yes to commit %s: " % ("this file" if len(lines) == 1 else "these %d files" % len(lines))).strip().lower()
    except EOFError:
        answer = ""
    if answer != "yes":
        stop(step, "No yes given. The files stay staged.")
    done(step)

    step = "4 Student-data guard"
    r = subprocess.run([sys.executable, os.path.join(top, GUARD), "--staged"], cwd=top, capture_output=True, text=True)
    if r.returncode != 0:
        out = (r.stdout + r.stderr).strip()
        if out:
            print(out)
        stop(step, "The guard refused the commit (exit %d); the guard's message is above. The files stay staged. "
             "Take the student data out of the files named, or unstage a file with: git restore --staged <file>, "
             "then run ship again. An exception needs the lead maintainer." % r.returncode)
    done(step, "done (passed)")

    step = "5 Commit"
    code, out, err = git("commit", "-q", "-m", message, cwd=top)
    if code != 0:
        stop(step, "git commit failed: %s" % (err or out))
    _, head, _ = git("rev-parse", "--short", "HEAD", cwd=top)
    done(step, "done (%s)" % head)

    print('6 To publish, run: cd "%s"; git push' % top)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
