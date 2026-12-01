import { Ionicons } from '@expo/vector-icons';
import type { ComponentProps, ReactNode } from 'react';
import { ActivityIndicator, Pressable, StyleSheet, Text, View, type StyleProp, type ViewStyle } from 'react-native';
import { colors, fonts } from '@/lib/theme';

export type IconName = ComponentProps<typeof Ionicons>['name'];

export function Card({ children, style }: { children: ReactNode; style?: StyleProp<ViewStyle> }) {
  return <View style={[styles.card, style]}>{children}</View>;
}

export function Button({ title, onPress, variant = 'primary', disabled, busy }: {
  title: string; onPress: () => void; variant?: 'primary' | 'secondary' | 'ghost'; disabled?: boolean; busy?: boolean;
}) {
  return (
    <Pressable
      accessibilityRole="button"
      accessibilityState={{ disabled: !!(disabled || busy), busy }}
      disabled={disabled || busy}
      onPress={onPress}
      style={({ pressed }) => [styles.button, styles[variant], (pressed || disabled || busy) && { opacity: 0.6 }]}
    >
      {busy ? <ActivityIndicator color={colors.navy} />
        : <Text style={[styles.buttonText, variant === 'ghost' && { color: colors.tealDark }]}>{title}</Text>}
    </Pressable>
  );
}

export function SectionTitle({ title, action, onAction }: { title: string; action?: string; onAction?: () => void }) {
  return (
    <View style={styles.section}>
      <Text accessibilityRole="header" style={styles.sectionTitle}>{title}</Text>
      {action && (
        <Pressable onPress={onAction} hitSlop={10} accessibilityRole="button">
          <Text style={styles.sectionAction}>{action} ›</Text>
        </Pressable>
      )}
    </View>
  );
}

export function Chips<T extends string>({ options, value, onChange }: {
  options: { value: T; label: string; icon?: IconName }[]; value: T; onChange: (v: T) => void;
}) {
  return (
    <View style={styles.chips}>
      {options.map((option) => {
        const active = option.value === value;
        return (
          <Pressable key={option.value} onPress={() => onChange(option.value)} accessibilityRole="tab"
            accessibilityState={{ selected: active }} style={[styles.chip, active && styles.chipActive]}>
            {option.icon && <Ionicons name={option.icon} size={16} color={active ? colors.white : colors.muted} />}
            <Text style={[styles.chipText, active && { color: colors.white }]}>{option.label}</Text>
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
      <Ionicons name={icon} size={40} color={tint} />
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
  card: { backgroundColor: colors.card, borderRadius: 16, padding: 14, marginHorizontal: 14, marginTop: 10 },
  button: { minHeight: 48, borderRadius: 24, alignItems: 'center', justifyContent: 'center', paddingHorizontal: 22 },
  primary: { backgroundColor: colors.coral },
  secondary: { backgroundColor: colors.teal },
  ghost: { backgroundColor: 'transparent' },
  buttonText: { color: colors.navy, fontSize: 16, fontWeight: '800' },
  section: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginHorizontal: 16, marginTop: 22 },
  sectionTitle: { fontFamily: fonts.display, fontSize: 26, color: colors.text, textTransform: 'uppercase' },
  sectionAction: { color: colors.tealDark, fontWeight: '700' },
  chips: { flexDirection: 'row', flexWrap: 'wrap', gap: 8, marginHorizontal: 14, marginTop: 12 },
  chip: { flexDirection: 'row', gap: 6, alignItems: 'center', backgroundColor: colors.card, borderRadius: 20, paddingHorizontal: 14, minHeight: 38 },
  chipActive: { backgroundColor: colors.navy },
  chipText: { color: colors.muted, fontWeight: '700' },
  empty: { alignItems: 'center', gap: 8, padding: 36 },
  emptyTitle: { fontSize: 17, fontWeight: '800', color: colors.text, textAlign: 'center' },
  emptyText: { color: colors.muted, textAlign: 'center', lineHeight: 20 },
  live: { backgroundColor: colors.coral, borderRadius: 5, paddingHorizontal: 7, paddingVertical: 2 },
  liveText: { color: colors.navy, fontWeight: '900', fontSize: 11 },
  notice: { color: colors.muted, fontSize: 12, lineHeight: 17, textAlign: 'center', margin: 22 },
});
