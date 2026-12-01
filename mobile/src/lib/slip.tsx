import { createContext, useCallback, useContext, useMemo, useState, type ReactNode } from 'react';
import { useMatches } from './matches';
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

export function SlipProvider({ children }: { children: ReactNode }) {
  const { matches } = useMatches();
  const [stored, setStored] = useState<Stored[]>([]);

  const lines = useMemo<SlipLine[]>(() => stored.map((line) => {
    const market = matches.find((m) => m.id === line.matchId)?.markets.find((m) => m.id === line.marketId);
    const selection = market && !market.locked ? market.selections.find((s) => s.id === line.selectionId) : undefined;
    return { ...line, current: selection?.odds ?? null };
  }), [stored, matches]);

  const has = useCallback((matchId: string, marketId: string, selectionId: string) =>
    stored.some((l) => l.matchId === matchId && l.marketId === marketId && l.selectionId === selectionId), [stored]);

  const value: SlipState = {
    lines, has,
    toggle(match, marketId, selectionId) {
      setStored((current) => {
        const others = current.filter((l) => l.matchId !== match.id);
        const same = current.some((l) => l.matchId === match.id && l.marketId === marketId && l.selectionId === selectionId);
        const next = same ? null : describe(match, marketId, selectionId);
        // One selection per match, ten per coupon (the server enforces both).
        return next && others.length < 10 ? [...others, next] : same ? others : current;
      });
    },
    remove: (matchId) => setStored((current) => current.filter((l) => l.matchId !== matchId)),
    clear: () => setStored([]),
    acceptOdds: () => setStored(lines.map(({ current, ...line }) => ({ ...line, odds: current ?? line.odds }))),
    load(picks) {
      const next = picks.flatMap((p) => {
        const match = matches.find((m) => m.id === p.matchId);
        const line = match && describe(match, p.marketId, p.selectionId, p.odds);
        return line ? [line] : [];
      });
      if (next.length) setStored(next);
      return next.length;
    },
  };

  return <SlipContext.Provider value={value}>{children}</SlipContext.Provider>;
}

export const useSlip = () => useContext(SlipContext)!;
