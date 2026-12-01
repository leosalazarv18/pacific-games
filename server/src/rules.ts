/**
 * Game rules shared by the API and the app. Amounts are integer coin cents.
 *
 * The app bundles this file, so keep it to constants and pure functions: no imports, no Node APIs.
 */

/** Coins credited to a new demo account: 1,000.00. */
export const WELCOME_COINS = 100_000;

/** Daily bonus: 250.00 coins, claimable once every 24 hours. */
export const DAILY_BONUS = 25_000;
export const DAILY_BONUS_INTERVAL_MS = 24 * 3600_000;

/** Stake limits per coupon: 1.00 to 10,000.00 coins. */
export const MIN_STAKE = 100;
export const MAX_STAKE = 1_000_000;

/** Most selections on one coupon. */
export const MAX_LEGS = 10;

/** Combined decimal odds of a coupon, rounded to 2 places. Used at placement, settlement and in the app. */
export function comboOdds(legOdds: number[]): number {
  return Math.round(legOdds.reduce((total, odds) => total * odds, 1) * 100) / 100;
}
