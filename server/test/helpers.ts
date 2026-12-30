import type { AddressInfo } from 'node:net';
import { createApp, type AppOptions } from '../src/app.ts';
import { openDb } from '../src/db.ts';
import { buildMarkets } from '../src/odds.ts';
import { createStore } from '../src/store.ts';
import type { Match } from '../src/types.ts';

/** Deterministic random numbers (Park–Miller), so simulations and fixtures repeat exactly. */
export function seededRng(seed = 7) {
  return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
}

let visitor = 0;

/**
 * Starts the API on a free port with an in-memory database. Call `close()` when done.
 * Unless the test sets `trustProxy` itself, each `call()` comes from a new visitor address, so the rate
 * limiters never carry over from one test to the next; rate-limit tests send their own address.
 */
export async function startApi(options: AppOptions = {}) {
  const ownAddresses = options.trustProxy === undefined;
  if (ownAddresses) options = { ...options, trustProxy: 1 };
  const db = openDb(':memory:');
  const store = createStore(db, 15, seededRng());
  const server = createApp(db, store, options).listen(0);
  await new Promise((resolve) => server.once('listening', resolve));
  const origin = `http://127.0.0.1:${(server.address() as AddressInfo).port}`;
  let token = '';

  async function call(path: string, body?: unknown, auth: string | null = token, method?: string) {
    const res = await fetch(`${origin}/api${path}`, {
      method: method ?? (body === undefined ? 'GET' : 'POST'),
      headers: {
        'content-type': 'application/json',
        ...(auth ? { authorization: `Bearer ${auth}` } : {}),
        ...(ownAddresses ? { 'x-forwarded-for': `198.51.100.${visitor++ % 250}` } : {}),
      },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: res.status, headers: res.headers, body: (await res.json().catch(() => null)) as any };
  }

  return {
    db, store, origin, call,
    signIn(newToken: string) { token = newToken; },
    close: () => new Promise<void>((resolve) => { server.closeAllConnections(); server.close(() => resolve()); }),
  };
}

export type Api = Awaited<ReturnType<typeof startApi>>;

/** An upcoming match, skipping the given ids. */
export const openMatch = (api: Api, skip: string[] = []): Match =>
  [...api.store.matches.values()].find((m) => m.status === 'upcoming' && !skip.includes(m.id))!;

/** A pick on the first market of a match, at its current odds. */
export const pickFor = (m: Match, selection = 0) => {
  const market = m.markets[0]!;
  const s = market.selections[selection]!;
  return { matchId: m.id, marketId: market.id, selectionId: s.id, odds: s.odds };
};

/** Ends a match with this score, as the simulation would. */
export const finish = (m: Match, home: number, away: number) => {
  Object.assign(m, { status: 'finished', score: { home, away }, finishedAt: Date.now() });
  m.markets = buildMarkets(m);
};

/** A match in a known state, for pricing tests. */
export function fixture(overrides: Partial<Match> = {}): Match {
  const team = (name: string) => ({ name, short: name.slice(0, 3).toUpperCase(), color: '#000', accent: '#fff' });
  const zero = () => ({ home: 0, away: 0 });
  const m: Match = {
    id: 'm1', sport: 'football', league: 'Test League', home: team('Home'), away: team('Away'),
    status: 'live', startsAt: 0, clock: 0, duration: 90 * 60, score: zero(),
    stats: { yellow: zero(), red: zero(), corner: zero(), shots: zero() }, events: [],
    ball: { x: 0.5, y: 0.5, side: 'home', action: '' }, suspendedFor: 0,
    strength: { home: 1.5, away: 1.1 }, markets: [], ...overrides,
  };
  m.markets = buildMarkets(m);
  return m;
}
