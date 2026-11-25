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
  IN --> AC
  EV -.->|listens to InterviewFinishedEvent| IN
  SK --> AC
  SK --> EV
  SK --> IN
  EV --> AC
  IN --> LC[llm.LlmClient]
  EV --> LC
  LC --> Q[Qwen2.5 server]
  AC --> DB[(PostgreSQL)]
  IN --> DB
  EV --> DB
```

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
  A1-->>IS: ASK, REPEAT or DONE (JSON)
  IS->>L: append
  IS-->>UI: next question
  IS-)ES: InterviewFinishedEvent (after commit)
  ES->>A2: full transcript + hidden rubric
  A2-->>ES: result JSON, validated, one retry
  UI->>ES: GET /api/sessions/{id}/evaluation (polls)
```

## Running data model
```mermaid
erDiagram
  app_user ||..o{ interview_session : "owner_id (no foreign key)"
  interview_session ||--o{ transcript_entry : owns
  interview_session ||--o| evaluation : receives
```

## Course domain model (entities in `assessment`, unused at runtime: TDR-006)
```mermaid
erDiagram
  AssessmentTemplate ||--o{ QuestionDefinition : contains
  AssessmentTemplate ||--o{ AssessmentSession : instantiates
  AssessmentSession ||--o{ TranscriptLog : owns
  AssessmentSession ||--o| EvaluationScorecard : receives
  AssessmentTemplate {
    UUID id PK
    String topic
    String hiddenRubric
    int maxTurns
  }
  QuestionDefinition {
    UUID id PK
    UUID template_id FK
    String baseScenario
  }
  AssessmentSession {
    UUID id PK
    UUID template_id FK
    String candidateId
    Enum status
    int currentTurn
  }
  TranscriptLog {
    Long id PK
    UUID session_id FK
    String role
    String content
  }
  EvaluationScorecard {
    UUID id PK
    UUID session_id FK
    int overallScore
    String rawJsonReport
  }
```
