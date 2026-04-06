---
name: agent-skill-instruction
description: Guide for creating well-structured agent skills (SKILL.md files)
metadata:
  standard: SKILL.md
---

## What is a Skill?

A skill is a `SKILL.md` file inside a named directory under `~/.config/quark/skills/`. It gives the agent a structured, reusable workflow for a specific task domain.

```
skills/
└── my-skill/
    └── SKILL.md
```

---

## Required Fields (frontmatter)

```yaml
---
name: skill-name          # kebab-case, matches directory name
description: one-liner    # used by agent to decide when to load this skill
---
```

## Optional Fields

```yaml
metadata:
  tool: gh-cli            # primary tool this skill uses
  workflow: github-issues # workflow category label
```

---

## File Structure

```
---
name: ...
description: ...
metadata: ...       # optional
---

## What I do         ← scope boundary (what this skill handles)

## When to use me    ← trigger conditions

## Core principles   ← rules and constraints

## Workflow / Steps  ← ordered steps or patterns

## Examples          ← good vs bad, or concrete usage
```

---

## Core Principles

### 1. One skill, one domain
Each skill handles ONE task domain. Don't bundle unrelated workflows into one skill.

### 2. Trigger description matters
The `description` field is what the agent uses to decide whether to load the skill.
Be specific — vague descriptions cause missed or wrong activations.

```yaml
# Bad
description: helps with tasks

# Good
description: manages GitHub issues via gh CLI with atomic, label-free issue creation
```

### 3. Be explicit about constraints
State what the skill should NOT do. Negative rules prevent the agent from drifting.

```markdown
- **NEVER** create GitHub labels
- Do NOT summarize after task completion
```

### 4. Include CLI/tool patterns
If the skill uses a tool or CLI, show exact usage patterns.

```bash
gh issue create --title "Title" --body "Body"
gh issue list --state open
```

### 5. Examples are load-bearing
Always include at least one ✅ good and one ❌ bad example. Agents learn from contrast.

---

## Best Practices

| Practice | Why |
|---|---|
| Use `kebab-case` for name and directory | Consistent resolution |
| Keep `description` under 15 words | Faster, more accurate skill matching |
| Add a `## When to use me` section | Prevents skill from loading in wrong context |
| Add a `## Common patterns` section | Gives agent ready-made recipes |
| Avoid prose-heavy steps | Agents follow bullet lists more reliably than paragraphs |
| Version your constraints explicitly | e.g., "only close issue after manual test passes" |

---

## Anti-patterns

- Writing a skill as a general-purpose catch-all
- Duplicating instructions already in `AGENTS.md` or a profile
- Leaving `description` generic (triggers on everything or nothing)
- No examples — agent will hallucinate its own interpretation
- Mixing tool-specific steps with domain logic in the same section

---

## Registration

After creating the skill, register it in `config.yaml` under the relevant profile:

```yaml
profiles:
  coder:
    skills: [gh-issue, my-new-skill]
```

Only profiles that list the skill will load it.
