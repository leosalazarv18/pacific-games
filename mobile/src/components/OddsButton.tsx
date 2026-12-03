import { Ionicons } from '@expo/vector-icons';
import { useEffect, useRef, useState } from 'react';
import { Pressable, StyleSheet } from 'react-native';
import { Text } from '@/components/Text';
import { useSlip } from '@/lib/slip';
import { colors, radius, size, typography } from '@/lib/theme';
import type { Market, Match, Selection } from '@/lib/types';

/** Width of a compact price button, shared with the column headings above it. */
export const ODDS_WIDTH = 50;

/** A price. `compact` drops the label for list rows, where column headings name the outcome. */
export function OddsButton({ match, market, selection, compact }: {
  match: Match; market: Market; selection: Selection; compact?: boolean;
}) {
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
      style={[styles.button, compact ? styles.compact : styles.full, selected && styles.selected]}>
      {market.locked ? <Ionicons name="lock-closed" size={16} color={colors.muted} /> : (
        <Text style={[styles.odds, compact && styles.oddsCompact, compact && selection.odds >= 100 && styles.oddsLong, selected && styles.selectedText]}>{selection.odds.toFixed(2)}</Text>
      )}
      {/* Corner marker, so the price itself never shifts. On the selected fill the shape carries the meaning. */}
      {move && !market.locked && (
        <Text style={[styles.move, { color: selected ? colors.white : move === 'up' ? colors.positive : colors.negative }]}>
          {move === 'up' ? '▲' : '▼'}
        </Text>
      )}
      {!compact && <Text numberOfLines={1} style={[styles.label, selected && styles.selectedText]}>{selection.label}</Text>}
    </Pressable>
  );
}

const styles = StyleSheet.create({
  button: { minHeight: 52, borderRadius: radius.sm, backgroundColor: colors.chip, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 4 },
  full: { flex: 1 },
  compact: { width: ODDS_WIDTH, minHeight: 44, paddingHorizontal: 0 },
  selected: { backgroundColor: colors.ink },
  odds: { fontSize: size.md, fontWeight: '700', color: colors.text, ...typography.numeric },
  oddsCompact: { fontSize: size.sm },
  oddsLong: { fontSize: size.xs },
  label: { fontSize: size.xs, color: colors.muted, marginTop: 1 },
  move: { position: 'absolute', top: 3, right: 4, fontSize: 10, lineHeight: 12 },
  selectedText: { color: colors.white },
});
