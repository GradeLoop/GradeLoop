# GradeLoop exam templates

Write the exam in LaTeX or Word, starting from one of these files, and give the **PDF** to GradeLoop Print. Both templates already pass GradeLoop's intake check. Keep the page setup and the answer boxes as they are, and write your own questions.

| File | Use |
|---|---|
| `GradeLoop_exam_template.tex` | LaTeX. Add an answer box with `\answerbox{8cm}`, and a question heading with `\question{1}{20}`. |
| `GradeLoop_exam_template.docx` | Word. An answer box is a one-cell table with a fixed row height: copy an existing box and change the height (Table Properties, Row, "Exactly"). |
| `GradeLoop_exam_template.pdf`, `..._word.pdf` | What each template produces; both pass the check. |

## The rules the check applies

| Rule | In plain words |
|---|---|
| C1 | Every page is 8.5 x 13 in. GradeLoop prints on Legal paper and adds a staple strip above. |
| C2 | Nothing in the top 50 mm or within 10 mm of the sides: GradeLoop puts the page's QR code (30 mm) and corner marks there. No headers, footers or page numbers. |
| C3 | Every answer area is a drawn box. Work outside the boxes is not graded. |
| C4 | Each box is at least 25 mm high and 50 mm wide. |
| C6 | Boxes do not overlap. |
| C8 | No front page of your own. GradeLoop adds the front page (name, student ID, booklet number). Do not ask for a name or ID anywhere on your pages. |

Two things follow from these rules:

- **The text just above a box becomes the box's name** (for example "1(b) Find the acceleration"). You confirm or change the names, and set the points, in GradeLoop Print.
- **A box with something drawn inside** (axes, or a circuit to complete) is graded by people only. An empty box can be graded by people or with help from an approved external AI provider (kind C; see the main README); you choose for each box.

## What GradeLoop adds

Each booklet holds, in order:

1. the front page (name, student ID, booklet number);
2. page 2: your instructions, the honor-code statement the student signs, and the points table, filled in after grading;
3. your exam pages;
4. your reference sheets, if any;
5. scratch pages, not graded: as many as needed to make the page count even, since booklets print double-sided.

The front page, page 2 and every exam page carry a QR code. Reference sheets and scratch pages carry none, so students may keep or remove those pages. You type the instructions in GradeLoop Print and may edit the statement there. Reference sheets go as PDFs in `source\formula`, any number of pages and any page size; GradeLoop shrinks each page to fit inside the free area.

## Making the PDF

- LaTeX: compile as usual (`pdflatex`).
- Word: File, Save As, PDF. Do not use "Print to PDF", which may change the page size.

Licence: MIT. Copyright © 2026 The Regents of the University of California, Davis campus.
