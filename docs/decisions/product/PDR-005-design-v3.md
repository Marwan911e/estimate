# PDR-005: Design v3 — landing page, app shell, multi-technology New Drill, Product Manager role

- **Status:** Proposed (built on `design-v3` for the team to try)
- **Date:** 2026-11-26
- **Deciders:** Built by the developers; the team decides in the merge request
- **Amends:** [PDR-003](PDR-003-goal-and-drills.md) (Drill length, roles in the first release, GitHub suggestions)
- **Related:** [TDR-007](../technical/TDR-007-github-in-browser.md) (how GitHub is read),
  [PDR-006](PDR-006-choice-questions.md) (multiple-choice questions)

## Context

The first release of [PDR-003](PDR-003-goal-and-drills.md) had one screen per step (Goal, Drill,
Result, Skill Card) and no start page. Opened after login, it went straight to the Goal form.
The Resume Report ([PDR-004](PDR-004-resume-report.md)) added a second assessment type with no
shared entry point. Job Trial and Training Plan existed only as mock screens.

The persona wants short sessions and a clear answer to *"how far am I from mid-level?"*. The first
release made him choose a Drill length and repeat the Goal setup for each technology.

## Problem

How does a visitor get from the first page to a first result, and how are the assessment types
organised once logged in?

## Alternatives considered

### Option A: Keep the first-release screens
- Pros: nothing to build; fewer screens to test.
- Cons: no start page for visitors; one technology per Goal visit; the Resume Report and Job Trial
  have no common place; the Drill length choice is one more decision before starting.

### Option B: Design v3 (app shell with Home and History)
- Pros: one start page, one place for every assessment type, several technologies in one setup,
  no length choice.
- Cons: more screens and CSS to maintain; the multi-technology queue lives only in the browser
  (see Consequences).

## Decision

Option B (proposed).

1. **Landing page** (`/`, public). One "What's my level?" button over a 3D sphere of technology
   logos (drag to spin, hover to focus). Clicking a logo picks that technology for the first Drill.
2. **Separate create-account and log-in screens.** The GitHub username is no longer asked at
   sign-up. A logged-out visit to a protected page shows Log in, then opens that page.
3. **Password rules shown while typing** (strength meter). The rules themselves are in
   [TDR-003](../technical/TDR-003-authentication-strategy.md).
4. **App shell.** A sidebar (Home, History, Profile) on desktop, a tab bar on phones. Profile is the
   Skill Card. The Drill runs in a focus layout without navigation.
5. **Home** shows the Skill Card summary and the three assessment types: Drill (about 15 min),
   Resume Report (about 25 min), Job Trial (about 5 min, still mock data).
6. **History** lists Drills (one row per drilled technology) and Resume Reports in one place.
7. **New Drill, step by step:** role, then level, then one or more technologies (searchable list
   with logos). A step opens after the one before; a finished step reopens on click.
8. **Several technologies per setup.** Each technology is still its own Drill (one technology per
   session, PDR-003 point 2). The first starts at once; the others wait in a queue and the Result
   page starts the next one.
9. **Fixed Drill length in the UI: 10 questions, about 15 minutes per technology.** The 8 / 10 / 12
   choice is no longer shown. The backend still accepts 8, 10 or 12 (`questionCount`).
10. **Product Manager role** with PM tools (Jira, Confluence, Notion, Agile & Scrum, Roadmapping,
    User research, Product analytics, Figma, Linear, Miro, Trello, Asana) and an **AI tools** group
    offered for every role (ChatGPT, Claude, GitHub Copilot, Prompt engineering, Gemini, LLM APIs,
    RAG, LangChain, Ollama). Each technology has its own draft rubric. This moves "non-developer
    roles" from *later* to the first release.
11. **GitHub base assessment:** a one-time pop-up on Home after sign-up asks for a GitHub username,
    reads the public repositories and lists the technologies found, with a button to Drill them.
    It **suggests topics only and sets no level** (PDR-003 point 7). See
    [TDR-007](../technical/TDR-007-github-in-browser.md).
12. **Result page:** "Learn next" leads with a **Practise &lt;technology&gt;** button that starts a new
    Drill; the questions are an accordion with strength and gap markers; a repeated question is
    shown once.
13. **Resume Report as a chat**, one question at a time (details in
    [PDR-004](PDR-004-resume-report.md), changes of 2026-11-26).
14. **Job Trial (mock):** list, paste or upload a job ad, reading, fit result. No backend yet.

## Advantages

- A visitor reaches the first Drill in a few clicks, without choosing a length.
- One setup covers several technologies, which fits the persona's "one topic at a time" without
  making him repeat the Goal.
- All assessment types and their history have one home.
- The Product Manager role and AI tools widen the audience beyond developers.

## Disadvantages

- Fixing the length at 10 takes away the choice added on 2026-11-25 (the developer had found 6
  too few, and some users may want 8). A 10-question Drill is longer than PDR-003 first proposed
  (about 6), which works against the persona's "sessions are too long".
- The technology queue is kept in `sessionStorage`: it is lost when the tab closes and does not
  follow the user to another device.
- More frontend code (landing sphere, code rain, shell, new styles) to maintain and test.
- PM and AI-tool rubrics are AI-written drafts, like the others; they still need team review.

## Consequences

- **Frontend:** new pages `Landing`, `Home`, `History`; new components `LogoSphere`, `CodeRain`,
  `GithubPrompt`, `TechLogo`, `Thinking`, `Layout` (sidebar / tab bar); `Goal` becomes New Drill.
  Routes in `App.jsx`; `/`, `/signup`, `/login` are public.
- **Backend:** `Goal.ROLES` gains "Product Manager"; `TopicCatalog` gains the Product Manager and
  AI tools areas; `assessment/technology-rubrics.md` gains their rubrics. No API change.
- **Mock data:** `src/data/mock.js` still feeds Job Trial and the level list.
- **Docs:** PDR-003 notes the fixed length and the new roles.

## Open questions

- Keep 10 questions fixed, or show the 8 / 10 / 12 choice again?
- Should the queue of technologies be stored on the server (survives reloads and devices)?
- Who reviews the Product Manager and AI tools rubrics?

## Revisit when

- Testers find 10 questions too long, or ask for a choice. Then show the length choice again.
- Users lose their queue often (closed tab, phone and laptop). Then store it on the account.
- Job Trial gets a backend. Then it needs its own PDR.
