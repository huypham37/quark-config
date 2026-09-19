---
name: technical-diagram
description: Use this skill when user asks you to create black-and-white retro technical diagrams inspired by OCR/terminal-era computer science handouts. Use when Codex needs to build HTML/SVG diagrams, educational technical visuals, binary/base-conversion charts, low-level computing diagrams, schematics, or precise reference/explanation layouts with OCR-style monospace typography, square geometry, thin rules, and spacious black-white composition.
---

# Reference:

Refer to ./arreference.html for the real file.


# Retro Technical Diagram

Create diagrams that feel like vintage computer science handouts: precise, minimal, monochrome, and mechanical.

## Visual Language

Use:

- black and white only
- OCR-style monospace font
- thin straight lines
- square corners
- table grids
- right-angle connector lines
- small consistent typography
- generous empty space

Avoid:

- rounded cards
- gradients
- shadows
- colorful palettes
- decorative icons
- soft blob shapes
- oversized hero typography

## Font

Prefer this stack:

```css
font-family: "OCR A Std", "OCR A Extended", "OCR-A BT", "Courier New", monospace;
```

Use font sizes around:

```text
headers: 18px-20px
body labels: 17px-19px
small notes: 16px-18px
```

Keep typography consistent. Do not use large display text.

## Shapes

Prioritize rectilinear forms:

```text
rectangle
grid
line
right-angle path
arrow
filled square
```

Use filled black rectangles only for emphasis, such as active bits, selected states, or key values.

## Spacing

Use spacious composition:

```text
large gap between diagram groups
even row rhythm
wide connector paths
clear margins
no crowded labels
```

Good structure:

```text
[ reference table ]        [ worked example ]
```

The left side can define the system. The right side can explain one example.

## Line Style

Use sharp mechanical strokes:

```css
stroke: #222;
stroke-width: 1px-1.5px;
stroke-linecap: square;
stroke-linejoin: miter;
```

Avoid rounded line caps unless the source style clearly uses them.## Box And Square Sizing

Use square modules as the basic unit.

Small cells:
- 36px-44px square
- best default: 40px

Medium diagram boxes:
- 80px-96px square
- best default: 88px

Large containers:
- size from content, but keep inner padding about 24px-36px

Spacing between repeated squares:
- 20px-28px
- best default: 24px

Stroke:
- 1px-1.5px

## Output

Prefer standalone HTML with inline SVG.

Keep code minimal. Generate repeated labels from data when possible instead of hardcoding every row.

Before finishing, check:

- text does not overlap
- rows align evenly
- connectors point to the correct labels
- black emphasis cells are meaningful
- the diagram still works in pure black and white
