import cors from 'cors';
import { existsSync } from 'node:fs';
import { join, resolve } from 'node:path';
import express, { type ErrorRequestHandler, type Request, type RequestHandler } from 'express';
import { authenticate, getUser, login, logout, register } from './auth.ts';
import { createBookingCode, listBets, loadBookingCode, placeBet } from './bets.ts';
import type { Db } from './db.ts';
import { ApiError } from './errors.ts';
import { rateLimit } from './rateLimit.ts';
import type { Store } from './store.ts';
import { claimDailyBonus, getWallet } from './wallet.ts';

/** Local and private-network addresses: the Expo dev server on a laptop or a phone on the same Wi-Fi. */
const LOCAL_ORIGIN = /^https?:\/\/(localhost|127\.0\.0\.1|\[::1\]|10\.\d+\.\d+\.\d+|192\.168\.\d+\.\d+|172\.(1[6-9]|2\d|3[01])\.\d+\.\d+)(:\d+)?$/;

export interface AppOptions {
  /** A built web app (`expo export`) to serve beside the API, so one service hosts both. */
  webDir?: string;
  /** Browser origins allowed to call the API from another address. Default: local and private-network ones. */
  corsOrigins?: string[];
  /**
   * Number of proxies in front of the server (1 on Render). Without it every visitor seems to come
   * from the proxy's address, and the rate limiter would treat them all as one client.
   */
  trustProxy?: number;
  /** Called once per finished /api request, e.g. to write a log line. */
  onRequest?: (entry: { method: string; path: string; status: number; ms: number }) => void;
}

export function createApp(db: Db, store: Store, { webDir, corsOrigins, trustProxy = 0, onRequest }: AppOptions = {}) {
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', trustProxy);
  if (onRequest) {
    app.use('/api', (req, res, next) => {
      const start = performance.now();
      res.on('finish', () => onRequest({
        method: req.method, path: req.originalUrl.split('?')[0]!, status: res.statusCode,
        ms: Math.round(performance.now() - start),
      }));
      next();
    });
  }
  // Native apps do not send an Origin, and the hosted web app is same-origin, so CORS only matters in development.
  app.use(cors({ origin: corsOrigins?.length ? corsOrigins : LOCAL_ORIGIN }));
  app.use(express.json({ limit: '16kb' }));
  const limitAuth = rateLimit(30, 60_000);
  const limitBooking = rateLimit(30, 60_000);
  const userId = (req: Request) => authenticate(db, req.headers.authorization);

  app.get('/api/health', (_req, res) => { res.json({ ok: true }); });

  // Express 5 sends a rejected promise from an async handler to the error handler below.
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

  // Every /api response is JSON: a known path with the wrong method is a 405, anything else a 404.
  app.use('/api', apiFallback(app));

  if (webDir) {
    const root = resolve(webDir);
    // Fail at start-up, not on every page: a host then keeps the previous version live instead of serving errors.
    if (!existsSync(join(root, 'index.html'))) throw new Error(`WEB_DIR has no index.html: ${root}`);
    app.use(express.static(root));
    // Client-side routes such as /match/12 load the app shell; unknown /api paths stay 404.
    app.get('/{*path}', (req, res, next) => {
      if (req.path.startsWith('/api/')) return next();
      res.sendFile(join(root, 'index.html'));
    });
  }

  const onError: ErrorRequestHandler = (error, _req, res, _next) => {
    if (error instanceof ApiError) {
      if (error.allow) res.set('Allow', error.allow);
      res.status(error.status).json({ error: { code: error.code, message: error.message, details: error.details } });
    } else if (error?.type === 'entity.parse.failed') {
      res.status(400).json({ error: { code: 'invalid_json', message: 'The request body is not valid JSON.' } });
    } else if (error?.type === 'entity.too.large') {
      res.status(413).json({ error: { code: 'payload_too_large', message: 'The request body is larger than 16 KB.' } });
    } else if (error?.status === 404) {
      res.status(404).json({ error: { code: 'not_found', message: 'Not found.' } });
    } else if (error?.status >= 400 && error?.status < 500) {
      res.status(error.status).json({ error: { code: 'bad_request', message: 'Invalid request.' } });
    } else {
      // One JSON line, like the request log; the stack stays on the server.
      console.error(JSON.stringify({ time: new Date().toISOString(), msg: 'unexpected error', error: error?.stack ?? String(error) }));
      res.status(500).json({ error: { code: 'server_error', message: 'Something went wrong.' } });
    }
  };
  app.use(onError);
  return app;
}

/**
 * Answers /api requests that no route handled. Express skips a route whose method does not match,
 * so a path that exists with other methods is a 405 with an Allow header; any other path is a 404.
 */
function apiFallback(app: express.Express): RequestHandler {
  return (req, _res, next) => {
    const url = `/api${req.path}`;
    const allowed = new Set<string>();
    for (const layer of (app.router as unknown as { stack: RouteLayer[] }).stack) {
      // Only API routes count: the web app's catch-all route matches every path.
      if (layer.route?.path.startsWith('/api/') && layer.match(url)) {
        for (const method of Object.keys(layer.route.methods)) allowed.add(method.toUpperCase());
      }
    }
    if (allowed.has('GET')) allowed.add('HEAD');
    if (allowed.size) {
      next(new ApiError(405, 'method_not_allowed', `Use ${[...allowed].join(' or ')} for this path.`, undefined, [...allowed].join(', ')));
    } else {
      next(new ApiError(404, 'not_found', 'No API endpoint at this path.'));
    }
  };
}

interface RouteLayer {
  route?: { path: string; methods: Record<string, boolean> };
  match(path: string): boolean;
}
