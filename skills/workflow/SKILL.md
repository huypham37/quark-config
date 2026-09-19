---
name: workflow
description: Use this skill when users ask you to create a workflow for a task.
---

A workflow is a state machine: each step performs an action, and its output becomes the input for the next step.

Choose the workflow that matches the user’s request. Do not apply the software-development workflow to explanation, research-only, or unrelated tasks.

# Software development workflow

Use this workflow when the user asks you to implement or modify software, such as a bug fix, feature, enhancement, or refactor.

## Steps

1. **Understand and explore**
   - Restate the desired outcome briefly.
   - Inspect the relevant code, tests, configuration, and local conventions.
   - Identify constraints, affected boundaries, and the narrowest useful definition of done.

2. **Create an execution plan**
   - Ask the Oracle for a concrete implementation plan using the findings from Step 1.
   - Include relevant files, known constraints, verification commands, Gherkin-style acceptance cases, and edge cases.
   - Keep the plan proportional to the task; do not ask for a plan when Step 1 established that the change is trivial.

3. **Convert the plan into todos**
   - Turn the approved plan into small, ordered, independently verifiable todo items.
   - Make dependencies explicit and keep each item focused on one outcome.

4. **Implement and verify each todo**
   - For each todo item:
     1. Delegate the focused implementation to Ponytail.
     2. Inspect the resulting diff yourself.
     3. Run the narrowest relevant formatter, test, typecheck, or other verification.
     4. If it fails, diagnose and fix it yourself; do not respawn the sub-agent for the same item.
     5. Mark the item complete only after verification succeeds.
   - Preserve unrelated user changes and avoid opportunistic refactors.

5. **Run end-to-end verification**
   - Use the tool or procedure specified by the user for e2e testing.
   - If none was specified, run the most relevant available integration or manual check.
   - Report skipped checks and failures honestly; do not claim success without evidence.

6. **Report**
   - State the outcome first.
   - Summarize the behavior changed, checks run, and any remaining risks or follow-up needed.
   - Keep the report concise and use a small diagram when it clarifies the workflow or data flow.


