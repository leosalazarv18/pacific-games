import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import { close, Sheet } from '@/components/Sheet';
import { Button, DemoNotice, type IconName } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { colors, radius, size, space } from '@/lib/theme';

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
            <Ionicons name={tile.icon} size={24} color={colors.text} />
            <Text style={styles.label}>{tile.label}</Text>
          </Pressable>
        ))}
      </View>
      <View style={styles.list}>
        {ROWS.map((row, i) => (
          <Pressable key={row.label} style={[styles.row, i > 0 && styles.divider]} onPress={() => go(row.href)} accessibilityRole="button">
            <Ionicons name={row.icon} size={20} color={colors.text} />
            <Text style={[styles.label, { flex: 1 }]}>{row.label}</Text>
            <Ionicons name="chevron-forward" size={16} color={colors.muted} />
          </Pressable>
        ))}
      </View>
      <View style={{ margin: space.lg }}>
        {user ? <Button variant="ghost" title={`Sign out (${user.username})`} onPress={() => { signOut(); close(); }} />
          : <Button title="Sign in or join" onPress={() => { close(); requestAnimationFrame(() => router.push('/auth')); }} />}
      </View>
      <DemoNotice />
    </Sheet>
  );
}

const panel = {
  backgroundColor: colors.card, borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line,
} as const;

const styles = StyleSheet.create({
  tiles: { flexDirection: 'row', gap: space.sm, marginHorizontal: space.lg, marginTop: space.md },
  tile: { ...panel, flex: 1, minHeight: 84, alignItems: 'center', justifyContent: 'center', gap: space.sm },
  list: { ...panel, marginHorizontal: space.lg, marginTop: space.md, overflow: 'hidden' },
  row: { flexDirection: 'row', alignItems: 'center', gap: space.md, paddingHorizontal: space.lg, minHeight: 52 },
  divider: { borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
  label: { fontWeight: '600', color: colors.text, fontSize: size.sm },
});
