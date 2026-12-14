"""Draw docs/scan_time.svg, the scanning-time chart in SCANNING.md.

One person, one exam, from the start of counting to the last scanned file:
    minutes = 15 + exams * 0.16 + pages / rate
where pages = exams * pages per exam and rate is pages a minute, jams and
loading included:
    50 on a document scanner that reads both sides in one pass (Ricoh fi-8170),
    11 on the office copier we used first (Canon iR-ADV 4535), measured once.
The copier line uses the same counting and cutting time; only the scanning
rate differs. Measured sessions are the Fall 2026 exams listed in SCANNING.md.
Run: python tools/make_scan_time_svg.py
"""
import matplotlib
matplotlib.use("Agg")
import matplotlib.pyplot as plt

FIXED, PER_EXAM = 15, 0.16
SCANNER_RATE, COPIER_RATE = 50, 11

def minutes(exams, pages_each, rate):
    return FIXED + exams * PER_EXAM + exams * pages_each / rate

SCANNER_LINES = [(12, "#9cc3ec"), (16, "#5b93d1"), (20, "#2c64a8"), (26, "#163a6b")]
COPIER_PAGES, COPIER_COLOUR = 16, "#b4561f"

# Document scanner: (exams, measured minutes, row number in SCANNING.md)
MEASURED = [(44, 45, "1"), (128, 81, "2"), (190, 114, "3, 4")]
# Office copier: 128 exams of 8 pages, 120 minutes
COPIER_MEASURED = (128, 120, "6 (8 pages)")

INK, MUTED, GRID = "#1f2328", "#59636e", "#e3e6ea"

plt.rcParams.update({"font.family": "DejaVu Sans", "font.size": 10,
                     "svg.fonttype": "none"})
fig, ax = plt.subplots(figsize=(7.6, 5.0), dpi=100)
fig.patch.set_facecolor("white")
ax.set_facecolor("white")

xs = list(range(0, 301, 5))
for p, colour in SCANNER_LINES:
    ys = [minutes(x, p, SCANNER_RATE) / 60 for x in xs]
    ax.plot(xs, ys, color=colour, linewidth=2, solid_capstyle="round")
    ax.text(303, ys[-1], f"{p} pages", color=INK, va="center", fontsize=9)

cx = [x for x in xs if minutes(x, COPIER_PAGES, COPIER_RATE) / 60 <= 8]
cy = [minutes(x, COPIER_PAGES, COPIER_RATE) / 60 for x in cx]
ax.plot(cx, cy, color=COPIER_COLOUR, linewidth=2, linestyle=(0, (5, 3)))
ax.text(cx[-1] + 4, cy[-1], "16 pages,\noffice copier", color=COPIER_COLOUR,
        va="top", fontsize=9)

for n, m, label in MEASURED:
    ax.scatter([n], [m / 60], s=64, color="#d9822b", edgecolor="white",
               linewidth=2, zorder=3)
    ax.annotate(label, (n, m / 60), xytext=(-8, 8), textcoords="offset points",
                fontsize=9, color=INK, ha="right")
n, m, label = COPIER_MEASURED
ax.scatter([n], [m / 60], s=64, facecolor="white", edgecolor=COPIER_COLOUR,
           linewidth=2, zorder=3)
ax.annotate(label, (n, m / 60), xytext=(-8, 8), textcoords="offset points",
            fontsize=9, color=INK, ha="right")

ax.text(8, 7.6, "Solid: document scanner, both sides in one pass (Ricoh fi-8170)\n"
        "Dashed: office copier that turns each sheet over (Canon iR-ADV 4535)\n"
        "Dots: measured exams, numbered as in the table",
        fontsize=8.5, color=MUTED, va="top", linespacing=1.5)

ax.set_xlim(0, 345)
ax.set_ylim(0, 8)
ax.set_xticks(range(0, 301, 50))
ax.set_yticks(range(0, 9))
ax.set_xlabel("Exams (booklets)", color=INK)
ax.set_ylabel("Hours, one person", color=INK)
ax.grid(axis="y", color=GRID, linewidth=1)
for side in ("top", "right"):
    ax.spines[side].set_visible(False)
for side in ("left", "bottom"):
    ax.spines[side].set_color(GRID)
ax.tick_params(colors=MUTED, length=0)
ax.set_title("Counting, cutting and scanning one exam", loc="left",
             fontsize=11, color=INK, pad=12)
fig.tight_layout()
fig.savefig("docs/scan_time.svg", facecolor="white")
print("wrote docs/scan_time.svg")
