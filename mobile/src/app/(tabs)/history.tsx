import { Ionicons } from '@expo/vector-icons';
import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { Screen } from '@/components/Screen';
import { Button, Card, Chips, Empty, type IconName } from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { coins } from '@/lib/format';
import { colors, radius, size, space, typography } from '@/lib/theme';
import type { Bet } from '@/lib/types';

const BADGE = {
  open: { label: 'Open', bg: colors.chip }, won: { label: 'Won', bg: colors.positiveSoft },
  lost: { label: 'Lost', bg: colors.neutral }, void: { label: 'Void', bg: colors.neutral },
} satisfies Record<Bet['status'], { label: string; bg: string }>;
const MARK = {
  pending: { icon: 'ellipse-outline', color: colors.muted, label: 'Pending' },
  won: { icon: 'checkmark-circle', color: colors.positive, label: 'Won' },
  lost: { icon: 'close-circle', color: colors.negative, label: 'Lost' },
  void: { icon: 'remove-circle-outline', color: colors.muted, label: 'Void' },
} satisfies Record<Bet['legs'][number]['result'], { icon: IconName; color: string; label: string }>;

function returnLine(bet: Bet): { label: string; amount: number } {
  switch (bet.status) {
    case 'won': return { label: 'Paid', amount: bet.potentialPayout };
    case 'lost': return { label: 'Return', amount: 0 };
    case 'void': return { label: 'Refunded', amount: bet.stake };
    default: return { label: 'To return', amount: bet.potentialPayout };
  }
}

export default function History() {
  const { token } = useAuth();
  const [filter, setFilter] = useState<'open' | 'settled'>('open');
  const [bets, setBets] = useState<Bet[] | null>(null);
  const [error, setError] = useState<string | null>(null);

  useFocusEffect(useCallback(() => {
    setBets(null);
    if (!token) return;
    let active = true;
    const load = () => api<{ bets: Bet[] }>('/bets', { token })
      .then((data) => { if (active) { setBets(data.bets); setError(null); } })
      .catch((e: Error) => { if (active) setError(e.message); });
    load();
    const timer = setInterval(load, 3000);
    return () => { active = false; clearInterval(timer); };
  }, [token]));

  if (!token) {
    return (
      <Screen>
        <Empty icon="receipt-outline" title="Sign in to see your bets">
          <Button title="Sign in" onPress={() => router.push('/auth')} />
        </Empty>
      </Screen>
    );
  }

  const visible = bets?.filter((b) => (filter === 'open' ? b.status === 'open' : b.status !== 'open'));
  return (
    <Screen>
      <Chips value={filter} onChange={setFilter} options={[{ value: 'open', label: 'Open' }, { value: 'settled', label: 'Settled' }]} />
      {error && <Text style={styles.error}>{error}</Text>}
      {!visible && !error && <ActivityIndicator style={{ margin: 40 }} color={colors.link} />}
      {visible?.length === 0 && <Empty icon="receipt-outline" title={`No ${filter} bets`} text="Your coupons will show up here." />}
      {visible?.map((bet) => {
        const ret = returnLine(bet);
        return (
          <Card key={bet.id}>
            <View style={styles.row}>
              <View>
                <Text style={styles.title}>{bet.legs.length > 1 ? `Combo · ${bet.legs.length} picks` : 'Single'}</Text>
                <Text style={styles.caption}>Bet #{bet.id} · odds {bet.odds.toFixed(2)}</Text>
              </View>
              <Text style={[styles.badge, { backgroundColor: BADGE[bet.status].bg }]}>{BADGE[bet.status].label}</Text>
            </View>
            {bet.legs.map((leg) => (
              <View key={leg.matchId} style={styles.leg}>
                <Ionicons name={MARK[leg.result].icon} size={18} color={MARK[leg.result].color}
                  accessibilityLabel={MARK[leg.result].label} style={styles.mark} />
                <View style={{ flex: 1 }}>
                  <Text style={styles.pick}>{leg.selectionLabel}</Text>
                  <Text style={styles.small}>{leg.marketName} · {leg.matchLabel}</Text>
                </View>
                <Text style={styles.legOdds}>{leg.odds.toFixed(2)}</Text>
              </View>
            ))}
            <View style={styles.footer}>
              <View>
                <Text style={styles.caption}>Stake</Text>
                <Text style={styles.amount}>{coins(bet.stake)}</Text>
              </View>
              <View style={{ alignItems: 'flex-end' }}>
                <Text style={styles.caption}>{ret.label}</Text>
                <Text style={[styles.amount, bet.status === 'won' && { color: colors.positive }]}>{coins(ret.amount)}</Text>
              </View>
            </View>
          </Card>
        );
      })}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'flex-start' },
  title: { fontWeight: '700', color: colors.text },
  caption: { color: colors.muted, fontSize: size.xs, marginTop: 2, ...typography.numeric },
  small: { color: colors.muted, fontSize: size.sm },
  badge: {
    overflow: 'hidden', borderRadius: radius.sm, paddingHorizontal: space.sm, paddingVertical: 2,
    fontWeight: '600', fontSize: size.xs, color: colors.ink,
  },
  leg: { flexDirection: 'row', alignItems: 'flex-start', gap: space.md, marginTop: space.md },
  mark: { marginTop: 1 },
  pick: { fontWeight: '600', color: colors.text },
  legOdds: { fontWeight: '600', color: colors.text, ...typography.numeric },
  footer: {
    flexDirection: 'row', justifyContent: 'space-between', borderTopWidth: StyleSheet.hairlineWidth, borderColor: colors.line,
    marginTop: space.md, paddingTop: space.md,
  },
  amount: { fontWeight: '700', color: colors.text, fontSize: size.md, ...typography.numeric },
  error: { textAlign: 'center', color: colors.negative, margin: space.lg },
});
