<p><img src="docs/logo.svg" alt="GradeLoop" width="64"></p>

# For assistant graders

**Grading an exam for an instructor with GradeLoop.**

This guide is all you need to know to grade with GradeLoop. You do not need GradeLoop's Help or `INSTALL.md`.

**What you get.** The instructor puts a zip file, the package, in a folder shared with you by name in the institution's secure storage (such as Box). The package holds the answers to the questions you grade, each a cut-out image from a student's exam, by booklet number, with no student names. The package also holds the approved rubric for each question: a list of items, each worth some points, that an answer earns or does not. If the instructor chose, the package also holds the AI's typed reading of each answer and the rubric items the AI suggests. The AI only suggests: you decide every score.

If the answers were not checked for names, a student may have written a name in an answer; the package says so when it opens.

This guide is also in every package, as `START_HERE.txt`.

**First, talk with your instructor** about how you will grade: what earns points, what to do with an answer you are unsure of, how to use the AI's suggestions if the package has them, and when the grades are due.

## Once: install GradeLoop

About 10 minutes, once. After that, starting GradeLoop is one double-click.

**You need:** a Windows, Mac or Linux computer (not a Chromebook, iPad or phone), Google Chrome or Microsoft Edge, and an internet connection the first time GradeLoop starts. **On Windows nothing needs to be installed:** GradeLoop uses Windows PowerShell, which every Windows 10 and 11 computer has. On a Mac or Linux computer, GradeLoop needs Python (part 2), which you may already have.

**Do not install Ollama.** GradeLoop's `INSTALL.md` asks the instructor to install Ollama, for a step only the instructor runs. You do not need Ollama.

**A window for commands (Mac and Linux only).** On a Mac, **Terminal** is a window where you paste a command and press Enter. You need Terminal only for the one-line checks below, and you can close Terminal afterwards. Nothing you paste there changes your files.

**Copy and paste, do not type.** Every command below is in a gray box. On GitHub, each box has a copy button at the right; elsewhere, select the whole line and copy the line (Command+C on a Mac, Ctrl+C on Linux). Paste the line into Terminal with Command+V (Mac) or Ctrl+Shift+V (Linux), then press Enter.

### 1. Get GradeLoop

1. Open `https://github.com/GradeLoop/GradeLoop` in your browser.
2. Press the green **Code** button, then **Download ZIP**. The file `GradeLoop-main.zip` arrives in your Downloads folder.
3. Unpack the ZIP into your Documents folder:
   - **Windows:** in File Explorer, open Downloads, right-click `GradeLoop-main.zip`, choose **Extract All...**, press **Browse...**, choose **Documents**, then press **Extract**.
   - **macOS:** in Finder, open Downloads and double-click `GradeLoop-main.zip` (Safari may already have done this for you). A folder `GradeLoop-main` appears; drag the folder into **Documents**.
   - **Linux:** in a terminal, copy and paste:

     ```
     unzip ~/Downloads/GradeLoop-main.zip -d ~
     ```
4. You now have a folder named `GradeLoop-main`. This is **the GradeLoop folder**. Keep everything in the GradeLoop folder together.
5. **Do not start GradeLoop from inside the ZIP file.** Windows lets you look inside a ZIP without unpacking the ZIP, but GradeLoop cannot run from there. Always use the unpacked folder in Documents.

### 2. Install Python (Mac and Linux only; Windows users skip to part 3)

On a Mac or Linux computer, GradeLoop needs Python 3.8 or later. Python only serves GradeLoop's pages to your own browser; Python does no other work, and nothing is sent anywhere.

**macOS**

1. **Check first.** Press Command and Space together, type `Terminal` and press Enter. A window opens. Copy and paste this line into the window, and press Enter:

   ```
   python3 --version
   ```

   - The window shows `Python 3.` followed by a number from 8 up: Python is installed. Go to part 3.
   - A box says the command "requires the command line developer tools": press **Install**, then **Agree**, and wait until the box says the software was installed (a few minutes). Then paste `python3 --version` again and press Enter; the window now shows the version. Go to part 3.
   - The window says "command not found": go on.
2. Open `https://www.python.org/downloads/` and press the yellow **Download Python 3** button.
3. In Downloads, double-click the file that arrived (the name ends in `.pkg`). Press **Continue** at each step, then **Install**, and type your Mac password when asked. On a Mac your campus manages, the password may be refused: ask your IT support to install Python 3.
4. In Terminal, paste `python3 --version` again and press Enter: the window now shows the version.

**Linux**

1. In a terminal, copy and paste this line and press Enter. Most Linux systems show a version: Python is installed.

   ```
   python3 --version
   ```

2. If not, install Python with your system's package manager. Debian or Ubuntu:

   ```
   sudo apt install python3
   ```

   Fedora:

   ```
   sudo dnf install python3
   ```

### 3. Start GradeLoop

**Windows**

1. Open the GradeLoop folder and double-click `start_GradeLoop.cmd` (File Explorer may show the file as `start_GradeLoop`, of type "Windows Command Script").
2. **The first time only,** a blue box may say "Windows protected your PC". Press **More info**, then **Run anyway**.
3. A window opens (Windows PowerShell). The first time, the window downloads the libraries GradeLoop's pages run on (about 40 MB, a minute or two). Then your browser opens GradeLoop's first screen.
4. **Leave that window open** while you grade; you may minimize the window. Closing the window stops GradeLoop.
5. If Windows asks whether to allow PowerShell on networks, press **Cancel**: GradeLoop talks only to your own computer.

**macOS**

1. Open the GradeLoop folder and double-click `start_GradeLoop.command`.
2. **The first time only,** macOS may say the file cannot be opened, or is from an unidentified developer. Press **Done** (or **Cancel**). Open **System Settings**, then **Privacy & Security**, scroll down to the message about `start_GradeLoop.command`, and press **Open Anyway**; type your Mac password, then press **Open**. On older macOS: right-click the file, choose **Open**, then **Open** again.
3. A Terminal window opens. The first time, the window downloads the libraries (about 40 MB, a minute or two). Then your browser opens GradeLoop's first screen.
4. **Leave the Terminal window open** while you grade. Closing the window stops GradeLoop.
5. If macOS asks whether Terminal may access files in your Documents folder, press **Allow**: GradeLoop's pages are in that folder.

**Linux**

In a terminal, copy and paste this line and press Enter; leave the terminal open while you grade:

```
cd ~/GradeLoop-main && sh start_GradeLoop.sh
```

## Grade

1. **Download the package** from the shared folder and **unzip the package** into a new, empty folder outside the GradeLoop folder, for example `Documents\My grading`.
2. **Open the grading page.** Start GradeLoop (part 3). In Google Chrome or Microsoft Edge, go to `http://127.0.0.1:8765/GradeLoop_grade.html`. Only those two browsers can read and write the folder. A bookmark saves this step next time.
3. **Choose the unzipped folder** when the page asks for one, and press **Allow** when the browser asks. Your name comes from the package and goes with every grade you give.
4. **Check out a question.** The page lists your questions; press **Check out** beside one.
5. **Grade each answer.** Each answer is shown in the student's own handwriting, with the rubric's items as numbered buttons below. Press an item the answer earns; press again to take the item off. The score is worked out from the items. Click an answer twice to see the answer full size.
   - **If the AI's suggestion is shown,** the items the AI suggests have an outline. Press **A** to accept them, or press items yourself.
   - **Keyboard, if you prefer:** keys **1** to **9** press items 1 to 9; **Enter** moves to the next answer; **←** and **→** move back and forward.
   - Every grade is saved as you go.
6. **Hand the question back:** when every answer has a score, press **Done: hand this question back**. Then check out the next question.
7. **Make your hand-back file:** when all your questions are done, press **Make my hand-back file**, below the list, and put that file in the shared folder the package came from. The file holds only your grades.

## Afterwards

Keep the package to yourself: never email the package or the hand-back file. Delete the downloaded package and the unzipped folder from your computer once the instructor has your hand-back file. If a rubric changes, the instructor puts a new package in your folder.

**Every time after:** double-click the starter (part 3, step 1), then open the grading page (Grade, step 2). Nothing is downloaded again.

**Removing GradeLoop:** delete the GradeLoop folder. On Windows nothing else was installed. On a Mac or Linux computer, Python may have been installed for GradeLoop; other programs may use Python, so Python can stay.

## If something goes wrong

| What you see | What to do |
|---|---|
| Mac or Linux: "GradeLoop needs Python 3.8 or later, and none was found" | Do part 2, then double-click the starter again |
| "The libraries could not be fetched" | Check the internet connection and start again; a campus network that blocks downloads may need IT support |
| The window opens and closes at once | Check that you started the unpacked copy, not the one inside the ZIP (part 1, step 5) |
| The browser says the site "can't be reached" | GradeLoop is not running: double-click the starter again |
| "Address already in use", or "Only one usage of each socket address" | GradeLoop is already running in another window: use that one, or close that window and start again |
| A page says the page cannot load files | GradeLoop was stopped while the page was open: start GradeLoop again and reload the page |
| Anything else | Ask the instructor who sent you the package |
