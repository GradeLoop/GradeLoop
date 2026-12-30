"""Make the demo homework's stand-in for the learning system's download, from the files in handed_in.

    python tools/make_demo_download.py "<your copy of the folder DEMO101_homework>"      (Windows: py tools\\make_demo_download.py ...)

A learning system such as Canvas gives an instructor one zip with every student's file in it, each named after the student.
The demo has no learning system, so this script makes such a zip from the files a reviewer put into handed_in\\student1 to
handed_in\\student6, for the invented students of the demo's class list. The zip is demo_submissions.zip, in the same folder.

What it does not do: it changes no student's file (each goes into the zip byte for byte), opens none of them, and connects
to nothing. It is not part of GradeLoop's own steps. Python 3.8 or later, standard library only.
Exit status: 0 the zip is written, 1 stopped (nothing written).
"""
import csv
import glob
import os
import re
import sys
import zipfile

ZIP = "demo_submissions.zip"


def stop(reason):
    print("Stopped: %s Nothing was written." % reason)
    sys.exit(1)


def students(folder):
    """The class, from the demo's own gradebook export: (name, the learning system's number), in its order."""
    found = glob.glob(os.path.join(folder, "classlist", "Grades-*.csv"))
    if len(found) != 1:
        stop("%s is not a copy of the demo homework (it needs the one Grades file in classlist)." % folder)
    with open(found[0], encoding="utf-8-sig", newline="") as f:
        return [(r["Student"], r["ID"]) for r in csv.DictReader(f) if (r["ID"] or "").strip()]


def main(argv):
    if len(argv) != 1:
        stop("give one folder, your copy of DEMO101_homework.")
    folder = os.path.abspath(argv[0])
    rows = []
    for n, (name, number) in enumerate(students(folder), 1):
        here = os.path.join(folder, "handed_in", "student%d" % n)
        files = sorted(f for f in (os.listdir(here) if os.path.isdir(here) else [])
                       if os.path.isfile(os.path.join(here, f)) and not f.lower().endswith(".txt") and not f.startswith("."))
        if len(files) > 1:
            stop("handed_in/student%d holds %d files (%s). Leave one." % (n, len(files), ", ".join(files)))
        if files and not files[0].lower().endswith(".bsz"):
            stop("handed_in/student%d holds %s, not a file from the GradeLoop Student Submission app (.bsz)." % (n, files[0]))
        # Canvas's own form: the name in small letters with nothing between, the student's number, the upload's number, the file
        rows.append((n, name, files and (os.path.join(here, files[0]),
                                         "%s_%s_%d_%s" % (re.sub(r"[^a-z0-9]", "", name.lower()), number, 5000 + n, files[0]))))
    if not any(r[2] for r in rows):
        stop("no student has a file in handed_in yet.")
    out, new = os.path.join(folder, ZIP), os.path.join(folder, ZIP + ".new")
    with zipfile.ZipFile(new, "w", zipfile.ZIP_DEFLATED) as z:
        for _, _, f in rows:
            if f:
                z.write(f[0], f[1])
    again = os.path.exists(out)
    os.replace(new, out)
    for n, name, f in rows:
        print("student%d  %-20s %s" % (n, name, os.path.basename(f[0]) if f else "no file"))
    print("%s: %d files%s" % (ZIP, sum(1 for r in rows if r[2]), " (the earlier zip is replaced)" if again else ""))
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1:]))
