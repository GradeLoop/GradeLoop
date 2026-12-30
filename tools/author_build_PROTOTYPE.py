"""GradeLoop Author, prototype: author input (markdown with LaTeX) -> exam pages (PDF) that meet the Print rules.

The author's wording is copied into the LaTeX untouched; only layout is added: page size and margins, question and
part headings, an answer box of the stated height under each part, and page breaks that never split a part from its box.
Writes <out>/exam.tex, <out>/exam.pdf and <out>/author_boxes.json (each box's name, wording and points, in reading order).

usage: python author_build.py <input.md> <out_dir> [--commands <file.tex>]
"""
import json, re, subprocess, sys
from pathlib import Path

src, out = Path(sys.argv[1]), Path(sys.argv[2])
commands = Path(sys.argv[sys.argv.index("--commands") + 1]) if "--commands" in sys.argv else None
out.mkdir(parents=True, exist_ok=True)
text = src.read_text(encoding="utf-8")

qpart = text[text.index("## Question 1"):]
questions = re.split(r"^## Question (\d+)\s*$", qpart, flags=re.M)[1:]

def figures(t):
    """![](file) -> the author's image, centered, half the text width, never redrawn."""
    return re.sub(r"!\[[^\]]*\]\(([^)]+)\)", lambda m: "\\begin{center}\\includegraphics[width=0.5\\linewidth]{" + m.group(1) + "}\\end{center}", t)

def plain_safe(t):
    """Text typed outside LaTeX (for example from Word) may contain #, % or _ as ordinary characters; print them as written.
    An already escaped \\# or \\% is left alone. Code blocks are left alone."""
    parts = re.split(r"(```.*?```)", t, flags=re.S)
    keep = r"(\$\$.*?\$\$|\$[^$]*\$|!\[[^\]]*\]\([^)]*\)|\\[a-zA-Z]+(?:\[[^\]]*\])?\{[^}]*\})"   # math, figures, LaTeX arguments: untouched
    esc = lambda x: "".join(y if i % 2 else re.sub(r"(?<!\\)([#%_])", r"\\\1", y) for i, y in enumerate(re.split(keep, x, flags=re.S)))
    return "".join(x if x.startswith("```") else esc(x) for x in parts)

def md_prose(t):
    """Markdown an LLM writes, outside code blocks: `inline code` -> typewriter (characters printed as written);
    a pipe table with a |---| line -> a ruled table. LaTeX the author typed is left alone."""
    out = []
    for x in re.split(r"(```.*?```)", t, flags=re.S):
        if x.startswith("```"): out.append(x); continue
        keep = []
        x = re.sub(r"(?<!`)`([^`\n]+)`(?!`)", lambda m: keep.append(TT(m.group(1))) or f"\x01{len(keep) - 1}\x01", x)
        def table(m):
            rows = [r.strip().strip("|").split("|") for r in m.group(0).strip().split("\n")]
            rows = [r for r in rows if not all(re.fullmatch(r"\s*:?-{2,}:?\s*", c) for c in r)]
            n = max(len(r) for r in rows)
            line = lambda r: " & ".join(c.strip() for c in r + [""] * (n - len(r))) + " \\\\"
            return ("\\begin{center}\\begin{tabular}{" + "l" * n + "}\\toprule\n" + line(rows[0]) + "\n\\midrule\n"
                    + "\n".join(line(r) for r in rows[1:]) + "\n\\bottomrule\\end{tabular}\\end{center}")
        x = re.sub(r"(?m)(^\|.*\|[ \t]*\n){2,}(^\|.*\|[ \t]*$)?", lambda m: table(m) + "\n", x)
        x = re.sub(r"\x01(\d+)\x01", lambda m: keep[int(m.group(1))], x)
        out.append(x)
    return "".join(out)

def code_blocks(t):
    t = plain_safe(md_prose(t))
    """```lang ... ``` -> a framed, line-numbered verbatim block (the code itself untouched)."""
    return re.sub(r"```(\w*)\n(.*?)\n```",
                  lambda m: "\\begin{Verbatim}[frame=lines,framesep=2mm,numbers=left,numbersep=5pt,fontsize=\\small]\n" + m.group(2) + "\n\\end{Verbatim}",
                  figures(t), flags=re.S)

body, boxes, names = [], [], []   # names: the question or part each body item is, for messages
SPACE = re.compile(r"^answer space:\s*([\d.]+)\s*cm(?:, with `([^`]+)` inside the box)?(?:, labell?ed (.+))?$", re.M)
fmt = lambda x: str(int(x)) if x == int(x) else str(x)

TT = lambda s: "\\texttt{" + re.sub(r"([&%$#_{}])", r"\\\1", s.replace("\\", "\x00")).replace("\x00", "\\textbackslash{}").replace("~", "\\textasciitilde{}").replace("^", "\\textasciicircum{}") + "}"

def choices(words):
    """multiple choice: lines 'A) text' (text, `code`, or ![](picture)), or 'A)' followed by an indented block.
    Returns the stem and the choices typeset as a list, wording untouched."""
    lines, stem, ch = words.split("\n"), [], []
    for ln in lines:
        m = re.match(r"^([A-Z])\)\s?(.*)$", ln)
        if m: ch.append([m.group(1), m.group(2), []])
        elif ch and (ln.startswith("    ") or not ln.strip()): ch[-1][2].append(ln[4:])
        else: stem.append(ln)
    out = []
    for letter, first, more in ch:
        lab = "\\makebox[7mm][l]{\\tikz\\draw (0,0) circle (1.6mm);}" + f"\\makebox[7mm][l]{{{letter})}}"
        more = [x for x in more]
        while more and not more[-1].strip(): more.pop()
        if more:
            code = [x for x in more if not x.startswith("```")]
            out.append("\\par\\noindent " + lab + "\\vspace{-\\baselineskip}\n\\begin{Verbatim}[xleftmargin=14mm,fontsize=\\small]\n" + "\n".join(code) + "\n\\end{Verbatim}")
        else:
            t = TT(first[1:-1]) if first.startswith("`") and first.endswith("`") else re.sub(r"!\[[^\]]*\]\(([^)]+)\)", lambda m: "\\raisebox{-1.5mm}{\\includegraphics[height=6mm]{" + m.group(1) + "}}", first)
            out.append("\\par\\noindent\\hangindent=14mm " + lab + t + "\\par\\smallskip")
    # the choices, each with its circle, form the answer box (like the circle questions), so the mark sits next to the answer
    box = ("\\begin{lrbox}{\\glmc}\\begin{minipage}{\\dimexpr\\linewidth-6mm-2pt\\relax}\n" + "\n".join(out) + "\n\\end{minipage}\\end{lrbox}"
           "\\begin{tikzpicture}\\node[draw,line width=0.8pt,inner sep=3mm,anchor=north west,minimum height=25mm] at (0,0) {\\usebox{\\glmc}};\\end{tikzpicture}\n")
    return "\n".join(stem), box

def bubbles(letters, space):
    """the answer box of a multiple-choice question: one circle per choice, letter above, for the student to fill in"""
    w = 1.2 * len(letters) + 1
    t = f"\\begin{{tikzpicture}}\\draw[line width=0.8pt] (0,0) rectangle ({max(w, 5.5)}cm,{space}cm);"
    for n, l in enumerate(letters):
        x = 1 + 1.2 * n
        t += f"\\node at ({x}cm,{space*0.68}cm) {{\\small {l}}};\\draw ({x}cm,{space*0.35}cm) circle (3mm);"
    return t + "\\end{tikzpicture}\n"

def circle_box(words):
    """'○ text' lines: the choices, each with a circle to fill, drawn inside one answer box (at least 25 mm tall)"""
    stem = [l for l in words.split("\n") if not l.startswith("○")]
    ch = [l[1:].strip() for l in words.split("\n") if l.startswith("○")]
    items = "".join("\\par\\hangindent=8mm\\noindent\\makebox[8mm][l]{\\tikz\\draw (0,0) circle (1.6mm);}" + c + "\\par\\smallskip\n" for c in ch)
    box = ("\\begin{tikzpicture}\\node[draw,line width=0.8pt,inner sep=3mm,anchor=north west,text width=\\linewidth-6mm-1pt,minimum height=25mm] at (0,0) {%\n"
           + items + "};\\end{tikzpicture}\n")
    return "\n".join(stem).strip(), box

def answer(text):
    """points, answer space (cm), image inside the box, labels inside the box (the author's own words), and the text without those lines"""
    pts = float(re.search(r"^points:\s*([\d.]+)", text, re.M).group(1))
    if re.search(r"^answer: mark one circle\s*$", text, re.M):      # the choices themselves, each with a circle, form the answer box
        words = re.sub(r"^(points|answer):.*$", "", text, flags=re.M).strip()
        return pts, 0, None, ["circle"], words
    mc = re.search(r"^answer: mark one of ((?:[A-Z] ?)+)$", text, re.M)
    if mc:
        words = re.sub(r"^(points|answer):.*$", "", text, flags=re.M).strip()
        return pts, 2.5, None, mc.group(1).split(), words
    sm = SPACE.search(text)
    labels = re.findall(r"`([^`]+)`", sm.group(3)) if sm.group(3) else []
    words = re.sub(r"^(points|answer space):.*$", "", text, flags=re.M).strip()
    return pts, float(sm.group(1)), sm.group(2), labels, words

def box(space, inside, labels):
    t = f"\\begin{{tikzpicture}}\\draw[line width=0.8pt] (0,0) rectangle (\\linewidth,{space}cm);"
    if inside: t += f"\\node at (0.5\\linewidth,{space/2}cm) {{\\includegraphics[height={space-1}cm]{{{inside}}}}};"
    for n, lab in enumerate(labels):   # the author's prompts, printed inside the box, top-left of equal shares
        t += f"\\node[anchor=north west] at (2mm,{space - n * space / len(labels) - 0.15}cm) {{{lab}}};"
    return t + "\\end{tikzpicture}\n"

starts, prev_mc = set(), False   # body blocks that begin on a new page
for qn, qtext in zip(questions[0::2], questions[1::2]):
    stem, *parts = re.split(r"^### ", qtext, flags=re.M)
    parsed = []
    if not parts:                       # a question with no parts: one answer box under the question itself
        pts, space, inside, labels, words = answer(stem)
        mc = re.search(r"^answer: mark one of", stem, re.M)
        if mc: words, chs = choices(words)
        if labels == ["circle"]: words, cbox = circle_box(words)
        boxes.append({"name": f"Q{qn}", "wording": f"Question {qn}", "points": pts}); names.append(f"Question {qn}")
        # each question starts on a new page, except multiple-choice questions that follow one another
        if body and not (mc or labels == ["circle"]) or (body and not prev_mc): starts.add(len(body))
        prev_mc = bool(mc or labels == ["circle"])
        body.append("\\par\\bigskip\\noindent\\begin{minipage}{\\linewidth}\n"
                    f"{{\\large\\bfseries Question {qn}}} \\hfill ({fmt(pts)} point{'s' if pts != 1 else ''})\\par\\smallskip\n"
                    + code_blocks(words)
                    + "\n\n\\smallskip\\noindent{\\footnotesize\\textcolor{black!60}{Question " + qn + "}}\\\\[1mm]\n"
                    + (cbox if labels == ["circle"] else chs if mc else box(space, inside, labels)) + "\\end{minipage}\n")
        continue
    for p in parts:
        head, rest = p.split("\n", 1)
        m = re.match(r"\((\w)\)(?:\s*\(([ivx]+)\))?\s*(.*)", head.strip())     # (a) Title, or (b) (ii) Title
        parsed.append((m.group(1) + (")(" + m.group(2) if m.group(2) else ""), m.group(3).strip()) + answer(rest))
    qpts = sum(p[2] for p in parsed)
    if body: starts.add(len(body))
    prev_mc = False
    # the question's heading and stem are kept on the same page as its first part
    head = ("\\par\\bigskip\\noindent\\begin{minipage}{\\linewidth}\n"
            f"{{\\large\\bfseries Question {qn}}} \\hfill ({fmt(qpts)} points)\\par\\smallskip\n"
            + code_blocks(stem.strip()) + "\n\\par\\medskip\n")
    for k, (letter, title, pts, space, inside, labels, words) in enumerate(parsed):
        name = f"{qn}({letter})"
        boxes.append({"name": name, "wording": f"{name} {title}".strip(), "points": pts}); names.append(f"Question {qn} ({letter})")
        body.append(
            (head if k == 0 else "\\par\\medskip\\noindent\\begin{minipage}{\\linewidth}\n")
            + f"\\textbf{{({letter})}} ({fmt(pts)} point{'s' if pts != 1 else ''}) "
            + code_blocks(words) + "\n\n\\smallskip\\noindent{\\footnotesize\\textcolor{black!60}{" + name + " " + title.replace("&", "\\&") + "}}\\\\[1mm]\n"
            + box(space, inside, labels) + "\\end{minipage}\n")

tex = r"""\documentclass[11pt]{article}
\usepackage[paperwidth=8.5in,paperheight=13in,top=55mm,bottom=15mm,left=15mm,right=15mm]{geometry}
\usepackage{amsmath,amssymb,booktabs,tikz,fancyvrb,needspace,xcolor,graphicx}
\usepackage[T1]{fontenc}
\pagestyle{empty}\setlength{\parindent}{0pt}\setlength{\parskip}{4pt}
""" + (commands.read_text(encoding="utf-8") if commands else "") + r"""
\begin{document}
""" + "\\newsavebox\\glmc\\newsavebox\\glpb\\typeout{GLPAGE:\\the\\textheight}\n" + "\n".join(
    ("\\clearpage" if i in starts else "") + re.match(r"(\\par\\(?:big|med)skip\\noindent)", b).group(1) + "\\begin{lrbox}{\\glpb}" + re.sub(r"^\\par\\(?:big|med)skip\\noindent", "", b) + "\\end{lrbox}\\typeout{GLH:" + str(i) + ":\\the\\dimexpr\\ht\\glpb+\\dp\\glpb\\relax}\\usebox{\\glpb}\n" for i, b in enumerate(body)) + "\n\\end{document}\n"
(out / "exam.tex").write_text(tex, encoding="utf-8")
(out / "author_boxes.json").write_text(json.dumps(boxes, indent=1), encoding="utf-8")

# What Print shows on the front page and page 2, taken from the author input: exam details, instructions, honor statement.
# Print writes these with a plain font, so the Markdown and LaTeX marks are turned into plain text; the words are untouched.
def section(name):
    m = re.search(r"^## " + name + r"[^\n]*\n(.*?)(?=^## |^---\s*$|\Z)", text, re.M | re.S)
    return m.group(1).strip() if m else ""
def plain(t):
    t = re.sub(r"\\(?:text|mathrm|textbf|emph)\{([^}]*)\}", r"\1", t)
    t = t.replace("\\times", "\u00d7").replace("\\le", "\u2264").replace("\\ge", "\u2265").replace("\\ ", " ").replace("\\%", "%")
    t = re.sub(r"\$([^$]*)\$", r"\1", t)
    t = re.sub(r"(?<![\w*])\*(\S[^*\n]*?)\*(?![\w*])", r"\1", t)        # *emphasis*
    t = re.sub(r"(?m)^\s*[*+]\s+", "- ", t)                            # bullet lists
    return re.sub(r"\n{3,}", "\n\n", t).strip()
details = dict(re.findall(r"^(exam title|course|term):[ \t]*(.*?)\s*$", section(r"Exam details"), re.M))
term = details.get("term", "")
tm = re.search(r"(Fall|Winter|Spring|Summer)\D*(\d{4})", term, re.I)
(out / "exam_details.json").write_text(json.dumps({
    "title": details.get("exam title", ""), "course": details.get("course", ""), "term": term,
    "term_code": ({"fall": "FQ", "winter": "WQ", "spring": "SQ", "summer": "SS"}[tm.group(1).lower()] + " " + tm.group(2)) if tm else ""},
    indent=1), encoding="utf-8")
for name, file in (("Instructions for students", "instructions.txt"), ("Honor code", "honor_code.txt")):
    s = plain(section(name))
    if s and s.lower().rstrip(".") not in ("none", "standard", "n/a"): (out / file).write_text(s + "\n", encoding="utf-8")
    elif (out / file).exists(): (out / file).unlink()
for _ in range(2):
    r = subprocess.run(["pdflatex", "-interaction=nonstopmode", "-halt-on-error", "exam.tex"], cwd=out, capture_output=True, text=True)
if r.returncode:
    print(r.stdout[-3000:]); sys.exit("LaTeX stopped: see above")
# a part (with its box) taller than the page cannot be placed: say so, never squeeze it silently
log = (out / "exam.log").read_text(errors="replace")
over = re.findall(r"Overfull \\vbox \(([\d.]+)pt too high\) has occurred while \\output is active", log)
page = float(re.search(r"GLPAGE:([\d.]+)pt", log).group(1))
tall = [(names[int(i)], (float(h) - page) * 0.03515) for i, h in re.findall(r"GLH:(\d+):([\d.]+)pt", log) if float(h) > page]
for nm, cm in tall: print(f"DOES NOT FIT: {nm}: with its text and figures it is {cm:.1f} cm taller than a page; reduce its answer space by at least {cm + 0.5:.0f} cm or make its figure smaller")
if over and not tall: print(f"DOES NOT FIT: {len(over)} part(s) are taller than the page by up to {max(float(x) for x in over) * 0.3515:.0f} mm; reduce their answer space or figure size")
print(f"exam.pdf: {len(boxes)} answer boxes, {sum(b['points'] for b in boxes):g} points")
