"""The app students hand in with has one name everywhere: the GradeLoop Student Submission app (ruling E216, 30 December 2026).
In a guide, "the Submission app" may follow the full name. Usage: python3 tests/check_app_name.py   (Python 3 alone)"""
import pathlib, re, sys
ROOT = pathlib.Path(__file__).resolve().parent.parent
bad, held = [], 0
for f in sorted(ROOT.rglob("*")):
    if not f.is_file() or ".git" in f.relative_to(ROOT).parts or f == pathlib.Path(__file__).resolve(): continue
    b = f.read_bytes()
    if b"\0" in b[:4000]: continue
    for n, line in enumerate(b.decode("utf8", "replace").splitlines(), 1):
        held += len(re.findall(r"GradeLoop Student Submission app", line))
        if re.search(r"(?<!GradeLoop )Student Submission app", line.replace("*", "")): bad.append(f"{f.relative_to(ROOT)}:{n}")
print("PASS" if not bad and held else "FAIL", f" the app's full name stands everywhere ({held} places)", ("; ".join(bad))[:900])
sys.exit(1 if bad or not held else 0)
