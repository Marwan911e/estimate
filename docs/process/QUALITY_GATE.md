# Quality gate

A change can be merged only when the GitLab pipeline (`.gitlab-ci.yml`) succeeds. Every check below fails
the pipeline, except the one marked as a warning.

## What is checked

| Job | Check | Fails when |
|-----|-------|------------|
| `hygiene` | no `.env` committed, no merge conflict markers, no file over 5 MB | any of them is found |
| `frontend` | `npm run lint` | any ESLint problem, warnings included (`--max-warnings 0`) |
| `frontend` | `npm run test:coverage` | a test fails, or coverage of the tested code is below 90% lines / 70% statements / 70% branches |
| `frontend` | `npm run build` | the production build fails |
| `frontend-dependency-audit` | `npm audit --omit=dev --audit-level=high` | a high or critical vulnerability in a shipped dependency. **Warning only** (`allow_failure`), because it needs the npm registry |
| `backend` | build rules (Maven enforcer) | not Java 21 / Maven 3.9, or a dependency version declared twice |
| `backend` | `mvn verify` tests | any JUnit test fails. This includes the ArchUnit layering rules (web, service, repository, no cycles between features) and the PostgreSQL test (migrations, schema validation, append-only trigger) |
| `backend` | JaCoCo coverage | line coverage below 85% or branch coverage below 70% |

The pipeline publishes the test results and the coverage numbers on the merge request.

## What is not covered

- The React pages have no unit tests, so frontend coverage is measured only for `src/api/` and shared
  helpers (listed in `frontend/vite.config.js`). Counting the pages would make the number meaningless.
  Add a file to that list when it gets tests.
- The tests that call the real AI (`LiveModelInjectionTest`, `LiveJourneyTest`, `LiveResumeTest`) never run in
  CI: they need the FH network and cost lecturer server time. Run them by hand before a release.
- No browser tests, no Docker image build, no static security scanner. Possible later steps.

## Run the same checks locally

```
cd backend  && mvn verify                               # tests, ArchUnit, enforcer, coverage check
cd frontend && npm run lint && npm run test:coverage && npm run build
```

The coverage report is in `backend/target/site/jacoco/index.html`. Do not run `mvn spring-boot:run` and
`mvn verify` at the same time: both write to `backend/target/` and the tests then fail with
"Unable to create test class".

## Changing a limit

The minimums are numbers, not goals. They sit a few points under the measured values (backend 91.2% lines and
78.4% branches on 2026-11-26; frontend tested code about 98% lines).

- Backend: `coverage.line.minimum` and `coverage.branch.minimum` at the top of `backend/pom.xml`.
- Frontend: `test.coverage.thresholds` in `frontend/vite.config.js`.

Raise a minimum when coverage has grown. Lowering one needs a reason in the merge request.

## One-time GitLab settings (a maintainer must switch these on)

The pipeline can only fail; the project settings make a failure block the merge. They cannot be set from the
repository:

1. **Settings > Merge requests > Merge checks: "Pipelines must succeed"**.
2. **Settings > Repository > Protected branches:** `dev` and `main` allow merging only through a merge request
   (no direct push), as CLAUDE.md already requires.
3. Optional: "All threads must be resolved".

Until the first setting is on, a red pipeline is only a warning to the reviewer.
