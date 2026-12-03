import { Ionicons } from '@expo/vector-icons';
import { router, useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { Crest } from '@/components/art';
import { OddsButton } from '@/components/OddsButton';
import { PitchTracker } from '@/components/PitchTracker';
import { Screen } from '@/components/Screen';
import { Button, Card, Chips, Empty, LiveBadge } from '@/components/ui';
import { clockLabel, startsIn } from '@/lib/format';
import { useMatches } from '@/lib/matches';
import { artColors, colors, size, typography } from '@/lib/theme';
import type { Match, MatchEvent } from '@/lib/types';

const EVENT = {
  goal: { name: 'Goal' }, yellow: { name: 'Yellow card' }, red: { name: 'Red card' }, corner: { name: 'Corner' },
} satisfies Record<MatchEvent['type'], { name: string }>;

/** Drawn rather than emoji, so the timeline looks the same on every platform. */
function EventIcon({ type }: { type: MatchEvent['type'] }) {
  if (type === 'yellow' || type === 'red') {
    return <View style={[styles.cardIcon, { backgroundColor: type === 'red' ? artColors.redCard : artColors.yellowCard }]} />;
  }
  return <Ionicons name={type === 'goal' ? 'football' : 'flag'} size={16} color={type === 'goal' ? colors.text : colors.primary} />;
}

export default function MatchDetail() {
  const { id } = useLocalSearchParams<{ id: string }>();
  const { matches, serverTime, loading } = useMatches();
  const [tab, setTab] = useState<'markets' | 'stats' | 'timeline'>('markets');
  const match = matches.find((m) => m.id === id);

  if (!match) {
    return (
      <Screen back>
        <Empty icon="flag-outline" title={loading ? 'Loading match…' : 'This match is no longer available'}>
          {!loading && <Button title="Go to live matches" onPress={() => router.replace('/live')} />}
        </Empty>
      </Screen>
    );
  }

  const tabs = [
    { value: 'markets' as const, label: 'Markets' },
    ...(match.sport === 'football' ? [{ value: 'stats' as const, label: 'Stats' }, { value: 'timeline' as const, label: 'Timeline' }] : []),
  ];

  return (
    <Screen back>
      <View style={styles.board}>
        <Text style={styles.league}>{match.league}</Text>
        <View style={styles.row}>
          <TeamColumn match={match} side="home" />
          <View style={styles.center}>
            <Text style={styles.score}>{match.status === 'upcoming' ? 'VS' : `${match.score.home} : ${match.score.away}`}</Text>
            {match.status === 'live' && <LiveBadge />}
            <Text style={styles.clock}>
              {match.status === 'upcoming' ? startsIn(match.startsAt, serverTime) : clockLabel(match)}
            </Text>
          </View>
          <TeamColumn match={match} side="away" />
        </View>
      </View>

      {match.status === 'live' && <Card style={{ padding: 8 }}><PitchTracker match={match} /></Card>}

      <Chips value={tab} onChange={setTab} options={tabs} />

      {tab === 'markets' && (match.markets.length ? match.markets.map((market) => (
        <Card key={market.id}>
          <Text style={styles.cardTitle}>{market.name}{market.locked ? ' · Suspended' : ''}</Text>
          <View style={styles.odds}>
            {market.selections.map((s) => <OddsButton key={s.id} match={match} market={market} selection={s} />)}
          </View>
        </Card>
      )) : <Empty icon="lock-closed-outline" title="Betting is closed" text="This match has finished." />)}

      {tab === 'stats' && (
        <Card>
          {([['Shots', 'shots'], ['Corners', 'corner'], ['Yellow cards', 'yellow'], ['Red cards', 'red']] as const).map(([label, key]) => {
            const { home, away } = match.stats[key];
            const share = home + away ? home / (home + away) : 0.5;
            return (
              <View key={key} style={{ marginVertical: 8 }}>
                <View style={styles.statRow}>
                  <Text style={styles.statValue}>{home}</Text>
                  <Text style={styles.statLabel}>{label}</Text>
                  <Text style={styles.statValue}>{away}</Text>
                </View>
                <View style={styles.bar}>
                  <View style={{ flex: share, backgroundColor: colors.statHome }} />
                  <View style={{ flex: 1 - share, backgroundColor: colors.statAway }} />
                </View>
              </View>
            );
          })}
        </Card>
      )}

      {tab === 'timeline' && (
        <Card>
          {!match.events.length && <Text style={styles.statLabel}>No events yet.</Text>}
          {[...match.events].reverse().map((event, i) => (
            <View key={match.events.length - i} style={styles.event}>
              <Text style={styles.minute}>{event.minute}′</Text>
              <View style={styles.eventIcon}><EventIcon type={event.type} /></View>
              <Text style={styles.eventText}>{EVENT[event.type].name} · {match[event.side].name}</Text>
            </View>
          ))}
        </Card>
      )}
    </Screen>
  );
}

function TeamColumn({ match, side }: { match: Match; side: 'home' | 'away' }) {
  return (
    <View style={styles.team}>
      <Crest team={match[side]} size={58} />
      <Text style={styles.teamName} numberOfLines={2}>{match[side].name}</Text>
    </View>
  );
}

const styles = StyleSheet.create({
  board: { backgroundColor: colors.ink, paddingHorizontal: 14, paddingTop: 6, paddingBottom: 20, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
  league: { ...typography.eyebrow, color: colors.secondary, textAlign: 'center' },
  row: { flexDirection: 'row', alignItems: 'center', marginTop: 12 },
  team: { flex: 1, alignItems: 'center', gap: 8 },
  teamName: { color: colors.white, fontWeight: '700', textAlign: 'center' },
  center: { alignItems: 'center', gap: 6, minWidth: 118 },
  score: { ...typography.display, color: colors.white, ...typography.numeric },
  clock: { color: colors.highlight, fontWeight: '700', fontSize: size.xs },
  cardTitle: { fontWeight: '700', color: colors.text, marginBottom: 10 },
  odds: { flexDirection: 'row', gap: 6 },
  statRow: { flexDirection: 'row', justifyContent: 'space-between' },
  statValue: { fontWeight: '700', color: colors.text },
  statLabel: { color: colors.muted, textAlign: 'center' },
  bar: { flexDirection: 'row', height: 6, borderRadius: 3, overflow: 'hidden', gap: 2, marginTop: 6 },
  event: { flexDirection: 'row', alignItems: 'center', gap: 10, paddingVertical: 9, borderBottomWidth: StyleSheet.hairlineWidth, borderColor: colors.line },
  minute: { width: 34, fontWeight: '700', color: colors.text },
  eventIcon: { width: 18, alignItems: 'center', justifyContent: 'center' },
  cardIcon: { width: 11, height: 15, borderRadius: 2 },
  eventText: { color: colors.text, flex: 1 },
});
