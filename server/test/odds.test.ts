import assert from 'node:assert/strict';
import { describe, test } from 'node:test';
import { buildMarkets, gradeLeg, poisson, toOdds, totalLine } from '../src/odds.ts';
import type { Market, Match } from '../src/types.ts';
import { fixture } from './helpers.ts';

const MARGIN = 1.06;
const market = (m: Match, prefix: string) => m.markets.find((x) => x.id.startsWith(prefix))!;
/** Sum of implied probabilities. Above 1 by the bookmaker margin, give or take rounding and price caps. */
const overround = (mk: Market) => mk.selections.reduce((sum, s) => sum + 1 / s.odds, 0);
const price = (mk: Market, id: string) => mk.selections.find((s) => s.id === id)!.odds;

describe('toOdds', () => {
  test('turns a probability into a decimal price with the margin', () => {
    assert.equal(toOdds(0.5), 1.89); // 1 / (0.5 × 1.06)
    assert.equal(toOdds(0.25), 3.77);
  });

  test('never prices below 1.01 or beyond the probability caps', () => {
    assert.equal(toOdds(1), 1.01);
    assert.equal(toOdds(0.99), 1.01);
    assert.equal(toOdds(0), toOdds(0.005), 'tiny chances are capped, not infinite');
    assert.ok(Number.isFinite(toOdds(-1)));
  });

  test('rounds to two decimals', () => {
    for (const p of [0.1, 0.333, 0.62, 0.9]) assert.equal(toOdds(p), Math.round(toOdds(p) * 100) / 100);
  });
});

describe('poisson', () => {
  test('is a probability distribution', () => {
    let total = 0;
    for (let k = 0; k <= 30; k++) total += poisson(k, 2.4);
    assert.ok(Math.abs(total - 1) < 1e-9);
    assert.equal(poisson(0, 0), 1, 'with no expected goals, zero goals is certain');
  });

  test('matches the textbook values', () => {
    assert.ok(Math.abs(poisson(0, 1) - Math.exp(-1)) < 1e-12);
    assert.ok(Math.abs(poisson(2, 3) - (9 / 2) * Math.exp(-3)) < 1e-12);
  });
});

describe('football markets', () => {
  test('a pre-match book has result, total and both-teams-to-score, each with the margin', () => {
    const m = fixture({ status: 'upcoming' });
    assert.deepEqual(m.markets.map((mk) => mk.id), ['1x2', 'total:2.5', 'btts']);
    for (const mk of m.markets) {
      assert.ok(Math.abs(overround(mk) - MARGIN) < 0.02, `${mk.id} overround ${overround(mk).toFixed(3)}`);
      assert.equal(mk.locked, false);
    }
  });

  test('the stronger side is the favourite', () => {
    const m = fixture({ strength: { home: 2.2, away: 0.7 } });
    const result = market(m, '1x2');
    assert.ok(price(result, 'home') < price(result, 'away'));
  });

  test('a late lead shortens the leader towards 1.01', () => {
    const early = market(fixture({ score: { home: 1, away: 0 }, clock: 60 }), '1x2');
    const late = market(fixture({ score: { home: 1, away: 0 }, clock: 85 * 60 }), '1x2');
    assert.ok(price(late, 'home') < price(early, 'home'));
    assert.ok(price(late, 'home') < 1.15);
  });

  test('the total line sits half a goal above the current score, never below 2.5', () => {
    assert.equal(totalLine(fixture()), 2.5);
    assert.equal(totalLine(fixture({ score: { home: 2, away: 2 } })), 4.5);
  });

  test('both-teams-to-score closes once both have scored', () => {
    assert.ok(market(fixture({ score: { home: 1, away: 0 } }), 'btts'));
    assert.equal(market(fixture({ score: { home: 1, away: 1 } }), 'btts'), undefined);
  });
});

describe('basketball markets', () => {
  test('winner and total only, no draw, with the margin', () => {
    const m = fixture({ sport: 'basketball', duration: 48 * 60, strength: { home: 112, away: 104 } });
    assert.deepEqual(m.markets.map((mk) => mk.id.split(':')[0]), ['winner', 'total']);
    for (const mk of m.markets) assert.ok(Math.abs(overround(mk) - MARGIN) < 0.02, mk.id);
  });

  test('the total line is a multiple of five plus a half', () => {
    const m = fixture({ sport: 'basketball', duration: 48 * 60, strength: { home: 112, away: 104 } });
    assert.equal(totalLine(m) % 5, 0.5);
  });
});

describe('market suspension', () => {
  test('markets lock after a goal and in the last 3% of the match', () => {
    assert.ok(fixture({ suspendedFor: 4 }).markets.every((mk) => mk.locked));
    assert.ok(fixture({ clock: 88 * 60 }).markets.every((mk) => mk.locked));
    assert.ok(fixture({ clock: 80 * 60 }).markets.every((mk) => !mk.locked));
  });

  test('an upcoming match does not lock near "full time"', () => {
    assert.ok(fixture({ status: 'upcoming', clock: 88 * 60 }).markets.every((mk) => !mk.locked));
  });

  test('a finished match has no markets', () => {
    assert.deepEqual(buildMarkets(fixture({ status: 'finished' })), []);
  });
});

describe('gradeLeg', () => {
  const final = (home: number, away: number) => ({ score: { home, away } }) as Match;

  test('grades result, total and both-teams-to-score', () => {
    const m = final(2, 1);
    assert.equal(gradeLeg(m, '1x2', 'home'), 'won');
    assert.equal(gradeLeg(m, '1x2', 'draw'), 'lost');
    assert.equal(gradeLeg(m, 'winner', 'home'), 'won');
    assert.equal(gradeLeg(m, 'total:2.5', 'over'), 'won');
    assert.equal(gradeLeg(m, 'total:3.5', 'over'), 'lost');
    assert.equal(gradeLeg(m, 'btts', 'yes'), 'won');
    assert.equal(gradeLeg(final(0, 0), '1x2', 'draw'), 'won');
    assert.equal(gradeLeg(final(3, 0), 'btts', 'no'), 'won');
  });

  test('an unknown market is void, never an error', () => {
    assert.equal(gradeLeg(final(2, 1), 'corners', 'over'), 'void');
    assert.equal(gradeLeg(final(2, 1), 'total:abc', 'over'), 'void');
  });
});
