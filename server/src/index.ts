import { mkdirSync } from 'node:fs';
import { dirname } from 'node:path';
import { createApp } from './app.ts';
import { openDb } from './db.ts';
import { createStore } from './store.ts';

const PORT = Number(process.env.PORT ?? 4000);
/** Game seconds per real second. 15 means a 90-minute match lasts 6 minutes. */
const SPEED = Number(process.env.SIM_SPEED ?? 15);
const TICK_MS = 2000;
const DB_PATH = process.env.DB_PATH ?? 'data/pacific.db';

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
  trustProxy: Number(process.env.TRUST_PROXY ?? 0),
  // One JSON line per API request, for the host's log viewer. The polled match feed is left out.
  onRequest: (entry) => { if (entry.path !== '/api/matches' || entry.status >= 400) log({ msg: 'request', ...entry }); },
});

const server = app.listen(PORT, '0.0.0.0', () => {
  log({ msg: 'listening', url: `http://localhost:${PORT}`, speed: SPEED });
});
server.requestTimeout = 10_000;
server.headersTimeout = 5_000;
server.keepAliveTimeout = 60_000;

/** Stops taking requests, lets in-flight ones finish, then closes the database. */
function shutdown(signal: string) {
  log({ msg: 'shutting down', signal });
  clearInterval(ticker);
  server.close(() => {
    db.close();
    log({ msg: 'stopped' });
    process.exit(0);
  });
  // Idle keep-alive connections would hold close() open; drop them, and give up after 10 seconds.
  server.closeIdleConnections();
  setTimeout(() => process.exit(1), 10_000).unref();
}
process.on('SIGTERM', () => shutdown('SIGTERM'));
process.on('SIGINT', () => shutdown('SIGINT'));

function log(fields: Record<string, unknown>) {
  console.log(JSON.stringify({ time: new Date().toISOString(), ...fields }));
}
