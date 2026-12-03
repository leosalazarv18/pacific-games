import { Fragment } from 'react';
import { ActivityIndicator, StyleSheet } from 'react-native';
import { Text } from '@/components/Text';
import { useMatches } from '@/lib/matches';
import { colors, size } from '@/lib/theme';
import type { Match } from '@/lib/types';
import { MatchCard } from './MatchCard';
import { Empty } from './ui';

/** Matches grouped under league headings, with loading, offline and empty states. */
export function MatchList({ matches, emptyTitle }: { matches: Match[]; emptyTitle: string }) {
  const { loading, error } = useMatches();
  if (loading) return <ActivityIndicator style={{ margin: 40 }} color={colors.link} />;
  const leagues = [...new Set(matches.map((m) => m.league))];
  return (
    <>
      {error && <Text style={styles.error}>{error}</Text>}
      {!matches.length && !error && <Empty icon="calendar-outline" title={emptyTitle} text="New fixtures appear every few minutes." />}
      {leagues.map((league) => (
        <Fragment key={league}>
          <Text accessibilityRole="header" style={styles.league}>{league}</Text>
          {matches.filter((m) => m.league === league).map((m) => <MatchCard key={m.id} match={m} hideLeague />)}
        </Fragment>
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  league: { marginHorizontal: 18, marginTop: 18, fontWeight: '700', color: colors.text, fontSize: size.md },
  error: { margin: 16, textAlign: 'center', color: colors.negative, fontWeight: '600' },
});
