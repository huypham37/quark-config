---
name: agent-skill-instruction
description: Use this skill when users request to make a new skill.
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

## File Structure

```
---
name: ...
description: When to use me 
- DOs: (Optional)
- DONTs: (Optional)
---
## Instructions   ← rules and constraints

## Workflow / Steps: Optional  ← ordered steps or patterns

## Examples          ← good vs bad, or concrete usage
```

---

## Instructions

### 1. One skill, one domain
Each skill handles ONE task domain. Don't bundle unrelated workflows into one skill.

# Bad
description: helps with tasks

# Good
description: Use this skill when user askes to manages GitHub issues via gh CLI.
```

### 3. Be explicit about constraints
State what the skill should NOT do. Negative rules prevent the agent from drifting.

```markdown
- **NEVER** create GitHub labels
- Do NOT summarize after task completion
```


### 2. Description instructions:

- To write description, always write it in this format:

"Use this skill when" + [the scenario users asking to create skill]

- Keep the skill description simple, minimal without adding additions that user do not explicitly ask for.

Examples:

1. "Use this skill when users asking to explain to them the concepts of kubernetes"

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
| Keep `description` under 15 words | Faster, more accurate skill matching, less token consumption |
| Avoid prose-heavy steps | Agents follow bullet lists more reliably than paragraphs |
| Version your constraints explicitly | e.g., "only close issue after manual test passes" |
---

## Anti-patterns

- Writing a skill as a general-purpose catch-all
- No examples — agent will hallucinate its own interpretation
- Mixing tool-specific steps with domain logic in the same section
---

