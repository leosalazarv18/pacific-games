import { router } from 'expo-router';
import { ActivityIndicator, Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { clockLabel, startsIn } from '@/lib/format';
import { useMatches } from '@/lib/matches';
import { colors, radius, size, space, typography } from '@/lib/theme';
import type { Match } from '@/lib/types';
import { Crest } from './art';
import { ODDS_WIDTH, OddsButton } from './OddsButton';
import { Empty } from './ui';

/** Column headings for the headline market: 1 X 2 for football, 1 2 for basketball. */
const COLUMN: Record<string, string> = { home: '1', draw: 'X', away: '2' };

/** One fixture: time, both teams (and score), and the headline market's prices in columns. */
export function MatchRow({ match }: { match: Match }) {
  const { serverTime } = useMatches();
  const market = match.markets[0];
  return (
    <View style={styles.row}>
      <Pressable style={styles.info} onPress={() => router.push(`/match/${match.id}`)} accessibilityRole="button"
        accessibilityLabel={`Open ${match.home.name} against ${match.away.name}${match.status === 'live' ? `, live, ${clockLabel(match)}` : ''}`}>
        <View style={styles.meta}>
          {match.status === 'live' && <View style={styles.liveDot} />}
          <Text style={[styles.time, match.status === 'live' && styles.timeLive]} numberOfLines={1}>
            {match.status === 'upcoming' ? startsIn(match.startsAt, serverTime) : clockLabel(match)}
          </Text>
        </View>
        {(['home', 'away'] as const).map((side) => (
          <View key={side} style={styles.team}>
            <Crest team={match[side]} size={20} />
            <Text style={styles.name} numberOfLines={1}>{match[side].name}</Text>
            {match.stats.red[side] > 0 && (
              <View style={styles.red}>
                <Text style={styles.redText}>{match.stats.red[side]}</Text>
              </View>
            )}
            {match.status !== 'upcoming' && <Text style={styles.score}>{match.score[side]}</Text>}
          </View>
        ))}
      </Pressable>
      <View style={styles.odds}>
        {market?.selections.map((s) => <OddsButton key={s.id} match={match} market={market} selection={s} compact />)}
      </View>
    </View>
  );
}

/** A league's fixtures in one panel, with the market's column headings. */
export function MatchGroup({ title, matches }: { title: string; matches: Match[] }) {
  const market = matches.find((m) => m.markets[0])?.markets[0];
  return (
    <View style={styles.group}>
      <View style={styles.groupHead}>
        <Text accessibilityRole="header" style={styles.groupTitle} numberOfLines={1}>{title}</Text>
        <View style={styles.odds} accessibilityElementsHidden importantForAccessibility="no-hide-descendants">
          {market?.selections.map((s) => <Text key={s.id} style={styles.column}>{COLUMN[s.id] ?? s.label}</Text>)}
        </View>
      </View>
      {matches.map((m, i) => (
        <View key={m.id} style={i > 0 && styles.divider}><MatchRow match={m} /></View>
      ))}
    </View>
  );
}

/** Matches grouped by league, with loading, offline and empty states. */
export function MatchList({ matches, emptyTitle }: { matches: Match[]; emptyTitle: string }) {
  const { loading, error } = useMatches();
  if (loading) return <ActivityIndicator style={{ margin: 40 }} color={colors.link} />;
  const leagues = [...new Set(matches.map((m) => m.league))];
  return (
    <>
      {error && <Text style={styles.error}>{error}</Text>}
      {!matches.length && !error && <Empty icon="calendar-outline" title={emptyTitle} text="New fixtures appear every few minutes." />}
      {leagues.map((league) => (
        <MatchGroup key={league} title={league} matches={matches.filter((m) => m.league === league)} />
      ))}
    </>
  );
}

const styles = StyleSheet.create({
  group: {
    backgroundColor: colors.card, borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line,
    marginHorizontal: space.lg, marginTop: space.lg, overflow: 'hidden',
  },
  groupHead: {
    flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.md, paddingVertical: space.sm,
    backgroundColor: colors.chip,
  },
  groupTitle: { flex: 1, fontSize: size.sm, fontWeight: '700', color: colors.text },
  column: { width: ODDS_WIDTH, textAlign: 'center', fontSize: size.xs, fontWeight: '600', color: colors.muted },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.sm, paddingHorizontal: space.md, paddingVertical: space.md },
  info: { flex: 1, gap: space.xs },
  meta: { flexDirection: 'row', alignItems: 'center', gap: space.xs + 2 },
  liveDot: { width: 8, height: 8, borderRadius: radius.round, backgroundColor: colors.primary },
  time: { fontSize: size.xs, fontWeight: '500', color: colors.muted, ...typography.numeric },
  timeLive: { color: colors.text, fontWeight: '600' },
  team: { flexDirection: 'row', alignItems: 'center', gap: space.xs + 2, minHeight: 22 },
  name: { flex: 1, fontSize: size.sm, fontWeight: '600', color: colors.text },
  red: { backgroundColor: colors.negative, borderRadius: 2, paddingHorizontal: 4 },
  redText: { color: colors.white, fontSize: size.xs, fontWeight: '700' },
  score: { minWidth: 12, textAlign: 'right', fontSize: size.sm, fontWeight: '700', color: colors.text, ...typography.numeric },
  odds: { flexDirection: 'row', gap: space.xs },
  error: { margin: space.lg, textAlign: 'center', color: colors.negative, fontWeight: '600' },
});
