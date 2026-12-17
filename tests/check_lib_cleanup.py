"""Check that an update leaves no earlier library in lib/: get_libraries.py removes every file lib_sources.json does not list.

    python tests/check_lib_cleanup.py      (from the GradeLoop folder, with lib/ present; Python 3.8 or later; no network)

Step: none (installing and updating). Invariants: none; the security points of 1.2.
Why: 1.1 and earlier pinned pdf.js 3.11.174 (advisory GHSA-wgrm-67xf-hhpq). An updated install kept its files in lib/,
where no page loads them but a security scanner on the instructor's computer would report the old library (ruling of
the lead maintainer, 17 December 2026). The test makes an install as 1.1's pins left it, in a folder of its own: every
file of this release's lib/, plus pdf.js 3.11.174's two files, which this release no longer lists, and one stray file.
It then runs get_libraries.py there, taking every listed file from this folder's lib/ (--from), so nothing is downloaded.
It fails unless each unlisted file is removed and named, lib/README.md stays, nothing outside lib/ is touched, and
--check fails on an unlisted file. The folder is removed at the end, pass or fail. Check 6 reads the Windows starter,
start_GradeLoop.ps1, which needs no Python, and fails if its rule drifts from get_libraries.py's. It ends with PASS (exit 0) or FAIL.
"""
import os
import re
import shutil
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
OLD = ["pdfjs/pdf.min.js", "pdfjs/pdf.worker.min.js"]   # pdf.js 3.11.174's files under 1.1's pins, not listed since 1.2
STRAY = "extra/old_library.js"


def run(cwd, *args):
    r = subprocess.run([sys.executable, "get_libraries.py", *args], cwd=cwd, capture_output=True, text=True)
    return r.returncode, r.stdout + r.stderr


def main():
    if not os.path.isfile(os.path.join(ROOT, "lib", "pdfjs", "pdf.min.mjs")):
        print("lib/ is missing: start GradeLoop once (or run python get_libraries.py) first")
        return 2
    results, t = [], tempfile.mkdtemp(prefix="gradeloop_libclean_")
    try:
        for f in ("get_libraries.py", "lib_sources.json"):
            shutil.copy(os.path.join(ROOT, f), t)
        outside = os.path.join(t, "outside_lib.txt")
        with open(outside, "w") as f:
            f.write("a file beside lib/, which must stay\n")
        lib = os.path.join(t, "lib")
        os.makedirs(lib)
        with open(os.path.join(lib, "README.md"), "w") as f:     # GradeLoop's own file in lib/, which must stay
            f.write("lib/ holds the libraries get_libraries.py fetches\n")
        for rel in OLD + [STRAY]:
            p = os.path.join(lib, *rel.split("/"))
            os.makedirs(os.path.dirname(p), exist_ok=True)
            with open(p, "w") as f:
                f.write("// stands for an earlier release's library file\n")

        code, out = run(t, "--check")
        results.append(("1 --check fails while lib/ holds files lib_sources.json does not list, and names each",
                        code == 1 and all("lib/" + r in out for r in OLD + [STRAY]), out[-600:]))
        code, out = run(t, "--from", os.path.join(ROOT, "lib"))
        removed = [r for r in OLD + [STRAY] if ("removed  lib/" + r) in out]
        results.append(("2 the update removes pdf.js 3.11.174's files and the stray file, naming each", code == 0 and len(removed) == 3, out[-800:]))
        left = [os.path.relpath(os.path.join(d, n), lib).replace(os.sep, "/") for d, _, ns in os.walk(lib) for n in ns]
        results.append(("3 after the update lib/ holds only listed files and README.md: no 3.11.174 file, no other unlisted file",
                        not any(r in left for r in OLD + [STRAY]), ", ".join(sorted(x for x in left if "pdfjs/pdf.min.js" in x or "extra" in x))))
        results.append(("4 lib/README.md and the file beside lib/ are untouched",
                        os.path.isfile(os.path.join(lib, "README.md")) and os.path.isfile(outside)))
        code, out = run(t, "--check")
        results.append(("5 --check then passes", code == 0, out[-400:]))
    finally:
        shutil.rmtree(t, ignore_errors=True)
    # 6. The Windows starter (start_GradeLoop.ps1, no Python) keeps the same rule: read from its code, as this test cannot
    # run PowerShell; the lead maintainer's recorded run on Windows is its run-time test (addendum 15, 17 December 2026)
    with open(os.path.join(ROOT, "start_GradeLoop.ps1"), encoding="utf-8") as f:
        ps = f.read()
    with open(os.path.join(ROOT, "get_libraries.py"), encoding="utf-8") as f:
        py = f.read()
    keep_py = set(re.findall(r'"([^"]+)"', (re.search(r"^KEEP = \{([^}]*)\}", py, re.M) or [None, ""])[1]))
    keep_ps = set(re.findall(r'"([^"]+)" = \$true', (re.search(r"^\$listed = @\{([^}]*)\}", ps, re.M) or [None, ""])[1]))
    removal, fetch = ps.find("Remove-Item -LiteralPath $file.FullName"), ps.find("GradeLoop is fetching")
    steps = all(x in ps for x in ("foreach ($s in $sources) { foreach ($f in $s.files) { $listed[$f.path] = $true } }",
                                  "if (-not $listed.ContainsKey($rel))", 'Say ("removed  lib\\" + $rel', "[IO.FileAttributes]::ReparsePoint"))
    results.append(("6 the Windows starter removes unlisted files with the same rule, before it fetches: every file lib_sources.json lists kept, "
                    "README.md kept as in get_libraries.py, each removal named, links not followed; each file names the other",
                    steps and 0 < removal < fetch and keep_py == keep_ps == {"README.md"} and "get_libraries.py (KEEP, unlisted)" in ps
                    and "start_GradeLoop.ps1" in py, "steps %s, removal at %d, fetch at %d, kept: %s / %s" % (steps, removal, fetch, sorted(keep_py), sorted(keep_ps))))

    fail = 0
    for name, ok, *detail in results:
        print(("PASS  " if ok else "FAIL  ") + name + ("" if ok or not detail else "\n        " + str(detail[0]).replace("\n", "\n        ")))
        fail += not ok
    print("temporary folder removed: %s" % (not os.path.exists(t)))
    print("\nFAIL (%d of %d checks)" % (fail, len(results)) if fail else "\nPASS (%d checks)" % len(results))
    return 1 if fail else 0


if __name__ == "__main__":
    sys.exit(main())
