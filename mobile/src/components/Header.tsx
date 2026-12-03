import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/lib/auth';
import { coins } from '@/lib/format';
import { colors, fonts, layout, radius, size, space, typography } from '@/lib/theme';
import { LogoMark } from './art';

export function Header({ back }: { back?: boolean }) {
  const insets = useSafeAreaInsets();
  const { user } = useAuth();
  return (
    <View style={[styles.header, { paddingTop: insets.top + 8 }]}>
      <View style={styles.row}>
        <Pressable
          accessibilityLabel={back ? 'Back' : 'Open menu'} accessibilityRole="button" style={styles.round}
          onPress={() => (back ? (router.canGoBack() ? router.back() : router.replace('/')) : router.push('/menu'))}>
          <Ionicons name={back ? 'chevron-back' : 'menu'} size={24} color={colors.white} />
        </Pressable>
        <View style={styles.brand} accessible accessibilityLabel="Pacific Games">
          <LogoMark size={28} />
          <Text numberOfLines={1} style={styles.wordmark}>Pacific <Text style={styles.wordmarkSoft}>Games</Text></Text>
        </View>
        {user ? (
          <Pressable style={styles.balance} onPress={() => router.navigate('/wallet')} accessibilityRole="button"
            accessibilityLabel={`Balance ${coins(user.balance)} coins. Open wallet`}>
            <View style={styles.coin}><Text style={styles.coinText}>P</Text></View>
            <Text style={styles.balanceText}>{coins(user.balance)}</Text>
          </Pressable>
        ) : (
          <View style={styles.authRow}>
            <Pressable accessibilityRole="button" style={styles.join}
              onPress={() => router.push({ pathname: '/auth', params: { mode: 'register' } })}>
              <Text style={styles.joinText}>Join</Text>
            </Pressable>
            <Pressable accessibilityRole="button" style={styles.signIn}
              onPress={() => router.push({ pathname: '/auth', params: { mode: 'login' } })}>
              <Text style={styles.signInText}>Sign in</Text>
            </Pressable>
          </View>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  header: { backgroundColor: colors.ink, paddingHorizontal: space.sm, paddingBottom: space.sm },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.xs, width: '100%', maxWidth: layout.maxWidth - space.lg, alignSelf: 'center', minHeight: 44 },
  // Plain icon button: a 44pt target with no filled circle behind it.
  round: { width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: space.sm, flex: 1 },
  wordmark: { flexShrink: 1, fontFamily: fonts.display, color: colors.white, fontSize: 22, lineHeight: 24, letterSpacing: 0.3 },
  wordmarkSoft: { color: colors.onInkMuted },
  authRow: { flexDirection: 'row', alignItems: 'center', gap: space.xs },
  join: { backgroundColor: colors.primary, borderRadius: radius.sm, paddingHorizontal: space.lg, minHeight: 36, justifyContent: 'center' },
  joinText: { color: colors.ink, fontWeight: '700' },
  signIn: { paddingHorizontal: space.md, minHeight: 36, justifyContent: 'center' },
  signInText: { color: colors.white, fontWeight: '600' },
  balance: {
    flexDirection: 'row', alignItems: 'center', gap: space.sm, minHeight: 36, paddingHorizontal: space.md,
    borderRadius: radius.sm, borderWidth: 1, borderColor: colors.inkSoft,
  },
  coin: { width: 18, height: 18, borderRadius: radius.round, backgroundColor: colors.highlight, alignItems: 'center', justifyContent: 'center' },
  coinText: { color: colors.ink, fontWeight: '700', fontSize: size.xs, lineHeight: 14 },
  balanceText: { color: colors.white, fontWeight: '600', ...typography.numeric },
});
