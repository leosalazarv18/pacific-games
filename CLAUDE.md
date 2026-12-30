# CLAUDE.md

Guidance for Claude Code when working in this repository.

## Project

Pacific Games, a sportsbook demo for a developer portfolio. Virtual coins only: there is no real money anywhere,
and nothing may suggest otherwise.

- `server/`: Node.js, Express 5 and TypeScript API. It simulates the matches, prices the markets, takes bets and
  settles them, with data in `node:sqlite`.
- `mobile/`: Expo (React Native) and TypeScript app for iOS, Android and the web.

Correctness and clarity come before new features. Do not add libraries or abstractions without a clear reason.

## Layout

```
server/src/index.ts     wiring only: env config, simulation timer, server start, logs, shutdown
server/src/app.ts       routes, CORS, error mapping, JSON 404/405, static web build
server/src/engine.ts    match simulation (pure, takes an Rng so tests are deterministic)
server/src/odds.ts      pricing and grading (pure)
server/src/bets.ts      coupon validation, placement, settlement
server/src/wallet.ts    balance, ledger, daily bonus
server/src/auth.ts      accounts and sessions
server/src/store.ts     match state: load, advance, settle, save
server/src/db.ts        SQLite schema and the transaction() helper
server/src/errors.ts    ApiError
server/src/rateLimit.ts in-memory per-visitor limiter
server/src/teams.ts     fictional leagues and clubs
server/src/rules.ts     limits shared with the app: constants and pure functions only, no imports
server/src/types.ts     the API contract; the app imports it as types only
server/test/            unit suites for the pure modules (odds, rules, bets, engine, rateLimit);
                        api.test.ts covers everything over HTTP, including auth, wallet and store;
                        helpers.ts holds the fixtures
mobile/src/app/         screens (Expo Router)
mobile/src/lib/         API client, auth, match feed, bet slip state, theme
```

## Rules that must not change

- The server is the only authority on prices. Never accept odds from the client; compare them and return
  `409 odds_changed` with the current prices.
- Money is integer coin cents. Every balance change runs in one `transaction()` with its ledger row, and the sum of
  a user's transactions always equals their balance.
- Settlement must be idempotent (only open bets are settled) and must never throw on unknown data: an ungradable
  leg is void.
- Errors are `ApiError(status, code, message, details?)`, sent as `{ error: { code, message, details? } }`.
  400 = malformed request, 401 = session, 404 = missing, 409 = valid but conflicts with current state.
  Every new code goes in the README's error table.
- `rules.ts` stays free of imports and Node APIs, because the app bundles it.
- The API runs with Node's type stripping, so use only erasable TypeScript: no `enum`, no `namespace`,
  no constructor parameter properties in `server/src`. `erasableSyntaxOnly` in tsconfig makes `tsc` enforce it.
- HTTP tests get a fresh visitor address per call (see helpers.ts), so rate limits never leak between tests;
  a rate-limit test passes `trustProxy` and sends its own address.

## Checks

Run these before saying a change is done:

```sh
cd server && npm run check        # oxlint (no warnings), tsc, all tests with coverage goals
cd mobile && npm run lint && npm run typecheck
```

Coverage goals (enforced by `npm run coverage`): 90% of lines and functions, 85% of branches in `server/src`.
New behaviour needs a test: a unit test for pure logic, an `api.test.ts` case for anything visible over HTTP.
If coverage numbers change, update `docs/coverage.md` and the README table.

## Style

- Explain why in comments, not what.
- Keep functions pure where possible and pass time (`now`) and randomness (`rng`) in, so tests can control them.
- User-facing text is plain English; the app shows `message` from the API as it is.
