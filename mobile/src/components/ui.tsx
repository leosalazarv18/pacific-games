import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps, ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, View, type StyleProp, type ViewStyle } from 'react-native';
import { Text } from '@/components/Text';
import { colors, radius, size, space, typography } from '@/lib/theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

/**
 * primary: the one main action on a screen (vermilion). secondary: other solid actions (ink).
 * ghost: text-only. Disabled buttons switch to a flat grey fill instead of fading the colour.
 */
export function Button({ title, onPress, variant = 'primary', disabled, busy }: {
  title: string; onPress: () => void; variant?: 'primary' | 'secondary' | 'ghost'; disabled?: boolean; busy?: boolean;
}) {
  const off = !!disabled && !busy;
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!(disabled || busy), busy }}
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => [styles.button, styles[variant], off && variant !== 'ghost' && styles.disabled, pressed && { opacity: 0.85 }]}
    >
      {busy ? <ActivityIndicator color={variant === 'secondary' ? colors.white : colors.ink} />
        : <Text style={[styles.buttonText, TEXT[variant], off && styles.disabledText]}>{title}</Text>}
    </Pressable>
  );
}

const TEXT = { primary: { color: colors.ink }, secondary: { color: colors.white }, ghost: { color: colors.link } };

export function SectionTitle({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={styles.sectionTitle}>{title}</Text>
      {action && (
        <Pressable onPress={onAction} hitSlop={10} accessibilityRole="button" style={styles.sectionLink}>
          <Text style={styles.sectionAction}>{action}</Text>
          <Ionicons name="chevron-forward" size={14} color={colors.link} />
        </Pressable>
      )}
    </View>
  );
}

/** Underlined tabs for switching views within a screen; matches the tab bar's active marker. */
export function Chips<T extends string>({ options, value, onChange }: {
  options: { value: T; label: string; icon?: IconName }[]; value: T; onChange: (v: T) => void;
}) {
  return (
    <View style={styles.chips} role="tablist">
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable key={option.value} onPress={() => onChange(option.value)} accessibilityRole="tab"
            accessibilityState={{ selected: active }} style={[styles.chip, active && styles.chipActive]}>
            {option.icon && <Ionicons name={option.icon} size={16} color={active ? colors.text : colors.muted} />}
            <Text style={[styles.chipText, active && styles.chipTextActive]}>{option.label}</Text>
          </Pressable>
        );
      })}
    </View>
  );
}

export function Empty({ icon, title, text, children, tint = colors.muted }: {
  icon: IconName; title: string; text?: string; children?: ReactNode; tint?: string;
}) {
  return (
    <View style={styles.empty}>
      <Ionicons name={icon} size={32} color={tint} />
      <Text style={styles.emptyTitle}>{title}</Text>
      {text && <Text style={styles.emptyText}>{text}</Text>}
      {children}
    </View>
  );
}

export function LiveBadge() {
  return <View style={styles.live}><Text style={styles.liveText}>LIVE</Text></View>;
}

export function DemoNotice() {
  return (
    <Text style={styles.notice}>
      18+ · Portfolio demo. Virtual coins only: no real money, deposits or prizes. Teams, leagues and odds are fictional.
    </Text>
  );
}

const styles = StyleSheet.create({
  card: {
    backgroundColor: colors.card, borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line,
    padding: space.lg, marginHorizontal: space.lg, marginTop: space.md,
  },
  button: { minHeight: 48, borderRadius: radius.md, alignItems: 'center', justifyContent: 'center', paddingHorizontal: space.xl },
  primary: { backgroundColor: colors.primary },
  secondary: { backgroundColor: colors.ink },
  ghost: { backgroundColor: 'transparent' },
  disabled: { backgroundColor: colors.chip },
  buttonText: { fontSize: size.md, fontWeight: '700' },
  disabledText: { color: colors.muted },
  section: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'baseline', marginHorizontal: space.lg, marginTop: space.xl + space.xs },
  sectionTitle: { ...typography.title, color: colors.text },
  sectionLink: { flexDirection: 'row', alignItems: 'center', gap: 2 },
  sectionAction: { color: colors.link, fontWeight: '600', fontSize: size.sm },
  chips: {
    flexDirection: 'row', gap: space.xl, marginHorizontal: space.lg, marginTop: space.sm,
    borderBottomWidth: StyleSheet.hairlineWidth, borderBottomColor: colors.line,
  },
  chip: {
    flexDirection: 'row', gap: space.xs + 2, alignItems: 'center', minHeight: 44,
    borderBottomWidth: 2, borderBottomColor: 'transparent', marginBottom: -StyleSheet.hairlineWidth,
  },
  chipActive: { borderBottomColor: colors.ink },
  chipText: { color: colors.muted, fontWeight: '500' },
  chipTextActive: { color: colors.text, fontWeight: '700' },
  empty: { alignItems: 'center', gap: space.sm, paddingVertical: space.xxl + space.sm, paddingHorizontal: space.xl },
  emptyTitle: { fontSize: size.lg, fontWeight: '700', color: colors.text, textAlign: 'center' },
  emptyText: { color: colors.muted, textAlign: 'center', lineHeight: 20, marginBottom: space.sm },
  live: { backgroundColor: colors.primary, borderRadius: 2, paddingHorizontal: 6, paddingVertical: 1 },
  liveText: { color: colors.ink, fontWeight: '700', fontSize: size.xs, letterSpacing: 0.8 },
  notice: { color: colors.muted, fontSize: size.xs, lineHeight: 16, textAlign: 'center', marginHorizontal: space.xl, marginVertical: space.xl },
});
