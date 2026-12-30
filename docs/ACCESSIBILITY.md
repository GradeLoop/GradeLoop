<p><img src="logo.svg" alt="GradeLoop" width="64"></p>

# Accessibility

GradeLoop aims to work fully with a keyboard alone and with a screen reader. Its target is WCAG 2.1, levels A and AA.

**What is checked before every release.** The axe-core tool (4.14.1) looks at all 13 pages with every hidden part shown, in light and in dark, and at a question being graded, the page with files held, and Return. A failure stops the release. The test is `tests/check_accessibility.js`.

**What the tool cannot see.** It finds only some of the problems a person would find, so a person goes through GradeLoop with a screen reader too.

**The pass with a screen reader, 29 December 2026.** André Knoesen went through GradeLoop 1.5.2 with NVDA 2026.3.3 and Chrome on Windows, using the demo exam and an assignment with no student work. Of ten checks, eight passed and two passed only in part.

| Check | Result |
|---|---|
| The first screen's controls have names | Passed |
| The line that says whether anything is being sent is read | Passed |
| An assessment opens, and its steps are read | Passed |
| Where am I? opens, is read and closes with the keyboard | Passed |
| A field that must be filled in is announced as such | **In part** |
| The keys on Grade | **In part** |
| The Grading status panel is read | Passed |
| Help: headings and tables | Passed |
| Help: the four pictures of the steps are described | Passed |
| Nothing is read twice or left out, apart from the points below | Passed |

**What passed only in part, and what to do until it is fixed:**

- **Fields that must be filled in, at the check-in.** A screen reader does not say that a field is required, and a Next button that is not ready says only "unavailable". If Next is unavailable, a field above it is still empty.
- **Enter on Grade, with a screen reader.** The page says that Enter goes to the next answer. With NVDA running, Enter on a rubric button presses that button instead, and can switch the item off again. Use the right arrow key to go to the next answer. Without a screen reader, Enter goes to the next answer and keeps the grade. The new score is read aloud after each change.

The pass was repeated on the Grade keys after a fix, on 30 December 2026: the new score is now read aloud, and Enter no longer changes a grade for keyboard and mouse users. With NVDA, it still can, as the bullet above says.

The required fields and Enter with a screen reader are to be fixed in the next release. This pass was made by one person who does not use a screen reader every day. If you do, we would like to hear what you find.

**Known limit.** Marking a figure on a scanned page needs a mouse or a touchpad.

**Handwriting stays a picture.** A student's handwritten or photographed answer is shown as an image, labelled with its number.

**To report a problem,** open an issue on GitHub and say which page and what happened. Please put no student information in it.
