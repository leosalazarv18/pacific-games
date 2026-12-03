import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { useState } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text, TextInput } from '@/components/Text';
import { close, Sheet } from '@/components/Sheet';
import { Button, Card, Empty } from '@/components/ui';
import { api, ApiError } from '@/lib/api';
import { useAuth } from '@/lib/auth';
import { coins, wholeCoins } from '@/lib/format';
import { comboOdds, MAX_STAKE, MIN_STAKE } from '@/lib/rules';
import { useSlip } from '@/lib/slip';
import { colors, fonts, radius, size, space, typography } from '@/lib/theme';
import type { Bet, Pick } from '@/lib/types';

const QUICK = ['10', '50', '100', '250'];

export default function BetSlip() {
  const slip = useSlip();
  const { user, token, setBalance } = useAuth();
  const [stake, setStake] = useState('10');
  const [code, setCode] = useState('');
  const [savedCode, setSavedCode] = useState<string | null>(null);
  const [message, setMessage] = useState<{ text: string; ok?: boolean } | null>(null);
  const [busy, setBusy] = useState(false);
  const [placed, setPlaced] = useState<Bet | null>(null);

  const stakeCents = Math.round((Number(stake) || 0) * 100);
  const total = comboOdds(slip.lines.map((l) => l.odds));
  const closed = slip.lines.some((l) => l.current === null);
  const moved = slip.lines.some((l) => l.current !== null && l.current !== l.odds);
  const picks: Pick[] = slip.lines.map(({ matchId, marketId, selectionId, odds }) => ({ matchId, marketId, selectionId, odds }));

  async function run(task: () => Promise<void>) {
    setBusy(true);
    setMessage(null);
    try { await task(); } catch (error) {
      setMessage({ text: error instanceof ApiError ? error.message : 'Something went wrong.' });
    } finally { setBusy(false); }
  }

  const place = () => run(async () => {
    const result = await api<{ bet: Bet; balance: number }>('/bets', { token, body: { picks, stake: stakeCents } });
    setBalance(result.balance);
    setPlaced(result.bet);
    slip.clear();
  });

  const save = () => run(async () => {
    setSavedCode((await api<{ code: string }>('/booking-codes', { body: { picks } })).code);
  });

  const load = () => run(async () => {
    const result = await api<{ picks: Pick[] }>(`/booking-codes/${encodeURIComponent(code.trim())}`);
    const count = slip.load(result.picks);
    setMessage(count ? { text: `Loaded ${count} selection(s) at current odds.`, ok: true }
      : { text: 'All selections on that code have closed.' });
    setCode('');
  });

  const feedback = message && (
    <Text accessibilityLiveRegion="polite" style={[styles.message, { color: message.ok ? colors.positive : colors.negative }]}>
      {message.text}
    </Text>
  );

  if (placed) {
    return (
      <Sheet title="Bet placed">
        <Empty icon="checkmark-circle" tint={colors.positive} title="Good luck!"
          text={`Stake ${coins(placed.stake)} at ${placed.odds.toFixed(2)}\nPotential return ${coins(placed.potentialPayout)} coins`}>
          <Button variant="secondary" title="View my bets"
            onPress={() => { close(); requestAnimationFrame(() => router.navigate('/history')); }} />
          <Button variant="ghost" title="Keep browsing" onPress={close} />
        </Empty>
      </Sheet>
    );
  }

  return (
    <Sheet title="Bet slip">
      {!slip.lines.length ? (
        <>
          <Empty icon="ticket-outline" title="No selections yet" text="Tap any odds to add them, or load a booking code." />
          <Card>
            <TextInput value={code} onChangeText={(v) => setCode(v.toUpperCase())} placeholder="Booking code" maxLength={6}
              accessibilityLabel="Booking code" placeholderTextColor={colors.muted} autoCapitalize="characters" autoCorrect={false}
              style={styles.input} />
            <Button variant="secondary" title="Load code" onPress={load} disabled={code.length !== 6} busy={busy} />
          </Card>
          {feedback}
        </>
      ) : (
        <>
          <Card style={styles.lines}>
            {slip.lines.map((line, i) => (
              <View key={line.matchId} style={[styles.line, i > 0 && styles.divider]}>
                <View style={styles.lineTop}>
                  <Text style={styles.selection} numberOfLines={1}>{line.selectionLabel}</Text>
                  <Text style={styles.odds}>{line.odds.toFixed(2)}</Text>
                  <Pressable onPress={() => slip.remove(line.matchId)} hitSlop={12} accessibilityRole="button"
                    accessibilityLabel={`Remove ${line.selectionLabel}`}>
                    <Ionicons name="close" size={20} color={colors.muted} />
                  </Pressable>
                </View>
                <Text style={styles.small}>{line.marketName} · {line.matchLabel}</Text>
                {line.current === null && <Text style={styles.warn}>Suspended or closed</Text>}
                {line.current !== null && line.current !== line.odds
                  && <Text style={styles.warn}>Odds changed to {line.current.toFixed(2)}</Text>}
              </View>
            ))}
          </Card>

          <Card>
            <Text style={styles.kind}>{slip.lines.length > 1 ? `Combo · ${slip.lines.length} picks` : 'Single'}</Text>
            <View style={styles.stakeBox}>
              <TextInput value={stake} keyboardType="decimal-pad" accessibilityLabel="Stake in coins" style={styles.stakeInput}
                onChangeText={(v) => setStake(v.replace(',', '.').replace(/[^0-9.]/g, ''))} />
              <Text style={styles.unit}>coins</Text>
            </View>
            <View style={styles.quick}>
              {QUICK.map((value) => (
                <Pressable key={value} onPress={() => setStake(value)} style={styles.quickButton} accessibilityRole="button">
                  <Text style={styles.quickText}>{value}</Text>
                </Pressable>
              ))}
            </View>
            <View style={styles.summary}><Text style={styles.summaryLabel}>Total odds</Text><Text style={styles.odds}>{total.toFixed(2)}</Text></View>
            <View style={[styles.summary, styles.returnRow]}>
              <Text style={styles.returnLabel}>Potential return</Text>
              <Text style={styles.returnValue}>{coins(Math.round(stakeCents * total))}</Text>
            </View>
            {!user ? <Button title="Sign in to place bet" onPress={() => router.push('/auth')} />
              : moved && !closed ? <Button variant="secondary" title="Accept new odds" onPress={slip.acceptOdds} />
              : <Button title="Place bet" onPress={place} busy={busy}
                  disabled={closed || stakeCents < MIN_STAKE || stakeCents > Math.min(user.balance, MAX_STAKE)} />}
            {user && stakeCents > user.balance && <Text style={styles.warn}>Not enough coins.</Text>}
            {stakeCents < MIN_STAKE && <Text style={styles.warn}>Minimum stake is {wholeCoins(MIN_STAKE)} coin.</Text>}
            {stakeCents > MAX_STAKE && <Text style={styles.warn}>Maximum stake is {wholeCoins(MAX_STAKE)} coins.</Text>}
          </Card>
          {feedback}
          {savedCode && <Text selectable style={styles.code}>Booking code: {savedCode}</Text>}
          <View style={styles.actions}>
            <Button variant="ghost" title="Save as code" onPress={save} disabled={busy} />
            <Button variant="ghost" title="Clear all" onPress={() => { slip.clear(); setSavedCode(null); }} />
          </View>
        </>
      )}
    </Sheet>
  );
}

const styles = StyleSheet.create({
  lines: { paddingVertical: 0 },
  line: { paddingVertical: space.md },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
  lineTop: { flexDirection: 'row', alignItems: 'center', gap: space.md },
  selection: { flex: 1, fontWeight: '700', color: colors.text },
  odds: { fontWeight: '700', color: colors.text, fontSize: size.md, ...typography.numeric },
  small: { color: colors.muted, fontSize: size.sm, marginTop: 2 },
  warn: { color: colors.negative, fontWeight: '600', marginTop: space.sm, fontSize: size.sm },
  kind: { ...typography.eyebrow, color: colors.muted },
  input: {
    backgroundColor: colors.card, borderWidth: 1, borderColor: colors.line, borderRadius: radius.md, height: 48,
    paddingHorizontal: space.md + 2, fontSize: size.lg, fontWeight: '700', color: colors.text, marginBottom: space.md,
  },
  stakeBox: {
    flexDirection: 'row', alignItems: 'center', borderWidth: 1, borderColor: colors.line, borderRadius: radius.md,
    height: 52, paddingHorizontal: space.md + 2, marginTop: space.sm, marginBottom: space.sm,
  },
  stakeInput: { flex: 1, alignSelf: 'stretch', fontSize: size.lg, fontWeight: '700', color: colors.text, ...typography.numeric },
  unit: { color: colors.muted, fontSize: size.sm },
  quick: { flexDirection: 'row', gap: space.sm, marginBottom: space.lg },
  quickButton: { flex: 1, minHeight: 40, borderRadius: radius.sm, backgroundColor: colors.chip, alignItems: 'center', justifyContent: 'center' },
  quickText: { fontWeight: '600', color: colors.text, ...typography.numeric },
  summary: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginBottom: space.sm },
  summaryLabel: { color: colors.muted, fontSize: size.sm },
  returnRow: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line, paddingTop: space.md, marginBottom: space.lg },
  returnLabel: { fontWeight: '700', color: colors.text },
  returnValue: { fontFamily: fonts.display, fontSize: size.xl, lineHeight: size.xl + 2, color: colors.text, ...typography.numeric },
  message: { textAlign: 'center', fontWeight: '600', marginHorizontal: space.lg, marginTop: space.md },
  code: { textAlign: 'center', fontWeight: '700', fontSize: size.lg, color: colors.text, marginTop: space.lg, ...typography.numeric },
  actions: { flexDirection: 'row', justifyContent: 'center', marginTop: space.sm },
});
