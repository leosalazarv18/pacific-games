import { randomBytes } from 'node:crypto';
import { getUser } from './auth.ts';
import { transaction, type Db } from './db.ts';
import { ApiError } from './errors.ts';
import { gradeLeg } from './odds.ts';
import { comboOdds, MAX_LEGS, MAX_STAKE, MIN_STAKE } from './rules.ts';
import type { Bet, BetLeg, Match, Pick } from './types.ts';


export function parsePicks(value: unknown): Pick[] {
  if (!Array.isArray(value) || value.length < 1 || value.length > MAX_LEGS) {
    throw new ApiError(400, 'invalid_picks', `Add between 1 and ${MAX_LEGS} selections.`);
  }
  const picks = value.map((raw): Pick => ({
    matchId: String(raw?.matchId ?? ''), marketId: String(raw?.marketId ?? ''),
    selectionId: String(raw?.selectionId ?? ''), odds: Number(raw?.odds),
  }));
  if (new Set(picks.map((p) => p.matchId)).size !== picks.length) {
    throw new ApiError(400, 'same_match', 'Only one selection per match is allowed.');
  }
  return picks;
}

/** Looks up a pick against live prices. Returns undefined when it can no longer be bet on. */
export function resolvePick(matches: Map<string, Match>, pick: Omit<Pick, 'odds'>) {
  const match = matches.get(pick.matchId);
  const market = match?.markets.find((m) => m.id === pick.marketId);
  const selection = market?.selections.find((s) => s.id === pick.selectionId);
  return match && market && selection && !market.locked ? { match, market, selection } : undefined;
}

export function placeBet(
  db: Db, matches: Map<string, Match>, userId: number, input: Record<string, unknown>, now = Date.now(),
): { bet: Bet; balance: number } {
  const picks = parsePicks(input.picks);
  const stake = Number(input.stake);
  if (!Number.isInteger(stake) || stake < MIN_STAKE || stake > MAX_STAKE) {
    throw new ApiError(400, 'invalid_stake', `Stake must be between ${MIN_STAKE / 100} and ${(MAX_STAKE / 100).toLocaleString('en-US')} coins.`);
  }

  // The server is the only authority on prices: never trust odds sent by the client.
  const legs = picks.map((pick) => {
    const found = resolvePick(matches, pick);
    if (!found) throw new ApiError(409, 'market_unavailable', 'A selection is suspended or closed.', { pick });
    return { pick, ...found };
  });
  const changed = legs.filter((leg) => leg.selection.odds !== leg.pick.odds);
  if (changed.length) {
    throw new ApiError(409, 'odds_changed', 'Odds have changed. Review and confirm again.', {
      odds: changed.map((leg) => ({ ...leg.pick, odds: leg.selection.odds })),
    });
  }

  const odds = comboOdds(legs.map((leg) => leg.selection.odds));
  const payout = Math.round(stake * odds);

  return transaction(db, () => {
    const debited = db.prepare('UPDATE users SET balance = balance - ? WHERE id = ? AND balance >= ?')
      .run(stake, userId, stake).changes;
    if (!debited) throw new ApiError(409, 'insufficient_funds', 'Not enough coins for this stake.');
    const betId = Number(
      db.prepare('INSERT INTO bets (user_id, stake, odds, potential_payout, created_at) VALUES (?, ?, ?, ?, ?)')
        .run(userId, stake, odds, payout, now).lastInsertRowid,
    );
    const insert = db.prepare(`INSERT INTO bet_legs
      (bet_id, match_id, market_id, selection_id, odds, match_label, market_name, selection_label)
      VALUES (?, ?, ?, ?, ?, ?, ?, ?)`);
    for (const { match, market, selection } of legs) {
      insert.run(betId, match.id, market.id, selection.id, selection.odds,
        `${match.home.name} vs ${match.away.name}`, market.name, selection.label);
    }
    db.prepare("INSERT INTO transactions (user_id, type, amount, created_at) VALUES (?, 'bet', ?, ?)")
      .run(userId, -stake, now);
    return { bet: listBets(db, userId).find((b) => b.id === betId)!, balance: getUser(db, userId).balance };
  });
}

export function listBets(db: Db, userId: number): Bet[] {
  const bets = db.prepare(`SELECT id, stake, odds, potential_payout AS potentialPayout, status,
    created_at AS createdAt FROM bets WHERE user_id = ? ORDER BY id DESC LIMIT 50`)
    .all(userId) as unknown as Omit<Bet, 'legs'>[];
  const legs = db.prepare(`SELECT match_id AS matchId, market_id AS marketId, selection_id AS selectionId, odds,
    match_label AS matchLabel, market_name AS marketName, selection_label AS selectionLabel, result
    FROM bet_legs WHERE bet_id = ? ORDER BY id`);
  return bets.map((bet) => ({ ...bet, legs: legs.all(bet.id) as unknown as BetLeg[] }));
}

/**
 * Grades every pending leg on a finished match and settles completed coupons exactly once.
 * Void legs count at odds 1.00; a coupon whose legs are all void refunds the stake.
 */
export function settleMatch(db: Db, match: Match, now = Date.now()) {
  if (match.status !== 'finished') return;
  transaction(db, () => {
    const pending = db.prepare(`SELECT id, bet_id, market_id, selection_id FROM bet_legs
      WHERE match_id = ? AND result = 'pending'`)
      .all(match.id) as unknown as { id: number; bet_id: number; market_id: string; selection_id: string }[];
    const grade = db.prepare('UPDATE bet_legs SET result = ? WHERE id = ?');
    for (const leg of pending) {
      const result = gradeLeg(match, leg.market_id, leg.selection_id);
      if (result === 'void') console.warn(`Voiding leg ${leg.id}: unknown market ${leg.market_id}`);
      grade.run(result, leg.id);
    }
    for (const betId of new Set(pending.map((leg) => leg.bet_id))) settleBet(db, betId, now);
  });
}

function settleBet(db: Db, betId: number, now: number) {
  const bet = db.prepare("SELECT user_id, stake FROM bets WHERE id = ? AND status = 'open'")
    .get(betId) as { user_id: number; stake: number } | undefined;
  if (!bet) return;
  const legs = db.prepare('SELECT result, odds FROM bet_legs WHERE bet_id = ?')
    .all(betId) as unknown as { result: BetLeg['result']; odds: number }[];
  if (legs.some((leg) => leg.result === 'lost')) {
    db.prepare("UPDATE bets SET status = 'lost' WHERE id = ?").run(betId);
    return;
  }
  if (legs.some((leg) => leg.result === 'pending')) return;

  const won = legs.filter((leg) => leg.result === 'won');
  const credit = (type: 'payout' | 'refund', amount: number) => {
    db.prepare('UPDATE users SET balance = balance + ? WHERE id = ?').run(amount, bet.user_id);
    db.prepare('INSERT INTO transactions (user_id, type, amount, created_at) VALUES (?, ?, ?, ?)')
      .run(bet.user_id, type, amount, now);
  };
  if (!won.length) {
    db.prepare("UPDATE bets SET status = 'void', odds = 1, potential_payout = stake WHERE id = ?").run(betId);
    credit('refund', bet.stake);
    return;
  }
  // Void legs drop out of the combo, so the price and payout are recalculated from the winning legs.
  const odds = comboOdds(won.map((leg) => leg.odds));
  const payout = Math.round(bet.stake * odds);
  db.prepare("UPDATE bets SET status = 'won', odds = ?, potential_payout = ? WHERE id = ?").run(odds, payout, betId);
  credit('payout', payout);
}

const CODE_ALPHABET = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';

export function createBookingCode(db: Db, value: unknown, now = Date.now()): string {
  const picks = parsePicks(value);
  if (JSON.stringify(picks).length > 3000) throw new ApiError(400, 'invalid_picks', 'Coupon is too large.');
  const code = [...randomBytes(6)].map((byte) => CODE_ALPHABET[byte % CODE_ALPHABET.length]).join('');
  db.prepare('INSERT INTO booking_codes VALUES (?, ?, ?)').run(code, JSON.stringify(picks), now);
  return code;
}

/** Returns the picks behind a code that are still open, repriced at current odds. */
export function loadBookingCode(db: Db, matches: Map<string, Match>, code: string) {
  const row = db.prepare('SELECT picks FROM booking_codes WHERE code = ?').get(code.toUpperCase()) as
    { picks: string } | undefined;
  if (!row) throw new ApiError(404, 'code_not_found', 'Booking code not found.');
  return (JSON.parse(row.picks) as Pick[]).flatMap((pick) => {
    const found = resolvePick(matches, pick);
    return found ? [{ ...pick, odds: found.selection.odds }] : [];
  });
}
