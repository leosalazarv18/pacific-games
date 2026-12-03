import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import type { ReactNode } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { colors, layout, radius, space, typography } from '@/lib/theme';

export const close = () => (router.canGoBack() ? router.back() : router.replace('/'));

/** Bottom sheet used by the menu and bet slip routes. */
export function Sheet({ title, children, tall }: { title: string; children: ReactNode; tall?: boolean }) {
  const insets = useSafeAreaInsets();
  return (
    <KeyboardAvoidingView style={styles.backdrop} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <Pressable style={{ flex: 1, minHeight: insets.top + 20 }} onPress={close} accessibilityLabel="Close" />
      <View style={[styles.sheet, tall && { height: '90%' }]}>
        <View style={styles.handle} />
        <View style={styles.header}>
          <Text accessibilityRole="header" style={styles.title}>{title}</Text>
          <Pressable onPress={close} style={styles.close} accessibilityLabel="Close" accessibilityRole="button">
            <Ionicons name="close" size={24} color={colors.text} />
          </Pressable>
        </View>
        <ScrollView keyboardShouldPersistTaps="handled" contentContainerStyle={{ paddingBottom: insets.bottom + 20 }}>
          {children}
        </ScrollView>
      </View>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  backdrop: { flex: 1, backgroundColor: colors.scrim },
  sheet: {
    width: '100%', maxWidth: layout.sheetMaxWidth, alignSelf: 'center', maxHeight: '90%', backgroundColor: colors.bg,
    borderTopLeftRadius: radius.lg, borderTopRightRadius: radius.lg, overflow: 'hidden',
  },
  handle: { alignSelf: 'center', width: 36, height: 4, borderRadius: radius.round, backgroundColor: colors.line, marginTop: space.sm },
  header: { flexDirection: 'row', alignItems: 'center', justifyContent: 'space-between', paddingLeft: space.lg, paddingRight: space.xs, paddingTop: space.xs },
  title: { ...typography.title, color: colors.text },
  close: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
});
