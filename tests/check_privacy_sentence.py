"""Check that every place in GradeLoop states the privacy promise in the canonical sentence, word for word.

    python tests/check_privacy_sentence.py      (from the GradeLoop folder; Python 3.8 or later, nothing to install)

Step: none; the check covers the documents and pages of every step.
Invariants: the check changes no behavior. The check keeps the one public statement of invariants 1, 2 and 3
(names and IDs stay on the computer; one cut-out answer per request with nothing identifying; answers screened
for names first) in one wording, so that a reader in any place reads the same promise.

Why: the sentence used to be typed by hand in each place, and nothing checked that the places agreed, so each
edit let the places drift apart (GradeLoop Certifier's check C9 on 1.0.0 found three different wordings).
The canonical sentence is held here, once, as ruled by the lead maintainer.

Why the list of required places: a check that only looks at the places it happens to find cannot see a place
that has gone. Changing the opening words of one place ("stay" to "remain") once took that place out of view, and
the check still passed (GradeLoop Certifier's re-check, 14 December 2026). So the check holds, beside the
canonical sentence, the places that must state the promise and how many times, and fails when a listed file has
fewer exact copies than listed. To add a place, add the file to REQUIRED_PLACES in the same change.

How, in two parts, both of which must pass:
  1. Required places: in each file of REQUIRED_PLACES, whitespace joined into single spaces, count the exact
     copies of the canonical sentence; fewer than listed is a failure naming the file.
  2. Any other wording: in every text file of the GradeLoop folder (not lib/, the third-party libraries, and
     not .git), every "names and IDs stay on", in any capitalisation, must be followed by the canonical
     sentence exactly, so a new place in other words, or a place edited by hand in the middle, also fails.
It ends with PASS (exit 0) or FAIL (exit 1), naming the file of each failure, and the line where one is known.
"""
import os
import re
import sys

CANONICAL = ("Names and IDs stay on your computer. The AI provider gets only answers, one at a time, "
             "with no name, ID or booklet number, each screened first on your computer for names written inside, "
             "unless, for an exam, you switch that off: "
             "from a paper exam, the answer cut out of the scanned page; from a homework or lab, the answer's text, "
             "or the writing area of its photographed page. "
             "Assistant graders see answers by booklet number only.")

# The places that must state the promise, and how many exact copies each must hold (lead maintainer, 14 December 2026).
REQUIRED_PLACES = {
    "README.md": 2,      # the opening line, and "How GradeLoop deals with it"
    "index.html": 1,     # the Home page
    "PRINCIPLES.md": 1,  # principle 2
}

ANCHOR = re.compile(r"names\s+and\s+(?:student\s+)?IDs\s+stay\s+on", re.IGNORECASE)
TEXT_TYPES = {".md", ".html", ".htm", ".js", ".py", ".txt", ".vtt", ".json", ".svg", ".cmd", ".ps1", ".sh", ".command"}
SKIP_DIRS = {".git", "lib", "node_modules", "__pycache__"}
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
THIS_FILE = os.path.abspath(__file__)


def read(path):
    with open(path, encoding="utf-8", errors="replace") as f:
        return f.read()


def flat(text):
    return re.sub(r"\s+", " ", text)


def missing_places():
    """Yield (file, copies found, copies required) for every required place short of copies."""
    for rel, required in REQUIRED_PLACES.items():
        path = os.path.join(ROOT, rel)
        found = flat(read(path)).count(CANONICAL) if os.path.isfile(path) else 0
        yield rel, found, required


def anchored_places():
    """Yield (relative path, line number, text found) for every text that opens like the promise."""
    for folder, dirs, files in os.walk(ROOT):
        dirs[:] = sorted(d for d in dirs if d not in SKIP_DIRS)
        for name in sorted(files):
            path = os.path.join(folder, name)
            if os.path.splitext(name)[1].lower() not in TEXT_TYPES or os.path.abspath(path) == THIS_FILE:
                continue
            raw = read(path)
            for m in ANCHOR.finditer(raw):
                line = raw.count("\n", 0, m.start()) + 1
                text = flat(raw[m.start():m.start() + 3 * len(CANONICAL)])
                yield os.path.relpath(path, ROOT).replace(os.sep, "/"), line, text[:len(CANONICAL)]


def main():
    print("GradeLoop privacy sentence check, from the files in", ROOT)
    failures = 0

    print("\n1. Required places (copies found / required):")
    for rel, found, required in missing_places():
        ok = found >= required
        failures += 0 if ok else 1
        print("  %s  %s  %d / %d" % ("same     " if ok else "MISSING  ", rel, found, required))

    found = list(anchored_places())
    wrong = [p for p in found if p[2] != CANONICAL]
    failures += len(wrong)
    print("\n2. Every text that opens like the promise: %d" % len(found))
    for rel, line, text in found:
        print("  %s  %s:%d" % ("same     " if text == CANONICAL else "DIFFERENT", rel, line))
    for rel, line, text in wrong:
        print("\n%s:%d reads:\n  %s\nThe canonical sentence is:\n  %s" % (rel, line, text, CANONICAL))

    print("\nPASS" if not failures else "\nFAIL: %d failure(s); see MISSING and DIFFERENT above." % failures)
    return 0 if not failures else 1


if __name__ == "__main__":
    sys.exit(main())
