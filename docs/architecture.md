# Architecture

## Layers
```mermaid
flowchart LR
  FE[React frontend] --> C[controller]
  C --> S[service]
  S --> R[repository]
  R --> DB[(PostgreSQL)]
  C -. DTO .- S
  S -. Entity .- R
```

## Current backend (package by feature)
```mermaid
flowchart LR
  FE[React app] -->|"/api/auth, /api/account"| AC[account]
  FE -->|"/api/topics, /api/sessions"| IN[interview]
  FE -->|"/api/sessions/{id}/evaluation"| EV[evaluation]
  FE -->|"/api/skill-card"| SK[skillcard]
  FE -->|"/api/resume/..."| RS[resume]
  IN --> AC
  EV -.->|listens to InterviewFinishedEvent| IN
  SK --> AC
  SK --> EV
  SK --> RS
  RS --> LC
  RS --> AC
  RS --> DB
  SK --> IN
  EV --> AC
  IN --> AS[assessment]
  EV --> AS
  EV --> IN
  AS --> DB
  IN --> LC[llm.LlmClient]
  EV --> LC
  LC --> Q[Qwen2.5 server]
  AC --> DB[(PostgreSQL)]
  IN --> DB
  EV --> DB
```

## Frontend (Design v3, PDR-005)
```mermaid
flowchart LR
  L["/ Landing (public)"] --> SU["/signup, /login (public)"]
  SU --> H["/home"]
  H --> G["/goal = New Drill"]
  G --> D["/drill (focus layout)"]
  D --> R["/result"]
  R -->|next queued technology| D
  H --> RR["/resume-report"]
  H --> JT["/job-trial (mock)"]
  H --> HI["/history"]
  H --> SC["/skill-card = Profile"]
  H -.->|"once after sign-up (TDR-007)"| GH[(api.github.com)]
```
All calls go through `src/api/client.js` to same-origin `/api`, except the GitHub pop-up, which
calls `api.github.com` from the browser (TDR-007). Browser-only state in `sessionStorage`: the
queue of technologies still to drill, Resume Report draft answers, the GitHub pop-up flag, the
technology picked on the landing page. The theme is in `localStorage`.

## Deployment (TDR-008)
```mermaid
flowchart LR
  B[Browser] -->|":PORT (8080)"| N["frontend: nginx 1.27<br/>static files + /api proxy, 300 s"]
  N -->|"/api/"| BE["backend: Spring Boot, Java 21<br/>one instance (TDR-010)"]
  BE --> DB[("db: PostgreSQL 17<br/>volume db-data, 127.0.0.1:DB_PORT")]
  BE --> Q[FH Dortmund Qwen2.5 server]
  B -.->|GitHub pop-up| GH[(api.github.com)]
```
CI (GitLab): frontend lint, test, build; backend `mvn verify` with a PostgreSQL service. No
deploy stage.

## Dual-agent security model
Agent 1 sees the dialogue only (no rubric). Agent 2 sees the full transcript and the hidden
rubric and returns JSON that the server validates.
```mermaid
sequenceDiagram
  participant UI as Candidate web UI
  participant IS as InterviewService
  participant A1 as Agent 1: Interviewer
  participant L as transcript_entry (append-only)
  participant ES as EvaluationService (async)
  participant A2 as Agent 2: Evaluator
  UI->>IS: POST /api/sessions/{id}/turn
  IS->>A1: dialogue + technology + Goal
  A1-->>IS: ASK, REPEAT or DONE (JSON; a choice question carries 3-4 options)
  IS->>L: append (choice_options for a choice question, PDR-006)
  IS-->>UI: next question
  IS-)ES: InterviewFinishedEvent (after commit)
  ES->>A2: full transcript + hidden rubric
  A2-->>ES: result JSON, validated, one retry
  UI->>ES: GET /api/sessions/{id}/evaluation (polls)
```

## One turn, three steps (S15)
The model call holds no database connection and no lock.
```mermaid
sequenceDiagram
  participant C as Controller
  participant S as InterviewService
  participant DB as PostgreSQL
  participant M as Interviewer model
  C->>S: answer
  S->>DB: tx 1: check Drill, mark turn in flight, read transcript
  S->>M: ask (no transaction, no lock)
  M-->>S: reply
  S->>DB: tx 2: re-check mark and sequence, append, clear mark
  Note over S: a second turn meanwhile gets 409
```

## Running data model
```mermaid
erDiagram
  app_user ||..o{ interview_session : "owner_id (no foreign key)"
  app_user ||--o{ drill_queue : "waiting technologies (V14, TDR-011)"
  interview_session ||--o{ transcript_entry : owns
  interview_session ||--o| evaluation : receives
  transcript_entry {
    String choice_options "JSON array, null for written questions (V8)"
  }
```
Migrations: V1 interview sessions, V3 accounts / Goal / Drills, V4 assessment lifecycle, V5 one
domain model, V6 turn in flight, V7 Resume Report, V8 choice questions, ... V13 stored correct option, V14 Drill queue.

## Domain model (TDR-006 Option C)
The slide model's blueprint entities are used at runtime; the running tables replace the other three.
```mermaid
erDiagram
  AssessmentTemplate ||--o{ QuestionDefinition : contains
  AssessmentTemplate ||..o{ interview_session : "technology = topic (copied: max_turns)"
  interview_session ||--o{ transcript_entry : owns
  interview_session ||--o| evaluation : receives
  AssessmentTemplate {
    UUID id PK
    String topic "unique, catalog name"
    String hiddenRubric "evaluator only, never in a DTO"
    int maxTurns "8 questions + spare turns"
  }
  QuestionDefinition {
    UUID id PK
    UUID template_id FK
    String baseScenario "optional hint for question 1"
  }
```
| Slide entity | Running table |
|--------------|---------------|
| AssessmentSession (status, currentTurn) | `interview_session` (status, turns counted from the transcript) |
| TranscriptLog | `transcript_entry` (append-only trigger on PostgreSQL) |
| EvaluationScorecard | `evaluation` |

## Resume Report (PDR-004)
Two model calls per report, no chat. The CV and the answers are untrusted data.
```mermaid
sequenceDiagram
  participant UI as Candidate web UI
  participant RS as ResumeService
  participant A as ResumeAgent (model)
  participant DB as PostgreSQL
  UI->>RS: POST /api/resume/extract (PDF, in memory)
  RS-->>UI: text (shown, editable: hidden text becomes visible)
  UI->>RS: POST /api/resume/reports (confirmed text)
  RS->>A: CV in tags: every technical claim + 2 questions each
  A-->>RS: claims (validated, no contact details)
  RS->>DB: store CV text, claims, questions
  RS-->>UI: questions
  Note over UI: chat, one question at a time; drafts in sessionStorage
  UI->>RS: POST .../answers (all answers at once)
  RS-)A: background: CV + claims + answers
  A-->>RS: verdicts (validated: cite an answered question)
  RS->>DB: store verdicts
  UI->>RS: GET .../reports/{id} (polls)
```
```mermaid
erDiagram
  resume_report ||--o{ resume_claim : contains
  resume_claim ||--o{ resume_question : asks
```
A claim that holds up on a catalog technology feeds the Skill Card (level capped at Mid-level, confidence low); a Drill result always wins. Claims outside the catalog keep their own skill name and never reach the Skill Card.

## Timeout budget
Every waiting step has a limit, and the limits are ordered so that the user normally reads the backend's own
message instead of a gateway error.

| Step | Limit | Where |
|------|-------|-------|
| Connect to the AI server | 10 s | `OpenAiCompatibleLlmClient` |
| One AI call, reading the reply | 55 s (`LLM_TIMEOUT_SECONDS`); 110 s for long replies such as the Resume Report's claim list | `OpenAiCompatibleLlmClient.timeoutFor` |
| All AI calls of one HTTP request | 120 s: a retry that could not finish inside it is skipped | `RequestBudget`, used by `InterviewerAgent` and `ResumeAgent` |
| Browser waits for a normal request | 30 s | `frontend/src/api/client.js` |
| Browser waits for a request that calls the AI | 125 s | `frontend/src/api/client.js` |
| nginx waits for the backend | 300 s (connect 5 s) | `frontend/nginx.conf` |
| Tomcat reads a slow client | 10 s | `application.properties` |
| Waiting for a database connection | 10 s | `application.properties` |

The AI server being down: after 3 failed calls in a row `LlmCircuitBreaker` opens for 30 s and calls fail at once with
"temporarily unavailable" instead of each user waiting for the timeout. One trial call after the cooldown closes it
again. The messages differ by cause: "took too long" (slow model), "could not be reached ... FH network or VPN"
(unreachable), "had a problem (HTTP 502)" (server error). After a browser timeout the Drill page asks the server
what the Drill looks like now, because the turn may have gone through.

Not covered: the evaluator runs in the background without a request budget (its failure is stored and can be retried),
and database statements have no timeout.

## Abuse protection
- `RequestSizeLimitFilter`: bodies over 16 KB get 413 before parsing.
- Answers: at most 2000 characters, control characters removed, empty rejected.
- Candidate text reaches the model only inside `<candidate_answer>` tags (tags typed by the candidate are removed); both prompts declare it untrusted data. A reply that quotes the hidden prompt is rejected.
- CV upload: PDF only (magic bytes), 2 MB, 10 pages, text 100-20,000 characters; 3 reports per user per day; the body limit is 3 MB for the upload and 128 KB for the other resume calls.
- Burst: 12 model-calling requests per user per minute (`ModelCallLimiter`), 429 before the model is called.
- Cost: 10 Drills per user per day, turn budget per Drill (`max_turns`), model calls only after the checks pass.
- Choice answers must be one of the stored options or a Pass (400 otherwise); the evaluator prompt says correct choice answers alone never lift the level above Mid-level (prompt rule, not validated).
- In memory, one instance only: login sessions, login throttle, burst limit, running evaluations (TDR-010).
- Accounts: passwords of 8 characters to 72 bytes with an uppercase letter, a number and a symbol; 5 wrong passwords block login for 15 minutes.
