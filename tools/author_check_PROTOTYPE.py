r"""GradeLoop Author, prototype of the content check: what the instructor is shown after the LLM step.
Reads an LLM's author input, repairs small slips, lists the problems it cannot safely guess (worded so they can be
pasted back to the LLM), and when there are none builds the exam pages. Writes <out>\content_check.pdf:
page 1 = the problems (if any) and a table with one row per answer box; then the exam pages exactly as they go to Print.
usage: python author_check.py <author_input.md> <figures_dir> <out_dir> [<exam file>]
The exam file is needed only when the author input lists reference sheets (pages of the exam PDF, added after the exam pages)."""
import json, re, shutil, subprocess, sys
from pathlib import Path

src, figs, out = Path(sys.argv[1]), Path(sys.argv[2]), Path(sys.argv[3])
exam_file = Path(sys.argv[4]) if len(sys.argv) > 4 else None
builder = next(p for p in (Path(__file__).with_name("author_build_PROTOTYPE.py"), Path(__file__).with_name("author_build.py")) if p.exists())
out.mkdir(parents=True, exist_ok=True)
t = src.read_text(encoding="utf-8").replace(" ", " ")
fixed, problems = [], []

# small slips, repaired silently but listed
if re.search(r"^\|\s*1\s+`", t, re.M):          # a Word download (Copilot): the whole file as numbered code lines in one table cell
    t = "\n\n".join(x.rstrip() for x in re.findall(r"`([^`]*)`", t.replace("``", ""))) + "\n"
    fixed.append("unpacked the file from the Word table it came in")
m = re.match(r"^\s*(```|~~~~?)[a-z]*\n(.*)\n\1\s*$", t, re.S)
if m: t = m.group(2); fixed.append("removed the code block markers around the file")
n = len(re.findall(r"^figures/\S+\.png\s*$", t, re.M))
if n: t = re.sub(r"^(figures/\S+\.png)\s*$", r"![](\1)", t, flags=re.M); fixed.append(f"{n} bare figure name(s) turned into figure lines")
ins = re.search(r"## Instructions for students \(optional\)\s*\n(.*?)\n(?=---|## )", t, re.S)
if ins and ins.group(1).strip().lower() in ("none", "n/a", "none.", "-"):
    t = t.replace(ins.group(0), ""); fixed.append('removed "None" written under Instructions')

# what cannot be guessed
if "## Question 1" not in t: problems.append('No questions found: each question must start with a line "## Question 1", "## Question 2", ...')
rows = []
qs = re.split(r"^## Question (\d+)\s*$", t[t.find("## Question 1"):], flags=re.M)[1:]
for qn, body in zip(qs[0::2], qs[1::2]):
    stem, *parts = re.split(r"^### ", body, flags=re.M)
    units = [(f"Question {qn}", stem)] if not parts else [(f"Question {qn} ({p.split(chr(10))[0].strip().strip('()')})", p) for p in parts]
    for name, b in units:
        pts = re.search(r"^points:\s*([\d.]+)", b, re.M); sp = re.search(r"^answer space:\s*([\d.]+)\s*cm", b, re.M)
        circle = re.search(r"^answer: mark one", b, re.M)
        figs_here = re.findall(r"!\[\]\(([^)]+)\)", (stem if parts else "") + b)
        missing = [w for w, ok in (("points", pts), ("answer space", sp or circle)) if not ok]
        if missing: problems.append(f"{name}: no {' and no '.join(missing)}. Add the lines \"points: <number>\" and \"answer space: <number> cm\" under the heading of {name}, as for Question 1.")
        elif sp and float(sp.group(1)) > 24: problems.append(f"{name}: answer space {sp.group(1)} cm does not fit on one page; use 24 cm or less.")
        for f in figs_here:
            if not (figs.parent / f).exists() and not (figs / Path(f).name).exists(): problems.append(f"{name}: figure {f} not found among the figures taken from the PDF.")
        rows.append((name, pts.group(1) if pts else "?", (sp.group(1) + " cm") if sp else ("choices" if circle else "?"), ", ".join(Path(f).name for f in figs_here) or "none"))

# reference sheets: pages taken out of a PDF as they are and printed after the exam pages. By default the pages are
# those of the exam file; "file: <name>.pdf" names another PDF beside the exam file (for example a clean copy without
# a watermark). Pages are listed as "pages: 10-11" or "pages: 1, 6".
ref_note = ""
rs = re.search(r"^## Reference sheets[^\n]*\n(.*?)(?=^## |^---\s*$|\Z)", t, re.M | re.S)
body = rs.group(1) if rs else ""
rp = re.search(r"^pages:\s*([\d ,\-to]+?)\s*$", body, re.M)
rf = re.search(r"^file:\s*(.+?)\s*$", body, re.M)
if body.strip() and not rp:
    problems.append('Reference sheets: give the pages as one line, for example "pages: 10-11" or "pages: 1, 6".')
elif rp:
    pages = []
    for part in re.split(r"\s*,\s*", rp.group(1).strip()):
        m = re.fullmatch(r"(\d+)\s*(?:(?:-|to)\s*(\d+))?", part)
        if not m: pages = None; break
        pages += list(range(int(m.group(1)), int(m.group(2) or m.group(1)) + 1))
    base = exam_file.parent if exam_file else src.parent
    pdf = (base / rf.group(1)) if rf else exam_file
    if pages is None or not pages:
        problems.append(f'Reference sheets: "{rp.group(1)}" is not a list of pages; write for example "pages: 10-11" or "pages: 1, 6".')
    elif not pdf or pdf.suffix.lower() != ".pdf" or not pdf.exists():
        problems.append(f"Reference sheets: the pages are taken from a PDF, and {pdf.name if pdf else 'no exam file'} is not one that was given. Name a PDF with a \"file:\" line, or give the exam as a PDF.")
    else:
        n = int(re.search(r"Pages:\s*(\d+)", subprocess.run(["pdfinfo", str(pdf)], capture_output=True, text=True).stdout).group(1))
        bad = [k for k in pages if not 1 <= k <= n]
        if bad: problems.append(f"Reference sheets: page(s) {', '.join(map(str, bad))} are not in {pdf.name}, which has {n} pages.")
        else:
            (out / "formula").mkdir(parents=True, exist_ok=True)
            tmp = []
            for k in pages:
                subprocess.run(["pdfseparate", "-f", str(k), "-l", str(k), str(pdf), str(out / f"_ref{k}_%d.pdf")], check=True, capture_output=True)
                tmp.append(out / f"_ref{k}_{k}.pdf")
            dest = out / "formula" / "reference_sheets.pdf"
            if len(tmp) > 1: subprocess.run(["pdfunite", *map(str, tmp), str(dest)], check=True, capture_output=True)
            else: shutil.copy(tmp[0], dest)
            for x in tmp: x.unlink()
            ref_note = f"Reference sheets: page(s) {', '.join(map(str, pages))} of {pdf.name}, printed as they are after the exam pages."

(out / "author_input_checked.md").write_text(t, encoding="utf-8")

exam = None
if not problems:
    shutil.copytree(figs, out / "figures", dirs_exist_ok=True)
    r = subprocess.run([sys.executable, str(builder), str(out / "author_input_checked.md"), str(out)], capture_output=True, text=True)
    if (out / "exam.pdf").exists() and "DOES NOT FIT" not in r.stdout: exam = out / "exam.pdf"
    elif "DOES NOT FIT" in r.stdout:
        problems += [l.split("DOES NOT FIT: ", 1)[1] for l in r.stdout.splitlines() if l.startswith("DOES NOT FIT")]
    else: problems.append("The pages could not be laid out: " + r.stdout.strip()[-300:])

(out / "problems_for_the_LLM.txt").write_text(
    ("Please correct the GradeLoop author input you gave me:\n" + "\n".join("- " + p for p in problems) + "\nGive the whole corrected file again in one code block.\n") if problems else "", encoding="utf-8")
esc = lambda s: re.sub(r"([&%$#_{}])", r"\\\1", s)
tot = sum(float(r[1]) for r in rows if r[1] != "?")
tex = [r"\documentclass[11pt]{article}\usepackage[paperwidth=8.5in,paperheight=13in,margin=20mm]{geometry}\usepackage{xcolor,longtable}\pagestyle{empty}\begin{document}",
       r"{\Large\bfseries Content check: " + esc(src.name) + r"}\par\medskip"]
if problems:
    tex.append(r"{\color{red!70!black}\bfseries Not ready: " + str(len(problems)) + r" problem(s). Paste the text below to your LLM.}\par\smallskip\fbox{\parbox{\dimexpr\linewidth-2\fboxsep}{\small\ttfamily\raggedright " + r"\\ ".join(esc(l).replace("<", r"\textless{}").replace(">", r"\textgreater{}") for l in (out / "problems_for_the_LLM.txt").read_text().splitlines()) + r"}}\par")
else:
    tex.append(r"{\color{green!50!black}\bfseries Ready: the exam pages follow. Check each question word for word, the math, the figures, the points and the box sizes.}\par")
if ref_note: tex.append(r"\smallskip{\small " + esc(ref_note) + r"}\par")
if fixed: tex.append(r"\smallskip{\small Repaired automatically: " + esc("; ".join(fixed)) + r".}\par")
tex.append(r"\medskip\begin{longtable}{llll}\hline\bfseries Answer box&\bfseries Points&\bfseries Box height&\bfseries Figure\\\hline")
tex += [" & ".join(esc(c) if c != "?" else r"{\color{red}missing}" for c in r) + r"\\" for r in rows]
tex.append(r"\hline\bfseries Total&\bfseries " + f"{tot:g}" + r"&&\\\hline\end{longtable}\end{document}")
(out / "summary.tex").write_text("\n".join(tex), encoding="utf-8")
subprocess.run(["pdflatex", "-interaction=nonstopmode", "summary.tex"], cwd=out, capture_output=True)
parts = [str(out / "summary.pdf")] + ([str(exam)] if exam else [])
subprocess.run(["pdfunite", *parts, str(out / "content_check.pdf")]) if exam else shutil.copy(out / "summary.pdf", out / "content_check.pdf")
print(("READY" if not problems else f"NOT READY: {len(problems)} problem(s)") + f" -> {out / 'content_check.pdf'}")
