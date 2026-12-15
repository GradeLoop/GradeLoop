"""Check tools/ship.py against a throw-away git repository, so no real repository is touched.

    python tests/check_ship.py      (from the GradeLoop folder; Python 3.8 or later and git; nothing to install)

Step: none of the six GradeLoop steps; the check covers the maintainers' commit script.
Invariants: invariant 9 (no student data in the repository): the check proves that ship commits nothing when the
student-data guard refuses. The class list planted here is invented: two students with IDs in the 99 range.

Why: ship replaces a hand procedure whose failures cost time; each way ship must stop is proved here, not assumed.
The throw-away repository gets this repository's guard and allowlist, unchanged, and is removed at the end,
pass or fail.

The cases, each must hold:
  1. A clean commit: one staged file, "yes" given; the commit is made with the message, and the push line printed.
  2. A planted class list: the guard refuses; nothing is committed and the file stays staged.
  3. The wrong branch: ship stops at step 1; nothing is committed.
  4. A lock file older than 60 seconds: moved aside, not deleted, and the commit is made.
  5. A lock file under 60 seconds old: ship stops at step 2, the lock stays where it is; nothing is committed.
It ends with PASS (exit 0) or FAIL (exit 1), with one line per case.
"""
import os
import shutil
import stat
import subprocess
import sys
import tempfile
import time

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
SHIP = os.path.join(ROOT, "tools", "ship.py")


def git(repo, *args):
    return subprocess.run(["git", *args], cwd=repo, capture_output=True, text=True).stdout.strip()


def ship(repo, message, answer="yes\n"):
    r = subprocess.run([sys.executable, SHIP, message], cwd=repo, input=answer, capture_output=True, text=True)
    return r.returncode, r.stdout + r.stderr


def make_repo(base):
    repo = os.path.join(base, "repo")
    os.makedirs(os.path.join(repo, ".githooks"))
    for name in ("student_data_guard.py", "student_data_allowlist.txt"):
        shutil.copy(os.path.join(ROOT, ".githooks", name), os.path.join(repo, ".githooks", name))
    for args in (("init", "-q"), ("symbolic-ref", "HEAD", "refs/heads/main"),
                 ("config", "user.name", "Ship test"), ("config", "user.email", "ship-test@example.invalid"),
                 ("config", "core.autocrlf", "false")):
        git(repo, *args)
    write(repo, "README.md", "Throw-away repository for tests/check_ship.py\n")
    git(repo, "add", "-A")
    git(repo, "commit", "-q", "-m", "start")
    return repo


def write(repo, name, text):
    with open(os.path.join(repo, name), "w", encoding="utf-8", newline="\n") as f:
        f.write(text)


def remove_tree(path):
    def writable(func, p, _):
        os.chmod(p, stat.S_IWRITE)
        func(p)
    shutil.rmtree(path, onerror=writable)


def main():
    results = []
    base = tempfile.mkdtemp(prefix="gradeloop_ship_test_")
    try:
        repo = make_repo(base)
        git_dir = os.path.join(repo, ".git")

        # 1. A clean commit.
        start = git(repo, "rev-parse", "HEAD")
        write(repo, "notes.md", "A change.\n")
        git(repo, "add", "notes.md")
        code, out = ship(repo, "Clean change")
        ok = (code == 0 and git(repo, "log", "-1", "--format=%s") == "Clean change"
              and git(repo, "rev-parse", "HEAD^") == start and "git push" in out.splitlines()[-1])
        results.append(("1 clean commit", ok, out))

        # 2. A planted class list (invented students, IDs in the 99 range).
        head = git(repo, "rev-parse", "HEAD")
        write(repo, "roster.csv", "name,student_id\nAda Example,990000001\nBo Example,990000002\n")
        git(repo, "add", "roster.csv")
        code, out = ship(repo, "Should not commit")
        ok = (code == 1 and git(repo, "rev-parse", "HEAD") == head and "4 Student-data guard: STOPPED" in out
              and "roster.csv" in git(repo, "diff", "--cached", "--name-only"))
        results.append(("2 class list refused by the guard", ok, out))
        git(repo, "rm", "-q", "--cached", "roster.csv")
        os.remove(os.path.join(repo, "roster.csv"))

        # 3. The wrong branch.
        git(repo, "switch", "-q", "-c", "other")
        head = git(repo, "rev-parse", "HEAD")
        write(repo, "other.md", "On another branch.\n")
        git(repo, "add", "other.md")
        code, out = ship(repo, "Wrong branch")
        ok = code == 1 and git(repo, "rev-parse", "HEAD") == head and "1 Repository and branch: STOPPED" in out
        results.append(("3 wrong branch stopped", ok, out))
        git(repo, "rm", "-q", "--cached", "other.md")
        os.remove(os.path.join(repo, "other.md"))
        git(repo, "switch", "-q", "main")

        # 4. An old lock file: moved aside, not deleted, then the commit.
        write(repo, "later.md", "A later change.\n")
        git(repo, "add", "later.md")
        lock = os.path.join(git_dir, "index.lock")
        write(git_dir, "index.lock", "left by an earlier git command\n")
        old = time.time() - 600
        os.utime(lock, (old, old))
        head = git(repo, "rev-parse", "HEAD")
        code, out = ship(repo, "After an old lock")
        moved = [f for f in os.listdir(git_dir) if f.startswith("stale-index.lock-")]
        ok = (code == 0 and not os.path.exists(lock) and len(moved) == 1
              and git(repo, "rev-parse", "HEAD^") == head and git(repo, "log", "-1", "--format=%s") == "After an old lock")
        results.append(("4 old lock moved aside, commit made", ok, out))

        # 5. A new lock file: ship stops and leaves the lock.
        write(repo, "newer.md", "A newer change.\n")
        git(repo, "add", "newer.md")
        write(git_dir, "index.lock", "a git command may be running\n")
        head = git(repo, "rev-parse", "HEAD")
        code, out = ship(repo, "Should wait")
        ok = code == 1 and os.path.exists(lock) and git(repo, "rev-parse", "HEAD") == head and "2 Lock files: STOPPED" in out
        results.append(("5 new lock left alone, stopped", ok, out))
    finally:
        remove_tree(base)

    print("GradeLoop ship check, ship at", SHIP)
    for name, ok, out in results:
        print("\n%s  %s" % ("PASS" if ok else "FAIL", name))
        for line in out.strip().splitlines():
            print("    | " + line)
    passed = len(results) == 5 and all(ok for _, ok, _ in results)
    print("\nthrow-away repository removed: %s" % (not os.path.exists(base)))
    print("PASS" if passed else "FAIL")
    return 0 if passed else 1


if __name__ == "__main__":
    sys.exit(main())
