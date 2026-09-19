---
name: research-chart
description: >
  Generate publication-ready Python chart scripts for academic research papers using matplotlib/seaborn.
  Use this skill whenever the user asks to create a chart, figure, or plot for a research paper, journal,
  conference submission, or academic publication — even if they don't say "research paper" explicitly.
  Trigger on phrases like "publication-ready chart", "figure for my paper", "IEEE chart", "Nature figure",
  "journal plot", "thesis chart", "academic visualization", "export chart as PDF/EPS/SVG", or any request
  where the chart needs to meet specific size, DPI, or font requirements for print/publication.
  Always use this skill over generic charting approaches when academic formatting standards matter.
---

# Research Chart Skill

Generates complete, runnable Python scripts that produce figures sized and formatted for academic publication. Every script this skill outputs is copy-paste-ready and produces a file the user can drop straight into LaTeX or a Word manuscript.

---

## Step 1 — Gather Requirements

Before writing a single line of code, collect:

| Parameter | Ask if missing |
|-----------|---------------|
| **Target venue / journal** | Nature, IEEE, ACM, Elsevier, ACS, APA thesis, etc. |
| **Column width** | Single-column, double-column, full-page, or exact mm/in |
| **Chart type** | Line, bar, scatter, heatmap, box, violin, histogram, etc. |
| **Data** | Inline values, CSV path, or placeholder dummy data |
| **Output format** | PDF (LaTeX), EPS (older LaTeX), SVG (Word/web), PNG (Word/slides) |
| **Font** | Match document font if known (Arial, Times, Helvetica, Computer Modern) |
| **Color** | Full-color, grayscale, or colorblind-safe palette |

If the user doesn't specify a venue, default to **Nature single-column** and note the assumption.

---

## Step 2 — Apply Venue Dimensions

Read `/mnt/skills/user/research-chart/references/venue-dimensions.md` for precise column widths and constraints per venue. Apply the correct values — do **not** guess.

Key sizing rules:
- **Always set figure size in inches** using `figsize=(width_in, height_in)`.
- **Golden ratio** (`height = width / 1.618`) is the default aspect unless the user specifies otherwise or the chart type demands square (e.g., heatmaps, correlation matrices → use 1:1).
- **DPI**: 300 for raster outputs (PNG/TIFF), 1 for vector outputs (PDF/EPS/SVG — DPI is irrelevant but set `dpi=300` anyway so `plt.savefig` doesn't warn).
- Never use `plt.tight_layout()` with `constrained_layout=True` simultaneously — pick one (`constrained_layout=True` preferred).

---

## Step 3 — Typography

- **Base font size**: 7–8 pt for Nature/Cell; 8–9 pt for IEEE; 9–10 pt for Elsevier/ACS.
- Set globally at the top of the script:
  ```python
  import matplotlib as mpl
  mpl.rcParams.update({
      'font.size': 8,
      'axes.labelsize': 8,
      'xtick.labelsize': 7,
      'ytick.labelsize': 7,
      'legend.fontsize': 7,
      'axes.titlesize': 8,
      'font.family': 'sans-serif',
      'font.sans-serif': ['Arial', 'Helvetica', 'DejaVu Sans'],
  })
  ```
- For Computer Modern (LaTeX look):
  ```python
  mpl.rcParams['font.family'] = 'serif'
  mpl.rcParams['font.serif'] = ['Times New Roman', 'DejaVu Serif']
  # Or for true LaTeX rendering (requires LaTeX install):
  # mpl.rcParams['text.usetex'] = True
  ```

---

## Step 4 — Color Palettes

Pick a palette appropriate for the request:

| Context | Recommended palette |
|---------|-------------------|
| Default qualitative | `mpl.cm.tab10` or `seaborn.color_palette("colorblind")` |
| Colorblind-safe | Wong (8-color): `['#000000','#E69F00','#56B4E9','#009E73','#F0E442','#0072B2','#D55E00','#CC79A7']` |
| Sequential | `viridis`, `cividis`, `plasma` |
| Diverging | `RdBu_r`, `coolwarm` |
| Grayscale | `plt.cm.Greys`, manual grays `['#333333','#777777','#AAAAAA']` |
| Nature/Cell house style | Blues + orange accent, no red/green together |

---

## Step 5 — Script Template

Use this structure for every generated script:

```python
"""
Figure: <title>
Target: <venue> <column-width>-column
Output: <filename>.<ext>
"""

import numpy as np
import matplotlib as mpl
import matplotlib.pyplot as plt
# import seaborn as sns  # add if needed

# ── 1. Global style ──────────────────────────────────────────────────────────
mpl.rcParams.update({
    'font.size':        8,
    'axes.labelsize':   8,
    'xtick.labelsize':  7,
    'ytick.labelsize':  7,
    'legend.fontsize':  7,
    'axes.titlesize':   8,
    'font.family':      'sans-serif',
    'font.sans-serif':  ['Arial', 'Helvetica', 'DejaVu Sans'],
    'axes.linewidth':   0.8,
    'xtick.major.width':0.8,
    'ytick.major.width':0.8,
    'lines.linewidth':  1.2,
})

# ── 2. Figure dimensions ─────────────────────────────────────────────────────
WIDTH_IN  = <width>   # inches — from venue spec
HEIGHT_IN = WIDTH_IN / 1.618  # golden ratio (adjust as needed)

fig, ax = plt.subplots(figsize=(WIDTH_IN, HEIGHT_IN),
                       constrained_layout=True)

# ── 3. Data ──────────────────────────────────────────────────────────────────
# TODO: replace with real data
x = np.linspace(0, 10, 100)
y = np.sin(x)

# ── 4. Plot ──────────────────────────────────────────────────────────────────
ax.plot(x, y, color='#0072B2', linewidth=1.2, label='Signal')

ax.set_xlabel('Time (s)')
ax.set_ylabel('Amplitude')
ax.legend(frameon=False)

# ── 5. Spines ────────────────────────────────────────────────────────────────
ax.spines['top'].set_visible(False)
ax.spines['right'].set_visible(False)

# ── 6. Save ──────────────────────────────────────────────────────────────────
fig.savefig('<filename>.<ext>', dpi=300, bbox_inches='tight')
plt.close(fig)
print("Saved <filename>.<ext>")
```

---

## Step 6 — Multi-panel Figures

When the user needs multiple panels (e.g., "Figure 1a–d"):

```python
fig, axes = plt.subplots(1, 2,
                         figsize=(FULL_WIDTH_IN, FULL_WIDTH_IN / 2.5),
                         constrained_layout=True)
```

- Label panels **(a)**, **(b)** etc. using:
  ```python
  for i, (ax, label) in enumerate(zip(axes.flat, 'abcdef')):
      ax.text(-0.15, 1.05, f'({label})', transform=ax.transAxes,
              fontsize=9, fontweight='bold', va='top')
  ```
- Use `gridspec_kw={'width_ratios': [...]}` for unequal columns.

---

## Step 7 — Output

Deliver:
1. **The complete runnable script** — no placeholders left unless data is unknown; use realistic dummy data if needed.
2. **A one-line install command** if packages beyond `matplotlib` and `numpy` are needed: `pip install seaborn pandas`.
3. **Rendered dimensions note**: state exact output size in mm and pixels at 300 DPI so the user can verify in their manuscript template.

Example note:
> Output: `figure1.pdf` — 88 mm × 54 mm (3.46 in × 2.14 in), vector PDF. At 300 DPI equivalent: 1039 × 641 px.

---

## Common Pitfalls — Avoid These

| Mistake | Fix |
|---------|-----|
| Using `plt.show()` in a script meant for file output | Remove it; use `fig.savefig()` then `plt.close(fig)` |
| Setting `figsize` in cm | Divide by 2.54: `figsize=(8.8/2.54, 5.5/2.54)` |
| `bbox_inches='tight'` shrinking the figure | Set margins explicitly with `constrained_layout=True` and remove `bbox_inches='tight'` if precise sizing is critical |
| Font not found → fallback to DejaVu | Note this; suggest `fc-list | grep Arial` on Linux |
| Rasterizing a vector format | Never use PNG for a PDF/EPS submission target |
| Legend overlapping data | Use `ax.legend(loc='best', frameon=False)` or `bbox_to_anchor` |
| Too-thin lines at small size | Minimum 0.5 pt lines; 0.8 pt recommended |
