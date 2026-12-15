"""Check that GradeLoop states its version in one place, and that nothing states another.

    python tests/check_version.py      (from the GradeLoop folder; Python 3.8 or later, nothing to install)

Step: every page. Invariants: none.
Why: the version used to be typed by hand into nine page footers, and the 1.1 pages still said 1.0.0. The version now
lives in gl_version.js only; every page loads that file and shows it in an empty <span class="gl-version"> in its
footer. README and CHANGELOG, which a browser does not run, must agree with gl_version.js.

The check fails when: a page does not load gl_version.js or has no version slot in its footer; a page states a version
itself ("Version 1.0" and the like); README's "GradeLoop <version>, <date>." line or CHANGELOG's latest release heading
differs from gl_version.js. It ends with PASS (exit 0) or FAIL (exit 1), naming each file that differs.
"""
import glob
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def read(name):
    with open(os.path.join(ROOT, name), encoding="utf-8") as f:
        return f.read()


def main():
    src = read("gl_version.js")
    m = re.search(r'version:\s*"([^"]+)",\s*date:\s*"([^"]+)"', src)
    if not m:
        print("FAIL: gl_version.js does not hold { version, date }")
        return 1
    version, date = m.group(1), m.group(2)
    problems = []
    pages = sorted(os.path.basename(p) for p in glob.glob(os.path.join(ROOT, "*.html")))
    for p in pages:
        s = read(p)
        if '<script src="gl_version.js"></script>' not in s:
            problems.append(f"{p}: does not load gl_version.js")
        if '<span class="gl-version"></span>' not in s:
            problems.append(f"{p}: no version slot in its footer")
        for v in re.findall(r"\bVersion\s+\d+(?:\.\d+)*", s):
            problems.append(f"{p}: states a version itself ({v})")
    readme = re.search(r"^GradeLoop (\S+), ([^.]+)\. What changed", read("README.md"), re.M)
    if not readme or readme.group(1) != version or readme.group(2) != date:
        problems.append(f"README.md: the version line says {readme.group(0) if readme else 'nothing'}; gl_version.js says {version}, {date}")
    head = re.search(r"^## (\d+(?:\.\d+)*),", read("CHANGELOG.md"), re.M)
    if not head or head.group(1) != version:
        problems.append(f"CHANGELOG.md: the latest release heading is {head.group(1) if head else 'missing'}; gl_version.js says {version}")
    print(f"GradeLoop version check: gl_version.js says {version}, {date}; {len(pages)} pages read")
    for x in problems:
        print("  DIFFERENT  " + x)
    print("PASS" if not problems else f"FAIL: {len(problems)} place(s) differ")
    return 0 if not problems else 1


if __name__ == "__main__":
    sys.exit(main())
