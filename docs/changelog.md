# Changelog

## [Unreleased]

### 2026-11-26
- Security review fixes: the login throttle and the share view limit count the real client address (nginx forwards `X-Forwarded-For`, trusted from private addresses only); sign-up is limited to 20 per minute per address; nginx sends a Content-Security-Policy and other browser security headers; the theme script moved out of `index.html`; the backend container runs as a non-root user; Compose requires `DB_PASSWORD`; `COOKIE_SECURE` sets the Secure flag on session and CSRF cookies; Spring Boot 3.4.4 to 3.5.16.
- Reorganized `docs/`: backlog, brainstorming and feature history moved to `docs/planning/` (`features_history.md` is now `feature-history.md`), the AI prompt log moved to `docs/process/ai-prompt-log.md`, and `docs/README.md` indexes the folder.
- Removed `qwen-app/` (course hands-on task 1 mini-app, unused by the app) and its `/api/drill` dev proxy rule.
- Folder cleanup: level names moved from `data/mock.js` to `src/constants/levels.js` (real screens no longer import mock data); removed empty `hooks/` and `assets/`; replaced the Vite template `frontend/README.md`; `.gitignore` covers `coverage/` and `*.log`.
- Design v3 (PDR-005, proposed): landing page with a logo sphere, separate sign-up and log-in screens, sidebar / tab bar shell, Home with the three assessment types, History, step-by-step New Drill with several technologies (one Drill each, 10 questions), redesigned Result.
- Product Manager role and an AI tools group for every role, each technology with a draft rubric.
- GitHub base assessment pop-up after sign-up, read from the browser (TDR-007, proposed).
- Multiple-choice questions in the Drill: questions 2, 5, 8 and 11 unless Senior, weaker evidence for the level; migration V8 (PDR-006, proposed).
- Clearer repeats when the candidate asks what a question means; the Drill scrolls to the newest question.
- Resume Report assessment is a chat, one question at a time, drafts survive a reload; PDF drag and drop; skills outside the catalog keep their name.
- Passwords need an uppercase letter, a number and a symbol; the sign-up screen shows the rules and a strength meter.
- Narrow layouts fixed (level scale labels, tablet padding, phone gutter, History columns, Home stats).

### 2026-11-25
- Resume Report backend and screen (PDR-004): PDF reading, claims with questions, verdicts, Skill Card entries.
- Burst limit of 12 model-calling requests per user per minute; opt-in PostgreSQL integration test and a postgres service in CI.
- Frontend error pass (expired session, dropped connection, polling survives network blips).
- `DB_PORT` makes the database port configurable for machines that already run PostgreSQL.
- Login rate limiting, account deletion, 72-byte passwords, Pass as its own entry kind (S16-S19).
- Model call outside the database transaction (S15); interview quality fixes found with the real model.
- Opt-in prompt-injection tests against the real model.
- Drills now have 8, 10 or 12 questions, chosen by the user (before: 6). *(Since 2026-11-26 the screen always uses 10.)*
- Limited each Drill to 6 spare turns for repeated questions and "Previous question".
- Added `docs/brainstorming.md` and TDR-006; rewrote the backlog.

### 2026-11-24 and before
- Added login (own accounts), Goal, single-technology Drills, evaluation and Skill Card on PostgreSQL + Flyway (PDR-003 proposal); replaces the `/api/interview` mini-app endpoints.
- Merged `dev` (engineering docs) into the feature branch.
- Added `CLAUDE.md` and `docs/` structure.
- Added live interview mini-app (Qwen2.5), topic catalog, skip/back, ArchUnit architecture tests.
- Added Qwen assessment prototype (`qwen-app/`) and superpowers lab.
- S1: added JPA domain entities and repositories (`assessment` feature); added data-jpa, H2, PostgreSQL driver.
