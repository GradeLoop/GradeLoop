<p><img src="logo.svg" alt="GradeLoop" width="64"></p>

# Accessibility

GradeLoop aims to work fully with a keyboard alone and with a screen reader. Its target is WCAG 2.1, levels A and AA.

**What is checked before every release.** The axe-core tool (4.14.1) looks at all 13 pages with every hidden part shown, in light and in dark, and at a question being graded, the page with files held, and Return. A failure stops the release. The test is `tests/check_accessibility.js`.

**What the tool cannot see.** It finds only some of the problems a person would find. A pass by a person, with a keyboard alone and with a screen reader, is recorded here once it is done.

**Known limit.** Marking a figure on a scanned page needs a mouse or a touchpad.

**Handwriting stays a picture.** A student's handwritten or photographed answer is shown as an image, labelled with its number.

**To report a problem,** open an issue on GitHub and say which page and what happened. Please put no student information in it.
