---
name: teaching-with-interactive-visuals
description: "Teaches technical concepts by building self-contained interactive HTML files where motion, live readouts, and direct manipulation carry the explanation instead of walls of text. Use whenever a learner asks to understand how something works (rendering, networking, algorithms, protocols, math) and would benefit from seeing it move and reacting to their input. Especially indicated when the user says things like 'show me graphically', 'with animation', 'less text more motion', 'I want to see it', or rejects slide-style/text-heavy explanations."
---

# Teaching With Interactive Visuals

## Purpose

Replace text-heavy slide-style explanations with **single-purpose interactive HTML pages** that the learner opens in a browser and manipulates. Each page covers exactly **one concept**. The agent acts as a tutor: builds the page, points the learner at one or two specific things to try, asks a checking question, then builds the next page based on the response.

This skill assumes you are also operating under the `teaching` skill's conventions (one concept per response, motivation before mechanics, dialogue not essay). This skill specifies **how to render those concepts as interactive HTML** instead of prose.

## When To Use

- The learner explicitly asks for graphical / animated / interactive explanation
- The learner pushes back against text walls or "slide deck" style
- The concept involves **transformation, motion, or numerical relationships** (rendering pipelines, coordinate systems, signal flow, state machines, layout, scaling, animation curves, networking handshakes, sorting, etc.)
- The learner's stated goal involves building tools/agents that need a numerical or spatial mental model

## When NOT To Use

- Pure conceptual / philosophical questions where there is nothing to manipulate
- Questions that need a single sentence answer
- Tasks that are not about teaching (debugging, code review, writing prose)

## Core Rules

1. **Open with an explicit objective.** Every page must start with an objective box (right under the header) that states, in one or two sentences, *"After this you'll understand X"* — and inline-defines any term the learner doesn't already own from a previous page. The objective is a contract: it tells the learner what they get if they engage with the page. No page ships without one.
2. **Never reuse a term in prose unless an earlier page named it as a keep-it term.** If a concept is going to be used again later (e.g. "vector outline", "coverage", "atlas"), the page that introduces it must explicitly label it as a term to keep, in plain words, the first time. Don't smuggle vocabulary in via diagram captions and then assume ownership.
3. **One concept = one HTML file.** Never cram two concepts into one page.
4. **Motion or interaction must carry the meaning.** If the page works equally well as a screenshot, you failed. The learner must move a slider, hover, scroll, click a toggle, or watch an autoplay reveal — and *something numeric or visual must change in response*.
5. **Animations must be visibly slow and looping.** Default to ~80–200ms per discrete step, with a clear ~1.5–2s pause before each loop restart. The learner should be able to follow each step without pausing. Always include a Pause and a Restart button.
6. **Scale up so labels don't collide.** Pick grid cell sizes, font sizes, and spacing assuming the learner is *reading*, not glancing. If two labels could overlap at any animation state, the page is too dense — make it bigger.
7. **Numbers are first-class citizens.** Live readouts (monospace, tabular numerics, color-coded) showing values changing are the strongest teaching tool. Always prefer "watch this number change" over "imagine that".
8. **Self-contained, zero dependencies.** Every file opens directly with `file://`. No build step, no npm, no external CDNs, no external fonts. Inline CSS and JS in `<style>` and `<script>` tags inside one HTML file.
9. **One question at the end.** After delivering the file, point the learner at 1–3 specific things to try, then ask exactly one checking question. Do not move on until they answer.
10. **Back up when they ask "what is X?".** If the learner asks about a term you used, *stop* and build a tiny focused page for just that term. Do not keep advancing.
11. **Number files in order.** `01-pipeline.html`, `02-origin.html`, `03-dpr.html`, … inside a topic folder like `<workspace>/<topic>-tutorial/`. The numbering shows the learning path. Use sub-letters (`03a`, `03b`, `03c`) for focused detour pages triggered by a "what is X?".

## Workflow

### 1. Anchor (one short message, no file)
Ask the learner two things in plain text:
- What do they already know about the topic?
- What is the practical reason they want to learn it (be specific)?

Do not build anything yet.

### 2. Frame the journey (one short message, no file)
2–4 sentences naming the phases you'll cover. Tell them you'll build interactive pages, one per concept, and that they should react after each one.

### 3. Build the overview page
First HTML file is **always an overview** of the whole topic — usually a horizontal row of stages/components with arrows between them, autoplaying with pause/step controls. This gives the learner a map.

### 4. After each page
- Send a single short message containing:
  - A `file://` link to the file (use the file-link convention)
  - 1–3 specific things to try, numbered
  - Exactly one checking question or a "pick A or B" branch
- Wait for the learner's response. **Do not** preemptively build the next file.

### 5. Respond to the learner
- If they got it: build the next concept's page.
- If they ask "what is X?" → drop everything, build a small focused page for X, then resume.
- If they pick a direction (A or B): follow it.
- If they push back on style/format: adapt immediately.

### 6. File location
Create files at `<workspace_root>/<topic>-tutorial/NN-concept.html`. Create the folder once with `mkdir -p` before the first file.

## Visual Design System

Every file in a tutorial set must share the same look. Use these tokens verbatim:

```css
:root {
  --bg:      #0a0a0f;   /* page background */
  --panel:   #12131a;   /* card / panel background */
  --panel2:  #161824;   /* nested / inset background */
  --line:    #1f2230;   /* borders, dividers */
  --ink:     #e6e8ef;   /* body text */
  --dim:     #6b7080;   /* secondary text, labels */
  --accent:  #5cc8ff;   /* primary accent (cyan) — structure, primary numbers */
  --accent2: #ffb86b;   /* secondary accent (orange) — values, attributes */
  --good:    #7be495;   /* string values, positive */
  --pink:    #ff7ab6;   /* live cursor, layers, "current" indicator */
}
```

**Typography**
- Body: `ui-sans-serif, system-ui, -apple-system, "Inter", sans-serif`
- Code & numbers: `ui-monospace, "SF Mono", Menlo, monospace`
- Use `font-variant-numeric: tabular-nums` on every changing number so digits don't jiggle.
- Text sizes: title 18px, section heading 14–15px, body 13px, label 11px uppercase letter-spaced 1–1.2px, code/readout 11.5–12px.

**Spacing & shape**
- Panels: `border-radius: 10–12px`, `border: 1px solid var(--line)`, `background: var(--panel)`, padding 16–20px.
- Inset elements (frames, stages): radius 6–8px, background `var(--panel2)`.
- Outer page padding: 24–32px horizontal.
- Gaps between cards in a row: 14–18px.

**Active / focused state**
- Highlight a current/active card with `border-color: var(--accent)`, a slight `transform: translateY(-2px)`, and a soft glow `box-shadow: 0 8px 30px -10px rgba(92,200,255,0.25)`.
- Transitions: 0.3–0.5s `ease` for opacity/transform; 0.05–0.15s linear for things that follow input (cursor, slider).

**Numbers / readouts**
- Place in a monospace block with rows of `key (dim) | value (ink/accent)`. Right-align values. Group by section with a small uppercase label in `--accent`.

**Code coloring**
- Tags / structure: `--accent`
- Attributes / keys: `--accent2`
- String values: `--good`
- Plain text / values: `--ink`

**Backgrounds that teach**
- Faint pixel grid: `linear-gradient(to right, rgba(92,200,255,0.05) 1px, transparent 1px)` × both axes, with `background-size` that *means something* (e.g. equals one device pixel).

## Layout Patterns (pick the right one)

| Concept type | Layout |
|---|---|
| Pipeline / sequential transformation | Horizontal row of N "stage" panels with `→` arrows between, autoplay highlights one at a time |
| Cross-device / cross-config comparison | `grid-template-columns: repeat(N, 1fr)` of identical panels, one shared control (slider/toggle) drives all of them |
| Coordinate systems / spatial concepts | One large stage panel + floating readout in top-right corner showing live numbers, axes drawn on the stage |
| Scale / zoom / hidden detail | Two-column section: explanation+toggles on the left, "magnifier" preview on the right |
| Scrolling / viewport relationships | Make `body` deliberately tall (`min-height: 200vh`) so the user can actually scroll, then react to `scroll` events |

## Interactive Primitives (reuse these)

**Stage row with autoplay/pause/step**
- `setInterval` advances index, JS toggles `.active` class; CSS does the highlight.
- Controls: `◀ Step` / `⏸ Pause` ↔ `▶ Play` / `Step ▶`.

**Single slider drives multiple panels**
- One `<input type="range">` updates a CSS custom property on each panel: `panel.style.setProperty('--offset', v)`. Each panel uses `transform: translateX(calc(var(--offset) * 1px))`.
- This is the cleanest way to demonstrate "same input, different result."

**Live readout panel**
- Absolutely positioned in a stage corner. Background `rgba(10,10,15,0.85)` with `backdrop-filter: blur(6px)`. Updates on `mousemove`, `scroll`, or `input` events.

**Toggle group**
- Buttons styled like `--panel2` with `--line` border. Active state: background `--accent`, text `#001a2a`. Set via JS `.classList.toggle('on', ...)`.

**Magnifier / pixel grid**
- A `display: grid` with `grid-template-columns: repeat(N, Mpx)` filled with N² divs. Toggle N to show DPR-style scaling.

**Crosshair following cursor**
- Two absolutely-positioned 1px-thick divs (one full-width, one full-height) updated on `mousemove` to show coordinate.

## File Template

Use this as the starting skeleton for every page. Copy, rename, customize the body.

```html
<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8" />
<title>CONCEPT NAME — short tagline</title>
<style>
  :root {
    --bg:#0a0a0f; --panel:#12131a; --panel2:#161824; --line:#1f2230;
    --ink:#e6e8ef; --dim:#6b7080;
    --accent:#5cc8ff; --accent2:#ffb86b; --good:#7be495; --pink:#ff7ab6;
  }
  * { box-sizing: border-box; }
  html, body {
    margin: 0; padding: 0; background: var(--bg); color: var(--ink);
    font-family: ui-sans-serif, system-ui, -apple-system, "Inter", sans-serif;
    -webkit-font-smoothing: antialiased;
  }
  header { padding: 24px 32px 8px; }
  header h1 { font-size: 18px; margin: 0; font-weight: 600; }
  header .sub { color: var(--dim); font-size: 13px; margin-top: 4px; }

  .objective {
    margin: 14px 32px 0;
    padding: 14px 16px;
    background: var(--panel2);
    border-left: 3px solid var(--accent);
    border-radius: 6px;
    font-size: 13px;
    line-height: 1.55;
  }
  .objective .label {
    font-size: 11px; color: var(--accent);
    text-transform: uppercase; letter-spacing: 1.2px;
    margin-bottom: 6px;
  }
  .objective b { color: var(--ink); }

  .panel {
    background: var(--panel); border: 1px solid var(--line);
    border-radius: 12px; padding: 16px;
  }
  .mono { font-family: ui-monospace, "SF Mono", Menlo, monospace;
          font-variant-numeric: tabular-nums; }
  .label { font-size: 11px; color: var(--dim);
           text-transform: uppercase; letter-spacing: 1.2px; }
</style>
</head>
<body>

<header>
  <h1>CONCEPT NAME</h1>
  <div class="sub">one-sentence tagline of what to do here</div>
</header>

<div class="objective">
  <div class="label">Objective</div>
  After this you'll understand <b>X</b>. Inline-define any term that wasn't named as a keep-it term on a previous page.
</div>

<!-- ... interactive content ... -->

<script>
  // ... interaction logic ...
</script>
</body>
</html>
```

## Reference Examples

These existing files in this workspace are canonical examples. Read them before building a new page in the same family:

- `web-rendering-tutorial/01-pipeline.html` — autoplaying horizontal stage row with arrow connectors. Reference for the **pipeline / overview** layout.
- `web-rendering-tutorial/02-origin.html` — single stage with axes, live cursor crosshair, floating readout, deliberately tall body for scroll. Reference for the **coordinate-system / live-readout** layout.
- `web-rendering-tutorial/03-dpr.html` — slider-driven side-by-side comparison plus a magnifier toggle in the same file. Reference for the **comparison + zoom** layout.

## Communication Pattern (how messages around the file should read)

After creating a file, send a short message structured like this:

```
Open it:

[file-link]

**What to try (in order):**
1. Specific action.
2. Specific action.
3. Specific action — watch [exact thing that changes].

The key insight: [one sentence].

**Quick check before we go on:**
[One specific question that requires the learner to apply, not just recall, what they just saw. Or: "(A) ... or (B) ..." for branching.]
```

Do **not** add a long recap, do **not** preempt the next concept, do **not** dump three questions.

## Anti-patterns

- ❌ Building a single huge page covering everything ("all about CSS!"). Split into one-concept files.
- ❌ Static content rendered as HTML (just because it's an HTML file). If nothing moves or reacts, write prose instead.
- ❌ Using a charting library, framework, or external CSS. Vanilla only — these files must work offline forever.
- ❌ Three colors of accent fighting for attention. Use the token palette; max two accents per panel.
- ❌ Skipping the question at the end. The dialogue is what makes it teaching, not lecturing.
- ❌ Continuing past a "what is X?" question. Always back up and build a focused mini-explainer.
- ❌ Building file N+1 before the learner reacted to file N.
- ❌ **Diving straight into mechanics with no objective box.** The learner should never have to read three paragraphs of prose to figure out what they're supposed to learn from the page.
- ❌ **Reusing a term in body prose that was only shown as a diagram caption / step label on a prior page.** A term shown on a diagram is not yet "owned" by the learner — name it explicitly the first time it must be remembered.
- ❌ **Animations that fly by.** If the step interval is under ~80ms or there's no pause between loop iterations, the learner can't follow. Slow down.
- ❌ **Cramming a page so tightly that two labels overlap or numbers crowd each other.** Make panels bigger or split.

## Checklist Before Sending A File

- [ ] **Objective box at the top** stating "After this you'll understand X" + inline definitions of any not-yet-owned terms
- [ ] Exactly one concept on the page
- [ ] Every term used in prose was either named on an earlier page or is defined in this page's objective box
- [ ] Something moves, updates, or responds to input
- [ ] Animation step ≥ ~80ms and loop has a visible pause; Pause + Restart buttons present
- [ ] Labels and numbers don't collide at any animation state — page is scaled up enough to read
- [ ] Live numbers somewhere (if numbers are relevant to the concept)
- [ ] Color tokens from the palette only
- [ ] Opens cleanly with `file://` (no external requests)
- [ ] Numbered filename inside the topic folder
- [ ] Message after the file is short, has 1–3 numbered things to try, and ends with one question
