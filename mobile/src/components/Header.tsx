import { Ionicons } from '@expo/vector-icons';
import { router } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { useAuth } from '@/lib/auth';
import { coins } from '@/lib/format';
import { colors, fonts, layout, size } from '@/lib/theme';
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
          <Ionicons name={back ? 'chevron-back' : 'menu'} size={22} color={colors.white} />
        </Pressable>
        <View style={styles.brand} accessible accessibilityLabel="Pacific Games">
          <LogoMark size={34} />
          <View>
            <Text style={styles.brandTop}>PACIFIC</Text>
            <Text style={styles.brandBottom}>GAMES</Text>
          </View>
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
  header: { backgroundColor: colors.ink, paddingHorizontal: 14, paddingBottom: 10 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 10, width: '100%', maxWidth: layout.maxWidth - 28, alignSelf: 'center' },
  round: { width: 40, height: 40, borderRadius: 20, backgroundColor: colors.inkSoft, alignItems: 'center', justifyContent: 'center' },
  brand: { flexDirection: 'row', alignItems: 'center', gap: 7, flex: 1 },
  brandTop: { fontFamily: fonts.display, color: colors.white, fontSize: size.lg, lineHeight: size.lg },
  brandBottom: { fontFamily: fonts.display, color: colors.secondary, fontSize: size.lg, lineHeight: size.lg },
  authRow: { flexDirection: 'row', alignItems: 'center', gap: 4 },
  join: { backgroundColor: colors.primary, borderRadius: 20, paddingHorizontal: 16, minHeight: 38, justifyContent: 'center' },
  joinText: { color: colors.ink, fontWeight: '700' },
  signIn: { paddingHorizontal: 8, minHeight: 38, justifyContent: 'center' },
  signInText: { color: colors.white, fontWeight: '700' },
  balance: { flexDirection: 'row', alignItems: 'center', gap: 7, backgroundColor: colors.inkSoft, borderRadius: 20, paddingHorizontal: 10, minHeight: 38 },
  coin: { width: 20, height: 20, borderRadius: 10, backgroundColor: colors.highlight, alignItems: 'center', justifyContent: 'center' },
  coinText: { color: colors.ink, fontWeight: '700', fontSize: size.xs },
  balanceText: { color: colors.white, fontWeight: '700' },
});
