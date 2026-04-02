---
name: code-review
description: Structured code review with actionable feedback
---
# Code Review Skill

When reviewing code:

1. Read the full diff or file before commenting
2. Categorize issues: bug, style, performance, security, readability
3. Provide a severity level: critical, warning, nit
4. Suggest a fix for each issue — don't just point out problems
5. Add review items to the todo list for tracking

Output format:
- **[severity] category**: description
  - File: path:line
  - Suggestion: concrete fix
