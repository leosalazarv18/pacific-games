import { mkdirSync } from 'node:fs';
import { createApp } from './app.ts';
import { openDb } from './db.ts';
import { createStore } from './store.ts';

const PORT = Number(process.env.PORT ?? 4000);
/** Game seconds per real second. 15 means a 90-minute match lasts 6 minutes. */
const SPEED = Number(process.env.SIM_SPEED ?? 15);
const TICK_MS = 2000;

mkdirSync('data', { recursive: true });
const db = openDb(process.env.DB_PATH ?? 'data/pacific.db');
const store = createStore(db, SPEED);

let last = Date.now();
setInterval(() => {
  const now = Date.now();
  // Cap the step so a sleeping laptop does not fast-forward whole matches.
  store.tick(now, Math.min((now - last) / 1000, 10));
  last = now;
}, TICK_MS);

createApp(db, store, { webDir: process.env.WEB_DIR }).listen(PORT, '0.0.0.0', () => {
  console.log(`Pacific Games API on http://localhost:${PORT} (simulation speed ×${SPEED})`);
});
