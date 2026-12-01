/** Shared API contract. The mobile app imports these types directly (type-only); shared values live in rules.ts. */
export type Sport = 'football' | 'basketball';
export type MatchStatus = 'upcoming' | 'live' | 'finished';
export type Side = 'home' | 'away';

export interface Team { name: string; short: string; color: string; accent: string }

export interface MatchEvent { minute: number; side: Side; type: 'goal' | 'yellow' | 'red' | 'corner' }

export interface Selection { id: string; label: string; odds: number }
export interface Market { id: string; name: string; locked: boolean; selections: Selection[] }

export interface Match {
  id: string;
  sport: Sport;
  league: string;
  home: Team;
  away: Team;
  status: MatchStatus;
  /** Simulated epoch ms at which an upcoming match starts. */
  startsAt: number;
  /** Elapsed game time in seconds. */
  clock: number;
  duration: number;
  score: { home: number; away: number };
  stats: Record<'yellow' | 'red' | 'corner' | 'shots', { home: number; away: number }>;
  events: MatchEvent[];
  /** Ball position, 0..1 on both axes. Used by the pitch tracker. */
  ball: { x: number; y: number; side: Side; action: string };
  /** Seconds (real) during which markets stay suspended after a key event. */
  suspendedFor: number;
  /** Expected total score over a full match, per side. */
  strength: { home: number; away: number };
  finishedAt?: number;
  markets: Market[];
}

export interface User { id: number; username: string; email: string; balance: number }

export interface Pick { matchId: string; marketId: string; selectionId: string; odds: number }

export interface BetLeg extends Pick {
  matchLabel: string;
  marketName: string;
  selectionLabel: string;
  result: 'pending' | 'won' | 'lost' | 'void';
}

export interface Bet {
  id: number;
  stake: number;
  odds: number;
  potentialPayout: number;
  status: 'open' | 'won' | 'lost' | 'void';
  createdAt: number;
  legs: BetLeg[];
}

export interface Transaction {
  id: number;
  type: 'welcome' | 'daily_bonus' | 'bet' | 'payout' | 'refund';
  amount: number;
  createdAt: number;
}
