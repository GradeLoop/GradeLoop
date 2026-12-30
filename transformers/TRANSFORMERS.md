# GradeLoop transformers

GradeLoop knows nothing about any learning management system (LMS), the course site where students and grades live, such as Canvas, Moodle, Blackboard or Brightspace. It reads one generic class list and writes one generic grades file. A **transformer** is a small Python program that converts between those two files and one LMS.

GradeLoop ships one transformer, `canvas.py`, for Canvas. It is also the worked example: if your course uses another LMS, copy it, change the parts that differ, and add a line for it to `index.json`. Sharing what you write with the project is welcome.

## The two generic files

**The class list, `classlist\classlist.csv`** (GradeLoop reads it):

| Column | Required | What it holds |
|---|---|---|
| `student_id` | yes | The student number, the one students write and bubble on the exam's front page |
| `name` | yes | The student's name as the course lists it |
| `section` | no | The course, section and term, for example `ENG 17 001 FQ 2026`. When it is there, Sort and match checks it names this exam's course and term, so another course's list is caught |

A row with no `student_id` or no `name` is left out and counted. A number of the wrong length, or one listed twice, is set aside and reported.

**The grades, `return\grades.csv`** (GradeLoop's Return page writes it): one row for every student on the class list.

| Column | What it holds |
|---|---|
| `student_id`, `name` | As in the class list |
| `status` | `graded` (every question graded), `partial` (some questions not graded yet) or `no_exam` (no exam matched to this student) |
| one column per question, named as on the exam (`Q1`, `2(a)`, ...) | The score, or empty if not graded |
| `total` | The total, filled in only when `status` is `graded` |

The status is there so that no transformer ever has to guess what an empty cell means.

## How a transformer runs

A transformer is one `.py` file, standard library only. It runs in two places, unchanged:

- **Inside GradeLoop**, in the browser's own copy of Python (Pyodide), with nothing to install and nothing sent anywhere. Sort and match offers it when `classlist` holds an export but no `classlist.csv`. The Return page offers it once `grades.csv` is made. Both pages list the transformers in `index.json` and also take your own `.py` file.
- **From a command line**, with Python 3.8 or later, for writing and testing one.

It has two commands:

```
python <lms>.py classlist <lms_export.csv> -o classlist.csv
python <lms>.py grades grades.csv <lms_export.csv> [your options] [--pdf-dir <folder>]
```

`classlist` must write `classlist.csv`. `grades` writes whatever files your LMS imports into the current folder: inside GradeLoop, every file it writes lands in the exam's `return` folder. Print what you did; exit with 0 when all went well, and with a nonzero code (`raise SystemExit("message")` or `return 1`) when something needs the person's attention. GradeLoop shows the messages and marks the run red.

A transformer tells GradeLoop's pages what to show through one dictionary, `GRADELOOP`, at the top of the file:

```python
GRADELOOP = {
    "lms": "Canvas",                       # the name in the list
    "classlist": {"input": "what export to give it, and where to find it in the LMS"},
    "grades": {
        "input": "what export to give it",
        "options": [                       # text boxes on the Return page, passed as --flag value
            {"flag": "--assignment", "label": "The assignment's name in Canvas", "required": True},
        ],
        "pdfs": True,                      # GradeLoop passes --pdf-dir with the graded PDFs' file names
        "next": ["what the person does next, in the LMS, one line each"],
    },
}
```

With `"pdfs": True`, the folder passed with `--pdf-dir` holds the graded PDFs' names only (the files are empty): GradeLoop names each `<student_id>_<name>.pdf`. Use the names for a list of what to attach where.

## Rules every transformer should follow

1. **Match on identifiers, never on names.** Try the LMS's identifier columns in a stated order, and take the first one that holds the student number.
2. **Write only students whose `status` is `graded`.** Never write a student with an empty cell: in Canvas a blank cell in an import erases the grade already there (seen in the Canvas import preview, 11 December 2026), and other systems may do the same.
3. **Fill the LMS's own template.** Build the import from a fresh export of the same course, keep its identifiers and headers as they are, and never change the export: read it, write a new file.
4. **Report, do not guess.** A student number that matches nobody is printed and the exit code is nonzero. If nobody matches, write no file.
5. **Say what was tested.** The file's opening comment names the LMS, the date tested and exactly what was and was not tested.

## Canvas, step by step

**Class list in.** In Canvas, open Grades, then Export, then Export Entire Gradebook. Put the CSV in the assessment folder's `classlist` folder. Sort and match offers to make `classlist.csv` from it: press **Make the class list**. Canvas's SIS User ID becomes `student_id`. The Points Possible row and Canvas's Test Student (no SIS User ID) are left out.

**Grades out.**

1. **Publish the exam's assignment in Canvas first.** Canvas leaves unpublished assignments out of the gradebook export, and the import does not recognize them: it offers to create a new assignment, a duplicate.
2. **To keep scores hidden from students,** set the assignment's grade posting policy to Manual before importing: in the gradebook, open the column's menu, choose Grade Posting Policy, then Manually. Canvas then holds grade, grade-change and comment notifications until you post.
3. Export the gradebook again (Grades, Export, Export Entire Gradebook), so the export has the published assignment.
4. On GradeLoop's Return page, after **Make the returns**: choose Canvas, choose that fresh export, type the assignment's name and, for the list of PDF links, the course's address. Press **Make the file for your learning system**. You get `return\canvas_grades_import.csv` and `return\canvas_pdf_manifest.csv`.

   The same from a command line, in the assessment folder's `return` folder:

   `python canvas.py grades grades.csv <fresh export>.csv --assignment "Midterm 1" --course-url https://canvas.example.edu/courses/12345 --pdf-dir .`

5. In Canvas, open Grades, then Import, and choose `canvas_grades_import.csv`. Check the preview: nothing changes until you press Save Changes. Students not fully graded are not in the file, so their Canvas grade is left as it is. Large files can take a few minutes to appear.
6. To return the graded exams, open each link in `canvas_pdf_manifest.csv` (SpeedGrader, for that student) and attach the named PDF as a comment file. The comment goes to the student, and Canvas may email them, depending on their notification settings.

## What has been tested (Canvas, 11 December 2026, UC Davis sandbox courses)

1. An import file passes the Canvas preview and, once saved, the score appears in a fresh gradebook export.
2. A re-import with a changed score previews correctly (87.5 to 91).
3. A blank cell previews as erasing the grade, which is why only graded students are written.
4. A PDF attached through SpeedGrader shows under Assignment Comments.
5. Three students (two staff, one Test Student): all matched, scores saved. The staff matched on SIS User ID, the Test Student on Canvas ID because its SIS User ID is blank.
6. A second import holding one student changed that student and left the other two untouched.

## Not tested yet

1. A full class (about 100 students).
2. Whether Canvas matches an import whose assignment header has no id in parentheses. `canvas.py` always keeps the id, so this matters only to a transformer that writes its own header.
3. Attaching PDFs in bulk. That needs the Canvas API and an access token, so for now PDFs are attached by hand, or by an assistant working in the browser.
