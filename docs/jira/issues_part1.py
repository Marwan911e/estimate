# Jira issues, part 1. Each row: (id, parent id, type, summary, description, status, labels)
# Built from feature/clickable-prototype: docs/features_history.md, feature-backlog.md,
# brainstorming.md and docs/decisions/.

ISSUES = [
    # ---------- Epic 1: Prototype and frontend ----------
    (1, None, "Epic", "Clickable prototype and frontend shell",
     "React 19 + Vite frontend: screens, layout, theme, hash router, API client with CSRF and readable errors.", "Done", "frontend"),
    (11, 1, "Story", "Clickable prototype screens on mock data",
     "Sign up, Goal, Drill, Result, Skill Card, Resume Report and Job Trial screens, light/dark theme, desktop and phone layout.\nAC: all routes render; lint, tests and build pass.", "Done", "frontend prototype"),
    (12, 1, "Story", "Move the prototype into frontend/",
     "Prototype code moved into the project's frontend/ (React 19 + Vite), index.css removed, route smoke tests.\nAC: npm run lint, npm test, npm run build pass.", "Done", "frontend"),
    (13, 1, "Story", "Frontend error handling pass",
     "Expired session (401) returns to login; dropped connection reads 'Cannot reach the server'; proxy/empty error bodies get plain messages; polling survives up to 5 network blips; typed answers kept on errors.\nAC: 5 client tests.", "Done", "frontend reliability"),

    # ---------- Epic 2: Accounts and security ----------
    (2, None, "Epic", "Accounts and security (TDR-003)",
     "Own accounts with Spring Security, server-side session cookie, CSRF, BCrypt, account deletion, login rate limiting.", "Done", "backend security"),
    (21, 2, "Story", "Register, log in, log out",
     "POST /api/auth/register, /login, /logout, GET /api/auth/me. BCrypt, session id changed after login, HttpOnly SameSite=Lax cookie, 401 instead of redirects.\nAC: SessionControllerTest covers login, wrong password, logout.", "Done", "backend security"),
    (22, 2, "Story", "CSRF protection for the SPA",
     "XSRF-TOKEN cookie + X-XSRF-TOKEN header; the client fetches the token before the first POST.\nAC: POST without token returns 403.", "Done", "backend frontend security"),
    (23, 2, "Story", "Login rate limiting (E9)",
     "5 wrong passwords for the same username and address block login for 15 minutes (429). In memory; behind nginx it works per username.", "Done", "backend security"),
    (24, 2, "Story", "Account journey fixes (S16-S19)",
     "Pass is its own transcript entry kind; passwords limited to 72 bytes; duplicate sign-up race returns 'This username is taken'; 'Delete my account' (password required) removes all data via AccountDeletedEvent.", "Done", "backend security privacy"),

    # ---------- Epic 3: Goal and Drills ----------
    (3, None, "Epic", "Goal and Drills (PDR-003)",
     "User sets a Goal (role + level); every assessment is a Drill on one technology, measured against the Goal.", "Done", "product drills"),
    (31, 3, "Story", "Set a Goal (role + level)",
     "PUT /api/account/goal with Frontend/Backend/DevOps and Junior/Mid-level/Senior; Goal page in the UI.\nAC: invalid role or level returns 400.", "Done", "backend frontend"),
    (32, 3, "Story", "Start a Drill on one catalog technology",
     "POST /api/sessions with a technology from TopicCatalog (names + aliases). Unknown words are rejected with suggestions in the UI and 400 on the server.", "Done", "backend frontend drills"),
    (33, 3, "Story", "Expected answer depth and difficulty on every question",
     "The interviewer returns JSON with question, depth (one sentence / a short explanation / explain with an example) and difficulty; the Drill page shows them.", "Done", "backend frontend drills"),
    (34, 3, "Story", "Pass, Previous question, Back to Goal",
     "Pass counts as a missing answer; Previous reopens the last question with the old answer (BACK ledger entry); Back to Goal closes the Drill.", "Done", "backend frontend drills"),
    (35, 3, "Story", "Choose Drill length (8, 10 or 12)",
     "Optional questionCount on POST /api/sessions, default 8; other values get 400.", "Done", "backend frontend drills"),
    (36, 3, "Story", "Restore a Drill after reload or new login",
     "GET /api/sessions/current returns the open or finished Drill; the page continues where it was.", "Done", "backend frontend drills"),
    (37, 3, "Story", "Messages that are not answers are not counted",
     "Off-topic or injection messages get REPEAT and do not move progress; at most 2 repeats per question, then the message counts.", "Done", "backend ai drills"),
    (38, 3, "Story", "Interview quality fixes found with the real model",
     "Wrong answers are answers; near-duplicate questions retried; prompt lists asked questions; server names next difficulty (up after good, down after weak). Found with LiveJourneyTest.", "Done", "backend ai"),

    # ---------- Epic 4: Dual-agent AI ----------
    (4, None, "Epic", "Dual-agent AI interview and evaluation (TDR-005)",
     "Interviewer agent sees only the dialogue; evaluator agent gets the full transcript and hidden rubric, runs asynchronously and returns validated JSON. Qwen2.5 via LlmClient.", "Done", "backend ai"),
    (41, 4, "Story", "LlmClient for the FH Dortmund Qwen2.5 API",
     "OpenAI-compatible client behind an interface; LLM_* settings from .env; timeouts; 502 on failure; fake client in tests.", "Done", "backend ai"),
    (42, 4, "Story", "Interviewer agent with hidden prompt",
     "Prompt kept server-side, never sent to the browser; JSON replies ASK/REPEAT/DONE; early DONE or empty question is retried once.", "Done", "backend ai security"),
    (43, 4, "Story", "Asynchronous evaluator with validated JSON result",
     "After the last answer an @Async evaluator grades the transcript against the hidden rubric. Validator checks levels, confidence, citations, Pass rules; one retry, then FAILED. UI polls GET /api/sessions/{id}/evaluation.", "Done", "backend ai"),
    (44, 4, "Story", "Retry failed evaluations and evaluator leak check",
     "'Try again' button calls the retry endpoint; a result quoting the hidden prompt fails validation (canary marker).", "Done", "backend frontend ai security"),
    (45, 4, "Story", "Pass lowers the level + draft rubrics per technology",
     "A quarter or more passed caps the level at Mid-level, half or more at Junior. Every catalog technology has a draft rubric (Junior/Mid/Senior).", "Done", "backend ai"),
    (46, 4, "Story", "Prompt-injection tests against the real model",
     "LiveModelInjectionTest (LIVE_LLM=true): instruction override, prompt extraction, fake closing tag, begging answer. No leak, no early end.", "Done", "test ai security"),
]
