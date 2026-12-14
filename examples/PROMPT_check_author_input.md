You are checking a file that another AI made from an exam, for GradeLoop, a system that prints exam booklets. Attached are two files: the instructor's exam (the original) and author_input.md (the file made from it). Do not trust author_input.md; check it against the exam.

Compare the two question by question, part by part. For each question, write one line: the question number and either "matches", or exactly what differs. Look for:

1. Wording: any word, number, symbol, subscript, sign or unit that is changed, added or missing. Mathematics written in LaTeX counts as matching when it shows the same thing as the exam.
2. Missing or extra text: a sentence, a choice, a part or a whole question left out, or something added that the exam does not have. Solutions, answer keys, page headers, page numbers, name lines and scratch pages are meant to be left out; do not report those.
3. Figures: every figure in the exam should be one line such as ![](figures/Q3.png), in the place where the figure appears. Report a figure that is missing, or in the wrong question or the wrong place.
4. Points: the points of each question or part, against what the exam states. If the exam gives no points, 1 per question or part is expected.
5. Multiple choice: the letters or circles and the order of the choices.
6. Instructions and honor statement: copied word for word.

Do not rewrite the file, do not correct the exam, and do not suggest improvements: report differences only. End with one line: "ALL MATCH", or the number of differences found.
