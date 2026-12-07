<div align="center">

# esti*mate*

### What's your level? Find out in 15 minutes.

An AI interviewer asks, a second AI grades, and you get an evidence-based skill level<br>
with every strength and gap traced back to the answer it came from.

[![Live demo](https://img.shields.io/badge/▶_Live_demo-try_it_now-2563eb?style=for-the-badge)](https://marwan911e.github.io/estimate/)

[![Deploy](https://github.com/Marwan911e/estimate/actions/workflows/demo.yml/badge.svg)](https://github.com/Marwan911e/estimate/actions/workflows/demo.yml)
![Java 21](https://img.shields.io/badge/Java-21-ED8B00?logo=openjdk&logoColor=white)
![Spring Boot 3](https://img.shields.io/badge/Spring_Boot-3.4-6DB33F?logo=springboot&logoColor=white)
![React 19](https://img.shields.io/badge/React-19-61DAFB?logo=react&logoColor=black)
![PostgreSQL 17](https://img.shields.io/badge/PostgreSQL-17-4169E1?logo=postgresql&logoColor=white)
![Docker](https://img.shields.io/badge/Docker-Compose-2496ED?logo=docker&logoColor=white)

<img src="docs/images/skill-card.png" alt="The Skill Card: levels per technology on a radar chart" width="850">

</div>

> [!NOTE]
> **About the live demo:** it runs entirely in your browser with scripted questions and rule-based grading, so you can click through every screen with no sign-up and no server. The full app uses a real LLM (Qwen2.5) behind a Spring Boot API.

## The problem

CVs say "advanced Java". Nobody knows what that means. **estimate** replaces self-rating with a short, adaptive interview and returns a level you can explain and share.

## What it does

| | |
| --- | --- |
| 🎯 **AI Drills** | A chat interview on one technology, mixing written and multiple-choice questions. Pass, go back, or save and continue later. |
| 📊 **Explainable results** | Level against your goal, confidence, strengths, gaps and what to learn next, each citing a specific question. |
| 🕸️ **Skill Card** | A radar chart of your levels per role, shareable by public link and exportable as JSON or PDF. |
| 📄 **Resume Report** | Upload a CV; the app extracts the technical claims, questions you on each and says which ones hold up. |
| 🐙 **GitHub kick-start** | Reads your public repositories and preselects the technologies you actually use. |

<table>
  <tr>
    <td width="50%"><img src="docs/images/drill.png" alt="A Drill: the AI interviewer asks a question"></td>
    <td width="50%"><img src="docs/images/result.png" alt="A Drill result with level, strengths and gaps"></td>
  </tr>
  <tr>
    <td align="center"><sub>The interview</sub></td>
    <td align="center"><sub>The verdict, with evidence</sub></td>
  </tr>
</table>

<sub>Screenshots are from the demo build.</sub>

## Engineering highlights

**🛡️ Two agents, so the answer key never leaks.** The interviewer never receives the grading rubric. A separate evaluator runs asynchronously on the full transcript and returns JSON that the server validates before anyone sees it.

```mermaid
sequenceDiagram
  participant U as Candidate
  participant S as Spring Boot API
  participant I as Interviewer agent
  participant DB as Append-only transcript
  participant E as Evaluator agent
  U->>S: answer
  S->>I: dialogue + technology + goal (no rubric)
  I-->>S: next question
  S->>DB: append
  S-->>U: next question
  S-)E: interview finished (async)
  E->>DB: read full transcript
  E-->>S: verdict as JSON, validated
  U->>S: poll for result
```

**⚙️ Built to survive a slow, unreliable model**

- The model call holds **no database connection and no lock**; a second turn sent meanwhile gets `409 Conflict`.
- A **circuit breaker**, a per-request time budget and a per-user burst limit protect the model and the server.
- The transcript is **append-only**, enforced by a PostgreSQL trigger.

**🔒 Security** · HttpOnly session cookies with CSRF protection, login throttling, request size limits, server-side-only prompts, and opt-in prompt-injection tests against the real model.

**✅ Quality** · JUnit 5 and Vitest suites, **ArchUnit** rules that fail the build on a layering violation or a cycle between features, zero-warning lint and coverage minimums in GitLab CI.

**📚 Decisions on record** · [11 technical and 10 product decision records](docs/decisions/README.md) explain what we chose, what we rejected and why.

## Architecture

A modular monolith, packaged by feature, each layered `web → service → repository`.

```mermaid
flowchart LR
  B[React 19 SPA] --> N[nginx]
  N -->|/api| A
  subgraph A[Spring Boot 3 · Java 21]
    direction TB
    acc[account]
    int[interview]
    eva[evaluation]
    res[resume]
    sc[skillcard]
    llm[llm client]
  end
  A --> DB[(PostgreSQL 17<br>Flyway)]
  llm --> M[OpenAI-compatible LLM<br>Qwen2.5]
```

Full diagrams and data model: [docs/architecture.md](docs/architecture.md).

## Team

Built by **Team Beta**, five developers, for the IDSE course at FH Dortmund.

### 👑 [Marwan Ahmed](https://github.com/Marwan911e), Team Lead

- Restructured the codebase into layered, feature-based packages.
- Set up the engineering process: architecture and product decision records, and rules for working with AI.
- Delivered the audit fixes and Docker hardening.
- Moved the Drill queue to the server (database table, API and UI).
- Built the one-command offline package for reviewers.

**Team:** Illia Parkhomenko · Nasim Abhari · Oluwatimilehin Ogunme · Anastasiia Shovkova

## Run it yourself

You need Docker, and an OpenAI-compatible LLM endpoint for the interviews.

```bash
git clone https://github.com/Marwan911e/estimate.git
cd estimate
cp .env.example .env            # set DB_PASSWORD and the LLM_* values
docker compose up -d --build    # http://localhost:8080
```

<details>
<summary><b>Local development, tests and the offline package</b></summary>

Requirements: JDK 21 (`JAVA_HOME` pointing to it), Maven 3.9+, Node.js 20+.

```bash
docker compose up -d db                 # PostgreSQL; Flyway creates the tables
cd backend  && mvn spring-boot:run      # http://localhost:8080
cd frontend && npm install && npm run dev   # http://localhost:5173
```

If port 8080 is taken, run the backend with `"-Dspring-boot.run.arguments=--server.port=8081"` and set `VITE_API_URL=http://localhost:8081` in `frontend/.env`.

The course setup uses the Qwen2.5 model on the FH Dortmund AI server, which needs the FH network or VPN.

**Tests** (no Docker needed, they use H2):

```bash
cd backend  && mvn verify
cd frontend && npm run lint && npm test && npm run build
```

**Demo build** (no backend): `cd frontend && npm run build:demo`. It is deployed to GitHub Pages on every push to `main` that touches the frontend.

**Offline package:** `powershell -ExecutionPolicy Bypass -File scripts\package-offline.ps1` builds a zip with the Docker images and start scripts from [`offline/`](offline/). The zip never contains `.env` or the API key.

</details>

<details>
<summary><b>Project structure</b></summary>

```
backend/    Spring Boot REST API
  src/main/java/com/idse/beta/
    account/ interview/ evaluation/ resume/ skillcard/   one package per feature
    assessment/   rubric, turn budget and scenarios per technology
    llm/          the only way to call the AI model
    config/       security, web setup, limits
  src/main/resources/   Flyway migrations, prompts, rubrics
frontend/   React + Vite app (src/demo/ is the browser-only demo backend)
docs/       decision records, architecture, planning, learning notes
```

</details>

## More docs

[Docs overview](docs/README.md) · [Decision records](docs/decisions/README.md) · [Engineering knowledge base](docs/learning/README.md) · [How we work with AI](docs/process/HUMAN_IN_THE_LOOP.md)
