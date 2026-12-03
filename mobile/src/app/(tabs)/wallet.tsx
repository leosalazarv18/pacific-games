import { router, useFocusEffect } from 'expo-router';
import { useCallback, useEffect, useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { Screen } from '@/components/Screen';
import { Button, Card, DemoNotice, Empty, SectionTitle } from '@/components/ui';
import { api } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { coins, wholeCoins } from '@/lib/format';
import { useMatches } from '@/lib/matches';
import { DAILY_BONUS, WELCOME_COINS } from '@/lib/rules';
import { colors, fonts, size, typography } from '@/lib/theme';
import type { Transaction } from '@/lib/types';

interface WalletData { user: { balance: number }; nextBonusAt: number; dailyBonus: number; transactions: Transaction[] }

const LABEL = {
  welcome: 'Welcome coins', daily_bonus: 'Daily bonus', bet: 'Bet stake', payout: 'Winnings', refund: 'Void bet refund',
} satisfies Record<Transaction['type'], string>;

export default function Wallet() {
  const { user, token, setBalance, signOut } = useAuth();
  const { serverTime } = useMatches();
  const [wallet, setWallet] = useState<WalletData | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const load = useCallback(async () => {
    if (!token) return;
    try { setWallet(await api<WalletData>('/wallet', { token })); setError(null); }
    catch (e) { setError((e as Error).message); }
  }, [token]);

  useEffect(() => { setWallet(null); }, [token]);
  // Reload when the screen is focused, and when settlement changes the balance.
  useFocusEffect(useCallback(() => { load(); }, [load, user?.balance]));

  async function claim() {
    setBusy(true);
    try {
      const data = await api<WalletData>('/wallet/daily-bonus', { token, method: 'POST' });
      setWallet(data);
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
        <Text style={styles.heroLabel}>{user.username}’s balance</Text>
        <Text style={styles.balance} adjustsFontSizeToFit numberOfLines={1}>{coins(user.balance)}</Text>
        <Text style={styles.heroLabel}>Pacific Coins · no cash value</Text>
      </View>
      <Card>
        <Text style={styles.title}>Daily tide bonus</Text>
        <Text style={styles.small}>
          {claimed ? `Claimed. Next bonus ${new Date(wallet.nextBonusAt).toLocaleString('en-US', { weekday: 'short', hour: 'numeric', minute: '2-digit' })}.`
            : 'Free coins once every 24 hours.'}
        </Text>
        <Button variant="secondary" title={claimed ? 'Claimed' : `Claim ${coins(wallet?.dailyBonus ?? DAILY_BONUS)} coins`}
          onPress={claim} disabled={!wallet || claimed} busy={busy} />
      </Card>
      {error && <Text style={styles.error}>{error}</Text>}
      <SectionTitle title="Activity" />
      <Card>
        {wallet?.transactions.map((t) => (
          <View key={t.id} style={styles.row}>
            <View>
              <Text style={styles.title}>{LABEL[t.type]}</Text>
              <Text style={styles.small}>{new Date(t.createdAt).toLocaleString('en-US', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}</Text>
            </View>
            <Text style={[styles.amount, t.amount > 0 && { color: colors.positive }]}>{t.amount > 0 ? '+' : ''}{coins(t.amount)}</Text>
          </View>
        ))}
      </Card>
      <View style={{ margin: 14 }}><Button variant="ghost" title="Sign out" onPress={signOut} /></View>
      <DemoNotice />
    </Screen>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: colors.ink, alignItems: 'center', paddingVertical: 22, paddingHorizontal: 16, borderBottomLeftRadius: 24, borderBottomRightRadius: 24 },
  heroLabel: { color: colors.secondary, fontWeight: '700' },
  balance: { fontFamily: fonts.display, fontSize: size.hero, lineHeight: size.hero + 4, color: colors.white, ...typography.numeric },
  title: { fontWeight: '700', color: colors.text },
  small: { color: colors.muted, fontSize: size.sm, marginTop: 3, marginBottom: 8 },
  row: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', paddingVertical: 4 },
  amount: { fontWeight: '700', color: colors.text },
  error: { textAlign: 'center', color: colors.negative, margin: 14, fontWeight: '700' },
});
