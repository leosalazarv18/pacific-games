import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useRef, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { Screen } from '@/components/Screen';
import { Button, Card, DemoNotice, Empty, SectionTitle } from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { coins, wholeCoins } from '@/lib/format';
import { useMatches } from '@/lib/matches';
import { DAILY_BONUS, WELCOME_COINS } from '@/lib/rules';
import { colors, fonts, radius, size, space, typography } from '@/lib/theme';
import type { Transaction } from '@/lib/types';

interface WalletData { user: { balance: number }; nextBonusAt: number; dailyBonus: number; transactions: Transaction[] }

const LABEL = {
  welcome: 'Welcome coins', daily_bonus: 'Daily bonus', bet: 'Bet stake', payout: 'Winnings', refund: 'Void bet refund',
} satisfies Record<Transaction['type'], string>;

export default function Wallet() {
  const { user, token, setBalance, signOut } = useAuth();
  const { serverTime } = useMatches();
  // The wallet is stored with the session it belongs to, so after a sign-out or a switch of account
  // the previous user's data is never shown.
  const [loaded, setLoaded] = useState<{ token: string | null; data: WalletData } | null>(null);
  const wallet = loaded && loaded.token === token ? loaded.data : null;
  // The session a response is for may have ended while it was loading; a late answer must not replace a newer one.
  const currentToken = useRef(token);
  useEffect(() => { currentToken.current = token; }, [token]);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    try {
      const data = await api<WalletData>('/wallet', { token });
      if (currentToken.current === token) { setLoaded({ token, data }); setError(null); }
    } catch (e) {
      if (currentToken.current === token) setError((e as Error).message);
    }
  }, [token]);

  // Reload when the screen is focused, and again when settlement changes the balance:
  // the balance is not read inside, it is listed on purpose as a trigger.
  // oxlint-disable-next-line react-hooks/exhaustive-deps, react/memo-dependencies
  useFocusEffect(useCallback(() => { load(); }, [load, user?.balance]));

  async function claim() {
    setBusy(true);
    try {
      const data = await api<WalletData>('/wallet/daily-bonus', { token, method: 'POST' });
      setLoaded({ token, data });
      setBalance(data.user.balance);
    } catch (e) { setError((e as Error).message); }
    finally { setBusy(false); }
  }

  if (!user) {
    return (
      <Screen>
        <Empty icon="wallet-outline" title="Your coin wallet" text={`Create a demo account to get ${wholeCoins(WELCOME_COINS)} free Pacific Coins.`}>
          <Button title="Join for free" onPress={() => router.push({ pathname: '/auth', params: { mode: 'register' } })} />
        </Empty>
        <DemoNotice />
      </Screen>
    );
  }

  // Compare with the server clock, so a phone with the wrong time still unlocks the bonus correctly.
  const claimed = !!wallet && wallet.nextBonusAt > serverTime;
  return (
    <Screen>
      <View style={styles.hero}>
        <Text style={styles.eyebrow}>Balance</Text>
        <Text style={styles.balance} adjustsFontSizeToFit numberOfLines={1}>{coins(user.balance)}</Text>
        <Text style={styles.heroText}>Pacific Coins · no cash value</Text>
        <Text style={styles.heroText}>Signed in as {user.username}</Text>
      </View>
      <Card style={styles.bonus}>
        <View style={{ flex: 1 }}>
          <Text style={styles.title}>Daily tide bonus</Text>
          <Text style={styles.small}>
            {claimed ? `Next one ${new Date(wallet.nextBonusAt).toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' })}`
              : `${coins(wallet?.dailyBonus ?? DAILY_BONUS)} coins, once every 24 hours`}
          </Text>
        </View>
        <Button variant="secondary" title={claimed ? 'Claimed' : 'Claim'} onPress={claim} disabled={!wallet || claimed} busy={busy} />
      </Card>
      {error && <Text style={styles.error}>{error}</Text>}
      <SectionTitle title="Activity" />
      <Card style={styles.ledger}>
        {wallet?.transactions.map((t, i) => (
          <View key={t.id} style={[styles.row, i > 0 && styles.divider]}>
            <View style={{ flex: 1 }}>
              <Text style={styles.title}>{LABEL[t.type]}</Text>
              <Text style={styles.small}>{new Date(t.createdAt).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</Text>
            </View>
            <Text style={[styles.amount, t.amount > 0 && { color: colors.positive }]}>
              {t.amount > 0 ? '+' : '−'}{coins(Math.abs(t.amount))}
            </Text>
          </View>
        ))}
      </Card>
      <View style={{ margin: space.lg }}><Button variant="ghost" title="Sign out" onPress={signOut} /></View>
      <DemoNotice />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: colors.ink, borderRadius: radius.lg, marginHorizontal: space.lg, marginTop: space.lg, padding: space.xl },
  eyebrow: { ...typography.eyebrow, color: colors.highlight },
  balance: { fontFamily: fonts.display, fontSize: size.hero, lineHeight: size.hero + 4, color: colors.white, marginTop: space.xs, ...typography.numeric },
  heroText: { color: colors.onInkMuted, fontSize: size.sm, marginTop: space.xs },
  bonus: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  title: { fontWeight: '600', color: colors.text },
  small: { color: colors.muted, fontSize: size.sm, marginTop: 2 },
  ledger: { paddingVertical: 0 },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingVertical: space.md },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
  amount: { fontWeight: '700', color: colors.text, ...typography.numeric },
  error: { textAlign: 'center', color: colors.negative, margin: space.lg, fontWeight: '600' },
});
