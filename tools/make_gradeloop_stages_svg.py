"""GradeLoop figure for the README: the six steps as the loop drawn on the Home page.
Writes docs/gradeloop_stages.svg: python tools/make_gradeloop_stages_svg.py docs/gradeloop_stages.svg
Same geometry and colours as index.html (light theme); a white background so it reads on any page.
UC Davis palette: Aggie Blue #022851, Aggie Gold #FFBF00; Proxima Nova, Arial fallback.
The steps are named, never numbered, in the loop's order (the lead maintainer's ruling R2, 16 December 2026, and
17 December 2026 for this picture); tests/check_step_pages.js reads this picture's text for step numbers."""
import sys
from xml.sax.saxutils import escape as E
BLUE, GOLD, INK, MUTED = "#022851", "#FFBF00", "#1d1d1f", "#4C4C4C"
NAMES, NONAMES, NONE = "#7B1FA2", "#A9C1D6", "#b8c0c9"
FONT = "'Proxima Nova', Arial, Helvetica, sans-serif"
o = []
def t(x, y, s, size=15, w="normal", fill=INK, anchor="middle", italic=False):
    o.append(f'<text x="{x}" y="{y}" font-size="{size}" font-weight="{w}" fill="{fill}" text-anchor="{anchor}"'
             + (' font-style="italic"' if italic else "") + f'>{E(s)}</text>')
def seg(d, col, dash=None):
    o.append(f'<path d="{d}" fill="none" stroke="{col}" stroke-width="14" stroke-linecap="round"' + (f' stroke-dasharray="{dash}"' if dash else "") + "/>")

o.append(f'<rect x="-170" y="-130" width="1130" height="660" fill="#ffffff"/>')
t(-140, -88, "GradeLoop: one paper exam, six steps", 28, "bold", BLUE, "start")
o.append(f'<rect x="-140" y="-76" width="520" height="5" fill="{GOLD}"/>')
# the track: grey before any student work, purple where names are present, pale blue where answers travel by booklet number only
seg("M200,60 L420,60", NONE)
seg("M420,60 L640,60 A130,130 0 0 1 770,190", NAMES)
seg("M770,190 A130,130 0 0 1 640,320 L200,320", NONAMES)
seg("M200,320 A130,130 0 0 1 70,190", NAMES)
seg("M70,190 A130,130 0 0 1 200,60", NONE, "2 22")
t(420, 34, "students write the exam", 15, fill=MUTED, italic=True)
o.append(f'<defs><marker id="arr" viewBox="0 0 10 10" refX="5" refY="5" markerWidth="5" markerHeight="5" orient="auto-start-reverse"><path d="M0,0 L10,5 L0,10 z" fill="{NAMES}"/></marker></defs>')
o.append(f'<path d="M652,33 C656,0 640,-14 600,-14 L170,-14 C60,-14 18,70 34,150 L42,170" fill="none" stroke="{NAMES}" stroke-width="4" stroke-dasharray="7 7" stroke-linecap="round" marker-end="url(#arr)"/>')
t(420, -22, "or grade in Gradescope: upload files, with names; they go back to the students from there", 15, fill=MUTED, italic=True)
o.append(f'<circle cx="420" cy="60" r="7" fill="{NAMES}"/>')
t(44, 185, "graded exams", 15, fill=MUTED, anchor="end", italic=True); t(44, 205, "back to students", 15, fill=MUTED, anchor="end", italic=True)
ST = [(200, 60, "Typeset", "one booklet per student", "below"),
      (640, 60, "Sort and match", "scans in order, names apart", "below"),
      (770, 190, "Check for names", "on this computer", "right"),
      (640, 320, "AI assistance", "reads, then suggests", "split"),
      (420, 320, "Grade", "a person decides every score", "split"),
      (200, 320, "Return", "graded PDFs, grades file", "split")]
for x, y, name, sub, where in ST:
    o.append(f'<circle cx="{x}" cy="{y}" r="28" fill="#ffffff" stroke="{BLUE}" stroke-width="3"/>')
    if where == "below": t(x, y + 56, name, 17, "bold"); t(x, y + 76, sub, 15, fill=MUTED)
    elif where == "right": t(x + 42, y - 4, name, 17, "bold", anchor="start"); t(x + 42, y + 16, sub, 15, fill=MUTED, anchor="start")
    else: t(x, y - 50, name, 17, "bold"); t(x, y + 48, sub, 15, fill=MUTED)
t(420, 182, "Each step is a page in your browser,", 16, fill=MUTED); t(420, 204, "on your own computer.", 16, fill=MUTED)
# key
ky = 440
for x, col, label in [(-140, NAMES, "names present: on this computer only"),
                      (220, NONAMES, "booklet numbers only: what the AI provider and assistant graders see"),
                      (765, NONE, "no student work yet")]:
    o.append(f'<rect x="{x}" y="{ky - 9}" width="30" height="9" rx="4.5" fill="{col}"/>'); t(x + 40, ky, label, 15, fill=MUTED, anchor="start")
t(-140, 486, "The AI is optional: without Check for names and AI assistance, you grade the handwriting yourself, the same way.", 15, fill=MUTED, anchor="start")
svg = (f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="-170 -130 1130 660" width="1130" height="660" font-family="{FONT}" role="img" '
       'aria-label="GradeLoop in six steps, in this order: Typeset, Sort and match, Check for names, AI assistance, Grade, Return, and back to the students; or, after Sort and match, grade in Gradescope">'
       + "\n".join(o) + "</svg>\n")
open(sys.argv[1] if len(sys.argv) > 1 else "gradeloop_stages.svg", "w", encoding="utf-8").write(svg)
