> **Internal: not for publication.** GradeLoop project working document.

# GradeLoop step pages: every required action and field

Made from `gl_steps.js` (`node tools/make_step_inventory.js`); `tests/check_step_pages.js` checks that this file matches the table there. Work order of 16 December 2026, 22:00 (phase 2b), item 1.

**Terms.** A *required action* is a button, field or tick the person must act on before the step can go on. *Red* (`need`): required and possible now. *Green* (`isdone`): done. *Grey*: not possible yet; pressed, it says in one line what comes first. *Prefilled*: for an exam made through the check-in, the field holds the check-in's answer and shows "From your check-in."; the person can still change it, and still presses every button.

## 1 Author and Print (`GradeLoop_print.html`)

| Step | Element | Kind | Red until done, then green | Prefilled from, or asked here because |
|---|---|---|---|---|
| Formatting your exam | `s0Add`: Add your exam files | action | yes (item 3) | `exam.file` (item 4) |
| Formatting your exam | `s0Box`: Box the figures | action | yes (item 3); grey until examPdf: "First add your exam as a PDF: GradeLoop cuts the figures out of it." | `exam.figures` (item 4) |
| Formatting your exam | `s0None`: My exam has no figures | action | yes (item 3) | `exam.figures` (item 4) |
| Formatting your exam | `s0Copy`: Copy the prompt | action | yes (item 3); grey until figuresDone: "First box the figures, or press My exam has no figures." | asked here, because the prompt carries this exam's figures, known only after the figures step |
| Formatting your exam | `aPasteText`: Your chat assistant's whole reply | field | yes (item 3) | asked here, because the chat assistant's reply exists only after the chat (design phase 2: what is still asked) |
| Formatting your exam | `aPasteSave`: Save it in the author folder and read it | action | yes (item 3); grey until pasted: "First paste your chat assistant's whole reply in the box above." | asked here, because the reply is pasted here |
| Marking the figures | `fsAll`: I went through every page of my exam, and every figure in it has a rectangle | field | yes (item 3) | asked here, because only you can see every figure in your exam |
| Marking the figures | `fsUse`: Use these figures | action | yes (item 3); grey until figsNoBlue, figsAny, figsMarked, figsTicked: "First mark every figure listed in red, and tick the box above." | asked here, because you box the figures here |
| Checking every question | `a_by`: Content checked by (your name) | field | yes (item 3) | `persona.name` (item 4) |
| Checking every question | `aGo`: Approve the content and continue | action | yes (item 3); grey until contentBy: "First type your name above." | asked here, because a sign-off: pressed by the person (design phase 2, rule 3) |
| Proof: the page check | `toConfirm`: Continue | action | yes (item 3) | asked here, because moves on once the exam pages pass the check |
| Proof: Confirm | `f_title`: Exam title, as printed | field | yes (item 3) | `exam.title` (item 4) |
| Proof: Confirm | `f_course`: Course | field | yes (item 3) | `exam.course` (item 4) |
| Proof: Confirm | `f_term`: Term | field | yes (item 3) | `exam.term` (item 4) |
| Proof: Confirm | `f_code`: Exam code | field | yes (item 3) | `exam.course and exam.title (derived, as Print 1.1 derives it)` (item 4) |
| Proof: Confirm | `f_n`: Booklets to print | field | yes (item 3) | `exam.printing.booklets` (item 4) |
| Proof: Confirm | `f_instr`: Instructions on page 2 | field | no: optional | asked here, because the check-in does not ask for the instructions to students; Print asks, as in 1.1 (ruling of 16 December, 05:48) |
| Proof: Confirm | `f_statement`: Statement on page 2, signed by the student | field | no: optional | `exam.page2.signed_statement` (item 4) |
| Proof: Confirm | `f_scratch`: Add a scratch page at the end | field | no: optional | `exam.page2.scratch_page` (item 4) |
| Proof: Confirm | `toProof`: Make the proof | action | yes (item 3); grey until fieldsReady: "First turn every field above green." | asked here, because moves on once every field is green |
| Checking questions for personal information | `qCopy`: Copy the prompt | action | yes (item 3); grey until checkOn: "Your check-in turned the question check off." | `privacy.check_questions` (item 4) |
| Checking questions for personal information | `qReply`: The chat assistant's whole reply | field | yes (item 3) | asked here, because the chat assistant's reply exists only after the chat |
| Checking questions for personal information | `qRead`: Read the reply | action | yes (item 3); grey until qPasted: "First paste the chat assistant's whole reply above." | asked here, because the reply is pasted here |
| Checking questions for personal information | `q_by`: Questions checked by (your name) | field | yes (item 3) | `persona.name` (item 4) |
| Checking questions for personal information | `qSign`: Sign off and save | action | yes (item 3); grey until qDecided, qBy: "First choose a decision for every flagged question, and type your name." | asked here, because a sign-off: pressed by the person |
| Checking questions for personal information | `qProof`: Continue | action | yes (item 3); grey until qGateOk: "First sign off the questions above." | asked here, because moves on, to Proof, once the questions are signed off (E11) |
| Proof | `f_by`: Print file approved by (your name) | field | yes (item 3) | `persona.name` (item 4) |
| Proof | `approve`: Approve and make the print file | action | yes (item 3); grey until fBy: "First type your name above." | asked here, because a sign-off: pressed by the person |
| Print file | `stepNext`: Continue: Exam day | action | yes (item 3) | asked here, because the next step on the exam's path |

## 2 Sort and match (`GradeLoop_scan_in.html`)

| Step | Element | Kind | Red until done, then green | Prefilled from, or asked here because |
|---|---|---|---|---|
| 1 Start | `start`: Start | action | yes (item 3); grey until inputsReady: "First put the class list in the classlist folder and the scanner's PDFs in the scans folder." | asked here, because the class list and the scans exist only after the exam |
| 1 Start | `lmsGo`: Make the class list | action | yes (item 3); grey until exportChosen: "First choose the export from your learning system." | asked here, because the export comes from your learning system |
| 3 Your calls | `voidAll`: Void all ticked | action | yes (item 3) | asked here, because which booklets are void is your call |
| 3 Your calls | `okCall` (one per exam): Confirm this student | action | yes (item 3); grey until studentPicked: "First type part of the student's name or number, and pick the student." | asked here, because which student wrote a booklet is known only from its front page |
| 3 Your calls | `confirmCalls`: Confirm these calls and write | action | yes (item 3) | asked here, because your calls are made here |
| 4 Done | `routeGL`: In GradeLoop | action | yes (item 3) | `grading.grade_in` (item 4) |
| 4 Done | `routeGS`: In Gradescope | action | yes (item 3) | `grading.grade_in` (item 4) |
| 4 Done | `mkGrading`: Make the grading folder | action | yes (item 3) | asked here, because made once the calls are written |
| 4 Done | `mkGS`: Make the Gradescope files | action | yes (item 3) | asked here, because made once the calls are written |
| 4 Done | `stepNext`: Continue: <next step> | action | yes (item 3); grey until routeMade: "First make the grading folder, or the Gradescope files." | asked here, because the next step on the exam's path |

## 2b Name kept exams (`GradeLoop_match.html`)

| Step | Element | Kind | Red until done, then green | Prefilled from, or asked here because |
|---|---|---|---|---|
| Name kept exams | `okKept` (one per exam): Confirm | action | yes (item 3); grey until studentPicked: "First type part of the student's name or number, and pick the student." | asked here, because the name is read from the front page here |
| Name kept exams | `stepNext`: Continue: <next step> | action | yes (item 3) | asked here, because the next step on the exam's path |

## 3 Check for names (`GradeLoop_names.html`)

| Step | Element | Kind | Red until done, then green | Prefilled from, or asked here because |
|---|---|---|---|---|
| Check for names | `gate`: Check for names before anything is sent | field | no: optional | `privacy.names_check` (item 4) |
| Check for names | `gateConfirm`: Confirm: Off, as your check-in says | action | yes (item 3) | `privacy.names_check` (item 4) |
| Check every answer | `goLocal`: Check every answer on this computer | action | yes (item 3); grey until solutionsOk, gateOn: "The check is switched off. Switch it On to check the answers." | asked here, because runs on this computer, on the answers |
| Check every answer | `stepNext`: Continue: <next step> | action | yes (item 3); grey until namesDone: "First check every answer, or switch the check off." | asked here, because the next step on the exam's path |

## 4 AI reader (`GradeLoop_reader.html`)

| Step | Element | Kind | Red until done, then green | Prefilled from, or asked here because |
|---|---|---|---|---|
| The online AI service | `prov`: Service | field | no: optional | `grading.ai.service` (item 4) |
| The online AI service | `region`: AWS region | field | no: optional | `grading.ai.region` (item 4) |
| The online AI service | `model`: Model ID | field | yes (item 3) | `grading.ai.model` (item 4) |
| The online AI service | `key`: API key | field | yes (item 3) | asked here, because the key is asked every session and never saved, by design |
| The questions | `qTick` (one per exam): The question's tick | action | yes (item 3) | asked here, because you choose the questions here |
| The questions | `goRead`: Read the handwriting (OCR) of the ticked questions | action | yes (item 3); grey until solutionsOk, keyIn, ticked: "First paste your API key above, and tick the questions." | asked here, because you choose the questions here |
| The questions | `goSuggest`: Suggest rubric items (AI grading) for the ticked questions | action | yes (item 3); grey until solutionsOk, keyIn, ticked: "First paste your API key above, and tick the questions." | `services.ai_grading` (item 4) |
| Confirm | `cOk`: I have read the prompt and what will be sent | field | yes (item 3) | asked here, because a confirmation: ticked by the person each time |
| Confirm | `send`: Send | action | yes (item 3); grey until solutionsOk, cOk, listReady: "First tick the box above." | asked here, because pressed by the person |
| The questions | `stepNext`: Continue: <next step> | action | yes (item 3) | asked here, because the next step on the exam's path |

## 5 Grade (`GradeLoop_grade.html`)

| Step | Element | Kind | Red until done, then green | Prefilled from, or asked here because |
|---|---|---|---|---|
| Open | `grader`: Your name | field | yes (item 3) | `persona.name` (item 4) |
| Rubrics and who grades what | `viewRead`: Other graders see the AI's typed reading | field | no: optional | `grading.graders_see` (item 4) |
| Rubrics and who grades what | `viewSugg`: Other graders see the AI's suggested rubric items | field | no: optional | `grading.graders_see` (item 4) |
| Rubrics for the whole exam | `exWho1`: Which chat assistant will you use? (solve) | field | yes (item 3) | `grading.solutions_by` (item 4) |
| Rubrics for the whole exam | `exWho2`: Which chat assistant will you use? (draft) | field | yes (item 3) | `grading.rubric_items_by` (item 4) |
| Rubrics and who grades what | `writeRubric` (one per exam): Write the rubric (one per question) | action | yes (item 3) | asked here, because each question's rubric is yours to approve |
| Rubrics and who grades what | `toGrade`: Go to grading | action | yes (item 3); grey until solutionsOk, rubricsReady: "First approve every question's rubric, with its final answer." | asked here, because moves on once every rubric is approved |
| The rubric | `rAns`: The final answer | field | yes (item 3) | asked here, because the final answer is written here, or solved with a chat assistant here |
| The rubric | `sWho`: Which chat assistant will you use? (solve) | field | yes (item 3) | `grading.solutions_by` (item 4) |
| The rubric | `sReply`: The chat's whole reply (solve) | field | yes (item 3) | asked here, because the chat assistant's reply exists only after the chat |
| The rubric | `sUse`: Use this solution | action | yes (item 3); grey until sPasted: "First paste the chat's whole reply above." | asked here, because the reply is pasted here |
| The rubric | `sChecked`: I have checked the worked solution | field | yes (item 3) | asked here, because a confirmation: ticked by the person |
| The rubric | `rMode`: How the score is counted | field | no: optional | `grading.scoring` (item 4) |
| The rubric | `dWho`: Which chat assistant will you use? (draft) | field | yes (item 3) | `grading.rubric_items_by` (item 4) |
| The rubric | `dReply`: The chat's whole reply (draft) | field | yes (item 3) | asked here, because the chat assistant's reply exists only after the chat |
| The rubric | `dUse`: Use this draft | action | yes (item 3); grey until dPasted: "First paste the chat's whole reply above." | asked here, because the reply is pasted here |
| The rubric | `rBy`: Approved by | field | yes (item 3) | `persona.name` (item 4) |
| The rubric | `rApprove`: Approve the rubric | action | yes (item 3); grey until rubricComplete: "First finish what the line above the button still needs." | asked here, because a sign-off: pressed by the person |
| Grading | `aiOn`: Show AI suggestions | field | no: optional | `services.ai_grading` (item 4) |
| Grading | `handBack`: Done: hand this question back | action | yes (item 3) | asked here, because pressed by the grader |
| Rubrics and who grades what | `stepNext`: Continue: <next step> | action | yes (item 3); grey until allGraded: "First grade every answer, or add every grader's hand-back file." | asked here, because the next step on the exam's path |

## 6 Return (`GradeLoop_return.html`)

| Step | Element | Kind | Red until done, then green | Prefilled from, or asked here because |
|---|---|---|---|---|
| Return | `make`: Make the returns | action | yes (item 3); grey until somethingGraded, returnsReady: "First finish what the list above still needs." | asked here, because made once answers are graded; with nothing graded, nothing is returned (ruling R1, 22:14) |
| To your learning system | `transformer`: Your learning system | field | no: optional | `persona.learning_system` (item 4) |
| To your learning system | `lmsGo`: Make the file for your learning system | action | yes (item 3); grey until exportChosen: "First choose the export from your learning system." | asked here, because the export comes from your learning system |
| To your learning system | `sentTick`: Done: the grades and the graded exams are with the students | field | yes (item 3) | asked here, because only you know when the students have them |

