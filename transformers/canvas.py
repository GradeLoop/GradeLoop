"""GradeLoop transformer for Canvas: class list in, an assignment's submissions in, grades out.

GradeLoop reads and writes two generic files and knows nothing about any learning management system (LMS).
A transformer converts between those files and one LMS. This is the Canvas one, and the worked example for
anyone writing a transformer for another LMS (see TRANSFORMERS.md in this folder).

Three commands:

  python canvas.py classlist <canvas_export.csv> [-o classlist.csv]
      Canvas gradebook export (Grades, Export, Export Entire Gradebook) -> GradeLoop's class list:
      student_id, name, section. student_id is Canvas's SIS User ID. A row with no name or no SIS User ID
      (the "Points Possible" row, Canvas's Test Student) is left out and counted.

  python canvas.py grades <grades.csv> <canvas_export.csv> --assignment "<name>"
                          [--course-url <url>] [--pdf-dir <folder>] [-o canvas_grades_import.csv]
      GradeLoop's grades.csv + a FRESH gradebook export of the same course -> the Canvas import file, and,
      with --course-url, canvas_pdf_manifest.csv: one row per student, the PDF to attach and the SpeedGrader
      link to attach it at.

  python canvas.py submissions <files.csv> <canvas_export.csv> [-o submissions.csv]
      The names of the files in Canvas's download of an assignment (files.csv, one column: file) + the gradebook
      export -> who handed in each: file, student_id, late, upload, why. Only the names are read, never a file.
      Canvas names a file <name>_<LATE_ if late>_<user number>_<upload number>_<the student's own file name>; the user
      number is the export's ID column. upload tells which of two files came later. why is empty when the student is
      known; "name": the file's name is not in Canvas's form; "student": the number is not in the export, or has no
      SIS User ID there; "anonymous": the assignment is graded anonymously, so Canvas gives no number.
      From Canvas's published code, December 2026; not yet tested on a real download.

Rules (tested on UC Davis Canvas sandbox courses, 11 December 2026):
  * Match on identifiers, never on names: SIS User ID, then SIS Login ID, then Canvas ID (--match).
  * Only students whose status in grades.csv is "graded" are written. A blank cell in a Canvas import
    ERASES the grade already in Canvas (the import preview showed 87.5 going to empty), so a student
    with no exam or a partly graded exam is left out of the file, not written blank.
  * The import file keeps Canvas's own header for the assignment, "<name> (<assignment id>)", and the
    "Points Possible" row, so Canvas fills that assignment and does not create a new one.
  * The assignment must be published before the export, or Canvas leaves it out of the export and the
    import offers to create a new assignment (a duplicate). To keep scores hidden from students, set the
    assignment's grade posting policy to Manual before importing.
  * Build the import from an export of the same course. Never change the export; write a new file.
  * A student number that matches nobody is reported and the exit code is 1. If nobody matches,
    no file is written.

Tested: one-student and three-student imports, preview and save; a changed score re-imported; a second
file holding one student changed only that student; a PDF attached by hand in SpeedGrader. Not tested:
a full class (about 100 students); attaching PDFs in bulk, which needs the Canvas API and an access token.

Standard library only. Runs from a command line, and inside GradeLoop's Sort and match and Return pages.
"""

import argparse
import csv
import os
import re
import sys

# What GradeLoop's pages show for this transformer. A transformer for another LMS gives the same keys.
GRADELOOP = {
    "lms": "Canvas",
    "classlist": {
        "input": "the Canvas gradebook export (in Canvas: Grades, Export, Export Entire Gradebook)",
    },
    "submissions": {
        "input": "the Canvas gradebook export (in Canvas: Grades, Export, Export Entire Gradebook)",
    },
    "grades": {
        "input": "a fresh Canvas gradebook export of this course, made after the exam's assignment was published",
        "options": [
            {"flag": "--assignment", "label": "The assignment's name in Canvas", "required": True},
            {"flag": "--course-url", "label": "The course's address, for the list of PDF links "
             "(for example https://canvas.example.edu/courses/12345)", "required": False},
        ],
        "pdfs": True,
        "next": [
            "In Canvas: Grades, Import, choose canvas_grades_import.csv. Check the preview: nothing changes until "
            "you press Save Changes. Students not fully graded are not in the file, so their Canvas grade is left as it is.",
            "Graded exams: canvas_pdf_manifest.csv lists each student's PDF and the SpeedGrader link where you "
            "attach it as a comment file.",
        ],
    },
}

IDENTITY_COLUMNS = ["Student", "ID", "SIS User ID", "SIS Login ID", "Section"]
DEFAULT_MATCH = ["SIS User ID", "SIS Login ID", "ID"]


def read_rows(path):
    with open(path, newline="", encoding="utf-8-sig") as f:
        return list(csv.reader(f))


def write_rows(path, rows):
    with open(path, "w", newline="", encoding="utf-8") as f:
        csv.writer(f).writerows(rows)


def need_columns(header, cols, what):
    for c in cols:
        if c not in header:
            raise SystemExit("%s has no %r column: is it a Canvas gradebook export?" % (what, c))


# ---- class list in

def classlist(export_path, out_path):
    rows = read_rows(export_path)
    if not rows:
        raise SystemExit("The Canvas export is empty.")
    header = [h.strip() for h in rows[0]]
    need_columns(header, ["Student", "SIS User ID", "Section"], "The Canvas export")
    i_name, i_sid, i_sec = header.index("Student"), header.index("SIS User ID"), header.index("Section")
    out, left_out = [["student_id", "name", "section"]], 0
    for r in rows[1:]:
        cell = lambda i: r[i].strip() if i < len(r) else ""
        if not cell(i_name) or not cell(i_sid) or cell(i_name) == "Points Possible":
            left_out += 1
            continue
        out.append([cell(i_sid), cell(i_name), cell(i_sec)])
    if len(out) == 1:
        raise SystemExit("No student in the Canvas export has a SIS User ID. Nothing written.")
    write_rows(out_path, out)
    print("Wrote %s: %d students; %d rows left out (no name or no SIS User ID, such as Points Possible "
          "and the Test Student)." % (out_path, len(out) - 1, left_out))
    return 0


# ---- an assignment's submissions in

# The student's own file name comes last and can hold anything, so only the first place in the name that fits is read.
SUBMISSION = re.compile(r"^.*?_(LATE_)?(\d+)_(\d+)_.", re.S)
ANONYMOUS = re.compile(r"^(LATE_)?anon_([A-Za-z0-9]+)_(\d+)_.", re.S)


def submissions(files_path, export_path, out_path):
    rows = read_rows(export_path)
    header = [h.strip() for h in rows[0]] if rows else []
    need_columns(header, ["Student", "ID", "SIS User ID"], "The Canvas export")
    i_name, i_id, i_sid = header.index("Student"), header.index("ID"), header.index("SIS User ID")
    sid_of = {}
    for r in rows[1:]:
        cell = lambda i: r[i].strip() if i < len(r) else ""
        if cell(i_id) and cell(i_name) != "Points Possible":
            sid_of[cell(i_id)] = cell(i_sid)
    files = read_rows(files_path)
    if not files or [h.strip() for h in files[0]] != ["file"]:
        raise SystemExit("The list of files needs one column, file.")
    out, known = [["file", "student_id", "late", "upload", "why"]], 0
    for r in files[1:]:
        name = r[0] if r else ""
        m, a = SUBMISSION.match(name), ANONYMOUS.match(name)
        if a and not (m and sid_of.get(m.group(2))):
            out.append([name, "", "late" if a.group(1) else "", a.group(3), "anonymous"])
        elif not m:
            out.append([name, "", "", "", "name"])
        else:
            sid = sid_of.get(m.group(2), "")
            known += bool(sid)
            out.append([name, sid, "late" if m.group(1) else "", m.group(3), "" if sid else "student"])
    write_rows(out_path, out)
    print("Wrote %s: %d files, %d of them from a student in the Canvas export." % (out_path, len(out) - 1, known))
    return 0


# ---- grades out

def find_assignment_column(header, assignment):
    """The assignment's column: the full header ("Demo Final (1751044)") or the name without the id."""
    exact = [i for i, h in enumerate(header) if h == assignment]
    if exact:
        return exact[0]
    prefix = [i for i, h in enumerate(header) if re.fullmatch(re.escape(assignment) + r" \(\d+\)", h)]
    if len(prefix) == 1:
        return prefix[0]
    if len(prefix) > 1:
        raise SystemExit("More than one assignment is called %r: %s" % (assignment, [header[i] for i in prefix]))
    others = [h for h in header[len(IDENTITY_COLUMNS):] if re.search(r"\(\d+\)$", h)]
    raise SystemExit("No assignment %r in the Canvas export. Is it published, and was the export made after "
                     "that? Assignments in the export: %s" % (assignment, "; ".join(others) or "none"))


def find_pdf(pdf_dir, student_id):
    """The first PDF whose name starts with the student number (GradeLoop names them <number>_<name>.pdf)."""
    for name in sorted(os.listdir(pdf_dir)):
        if name.lower().endswith(".pdf") and re.match(r"^%s(?!\d)" % re.escape(student_id), name):
            return name
    return ""


def grades(grades_path, export_path, assignment, out_path, match=None, pdf_dir=None, course_url=None,
           manifest_path="canvas_pdf_manifest.csv"):
    match = match or DEFAULT_MATCH
    template = read_rows(export_path)
    if len(template) < 3:
        raise SystemExit("The Canvas export has no student rows.")
    header = [h.strip() for h in template[0]]
    need_columns(header, IDENTITY_COLUMNS[:4] + match, "The Canvas export")
    points = next((r for r in template[1:] if r and r[0].strip() == "Points Possible"), None)
    if points is None:
        raise SystemExit("The Canvas export has no Points Possible row.")
    a_idx = find_assignment_column(header, assignment)
    match_idx = [header.index(m) for m in match]

    with open(grades_path, newline="", encoding="utf-8-sig") as f:
        g_rows = list(csv.DictReader(f))
    if not g_rows or "student_id" not in g_rows[0] or "total" not in g_rows[0]:
        raise SystemExit("grades.csv needs the columns student_id and total.")
    by_id, skipped = {}, {}
    for g in g_rows:
        sid, status = g["student_id"].strip(), (g.get("status") or "graded").strip()
        if sid in by_id:
            raise SystemExit("Student number %s is in grades.csv twice." % sid)
        if status != "graded" or g["total"].strip() == "":
            skipped[status] = skipped.get(status, 0) + 1
            continue
        by_id[sid] = g["total"].strip()
    if not by_id:
        # no student fully graded: say so, and how many answers are left, not that nobody matched the export (W4)
        answers = [c for c in g_rows[0] if c not in ("student_id", "name", "status", "total")]
        left = sum(1 for g in g_rows if (g.get("status") or "").strip() == "partial" for c in answers if not (g.get(c) or "").strip())
        raise SystemExit("No student is fully graded yet: %d %s still to grade. Nothing written."
                         % (left, "answer is" if left == 1 else "answers are"))

    keep = [header.index(c) for c in IDENTITY_COLUMNS if c in header] + [a_idx]
    out = [[header[i] for i in keep], [points[i] if i < len(points) else "" for i in keep]]
    used, matched = set(), []
    for row in template[1:]:
        if row is points:
            continue
        for i in match_idx:
            cell = row[i].strip() if i < len(row) else ""
            if cell and cell in by_id:
                used.add(cell)
                matched.append((row, cell, by_id[cell]))
                out.append([row[k] if k < len(row) else "" for k in keep[:-1]] + [by_id[cell]])
                break
    unmatched = [s for s in by_id if s not in used]
    if not matched:
        raise SystemExit("No graded student matched the Canvas export (%s). Nothing written." % ", ".join(match))
    write_rows(out_path, out)
    print("Wrote %s: assignment %r, %d scores." % (out_path, header[a_idx], len(matched)))
    if skipped:
        print("Left out, so their Canvas grade is not changed: %s." % ", ".join(
            "%d %s" % (n, s.replace("_", " ")) for s, n in sorted(skipped.items())))

    if course_url:
        m = re.search(r"\((\d+)\)\s*$", header[a_idx])
        if not m:
            raise SystemExit("Cannot read the assignment id from %r." % header[a_idx])
        id_idx, base, no_pdf = header.index("ID"), course_url.rstrip("/"), []
        rows = [["student", "canvas_id", "student_id", "score", "pdf", "speedgrader_url"]]
        for row, sid, score in matched:
            pdf = find_pdf(pdf_dir, sid) if pdf_dir else ""
            if pdf_dir and not pdf:
                no_pdf.append(sid)
            rows.append([row[0], row[id_idx], sid, score, pdf, "%s/gradebook/speed_grader?assignment_id=%s&student_id=%s"
                         % (base, m.group(1), row[id_idx])])
        write_rows(manifest_path, rows)
        print("Wrote %s: %d SpeedGrader links." % (manifest_path, len(rows) - 1))
        if no_pdf:
            print("WARNING: no PDF found for %d student(s): %s" % (len(no_pdf), ", ".join(no_pdf)))
    if unmatched:
        print("WARNING: %d graded student number(s) matched nobody in the Canvas export: %s"
              % (len(unmatched), ", ".join(unmatched)))
        return 1
    return 0


def main(argv=None):
    p = argparse.ArgumentParser(prog="canvas.py", description=__doc__.split("\n")[0])
    sub = p.add_subparsers(dest="command", required=True)
    c = sub.add_parser("classlist", help="Canvas gradebook export -> classlist.csv")
    c.add_argument("export")
    c.add_argument("-o", "--out", default="classlist.csv")
    g = sub.add_parser("grades", help="grades.csv + Canvas gradebook export -> Canvas import file")
    g.add_argument("grades")
    g.add_argument("export")
    g.add_argument("--assignment", required=True, help="assignment name, with or without its (id)")
    g.add_argument("-o", "--out", default="canvas_grades_import.csv")
    g.add_argument("--match", nargs="+", default=DEFAULT_MATCH, help="export ID columns to match, in order")
    g.add_argument("--pdf-dir", help="folder of the per-student PDFs")
    g.add_argument("--course-url", help="Canvas course address, for the PDF manifest")
    g.add_argument("--manifest", default="canvas_pdf_manifest.csv")
    s = sub.add_parser("submissions", help="file names of an assignment's download + Canvas gradebook export -> submissions.csv")
    s.add_argument("files")
    s.add_argument("export")
    s.add_argument("-o", "--out", default="submissions.csv")
    a = p.parse_args(argv)
    if a.command == "classlist":
        return classlist(a.export, a.out)
    if a.command == "submissions":
        return submissions(a.files, a.export, a.out)
    return grades(a.grades, a.export, a.assignment, a.out, a.match, a.pdf_dir, a.course_url, a.manifest)


if __name__ == "__main__":
    sys.exit(main())
