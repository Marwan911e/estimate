# TDR-007: Read GitHub from the browser for the first version

- **Status:** Proposed (built as a first version)
- **Date:** 2026-11-26
- **Deciders:** Built by the developers; the team decides in the merge request
- **Related:** [PDR-005](../product/PDR-005-design-v3.md) point 11, [PDR-003](../product/PDR-003-goal-and-drills.md)
  (GitHub suggestions "also needs a TDR"), [Security engineering](../../learning/SECURITY_ENGINEERING.md)

## Context

[PDR-003](../product/PDR-003-goal-and-drills.md) listed GitHub suggestions as a later feature
that needs its own technical decision (external API, rate limits). Design v3 adds a one-time
"GitHub base assessment" pop-up after sign-up: the user types a GitHub username and sees the
technologies of their public repositories, with a button to Drill them. Nothing is stored and no
level is set.

## Problem

Where is the GitHub API called from: the browser or our backend?

## Alternatives considered

### Option A: The browser calls `api.github.com` directly
- Pros: no backend code, no token, no new endpoint; our server never sees the GitHub data.
- Cons: GitHub allows 60 unauthenticated requests per hour **per IP address**, shared by everyone
  behind the same network (a campus, a company); the mapping from GitHub language to our catalog
  lives in the frontend; the result cannot be stored on the account.

### Option B: The backend calls GitHub with a token
- Pros: 5,000 requests per hour; the result can be stored as a base level; the mapping can share
  `TopicCatalog`; the frontend stays same-origin (TDR-004).
- Cons: a new secret (GitHub token) to manage; a new endpoint with its own rate limit and size
  limit; GitHub data passes through our server.

## Decision

Option A for now, as a deliberate shortcut. Move to Option B when base levels are stored on the
account.

- One request: `GET https://api.github.com/users/{user}/repos?per_page=100&sort=pushed`. The
  username is URL-encoded. Forks are ignored.
- Only each repository's **primary language** is used. It is mapped to a catalog technology in
  `GithubPrompt.jsx` (for example `Dockerfile` to Docker, `HCL` to Terraform). Other languages are
  dropped.
- 404, 403 (rate limit) and network errors get plain-language messages.
- Nothing is sent to our backend; the pop-up flag is kept in `sessionStorage` until closed.
- The list only suggests Drills; it never sets a level (PDR-003 point 7).

## Advantages

- No secret, no new endpoint, no stored GitHub data: nothing new to protect on the server.
- Fast to build and easy to remove.

## Disadvantages

- The 60-per-hour limit is per IP address: in a classroom demo on one network it can run out
  (see E14 in [brainstorming.md](../../planning/brainstorming.md)).
- Primary language only: a Spring Boot project shows as "Java", a React project as "JavaScript" or
  "TypeScript".
- The browser contacts a third party (GitHub sees the user's IP address). Our privacy text should
  say so.
- This is the first call from the frontend that does not go through same-origin `/api`
  ([TDR-004](TDR-004-api-design.md)).

## Consequences

- **Frontend:** `GithubPrompt.jsx` holds the call and the language mapping.
- **Backend:** no change. `register` still accepts an optional GitHub username, but the sign-up
  screen no longer sends one.
- **Security:** the response is shown as text only (React escapes it) and only the language field
  is used. If a Content Security Policy is added, `connect-src` must allow `https://api.github.com`.

## Revisit when

- Base levels from GitHub should be stored on the account or shown on the Skill Card.
- The rate limit is hit in tests or the demo.
- We want more than the primary language (for example `package.json` or `pom.xml`
  dependencies). Then move to Option B.
