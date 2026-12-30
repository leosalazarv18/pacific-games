import assert from 'node:assert/strict';
import { mkdtempSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { after, before, describe, test } from 'node:test';
import { settleMatch } from '../src/bets.ts';
import { finish, openMatch, pickFor, startApi, type Api } from './helpers.ts';

const signup = { username: 'tester', email: 'tester@example.com', password: 'password123', isAdult: true };

describe('API', () => {
  let api: Api;
  const balance = async () => (await api.call('/wallet')).body.user.balance as number;

  before(async () => {
    api = await startApi();
    const { body } = await api.call('/auth/register', signup);
    api.signIn(body.token);
  });
  after(() => api.close());

  describe('accounts and sessions', () => {
    test('register needs the 18+ confirmation and a free username', async () => {
      const input = { username: 'second', email: 'second@example.com', password: 'password123' };
      assert.equal((await api.call('/auth/register', input, null)).body.error.code, 'age_required');
      const ok = await api.call('/auth/register', { ...input, isAdult: true }, null);
      assert.equal(ok.status, 201);
      assert.equal(ok.body.user.balance, 100_000, 'welcome coins');
      assert.equal((await api.call('/auth/register', { ...input, isAdult: true }, null)).body.error.code, 'account_exists');
    });

    test('register validates each field', async () => {
      const bad = async (patch: object) =>
        (await api.call('/auth/register', { ...signup, username: 'valid_name', email: 'v@example.com', ...patch }, null)).body.error.code;
      assert.equal(await bad({ username: 'ab' }), 'invalid_username');
      assert.equal(await bad({ username: 'has space' }), 'invalid_username');
      assert.equal(await bad({ email: 'not-an-email' }), 'invalid_email');
      assert.equal(await bad({ password: 'short' }), 'invalid_password');
    });

    test('login accepts the username or the email, and rejects a wrong password', async () => {
      assert.equal((await api.call('/auth/login', { identifier: 'tester', password: 'nope-nope' }, null)).body.error.code, 'bad_credentials');
      assert.equal((await api.call('/auth/login', { identifier: 'tester', password: 'password123' }, null)).status, 200);
      assert.equal((await api.call('/auth/login', { identifier: 'TESTER@example.com', password: 'password123' }, null)).status, 200);
    });

    test('unknown users and corrupt password hashes are a 401, not a crash', async () => {
      assert.equal((await api.call('/auth/login', { identifier: 'nobody', password: 'password123' }, null)).status, 401);
      const input = { username: 'broken', email: 'broken@example.com', password: 'password123', isAdult: true };
      assert.equal((await api.call('/auth/register', input, null)).status, 201);
      api.db.prepare("UPDATE users SET password_hash = 'not-a-hash' WHERE username = 'broken'").run();
      assert.equal((await api.call('/auth/login', { identifier: 'broken', password: 'password123' }, null)).status, 401);
    });

    test('protected routes need a valid session', async () => {
      for (const path of ['/me', '/wallet', '/bets']) {
        const res = await api.call(path, undefined, 'not-a-token');
        assert.equal(res.status, 401, path);
        assert.equal(res.body.error.code, 'unauthorized');
      }
      assert.equal((await api.call('/me')).body.user.username, 'tester');
    });

    test('logout ends only the session it is given', async () => {
      const { body } = await api.call('/auth/login', { identifier: 'tester', password: 'password123' }, null);
      const sessions = () => (api.db.prepare('SELECT COUNT(*) AS n FROM sessions').get() as { n: number }).n;
      const count = sessions();
      const res = await fetch(`${api.origin}/api/auth/logout`, { method: 'POST', headers: { authorization: body.token } });
      assert.equal(res.status, 204);
      assert.equal(sessions(), count, 'a header without "Bearer " is ignored');
      await api.call('/auth/logout', {}, body.token);
      assert.equal(sessions(), count - 1);
      assert.equal((await api.call('/wallet', undefined, body.token)).status, 401);
      assert.equal((await api.call('/wallet')).status, 200, 'the other session still works');
    });

    test('expired sessions are cleaned up when a new one is created', async () => {
      api.db.prepare("INSERT INTO sessions VALUES ('stale', 1, ?)").run(Date.now() - 1000);
      await api.call('/auth/login', { identifier: 'tester', password: 'password123' }, null);
      assert.equal(api.db.prepare("SELECT 1 FROM sessions WHERE token_hash = 'stale'").get(), undefined);
    });
  });

  describe('matches', () => {
    test('the feed lists live matches first, with server time', async () => {
      const { status, body } = await api.call('/matches', undefined, null);
      assert.equal(status, 200);
      assert.ok(Math.abs(body.serverTime - Date.now()) < 5000);
      const order = { live: 0, upcoming: 1, finished: 2 } as const;
      const ranks = body.matches.map((m: { status: keyof typeof order }) => order[m.status]);
      assert.deepEqual(ranks, [...ranks].sort((a, b) => a - b));
    });
  });

  describe('placing bets', () => {
    test('the server rejects stale odds, bad stakes and overdrafts without charging', async () => {
      const start = await balance();
      const pick = pickFor(openMatch(api));
      const stale = await api.call('/bets', { picks: [{ ...pick, odds: 500 }], stake: 1000 });
      assert.equal(stale.status, 409);
      assert.equal(stale.body.error.code, 'odds_changed');
      assert.equal(stale.body.error.details.odds[0].odds, pick.odds, 'the current price comes back for review');
      assert.equal((await api.call('/bets', { picks: [pick], stake: -5 })).body.error.code, 'invalid_stake');
      assert.equal((await api.call('/bets', { picks: [pick], stake: 10.5 })).body.error.code, 'invalid_stake');
      assert.equal((await api.call('/bets', { picks: [pick], stake: 900_000 })).body.error.code, 'insufficient_funds');
      assert.equal((await api.call('/bets', { picks: [pick, pick], stake: 100 })).body.error.code, 'same_match');
      assert.equal(await balance(), start, 'nothing was charged');
    });

    test('a suspended market cannot be bet on', async () => {
      const m = openMatch(api);
      const pick = pickFor(m);
      m.markets = m.markets.map((mk) => ({ ...mk, locked: true }));
      const res = await api.call('/bets', { picks: [pick], stake: 100 });
      assert.equal(res.body.error.code, 'market_unavailable');
      m.markets = m.markets.map((mk) => ({ ...mk, locked: false }));
    });
  });

  describe('settlement', () => {
    test('a winning accumulator is paid exactly once', async () => {
      const a = openMatch(api);
      const b = openMatch(api, [a.id]);
      const placed = await api.call('/bets', { picks: [pickFor(a), pickFor(b)], stake: 1000 });
      assert.equal(placed.status, 201);
      assert.equal(placed.body.balance, 99_000);
      finish(a, a.sport === 'football' ? 2 : 90, 0);
      settleMatch(api.db, a);
      assert.equal(await balance(), 99_000, 'one leg is still pending');
      finish(b, b.sport === 'football' ? 1 : 80, 0);
      settleMatch(api.db, b);
      settleMatch(api.db, b);
      assert.equal(await balance(), 99_000 + placed.body.bet.potentialPayout);
      assert.equal((await api.call('/bets')).body.bets[0].status, 'won');
    });

    test('a lost bet pays nothing', async () => {
      const m = openMatch(api);
      const start = await balance();
      await api.call('/bets', { picks: [pickFor(m)], stake: 500 });
      finish(m, 0, m.sport === 'football' ? 3 : 90);
      settleMatch(api.db, m);
      assert.equal(await balance(), start - 500);
      assert.equal((await api.call('/bets')).body.bets[0].status, 'lost');
    });

    test('a void leg drops out of a combo and the rest is paid at its own odds', async () => {
      const a = openMatch(api);
      const b = openMatch(api, [a.id]);
      const start = await balance();
      const placed = await api.call('/bets', { picks: [pickFor(a), pickFor(b)], stake: 1000 });
      api.db.prepare("UPDATE bet_legs SET market_id = 'retired-market' WHERE bet_id = ? AND match_id = ?").run(placed.body.bet.id, a.id);
      finish(a, 1, 1);
      finish(b, b.sport === 'football' ? 2 : 90, 0);
      settleMatch(api.db, a);
      settleMatch(api.db, b);
      const bet = (await api.call('/bets')).body.bets.find((x: { id: number }) => x.id === placed.body.bet.id);
      assert.equal(bet.status, 'won');
      assert.deepEqual(bet.legs.map((l: { result: string }) => l.result), ['void', 'won']);
      assert.equal(bet.odds, bet.legs[1].odds, 'the combo is repriced to the winning leg alone');
      assert.equal(bet.potentialPayout, Math.round(1000 * bet.legs[1].odds));
      assert.equal(await balance(), start - 1000 + bet.potentialPayout);
    });

    test('a coupon with only void legs refunds the stake', async () => {
      const m = openMatch(api);
      const start = await balance();
      const placed = await api.call('/bets', { picks: [pickFor(m)], stake: 700 });
      api.db.prepare("UPDATE bet_legs SET market_id = 'total:abc' WHERE bet_id = ?").run(placed.body.bet.id);
      finish(m, 0, 0);
      settleMatch(api.db, m);
      const bet = (await api.call('/bets')).body.bets.find((x: { id: number }) => x.id === placed.body.bet.id);
      assert.equal(bet.status, 'void');
      assert.equal(await balance(), start);
      assert.equal((await api.call('/wallet')).body.transactions[0].type, 'refund');
    });
  });

  describe('wallet', () => {
    test('the daily bonus can be claimed once per day', async () => {
      const first = await api.call('/wallet/daily-bonus', {});
      assert.equal(first.status, 200);
      assert.ok(first.body.nextBonusAt > Date.now());
      assert.equal((await api.call('/wallet/daily-bonus', {})).body.error.code, 'bonus_claimed');
    });

    test('the ledger always adds up to the balance', async () => {
      const wallet = (await api.call('/wallet')).body;
      const sum = wallet.transactions.reduce((total: number, t: { amount: number }) => total + t.amount, 0);
      assert.equal(sum, wallet.user.balance);
    });

    test('the database refuses a negative balance', () => {
      assert.throws(() => api.db.prepare("UPDATE users SET balance = -1 WHERE username = 'tester'").run(), /CHECK constraint/);
    });
  });

  describe('booking codes', () => {
    test('a coupon round-trips through a code, repriced at current odds', async () => {
      const pick = pickFor(openMatch(api));
      const { status, body } = await api.call('/booking-codes', { picks: [pick] }, null);
      assert.equal(status, 201);
      assert.match(body.code, /^[A-Z2-9]{6}$/);
      assert.deepEqual((await api.call(`/booking-codes/${body.code}`, undefined, null)).body.picks, [pick]);
      assert.deepEqual((await api.call(`/booking-codes/${body.code.toLowerCase()}`, undefined, null)).body.picks, [pick]);
      assert.equal((await api.call('/booking-codes/ZZZZZZ', undefined, null)).body.error.code, 'code_not_found');
    });

    test('a coupon over 3 KB is refused', async () => {
      const long = (i: number) => ({ matchId: `m${i}-${'x'.repeat(300)}`, marketId: '1x2', selectionId: 'home', odds: 2 });
      const res = await api.call('/booking-codes', { picks: Array.from({ length: 10 }, (_, i) => long(i)) }, null);
      assert.equal(res.status, 400);
      assert.equal(res.body.error.code, 'invalid_picks');
      assert.equal(res.body.error.message, 'Coupon is too large.');
    });

    test('closed selections drop out of a loaded code', async () => {
      const m = openMatch(api);
      const { body } = await api.call('/booking-codes', { picks: [pickFor(m)] }, null);
      finish(m, 1, 0);
      assert.deepEqual((await api.call(`/booking-codes/${body.code}`, undefined, null)).body.picks, []);
    });
  });

  describe('errors and routing', () => {
    test('every error has the same shape', async () => {
      const res = await api.call('/bets', { picks: [], stake: 100 });
      assert.equal(res.status, 400);
      assert.deepEqual(Object.keys(res.body), ['error']);
      assert.equal(typeof res.body.error.code, 'string');
      assert.equal(typeof res.body.error.message, 'string');
    });

    test('an unknown API path is a JSON 404', async () => {
      for (const path of ['/nope', '/bets/1/extra', '/']) {
        const res = await api.call(path, undefined, null);
        assert.equal(res.status, 404, path);
        assert.equal(res.body.error.code, 'not_found');
      }
    });

    test('a known path with the wrong method is a JSON 405 with Allow', async () => {
      const res = await api.call('/matches', undefined, null, 'DELETE');
      assert.equal(res.status, 405);
      assert.equal(res.body.error.code, 'method_not_allowed');
      assert.equal(res.headers.get('allow'), 'GET, HEAD');
      assert.equal((await api.call('/bets', undefined, null, 'PUT')).headers.get('allow'), 'GET, POST, HEAD');
    });

    test('a broken or oversized body is a clear 400 or 413', async () => {
      const send = (body: string) => fetch(`${api.origin}/api/auth/login`, {
        method: 'POST', headers: { 'content-type': 'application/json' }, body,
      }).then(async (r) => ({ status: r.status, code: (await r.json()).error.code }));
      assert.deepEqual(await send('{not json'), { status: 400, code: 'invalid_json' });
      assert.deepEqual(await send(JSON.stringify({ identifier: 'x'.repeat(20_000) })), { status: 413, code: 'payload_too_large' });
      const latin1 = await fetch(`${api.origin}/api/auth/login`, {
        method: 'POST', headers: { 'content-type': 'application/json; charset=latin1' }, body: '{}',
      });
      assert.equal(latin1.status, 415, 'other body errors keep their status');
      assert.equal((await latin1.json()).error.code, 'bad_request');
    });

    test('a malformed URL is a plain 400 bad_request', async () => {
      const res = await api.call('/booking-codes/%ZZ', undefined, null);
      assert.equal(res.status, 400);
      assert.equal(res.body.error.code, 'bad_request');
    });

    test('an unexpected failure is a 500 that hides the details', async (t) => {
      t.mock.method(console, 'error', () => {});
      const original = api.store.matches.values;
      api.store.matches.values = () => { throw new Error('secret internals'); };
      try {
        const res = await api.call('/matches', undefined, null);
        assert.equal(res.status, 500);
        assert.deepEqual(res.body, { error: { code: 'server_error', message: 'Something went wrong.' } });
      } finally {
        api.store.matches.values = original;
      }
    });

    test('the health check answers GET and HEAD', async () => {
      assert.deepEqual((await api.call('/health', undefined, null)).body, { ok: true });
      assert.equal((await fetch(`${api.origin}/api/health`, { method: 'HEAD' })).status, 200);
    });
  });
});

describe('API options', () => {
  test('serves the built web app, with client routes falling back to index.html', async () => {
    const dir = mkdtempSync(join(tmpdir(), 'pacific-web-'));
    writeFileSync(join(dir, 'index.html'), '<!doctype html><title>Pacific Games</title>');
    writeFileSync(join(dir, 'app.js'), 'console.log(1)');
    const api = await startApi({ webDir: dir });
    try {
      const get = (path: string) => fetch(api.origin + path);
      assert.match(await (await get('/')).text(), /Pacific Games/);
      assert.match(await (await get('/match/abc123')).text(), /Pacific Games/, 'deep links load the app');
      assert.equal(await (await get('/app.js')).text(), 'console.log(1)');
      const missing = await get('/api/nope');
      assert.equal(missing.status, 404);
      assert.equal((await missing.json()).error.code, 'not_found', 'API paths never fall back to the app');
      rmSync(join(dir, 'index.html'));
      const gone = await get('/match/abc123');
      assert.equal(gone.status, 404, 'a web build removed while running is a 404, not a crash');
      assert.equal((await gone.json()).error.code, 'not_found');
    } finally {
      await api.close();
    }
  });

  test('refuses to start when the web build is missing', async () => {
    const empty = mkdtempSync(join(tmpdir(), 'pacific-empty-'));
    await assert.rejects(startApi({ webDir: empty }), /WEB_DIR has no index.html/);
    await assert.rejects(startApi({ webDir: join(empty, 'missing') }), /WEB_DIR has no index.html/);
  });

  test('CORS allows local development origins and the configured ones only', async () => {
    const preflight = async (api: Api, origin: string) => (await fetch(`${api.origin}/api/matches`, {
      method: 'OPTIONS', headers: { origin, 'access-control-request-method': 'GET' },
    })).headers.get('access-control-allow-origin');
    const local = await startApi();
    const configured = await startApi({ corsOrigins: ['https://demo.example'] });
    try {
      assert.equal(await preflight(local, 'http://localhost:8081'), 'http://localhost:8081');
      assert.equal(await preflight(local, 'http://192.168.1.20:8081'), 'http://192.168.1.20:8081');
      assert.equal(await preflight(local, 'https://evil.example'), null);
      assert.equal(await preflight(configured, 'https://demo.example'), 'https://demo.example');
      assert.equal(await preflight(configured, 'http://localhost:8081'), null);
    } finally {
      await Promise.all([local.close(), configured.close()]);
    }
  });

  test('booking codes are rate-limited too', async () => {
    const api = await startApi({ trustProxy: 0 });
    const create = async () => (await api.call('/booking-codes', { picks: [pickFor(openMatch(api))] }, null)).status;
    try {
      for (let i = 0; i < 30; i++) assert.equal(await create(), 201);
      assert.equal(await create(), 429);
    } finally {
      await api.close();
    }
  });

  test('behind a proxy, each visitor is rate-limited on their own address', async () => {
    const api = await startApi({ trustProxy: 1 });
    const login = (ip: string) => fetch(`${api.origin}/api/auth/login`, {
      method: 'POST', headers: { 'content-type': 'application/json', 'x-forwarded-for': ip },
      body: JSON.stringify({ identifier: 'nobody', password: 'password123' }),
    }).then((r) => r.status);
    try {
      for (let i = 0; i < 30; i++) assert.equal(await login('203.0.113.1'), 401);
      assert.equal(await login('203.0.113.1'), 429);
      assert.equal(await login('203.0.113.2'), 401, 'another visitor is not blocked');
    } finally {
      await api.close();
    }
  });

  test('reports each finished API request', async () => {
    const entries: { method: string; path: string; status: number }[] = [];
    const api = await startApi({ onRequest: (entry) => entries.push(entry) });
    try {
      await api.call('/health?x=1', undefined, null);
      await api.call('/nope', undefined, null);
      await new Promise((resolve) => setImmediate(resolve));
      assert.deepEqual(entries.map(({ method, path, status }) => [method, path, status]),
        [['GET', '/api/health', 200], ['GET', '/api/nope', 404]]);
    } finally {
      await api.close();
    }
  });
});
