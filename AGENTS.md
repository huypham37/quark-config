# Global Agent Rules

## General rules:
- DONOT EVER CREATE SUMMARY.md
## Tool Use:
- For read-only tool such as web-search, webfetch, read, grep, glob: Prioritise to use it in parallel as much as possible, but make sure the read and search are MUTUALLY EXCLUSIVE.

## Sub-agent spawning:
- Always pass `--no-store` when spawning sub-agents — sub-agent sessions are ephemeral and should not be persisted to disk.

```bash
quark --sub-agent --no-store --profile researcher --prompt "research the auth flow"
```

