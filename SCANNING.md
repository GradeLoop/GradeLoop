<p><img src="docs/logo.svg" alt="GradeLoop" width="64"></p>

# Scanning

**Scanning the exams.**

Any way of grading paper exams from scans, GradeLoop, Gradescope or any other, depends on the same step: turning a pile of handwritten booklets into files. That step is the slowest, and it is where most things go wrong, whatever software comes after it. Counting, cutting and scanning a class of 200 takes one person about two hours. With GradeLoop, what comes after is fast: Sort and match took 9 to 40 minutes of computer time and a few minutes of a person's time on our largest exams. This page says how to scan reliably and how long to plan for. It comes from scanning the Fall 2026 exams at UC Davis on a Ricoh fi-8170; the steps hold for any sheet-fed scanner.

## The scanner and GradeLoop are separate

GradeLoop does not drive the scanner, and the scanner knows nothing about GradeLoop. Any scanner and any scanning software will do. The only thing the two share is a folder:

- **The scanner** writes PDF files, one per stack, into a folder you choose.
- **GradeLoop's Sort and match** reads every PDF file in the assessment folder's `scans` folder, whatever the files are called and in whatever order they were scanned. It does not look in folders inside `scans`.

So agree on one place before the day. Either set the scanner's output folder to the assessment folder's `scans` folder, or let the scanner write to its own folder and move the files into `scans` when scanning is finished. Either way, nothing but this exam's scans goes into `scans`.

## Terms

| Term | Meaning |
|---|---|
| Booklet | One student's printed exam, stapled at the top |
| Strip | The top band of page 1 above the dashed line, which holds the staple. It is cut off before scanning |
| Stack | 10 booklets, kept together from counting to scanning in its own numbered envelope, cut open on two sides. After the staples are off, the loose sheets stay in the envelope. One stack is scanned into one PDF; why 10 is in [step 5](#5-scan-one-stack-of-10-per-file) |
| Feeder | The scanner's automatic document feeder (ADF), which pulls the sheets through. The glass strips that see the paper are inside it |
| Control blank | One unused spare booklet from the same print run, scanned first to check the scanner's settings and glass |

## How long it takes

![Hours for one person to count, cut and scan an exam on a scanner that captures both sides of each sheet in one pass, by number of exams and pages per exam](docs/scan_time.svg)

*Hours for one person to count, cut and scan one exam, **on a document scanner that captures both sides of each sheet in one pass** (two images per sheet, one feed; here a Ricoh fi-8170). Solid lines: the formula below, one line per page count. Dashed line: an office copier that turns each sheet over, for comparison. Dots: measured exams, numbered as in the table.*

For one person, from the start of counting to the last scanned file:

**minutes = 15 + 0.16 × exams + pages ÷ 50**

where pages = exams × pages per exam. Put another way: 15 minutes per session, about 10 seconds per exam for counting and cutting, and about 1.2 seconds per page for scanning. The feeder itself runs at 60 to 75 pages a minute on a clean run; jams and reloads bring the average down to about 50.

The formula is for a document scanner that reads both sides in one pass (see [The scanner you need](#the-scanner-you-need)). **Plan for up to a quarter more than the formula.** Measured sessions on it came out between the formula and 25 percent above it, and the difference was always jams or rescans:

| # | Exam | Exams × pages | Measured | Formula | What added time |
|---|---|---|---|---|---|
| 1 | December 2026 | 44 × 16 | 45 min | 36 min | |
| 2 | November 2026 | 128 × 16 to 20 | 81 min | 81 min | one jam |
| 3 | December 2026 | 190 × 12 | 114 min | 91 min | two stacks rescanned |
| 4 | December 2026 | 190 × 16 | about 113 min | 106 min | many jams; 14 minutes lost on the control blank |
| 5 | December 2026, two exams in one morning | 293 × 18 and 26 | about 200 min | 202 min (two sessions) | jams, one clump of sheets |
| 6 | October 2026, **office copier**, not the document scanner | 128 × 8 | 120 min | 56 min on the document scanner | the copier: 90 minutes of scanning; office guillotines, one booklet at a time, two people |

Counting with a QR reader took about 5 seconds a booklet (190 booklets in 17 minutes); why a reader and not a hand count is in [step 1](#1-count-with-a-qr-reader-staples-still-on). The rest of the per-exam time is cutting and moving stacks in and out of their envelopes.

**Then Sort and match,** on the instructor's computer:

| Exams × pages | Start to written | A person's time | Stops |
|---|---|---|---|
| 127 × 26 | 8 min 43 s | 1 min 53 s | 0 |
| 168 × 18 | 11 min 06 s | 1 min 16 s | 0 |
| 190 × 16 | 40 min 12 s | 6 min 47 s | 0 |

The Sort and match step's time depends on the computer and the size of the files more than on the class. Keep its tab in front and turn off the browser's power-saving mode for it while it runs. A person's time is the questions Sort and match asks: a booklet it could not name, an unused booklet to void.

## The scanner you need

**A sheet-fed document scanner that reads both sides of each sheet in one pass.** Every booklet is printed on both sides, so every sheet has two pages to capture. A document scanner such as the Ricoh fi-8170 has a camera above and below the paper and captures both sides as the sheet goes through once. Most office copiers that scan do not: they scan one side, turn the sheet over inside the feeder, and pull it through again. That halves the speed at best, and every extra pass of a loose, freshly cut sheet is another chance to jam or skew. We measured it. Our first exam went through the department's office copier (a Canon iR-ADV 4535): 1,024 pages took 90 minutes, about 11 pages a minute with loading and clearing. The document scanner averages about 50 pages a minute, jams included, more than four times faster. For 190 exams of 16 pages, that is about 5 hours 20 minutes at the copier against about 1 hour 50 minutes at the scanner, for the same counting and cutting; the dashed line in the chart. A copier will do for a quiz of a few pages; for exams, use a document scanner.

## The scanner setting that matters most

**300 dpi, 8-bit grayscale, plain PDF, double-sided.** Check it on the first scan, every time; scanner software is easy to leave on another setting.

- **Not black-and-white (1-bit).** In 1-bit mode every dot becomes fully black or fully white. Light pencil falls below the cut-off and breaks up or disappears, and nothing on screen shows that it was ever there. In a test with 24 synthetic pencil answers, a 1-bit scan lost 4 to 9 of them entirely; grayscale lost none. One of our quizzes was scanned in 1-bit, and the paper had gone back before anyone noticed.
- **Not a "compact" or "high compression" PDF.** Some scanners (for example Canon's "PDF (Compact)") store a low-resolution background with sharp outlines on top. It looks fine and reads badly.
- **Not color.** Color adds nothing for pencil and ink on white paper and makes the files three times larger.
- **White paper stays white.** If the scanner renders paper as light gray, turn on its background or white-level setting.
- **Double-feed detection on,** so the scanner stops when two sheets go through together.

Grayscale files are large: about 140 MB for a stack of 10 booklets of 18 pages, 3 GB for a class of 200. Plan the disk space.

To check a scan: most scanner software shows the setting for the page on screen (the Ricoh shows `8bits,300dpi` in the status bar). From a command line, `pdfimages -list scan.pdf` (Poppler) should show `gray 8` at 300 dpi on every page and no `stencil` or `ccitt` lines.

## Where the scans go

The scans show each student's name and ID on the front page, so they are student records.

- Save them to a folder on the instructor's computer: the assessment folder's `scans` folder, or the scanner's own folder and then `scans` (see [The scanner and GradeLoop are separate](#the-scanner-and-gradeloop-are-separate)). Not to a USB stick, email, Downloads, or a folder that syncs to the cloud (OneDrive, Dropbox, Google Drive, Box).
- Check where your scanner software saves copies. One of the Ricoh's ready-made "Black and White" jobs also saved a copy where any user of the computer could read it. Set up one job of your own for exams and never use the samples.
- Name the files after the exam. A scan saved under another exam's name was nearly used as the wrong exam.
- Keep the paper with you or locked away until it goes back to the instructor's box.

## Before the day

1. **One scanner job for exams,** used for nothing else: 300 dpi grayscale, duplex, PDF, double-feed detection on, one output folder, file names with the exam's name and a counter of at least four digits (`EXAM_0001.pdf`), never overwriting a file.
2. **Set the job for this exam:** the file name, and the counter back to 1. Both were found left over from the exam before.
3. **The output folder is empty.** Files left from an earlier exam end up in the wrong exam.
4. **Ask the instructor for the count in writing:** booklets handed in with work, booklets written elsewhere (students with accommodations), and unused spares. Counting at the scanner settles what is in hand; only the instructor knows what should be.
5. **Supplies:** the scanner maker's cleaning wipes or cleaner and a lint-free cloth (never water, alcohol, spray or compressed air unless the maker's guide says so), a soft brush, a marker, and one envelope for every 10 booklets, each cut open along two sides (a long side and a short side) so a stack slides in and out without catching.
6. **The cutter:** a professional heavy-duty guillotine paper cutter, the kind sold by its stack capacity (for example, 400 sheets). It must cut a stack of 10 booklets, or 5, clean and square.

## On the day

**Scan once every booklet is in hand,** including booklets written later by students with accommodations. One session, not two.

### 1. Count with a QR reader (staples still on)

**Getting the count wrong is the most expensive mistake of the day.** Every exam is a student's grade. If a booklet goes missing and nobody knows it until the grades are out, the first anyone hears of it is a student asking where their grade is. By then the paper has been cut, scanned and boxed, and there is no list to say whether the booklet ever came back. Hand counts are not good enough for this. Ours disagreed with each other, and with the scan:

- On one midterm, two hand counts of the same pile gave 172 and 169 written booklets. Recounting held up scanning for most of an hour, and after the scan 26 printed numbers were still unaccounted for.
- On another, the hand count said 126 written booklets and the scan held 128 exams. Two printed booklets were never traced.

A hand count gives a number. A QR reader gives **the list of booklet numbers**, and that answers the questions that matter: which booklets came back, which did not, and whether any booklet is there twice or belongs to another exam. With the reader on the next exam, every printed number was accounted for before scanning started, and the counting was faster: 190 booklets in 17 minutes.

1. **Read the QR code on each booklet's front page** into a file, booklet by booklet. A booklet read twice, or from another exam, shows at once. Put every 10 read into an envelope, in the order read, and write the stack number on it; the list says which booklets are in which envelope.
2. **Compare the list with the instructor's count.** If they differ, the list says exactly which booklet numbers are missing. Write them down and tell the instructor, then carry on with what is in hand. Do not search for missing booklets at the scanner.
3. **No reader?** Count into stacks of 10, laying each ten crosswise on the last, and count again, by a second person if there is one, until two counts agree. Expect to spend longer, and to know only how many came back, not which.

Unused spares are kept apart and not scanned, except one as the control blank.

### 2. Cut off the strips, one stack at a time

1. Take the stack out of its envelope, square it and cut along the dashed line on page 1. Use a professional heavy-duty guillotine paper cutter, the kind sold by its stack capacity (for example, 400 sheets), that cuts a stack of 10 booklets clean and square. If yours does not take 10 cleanly, cut two halves of 5. Every sheet is now loose.
2. Check that no staple or piece of a staple is left, and that nothing below the line was cut.
3. Keep the sheets in order and slide the stack back into its envelope.
4. Cut the control blank too. The strips go in confidential waste.

A staple fragment can scratch the glass and jam the feeder.

### 3. Clean the scanner glass

After cutting, because cutting sheds paper dust, and before the control blank. Dust on the glass makes a straight line down every page that follows. Follow the scanner maker's guide; on the Ricoh fi-8170 the scanner must be off and unplugged for 15 minutes first, because the inside gets hot. Clean again at the end of the day, **not between stacks**.

### 4. Set up the feeder and scan the control blank

1. Pull out every paper extension and stacker flap fully, the small front flap included. On our scanner, one flap left in caused jam after jam.
2. Scan the control blank on its own. Check the setting (300 dpi grayscale), that every page is there and readable, and that there is no straight line where nothing is written. If there is a line, scan the same blank again; if it is still there, clean the glass again.
3. Move the blank's file out of the output folder and set the counter back to 1, so it is not taken for a student's booklet.

GradeLoop does not need the blank. It is the cheapest way to catch a wrong setting or dirty glass before 3,000 pages go through. When it would not work for us on the day, the instructor decided to scan without it.

### 5. Scan, one stack of 10 per file

1. Take the next stack out of its envelope and split it into two halves of 5 booklets. **Brush the cut edge** to clear the dust, and fan the edges lightly.
2. **Align the bottom edge exactly.** The bottom of the page (the end away from the cut) goes into the feeder first. Hold each half upright and tap its bottom edge on the table, then its side, until every sheet is flush, with no sheet standing out even a millimeter. Check it with your fingertip before loading. A sheet that is out of line is fed late or at an angle: it skews, catches the next sheet, or jams.
3. Load the halves one after the other into the same file, touching the side guides to the paper. Five booklets a load worked for us with booklets of 12 to 20 pages.
4. Scan. While it scans, put the stack before it back into its envelope and onto the "scanned" pile, in order.
5. At the end of the stack, finish the file, write down its name, the stack and the page count, and start the next stack in a new file.

**Why 10 booklets per file.** The size of a file is a trade-off, and 10 is where it settled for us:

- **Jams will happen,** several times in a large exam. When one leaves you unsure what went through, the safe fix is to scan the stack again. With 10 booklets of 16 pages that is about 3 minutes; with 100 it is over half an hour, and a canceled file of 100 is a hundred booklets to scan again.
- **Finding a booklet.** When Sort and match says a page of a booklet is missing, or the instructor needs one booklet back, the list and the file name say which stack it is in. Ten booklets are found in seconds; a pile of 100 is a search, with every sheet loose once the staples are off.
- **Cutting and loading.** A stack of 10 is two cuts and two loads of 5, and it fits one envelope. An envelope cut open on two sides holds loose sheets in order better than a clip, takes the stack number on its face, and lets the stack slide out and back without catching a corner.
- **The cost** is more files and more labels: 20 files for a class of 200, each a few seconds to finish and label. Larger stacks save little time and make every jam and every search dearer. Smaller ones add files without saving much.

**GradeLoop does not care about order, which way up, or pages scanned twice.** Sort and match reads every page's QR code. A stack fed face up, a booklet split across two files, a page scanned twice: Sort and match sorts them out. So the person at the scanner **never judges whether a file is complete.** Write the page count down; do not compare it, stop for it, or rescan because of it.

**If it jams, or a sheet is not pulled in, or two sheets go through together:** do not cancel the file, which throws away everything in it.

1. Ease the stuck sheets out.
2. Take the sheets that did not go through, or, if in doubt, the whole half-stack, and **turn them over: rotate them 180 degrees around the long axis of the paper**, so the same bottom edge goes in first but the other face is down.
3. Align the bottom edge again, load, and continue into the same file.

Almost always the cause is a small ear on the paper: a corner bent or curled at the leading edge, often from cutting or handling, that the rollers cannot pull in. Turned over, the ear meets the rollers the other way, and the sheet feeds. Flatten the ear first if you can see it. Pages fed face up, or scanned twice, are fine: Sort and match sorts them by their QR codes.

**If you cannot tell what went through,** for example after a clump of sheets, scan that whole stack again at the end, as a file of its own. Sort and match keeps one copy of each page.

**If a line appears on the pages partway through,** write down the file and page and carry on. Clean the glass at the end of the day.

**The only rescan** is a page that was never captured. Sort and match names the booklet; rescan that booklet alone, as its own file.

### 6. Finish

1. Check the number of files: one per stack, plus any stack scanned again.
2. Move the files into the assessment folder's `scans` folder and empty the scanner's output folder. Clear any batches the scanner software has kept.
3. Stacks back in the box, in order, with your notes.
4. Scanner off and unplugged; clean the glass once it has cooled.

Then press **Continue** on the exam's board to open Sort and match; [HELP.md](HELP.md#sort-and-match) has the rest.

## Notes for the Ricoh fi-8170 with PaperStream Capture

- **Do not click a job's tile to select it.** One click starts a scan. To change a job, go to Configure Jobs and pick it there.
- **Never Cancel Batch on a student file.** It discards everything in the file. Use it only for the control blank.
- The status bar shows `8bits,300dpi` and the page count for the open file.
- Before opening the feeder after use, switch off, unplug and wait 15 minutes. The release tab is at the back of the top unit, not the gray tab at the front.

## What has gone wrong for us, and the fix

| What happened | The fix, now in the steps above |
|---|---|
| A whole quiz was scanned in black-and-white; faint pencil was lost and could not be recovered | Grayscale, checked on the control blank |
| Straight lines on every page after cutting | Clean the glass after cutting; brush each stack's cut edge |
| Hand counts disagreed with each other and with the scan; recounting held up scanning for most of an hour, and some booklets were never traced | Count with a QR reader, which lists every booklet number; compare with the instructor's written count; report the difference, do not search |
| A batch of about 100 booklets was canceled after a jam and every booklet in it had to be scanned again | Never cancel; continue into the same file. Stacks of 10 per file, so a stack scanned again costs little |
| Jam after jam | Every extension and stacker flap fully out; bottom edge aligned exactly before loading; after a jam, the sheets turned over (a bent corner is almost always the cause) |
| Stacks fed face up, duplicates after jams, and whole exams rescanned to put them right | Leave order, orientation and duplicates to Sort and match; rescan only a page never captured |
| A scanner preset saved a second copy of the scans where any user of the computer could read it | One exam job of your own; never the sample jobs |
| The last exam's files were still in the output folder, and the file counter carried on from the last exam | Empty the output folder and reset the counter before every exam |
