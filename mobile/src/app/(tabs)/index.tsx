import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { Pressable, ScrollView, StyleSheet, View } from 'react-native';
import Svg from 'react-native-svg';
import { Crest, Inky } from '@/components/art';
import { MatchGroup } from '@/components/MatchList';
import { Screen } from '@/components/Screen';
import { Text } from '@/components/Text';
import { DemoNotice, SectionTitle, type IconName } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { startsIn, wholeCoins } from '@/lib/format';
import { useMatches } from '@/lib/matches';
import { DAILY_BONUS, WELCOME_COINS } from '@/lib/rules';
import { colors, radius, size, space, typography } from '@/lib/theme';
import type { Match } from '@/lib/types';

export default function Home() {
  const { matches, serverTime } = useMatches();
  const { user } = useAuth();
  const live = matches.filter((m) => m.status === 'live');
  const upcoming = matches.filter((m) => m.status === 'upcoming').sort((a, b) => a.startsAt - b.startsAt);
  const count = (sport: Match['sport']) => upcoming.filter((m) => m.sport === sport).length;

  const shortcuts: { label: string; detail: string; icon: IconName; href: Href; live?: boolean }[] = [
    { label: 'Live', detail: `${live.length} in play`, icon: 'radio-outline', href: '/live', live: live.length > 0 },
    { label: 'Football', detail: `${count('football')} upcoming`, icon: 'football-outline', href: { pathname: '/sports', params: { sport: 'football' } } },
    { label: 'Basketball', detail: `${count('basketball')} upcoming`, icon: 'basketball-outline', href: { pathname: '/sports', params: { sport: 'basketball' } } },
  ];

  const promo = user
    ? { eyebrow: 'Daily tide', title: `${wholeCoins(DAILY_BONUS)} coins every 24 hours`, text: 'A free top-up for your demo wallet.', cta: 'Open wallet', href: '/wallet' as Href }
    : {
      eyebrow: 'New players', title: `${wholeCoins(WELCOME_COINS)} free Pacific Coins`, text: 'Try every market with virtual coins. Nothing to deposit, nothing to win.',
      cta: 'Create account', href: { pathname: '/auth', params: { mode: 'register' } } as Href,
    };

  return (
    <Screen>
      <View style={styles.shortcuts}>
        {shortcuts.map((s) => (
          <Pressable key={s.label} style={({ pressed }) => [styles.shortcut, pressed && styles.pressed]}
            onPress={() => router.navigate(s.href)} accessibilityRole="button" accessibilityLabel={`${s.label}, ${s.detail}`}>
            <View style={styles.shortcutTop}>
              <Ionicons name={s.icon} size={20} color={colors.text} />
              {s.live && <View style={styles.liveDot} />}
            </View>
            <Text style={styles.shortcutLabel}>{s.label}</Text>
            <Text style={styles.shortcutDetail}>{s.detail}</Text>
          </Pressable>
        ))}
      </View>

      <Pressable style={({ pressed }) => [styles.promo, pressed && styles.pressed]} onPress={() => router.navigate(promo.href)}
        accessibilityRole="button" accessibilityLabel={`${promo.title}. ${promo.cta}`}>
        <View style={styles.promoCopy}>
          <Text style={styles.eyebrow}>{promo.eyebrow}</Text>
          <Text style={styles.promoTitle}>{promo.title}</Text>
          <Text style={styles.promoText}>{promo.text}</Text>
          <View style={styles.cta}><Text style={styles.ctaText}>{promo.cta}</Text></View>
        </View>
        <Svg width={96} height={96} viewBox="0 0 100 100" style={styles.mascot}><Inky /></Svg>
      </Pressable>

      <SectionTitle title="Starting soon" action="All fixtures" onAction={() => router.navigate('/sports')} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.fixtures}>
        {upcoming.slice(0, 6).map((m) => (
          <Pressable key={m.id} style={({ pressed }) => [styles.fixture, pressed && styles.pressed]}
            onPress={() => router.push(`/match/${m.id}`)} accessibilityRole="button"
            accessibilityLabel={`${m.home.name} against ${m.away.name}, ${m.league}, ${startsIn(m.startsAt, serverTime)}`}>
            <View style={styles.fixtureTop}>
              <Text style={styles.fixtureLeague} numberOfLines={1}>{m.league}</Text>
              <Text style={styles.fixtureTime}>{startsIn(m.startsAt, serverTime).replace('Starts in', 'in')}</Text>
            </View>
            {([m.home, m.away]).map((team) => (
              <View key={team.name} style={styles.fixtureTeam}>
                <Crest team={team} size={22} />
                <Text style={styles.fixtureName} numberOfLines={1}>{team.name}</Text>
              </View>
            ))}
          </Pressable>
        ))}
      </ScrollView>

      <SectionTitle title="In play" action="All live" onAction={() => router.navigate('/live')} />
      {[...new Set(live.slice(0, 3).map((m) => m.league))].map((league) => (
        <MatchGroup key={league} title={league} matches={live.slice(0, 3).filter((m) => m.league === league)} />
      ))}
      <DemoNotice />
    </Screen>
  );
}

const panel = {
  backgroundColor: colors.card, borderRadius: radius.md, borderWidth: StyleSheet.hairlineWidth, borderColor: colors.line,
} as const;

const styles = StyleSheet.create({
  pressed: { opacity: 0.85 },
  shortcuts: { flexDirection: 'row', gap: space.sm, marginHorizontal: space.lg, marginTop: space.lg },
  shortcut: { ...panel, flex: 1, padding: space.md, gap: 2 },
  shortcutTop: { flexDirection: 'row', justifyContent: 'space-between', alignItems: 'center', marginBottom: space.sm },
  liveDot: { width: 8, height: 8, borderRadius: radius.round, backgroundColor: colors.primary },
  shortcutLabel: { fontSize: size.sm, fontWeight: '700', color: colors.text },
  shortcutDetail: { fontSize: size.xs, color: colors.muted, ...typography.numeric },

  promo: {
    flexDirection: 'row', alignItems: 'flex-end', overflow: 'hidden', backgroundColor: colors.ink,
    borderRadius: radius.lg, marginHorizontal: space.lg, marginTop: space.md, padding: space.xl, paddingRight: space.sm,
  },
  promoCopy: { flex: 1, gap: space.sm },
  eyebrow: { ...typography.eyebrow, color: colors.highlight },
  promoTitle: { ...typography.title, fontSize: 34, lineHeight: 36, color: colors.white },
  promoText: { fontSize: size.sm, lineHeight: 20, color: colors.onInkMuted, maxWidth: 320 },
  cta: { alignSelf: 'flex-start', backgroundColor: colors.primary, borderRadius: radius.sm, paddingHorizontal: space.lg, minHeight: 40, justifyContent: 'center', marginTop: space.xs },
  ctaText: { color: colors.ink, fontWeight: '700' },
  mascot: { marginBottom: -space.xl },

  fixtures: { paddingHorizontal: space.lg, gap: space.sm, paddingTop: space.md },
  fixture: { ...panel, width: 200, padding: space.md, gap: space.sm },
  fixtureTop: { flexDirection: 'row', alignItems: 'center', gap: space.sm, marginBottom: 2 },
  fixtureLeague: { flex: 1, fontSize: size.xs, fontWeight: '600', color: colors.muted },
  fixtureTime: { fontSize: size.xs, fontWeight: '700', color: colors.text, ...typography.numeric },
  fixtureTeam: { flexDirection: 'row', alignItems: 'center', gap: space.sm },
  fixtureName: { flex: 1, fontSize: size.sm, fontWeight: '600', color: colors.text },
});
