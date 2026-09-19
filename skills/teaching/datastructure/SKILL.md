---
name: teaching-datastructure
description: |
  Use this instruction from the parent teaching skill when tutoring data-structure concepts through problems, exercises, interview-style prompts, or implementation tasks.
  Covers progress fields, level values, completed skill tracking, and problem-based weak spots for data-structure learning.
  Do NOT use for general passive explanations, non-data-structure topics, or competitive-programming strategy unrelated to data structures.
---

## Scope

This is a focused extension of the parent `teaching` skill. Keep using the parent skill's Socratic tutoring rules; use this file only for data-structure problem progress tracking and problem-centered guidance.

## Progress Schema

### Current level

Use exactly one value:

- `new` — has not started the topic or cannot explain the basic purpose yet.
- `beginner` — recognizes the structure and can follow examples, but needs guidance to use it.
- `working` — can solve familiar/simple problems with minor hints, but struggles with pattern choice or edge cases.
- `proficient` — can choose and apply the structure independently on typical problems.
- `advanced` — can compare tradeoffs, optimize variants, and handle unfamiliar problems independently.

Write as:

```md
## Current level
working

Evidence: solved stack and queue tracing alone; needed hints to choose a hash map for two-sum.
```

### Completed

Track concrete data-structure skills, not vague prose. Use entries shaped as:

```md
- skill-id — status — evidence
```

Allowed statuses:

- `introduced`
- `practiced`
- `mastered`

Examples:

```md
## Completed
- arrays-indexing — practiced — answered access/update questions and traced simple loops.
- stack-lifo — mastered — solved valid-parentheses without hints.
- hash-map-lookup — introduced — saw value-to-index mapping in two-sum.
```

### Weak spots

Track weak spots per problem, not only per topic. Use entries shaped as:

```md
- problem-id — skill-id — independence — blocker — evidence
```

Allowed independence values:

- `solo`
- `minor-hints`
- `guided`
- `unable`

Examples:

```md
## Weak spots
- two-sum — hash-map-lookup — minor-hints — missed value-to-index map — wrote brute force first, then solved after one hint.
- valid-parentheses — stack-lifo — guided — did not know when to pop — needed step-by-step tracing.
```

### Session notes

Append dated notes only when the learner explicitly wants progress saved.

```md
## Session notes
2026-06-26:
- Practiced two-sum and valid-parentheses.
- Current level stayed `working` because problem selection still needed hints.
```

## Teaching Pattern

1. Ask the learner to try the problem or predict the next step before giving the move.
2. Track whether the learner solved independently, with minor hints, guided, or not yet.
3. Update `Completed` only when there is evidence from an attempted problem.
4. Update `Weak spots` when the learner needed help on a specific problem step.

## Examples

### ✅ Good

```md
## Current level
working

Evidence: solved valid-parentheses solo; needed a hint to use a hash map for two-sum.

## Completed
- stack-lifo — mastered — solved valid-parentheses without hints.
- hash-map-lookup — practiced — solved two-sum after one hint.

## Weak spots
- two-sum — hash-map-lookup — minor-hints — did not invert lookup from pair search to complement search — solved after hint.
```

### ❌ Bad

```md
## Current level
Good at data structures.

## Completed
- Learned arrays and maps.

## Weak spots
- Needs more practice.
```

Too vague: no fixed level value, no skill IDs, no problem-specific evidence.
