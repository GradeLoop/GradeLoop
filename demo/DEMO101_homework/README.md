# Try GradeLoop on a demo homework

This folder lets you run the whole route of a homework assignment, with no learning system, no students and no network: publish it, answer it as two students in the GradeLoop Student Submission app, take the files in, check them for names, grade, and return. Everything in it is invented: the homework, the six students and their numbers. **Put no real name, number or photograph of a person into it.** The steps in brackets, such as (B9), are those of the check guide.

## What is here

| Item | What it is |
|---|---|
| `prepared` | Demo Homework 1: questions, solutions, rubric and one drawn figure, in GradeLoop's standard format |
| `classlist` | A stand-in for the gradebook export of a learning system such as Canvas: six invented students and an empty column for this homework |
| `pictures` | Three drawings made by a program, to hand in as pictures. Pictures of your own work too, as JPG or PNG |
| `handed_in` | Six empty folders, `student1` to `student6`, for the files you make |
| `another_assignment.bsz` | A file made in the GradeLoop Student Submission app for another invented assignment |

The homework has four parts, 10 points each: 1(a) typed; 1(b) typed, at least 30 words; 2(a) typed and up to 2 pictures; 2(b) one picture.

## Before you start

1. Install and start GradeLoop as [INSTALL.md](../../INSTALL.md) describes. Check for names also needs Ollama and its model; the rest runs without them.
2. Copy this folder to your Documents, so that it stays as it is. On Windows, in PowerShell, from the GradeLoop folder:

   ```powershell
   Copy-Item .\demo\DEMO101_homework "$env:USERPROFILE\Documents\DEMO101_homework" -Recurse
   New-Item -ItemType Directory -Force "$env:USERPROFILE\Documents\GradeLoop demo" | Out-Null
   ```

   On macOS or Linux, in Terminal, from the GradeLoop folder:

   ```sh
   cp -R demo/DEMO101_homework ~/Documents/DEMO101_homework
   mkdir -p ~/Documents/"GradeLoop demo"
   ```

   Below, **the copy** is `Documents\DEMO101_homework`. GradeLoop writes in `Documents\GradeLoop demo`.
3. Open the GradeLoop Student Submission app in its own tab, `https://gradeloop.github.io/GradeLoop-Student-Submission/`, and leave the tab open. You can now switch the network off, and leave it off to the end.

## 1. Set up the homework and publish it (B9)

1. On GradeLoop's first screen press **Yes: open it** and choose `Documents\GradeLoop demo`. Press **Check in an assessment**.
2. At **What is it?** choose **Homework**. **Untick AI help with solutions and rubrics**: this homework comes with both. Leave **with AI suggestions**, under **Grade**, ticked. You need no key and nothing is sent, but with it off no answer is meant for the AI, and Check for names has nothing to check.
3. Fill in **About you**; an invented name will do. Leave **Student privacy** as it is.
4. On **Your assignment** press **Choose your prepared folder** and choose the copy's `prepared`. The folder is chosen here, once. At **Who solved the solutions?** and at **Who drafted the rubric?** choose **I did**. GradeLoop reads the course, the term and the title from the folder: `DEMO 101`, `Winter 2027`, `Demo Homework 1`. Leave **Due date in Canvas** empty. Press **Register the assignment**. The new folder is `DEMO101_DemoHomework1_WQ2027`: **the assignment folder**.
5. On **Grading** choose either AI provider. Then **Review and sign**, **I agree**, **Sign and show my board**.
6. Copy the file `Grades-DEMO_101_HW1_SYNTHETIC.csv` from the copy's `classlist` into the assignment folder's `classlist`.
7. Press **Continue: Bring in your assignment**. GradeLoop checks the folder you chose at the check-in; you do not choose it again. There is nothing to correct: press **Continue**. Look at the four parts and press **These are right: continue**. The next screen shows who solved and who drafted, as you said at Check-in: press **Approve the solutions and rubrics**.
8. Press **Continue: Who grades**. Press **Me** for each of the four questions, then **Save who grades**. Press **Continue: Your assignment's zip**, **Save your assignment's zip**, then **Continue: Publish**.
9. Publish opens and says when the questions were checked. GradeLoop did that when you brought the assignment in: no question may ask a student for a name, partner, student ID, email, phone number, address or date of birth. A homework cannot skip this.
10. Press **Publish the student file**. It is `publish\DEMO101_Demo_Homework_1_OPEN_IN_APP.json` in the assignment folder.
11. **Look inside it.** Open it in Notepad or another text editor and search for `transconductance`, `microfarad`, `exponential` and `-200`. Each is in the solutions or the rubric. None is in the student file.

## 2. Be two students, in the app (B10)

**Student 1.** In the app, open the student file. Answer every part, with mathematics such as `$A_v = -g_m R_C$` in 1(a), at least 30 words in 1(b), `picture_1_circuit.jpg` in 2(a) and `picture_2_current.jpg` in 2(b). Confirm that there is no personal information, and download. Move the one file, ending in `.bsz`, into the copy's `handed_in\student1`.

**Student 2.** Make a copy of the student file under another name, for example `student2.json`, and open that copy in the same tab: the app may do nothing when the same file is chosen twice. If it asks, press **Replace my answers**. The answers are empty. Answer again, and in 1(b) include the words **My name is Pat Example99**. Confirm and download as before; the name is there to test GradeLoop's own check. Move the file into `handed_in\student2`.

Pictures from an iPhone (HEIC) open in the app too, with the network off. In the browser's network list, the app's only requests are to `gradeloop.github.io` for its own files. With the network off they fail, and the app goes on.

## 3. Three files that are not as they should be (B11, B12)

A `.bsz` file is a zip archive. On Windows, right-click it and open it with 7-Zip (**Open archive**).

- **Student 3, a changed picture.** Copy student 1's file into `handed_in\student3`. Copy `pictures\picture_3_put_in_place.jpg` and give the copy exactly the name of one picture in the archive, such as `q02_image_1.jpg`. Drag it into the 7-Zip window, and say yes to replacing.
- **Student 4, a name added.** Copy student 1's file into `handed_in\student4`. In 7-Zip, select the one entry ending in `.json` and press F4 to edit it. After the first `{` add the line `"student_name": "Jordan Sample99",`. Save, close the editor, and say yes to updating the archive.
- **Student 5, another assignment.** Copy `another_assignment.bsz` into `handed_in\student5`.

Student 6 hands in nothing. On macOS or Linux, change an entry with `unzip` and `zip`: `zip file.bsz q02_image_1.jpg` replaces that one picture.

## 4. Make the download

A learning system gives an instructor one zip with every student's file in it. This script makes such a zip from your files. It changes no file and connects to nothing. On Windows, from the GradeLoop folder:

```powershell
py tools\make_demo_download.py "$env:USERPROFILE\Documents\DEMO101_homework"
```

On macOS or Linux: `python3 tools/make_demo_download.py ~/Documents/DEMO101_homework`

It prints a line for each student and writes `demo_submissions.zip` in the copy: 5 files.

## 5. Take in student files (B11, B12)

Press **Continue: Take in student files**, on the Publish page or on the board. The first time, press **Make the class list**: it is made from the gradebook export. Then choose `demo_submissions.zip`. What you should see:

| Student | What happens |
|---|---|
| 1, 2 | Taken in |
| 3 | Held for you: part of the file changed after the app made it |
| 4 | Taken in. `student_name` is under **Left out of the answers: names, numbers and parts GradeLoop could not place**: press that line to open it |
| 5 | Held for you: the file is for a different assignment |
| 6 | Under **Students with no file**: press that line to open it |

That is **3 taken in, 2 held for you, 1 student with no file.** Leave the two held files as they are.

**Student 4's file comes in, and that is as designed.** The added `student_name` is not one of the answers, so no answer's fingerprint changes. GradeLoop leaves the added name out and writes down that it did, here and in `identity\submissions.json`, by its key and never its value. A change to a typed answer itself would be held, as student 3's changed picture is.

**Look at the answers.** In the assignment folder, `grading\bodies` has one PDF for each student taken in, named by a number. None has a name page, a student's name or number, or Jordan Sample99. One has the words student 2 typed, Pat Example99: that is for the next step.

## 6. Check for names (B13)

Open **Check for names** and press **Go ahead without looking**. The model on your computer reads the nine typed answers; the pictures are graded by people only, so they are not checked and never sent. On a laptop with no graphics card it takes some minutes.

Student 2's 1(b) should be under **Answers held back**. You see its number, not whose it is. Press **Keep it out**. A model can also hold back an answer that has no name; clear such an answer after looking.

## 7. Grade and return (B14)

1. AI assistance needs the network and a key, so this run leaves it out: press **Go straight to Grade (no AI)**. Press **Go to grading**, and grade the four parts. Hand each part back when it is done. The answer kept out is there too: you grade it yourself.
2. When all four parts are handed back, press **Continue: Return**. Press **Make the returns**: three graded assignments, in the assignment folder's `return`.
3. Under **To your learning system**, press **Choose the export…** and choose the same `Grades-DEMO_101_HW1_SYNTHETIC.csv`. Type `Demo Homework 1` as the assignment's name and press **Make the file for your learning system**. `return\canvas_grades_import.csv` has the grades of students 1, 2 and 4 and of nobody else. Nothing is sent: importing is a step you would take in the learning system yourself.

## Starting again

Delete `Documents\DEMO101_homework` and `Documents\GradeLoop demo`, and begin with a new copy.

`tests/check_demo_homework.js` makes this same run by itself, with files it makes in place of the app's and a stand-in for the model.
