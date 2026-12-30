import { mkdirSync } from 'node:fs';
import { createServer, type ServerResponse } from 'node:http';
import { dirname } from 'node:path';
import { createApp } from './app.ts';
import { openDb } from './db.ts';
import { createStore } from './store.ts';

const PORT = Number(process.env.PORT ?? 4000);
/** Game seconds per real second. 15 means a 90-minute match lasts 6 minutes. */
const SPEED = Number(process.env.SIM_SPEED ?? 15);
const TICK_MS = 2000;
const DB_PATH = process.env.DB_PATH ?? 'data/pacific.db';
const TRUST_PROXY = Number(process.env.TRUST_PROXY ?? 0);
if (!Number.isInteger(TRUST_PROXY) || TRUST_PROXY < 0) {
  throw new Error(`TRUST_PROXY must be a whole number of proxies, such as 1; got "${process.env.TRUST_PROXY}"`);
}

mkdirSync(dirname(DB_PATH), { recursive: true });
const db = openDb(DB_PATH);
const store = createStore(db, SPEED);

let last = Date.now();
const ticker = setInterval(() => {
  const now = Date.now();
  // Cap the step so a sleeping laptop does not fast-forward whole matches.
  store.tick(now, Math.min((now - last) / 1000, 10));
  last = now;
}, TICK_MS);

const app = createApp(db, store, {
  webDir: process.env.WEB_DIR,
  corsOrigins: process.env.CORS_ORIGINS?.split(',').map((origin) => origin.trim()).filter(Boolean),
  trustProxy: TRUST_PROXY,
  // One JSON line per API request, for the host's log viewer. The polled match feed is left out.
  onRequest: (entry) => { if (entry.path !== '/api/matches' || entry.status >= 400) log({ msg: 'request', ...entry }); },
});

// Node checks the request and header timeouts every connectionsCheckingInterval (30 s by default); check every second.
const server = createServer({ connectionsCheckingInterval: 1000, requestTimeout: 10_000, headersTimeout: 5_000 }, app);
server.keepAliveTimeout = 60_000;
server.listen(PORT, '0.0.0.0', () => {
  log({ msg: 'listening', url: `http://localhost:${PORT}`, speed: SPEED });
});

// Responses still being written, so a shutdown can tell their connections to close when they finish.
const open = new Set<ServerResponse>();
let shuttingDown = false;
// Prepended so it runs before Express, which may answer (and send the headers) synchronously.
server.prependListener('request', (_req, res: ServerResponse) => {
  open.add(res);
  if (shuttingDown) res.shouldKeepAlive = false;
  res.on('close', () => open.delete(res));
});

/**
 * Stops taking requests, lets in-flight ones finish, then closes the database.
 * A request in flight would otherwise end with "keep-alive" and hold close() open, so its connection is told to close.
 */
function shutdown(signal: string) {
  if (shuttingDown) {
    log({ msg: 'second signal, stopping now', signal });
    process.exit(1);
  }
  shuttingDown = true;
  log({ msg: 'shutting down', signal, inFlight: open.size });
  clearInterval(ticker);
  for (const res of open) if (!res.headersSent) res.shouldKeepAlive = false;
  server.close(() => {
    db.close();
    log({ msg: 'stopped' });
    process.exit(0);
  });
  server.closeIdleConnections();
  setTimeout(() => {
    log({ msg: 'requests still open after 10 s, stopping anyway', inFlight: open.size });
    server.closeAllConnections();
    process.exit(1);
  }, 10_000).unref();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

function log(fields: Record<string, unknown>) {
  console.log(JSON.stringify({ time: new Date().toISOString(), ...fields }));
}
