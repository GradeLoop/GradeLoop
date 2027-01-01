# Privacy

GradeLoop handles student work and student records. This page says what it does with them. Each statement can be checked: `VERIFYING.md` says how.

## Where student data stays

GradeLoop is a local app: it runs on the instructor's own computer and uses the browser as its screen. GradeLoop's pages come from a small local server on that computer (`127.0.0.1`, reachable from nothing else), not from the web. GradeLoop has no online server, no accounts and no sign-in.

Everything GradeLoop works on is kept as files in the assessment folder on that computer: the scans, the class list, the match of each booklet to its student, and the grades. GradeLoop keeps no student data of its own once it is closed, and keeps none in the browser's storage. The browser keeps only GradeLoop's own working values: settings, such as the chosen AI provider and model, the list of models last fetched, display settings, whether Where am I? is open or folded (`gl-where`), whether the grading status on Grade is open or folded (`gl-status`), whether How to grade has been shown (`gl-howto`), and the grader's name; the names of the folders opened in GradeLoop and the permission to open them, never their files; what was typed on Return for Canvas, such as the assignment name and course address; the "Done" ticks; and a random identifier for the browser tab. None is student data, and the API key is never kept.

The instructor moves files into and out of GradeLoop by hand, for example downloading a class list from Canvas or uploading grades and graded exams. GradeLoop never connects to Canvas, Box or any other campus system.

## What can leave the computer

Only one kind of student data, and only if the instructor uses AI help: **the answer to one question**, as an image, with no name, student ID or booklet number attached. For a handwritten homework or lab this is the writing area of each page of the answer, up to the number of pages the instructor set; when parts share a page, the whole writing area goes, with the other parts' work on it. For a typed answer, the typed text is sent as text. It is sent to the AI provider the instructor chooses. With it go the question as printed (when GradeLoop has the image of the question) and, when the instructor asks for a suggestion, the rubric, the instructor's answer and the reading of that same answer made earlier.

- **Checked first.** Before any answer is sent, a small AI model running on the same computer (through Ollama, at `127.0.0.1:11434`) looks for a name, student ID or email the student wrote inside the answer. Any answer where it finds one is held back for a person to decide. While the check is on, GradeLoop refuses to send an answer that has not been checked. The check is on by default; switching it off is the instructor's choice and is recorded. For a homework or a lab the check cannot be switched off (from 1.5), and each typed answer is also compared with the class list on the instructor's computer.
- **Never sent:** the front page or signature page, whole scans of an exam, names, student IDs, class lists, grades, any answer the instructor has marked "people only", and a photo the student kept although the GradeLoop Student Submission app could not read it (from 1.6.1).
- **Where it goes:** only to the AI provider the instructor chooses and sets up. Each GradeLoop page lists, in its Content-Security-Policy, the only addresses it may contact; the browser blocks every other address. Testing the connection and fetching the list of models also contact the AI provider, and carry no student data.
- **Also from the internet, never with student data:** the libraries GradeLoop's pages run on are downloaded at the first start and after an update, and each file is checked against its SHA-256 before use.

## What comes back, and where it goes

The AI provider returns a typed reading of the handwriting and, if the instructor asks for it, the rubric items the AI suggests the answer earns. These stay in the assessment folder. They never go to a student, to the gradebook or to Gradescope; assistant graders see them only as the instructor chooses. A person decides every score, and the record shows whether the AI's suggestion was accepted.

## Who decides

The instructor, for each exam: whether to use AI at all, for which questions and answer boxes, which AI provider, and whether the check for names runs. GradeLoop starts with every protection on.

## What GradeLoop collects about its users

Nothing. GradeLoop has no analytics, tracking or usage reporting, and its pages cannot contact any address other than those listed in their Content-Security-Policy.

## The AI provider

What happens to an answer once the answer reaches the AI provider is set by that AI provider's settings and terms, which the instructor's institution chooses and assesses. GradeLoop tells the instructor what each AI provider keeps (Amazon Bedrock keeps nothing only if the AWS account is set up for that; the Anthropic API, with GradeLoop, keeps what is sent for up to 30 days, and longer in some cases), and does not check those settings.

## Questions

Email aknoesen@ucdavis.edu. For security problems, see `SECURITY.md`.
