import assert from 'node:assert/strict';
import { test } from 'node:test';
import { parsePicks, resolvePick } from '../src/bets.ts';
import { MAX_LEGS } from '../src/rules.ts';
import { fixture } from './helpers.ts';

const pick = (matchId: string) => ({ matchId, marketId: '1x2', selectionId: 'home', odds: 2 });

test('a coupon needs 1 to MAX_LEGS picks, one per match', () => {
  assert.throws(() => parsePicks([]), { code: 'invalid_picks' });
  assert.throws(() => parsePicks('nope'), { code: 'invalid_picks' });
  assert.throws(() => parsePicks(Array.from({ length: MAX_LEGS + 1 }, (_, i) => pick(`m${i}`))), { code: 'invalid_picks' });
  assert.throws(() => parsePicks([pick('a'), pick('a')]), { code: 'same_match' });
  assert.equal(parsePicks(Array.from({ length: MAX_LEGS }, (_, i) => pick(`m${i}`))).length, MAX_LEGS);
});

test('picks are normalised to strings and numbers', () => {
  const [p] = parsePicks([{ matchId: 7, marketId: '1x2', selectionId: 'home', odds: '2.5', extra: true }]);
  assert.deepEqual(p, { matchId: '7', marketId: '1x2', selectionId: 'home', odds: 2.5 });
});

test('a pick resolves only on an open market of a known match', () => {
  const m = fixture();
  const matches = new Map([[m.id, m]]);
  assert.ok(resolvePick(matches, pick(m.id)));
  assert.equal(resolvePick(matches, pick('other')), undefined);
  assert.equal(resolvePick(matches, { ...pick(m.id), selectionId: 'nobody' }), undefined);
  const locked = fixture({ suspendedFor: 5 });
  assert.equal(resolvePick(new Map([[locked.id, locked]]), pick(locked.id)), undefined);
});
