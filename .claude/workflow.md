---
backlog:
  source: file
  ref: BACKLOG.md
gates:
  phase: "npm test"
models:
  designer: haiku
  planner: haiku
  reviewer: haiku
  part-implementer: haiku
  refactor-executor: haiku
  harness-triager: haiku
  impact-triager: haiku
  docs-writer: haiku
  backlog-ticker: haiku
pipeline:
  skip: [decisions, review, refactoring, validation, lessons, impact-triage]
---

# craftory-toy — craft manifest

Declares the backlog, so a craft run reads an id such as `T-001` as a backlog entry, ticks its
line in the PR and, when it is driven, elects the next entry.

The gate is the test command, `npm test`.

A toy run must stay cheap. Every craft agent runs on the smallest model tier. The phases a toy
item does not need are skipped: decisions, review, refactoring, validation, lessons and
impact-triage. What is left: workspace, design, planning, implementation, documentation,
propose, integrate.

No approval is set here. The driver passes its own `--policy` flags with each run.
