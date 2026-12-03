import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet } from 'react-native';
import { TextInput } from '@/components/Text';
import { MatchList } from '@/components/MatchList';
import { Screen } from '@/components/Screen';
import { Chips, DemoNotice } from '@/components/ui';
import { useMatches } from '@/lib/matches';
import { colors, size } from '@/lib/theme';
import type { Sport } from '@/lib/types';

export default function Sports() {
  const params = useLocalSearchParams<{ sport?: Sport }>();
  const sport: Sport = params.sport === 'basketball' ? 'basketball' : 'football';
  const [query, setQuery] = useState('');
  const { matches } = useMatches();
  const needle = query.trim().toLowerCase();
  const visible = matches.filter((m) => m.sport === sport && m.status === 'upcoming'
    && `${m.home.name} ${m.away.name} ${m.league}`.toLowerCase().includes(needle));
  return (
    <Screen>
      <Chips value={sport} onChange={(value) => router.setParams({ sport: value })} options={[
        { value: 'football', label: 'Football', icon: 'football-outline' },
        { value: 'basketball', label: 'Basketball', icon: 'basketball-outline' },
      ]} />
      <TextInput value={query} onChangeText={setQuery} placeholder="Search teams or leagues" placeholderTextColor={colors.muted}
        accessibilityLabel="Search teams or leagues" style={styles.search} autoCorrect={false} />
      <MatchList matches={visible} emptyTitle={needle ? 'No matches found' : 'No upcoming matches'} />
      <DemoNotice />
    </Screen>
  );
}

const styles = StyleSheet.create({
  search: { backgroundColor: colors.card, borderRadius: 12, marginHorizontal: 14, marginTop: 10, paddingHorizontal: 14, height: 46, color: colors.text, fontSize: size.md },
});
