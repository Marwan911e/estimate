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
  FE[React interview UI] -->|"GET /api/interview/topics<br/>POST /api/interview"| W[interview.web]
  W --> IS[interview.service<br/>InterviewService, TopicCatalog]
  IS -->|hidden prompt added here| LC[llm.LlmClient]
  LC --> Q[Qwen2.5 server]
```
Browser holds the conversation (prototype); target is server-side sessions per the model below.

## Dual-agent security model
Agent 1 sees dialogue only (no rubric). Agent 2 sees full transcript + hidden rubric and outputs JSON.
```mermaid
flowchart TB
  UI[Candidate Web UI] --> API["REST Controller<br/>POST /api/sessions/{id}/turn"]
  API --> IS[InterviewService<br/>synchronous]
  API --> ES[EvaluationService<br/>asynchronous]
  IS --> A1["Agent 1: Interviewer<br/>(Haiku / Qwen)"]
  ES --> A2["Agent 2: Evaluator<br/>(Sonnet / Qwen)"]
  IS --> L[(PostgreSQL ledger<br/>immutable transcripts)]
  ES --> L
```

## Domain model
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
    UUID id PK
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
