---
name: code-review
description: Use this skills when user asks for code review
metadata: 
  workflow: code-review
---

## When to use me

- User asks to review a file, diff, or PR
- Before committing or merging changes
- After implementing a feature or fix

---

## Review order

1. **Understand intent** — what is this code supposed to do?
2. **Correctness** — does it do that correctly?
3. **Security** — does it introduce vulnerabilities?
4. **Edge cases** — what inputs or states could break it?
5. **Readability** — is the logic clear without over-explaining?
6. **Minimalism** — is there dead code, redundancy, or over-engineering?

---

## Issue format

```
[severity] category: short description
  File: path/to/file.ts:42
  Why: explain the risk or problem
  Fix: concrete suggestion
```

**Severity levels:**
- `critical` — bug, data loss, security hole; must fix
- `warning` — likely problem or fragile assumption; should fix
- `nit` — style or minor clarity; optional

**Categories:** `bug` · `security` · `logic` · `edge-case` · `style` · `dead-code`

---

## Security checklist (always scan)

- [ ] User input used in shell, SQL, or eval without sanitization
- [ ] Secrets or credentials hardcoded or logged
- [ ] Auth/permission checks missing or bypassable
- [ ] Unsafe deserialization or file path traversal
- [ ] Dependency with known vulnerability

---

## Constraints

- Read the full file or diff before commenting — no partial reviews
- Every issue must include a concrete fix, not just a complaint
- Do NOT rewrite code that wasn't part of the change
- Do NOT comment on formatting if a linter handles it
- Do NOT add suggestions beyond the scope of what changed
