# ADR-003: Authentication strategy

- **Status:** Proposed (open, not decided)
- **Date:** 2026-11-23
- **Deciders:** team
- **Related concepts:** [Authentication and authorization](../learning/SECURITY_ENGINEERING.md)

## Context

The application has no users or login yet. Frontend and backend are served from the same
origin (see [ADR-004](ADR-004-api-design.md)), which affects which options are simple.

## Problem

Do users need to log in, and if so, how should the backend authenticate requests?

## Questions to answer first

1. Does the product need user accounts at all, or is it single-user / demo only?
2. Are there roles (e.g. team member vs project owner) with different permissions?
3. Is "Login with an existing account" (e.g. the university's or GitHub) wanted, or own accounts?
4. What data would an attacker get if authentication were broken?

## Alternatives considered

### Option A: Spring Security with session cookies
- Pros: built into Spring; works well because frontend and backend share one origin;
  logout and revocation are simple (delete the session).
- Cons: server keeps session state; needs CSRF protection.

### Option B: Spring Security with JWT (stateless tokens)
- Pros: no server-side session; common in tutorials; works across several services.
- Cons: tokens are hard to revoke before expiry; storing them safely in the browser is
  error-prone (localStorage is exposed to XSS); more code to get right.

### Option C: External identity provider (OAuth2/OIDC, e.g. Keycloak, GitHub)
- Pros: no password storage in our app; standard protocol.
- Cons: extra service to run or external dependency; more configuration.

### Option D: No authentication
- Pros: nothing to build.
- Cons: only acceptable if the app holds no private data.

## Decision

Not decided. Tentative recommendation if accounts are needed: Option A (session cookies), since
we have one backend and one origin. Answer the questions above first.

## Advantages / Disadvantages / Consequences / Revisit when

To be filled in when decided.
