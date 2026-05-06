---
name: gh-issue
description: Use this skill when user's task is about github-issues. 
metadata:
  tool: gh-cli
  workflow: github-issues
---

## What I do

- Use `gh issue` CLI commands to manage GitHub issues
- Create atomic, focused issues that address single concerns
- Include short, actionable implementation plans in issue descriptions
- Guide users to break complex tasks into smaller sub-issues
- **NEVER** create or use GitHub labels/tags
- When creating a new issue, check `./specs/epics.json` and reference the matching epic ID/title in the issue body. If no related epic exists, ask the user to create one before filing the issue.
- When creating a new issue, use question tool to ask user if he agrees with the draft, the tags, the priority. 

## When to use me

Use this skill when:
- Creating new GitHub issues
- The user requests issue creation or task tracking
- A task seems too large and needs decomposition

## Core principles

### 1. Atomic issues only
Each issue should address ONE specific, implementable concern. If an issue requires multiple distinct changes or affects multiple components, it should be broken down.

### 2. No tags/labels
Do NOT create, suggest, or apply any GitHub labels or tags. Only work with existing tags.

### 3. Short plans, not novels
Include a concise implementation plan in the issue body:
- 3-5 bullet points maximum
- Focus on "what" needs to be done, not verbose "how"
- List key files or components involved
- Note any dependencies
- Add a short **Acceptance Criteria** section when the behavior is user-facing or subtle

### 3.5 Always include relevant files
Before creating an issue, **search the codebase** (using grep, finder, or glob) to identify ALL files related to the issue. List them with line numbers and a short description of why each is relevant.
- Do NOT guess file paths — verify they exist
- Include files that will need changes AND files that provide context
- Use a table format: `| File | Line | Why it's relevant |`

### 3.1 Acceptance Criteria / test scenarios
When useful, include 2-4 concrete scenarios to test the issue in plain language or Gherkin-style bullets:
- Given / When / Then scenarios are encouraged
- Cover happy path, edge case, and failure case when relevant
- Keep them short and directly tied to the requested behavior
- Use this especially for UI, tool behavior, and bug-fix issues

### 4. Request decomposition
When a user asks to create an issue that is:
- Too broad (e.g., "Refactor authentication system")
- Multi-component (e.g., "Add login, signup, and password reset")
- Vague (e.g., "Improve performance")

**STOP** and ask the user questions like:
- "This task touches multiple areas. Can we break it into smaller issues? For example: [suggest 2-3 atomic sub-issues]"
- "What's the highest priority piece we should tackle first?"
- "Should we create separate issues for [X], [Y], and [Z]?"

## Issue structure template

```
**Goal:** [One sentence describing what needs to be done]

**Plan:**
- [ ] [Specific action 1]
- [ ] [Specific action 2]
- [ ] [Specific action 3]

**Relevant files:**

| File | Line | Why |
|---|---|---|
| `path/to/file1.ts` | L42 | Current implementation that needs changing |
| `path/to/file2.ts` | L15 | Related dependency |

**Dependencies:** 
- Requires #123 to be completed first (if applicable)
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

**Plan:**
- [ ] Create AuthService class in services/auth
- [ ] Move login/logout logic from UserController
- [ ] Update tests to use new service
- [ ] Update controller routes to call service methods

**Affected files:**
- `src/controllers/UserController.ts`
- `src/services/auth/AuthService.ts` (new)

---

Issue 2:
Title: Add OAuth provider interface for future integrations
Body:
**Goal:** Define contract for OAuth providers before implementing specific providers

**Plan:**
- [ ] Create IOAuthProvider interface
- [ ] Define required methods (authorize, getToken, getUserInfo)
- [ ] Add type definitions for OAuth responses

**Affected files:**
- `src/types/oauth.ts` (new)

**Dependencies:**
- Should be done after #[previous issue number]
```
## Common patterns/ workflow

### When user says "create an issue for..."
- Analyze the request first
- If complex, propose breakdown before creating anything
- Wait for user confirmation

### When listing issues
Use `gh issue list` with helpful filters:
```bash
gh issue list --state open
gh issue list --limit 20
gh issue list --assignee @me

```


### When issue is done or when user say commit for that issue:

- Check the acceptance criterias
- Check mark, and only close the issue when the manual test is done by you or the user, move it to done.

### When a commit or pull request was NOT triggered by the user

The agent detected changes (e.g. from a tool, hook, automated step, or side-effect of another action) that could be committed or pushed — but the user has not explicitly said "commit", "push", or "create a pull request". The changes exist in the working tree or staging area without a direct human instruction to persist them.
