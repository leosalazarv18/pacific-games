# Pacific Games

[![CI](https://github.com/leosalazarv18/pacific-games/actions/workflows/ci.yml/badge.svg)](https://github.com/leosalazarv18/pacific-games/actions/workflows/ci.yml)

A full-stack sportsbook **demo** for a developer portfolio, in two parts:

- **`server/`**: a Node.js and Express 5 API in TypeScript. It simulates the matches, sets the prices, takes bets and settles them. Data lives in the built-in `node:sqlite`.
- **`mobile/`**: an Expo (React Native) app in TypeScript for iOS, Android and the web.

**Live demo:** <https://pacific-games.onrender.com> (free hosting: the first visit can take up to a minute while it wakes up).

> **18+ portfolio demo. Virtual coins only.** There is no real money, deposit, withdrawal or prize.
> Teams, leagues, matches and odds are fictional. The product flow takes inspiration from mobile
> sportsbook apps; the name, logo, mascot and artwork here are original. Not affiliated with any operator.

![Home, live match, bet slip and settled bet](docs/showcase.png)

## Features

- Live and upcoming football and basketball, in league panels with price columns and search
- Match page: live clock, pitch or court tracker, markets, and football stats and timeline
- Bet slip: singles and combos, confirmation when odds change, suspended markets, booking codes to share a coupon
- My bets as receipts: the result of each selection, stake and return
- Demo accounts (18+ confirmation), a coin wallet, a daily bonus and an activity ledger
- Phone-first layout, with a centred column on tablets and desktop browsers

More screens are in [`docs/screenshots`](docs/screenshots).

```
server/src
  index.ts       wiring: config from env, simulation timer, HTTP server, JSON logs, graceful shutdown
  app.ts         routes, CORS, error mapping, JSON 404/405, serving the web build
  engine.ts      match simulation             odds.ts       pricing and grading
  bets.ts        placement and settlement     wallet.ts     coins and daily bonus
  auth.ts        accounts and sessions        rateLimit.ts  sign-in and booking-code limiter
  rules.ts       limits shared with the app   types.ts      API contract, shared with the app (types only)
  store.ts       match state: persist, advance, settle
server/test      node:test suites: one per module, plus the HTTP API
mobile/src
  app/           screens (file-based routes)
  components/    UI and original SVG artwork
  lib/           API client, auth, live feed, bet slip state, design tokens (theme.ts)
docs/coverage.md committed coverage summary
Dockerfile       one image serving the API and the web app
render.yaml      the Render deployment, built from the Dockerfile
```

## Prerequisites

| Tool | Version | Tested with |
|---|---|---|
| Node.js | 22.18+ (for `node:sqlite` and for running the TypeScript sources without a build step) or 24 LTS | 22.23.5 |
| npm | comes with Node | 10.9.9 |
| Expo Go | supporting SDK 58, to try the app on a phone | Expo CLI 58.1.22 |
| Docker | optional, any recent version | |

## Run

### API

```sh
cd server
npm install
npm run dev
```

It listens on <http://localhost:4000> and logs one JSON line per API request. Ctrl+C (SIGINT) or SIGTERM stops it cleanly: it stops the simulation, lets requests in flight finish (their connections then close instead of staying open), and closes the database. A second Ctrl+C stops it at once; anything still open after 10 seconds is cut off.

| Variable | Default | Meaning |
|---|---|---|
| `PORT` | `4000` | Port to listen on |
| `SIM_SPEED` | `15` | Game seconds per real second. 15 plays a football match in 6 minutes; try `90` for a quick settlement demo |
| `DB_PATH` | `data/pacific.db` | SQLite file. Delete it to reset all data |
| `WEB_DIR` | not set | Folder with the web build of the app, served at `/`. The API behaves the same with or without it. The server refuses to start if the folder has no `index.html` |
| `CORS_ORIGINS` | local and private-network addresses | Comma-separated browser origins allowed to call the API from another address |
| `TRUST_PROXY` | `0` | Number of proxies in front of the server (`1` on Render), so the rate limiter sees each visitor's own address. Must be a whole number; the server refuses to start otherwise |

### App

With the API running, in a second terminal:

```sh
cd mobile
npm install
npx expo start
```

- **Phone:** join the same Wi-Fi as your computer and scan the QR code with Expo Go. If Expo Go does not support SDK 58 yet, use a [development build](https://docs.expo.dev/develop/development-builds/introduction/).
- **Simulator or browser:** press `i`, `a` or `w` in the Expo terminal.
- The app looks for the API on port 4000 of the machine serving the bundle. If that fails (a tunnel, a hosted API), copy `mobile/env.example` to `mobile/.env`, set `EXPO_PUBLIC_API_URL` and restart Expo. Allow port 4000 through your firewall.

### Both together, as in production

```sh
cd mobile && npm install && npx expo export --platform web && cd ..
cd server && npm install && WEB_DIR=../mobile/dist npm start
```

Open <http://localhost:4000>. `npm start` runs the TypeScript sources with Node's built-in type stripping, with no build step.

### Docker

```sh
docker build -t pacific-games .
docker run -d --name pacific -p 4000:4000 pacific-games
```

Open <http://localhost:4000>. Stop and remove it with `docker rm -f pacific`.

The image is built in three stages. The API is linted, typechecked and tested, and its production dependencies are installed (4.4 MB). The app is typechecked and exported for the web. The final `node:22-slim` image holds only the API sources, those dependencies and the web build, and runs as the unprivileged `node` user, with a `HEALTHCHECK` on `/api/health`. A failing test fails the build, so a broken change can't become an image.

### Deploy on Render

`render.yaml` describes one free web service built from the Dockerfile. In Render choose **New → Blueprint** and pick this repository; every push to `main` deploys again. On the free plan the service sleeps after about 15 minutes without visitors, and it has no persistent disk, so accounts and bets reset when it restarts or redeploys.

## Tests and coverage

```sh
cd server
npm test              # all suites
npm run coverage      # with coverage, failing below the goals
npm run lint          # oxlint, no warnings allowed
npm run typecheck
npm run check         # lint, typecheck and coverage together

cd mobile
npm run lint
npm run typecheck
```

| Layer | Coverage | Goal |
|---|---|---|
| API, `server/src` | **97.2%** of lines, **95.1%** of branches, **100%** of functions | ≥ 90% lines and functions, ≥ 85% branches |
| App | no automated tests yet: lint and typecheck only | see [Future improvements](#future-improvements) |

`index.ts` is wiring only and has no unit tests; it is checked by the Docker smoke test in CI. Full output and the reasons for every line reported as uncovered: [docs/coverage.md](docs/coverage.md).

What is tested (61 tests):

- **Pricing** (`odds.test.ts`): the margin on every market, favourites, late leads, total lines, suspension rules, the Poisson distribution and the grading of every market type, including unknown markets.
- **Rules and bets** (`rules.test.ts`, `bets.test.ts`): combo odds rounding, coupon validation (1 to 10 picks, one per match) and resolving picks against open markets only.
- **Simulation** (`engine.test.ts`): 50 minutes of simulation (1,500 ticks) with no team in two fixtures at once, no draws in basketball, kick-off timing and state surviving a restart.
- **HTTP API** (`api.test.ts`): sign-up and sign-in rules, sessions, placing bets (stale odds, bad stakes, overdrafts, suspended markets), settlement (wins paid once, losses, void legs, refunds), the wallet and ledger, booking codes (including the 3 KB size limit and their rate limit), the error format, JSON 404 and 405, body and URL errors, hidden 500s, serving the web build (and refusing to start without one), CORS and per-visitor rate limiting behind a proxy.

CI runs all of this on every push, then builds the Docker image and smoke-tests the running container.

## API

All paths start with `/api`. Request and response bodies are JSON. Signed-in routes need `Authorization: Bearer <token>`, with the token from register or login. Amounts are integer coin cents: `100000` is 1,000.00 coins.

| Method | Path | Auth | Body | Returns |
|---|---|---|---|---|
| GET | `/health` | | | `{ "ok": true }` |
| POST | `/auth/register` | | `username`, `email`, `password`, `isAdult` | 201, `token` and `user` |
| POST | `/auth/login` | | `identifier` (username or email), `password` | `token` and `user` |
| POST | `/auth/logout` | | | 204; ends the session in the `Authorization` header, if there is one |
| GET | `/me` | ✓ | | `user` |
| GET | `/matches` | | | `matches` (live first) and `serverTime` |
| GET | `/wallet` | ✓ | | `user`, `transactions`, `dailyBonus`, `nextBonusAt` |
| POST | `/wallet/daily-bonus` | ✓ | | the wallet after the bonus |
| GET | `/bets` | ✓ | | the latest 50 `bets` |
| POST | `/bets` | ✓ | `picks` (each `matchId`, `marketId`, `selectionId`, `odds`), `stake` | 201, `bet` and the new `balance` |
| POST | `/booking-codes` | | `picks` | 201, a six-character `code` |
| GET | `/booking-codes/:code` | | | the `picks` still open, at current odds |

`/auth/register`, `/auth/login` and `POST /booking-codes` allow 30 requests a minute per visitor.

### Examples

Success:

```sh
curl -s -X POST http://localhost:4000/api/auth/register -H 'Content-Type: application/json' \
  -d '{"username":"demo_user","email":"demo@example.com","password":"password123","isAdult":true}'
# 201 {"token":"8b0d…b0c1","user":{"id":1,"username":"demo_user","email":"demo@example.com","balance":100000}}

curl -s -X POST http://localhost:4000/api/bets -H 'Content-Type: application/json' -H "Authorization: Bearer $TOKEN" \
  -d '{"picks":[{"matchId":"135f5729","marketId":"1x2","selectionId":"home","odds":2.23}],"stake":500}'
# 201 {"bet":{"id":1,"stake":500,"odds":2.23,"potentialPayout":1115,"status":"open","createdAt":1798621234757,"legs":[…]},"balance":99500}

curl -s -X POST http://localhost:4000/api/booking-codes -H 'Content-Type: application/json' \
  -d '{"picks":[{"matchId":"135f5729","marketId":"1x2","selectionId":"home","odds":2.23}]}'
# 201 {"code":"QAZMF4"}
```

Errors:

```sh
# The price moved: the bet is refused and the current price comes back for the user to confirm
curl -s -X POST http://localhost:4000/api/bets -H 'Content-Type: application/json' -H "Authorization: Bearer $TOKEN" \
  -d '{"picks":[{"matchId":"135f5729","marketId":"1x2","selectionId":"home","odds":9.99}],"stake":500}'
# 409 {"error":{"code":"odds_changed","message":"Odds have changed. Review and confirm again.",
#      "details":{"odds":[{"matchId":"135f5729","marketId":"1x2","selectionId":"home","odds":2.23}]}}}

curl -s -X POST http://localhost:4000/api/bets -H 'Content-Type: application/json' -H "Authorization: Bearer $TOKEN" \
  -d '{"picks":[{"matchId":"135f5729","marketId":"1x2","selectionId":"home","odds":2.23}],"stake":5}'
# 400 {"error":{"code":"invalid_stake","message":"Stake must be between 1 and 10,000 coins."}}

curl -s http://localhost:4000/api/wallet
# 401 {"error":{"code":"unauthorized","message":"Please sign in again."}}

curl -s -X DELETE http://localhost:4000/api/matches
# 405 (Allow: GET, HEAD) {"error":{"code":"method_not_allowed","message":"Use GET or HEAD for this path."}}
```

### Error codes

Every error has the same shape: `{ "error": { "code", "message", "details"? } }`. `code` is stable and meant for programs; `message` is written for people and the app shows it as it is.

| Status | Code | When |
|---|---|---|
| 400 | `invalid_json` | The body is not valid JSON |
| 400 | `invalid_username`, `invalid_email`, `invalid_password` | A sign-up field breaks its rule (3–20 letters, numbers or underscores; a valid email; 8–128 characters) |
| 400 | `age_required` | Sign-up without `isAdult: true` |
| 400 | `invalid_picks` | Not 1 to 10 picks, or a booking coupon over 3 KB |
| 400 | `same_match` | Two picks on the same match |
| 400 | `invalid_stake` | The stake is not a whole number of cents from 100 to 1,000,000 |
| 400 | `bad_request` | Any other malformed request, such as a broken percent-encoding in the URL or a corrupt compressed body |
| 401 | `bad_credentials` | Wrong username, email or password |
| 401 | `unauthorized` | Missing, wrong or expired session token |
| 404 | `code_not_found` | No such booking code |
| 404 | `not_found` | No API endpoint at this path |
| 405 | `method_not_allowed` | The path exists but not with this method; the `Allow` header lists the methods |
| 409 | `account_exists` | The username or email is taken |
| 409 | `market_unavailable` | A selection is suspended or closed; `details.pick` says which |
| 409 | `odds_changed` | A price moved; `details.odds` has the current prices |
| 409 | `insufficient_funds` | The balance is lower than the stake |
| 409 | `bonus_claimed` | The daily bonus was claimed in the last 24 hours |
| 413 | `payload_too_large` | The body is over 16 KB |
| 415 | `bad_request` | The body uses an unsupported character set or `Content-Encoding` |
| 429 | `rate_limited` | Too many sign-in or booking-code requests from one visitor |
| 500 | `server_error` | An unexpected failure; the details are logged as one JSON line, never sent |

## Design decisions and assumptions

**Money and bets**

- **The server sets the price.** Odds sent by the app are only compared with the current ones. Any difference returns `409 odds_changed` with the new prices, and the app asks the user to confirm again.
- **Coins are integer cents** end to end, so there are no rounding errors in balances. Debits, payouts and refunds each run in one database transaction together with their ledger entry. A database `CHECK` blocks negative balances, and a debit only succeeds if the balance covers it (`UPDATE … WHERE balance >= ?`), so two bets at once cannot overdraw.
- **Settlement pays a coupon exactly once**, however often it runs, because it only touches bets that are still open.
- **Void legs, not stuck bets.** A leg the server cannot grade, such as a market that no longer exists, is void: it drops out of the combo, the rest is repriced, and an all-void coupon refunds the stake. Settlement never throws on bad data.
- **One set of rules.** `server/src/rules.ts` holds the stake limits, bonuses and combo rounding. The API and the app both import it, so the checks in the app and on the server cannot drift apart.

**Pricing and simulation**

- **Football** uses a Poisson model on the time left and the current score; **basketball** uses a normal approximation of the final margin and total. A 6% margin is applied to every market, and no price goes below 1.01.
- **Markets suspend** for a few seconds after a goal and in the last 3% of a match, as a real book would. Both-teams-to-score closes once it is decided.
- **The simulation** runs in the API process on a 2-second timer, capped at 10 seconds per step so a sleeping laptop does not fast-forward whole matches. Match state is saved to SQLite, so a restart resumes the same matches.
- It is a simulation for a demo, not a real trading model.

**API**

- **400, 409 and 422.** 400 means the request itself is wrong. 409 means the request is valid but conflicts with the current state: a price moved, the money ran out or the bonus was already claimed. The app shows each case differently, so this API has no 422.
- **Every `/api` response is JSON**, including 404, 405 and body errors. Express would answer those with HTML pages, so a fallback after the routes answers any unknown path with 404, or with 405 and an `Allow` header when the path exists with other methods.
- **Unexpected errors are hidden.** A 500 says only "Something went wrong."; the error is logged on the server.
- **CORS only where needed.** The hosted web app and the API share one address, and native apps don't use CORS, so by default only local and private-network origins (the Expo dev server) may call the API from another address. `CORS_ORIGINS` sets an explicit list.
- **Rate limiting per visitor.** A fixed-window limiter slows down password guessing and booking-code spam. Behind Render's proxy, `TRUST_PROXY=1` makes it read the visitor's address from `X-Forwarded-For`; without it, every visitor would share the proxy's limit. The limiter is in memory, which suits one server.
- **Bodies are capped at 16 KB**, and the server sets request, header and keep-alive timeouts (10 s, 5 s and 60 s), checked every second.
- **Security basics:** scrypt password hashes, session tokens stored only as SHA-256 hashes, tokens in SecureStore on the phone. Unknown usernames are checked against a dummy hash, so the response time doesn't reveal which accounts exist.

**Serving and operations**

- **One address in production.** The API serves the web build from `WEB_DIR`. `/api` routes always come first, and other paths such as `/match/abc` load the app shell so deep links work. If `WEB_DIR` has no `index.html` the server refuses to start, so a wrong setting fails the host's health check and the previous version stays live.
- **No build step for the API.** Node 22.18+ runs the TypeScript sources directly by removing the types, so production needs neither `tsc` output nor `tsx`. The code uses only syntax that can be erased this way.
- **JSON logs, one line per API request** (the 2-second match feed is left out unless it fails), and unexpected errors as one JSON line too.
- **A clean shutdown on SIGTERM**, which Render and Docker send before stopping a container. Requests in flight finish and their connections are told to close; otherwise Render's kept-alive connections would hold the server open until it was killed.

**App**

- **Design system in one file.** `theme.ts` holds colour roles (`ink`, `primary`, `positive`…), a six-step type scale, spacing and three corner radii; screens never use raw values. One vermilion accent marks the main action and live play, and green and red only mean results or price moves. Every text and background pair meets WCAG AA contrast.
- **Typography that works everywhere.** Custom fonts ship one file per weight, so `components/Text.tsx` maps `fontWeight` to the right Archivo file. Prices and amounts use tabular figures, so odds don't shift as they change.
- **Polling, not sockets.** The app polls the match feed every 2 seconds, pauses in the background and never overlaps requests. It is simpler to host on a free plan.

**Tooling**

- **oxlint** for both parts, with no warnings allowed. The rules turned off in `.oxlintrc.json`, and why:

  | Rule | Where | Why it is off |
  |---|---|---|
  | `oxc/no-async-endpoint-handlers` | API | Written for Express 4. Express 5 sends a rejected promise from an async handler to the error handler |
  | `no-console` | API | The server logs JSON lines to stdout and stderr on purpose |
  | `react/react-in-jsx-scope` | app | The current JSX transform does not need `React` in scope |
  | `react/style-prop-object` | app | `expo-status-bar` takes a string `style`, such as `"light"` |
  | `react/no-unstable-nested-components` (`allowAsProps`) | app | Expo Router's `tabBar` prop takes a render function by design |
  | `unicorn/consistent-function-scoping` | both | Small helpers stay next to the code that uses them, for reading order |
  | `unicorn/no-array-sort`, `unicorn/no-array-reverse` | both | Only used on arrays just built for that purpose, such as `[...list].sort()` |

  The wallet screen has one disabled line: its effect lists the balance as a deliberate trigger to reload, and the comment above it says so.
- **TypeScript `strict`** in both parts. The app imports the API's types (`server/src/types.ts`) as types only, so the contract is checked at compile time on both sides. The API also sets `erasableSyntaxOnly`, so `tsc` rejects any syntax that Node's type stripping could not run.

## Future improvements

- **Tests for the app:** Jest and React Native Testing Library for the bet slip, formatting and sign-in, and Playwright end-to-end tests of the web build (register → bet → settle).
- **Server-sent events** for the match feed instead of polling.
- **A managed database and a shared rate limiter** (for example Postgres and Redis), so accounts survive restarts and more than one server can run.
- An OpenAPI description of the API, checked against the routes in CI.
- More of the product: cash-out, a casino lobby, promotions and password reset.

## AI usage

This project was built with [Claude Code](https://claude.com/claude-code). [CLAUDE.md](CLAUDE.md) holds the rules it follows in this repository: the layout, the money and pricing rules that must not change, and the checks to run. [PROMPTS.md](PROMPTS.md) records the prompts behind the quality pass that added the unified errors, the new tests, Docker, CI and this README, and how each change was reviewed.
