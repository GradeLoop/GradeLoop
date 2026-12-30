"""The copyright holder is written one way, the form UC Davis's attorneys approved (ruling E210, 30 December 2026):
"The Regents of the University of California, Davis". The older form, with the word campus after Davis, is in no file.
Usage: python3 tests/check_copyright_line.py   (Python 3 alone)"""
import pathlib, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
OLD, HOLDER = "Davis " + "campus", "The Regents of the University of California, Davis."
bad, held = [], []
for f in sorted(ROOT.rglob("*")):
    if not f.is_file() or ".git" in f.relative_to(ROOT).parts: continue
    b = f.read_bytes()
    if OLD.encode() in b: bad.append(str(f.relative_to(ROOT)))
    if HOLDER.encode() in b: held.append(str(f.relative_to(ROOT)))
need = ["LICENSE", "index.html", "help.html"] + [p.name for p in ROOT.glob("GradeLoop_*.html")]
missing = [n for n in need if n not in held]
print("PASS" if not bad and not missing else "FAIL", " the copyright holder is written one way, on every page and in LICENSE", "" if not bad and not missing else f"(old form in: {bad}; not in: {missing})")
sys.exit(1 if bad or missing else 0)
