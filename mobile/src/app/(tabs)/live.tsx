import { useState } from 'react';
import { MatchList } from '@/components/MatchList';
import { Screen } from '@/components/Screen';
import { Chips, DemoNotice } from '@/components/ui';
import { useMatches } from '@/lib/matches';
import type { Sport } from '@/lib/types';

export default function Live() {
  const [sport, setSport] = useState<Sport>('football');
  const { matches } = useMatches();
  const live = matches.filter((m) => m.status === 'live');
  return (
    <Screen>
      <Chips value={sport} onChange={setSport} options={[
        { value: 'football', label: `Football (${live.filter((m) => m.sport === 'football').length})`, icon: 'football-outline' },
        { value: 'basketball', label: `Basketball (${live.filter((m) => m.sport === 'basketball').length})`, icon: 'basketball-outline' },
      ]} />
      <MatchList matches={live.filter((m) => m.sport === sport)} emptyTitle="Nothing live right now" />
      <DemoNotice />
    </Screen>
  );
}
