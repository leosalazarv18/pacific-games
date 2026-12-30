# Test coverage

Recorded on 2026-12-30 with Node 22.23.5 and tsx 4.23.15, using Node's built-in test runner and its coverage
(`--experimental-test-coverage`). All 57 tests in 15 suites pass.

| Layer | Scope | Coverage | Goal (enforced) |
|---|---|---|---|
| API | `server/src` (all logic) | **97.0%** of lines, **95.0%** of branches, **100%** of functions | ≥ 90% lines, ≥ 85% branches, ≥ 90% functions |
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

```
# file          | line % | branch % | funcs % | uncovered lines
# --------------------------------------------------------------
# src           |        |          |         |
#  app.ts       |  97.30 |    92.00 |  100.00 | 145-148
#  auth.ts      |  99.00 |    87.18 |  100.00 | 97
#  bets.ts      |  99.36 |    91.89 |  100.00 | 149
#  db.ts        |  98.61 |   100.00 |  100.00 | 62
#  engine.ts    |  99.31 |    98.75 |  100.00 | 128
#  errors.ts    |  77.78 |   100.00 |  100.00 | 1-4
#  odds.ts      |  97.69 |   100.00 |  100.00 | 1 3 119
#  rateLimit.ts |  92.86 |    90.91 |  100.00 | 1 11
#  rules.ts     |  75.00 |   100.00 |  100.00 | 1-5 7
#  store.ts     |  93.75 |   100.00 |  100.00 | 7 32
#  teams.ts     |  95.35 |   100.00 |  100.00 | 1 3
#  wallet.ts    |  96.97 |   100.00 |  100.00 | 23
# --------------------------------------------------------------
# all files     |  96.99 |    94.96 |  100.00 |
```

## Why some lines show as uncovered

Every executable line is covered. The tests run the TypeScript sources through `tsx`, and the coverage tool maps
its results back to the original lines. Lines with no JavaScript of their own (comments, `import type`, interfaces,
type aliases) and some function signatures are then reported as uncovered, even though every function runs in the
tests (100% of functions). The totals can move by about a point between runs for the same reason.

| Lines | What they are |
|---|---|
| `app.ts` 145–148 | the `RouteLayer` interface, a type only |
| `errors.ts` 1–4, `rules.ts` 1–5 and 7, `odds.ts` 3, `teams.ts` 3 | comments |
| `odds.ts` 1, `rateLimit.ts` 1, `teams.ts` 1 | `import type`, removed at run time |
| `store.ts` 32 | a type alias |
| `auth.ts` 97, `bets.ts` 149, `db.ts` 62, `engine.ts` 128, `odds.ts` 119, `rateLimit.ts` 11, `store.ts` 7, `wallet.ts` 23 | function signatures; each function is called by the tests |

The branch gaps are fallbacks for missing input, such as `input.username ?? ''`, where the tests exercise the
error that follows rather than every way of reaching it.
