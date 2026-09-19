# Venue Dimensions Reference

Precise figure widths and constraints for major academic publishers and venues.
All values are in **inches** (and mm in parentheses). Use these in `figsize=(WIDTH_IN, HEIGHT_IN)`.

---

## Nature Portfolio (Nature, Nature Methods, Nature Communications, etc.)

| Layout | Width (in) | Width (mm) | Notes |
|--------|-----------|-----------|-------|
| Single column | 3.46 | 88 | Most common for small figures |
| 1.5 column | 4.72 | 120 | Use sparingly |
| Double column | 7.09 | 180 | Full-width figures |
| Max height | 9.45 | 240 | Portrait page limit |

- **Font**: Arial or Helvetica, 5–7 pt minimum, 8 pt body
- **Line weight**: 0.25–1 pt
- **Format**: PDF or EPS preferred; TIFF at 300 DPI (halftone) or 600 DPI (line art)
- **Color mode**: RGB for screen; CMYK for print if required (check submission guidelines)

---

## Cell Press (Cell, Molecular Cell, Cell Reports, etc.)

| Layout | Width (in) | Width (mm) |
|--------|-----------|-----------|
| Single column | 3.35 | 85 |
| Double column | 6.85 | 174 |
| Max height | 9.45 | 240 |

- **Font**: Arial only, 6–8 pt
- **Format**: PDF, EPS, or TIFF (300/600 DPI)

---

## Science / AAAS

| Layout | Width (in) | Width (mm) |
|--------|-----------|-----------|
| Single column | 2.76 | 70 |
| 1.5 column | 4.49 | 114 |
| Double column | 5.67 | 144 |

- **Font**: Helvetica or Arial, 7 pt minimum
- **Format**: EPS or PDF

---

## IEEE Transactions / Journals

| Layout | Width (in) | Width (mm) |
|--------|-----------|-----------|
| Single column | 3.45 | 87.6 |
| Double column (full page) | 7.16 | 181.9 |

- **Font**: Times New Roman or Computer Modern (match paper font), 8–10 pt
- **Format**: PDF or EPS; PNG at 300 DPI acceptable for some venues
- **Note**: IEEE conference proceedings often use single-column format — confirm from template

---

## ACM (CHI, SIGCHI, SIGGRAPH, etc.)

| Layout | Width (in) | Width (mm) |
|--------|-----------|-----------|
| Single column | 3.33 | 84.6 |
| Double column | 7.00 | 177.8 |

- **Font**: Linux Libertine / Libertine or match ACM template, 8–9 pt
- **Format**: PDF

---

## Elsevier (Journal of X, NeuroImage, etc.)

| Layout | Width (in) | Width (mm) |
|--------|-----------|-----------|
| Single column | 3.27 | 83 |
| 1.5 column | 4.49 | 114 |
| Double column | 6.69 | 170 |
| Max height | 9.45 | 240 |

- **Font**: Arial, Times New Roman, or Courier; 8–10 pt
- **Format**: EPS or TIFF (300 DPI halftone, 600–1200 DPI line art)

---

## ACS (JACS, ACS Nano, etc.)

| Layout | Width (in) | Width (mm) |
|--------|-----------|-----------|
| Single column | 3.25 | 82.6 |
| Double column | 7.00 | 177.8 |
| Max height | 9.17 | 233 |

- **Font**: Arial or Helvetica; 8 pt minimum for labels; 6 pt absolute minimum
- **Format**: EPS, PDF, or TIFF (300–600 DPI)
- **Note**: TOC/abstract graphics: 3.25 × 1.77 in (82.6 × 45 mm)

---

## APS (Physical Review Letters, Physical Review X, etc.)

| Layout | Width (in) | Width (mm) |
|--------|-----------|-----------|
| Single column | 3.37 | 85.6 |
| Double column | 6.97 | 177.1 |

- **Font**: Computer Modern or Times; 8–10 pt
- **Format**: EPS, PDF

---

## Oxford University Press (Brain, Nucleic Acids Research, etc.)

| Layout | Width (in) | Width (mm) |
|--------|-----------|-----------|
| Single column | 3.35 | 85 |
| Double column | 7.01 | 178 |

---

## Springer (Scientific Reports, BMC journals, etc.)

| Layout | Width (in) | Width (mm) |
|--------|-----------|-----------|
| Single column | 3.35 | 85 |
| Double column | 6.93 | 176 |
| Max height | 9.41 | 239 |

- **Format**: PDF, EPS, or TIFF (300 DPI)

---

## Thesis / Dissertation (Generic A4 and US Letter)

| Layout | Width (in) | Width (mm) | Page |
|--------|-----------|-----------|------|
| A4, 2.5 cm margins | 6.69 | 170 | A4 |
| US Letter, 1 in margins | 6.50 | 165 | 8.5×11 in |
| Half-page figure (A4) | 3.35 | 85 | A4 |

- **Font**: Match thesis font (often Times New Roman 12 pt body → 10 pt figures)

---

## PowerPoint / Slides (for talks, NOT for journals)

> ⚠️ Slides use much larger fonts and sizes than papers — do NOT use paper dimensions for slides.

| Context | Width (in) | Height (in) |
|---------|-----------|-----------|
| 16:9 widescreen slide | 13.33 | 7.50 |
| Half-slide figure | 6.00 | 4.50 |
| Quarter-slide figure | 4.00 | 3.00 |

- **Font**: 18–24 pt minimum for labels; 28 pt for titles
- **Format**: PNG at 150–200 DPI; PDF if the figure is standalone

---

## Quick Formula Reference

```python
# Common widths as Python constants
NATURE_1COL  = 3.46   # 88 mm
NATURE_2COL  = 7.09   # 180 mm
IEEE_1COL    = 3.45   # 87.6 mm
IEEE_2COL    = 7.16   # 181.9 mm
ACS_1COL     = 3.25   # 82.6 mm
ACS_2COL     = 7.00   # 177.8 mm
ELSEVIER_1   = 3.27   # 83 mm
ELSEVIER_2   = 6.69   # 170 mm
THESIS_A4    = 6.69   # 170 mm
THESIS_USLTR = 6.50   # 165 mm

# Height options
GOLDEN_RATIO = 1.618
height = width / GOLDEN_RATIO   # landscape default
height = width                  # square (heatmaps, matrices)
height = width * 0.75           # 4:3 (classic)
height = width * 0.5625         # 16:9 (widescreen)
```
