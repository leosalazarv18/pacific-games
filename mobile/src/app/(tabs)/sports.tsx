import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { Ionicons } from '@expo/vector-icons';
import { StyleSheet, View } from 'react-native';
import { TextInput } from '@/components/Text';
import { MatchList } from '@/components/MatchList';
import { Screen } from '@/components/Screen';
import { Chips, DemoNotice } from '@/components/ui';
import { useMatches } from '@/lib/matches';
import { colors, radius, size, space } from '@/lib/theme';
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
      <View style={styles.search}>
        <Ionicons name="search" size={18} color={colors.muted} />
        <TextInput value={query} onChangeText={setQuery} placeholder="Search teams or leagues" placeholderTextColor={colors.muted}
          accessibilityLabel="Search teams or leagues" style={styles.input} autoCorrect={false} />
      </View>
      <MatchList matches={visible} emptyTitle={needle ? 'No matches found' : 'No upcoming matches'} />
      <DemoNotice />
    </Screen>
  );
}

const styles = StyleSheet.create({
  search: {
    flexDirection: 'row', alignItems: 'center', gap: space.sm, height: 44, paddingHorizontal: space.md,
    marginHorizontal: space.lg, marginTop: space.md, backgroundColor: colors.card,
    borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line,
  },
  input: { flex: 1, alignSelf: 'stretch', color: colors.text, fontSize: size.md },
});
