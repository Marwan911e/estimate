# Changelog

## [Unreleased]
- Drills now have 8, 10 or 12 questions, chosen by the user (before: 6).
- Limited each Drill to 6 spare turns for repeated questions and "Previous question".
- Added login (own accounts), Goal, single-technology Drills, evaluation and Skill Card on PostgreSQL + Flyway (PDR-003 proposal); replaces the `/api/interview` mini-app endpoints.
- Merged `dev` (engineering docs) into the feature branch.
- Added `docs/brainstorming.md` and TDR-006 (proposed); rewrote the backlog.
- Added `CLAUDE.md` and `docs/` structure.
- Added live interview mini-app (Qwen2.5), topic catalog, skip/back, ArchUnit architecture tests.
- Added Qwen assessment prototype (`qwen-app/`) and superpowers lab.
- S1: added JPA domain entities and repositories (`assessment` feature); added data-jpa, H2, PostgreSQL driver.
