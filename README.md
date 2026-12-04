# Pacific Games

A fullstack sportsbook **demo** for a developer portfolio: an Expo (React Native) app and a Node.js API.

> **18+ portfolio demo. Virtual coins only.** There is no real money, deposit, withdrawal or prize.
> Teams, leagues, matches and odds are fictional. The product flow takes inspiration from mobile
> sportsbook apps; the name, logo, mascot and artwork here are original. Not affiliated with any operator.

![Home, live match, bet slip and settled bet](docs/showcase.png)

## Features
- Home with sport shortcuts (live counts), a welcome or daily-bonus panel, fixtures starting soon and matches in play
- Live and upcoming football and basketball in league panels with 1 X 2 price columns, with search
- Match page: live clock, pitch/court tracker, markets, and football stats and timeline
- Bet slip: singles and combos, odds-change confirmation, suspended markets, booking codes
- My bets as receipts: per-selection results, stake and return
- Demo accounts (18+ confirmation), coin wallet, daily bonus, activity ledger, bet history
- Responsive layout: phone-first, with a centred column on tablets and desktop browsers

More screens are in [`docs/screenshots`](docs/screenshots).

## Stack
| Layer | Tech |
|---|---|
| Mobile | Expo SDK 58, React Native 0.88, TypeScript, Expo Router, react-native-svg, SecureStore, Archivo and Big Shoulders fonts |
| API | Node.js, Express 5, TypeScript, built-in `node:sqlite` |
| Tests | `node:test` API integration tests |

## Run it
You need **Node 22.13+** (or 24.3+). Use two terminals.

```bash
# 1. API (http://localhost:4000)
cd server
npm install
npm run dev

# 2. App
cd mobile
npm install
npx expo start
```

- **Phone:** put it on the same Wi-Fi as your computer and scan the QR code with Expo Go. Expo Go must support SDK 58;
  if it reports an incompatible project, use a [development build](https://docs.expo.dev/develop/development-builds/introduction/).
- **Simulator / browser:** press `i`, `a` or `w` in the Expo terminal.
- The app looks for the API on port 4000 of the machine serving the bundle. If that fails (tunnel, hosted API),
  copy `mobile/env.example` to `mobile/.env`, set `EXPO_PUBLIC_API_URL`, and restart Expo.
- Allow port 4000 through your firewall.

`SIM_SPEED` sets game seconds per real second. The default, 15, plays a football match in 6 minutes.
For a quick settlement demo: `SIM_SPEED=90 npm run dev`. To reset all data, delete `server/data/`.

## Checks
```bash
cd server && npm run typecheck && npm test
cd mobile && npm run typecheck
```

## How it works
```
mobile/src
  app/          screens (file-based routes)
  components/   UI and original SVG artwork
  lib/          API client, auth, live feed, bet slip state, design tokens (theme.ts)
server/src
  engine.ts     match simulation        odds.ts       pricing and grading
  bets.ts       placement, settlement   auth.ts       accounts and sessions
  wallet.ts     coins and daily bonus   app.ts        HTTP routes
  rules.ts      shared limits           rateLimit.ts  sign-in and booking-code limiter
  types.ts      API contract, shared with the app as types only
```

Design decisions worth discussing in an interview:
- **The server sets the price.** Odds sent by the app are only compared; any change returns `409 odds_changed`.
- **Money-safe habits.** Coins are integer cents; debits, payouts and refunds run in transactions with a ledger entry;
  a database check blocks negative balances; settlement pays a coupon only once.
- **Void legs, not stuck bets.** A leg the server cannot grade is void: it counts at 1.00 and the rest of the
  combo is repriced; an all-void coupon refunds the stake. Settlement never throws on bad data.
- **One set of rules.** `server/src/rules.ts` (stake limits, bonuses, combo rounding) is imported by both the API
  and the app, so client checks and server checks cannot drift apart.
- **Pricing model.** Football uses a Poisson model on remaining time and score; basketball uses a normal
  approximation. Markets suspend after goals and near full time. It is a simulation, not a real trading model.
- **Security basics.** scrypt password hashes, hashed session tokens, rate-limited sign-in, SecureStore on device.
  Unknown usernames are checked against a dummy hash so timing does not reveal which accounts exist.
- **Design system in one file.** `theme.ts` holds colour roles (`ink`, `primary`, `positive`...), a six-step type
  scale, spacing and three corner radii; screens never use raw values. Neutral ink and paper carry the layout, one
  vermilion accent marks the main action and live play, and green/red only mean results or price moves. Every
  text/background pair meets WCAG AA contrast.
- **Typography that works on every platform.** Custom fonts ship one file per weight, so `components/Text.tsx`
  maps `fontWeight` to the right Archivo file. Prices and amounts use tabular figures, so columns line up and
  odds don't shift as they change.

## API
| Method | Path | Auth |
|---|---|---|
| POST | `/api/auth/register`, `/api/auth/login`, `/api/auth/logout` | |
| GET | `/api/me`, `/api/wallet`, `/api/bets` | ✓ |
| POST | `/api/wallet/daily-bonus`, `/api/bets` | ✓ |
| GET | `/api/matches`, `/api/booking-codes/:code` | |
| POST | `/api/booking-codes` | |

## Deploy on Render
`render.yaml` describes one free web service. Its build exports the web app, and the server then serves both the app and
`/api` from the same address. In Render choose **New → Blueprint** and pick this repository.

To try the same setup locally:

```bash
cd mobile && npx expo export --platform web
cd ../server && WEB_DIR=../mobile/dist npm start   # http://localhost:4000
```

On the free plan the service sleeps after about 15 minutes without visitors, so the first visit after that is slow. It
also has no persistent disk, so accounts and bets reset on every restart or deploy.

## Limits and next steps
- Built as a demo. A real public service would need restricted CORS, a managed database and shared rate limiting.
- The app polls every 2 seconds; WebSockets or SSE would be the next step.
- Not included yet: casino lobby, promotions/missions, early cash-out, password reset.
