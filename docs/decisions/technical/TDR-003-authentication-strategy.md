# TDR-003: Authentication strategy — Spring Security with session cookies

- **Status:** Accepted (team review pending)
- **Date:** 2026-11-23
- **Deciders:** approved by one team member; to be confirmed by the team
- **Related concepts:** [Authentication and authorization](../../learning/SECURITY_ENGINEERING.md)

## Context

The application has no users or login yet. Frontend and backend are served from the same
origin (see [TDR-004](TDR-004-api-design.md)), which affects which options are simple.

**Scope note (2026-11-23):** the project concept lists registration and login as out of scope
for the MVP. The team has since decided to include a login, so this ADR is needed. The concept
document still has to be updated. The team chose own accounts with email and password; an FH Dortmund login may be added later.

## Problem

Do users need to log in, and if so, how should the backend authenticate requests?

## Questions to answer first

These were the questions we listed before choosing. Answers still to be written down by the team:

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

Option A: users have their own accounts. Spring Security authenticates them, and the login is
kept in a server-side session identified by a session cookie.

## Advantages

- Spring Security supports it out of the box. It needs less custom code than JWT.
- The browser sends the cookie automatically. The frontend does not store any token, so XSS
  cannot steal it when the cookie is `HttpOnly`.
- Logout and revoking access are simple: invalidate the session on the server.
- Same-origin `/api` ([TDR-004](TDR-004-api-design.md)) means no cross-site cookie or CORS setup.

## Disadvantages

- The backend keeps session state. If we ever run several backend instances, sessions must be
  shared (e.g. Spring Session backed by the database) or requests must be sticky.
- Cookies are sent automatically, so the app is exposed to CSRF. We must keep CSRF protection on.
- We store passwords ourselves, so we are responsible for hashing them correctly.

## Consequences

- New dependency: `spring-boot-starter-security`. Security configuration goes in `config/`.
- Passwords are hashed with a slow hash (BCrypt via Spring's `PasswordEncoder`), never stored
  in plain text. User accounts are stored in PostgreSQL ([TDR-002](TDR-002-database-selection.md)).
- Session cookie flags: `HttpOnly`, `SameSite=Lax` (or `Strict`), and `Secure` when served over
  HTTPS.
- CSRF protection stays enabled. The React app reads the CSRF token Spring provides (cookie
  `XSRF-TOKEN`) and sends it back in the `X-XSRF-TOKEN` header on state-changing requests
  (`POST`, `PUT`, `PATCH`, `DELETE`).
- The API returns `401` for unauthenticated requests instead of redirecting to a login page,
  because the SPA handles the login screen itself.
- Change the session ID after login (Spring Security does this by default) to prevent session
  fixation.
- **Own accounts (decided 2026-11-23):** users register with an email and a password. An FH
  Dortmund login may be added later.
- Still open, decide when building login:
  - Do we need roles? If yes, which ones and what may each do?
  - Self-registration, or accounts created by an admin?
  - Session timeout length.

## Revisit when

- The backend needs to run as several instances (then add shared sessions, or reconsider JWT).
- A non-browser client (mobile app, another service) needs to call the API.
- Users should log in with an existing account (university, GitHub). Then add OAuth2/OIDC
  (Option C) on top of Spring Security.

## Implementation status (2026-11-24)

Implemented as decided: own accounts (username + password, BCrypt), the login kept in the server
session (`JSESSIONID`, HttpOnly, SameSite=Lax, 8 h timeout), session id changed after login,
CSRF on with the `XSRF-TOKEN` cookie and `X-XSRF-TOKEN` header, and `401` instead of redirects.
Endpoints: `/api/auth/register`, `/login`, `/logout`, `/me`, `/csrf`. No roles yet; no rate limit
on login yet (see TDR-005 usage limits). Account deletion is still to be built.

## Implementation status (2026-11-26)

Added since the first status:

- **Login rate limit (2026-11-25):** 5 wrong passwords for the same username and address block
  login for 15 minutes (429), even with the right password; a success clears the count. Kept in
  memory, so a restart resets it; behind nginx the address is the proxy's.
- **Account deletion (2026-11-25):** "Delete my account" needs the password and removes the user
  and, through `AccountDeletedEvent`, every Drill, answer, result and Resume Report.
- **Password limits (2026-11-25):** 8 characters to **72 bytes** (BCrypt uses only the first 72
  bytes, so the limit counts bytes, not characters).
- **Password rules (2026-11-26):** at least one uppercase letter, one number and one symbol
  (`AccountService.register`). The sign-up screen shows the rules and a strength meter while
  typing; the server is the one that enforces them.
- **Login screens:** create account and log in are separate screens; a logged-out visit to a
  protected page shows Log in, then opens that page
  ([PDR-005](../product/PDR-005-design-v3.md)).
- Still open: roles, and whether self-registration stays (it does for now).
