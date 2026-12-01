import assert from 'node:assert/strict';
import type { AddressInfo } from 'node:net';
import { after, before, describe, test } from 'node:test';
import { createApp } from '../src/app.ts';
import { settleMatch } from '../src/bets.ts';
import { openDb } from '../src/db.ts';
import { buildMarkets, isWinner } from '../src/odds.ts';
import { createStore } from '../src/store.ts';
import type { Match } from '../src/types.ts';

function seededRng(seed = 7) {
  return () => { seed = (seed * 16807) % 2147483647; return (seed - 1) / 2147483646; };
}

describe('Pacific Games API', () => {
  const db = openDb(':memory:');
  const store = createStore(db, 15, seededRng());
  const server = createApp(db, store).listen(0);
  let base = '';
  let token = '';
  before(() => { base = `http://127.0.0.1:${(server.address() as AddressInfo).port}/api`; });
  after(() => { server.close(); });

  async function call(path: string, body?: unknown, auth = token) {
    const res = await fetch(base + path, {
      method: body === undefined ? 'GET' : 'POST',
      headers: { 'content-type': 'application/json', authorization: `Bearer ${auth}` },
      body: body === undefined ? undefined : JSON.stringify(body),
    });
    return { status: res.status, body: (await res.json()) as any };
  }

  const openMatch = (skip: string[] = []): Match =>
    [...store.matches.values()].find((m) => m.status === 'upcoming' && !skip.includes(m.id))!;
  const pickFor = (m: Match, selection = 0) => {
    const market = m.markets[0]!;
    const s = market.selections[selection]!;
    return { matchId: m.id, marketId: market.id, selectionId: s.id, odds: s.odds };
  };
  const balance = async () => (await call('/wallet')).body.user.balance as number;
  const finish = (m: Match, home: number, away: number) => {
    Object.assign(m, { status: 'finished', score: { home, away }, finishedAt: Date.now() });
    m.markets = buildMarkets(m);
  };

  test('register validates age and grants welcome coins', async () => {
    const input = { username: 'tester', email: 'tester@example.com', password: 'password123' };
    assert.equal((await call('/auth/register', input)).body.error.code, 'age_required');
    const ok = await call('/auth/register', { ...input, isAdult: true });
    assert.equal(ok.status, 201);
    assert.equal(ok.body.user.balance, 100_000);
    assert.equal((await call('/auth/register', { ...input, isAdult: true })).status, 409);
    token = ok.body.token;
  });

  test('login rejects a wrong password and accepts email', async () => {
    assert.equal((await call('/auth/login', { identifier: 'tester', password: 'nope-nope' })).status, 401);
    assert.equal((await call('/auth/login', { identifier: 'tester@example.com', password: 'password123' })).status, 200);
  });

  test('protected routes require a session', async () => {
    assert.equal((await call('/wallet', undefined, 'bad')).status, 401);
  });

  test('server rejects stale odds, bad stakes and overdrafts without charging', async () => {
    const pick = pickFor(openMatch());
    const stale = await call('/bets', { picks: [{ ...pick, odds: 500 }], stake: 1000 });
    assert.equal(stale.body.error.code, 'odds_changed');
    assert.equal(stale.body.error.details.odds[0].odds, pick.odds);
    assert.equal((await call('/bets', { picks: [pick], stake: -5 })).status, 400);
    assert.equal((await call('/bets', { picks: [pick], stake: 900_000 })).body.error.code, 'insufficient_funds');
    assert.equal((await call('/bets', { picks: [pick, pick], stake: 100 })).body.error.code, 'same_match');
    assert.equal(await balance(), 100_000);
  });

  test('a winning accumulator is paid exactly once', async () => {
    const a = openMatch();
    const b = openMatch([a.id]);
    const placed = await call('/bets', { picks: [pickFor(a), pickFor(b)], stake: 1000 });
    assert.equal(placed.status, 201);
    assert.equal(placed.body.balance, 99_000);
    finish(a, a.sport === 'football' ? 2 : 90, 0);
    settleMatch(db, a);
    assert.equal(await balance(), 99_000, 'one leg is still pending');
    finish(b, b.sport === 'football' ? 1 : 80, 0);
    settleMatch(db, b);
    settleMatch(db, b);
    assert.equal(await balance(), 99_000 + placed.body.bet.potentialPayout);
    assert.equal((await call('/bets')).body.bets[0].status, 'won');
  });

  test('a lost bet pays nothing', async () => {
    const m = openMatch();
    const start = await balance();
    await call('/bets', { picks: [pickFor(m)], stake: 500 });
    finish(m, 0, m.sport === 'football' ? 3 : 90);
    settleMatch(db, m);
    assert.equal(await balance(), start - 500);
    assert.equal((await call('/bets')).body.bets[0].status, 'lost');
  });

  test('daily bonus can only be claimed once', async () => {
    assert.equal((await call('/wallet/daily-bonus', {})).status, 200);
    assert.equal((await call('/wallet/daily-bonus', {})).status, 409);
  });

  test('booking codes round-trip', async () => {
    const pick = pickFor(openMatch());
    const { body } = await call('/booking-codes', { picks: [pick] });
    assert.match(body.code, /^[A-Z2-9]{6}$/);
    assert.deepEqual((await call(`/booking-codes/${body.code}`)).body.picks, [pick]);
    assert.equal((await call('/booking-codes/ZZZZZZ')).status, 404);
  });

  test('ledger always matches the balance', async () => {
    const wallet = (await call('/wallet')).body;
    assert.equal(wallet.transactions.reduce((sum: number, t: any) => sum + t.amount, 0), wallet.user.balance);
  });

  test('the simulation runs matches to completion and keeps fixtures stocked', () => {
    let at = Date.now();
    const first = [...store.matches.values()].filter((m) => m.status === 'live').map((m) => m.id);
    for (let i = 0; i < 1500; i++) {
      store.tick((at += 2000), 2);
      const playing = [...store.matches.values()].filter((m) => m.status !== 'finished')
        .flatMap((m) => [m.home.short, m.away.short]);
      assert.equal(new Set(playing).size, playing.length, 'a team is in two fixtures at once');
    }
    for (const id of first) assert.notEqual(store.matches.get(id)?.status, 'live');
    assert.ok([...store.matches.values()].some((m) => m.status === 'live'));
    assert.ok([...store.matches.values()].some((m) => m.status === 'upcoming'));
    for (const m of store.matches.values()) {
      for (const market of m.markets) for (const s of market.selections) assert.ok(s.odds >= 1.01);
    }
  });

  test('markets grade correctly', () => {
    const m = { score: { home: 2, away: 1 } } as Match;
    assert.ok(isWinner(m, '1x2', 'home'));
    assert.ok(isWinner(m, 'total:2.5', 'over'));
    assert.ok(isWinner(m, 'btts', 'yes'));
    assert.ok(!isWinner(m, '1x2', 'draw'));
  });
});
