import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { Text } from '@/components/Text';
import { useSlip } from '@/lib/slip';
import { colors, radius, size, typography } from '@/lib/theme';
import type { Market, Match, Selection } from '@/lib/types';

export function OddsButton({ match, market, selection }: { match: Match; market: Market; selection: Selection }) {
  const { has, toggle } = useSlip();
  const selected = has(match.id, market.id, selection.id);
  const previous = useRef(selection.odds);
  const [move, setMove] = useState<'up' | 'down' | null>(null);

  // Briefly flag price movement.
  useEffect(() => {
    if (previous.current === selection.odds) return;
    setMove(selection.odds > previous.current ? 'up' : 'down');
    previous.current = selection.odds;
    const timer = setTimeout(() => setMove(null), 1500);
    return () => clearTimeout(timer);
  }, [selection.odds]);

  return (
    <Pressable
      disabled={market.locked && !selected}
      onPress={() => toggle(match, market.id, selection.id)}
      accessibilityRole="button"
      accessibilityState={{ selected, disabled: market.locked }}
      accessibilityLabel={`${market.name}: ${selection.label}${market.locked ? ', suspended' : `, odds ${selection.odds}`}`}
      style={[styles.button, selected && styles.selected]}>
      {market.locked ? <Ionicons name="lock-closed" size={16} color={colors.muted} /> : (
        <Text style={[styles.odds, selected && styles.selectedText]}>
          {selection.odds.toFixed(2)}
          {/* On the selected fill, red/green lose contrast; the arrow shape carries the meaning. */}
          {move && <Text style={{ color: selected ? colors.white : move === 'up' ? colors.positive : colors.negative }}>{move === 'up' ? ' ▲' : ' ▼'}</Text>}
        </Text>
      )}
      <Text numberOfLines={1} style={[styles.label, selected && styles.selectedText]}>{selection.label}</Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { flex: 1, minHeight: 52, borderRadius: radius.sm, backgroundColor: colors.chip, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  selected: { backgroundColor: colors.ink },
  odds: { fontSize: size.md, fontWeight: '700', color: colors.text, ...typography.numeric },
  label: { fontSize: size.xs, color: colors.muted, marginTop: 1 },
  selectedText: { color: colors.white },
});
