"""Check tools/ship.py against throw-away git repositories, so no real repository is touched.

    python tests/check_ship.py      (from the GradeLoop folder; Python 3.8 or later and git; nothing to install)

Step: none of the six GradeLoop steps; the check covers the maintainers' commit script.
Invariants: invariant 9 (no student data in the repository): the check proves that ship commits nothing when the
student-data guard refuses. The class list planted here is invented: two students with IDs in the 99 range.

Why: ship replaces a hand procedure whose failures cost time; each way ship must commit or stop is proved here,
not assumed. The check builds, in a temporary folder, a throw-away GradeLoop repository holding a copy of this
ship.py and this repository's guard and allowlist, and a throw-away video page repository beside it with the
same guard, as on the laptop. The temporary folder is removed at the end, pass or fail.

The cases, each must hold:
  1. A clean commit: a changed tracked file and a new file named on the command line are committed; an untracked
     file not named, and a file in an untracked folder, are not.
  2. A planted class list, named: the guard refuses; nothing is committed.
  3. A folder named on the command line: ship stops with the folder message ("is a folder"), so the folder check
     itself is proved and not only the "is a file" check behind it (ruling by the lead maintainer, 14 December
     2026); nothing is staged or committed.
  4. The wrong branch: ship stops; nothing is committed.
  5. A lock file older than 60 seconds: moved aside, not deleted, and the commit is made.
  6. A lock file under 60 seconds old: ship stops and leaves the lock; nothing is committed.
  7. In the video page repository, ship run by path from GradeLoop: the commit is made.
  8. The two guard copies differ: ship stops, run in either repository; nothing is committed.
  9. A file already moved aside, .git/stale-123-HEAD.lock (over 60 seconds old): left where it is and not
     reported, and the commit is made.
 10. A change to .githooks/student_data_allowlist.txt: the ALLOWLIST CHANGED warning is printed before the yes,
     and after "yes" the change is committed; an ordinary change shows no warning.
 11. Two changed tracked files: the printed list shows the same status column for both (" M"), the first
     file included.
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


def git(repo, *args):
    return subprocess.run(["git", *args], cwd=repo, capture_output=True, text=True).stdout.strip()


def write(folder, name, text):
    path = os.path.join(folder, name)
    os.makedirs(os.path.dirname(path), exist_ok=True)
    with open(path, "w", encoding="utf-8", newline="\n") as f:
        f.write(text)


def make_repo(path, with_ship):
    os.makedirs(os.path.join(path, ".githooks"))
    for name in ("student_data_guard.py", "student_data_allowlist.txt"):
        shutil.copy(os.path.join(ROOT, ".githooks", name), os.path.join(path, ".githooks", name))
    if with_ship:
        os.makedirs(os.path.join(path, "tools"))
        shutil.copy(os.path.join(ROOT, "tools", "ship.py"), os.path.join(path, "tools", "ship.py"))
    for args in (("init", "-q"), ("symbolic-ref", "HEAD", "refs/heads/main"),
                 ("config", "user.name", "Ship test"), ("config", "user.email", "ship-test@example.invalid"),
                 ("config", "core.autocrlf", "false")):
        git(path, *args)
    write(path, "README.md", "Throw-away repository for tests/check_ship.py\n")
    git(path, "add", "-A")
    git(path, "commit", "-q", "-m", "start")
    return path


def remove_tree(path):
    def writable(func, p, _):
        os.chmod(p, stat.S_IWRITE)
        func(p)
    shutil.rmtree(path, onerror=writable)


def main():
    results = []
    base = tempfile.mkdtemp(prefix="gradeloop_ship_test_")
    try:
        repo = make_repo(os.path.join(base, "GradeLoop"), True)
        video = make_repo(os.path.join(base, "gradeloop.github.io"), False)
        ship_py = os.path.join(repo, "tools", "ship.py")
        git_dir = os.path.join(repo, ".git")

        def ship(where, *args, answer="yes\n"):
            r = subprocess.run([sys.executable, ship_py, *args], cwd=where, input=answer, capture_output=True, text=True)
            return r.returncode, r.stdout + r.stderr

        def committed(where):
            return git(where, "show", "--name-only", "--format=", "HEAD").split()

        # 1. A clean commit: tracked change and named new file only.
        start = git(repo, "rev-parse", "HEAD")
        write(repo, "README.md", "Changed.\n")
        write(repo, "notes.md", "A new file, named.\n")
        write(repo, "stray.md", "Untracked, not named.\n")
        write(repo, "_to_delete/old.md", "In an untracked folder.\n")
        code, out = ship(repo, "Clean change", "notes.md")
        ok = (code == 0 and git(repo, "rev-parse", "HEAD^") == start and git(repo, "log", "-1", "--format=%s") == "Clean change"
              and sorted(committed(repo)) == ["README.md", "notes.md"] and "git push" in out.splitlines()[-1])
        results.append(("1 tracked change and named file committed, nothing else", ok, out))

        # 2. A planted class list, named (invented students, IDs in the 99 range).
        head = git(repo, "rev-parse", "HEAD")
        write(repo, "roster.csv", "name,student_id\nAda Example,990000001\nBo Example,990000002\n")
        code, out = ship(repo, "Should not commit", "roster.csv")
        ok = code == 1 and git(repo, "rev-parse", "HEAD") == head and "5 Student-data guard: STOPPED" in out
        results.append(("2 class list refused by the guard", ok, out))
        git(repo, "reset", "-q")
        os.remove(os.path.join(repo, "roster.csv"))

        # 3. A folder named.
        head = git(repo, "rev-parse", "HEAD")
        code, out = ship(repo, "Should not commit", "_to_delete")
        ok = (code == 1 and git(repo, "rev-parse", "HEAD") == head
              and "4 Files to commit: STOPPED. _to_delete is a folder." in out
              and git(repo, "diff", "--cached", "--name-only") == "")
        results.append(("3 folder named, stopped", ok, out))

        # 4. The wrong branch.
        git(repo, "switch", "-q", "-c", "other")
        write(repo, "README.md", "On another branch.\n")
        head = git(repo, "rev-parse", "HEAD")
        code, out = ship(repo, "Wrong branch")
        ok = code == 1 and git(repo, "rev-parse", "HEAD") == head and "1 Repository and branch: STOPPED" in out
        results.append(("4 wrong branch stopped", ok, out))
        git(repo, "checkout", "-q", "--", "README.md")
        git(repo, "switch", "-q", "main")

        # 5. An old lock file: moved aside, not deleted, then the commit.
        write(repo, "README.md", "Changed again.\n")
        lock = os.path.join(git_dir, "index.lock")
        write(git_dir, "index.lock", "left by an earlier git command\n")
        old = time.time() - 600
        os.utime(lock, (old, old))
        head = git(repo, "rev-parse", "HEAD")
        code, out = ship(repo, "After an old lock")
        moved = [f for f in os.listdir(git_dir) if f.startswith("stale-index.lock-")]
        ok = (code == 0 and not os.path.exists(lock) and len(moved) == 1 and git(repo, "rev-parse", "HEAD^") == head)
        results.append(("5 old lock moved aside, commit made", ok, out))

        # 6. A new lock file: ship stops and leaves the lock.
        write(repo, "README.md", "Changed once more.\n")
        write(git_dir, "index.lock", "a git command may be running\n")
        head = git(repo, "rev-parse", "HEAD")
        code, out = ship(repo, "Should wait")
        ok = code == 1 and os.path.exists(lock) and git(repo, "rev-parse", "HEAD") == head and "3 Lock files: STOPPED" in out
        results.append(("6 new lock left alone, stopped", ok, out))
        os.replace(lock, os.path.join(git_dir, "index.lock-from-case-6"))
        git(repo, "checkout", "-q", "--", "README.md")

        # 7. The video page repository, ship run by path.
        write(video, "README.md", "Video page changed.\n")
        head = git(video, "rev-parse", "HEAD")
        code, out = ship(video, "Video page change")
        ok = code == 0 and git(video, "rev-parse", "HEAD^") == head and committed(video) == ["README.md"] and "2 Guard copies: done (2 copies" in out
        results.append(("7 video page committed, ship run by path", ok, out))

        # 8. The guard copies differ: stop in either repository.
        with open(os.path.join(video, ".githooks", "student_data_guard.py"), "a", encoding="utf-8") as f:
            f.write("# a hand edit in one copy only\n")
        heads = (git(repo, "rev-parse", "HEAD"), git(video, "rev-parse", "HEAD"))
        write(repo, "README.md", "A change while the copies differ.\n")
        code1, out1 = ship(repo, "Should not commit")
        code2, out2 = ship(video, "Should not commit")
        ok = (code1 == 1 and code2 == 1 and "2 Guard copies: STOPPED" in out1 and "2 Guard copies: STOPPED" in out2
              and (git(repo, "rev-parse", "HEAD"), git(video, "rev-parse", "HEAD")) == heads)
        results.append(("8 guard copies differ, stopped in both repositories", ok, out1 + out2))
        shutil.copy(os.path.join(repo, ".githooks", "student_data_guard.py"),
                    os.path.join(video, ".githooks", "student_data_guard.py"))

        # 9. A file already moved aside is not a lock: left alone, not reported.
        set_aside = os.path.join(git_dir, "stale-123-HEAD.lock")
        write(git_dir, "stale-123-HEAD.lock", "moved aside earlier, by hand\n")
        os.utime(set_aside, (old, old))
        head = git(repo, "rev-parse", "HEAD")
        code, out = ship(repo, "After a set-aside file")
        ok = (code == 0 and os.path.exists(set_aside) and "stale-123" not in out
              and "3 Lock files: done (none)" in out and git(repo, "rev-parse", "HEAD^") == head)
        results.append(("9 set-aside file left alone, not reported", ok, out))

        # 10. An allowlist change: warned, then committed; an ordinary change: no warning.
        warning = ("ALLOWLIST CHANGED: .githooks/student_data_allowlist.txt. This is an exception to the "
                   "student-data rule and needs the lead maintainer's yes.")
        write(repo, "README.md", "An ordinary change.\n")
        code_a, out_a = ship(repo, "Ordinary change")
        with open(os.path.join(repo, ".githooks", "student_data_allowlist.txt"), "a", encoding="utf-8") as f:
            f.write("# A comment added by tests/check_ship.py\n")
        head = git(repo, "rev-parse", "HEAD")
        code_b, out_b = ship(repo, "Allowlist change")
        ok = (code_a == 0 and warning not in out_a and code_b == 0 and warning in out_b
              and out_b.index(warning) < out_b.index("Type yes") and git(repo, "rev-parse", "HEAD^") == head
              and committed(repo) == [".githooks/student_data_allowlist.txt"])
        results.append(("10 allowlist change warned and committed; ordinary change not warned", ok, out_a + out_b))

        # 11. Two changed tracked files: the same status column for both.
        write(repo, "README.md", "Changed for case 11.\n")
        write(repo, "notes.md", "Changed for case 11.\n")
        code, out = ship(repo, "Two tracked changes")
        lines = out.splitlines()
        ok = code == 0 and "     M README.md" in lines and "     M notes.md" in lines
        results.append(("11 two tracked changes listed with the same status column", ok, out))
    finally:
        remove_tree(base)

    print("GradeLoop ship check, ship from", os.path.join(ROOT, "tools", "ship.py"))
    for name, ok, out in results:
        print("\n%s  %s" % ("PASS" if ok else "FAIL", name))
        for line in out.strip().splitlines():
            print("    | " + line.replace(base, "<temporary folder>"))
    passed = len(results) == 11 and all(ok for _, ok, _ in results)
    print("\nthrow-away repositories removed: %s" % (not os.path.exists(base)))
    print("PASS" if passed else "FAIL")
    return 0 if passed else 1


if __name__ == "__main__":
    sys.exit(main())
