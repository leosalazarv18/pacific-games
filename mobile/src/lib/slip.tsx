import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { useMatches } from './matches';
import { MAX_LEGS } from './rules';
import type { Match, Pick } from './types';

export interface SlipLine extends Pick {
  matchLabel: string;
  marketName: string;
  selectionLabel: string;
  /** Latest server price, or null while the market is suspended or closed. */
  current: number | null;
}

type Stored = Omit<SlipLine, 'current'>;

interface SlipState {
  lines: SlipLine[];
  has: (matchId: string, marketId: string, selectionId: string) => boolean;
  toggle: (match: Match, marketId: string, selectionId: string) => void;
  remove: (matchId: string) => void;
  clear: () => void;
  acceptOdds: () => void;
  load: (picks: Pick[]) => number;
}

const SlipContext = createContext<SlipState | null>(null);

function describe(match: Match, marketId: string, selectionId: string, odds?: number): Stored | null {
  const market = match.markets.find((m) => m.id === marketId);
  const selection = market?.selections.find((s) => s.id === selectionId);
  if (!market || !selection) return null;
  return {
    matchId: match.id, marketId, selectionId, odds: odds ?? selection.odds,
    matchLabel: `${match.home.name} vs ${match.away.name}`,
    marketName: market.name, selectionLabel: selection.label,
  };
}

/** Latest price for a stored line, or null while its market is suspended or gone. */
function currentPrice(matches: Match[], line: Stored): number | null {
  const market = matches.find((m) => m.id === line.matchId)?.markets.find((m) => m.id === line.marketId);
  if (!market || market.locked) return null;
  return market.selections.find((s) => s.id === line.selectionId)?.odds ?? null;
}

export function SlipProvider({ children }: { children: ReactNode }) {
  const { matches } = useMatches();
  const [stored, setStored] = useState<Stored[]>([]);

  const lines = useMemo<SlipLine[]>(
    () => stored.map((line) => ({ ...line, current: currentPrice(matches, line) })), [stored, matches]);

  const has = useCallback((matchId: string, marketId: string, selectionId: string) =>
    stored.some((l) => l.matchId === matchId && l.marketId === marketId && l.selectionId === selectionId), [stored]);

  const toggle = useCallback((match: Match, marketId: string, selectionId: string) => {
    setStored((current) => {
      const others = current.filter((l) => l.matchId !== match.id);
      const same = current.some((l) => l.matchId === match.id && l.marketId === marketId && l.selectionId === selectionId);
      if (same) return others;
      const next = describe(match, marketId, selectionId);
      // One selection per match, MAX_LEGS per coupon (the server enforces both).
      return next && others.length < MAX_LEGS ? [...others, next] : current;
    });
  }, []);

  const remove = useCallback((matchId: string) => setStored((current) => current.filter((l) => l.matchId !== matchId)), []);
  const clear = useCallback(() => setStored([]), []);

  // Works from the latest stored lines, so a pick added while the prompt was showing is kept.
  const acceptOdds = useCallback(() => setStored((current) =>
    current.map((line) => ({ ...line, odds: currentPrice(matches, line) ?? line.odds }))), [matches]);

  const load = useCallback((picks: Pick[]) => {
    const next = picks.flatMap((p) => {
      const match = matches.find((m) => m.id === p.matchId);
      const line = match && describe(match, p.marketId, p.selectionId, p.odds);
      return line ? [line] : [];
    });
    if (next.length) setStored(next);
    return next.length;
  }, [matches]);

  const value = useMemo<SlipState>(
    () => ({ lines, has, toggle, remove, clear, acceptOdds, load }),
    [lines, has, toggle, remove, clear, acceptOdds, load]);

  return <SlipContext.Provider value={value}>{children}</SlipContext.Provider>;
}

export const useSlip = () => useContext(SlipContext)!;
