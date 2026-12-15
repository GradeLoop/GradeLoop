<p><img src="docs/logo.svg" alt="GradeLoop" width="64"></p>

# GradeLoop Incident Procedure

**What to do if you find that personal information about a student was sent to an online AI service.**

You are responsible for the exam and for what GradeLoop sends on your behalf (see [PRINCIPLES.md](PRINCIPLES.md), principle 1). This page is written for you, the instructor. GradeLoop reports to you, and to no one else: it shows you what was sent, held back and signed off, and keeps that record on your computer. What you do next is your decision, guided by your institution.

**Personal information** here means anything that identifies a student or describes the student's private life: a name, a student ID, an email address, a phone number, a home address, or details of health, family or finances.

**What counts as an incident.** Only personal information that has actually been sent to an online AI service. A question that asks for personal information is not an incident, nor is a flagged question or an answer held back by Check for names: those are the safeguards working, and there is nothing to report. Writing or setting an exam is never reportable in itself. When GradeLoop flags a question, ask whether the question needs it. If it does not, change it. If it does, as a reflective question may, keep it and choose "never send its answers", so those answers are graded by people only.

## How personal information can reach an AI service

Two ways, each with its own safeguard in GradeLoop:

| How | Example | GradeLoop's safeguard |
|---|---|---|
| **The question asks for it.** | "Write your name and your lab partner's name", "Give your student ID", or a question about a student's family or health. | Before printing, the question check flags such questions, and you sign off on each one or change it ([HELP.md](HELP.md), "Checking the questions before printing"). |
| **A student writes it, on purpose or by accident.** | A student signs an answer, writes a student ID in an answer box, or names a roommate in a worked example. | Several layers, in the order an answer meets them; see below. |

**When a student writes it,** GradeLoop deals with it in layers, in the order an answer meets them:

1. **The name page never travels with the answer.** The front page, with the student's name and ID, stays on your computer. Each answer is cut out of its page and sent with no name, no ID and no booklet number.
2. **Check for names, before anything is sent.** A small AI model on your own computer reads every cut-out answer and holds back any that shows a name, a number shaped like a student ID, or an email address. Nothing leaves your computer in this step. The check is on unless you turn it off, and turning it off is recorded with the time ([HELP.md](HELP.md), "3 Check for names").
3. **You decide on each held answer.** You look at the handwriting, then clear it as a false alarm or keep it out. Until you decide, nothing about it is sent.
4. **You can look before sending.** The AI reader shows every answer about to be sent, and any one you click stays on your computer ([HELP.md](HELP.md), "4 AI reader").
5. **A second check after reading.** The online service is told to write [NAME], [ID] or [EMAIL] instead of copying one. GradeLoop then checks every typed reading on your computer for those marks, email addresses and ID-shaped numbers, and, if you ask, against your class list. A flagged answer goes no further: it is not sent again, to read or to suggest. This layer catches what layer 2 missed only after the answer has been read once, which is why layer 2 comes first.

No safeguard is perfect. A check can miss unusual wording or handwriting, and a question can be changed after sign-off without being checked again outside GradeLoop. This page is for when that happens.

## 1. Stop sending, at once

Close the AI reader page. Do not press Read or Suggest again for this exam. Closing the page also clears the API key from memory.

## 2. Keep the record

Delete nothing. Keep the exam folder as it is, including the `grading\ai` folder. Open your record of use ([HELP.md](HELP.md), "Your record of use"): it lists what GradeLoop sent, when, and to which service, and every sign-off you made. Note which answer or question held the personal information, by booklet number and question.

## 3. Report it, the same day

Tell your institution's privacy office, or its IT security office, the same day you find it, or sooner if your institution's policy requires. Bring your record of use. Say what was sent, when, to which service, and how you found it.

## 4. Follow your institution's direction

Your institution decides what happens next and how fast: whether students are told, and whether to ask the AI service to delete what it received. The terms of the AI service you chose say what that service keeps and for how long; your institution may need them.

## 5. Find the cause before sending again

- **A question asked for personal information.** Change the question, and run the question check again before printing ([HELP.md](HELP.md), "Checking the questions before printing").
- **A student wrote personal information that Check for names missed.** Report it to GradeLoop privately, as [SECURITY.md](SECURITY.md) describes. Attach the bug-report summary from your record of use, which holds no student data. Never send the answer itself.
- **Something else.** Report it the same way.

Send to the AI service again only when your institution agrees.

## What GradeLoop does, and does not do

GradeLoop reports to you: it keeps, on your computer, the record of what was sent and the sign-offs you made, so that you can see exactly what happened. GradeLoop does not contact your institution, the AI service or the GradeLoop maintainers. The steps on this page are yours to take.
