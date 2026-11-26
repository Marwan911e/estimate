# Frontend engineering

## Folder structure

| Folder | Purpose |
| ------ | ------- |
| `src/api/` | All calls to the backend (`client.js`) |
| `src/components/` | Reusable UI pieces |
| `src/pages/` | One component per screen |
| `src/styles/` | CSS, one file per area (drill, reports, skill card, ...) |
| `src/constants/` | Values shared by real screens (level names) |
| `src/data/` | Mock data, only for screens without a backend yet (Job Trial) |
| `src/` root | App shell (`App.jsx`), hash router, login state (`auth.jsx`), theme |

Keep mock data and real constants apart: a real screen should never import from `data/mock.js`,
so deleting the mock later cannot break it. Add `hooks/` or `assets/` when the first file needs
one, not before. Static files served as-is (favicon) go in `frontend/public/`.

## One API client

**What it is.** Components never call `fetch` with URLs themselves; they call functions like
`getHello()` from `src/api/client.js`.

**Why it matters.** The base URL, error handling and (later) auth headers live in one place.
When an endpoint changes, one file changes.

## Relative `/api` path and the dev proxy

**What it is.** The client calls `/api/hello`, not `http://localhost:8080/api/hello`. In
`npm run dev`, Vite forwards `/api` to port 8080 (`vite.config.js`). In Docker, nginx does the
same (`nginx.conf`).

**Why it matters.** The app works on any host and port, with no CORS needed.
See [TDR-004](../decisions/technical/TDR-004-api-design.md) and the lesson in
[ENGINEERING_LESSONS.md](ENGINEERING_LESSONS.md).

## Browser storage: `sessionStorage` vs `localStorage`

**What it is.** Both store strings in the browser, per site. `sessionStorage` lasts as long as the
tab; `localStorage` stays until it is cleared. Neither reaches the server or another device, and
both can throw (private windows, blocked storage), so every access is wrapped in `try/catch`.

**Where we use it.** `sessionStorage`: the technologies still to drill after the first one, Resume
Report draft answers, the one-time GitHub pop-up flag, the technology picked on the landing page.
`localStorage`: the light / dark theme.

**When it would be different.** Anything that must survive a closed tab or follow the user to
another device belongs on the server (see E15 in [brainstorming.md](../planning/brainstorming.md) and
[PDR-005](../decisions/product/PDR-005-design-v3.md)).

## Calling a third-party API from the browser

**What it is.** The GitHub pop-up calls `api.github.com` directly instead of going through `/api`.

**Why it matters.** It needs no token or backend code, but the rate limit is per user IP address
(60 per hour without a token), the third party sees the user's IP, and it is the one exception to
same-origin `/api`. See [TDR-007](../decisions/technical/TDR-007-github-in-browser.md).

## `useEffect` for loading data

`App.jsx` loads the message in `useEffect(..., [])`: run once after the first render. The
`.catch` shows an error instead of failing silently when the backend is down.
