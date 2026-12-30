import { createContext, useContext, useEffect, useState, type ReactNode } from 'react';
import { AppState } from 'react-native';
import { api } from './api';
import type { Match } from './types';

interface MatchesState { matches: Match[]; serverTime: number; loading: boolean; error: string | null }

const MatchesContext = createContext<MatchesState>({ matches: [], serverTime: Date.now(), loading: true, error: null });

/** Polls the live feed. Pauses in the background and never overlaps requests. */
export function MatchesProvider({ children }: { children: ReactNode }) {
  const [state, setState] = useState<MatchesState>(() => ({ matches: [], serverTime: Date.now(), loading: true, error: null }));

  useEffect(() => {
    let timer: ReturnType<typeof setTimeout>;
    let stopped = false;
    async function poll() {
      if (AppState.currentState !== 'background') {
        try {
          const data = await api<{ matches: Match[]; serverTime: number }>('/matches');
          if (!stopped) setState({ ...data, loading: false, error: null });
        } catch (error) {
          if (!stopped) setState((s) => ({ ...s, loading: false, error: (error as Error).message }));
        }
      }
      if (!stopped) timer = setTimeout(poll, 2000);
    }
    poll();
    return () => { stopped = true; clearTimeout(timer); };
  }, []);

  return <MatchesContext.Provider value={state}>{children}</MatchesContext.Provider>;
}

export const useMatches = () => useContext(MatchesContext);
