import assert from 'node:assert/strict';
import { test } from 'node:test';
import { rateLimit } from '../src/rateLimit.ts';

test('blocks after the limit and resets after the window', () => {
  let now = 0;
  const limit = rateLimit(2, 1000, () => now);
  const req = { ip: '1.2.3.4' };
  limit(req);
  limit(req);
  assert.throws(() => limit(req), { code: 'rate_limited', status: 429 });
  assert.doesNotThrow(() => limit({ ip: '5.6.7.8' }), 'other clients are not affected');
  now = 1000;
  assert.doesNotThrow(() => limit(req));
});

test('forgets expired clients instead of growing forever', () => {
  let now = 0;
  const limit = rateLimit(5, 1000, () => now);
  for (let i = 0; i < 1000; i++) limit({ ip: `10.0.${i >> 8}.${i & 255}` });
  assert.equal(limit.tracked(), 1000);
  now = 2000;
  limit({ ip: 'new-client' });
  assert.equal(limit.tracked(), 1);
});
