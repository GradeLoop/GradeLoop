"""Check that every place in GradeLoop states the privacy promise in the canonical sentence, word for word.

    python tests/check_privacy_sentence.py      (from the GradeLoop folder; Python 3.8 or later, nothing to install)

Step: none; the check covers the documents and pages of every step.
Invariants: the check changes no behaviour. The check keeps the one public statement of invariants 1, 2 and 3
(names and IDs stay on the computer; one cut-out answer per request with nothing identifying; answers screened
for names first) in one wording, so that a reader in any place reads the same promise.

Why: the sentence used to be typed by hand in each place, and nothing checked that the places agreed, so each
edit let the places drift apart (GradeLoop Certifier's check C9 on 1.0.0 found three different wordings).
The canonical sentence is held here, once, as ruled by the lead maintainer.

How: every statement of the promise opens with "names and IDs stay on". The check reads every text file in the
GradeLoop folder (not lib/, the third-party libraries, and not .git), joins each file's whitespace into single
spaces, finds every "names and IDs stay on" in any capitalisation, and requires the canonical sentence, exactly,
from that point. A new place that states the promise in other words therefore fails the check, as well as an
old place edited by hand.
It ends with PASS (exit 0) or FAIL (exit 1), naming the file and line of each place that differs.
"""
import os
import re
import sys

CANONICAL = ("Names and IDs stay on your computer. The online AI service gets only cut-out answers, one at a time, "
             "with no name, ID or booklet number, screened first on your computer for names written inside. "
             "Other graders see answers by booklet number only.")

ANCHOR = re.compile(r"names\s+and\s+(?:student\s+)?IDs\s+stay\s+on", re.IGNORECASE)
TEXT_TYPES = {".md", ".html", ".htm", ".js", ".py", ".txt", ".vtt", ".json", ".svg", ".cmd", ".ps1", ".sh", ".command"}
SKIP_DIRS = {".git", "lib", "node_modules", "__pycache__"}
ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
THIS_FILE = os.path.abspath(__file__)


def places():
    """Yield (relative path, line number, text found) for every statement of the promise."""
    for folder, dirs, files in os.walk(ROOT):
        dirs[:] = sorted(d for d in dirs if d not in SKIP_DIRS)
        for name in sorted(files):
            path = os.path.join(folder, name)
            if os.path.splitext(name)[1].lower() not in TEXT_TYPES or os.path.abspath(path) == THIS_FILE:
                continue
            with open(path, encoding="utf-8", errors="replace") as f:
                raw = f.read()
            for m in ANCHOR.finditer(raw):
                line = raw.count("\n", 0, m.start()) + 1
                flat = re.sub(r"\s+", " ", raw[m.start():m.start() + 3 * len(CANONICAL)])
                yield os.path.relpath(path, ROOT), line, flat[:len(CANONICAL)]


def main():
    found = list(places())
    wrong = [p for p in found if p[2] != CANONICAL]
    print("GradeLoop privacy sentence check, from the files in", ROOT)
    print("Places that state the privacy promise:", len(found))
    for rel, line, text in found:
        print("  %s  %s:%d" % ("same     " if text == CANONICAL else "DIFFERENT", rel, line))
    for rel, line, text in wrong:
        print("\n%s:%d reads:\n  %s\nThe canonical sentence is:\n  %s" % (rel, line, text, CANONICAL))
    if not found:
        print("FAIL: no place states the privacy promise; the README and the Home page must.")
        return 1
    print("\nPASS" if not wrong else "\nFAIL: %d of %d places differ from the canonical sentence." % (len(wrong), len(found)))
    return 0 if not wrong else 1


if __name__ == "__main__":
    sys.exit(main())
