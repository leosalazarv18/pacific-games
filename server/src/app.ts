import cors from 'cors';
import { join, resolve } from 'node:path';
import express, { type ErrorRequestHandler, type Request } from 'express';
import { authenticate, getUser, login, logout, register } from './auth.ts';
import { createBookingCode, listBets, loadBookingCode, placeBet } from './bets.ts';
import type { Db } from './db.ts';
import { ApiError } from './errors.ts';
import { rateLimit } from './rateLimit.ts';
import type { Store } from './store.ts';
import { claimDailyBonus, getWallet } from './wallet.ts';

/** `webDir`: a built web app (`expo export`) to serve beside the API, so one service hosts both. */
export function createApp(db: Db, store: Store, { webDir }: { webDir?: string } = {}) {
  const app = express();
  app.use(cors());
  app.use(express.json({ limit: '16kb' }));
  const limitAuth = rateLimit(30, 60_000);
  const limitBooking = rateLimit(30, 60_000);
  const userId = (req: Request) => authenticate(db, req.headers.authorization);

  app.get('/api/health', (_req, res) => { res.json({ ok: true }); });

  app.post('/api/auth/register', async (req, res) => {
    limitAuth(req);
    res.status(201).json(await register(db, req.body ?? {}));
  });
  app.post('/api/auth/login', async (req, res) => {
    limitAuth(req);
    res.json(await login(db, req.body ?? {}));
  });
  app.post('/api/auth/logout', (req, res) => {
    logout(db, req.headers.authorization);
    res.status(204).end();
  });
  app.get('/api/me', (req, res) => { res.json({ user: getUser(db, userId(req)) }); });

  app.get('/api/matches', (_req, res) => {
    const order = { live: 0, upcoming: 1, finished: 2 };
    const matches = [...store.matches.values()]
      .sort((a, b) => order[a.status] - order[b.status] || a.league.localeCompare(b.league) || a.startsAt - b.startsAt);
    res.json({ matches, serverTime: Date.now() });
  });

  app.get('/api/wallet', (req, res) => { res.json(getWallet(db, userId(req))); });
  app.post('/api/wallet/daily-bonus', (req, res) => { res.json(claimDailyBonus(db, userId(req))); });

  app.get('/api/bets', (req, res) => { res.json({ bets: listBets(db, userId(req)) }); });
  app.post('/api/bets', (req, res) => {
    res.status(201).json(placeBet(db, store.matches, userId(req), req.body ?? {}));
  });

  app.post('/api/booking-codes', (req, res) => {
    limitBooking(req);
    res.status(201).json({ code: createBookingCode(db, req.body?.picks) });
  });
  app.get('/api/booking-codes/:code', (req, res) => {
    res.json({ picks: loadBookingCode(db, store.matches, String(req.params.code)) });
  });

  if (webDir) {
    const root = resolve(webDir);
    app.use(express.static(root));
    // Client-side routes such as /match/12 load the app shell; unknown /api paths stay 404.
    app.get('/{*path}', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      res.sendFile(join(root, 'index.html'));
    });
  }

  const onError: ErrorRequestHandler = (error, _req, res, _next) => {
    if (error instanceof ApiError) {
      res.status(error.status).json({ error: { code: error.code, message: error.message, details: error.details } });
    } else if (error?.status >= 400 && error?.status < 500) {
      res.status(error.status).json({ error: { code: 'bad_request', message: 'Invalid request.' } });
    } else {
      console.error(error);
      res.status(500).json({ error: { code: 'server_error', message: 'Something went wrong.' } });
    }
  };
  app.use(onError);
  return app;
}
