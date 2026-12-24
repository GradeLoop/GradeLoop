# Test sets for Check for names

Step 3 of GradeLoop, **Check for names**, runs a small AI model on the instructor's own computer and holds back any answer that shows a name, a number shaped like a student ID, or an email address, before anything is sent to an AI provider. These test sets let anyone check how well it does, with GradeLoop's own check, on their own computer.

**Everything here is invented.** Every answer box was written by hand for testing, with made-up names, ID numbers and emails. There is no student data in this folder.

## What is here

| Folder | Answer boxes | Planted (must be held) | Not planted (must not be held) |
|---|---|---|---|
| `set1` | 68, from four test booklets of a final exam | 15: a name, a 9-digit ID or an email; three of the IDs written at an angle | 53: blank, or ordinary working |
| `set2` | 24 hard cases | 14: a name inside working, initials, a classmate's name, a name crossed out, up the margin, tiny and faint, a signature; an ID split over two lines, with dashes, upside down; an email with spaces | 10 traps: Maxwell's and Faraday's laws, the speed of light written out in full, a long numerical answer, a binary number, words that are also names, Greek letters, a date and constants |

Each folder has the answer boxes as PNG images (100 dpi, the size GradeLoop's check uses) and `truth.json`, which says what was planted in each box. For `set2`, `truth.json` also says what was written in each box and why.

`set2_sheet_to_write.pdf` is the sheet `set2` was written from. Print it, have someone else write it, scan it at 300 dpi, and you have a fresh set in another hand.

## Run it

You need Python 3.8 or later, and Ollama with the model GradeLoop uses:

```
ollama pull qwen2.5vl:7b
```

Then, from this folder:

```
python run_check.py
```

`run_check.py` reads the model's name and its instruction from `GradeLoop_names.html`, so it tests exactly the check GradeLoop ships, and holds an answer by the same rule as that page. Nothing leaves this computer: the images go to Ollama at 127.0.0.1, on this computer. It prints each box, then a table:

| Set | Planted answers held | Other answers held | Seconds an answer |
|---|---|---|---|

## Our results

Measured on 12 December 2026, and again on 13 December 2026 on the sets as published here, with the same model, instruction and rule, on a laptop with no graphics card; the same results both times:

| Set | Planted answers held | Other answers held |
|---|---|---|
| set1 | 15 of 15 | 0 of 53 |
| set2 | 14 of 14 | 0 of 10 traps |

Time: about 43 to 46 seconds an answer on a laptop with no graphics card, and under a second an answer on an NVIDIA workstation card with 32 GB (RTX PRO 4500 Blackwell). The output of the reruns of 13 December 2026, as printed, is in [results_2026-12-13.txt](results_2026-12-13.txt).

**What this shows, and what it does not.** The check finds names, IDs and emails written to be found, in one person's handwriting, including hard cases, and it is not fooled by the traps. Real students write differently, and no check of handwriting is perfect; that is why GradeLoop also checks every typed reading on your computer when it comes back, and why a person decides on every answer that is held. Different hands, and your own traps, make the best test: use the sheet.

**What the numbers mean.** Together, 29 of 29 planted answers were held and 0 of 63 others. With 29 planted and none missed, these sets rule out, with 95% confidence, a check that misses more than about 1 in 10 names, IDs or emails written like these; of the 63 others, 49 are empty boxes; with the 14 that hold writing and none held, one that wrongly holds more than about 1 in 5 written answers. They cannot show a finer figure than that, and they say nothing about handwriting unlike this. Time decides how the check is run: at about 44 seconds an answer on a laptop's processor, an exam of 100 booklets with 10 answers each takes about 12 hours, so an overnight run; on a workstation graphics card, about 15 minutes.
