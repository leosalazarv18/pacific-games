import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { close, Sheet } from '@/components/Sheet';
import { Button, DemoNotice, type IconName } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { colors, size } from '@/lib/theme';

const TILES: { label: string; icon: IconName; href: Href }[] = [
  { label: 'Football', icon: 'football', href: { pathname: '/sports', params: { sport: 'football' } } },
  { label: 'Basketball', icon: 'basketball', href: { pathname: '/sports', params: { sport: 'basketball' } } },
  { label: 'Live', icon: 'radio', href: '/live' },
];

const ROWS: { label: string; icon: IconName; href: Href }[] = [
  { label: 'My bets', icon: 'receipt-outline', href: '/history' },
  { label: 'Wallet and daily bonus', icon: 'wallet-outline', href: '/wallet' },
  { label: 'Bet slip and booking codes', icon: 'ticket-outline', href: '/slip' },
];

export default function Menu() {
  const { user, signOut } = useAuth();
  const go = (href: Href) => {
    close();
    // Wait a frame so the sheet is dismissed before navigating.
    requestAnimationFrame(() => (href === '/slip' ? router.push(href) : router.navigate(href)));
  };
  return (
    <Sheet title="Explore" tall>
      <View style={styles.tiles}>
        {TILES.map((tile) => (
          <Pressable key={tile.label} style={styles.tile} onPress={() => go(tile.href)} accessibilityRole="button">
            <Ionicons name={tile.icon} size={28} color={colors.primary} />
            <Text style={styles.label}>{tile.label}</Text>
          </Pressable>
        ))}
      </View>
      {ROWS.map((row) => (
        <Pressable key={row.label} style={styles.row} onPress={() => go(row.href)} accessibilityRole="button">
          <Ionicons name={row.icon} size={22} color={colors.link} />
          <Text style={[styles.label, { flex: 1 }]}>{row.label}</Text>
          <Ionicons name="chevron-forward" size={18} color={colors.muted} />
        </Pressable>
      ))}
      <View style={{ margin: 14 }}>
        {user ? <Button variant="ghost" title={`Sign out (${user.username})`} onPress={() => { signOut(); close(); }} />
          : <Button title="Sign in or join" onPress={() => { close(); requestAnimationFrame(() => router.push('/auth')); }} />}
      </View>
      <DemoNotice />
    </Sheet>
  );
}

const styles = StyleSheet.create({
  tiles: { flexDirection: 'row', gap: 10, margin: 14 },
  tile: { flex: 1, backgroundColor: colors.card, borderRadius: 16, minHeight: 92, alignItems: 'center', justifyContent: 'center', gap: 8 },
  row: { flexDirection: 'row', alignItems: 'center', gap: 12, backgroundColor: colors.card, borderRadius: 14, marginHorizontal: 14, marginTop: 8, paddingHorizontal: 16, minHeight: 56 },
  label: { fontWeight: '700', color: colors.text, fontSize: size.md },
});
