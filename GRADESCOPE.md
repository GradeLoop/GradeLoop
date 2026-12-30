# Gradescope

**Grading in Gradescope: good practice.**

GradeLoop can hand an exam to Gradescope instead of grading the exam itself: at the end of Sort and match, choose **In Gradescope**, then **Make the Gradescope files**. This page is for an instructor who already knows how to set up an exam in Gradescope and upload scans. The page lists the checks that catch the mistakes that are easy to make, before a student sees a wrong grade.

## What GradeLoop gives you

- **One PDF per student,** in the assessment folder's `gradescope` folder, named by exam number (for example `007.pdf`). Each PDF is a **cover page** followed by the booklet's pages, in order, as scanned. The cover prints the student's name, student ID and exam number in three boxes, so Gradescope can match each PDF to its student.
- **Every PDF has the same number of pages:** the cover plus the booklet's pages. A page missing from the scan is replaced by a page that says so, so the page count never changes.
- **A report,** in the assessment folder's `output\gradescope_build`: `report.txt` (how many files were written and checked), `standins.csv` (exams with a page missing from the scan) and `unsettled.csv` (exams not in the upload, and why).
- **The template for the Gradescope assignment,** `gradescope_template.pdf`, in the same `output\gradescope_build` folder: the same cover with its boxes empty, then the pages of booklet 001 before anyone wrote on them, each page cut exactly as the scanned pages are. Every page of the template lies where the same page lies in the students' files. The template holds no student data, so it can be kept.

Only matched exams are in `gradescope`. An exam whose student is not known, or a student not on the class list, is set aside for the instructor and listed in `unsettled.csv`.

The PDFs carry students' names and IDs: they are student records. Keep them in the assessment folder, and delete the `gradescope` folder once the upload is checked (step 6).

## The steps

**1. Read the report first.** Open `output\gradescope_build\report.txt`. The last line must say **ALL CHECKS PASSED**. Note the number of files written: every later check compares against that number. Look at `standins.csv` and `unsettled.csv`, so that no exam is forgotten.

**2. Count the files.** The number of PDFs in `gradescope` must equal the number of files written in the report.

**3. Create the assignment from the template.** In Gradescope, create the exam assignment and upload `output\gradescope_build\gradescope_template.pdf` as its template. Set the name and student ID regions on the cover's **Name** and **Student ID** boxes, never on the **Exam number** box. Put each question's region on its answer box; the template's pages are numbered one more than the printed booklet's, because the cover comes first. Check the outline before the first upload; do not change the outline once uploads have started.

**4. Upload, then count.** Upload the PDFs in Manage Scans, in batches (we use 32 files at a time). When the upload has been processed, Manage Submissions must show the same number of submissions as the report, every one assigned to a student. Fix any submission left unassigned, or assigned to the wrong student, before grading starts.

**5. Download and compare.** Download a few submissions back from Gradescope, chosen across the class (for example the first, the last, and one from `standins.csv`), and open each one beside the PDF in `gradescope` with the same exam number. The student, the page count and the order of the pages must be the same. This is the most direct check that what students will see is what was scanned.

**6. Then delete the upload folder.** Once steps 1 to 5 pass, delete the assessment folder's `gradescope` folder.

## If something does not match

- **A check failed in the report:** the exam numbers are in `unsettled.csv`. Do not upload until each one is understood.
- **Fewer submissions in Gradescope than files:** an upload batch did not finish. Upload the missing files again, by exam number.
- **A submission matched to the wrong student,** or not matched: check the name and ID regions (step 3), then assign the submission by hand in Gradescope, using the cover.
- **A student with no submission:** look for the student's exam in `unsettled.csv`; the exam may be one set aside for the instructor.

GradeLoop's part ends with the PDFs and the report. Everything uploaded to Gradescope is then under Gradescope's terms and the institution's agreement with Gradescope.
