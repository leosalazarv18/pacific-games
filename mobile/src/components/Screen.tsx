import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { comboOdds } from '@/lib/rules';
import { useSlip } from '@/lib/slip';
import { colors, layout, radius, space, typography } from '@/lib/theme';
import { Header } from './Header';

/** Header, scrolling body and the floating bet slip button. */
export function Screen({ children, back }: { children: ReactNode; back?: boolean }) {
  const { lines } = useSlip();
  return (
    <View style={styles.root}>
      <Header back={back} />
      <ScrollView keyboardShouldPersistTaps="handled"
        // Leave room under the last item so the floating button never hides it.
        contentContainerStyle={[styles.body, { paddingBottom: lines.length ? 96 : 24 }]}>
        {children}
      </ScrollView>
      {lines.length > 0 && <SlipButton />}
    </View>
  );
}

/** Only shown once the slip has selections; the menu still opens an empty slip to load booking codes. */
function SlipButton() {
  const { lines } = useSlip();
  const total = comboOdds(lines.map((l) => l.current ?? l.odds));
  return (
    <View style={styles.fabLane}>
      <View style={styles.fabColumn}>
        <Pressable style={styles.fab} onPress={() => router.push('/slip')} accessibilityRole="button"
          accessibilityLabel={`Open bet slip, ${lines.length} ${lines.length === 1 ? 'selection' : 'selections'}`}>
          <View style={styles.count}><Text style={styles.countText}>{lines.length}</Text></View>
          <Text style={styles.fabText}>Bet slip · {total.toFixed(2)}</Text>
        </Pressable>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  root: { flex: 1, backgroundColor: colors.bg },
  body: { width: '100%', maxWidth: layout.maxWidth, alignSelf: 'center' },
  // Keeps the button at the edge of the content column on wide screens.
  fabLane: { pointerEvents: 'box-none', position: 'absolute', left: 0, right: 0, bottom: 14, alignItems: 'center' },
  fabColumn: { pointerEvents: 'box-none', width: '100%', maxWidth: layout.maxWidth, alignItems: 'flex-end', paddingRight: 14 },
  fab: { flexDirection: 'row', alignItems: 'center', gap: space.sm, backgroundColor: colors.ink, borderRadius: radius.md, paddingHorizontal: space.md + 2, minHeight: 48, elevation: 6, boxShadow: `0 4px 14px ${colors.shadow}` },
  count: { minWidth: 22, height: 22, paddingHorizontal: 4, borderRadius: radius.sm, backgroundColor: colors.secondary, alignItems: 'center', justifyContent: 'center' },
  countText: { color: colors.ink, fontWeight: '700' },
  fabText: { color: colors.white, fontWeight: '700', ...typography.numeric },
});
