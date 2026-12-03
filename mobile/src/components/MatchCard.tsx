import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { clockLabel, startsIn } from '@/lib/format';
import { useMatches } from '@/lib/matches';
import { colors, size } from '@/lib/theme';
import type { Match } from '@/lib/types';
import { Crest } from './art';
import { OddsButton } from './OddsButton';
import { Card, LiveBadge } from './ui';

export function MatchCard({ match, hideLeague }: { match: Match; hideLeague?: boolean }) {
  const { serverTime } = useMatches();
  const market = match.markets[0];
  return (
    <Card>
      <Pressable onPress={() => router.push(`/match/${match.id}`)} accessibilityRole="button"
        accessibilityLabel={`Open ${match.home.name} against ${match.away.name}`}>
        <View style={styles.top}>
          {match.status === 'live' && <LiveBadge />}
          <Text style={styles.meta}>
            {match.status === 'upcoming' ? startsIn(match.startsAt, serverTime) : clockLabel(match)}
          </Text>
          <Text style={styles.league} numberOfLines={1}>{hideLeague ? '' : match.league}</Text>
          <Ionicons name="chevron-forward" size={16} color={colors.muted} />
        </View>
        {(['home', 'away'] as const).map((side) => (
          <View key={side} style={styles.team}>
            <Crest team={match[side]} size={26} />
            <Text style={styles.name} numberOfLines={1}>{match[side].name}</Text>
            {match.stats.red[side] > 0 && <View style={styles.red}><Text style={styles.redText}>{match.stats.red[side]}</Text></View>}
            <View style={{ flex: 1 }} />
            {match.status !== 'upcoming' && <Text style={styles.score}>{match.score[side]}</Text>}
          </View>
        ))}
      </Pressable>
      {market && (
        <>
          <Text style={styles.market}>{market.name}</Text>
          <View style={styles.odds}>
            {market.selections.map((s) => <OddsButton key={s.id} match={match} market={market} selection={s} />)}
          </View>
        </>
      )}
    </Card>
  );
}

const styles = StyleSheet.create({
  top: { flexDirection: 'row', alignItems: 'center', gap: 8, marginBottom: 8 },
  meta: { color: colors.text, fontWeight: '700', fontSize: size.xs },
  league: { flex: 1, textAlign: 'right', color: colors.muted, fontSize: size.xs },
  team: { flexDirection: 'row', alignItems: 'center', gap: 8, minHeight: 32 },
  name: { fontSize: size.md, fontWeight: '600', color: colors.text, flexShrink: 1 },
  red: { backgroundColor: colors.negative, borderRadius: 3, paddingHorizontal: 4 },
  redText: { color: colors.white, fontSize: size.xs, fontWeight: '700' },
  score: { fontSize: size.lg, fontWeight: '700', color: colors.text },
  market: { textAlign: 'center', color: colors.muted, fontSize: size.xs, marginTop: 8, marginBottom: 6 },
  odds: { flexDirection: 'row', gap: 6 },
});
