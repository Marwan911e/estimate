# Frontend engineering

## Folder structure

| Folder | Purpose |
| ------ | ------- |
| `src/api/` | All calls to the backend (`client.js`) |
| `src/components/` | Reusable UI pieces |
| `src/pages/` | One component per screen |
| `src/hooks/` | Custom React hooks (shared stateful logic) |
| `src/assets/` | Images and static files imported by code |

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

## `useEffect` for loading data

`App.jsx` loads the message in `useEffect(..., [])`: run once after the first render. The
`.catch` shows an error instead of failing silently when the backend is down.
