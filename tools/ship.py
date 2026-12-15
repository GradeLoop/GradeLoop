"""Commit a GradeLoop change in one command, stopping with a plain message at the first failure.

    python tools/ship.py "<commit message>" [new file ...]      (Windows: py tools\\ship.py ...; Python 3.8 or later)

Run in the GradeLoop repository, or by path in the video page repository:
    python ..\\GradeLoop\\tools\\ship.py "<commit message>" [new file ...]

What is committed (ruling by the lead maintainer, 14 December 2026): every change to files git already tracks,
plus the new files named on the command line, and nothing else. A folder may not be named, and an untracked file
that is not named is never committed, so nothing is swept into a commit by accident.

Step: none of the six GradeLoop steps; ship is for maintainers committing a change.
Invariants: invariant 9 (no student data in the repository). ship runs the student-data guard on what is staged
and commits only when the guard passes; ship never overrides the guard and never changes the guard's allowlist.

Why: committing by hand, step by step, failed in many ways (a stale lock file, the guard stopping halfway, a push
from the wrong folder), with no one place that knew the order. ship does every step in order and stops at the
first failure. ship never pushes, forces or deletes: the last line is the push command, for the lead maintainer.

Why the guard copies are compared: the GradeLoop repository and the video page repository each keep a copy of the
guard, .githooks/student_data_guard.py. Two copies kept by hand drift apart, so ship stops when the copies differ
(ruling by the lead maintainer, 14 December 2026). The copies are: the repository being committed, the GradeLoop
repository that holds this ship.py, and the video page repository beside that GradeLoop folder, when there is one.

The steps, each printing one line, done or the reason for stopping:
  1. The folder is a GradeLoop repository (the guard and its allowlist in .githooks/) on branch main.
  2. Every copy of the guard has the same SHA-256.
  3. A git lock file left from an earlier git command (over 60 seconds old) is moved aside, never deleted.
     A newer lock may belong to a git command still running, so ship stops instead. A file whose name starts
     "stale-" has already been moved aside and is left alone.
  4. The files to commit are listed, ship asks for "yes", then stages them.
  5. The student-data guard checks what is staged.
  6. The commit is made with the message given.
  7. One line is printed: cd to the repository, then git push.
Exit status: 0 committed, 1 stopped (nothing committed).
"""
import hashlib
import os
import subprocess
import sys
import time

STALE_SECONDS = 60
GUARD = os.path.join(".githooks", "student_data_guard.py")
ALLOWLIST = os.path.join(".githooks", "student_data_allowlist.txt")
VIDEO_PAGE_FOLDER = "gradeloop.github.io"
SHIP_REPO = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def git(*args, cwd=None):
    # Only the trailing newline is removed: git status --porcelain lines start with a space that is part of
    # the status column, and stripping it would misreport the first file.
    r = subprocess.run(["git", *args], cwd=cwd, capture_output=True, text=True)
    return r.returncode, r.stdout.rstrip("\r\n"), r.stderr.rstrip("\r\n")


def sha256(path):
    with open(path, "rb") as f:
        return hashlib.sha256(f.read()).hexdigest()


def done(step, text="done"):
    print("%s: %s" % (step, text))


def stop(step, reason):
    print("%s: STOPPED. %s" % (step, reason))
    print("Nothing was committed.")
    sys.exit(1)


def main(argv):
    if not argv or not argv[0].strip():
        stop("0 Commit message", 'Give the message in quotes: python tools/ship.py "What changed, and why" [new file ...]')
    message, named = argv[0].strip(), argv[1:]

    step = "1 Repository and branch"
    code, top, _ = git("rev-parse", "--show-toplevel")
    if code != 0:
        stop(step, "This folder is not a git repository. Go to the GradeLoop or video page folder and run ship again.")
    top = os.path.normpath(top)
    if not (os.path.isfile(os.path.join(top, GUARD)) and os.path.isfile(os.path.join(top, ALLOWLIST))):
        stop(step, "%s is not a GradeLoop repository: %s and %s are missing." % (top, GUARD, ALLOWLIST))
    _, branch, _ = git("symbolic-ref", "--short", "-q", "HEAD", cwd=top)
    if branch != "main":
        stop(step, "The branch is %s, not main. Run: git switch main" % (branch or "not a branch (detached)"))
    done(step, "done (%s, branch main)" % top)

    step = "2 Guard copies"
    copies = {}
    for repo in (top, SHIP_REPO, os.path.join(os.path.dirname(SHIP_REPO), VIDEO_PAGE_FOLDER)):
        path = os.path.join(repo, GUARD)
        if os.path.isfile(path):
            copies.setdefault(os.path.normcase(os.path.realpath(path)), path)
    hashes = {path: sha256(path) for path in copies.values()}
    if len(set(hashes.values())) != 1:
        print("%s: the copies differ:" % step)
        for path, digest in hashes.items():
            print("    %s  %s" % (digest, path))
        stop(step, "The guard copies must be identical. Copy the GradeLoop repository's %s over the other copy, "
             "then run ship again in the repository whose copy changed: the copies then match, and ship commits the "
             "corrected copy." % GUARD)
    done(step, "done (%d copies, SHA-256 %s)" % (len(hashes), next(iter(hashes.values()))[:12]))

    step = "3 Lock files"
    _, git_dir, _ = git("rev-parse", "--absolute-git-dir", cwd=top)
    locks = []
    for folder, _, files in os.walk(git_dir):
        # A name starting "stale-" was moved aside earlier, by ship or by hand: never a live lock.
        locks += [os.path.join(folder, f) for f in files if f.endswith(".lock") and not f.startswith("stale-")]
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

    step = "4 Files to commit"
    for name in named:
        if os.path.isdir(name):
            stop(step, "%s is a folder. Name new files one by one; a folder is never committed whole." % name)
        if not os.path.isfile(name):
            stop(step, "%s is not a file here." % name)
    _, status, _ = git("status", "--porcelain", "--untracked-files=no", cwd=top)
    tracked = [line for line in status.splitlines() if line.strip()]
    if not tracked and not named:
        stop(step, "Nothing to commit: no changed tracked file, and no new file named.")
    print("%s: %d changed tracked, %d new named:" % (step, len(tracked), len(named)))
    for line in tracked:
        print("    " + line)
    for name in named:
        print("    new  " + name)
    # Every change to the allowlist is an exception to the no-student-data rule: say so before the yes
    # (a warning, not a stop; ruling by the lead maintainer, 14 December 2026).
    # Paths from git diff --name-only: a name per line, with no status column to misread.
    _, changed, _ = git("diff", "--name-only", "HEAD", cwd=top)
    paths = changed.splitlines() + [os.path.relpath(os.path.abspath(name), top) for name in named]
    if ALLOWLIST.replace(os.sep, "/") in [p.replace(os.sep, "/") for p in paths]:
        print("ALLOWLIST CHANGED: .githooks/student_data_allowlist.txt. This is an exception to the student-data "
              "rule and needs the lead maintainer's yes.")
    try:
        answer = input("Type yes to commit these: ").strip().lower()
    except EOFError:
        answer = ""
    if answer != "yes":
        stop(step, "No yes given. Nothing was staged by ship.")
    code, _, err = git("add", "-u", cwd=top)
    if code == 0 and named:
        code, _, err = git("add", "--", *named)
    if code != 0:
        stop(step, "git add failed: %s (a file in .gitignore is never committed). What ship staged stays staged; "
             "to unstage: git restore --staged <file>" % err)
    done(step)

    step = "5 Student-data guard"
    r = subprocess.run([sys.executable, os.path.join(top, GUARD), "--staged"], cwd=top, capture_output=True, text=True)
    if r.returncode != 0:
        out = (r.stdout + r.stderr).strip()
        if out:
            print(out)
        stop(step, "The guard refused the commit (exit %d); the guard's message is above. The files stay staged. "
             "Take the student data out of the files named, or unstage a file with: git restore --staged <file>, "
             "then run ship again. An exception needs the lead maintainer." % r.returncode)
    done(step, "done (passed)")

    step = "6 Commit"
    code, out, err = git("commit", "-q", "-m", message, cwd=top)
    if code != 0:
        stop(step, "git commit failed: %s" % (err or out))
    _, head, _ = git("rev-parse", "--short", "HEAD", cwd=top)
    done(step, "done (%s)" % head)

    print('7 To publish, run: cd "%s"; git push' % top)
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
