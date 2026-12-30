import assert from 'node:assert/strict';
import { test } from 'node:test';
import { comboOdds, MAX_LEGS, MAX_STAKE, MIN_STAKE } from '../src/rules.ts';

test('combo odds multiply the legs and round to two decimals', () => {
  assert.equal(comboOdds([1.5, 2]), 3);
  assert.equal(comboOdds([1.33, 1.33, 1.33]), 2.35); // 2.352637
  assert.equal(comboOdds([2.05]), 2.05);
  assert.equal(comboOdds([]), 1, 'an empty coupon is even money, the identity for a product');
});

test('limits are integer coin cents and consistent', () => {
  for (const value of [MIN_STAKE, MAX_STAKE, MAX_LEGS]) assert.ok(Number.isInteger(value));
  assert.ok(MIN_STAKE > 0 && MIN_STAKE < MAX_STAKE);
});
