import assert from 'node:assert/strict';
import { test } from 'node:test';
import { advance, createMatch } from '../src/engine.ts';
import { LEAGUES } from '../src/teams.ts';
import { openDb } from '../src/db.ts';
import { createStore } from '../src/store.ts';
import { seededRng } from './helpers.ts';

test('the simulation runs matches to completion and keeps fixtures stocked', () => {
  const store = createStore(openDb(':memory:'), 15, seededRng());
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

test('a basketball game never ends level', () => {
  const rng = seededRng(3);
  const league = LEAGUES.findIndex((l) => l.sport === 'basketball');
  for (let n = 0; n < 40; n++) {
    const m = createMatch(league, 0, rng);
    assert.equal(m.sport, 'basketball');
    advance(m, 0, 0, 15, rng);
    while (m.status !== 'finished') advance(m, 0, 60, 15, rng);
    assert.notEqual(m.score.home, m.score.away);
    assert.deepEqual(m.markets, []);
  }
});

test('an upcoming match waits for kick-off, then goes live', () => {
  const rng = seededRng();
  const m = createMatch(0, 10_000, rng);
  advance(m, 5_000, 2, 15, rng);
  assert.equal(m.status, 'upcoming');
  advance(m, 10_000, 2, 15, rng);
  assert.equal(m.status, 'live');
});

test('match state survives a restart', () => {
  const db = openDb(':memory:');
  const before = createStore(db, 15, seededRng());
  const after = createStore(db, 15, seededRng(99));
  assert.deepEqual([...after.matches.keys()].sort(), [...before.matches.keys()].sort());
});
