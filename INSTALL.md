<p><img src="docs/logo.svg" alt="GradeLoop" width="64"></p>

# Installation

**Installing GradeLoop on your computer.**

**Grading for an instructor?** You need only `ASSISTANT_GRADERS.md`, which also comes inside your package as `START_HERE.txt`.

About 10 minutes, once. Do the three parts in order. After that, starting GradeLoop is one double-click.

**You need:** a Windows, Mac or Linux computer (not a Chromebook, iPad or phone), Google Chrome or Microsoft Edge, and an internet connection the first time GradeLoop starts. **On Windows nothing needs to be installed:** GradeLoop uses Windows PowerShell, which every Windows 10 and 11 computer has. On a Mac or Linux computer, GradeLoop needs Python (part 2), which you may already have.

**A window for commands (Mac and Linux only).** On a Mac, **Terminal** is a window where you paste a command and press Enter. You need it only for the one-line checks below, and you can close it afterwards. Nothing you paste there changes your files.

**Copy and paste, do not type.** Every command below is in a gray box. On GitHub, each box has a copy button at its right; elsewhere, select the whole line and copy it (Command+C on a Mac, Ctrl+C on Linux). Paste it into Terminal with Command+V (Mac) or Ctrl+Shift+V (Linux), then press Enter.

**A folder's address, the same way.** In File Explorer (Windows), click in the bar at the top that shows the folder's name: it turns into the full address, for example `C:\Users\you\Documents\GradeLoop-main`. Press Ctrl+C to copy it. In Finder (macOS), right-click the folder while holding Option and choose **Copy as Pathname**.

## 1. Get GradeLoop

1. Open `https://github.com/GradeLoop/GradeLoop` in your browser.
2. Press the green **Code** button, then **Download ZIP**. The file `GradeLoop-main.zip` arrives in your Downloads folder.
3. Unpack it into your Documents folder:
   - **Windows:** in File Explorer, open Downloads, right-click `GradeLoop-main.zip`, choose **Extract All...**, press **Browse...**, choose **Documents**, then press **Extract**.
   - **macOS:** in Finder, open Downloads and double-click `GradeLoop-main.zip` (Safari may already have done this for you). A folder `GradeLoop-main` appears; drag it into **Documents**.
   - **Linux:** unpack it into your home folder; in a terminal, copy and paste:

     ```
     unzip ~/Downloads/GradeLoop-main.zip -d ~
     ```
4. You now have a folder named `GradeLoop-main`. This is **the GradeLoop folder**. Keep everything in it together; do not move files out of it.
5. **Do not start GradeLoop from inside the ZIP file.** Windows lets you look inside a ZIP without unpacking it, but GradeLoop cannot run from there. Always use the unpacked folder in Documents.
6. **Keep your assessment folders outside the GradeLoop folder** (for example in `Documents\GradeLoop exams`). Then a newer GradeLoop can replace the old one without touching any exam.

## 2. Install Python (Mac and Linux only; Windows users skip to part 3)

On a Mac or Linux computer, GradeLoop needs Python 3.8 or later. Python only serves GradeLoop's pages to your own browser; it does no other work, and nothing is sent anywhere.

### macOS

1. **Check first.** Press Command and Space together, type `Terminal` and press Enter. A window opens. Copy and paste this line into it, and press Enter:

   ```
   python3 --version
   ```

   - It shows `Python 3.` followed by a number from 8 up: Python is installed. Go to part 3.
   - A box says the command "requires the command line developer tools": press **Install**, then **Agree**, and wait until it says the software was installed (a few minutes). Then paste `python3 --version` again and press Enter; it now shows the version. Go to part 3.
   - It says "command not found": go on.
2. Open `https://www.python.org/downloads/` and press the yellow **Download Python 3** button.
3. In Downloads, double-click the file that arrived (its name ends in `.pkg`). Press **Continue** at each step, then **Install**, and type your Mac password when asked. On a Mac your campus manages, the password may be refused: ask your IT support to install Python 3.
4. In Terminal, paste `python3 --version` again and press Enter: it now shows the version.

### Linux

1. In a terminal, copy and paste this line and press Enter. Most Linux systems show a version: Python is installed.

   ```
   python3 --version
   ```

2. If not, install it with your system's package manager. Debian or Ubuntu:

   ```
   sudo apt install python3
   ```

   Fedora:

   ```
   sudo dnf install python3
   ```

## 3. Start GradeLoop

### Windows

1. Open the GradeLoop folder and double-click `start_GradeLoop.cmd` (File Explorer may show it as `start_GradeLoop`, of type "Windows Command Script"). Nothing needs to be installed first.
2. **The first time only,** a blue box may say "Windows protected your PC". Press **More info**, then **Run anyway**.
3. A window opens (Windows PowerShell). The first time, it downloads the libraries GradeLoop's pages run on (about 40 MB, a minute or two). Then your browser opens GradeLoop's first screen, the door.
4. **Leave that window open** while you use GradeLoop; you may minimize it. Closing it stops GradeLoop.
5. If Windows asks whether to allow PowerShell on networks, press **Cancel**: GradeLoop talks only to your own computer and needs no network access.

### macOS

1. Open the GradeLoop folder and double-click `start_GradeLoop.command`.
2. **The first time only,** macOS may say it cannot open the file, or that it is from an unidentified developer. Press **Done** (or **Cancel**). Open **System Settings**, then **Privacy & Security**, scroll down to the message about `start_GradeLoop.command`, and press **Open Anyway**; type your Mac password, then press **Open**. On older macOS: right-click the file, choose **Open**, then **Open** again.
3. A Terminal window opens. The first time, it downloads the libraries (about 40 MB, a minute or two). Then your browser opens GradeLoop's first screen, the door.
4. **Leave the Terminal window open** while you use GradeLoop. Closing it stops GradeLoop.
5. If macOS asks whether Terminal may access files in your Documents folder, press **Allow**: GradeLoop's pages are in that folder.

### Linux

In a terminal, copy and paste this line and press Enter; leave the terminal open while you use GradeLoop:

```
cd ~/GradeLoop-main && sh start_GradeLoop.sh
```

### The browser

The door, GradeLoop's first screen, is at `http://127.0.0.1:8765/`. If it opened in Firefox or Safari, copy that address and paste it into the address bar of Chrome or Edge: only those two can read and write your assessment folders. A bookmark in Chrome or Edge saves this step next time.

## 4. For AI assistance: the check for names on this computer

Check for names, a step of its own after Sort and match, checks every answer for a name, ID number or email with a small AI model that runs on your own computer, so nothing leaves it ([HELP.md](HELP.md), *Check for names*). It is required before AI assistance unless you switch it off there. Skip this part if you do not use AI assistance.

1. Download and install Ollama, free, from `https://ollama.com/download`. It runs in the background once installed.
2. Download the model, about 6 GB, once. On Windows open **Windows PowerShell**, on a Mac or Linux open Terminal, and copy and paste:

   ```
   ollama pull qwen2.5vl:7b
   ```
3. That is all: Check for names finds Ollama by itself. Ollama listens only on your own computer.

It is fast on a computer with an NVIDIA graphics card of 16 GB or more (about a second an answer) and slow on a laptop without one (about 40 seconds an answer).

## Every time after

Double-click the starter (part 3, step 1). Nothing is downloaded again.

## A newer version of GradeLoop

Download the ZIP again (part 1), unpack it, and replace the old GradeLoop folder with the new one. Your assessment folders are kept apart from it (part 1, step 6), so nothing of yours is touched. The first start of the new version downloads the libraries again.

## Removing GradeLoop

Delete the GradeLoop folder. On Windows nothing else was installed. On a Mac or Linux computer, Python may have been installed for GradeLoop; other programs may use it, so it can stay. Your assessment folders are separate: keep or delete them as your campus rules for student records require.

## If something goes wrong

| What you see | What to do |
|---|---|
| Mac or Linux: "GradeLoop needs Python 3.8 or later, and none was found" | Do part 2, then double-click the starter again |
| "The libraries could not be fetched" | Check the internet connection and start again; a campus network that blocks downloads may need IT support. Files already fetched are kept |
| The window opens and closes at once | Open the GradeLoop folder and check that you started the unpacked copy, not the one inside the ZIP (part 1, step 5) |
| The browser says the site "can't be reached" | GradeLoop is not running: double-click the starter again |
| "Address already in use", or "Only one usage of each socket address" | GradeLoop is already running in another window: use that one, or close it and start again |
| A page says it cannot load its files | GradeLoop was stopped while the page was open: start GradeLoop again and reload the page |

How to use GradeLoop, once it runs: the **Help** link on every page, or [`HELP.md`](HELP.md).
