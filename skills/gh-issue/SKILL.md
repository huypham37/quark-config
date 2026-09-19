---
name: gh-issue
description: Use this skill when user's task is about github-issues. 
metadata:
  tool: gh-cli
  workflow: github-issues
---

## General Rules

- Use `gh issue` CLI commands to manage GitHub issues
- Create atomic, focused issues that address single concerns
- Investigate and report findings — do NOT include implementation plans
- Guide users to break complex tasks into smaller sub-issues
- **NEVER** create new GitHub labels/tags — use only the existing labels defined in this skill (see [Labels](#labels))
- Propose the gh issue to user before actually creating it.

## Labels

### complexity

Estimates the implementation effort:

| Label | Description |
|---|---|
| `complexity:low` | Single file, straightforward change (typo, config, one-liner) |
| `complexity:medium` | Multiple files or moderate logic changes |
| `complexity:high` | Cross-cutting change, new component, or significant refactor |
| `complexity:critical` | Architectural change, new subsystem, or multi-sprint effort |

### impact

Estimates the effect on the system and users:

| Label | Description |
|---|---|
| `impact:low` | Cosmetic, minor edge case, internal cleanup |
| `impact:medium` | Noticeable improvement, non-critical bug fix |
| `impact:high` | Major feature, critical bug fix, security patch |
| `impact:critical` | System-wide change, breaking change, data integrity |

## Content Guidelines

### Investigate and report, no plans
Issues should contain investigation findings, not implementation plans:
- Summarize the problem and its root cause
- Reference relevant files, logs, and evidence
- Do NOT prescribe how to fix the issue — just report what's wrong

### Always include relevant files
Before creating an issue, **search the codebase** (using grep, finder, or glob) to identify ALL files related to the issue. List them with line numbers and a short description of why each is relevant.
- Do NOT guess file paths — verify they exist
- Include files that will need changes AND files that provide context
- Use a table format: `| File | Line | Why it's relevant |`

### Acceptance Criteria / test scenarios
When useful, include 2-4 concrete scenarios to test the issue in plain language or Gherkin-style bullets:
- Given / When / Then scenarios are encouraged
- Cover happy path, edge case, and failure case when relevant
- Keep them short and directly tied to the requested behavior
- Use this especially for UI, tool behavior, and bug-fix issues

## Request decomposition

When a user asks to create an issue that is:
- Too broad (e.g., "Refactor authentication system")
- Multi-component (e.g., "Add login, signup, and password reset")
- Vague (e.g., "Improve performance")

**STOP** and ask the user questions like:
- "This task touches multiple areas. Can we break it into smaller issues? For example: [suggest 2-3 atomic sub-issues]"
- "What's the highest priority piece we should tackle first?"
- "Should we create separate issues for [X], [Y], and [Z]?"

## Naming convention

Always name the gh issue in this format:

```
issue-<issue-number>-<issue-title>
```

## gh CLI usage

Always use `gh issue create` with these patterns:

```bash
# Interactive creation (preferred for gathering info)
gh issue create --title "Title" --body "Body content"

# List issues
gh issue list

# View issue details
gh issue view <number>

# Close issue (only when user requests)
gh issue close <number>
```

## Examples

### ❌ Bad: Non-atomic issue
```
Title: Refactor authentication and add new features
Body: We need to refactor the auth system, add OAuth support, 
improve error handling, and update the UI.
```

### ✅ Good: Atomic issues
```
Issue 1:
Title: Extract authentication logic into separate service layer
Body:
**Goal:** Move auth logic from controllers into dedicated service for better testability

**Findings:** Auth logic is mixed into UserController, making it untestable and tightly coupled.

**Affected files:**
- `src/controllers/UserController.ts`
- `src/services/auth/AuthService.ts` (new)

---

Issue 2:
Title: Add OAuth provider interface for future integrations
Body:
**Goal:** Define contract for OAuth providers before implementing specific providers

**Findings:** No OAuth provider abstraction exists; each integration would require duplicate boilerplate.

**Affected files:**
- `src/types/oauth.ts` (new)

**Dependencies:**
- Should be done after #[previous issue number]
```

