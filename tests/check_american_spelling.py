"""Check that what GradeLoop ships is written in American English (André Knoesen, 30 December 2026).

    python tests/check_american_spelling.py      (from the GradeLoop folder; Python 3.8 or later, nothing to install)

Step: every page and document. Invariants: none.
The check fails on the British forms in WORDS, in every text file outside lib and tests, and names each file and line. In the
documents (.md) it also fails on "grey". In code, "grey" is the name of a button's state and is left. ALLOWED lists what may keep its
spelling, with the reason. It ends with PASS (exit 0) or FAIL (exit 1), and prints ALLOWED.
"""
import os
import re
import sys

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
WORDS = ("colour colours coloured colouring labelled labelling licence licences centre centred centring recognise recognised recognises "
         "recognising cancelled cancelling behaviour behaviours modelled modelling travelled travelling neighbour neighbours favour favourite "
         "minimise minimised maximise organise organised organisation summarise summarised analyse analysed optimise optimised initialise "
         "judgement catalogue programme practise fulfil learnt whilst defence fibre fibres litre metre metres honour emphasise").split()
GREY = "grey greys greyed greyscale".split()
ALLOWED = [
    ("lib/", None, "the outside libraries, with their own licenses"),
    ("tests/", None, "not shown to anyone; a test may quote an old wording"),
    ("examples/<number>_*/", r"^examples/\d", "an instructor's own exam and a chat assistant's own replies, as they were written"),
    ("prompts/read.md, prompts/suggest.md", r"^prompts/(read|suggest)\.md$", "kept byte for byte as in 1.4.1 (E144)"),
    (".githooks/", r"^\.githooks/", "the guard's own list"),
    ("GradeLoop_scan_in.html, its Python", None, "code certified as it is; no word of it is shown"),
]


def main():
    bad, n = [], 0
    find = re.compile(r"\b(%s)\b" % "|".join(WORDS), re.I)
    grey = re.compile(r"\b(%s)\b" % "|".join(GREY), re.I)
    for folder, dirs, files in os.walk(ROOT):
        dirs[:] = sorted(d for d in dirs if d not in (".git", "node_modules", "__pycache__"))
        for name in sorted(files):
            rel = os.path.relpath(os.path.join(folder, name), ROOT).replace(os.sep, "/")
            if rel.startswith(("lib/", "tests/")) or any(p and re.search(p, rel) for _, p, _ in ALLOWED):
                continue
            if not re.search(r"\.(md|html|js|css|py|json|txt|tex|svg|cmd|sh|ps1|command)$", name):
                continue
            with open(os.path.join(folder, name), encoding="utf-8", errors="replace") as f:
                text = f.read()
            n += 1
            for i, line in enumerate(text.split("\n"), 1):
                if rel == "GradeLoop_scan_in.html" and len(line) > 20000:      # the page's Python, one long line
                    continue
                for m in list(find.finditer(line)) + (list(grey.finditer(line)) if name.endswith(".md") else []):
                    bad.append("%s:%d: %s" % (rel, i, m.group(0)))
    print("%d files read; %d British forms looked for" % (n, len(WORDS) + len(GREY)))
    for what, _, why in ALLOWED:
        print("  allowed: %s: %s" % (what, why))
    for b in bad:
        print("  BRITISH  " + b)
    print("FAIL: %d" % len(bad) if bad else "PASS")
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
