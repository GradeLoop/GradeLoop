# Privacy

GradeLoop handles student work and student records. This page says what it does with them. Each statement can be checked: `VERIFYING.md` says how.

## Where student data stays

GradeLoop is a local app: it runs on the instructor's own computer and uses the browser as its screen. It has no server on the internet, no accounts and no sign-in.

Everything GradeLoop works on is kept as files in the exam folder on that computer: the scans, the class list, the match of each booklet to its student, and the grades. GradeLoop keeps no student data of its own once it is closed, and keeps none in the browser's storage. The browser keeps only GradeLoop's own working values: settings, such as the chosen AI service and model, the list of models last fetched, display settings and the grader's name; the names of the folders opened in GradeLoop and the permission to open them, never their files; what was typed on Return for Canvas, such as the assignment name and course address; the "Done" ticks; and a random identifier for the browser tab. None is student data, and the API key is never kept.

The instructor moves files into and out of GradeLoop by hand, for example downloading a class list from Canvas or uploading grades and graded exams. GradeLoop never connects to Canvas, Box or any other campus system.

## What can leave the computer

Only one kind of student data, and only if the instructor uses AI help: **a cut-out image of one answer**, with no name, student ID or booklet number attached, sent to the AI service the instructor chooses. With it go the question as printed and, when the instructor asks for a suggestion, the rubric, the instructor's answer and the reading of that same answer made earlier.

- **Checked first.** Before any answer is sent, a small AI model running on the same computer looks for a name, student ID or email the student wrote inside the answer. Any answer where it finds one is held back for a person to decide. While the check is on, GradeLoop refuses to send an answer that has not been checked. The check is on by default; switching it off is the instructor's choice and is recorded.
- **Never sent:** scans of whole pages, names, student IDs, class lists, grades, and any answer the instructor has marked "people only".
- **Where it goes:** only to the AI service the instructor chooses and sets up. Each GradeLoop page lists, in its Content-Security-Policy, the only addresses it may contact; the browser blocks every other address. Testing the connection and fetching the service's list of models also contact that service, and carry no student data.

## What comes back, and where it goes

The AI service returns a reading of the handwriting and, if the instructor asks for it, a suggested category or score. These stay in the exam folder. They never go to a student, to the gradebook or to Gradescope. A person decides every score, and the record shows whether the AI's suggestion was accepted.

## Who decides

The instructor, for each exam: whether to use AI at all, for which questions and answer boxes, which AI service, and whether the check for names runs. GradeLoop starts with every protection on.

## What GradeLoop collects about its users

Nothing. GradeLoop has no analytics, tracking or usage reporting, and its pages cannot contact any address other than those listed in their Content-Security-Policy.

## The AI service

What happens to an answer once it reaches the AI service is governed by that service's own settings and terms, which the instructor's institution chooses and assesses. GradeLoop does not control them. It can refuse a service that does not meet the setting the instructor chose: when the exam's check-in turns on the protection that the AI service keeps nothing, and the exam holds student work, GradeLoop refuses Anthropic's API, and sends to Amazon Bedrock only after the instructor confirms that its setup keeps nothing.

## Questions

Email aknoesen@ucdavis.edu. For security problems, see `SECURITY.md`.
