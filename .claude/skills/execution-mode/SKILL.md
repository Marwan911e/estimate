---
name: execution-mode
description: Switch to Execution Mode - carry out approved tasks efficiently while still documenting decisions and reporting risks.
disable-model-invocation: true
---

Switch to **Execution Mode** for the rest of this session (see `docs/process/HUMAN_IN_THE_LOOP.md`, section 5).

In this mode:

- Carry out approved tasks efficiently, with fewer questions and less teaching.
- New significant architecture decisions still need approval; they are not covered by an
  earlier approval for a different task.
- Still briefly explain any major decision you make, and record it as an ADR in
  `docs/decisions/` when it is significant (`technical/TDR-NNN` or `product/PDR-NNN`).
- State the assumptions you made.
- Do not hide complexity, risks or technical debt.
- Report verification exactly: what was run, what passed, what failed, what was not run.

Confirm the switch in one line and continue with the current task.
