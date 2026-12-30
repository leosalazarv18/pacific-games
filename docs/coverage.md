# Test coverage

Recorded on 2026-12-30 with Node 22.23.5 and tsx 4.23.15, using Node's built-in test runner and its coverage
(`--experimental-test-coverage`). All 60 tests in 15 suites pass.

| Layer | Scope | Coverage | Goal (enforced) |
|---|---|---|---|
| API | `server/src` (all logic) | **97.1%** of lines, **95.0%** of branches, **100%** of functions | ≥ 90% lines, ≥ 85% branches, ≥ 90% functions |
| API | `server/src/index.ts` | not measured | wiring only; checked by the Docker smoke test in CI |
| App | `mobile/src` | no automated tests yet | lint and typecheck only |

`npm run coverage` fails if any goal is missed, and CI runs it on every push.

## Reproduce

```sh
cd server
npm ci
npm run coverage
```

## API, per file

One run of `npm run coverage`. The line figures for a few files move by a point or two between runs (see below);
the branch and function figures do not.

```
# file          | line % | branch % | funcs % | uncovered lines
# --------------------------------------------------------------
# src           |        |          |         |
#  app.ts       |  97.32 |    90.57 |  100.00 | 146-149
#  auth.ts      |  99.00 |    87.18 |  100.00 | 97
#  bets.ts      |  99.36 |    93.33 |  100.00 | 149
#  db.ts        | 100.00 |   100.00 |  100.00 |
#  engine.ts    | 100.00 |    98.75 |  100.00 |
#  errors.ts    |  72.22 |   100.00 |  100.00 | 1-5
#  odds.ts      |  97.69 |   100.00 |  100.00 | 1 3 119
#  rateLimit.ts |  92.86 |    90.91 |  100.00 | 1 11
#  rules.ts     |  70.83 |   100.00 |  100.00 | 1-5 7 22
#  store.ts     |  96.88 |   100.00 |  100.00 | 32
#  teams.ts     |  95.35 |   100.00 |  100.00 | 1 3
#  wallet.ts    |  96.97 |   100.00 |  100.00 | 23
# --------------------------------------------------------------
# all files     |  97.10 |    95.01 |  100.00 |
```

## Why some lines show as uncovered

Every executable line is covered. The tests run the TypeScript sources through `tsx`, and the coverage tool maps
its results back to the original lines. Lines with no JavaScript of their own (comments, `import type`, interfaces,
type aliases) and some function signatures are then reported as uncovered, even though every function runs in the
tests (100% of functions). Which of these lines get reported changes a little from run to run, so the line totals
move between about 97.1% and 97.9%; across runs, every line reported is one of those listed below.

| Lines | What they are |
|---|---|
| `app.ts` 146–149 | the `RouteLayer` interface, a type only |
| `errors.ts` 1–4, `rules.ts` 1–5 and 7, `odds.ts` 3, `teams.ts` 3 | comments |
| `errors.ts` 5 | the `class ApiError` line; every test of an error constructs it |
| `odds.ts` 1, `rateLimit.ts` 1, `teams.ts` 1 | `import type`, removed at run time |
| `store.ts` 32 | a type alias |
| `auth.ts` 97, `bets.ts` 149, `db.ts` 62, `engine.ts` 128, `odds.ts` 119, `rateLimit.ts` 11, `rules.ts` 22, `store.ts` 7, `wallet.ts` 23 | function signatures; each function is called by the tests |

The branch gaps are fallbacks for missing input, such as `input.username ?? ''`, where the tests exercise the
error that follows rather than every way of reaching it.
