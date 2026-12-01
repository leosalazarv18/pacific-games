import { settleMatch } from './bets.ts';
import { transaction, type Db } from './db.ts';
import { advance, replenish, seed, type Rng } from './engine.ts';
import type { Match } from './types.ts';

/** Owns match state: persists it, advances it and triggers settlement. */
export function createStore(db: Db, speed: number, rng: Rng = Math.random, now = Date.now()) {
  const saved = db.prepare('SELECT data FROM matches').all() as unknown as { data: string }[];
  const matches = saved.length
    ? new Map(saved.map((row) => { const m = JSON.parse(row.data) as Match; return [m.id, m] as const; }))
    : seed(now, speed, rng);

  function save() {
    transaction(db, () => {
      db.exec('DELETE FROM matches');
      const insert = db.prepare('INSERT INTO matches VALUES (?, ?)');
      for (const m of matches.values()) insert.run(m.id, JSON.stringify(m));
    });
  }

  function tick(at: number, realSeconds: number) {
    for (const m of matches.values()) advance(m, at, realSeconds, speed, rng);
    for (const m of matches.values()) if (m.status === 'finished') settleMatch(db, m, at);
    replenish(matches, at, rng);
    save();
  }

  save();
  return { matches, tick };
}

export type Store = ReturnType<typeof createStore>;
