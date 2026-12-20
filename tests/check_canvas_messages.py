"""Check that the Canvas transformer says why it writes nothing (W4, 20 December 2026).

    python tests/check_canvas_messages.py      (from the GradeLoop folder; Python 3.8 or later, nothing to install)

transformers/canvas.py writes only students whose status in grades.csv is "graded". When none is, it used to say "No
graded student matched the Canvas export", which sent the instructor looking for an ID mismatch that was not there.
This check runs `canvas.py grades` on two invented grades.csv files against the demo's synthetic Canvas export:
  1. only "partial" and "no_exam" rows: the message says no student is fully graded, and how many answers are left;
  2. "graded" rows whose student numbers are in no row of the export: the message says nobody matched the export.
In both, "Nothing written." appears once, and no import file is written. The student numbers are invented and start
with 99. The temporary folder is removed, pass or fail. Ends with PASS (exit 0) or FAIL (exit 1).
"""
import os
import shutil
import subprocess
import sys
import tempfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
EXPORT = os.path.join(ROOT, "demo", "DEMO101_exam", "classlist", "Grades-DEMO_101_001_FQ_2026_SYNTHETIC.csv")
HEAD = "student_id,name,status,Q1,2(a),2(b),Q3,Q4,total\n"
CASES = [
    ("only partial and no_exam rows",
     HEAD + "990000001,Test One,partial,20,15,,,25,\n990000002,Test Two,partial,,15,15,25,25,\n990000003,Test Three,no_exam,,,,,,\n",
     "No student is fully graded yet: 3 answers are still to grade. Nothing written."),
    ("graded rows that match no student in the export",
     HEAD + "990000004,Test Four,graded,20,15,15,25,25,100\n990000005,Test Five,partial,20,,,,,\n",
     "No graded student matched the Canvas export ("),
]


def run(tmp, name, text):
    g = os.path.join(tmp, name + ".csv")
    with open(g, "w", encoding="utf-8") as f:
        f.write(text)
    out = os.path.join(tmp, name + "_import.csv")
    r = subprocess.run([sys.executable, os.path.join(ROOT, "transformers", "canvas.py"), "grades", g, EXPORT,
                        "--assignment", "Demo Final", "-o", out], capture_output=True, text=True)
    return r.returncode, (r.stdout + r.stderr).strip(), os.path.exists(out)


def main():
    results = []
    tmp = tempfile.mkdtemp(prefix="gl_canvas_msg_")
    try:
        for k, (title, text, want) in enumerate(CASES, 1):
            code, msg, wrote = run(tmp, "case%d" % k, text)
            ok = code != 0 and want in msg and msg.count("Nothing written.") == 1 and not wrote
            other = CASES[1 - (k - 1)][2]
            ok = ok and other.split(":")[0] not in msg
            results.append((ok, "%d %s: %s" % (k, title, msg)))
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    for ok, line in results:
        print(("PASS  " if ok else "FAIL  ") + line)
    bad = sum(1 for ok, _ in results if not ok)
    print("FAIL (%d of %d)" % (bad, len(results)) if bad else "PASS (%d checks)" % len(results))
    return 1 if bad else 0


if __name__ == "__main__":
    sys.exit(main())
