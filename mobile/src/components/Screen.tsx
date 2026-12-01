import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, Text, View } from 'react-native';
import { useSlip } from '@/lib/slip';
import { colors } from '@/lib/theme';
import { Header } from './Header';

/** Header, scrolling body and the floating bet slip button. */
export function Screen({ children, back }: { children: ReactNode; back?: boolean }) {
  return (
    <View style={styles.root}>
      <Header back={back} />
      <ScrollView contentContainerStyle={{ paddingBottom: 96 }} keyboardShouldPersistTaps="handled">
        {children}
      </ScrollView>
      <SlipButton />
    </View>
  );
}

function SlipButton() {
  const { lines } = useSlip();
  const total = lines.reduce((t, l) => t * (l.current ?? l.odds), 1);
  return (
    <Pressable style={styles.fab} onPress={() => router.push('/slip')} accessibilityRole="button"
      accessibilityLabel={`Open bet slip, ${lines.length} selections`}>
      <View style={styles.count}><Text style={styles.countText}>{lines.length}</Text></View>
      <Text style={styles.fabText}>Bet slip{lines.length ? ` · ${total.toFixed(2)}` : ''}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  fab: { position: 'absolute', right: 14, bottom: 14, flexDirection: 'row', alignItems: 'center', gap: 8, backgroundColor: colors.ink, borderRadius: 26, paddingHorizontal: 14, minHeight: 50, elevation: 6, boxShadow: `0 4px 14px ${colors.shadow}` },
  count: { minWidth: 24, height: 24, borderRadius: 12, backgroundColor: colors.secondary, alignItems: 'center', justifyContent: 'center' },
  countText: { color: colors.ink, fontWeight: '900' },
  fabText: { color: colors.white, fontWeight: '800' },
});
