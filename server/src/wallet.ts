import { getUser } from './auth.ts';
import { transaction, type Db } from './db.ts';
import { ApiError } from './errors.ts';
import type { Transaction } from './types.ts';

export const DAILY_BONUS = 25_000; // 250.00 coins
const DAY = 24 * 3600_000;

export function getWallet(db: Db, userId: number) {
  const { last_bonus_at } = db.prepare('SELECT last_bonus_at FROM users WHERE id = ?').get(userId) as {
    last_bonus_at: number | null;
  };
  const transactions = db.prepare(
    'SELECT id, type, amount, created_at AS createdAt FROM transactions WHERE user_id = ? ORDER BY id DESC LIMIT 50',
  ).all(userId) as unknown as Transaction[];
  return {
    user: getUser(db, userId),
    nextBonusAt: last_bonus_at ? last_bonus_at + DAY : 0,
    dailyBonus: DAILY_BONUS,
    transactions,
  };
}

export function claimDailyBonus(db: Db, userId: number, now = Date.now()) {
  return transaction(db, () => {
    const changed = db.prepare(
      'UPDATE users SET balance = balance + ?, last_bonus_at = ? WHERE id = ? AND (last_bonus_at IS NULL OR last_bonus_at <= ?)',
    ).run(DAILY_BONUS, now, userId, now - DAY).changes;
    if (!changed) throw new ApiError(409, 'bonus_claimed', 'Daily bonus already claimed. Come back tomorrow.');
    db.prepare("INSERT INTO transactions (user_id, type, amount, created_at) VALUES (?, 'daily_bonus', ?, ?)")
      .run(userId, DAILY_BONUS, now);
    return getWallet(db, userId);
  });
}
