# Architecture Handover – Prompt-as-Code Audit Trail

Log of key prompts and resulting decisions, for the Friday defense. Prompts are summarised in English, not quoted verbatim.

## Entry template
- **Date:**
- **Prompt (summary):**
- **Decision / outcome:**
- **Files touched:**

## 2026-11-24 – Backlog + architecture from course slides
- **Prompt (summary):** Asked the AI to determine the required work from photos of the course slides (ER model, JPA entity table, dual-agent security model, Steps 1-3, Qwen mini-app task) and carry it out.
- **Decision / outcome:** Adopted the 5-entity ER model and dual-agent split (Interviewer never sees rubric; Evaluator gets transcript + rubric, outputs JSON). MVP backlog S1-S9 ordered entities → session → turn limit → agents → result → frontend. Qwen prototype in `qwen-app/` stays as reference; not part of the Spring backend.
- **Files touched:** docs/feature-backlog.md, docs/architecture.md, docs/ai_logs/architecture_handover.md (now docs/planning/feature-backlog.md and docs/process/ai-prompt-log.md)

## 2026-11-24 – S1 domain entities
- **Prompt (summary):** Approved starting S1 after the backlog sync.
- **Decision / outcome:** Test-first `@DataJpaTest` for all 5 entities, then entities/repos in `assessment.repository` (ArchUnit-compliant). H2 for now; Postgres driver added, wiring deferred. Deviation from ER slide: `TranscriptLog.id` is `Long` identity so ordering by id = insertion order (random UUIDs would break the append-only ledger order).
- **Files touched:** backend/pom.xml, backend/src/{main,test}/java/com/idse/beta/assessment/repository/*, docs/*

## 2026-11-25 – One turn limit per Drill
- **Prompt (summary):** After asking whether S10 was necessary, delegated the choice to the AI and asked for a report of the outcome.
- **Decision / outcome:** Merged S10 and S11: 6 spare turns per Drill, shared by repeats and "Previous question", counted from the append-only transcript. A cap per question was rejected because it leaves "Previous question" open. Failed model calls roll back and are not counted; new Drills stay unlimited (S12).
- **Files touched:** backend interview service and tests, docs/*

## 2026-11-25 – Option C, abuse protection, recovery
- **Prompt (summary):** Confirmed the team's choice of Option C and asked to continue, covering tests, prompt injection, persistence, reload/restoration, size limits and clarification limits.
- **Decision / outcome:** TDR-006 Option C implemented. Audit found persistence, reload restoration and the spare-turn cap already in place; added the template service, untrusted-data wrapping, leak check, 16 KB body limit, control-character stripping, stale-evaluation recovery and retry. Real-model injection testing is still open (the fake model only proves what the server sends).
- **Files touched:** backend assessment/interview/evaluation/config + tests, V5 migration, docs/*

## 2026-11-25 – User chooses the Drill length
- **Prompt (summary):** Raised that 6 questions felt too few and asked to let the user choose between 8 and 12 (original prompt in Persian). Clarified: number of questions; options 8, 10, 12.
- **Decision / outcome:** Optional `questionCount` on session start, validated on the server, default 8. No schema change (`question_count` existed). Spare turns stay at 6. Noted the conflict with the persona's "sessions too long" for team review.
- **Files touched:** interview backend and tests, Goal and SignUp pages, API client and test, docs/*

## 2026-11-26 – Peer audit, then fixing its findings
- **Prompt (summary):** Ran a structured peer-audit prompt against the repo (Docker, dual-agent isolation, live prompt injection, tests, docs), then asked to pull the latest remote changes and fix the findings without further questions.
- **Decision / outcome:** The AI proposed fixing only the code defects and recording the Author entry point as a Proposed PDR instead of building it, because CLAUDE.md requires a decision gate for significant features; the developer chose that scope. The staircase now trusts the server's own judgement (correct option stored server-side; grader-directed text and forced answers are weak) over the model's label; the E16 cap moved from the prompt into `EvaluationValidator`. Rejected: retrying the model when it leaves out `correct` (more model calls; a choice pick cannot carry injected text, so the model's label stays as the fallback). Another Claude session was fixing security findings in the same working tree at the same time, so this work went into a separate worktree, and shared files were edited only after that session confirmed it was done with them.
- **Files touched:** interview (InterviewerAgent, InterviewRules, InterviewService, TranscriptEntryEntity, V13), evaluation (EvaluationValidator), drill-interviewer prompt, tests, docker-compose.yml, frontend eslint.config.js, docs/*

## 2026-11-26 – "Not sure? Pick for me" on New Drill
- **Prompt (summary):** The developer did not know which DevOps tools to pick and asked whether choosing manually is needed; chose a "not sure" option that skips straight to the Drill.
- **Decision / outcome:** The AI pointed out that a mixed multi-technology Drill would change the rubric, evaluator and Skill Card; the developer chose the auto-queue variant instead (PDR-010): a role×level starter set of three technologies, the first Drill starts immediately and the rest are queued. Frontend only.
- **Files touched:** frontend constants/starterSets.js (+ test), pages/Goal.jsx, styles/drill.css, docs/*

## 2026-11-26 – Fix the open backlog items, push to dev
- **Prompt (summary):** "Fix them all and push to dev in atomic commits" for the open backlog list.
- **Decision / outcome:** The AI fixed what needed no team decision (E17 nginx timeout, tested Drill/Result logic) and asked before the E15 backend feature; the developer chose a `drill_queue` table (TDR-011) and direct pushes to dev instead of an MR (CLAUDE.md prefers MRs; the developer decided). Rubric reviews, PDR-009, Job Trial backend and the other large items were left for the team. A direct DOM test setup (jsdom) was not added: that is a new dependency for TDR-009.
- **Files touched:** frontend nginx.conf, drillLogic.js, api/client.js, pages; backend interview queue + V14; docs/*

## 2026-11-26 – Offline package for the reviewer
- **Prompt (summary):** "The reviewer needs us to zip the project and make it work offline with one command."
- **Decision / outcome:** A source zip cannot build offline (Maven, npm and base images download), so the zip ships prebuilt images (`docker save`) plus start scripts. The AI pointed out that the LLM is the FH server; the developer kept it (no local Ollama model, no mock). A test showed the FH server returns 401 without a key, so the start script asks the reviewer for their own key instead of us shipping ours.
- **Files touched:** docker-compose.yml (image names), offline/*, scripts/package-offline.ps1, .gitignore, README.md, docs/planning/feature-history.md
