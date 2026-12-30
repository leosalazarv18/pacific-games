## Prompt log

This log covers the quality pass that brought Pacific Games up to the standard of the
[FullStack-Calculator](https://github.com/leosalazarv18/FullStack-Calculator) assessment: one error format, focused
tests with coverage goals, Docker, CI and a full README. The app and API themselves were built earlier with Claude Code;
those prompts were not recorded.

The pass was done with Claude in one session. The requests are quoted as they were written. The step prompts below
are the specification each step had to meet, written in the calculator's format; the reviewer agent checked the code
against them.

### Request
> I want to improve my projects Trade4Ca$h and Pacific Games as it did the assessment FullStack-Calculator. What can you recommend me to do

Claude compared both projects with the calculator and proposed nine steps. Approved for Pacific Games: README, error
format, tests and coverage, Docker, CI.

> Are you using a reviewer as it was done in the calculator?

> are you going to write and use similar prompts that it was used in the calculator?

### Step 1: one error format
Prompt : Read server/src/app.ts and errors.ts. Every /api response must be JSON in the shape { error: { code, message, details? } }. Two traps: (1) Express answers an unknown path or a wrong method with an HTML page, so add a fallback after the API routes that returns a JSON 404 not_found, or a 405 method_not_allowed with an Allow header when the path exists with other methods; the web app's catch-all route must not count as an API route; (2) express.json errors must map to invalid_json (400) and payload_too_large (413), and other body errors keep their status. Restrict CORS to local and private-network origins by default, with CORS_ORIGINS to override. Add TRUST_PROXY so the rate limiter sees each visitor behind Render's proxy. In index.ts add JSON request logs, server timeouts and graceful shutdown on SIGTERM and SIGINT. Check each case with curl against the running server.

### Step 2: focused tests and coverage
Prompt : Split server/test/api.test.ts by module. Move fixtures into test/helpers.ts (a seeded random generator, an API started on a free port with an in-memory database, a match fixture). Add unit tests for odds.ts (margin on every market, favourites, late leads, total lines, suspension, Poisson values, grading every market type), rules.ts, bets.ts (coupon validation, resolving picks) and engine.ts (a long simulation, no basketball draws, kick-off, restart). Group the HTTP tests by feature and add cases for every row of the error table, JSON 404 and 405, body errors, a hidden 500, serving the web build, CORS, per-visitor rate limiting and request logging. Add npm scripts for coverage with enforced goals (90% lines and functions, 85% branches) and write docs/coverage.md, explaining every line reported as uncovered. Run npm run coverage and tell me the totals.

### Step 3: lint
Prompt : Add oxlint to server and mobile with "lint": "oxlint --deny-warnings". Fix real findings in the code. Turn a rule off only when it does not apply, and write down why. Run lint and typecheck in both.

### Step 4: Docker
Prompt : Write one multi-stage Dockerfile at the repo root. Stage 1: node:22-slim, npm ci in server, run lint, typecheck and tests, then prune to production dependencies. Stage 2: npm ci in mobile, typecheck, expo export for the web (the app imports server/src/rules.ts and types.ts, so copy them beside it). Stage 3: node:22-slim running the TypeScript sources with Node's type stripping (no tsx), the web build in WEB_DIR, the database in a writable folder, the non-root node user and a HEALTHCHECK on /api/health. Add a .dockerignore. Switch render.yaml to the Docker runtime with TRUST_PROXY=1. Build and run it, and check /api/health, /api/matches, / and a deep link.

### Step 5: CI
Prompt : Add .github/workflows/ci.yml running on pushes to main and on pull requests: an API job (npm ci, lint, typecheck, coverage with goals), an app job (npm ci, lint, typecheck, web export) and a Docker job that builds the image, starts it and checks /api/health, /api/matches, / and a JSON 404. Add the status badge to the README.

### Step 6: README and CLAUDE.md
Prompt : Rewrite README.md in the calculator's structure: overview with the live demo, prerequisites with tested versions, how to run the API, the app, both together and the Docker image, with every environment variable; tests and coverage with totals linking docs/coverage.md; the API as one endpoint table, 3 success and 3 error curl examples with -H 'Content-Type: application/json' using real responses, and the full error-code table; "Design decisions and assumptions"; "Future improvements"; "AI usage" linking PROMPTS.md and CLAUDE.md. Keep the existing design notes. Write CLAUDE.md with the layout, the money and pricing rules that must not change, and the checks to run.

### Review
*Steps 1–6 were sent to a separate reviewer agent, which had not seen the work, with these prompts as its checklist.
It ran every check, simulated the three Docker stages and probed the running server. It confirmed one bug and
reported 12 smaller findings; all were fixed:*

- **Bug (Step 1):** a request in flight during shutdown ended with `Connection: keep-alive`, so the server waited 10 s
  and exited with code 1 without closing the database. Requests in flight now get `Connection: close`, a second
  signal stops at once, and the reviewer's reproduction now stops cleanly in 2 s with exit code 0.
- **Docker (Step 4):** `.dockerignore` now excludes `.env` files, which could have pointed a local image's web app at a
  developer's machine.
- **Timeouts (Step 1):** the request and header timeouts are now checked every second instead of every 30.
- **Tests (Step 2):** added tests for the 3 KB coupon limit, a plain `bad_request` and the booking-code rate limit;
  each HTTP test now comes from its own address, so rate limits cannot leak between tests; the basketball loop is
  bounded; the restart test compares scores and clocks, not only ids. 60 tests.
- **Lint (Step 3):** every rule turned off now has its reason in the README.
- **Docs (Steps 2 and 6):** fixed the coverage table, the logout row, the 415 row, the log and shutdown wording, the
  bet example and the CLAUDE.md layout; `engines` now says Node 22.18.
- **Smaller fixes:** the CI smoke test checks that the 404 is JSON; `TRUST_PROXY` must be a whole number or the server
  refuses to start; `erasableSyntaxOnly` makes `tsc` reject syntax Node cannot run; unexpected errors are logged as
  one JSON line; the wallet ignores a response that arrives after the session changed.

### Deploy check
*After the push, CI passed (including the first real Docker build and its smoke test), but checking the live demo
found the home page answering with an error while the API worked. Render had kept `WEB_DIR=../mobile/dist` from the
old `render.yaml`, a path that does not exist in the Docker image. Fixed by setting `WEB_DIR=/app/web` in
`render.yaml`, and by making the server refuse to start when `WEB_DIR` has no `index.html`, so a wrong setting now
fails the health check and Render keeps the previous version live. A missing page is now a `not_found`, not a
`bad_request`. 61 tests.*
