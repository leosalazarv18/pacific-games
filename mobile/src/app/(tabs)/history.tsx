import { router, useFocusEffect } from 'expo-router';
import { useCallback, useState } from 'react';
import { ActivityIndicator, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { Screen } from '@/components/Screen';
import { Button, Card, Chips, Empty } from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { coins } from '@/lib/format';
import { colors, size } from '@/lib/theme';
import type { Bet } from '@/lib/types';

const BADGE = {
  open: { label: 'Open', bg: colors.highlight }, won: { label: 'Won', bg: colors.positiveSoft },
  lost: { label: 'Lost', bg: colors.neutral }, void: { label: 'Void', bg: colors.neutral },
} satisfies Record<Bet['status'], { label: string; bg: string }>;
const MARK = { pending: '○', won: '✓', lost: '✕', void: '–' } satisfies Record<Bet['legs'][number]['result'], string>;

function returnLabel(bet: Bet): string {
  switch (bet.status) {
    case 'won': return `Paid ${coins(bet.potentialPayout)}`;
    case 'lost': return `Return ${coins(0)}`;
    case 'void': return `Refunded ${coins(bet.stake)}`;
    default: return `To return ${coins(bet.potentialPayout)}`;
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
      {visible?.map((bet) => (
        <Card key={bet.id}>
          <View style={styles.row}>
            <Text style={styles.title}>{bet.legs.length > 1 ? `Combo · ${bet.legs.length} picks` : 'Single'} #{bet.id}</Text>
            <Text style={[styles.badge, { backgroundColor: BADGE[bet.status].bg }]}>{BADGE[bet.status].label}</Text>
          </View>
          {bet.legs.map((leg) => (
            <View key={leg.matchId} style={styles.leg}>
              <Text style={styles.mark} accessibilityLabel={leg.result}>{MARK[leg.result]}</Text>
              <View style={{ flex: 1 }}>
                <Text style={styles.title}>{leg.selectionLabel}  <Text style={styles.small}>@ {leg.odds.toFixed(2)}</Text></Text>
                <Text style={styles.small}>{leg.marketName} · {leg.matchLabel}</Text>
              </View>
            </View>
          ))}
          <View style={[styles.row, styles.footer]}>
            <Text style={styles.small}>Stake {coins(bet.stake)}</Text>
            <Text style={styles.title}>{returnLabel(bet)}</Text>
          </View>
        </Card>
      ))}
    </Screen>
  );
}

const styles = StyleSheet.create({
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center' },
  title: { fontWeight: '700', color: colors.text },
  small: { color: colors.muted, fontSize: size.sm, fontWeight: '500' },
  badge: { overflow: 'hidden', borderRadius: 8, paddingHorizontal: 10, paddingVertical: 3, fontWeight: '700', fontSize: size.xs, color: colors.ink },
  leg: { flexDirection: 'row', gap: 10, marginTop: 12 },
  mark: { fontWeight: '700', color: colors.positive, width: 14 },
  footer: { borderTopWidth: 1, borderColor: colors.line, marginTop: 12, paddingTop: 10 },
  error: { textAlign: 'center', color: colors.negative, margin: 16 },
});
