# Agent Workflow

Roles: Principal Architect, Product Manager, UI/UX Designer, Frontend Architect, Desktop/Tauri, Backend Architect, Extension Platform, AI Orchestration, Asset Management, QA/Security.

Process: repository discovery -> specialist analysis -> architecture synthesis -> foundation prep -> approval -> implementation.

Rules: delegate only when useful; communicate via docs/contracts; no silent shared changes; document alternatives; report incomplete work honestly.

## Scheduled workforce (opencode-scheduler, `studio-*`)

Four active jobs share this repo; each prompt is self-contained (agents have no
memory). They run as a **completion-driven relay loop**, not on a fixed cron
cadence:

```
studio-backend-core -> studio-screens -> studio-mocks -> studio-ci
        ^                                                                |
        +-------------------------(ALWAYS)--------------------------------+
```

Each job is `@once`; the scheduler re-arms the next job the instant the current
one finishes (`--on ALWAYS`, so a failure never stalls the loop). Only the root
job starts on setup; there is no wait time between agents. The timeout is a
safety cap only — agents finish promptly once a complete batch ships, then hand
off. The loop needs no human input and never idles.

The authoritative execution queue is `docs/AUTONOMOUS_BACKLOG.md`. Phases 2–6
are all open; no job waits on a human decision. Agents make small reversible
choices, document them, and keep shipping.

| Job | Loop position | Owns (may write) | Never touches |
|-----|---------------|------------------|---------------|
| `studio-backend-core` | root → screens | `backend/**`, `frontend/src/types/**`, backlog (backend rows) | other frontend dirs |
| `studio-screens` | after backend → mocks | `frontend/src/app,layout,navigation,stores,ui,features,styles`, `App.tsx`, `main.tsx`, `index.css`, backlog (screens rows) | `frontend/src/{types,api,lib,hooks}`, `backend/`, `.github/` |
| `studio-mocks` | after screens → ci | `frontend/src/lib`, `frontend/src/hooks`, `frontend/src/api` (incl. `lib/mock`), backlog (mocks rows) | `frontend/src/types`, `backend/`, UI dirs |
| `studio-ci` | after mocks → backend | `.github/`, repo config, tooling, backlog (CI rows) | product code (reports failures with owner instead) |

Rules for scheduled agents:

- Contract parity: `frontend/src/types` mirrors `backend/app/schemas`
  (checked by backend contract tests). Neither side changes alone; the backend
  job owns both sides atomically.
- New mock queries land atomically: `mockApi` + `ApiClient` + `httpApiClient`
  + `queryKeys` + `useQueries` + test, in one run.
- Definition of done: `npm run lint`, `npm test`, `npm run build` green
  (frontend jobs); `python3 -m pytest -q` green (backend job).
- `studio-ci` keeps HTTP smoke checks in `backend/scripts/live_smoke.py` and
  calls that script from the workflow. Never append inline smoke heredocs to
  `.github/workflows/ci.yml`; GitHub rejects any workflow file over 500 KB
  before the size guard can run.
- Before committing CI changes, run
  `python3 backend/scripts/check_workflow_sizes.py`, `actionlint` over the
  workflows, and the live smoke script against a local in-memory API. Coverage
  steps are the single test execution for the frontend and backend suites.
- Blocked by another area: note owner in the final report, move to next item.
- **Never idle.** Do not report `QUEUE-EMPTY` / `ALL-GREEN` and exit while any
  unchecked backlog item exists that you could start. If your owned column is
  empty, add the next useful improvement to the Never-empty well and ship it.
- Never mark work "blocked on human", "gated", or "needs approval".
