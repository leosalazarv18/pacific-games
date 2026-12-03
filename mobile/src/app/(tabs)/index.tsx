import { Ionicons } from '@expo/vector-icons';
import { router, type Href } from 'expo-router';
import { useState } from 'react';
import { Pressable, ScrollView, StyleSheet, View, useWindowDimensions } from 'react-native';
import { Text } from '@/components/Text';
import { BannerArt, Crest, Inky, SportBall, type BannerKind } from '@/components/art';
import { MatchGroup } from '@/components/MatchList';
import { Screen } from '@/components/Screen';
import { DemoNotice, SectionTitle } from '@/components/ui';
import Svg from 'react-native-svg';
import { useAuth } from '@/lib/auth';
import { startsIn, wholeCoins } from '@/lib/format';
import { useMatches } from '@/lib/matches';
import { DAILY_BONUS, WELCOME_COINS } from '@/lib/rules';
import { colors, fonts, size, typography } from '@/lib/theme';

const STORIES: { label: string; ring: string; art: 'football' | 'basketball' | 'inky' | 'live'; href: Href }[] = [
  { label: 'Live now', ring: colors.primary, art: 'live', href: '/live' },
  { label: 'Football', ring: colors.secondary, art: 'football', href: { pathname: '/sports', params: { sport: 'football' } } },
  { label: 'Hoops', ring: colors.highlight, art: 'basketball', href: { pathname: '/sports', params: { sport: 'basketball' } } },
  { label: 'Free coins', ring: colors.bonusRing, art: 'inky', href: '/wallet' },
];

const BANNERS: { kind: BannerKind; kicker: string; title: string; cta: string; href: Href }[] = [
  { kind: 'welcome', kicker: 'New players', title: `${wholeCoins(WELCOME_COINS)} free\nPacific Coins`, cta: 'Claim', href: { pathname: '/auth', params: { mode: 'register' } } },
  { kind: 'matchday', kicker: 'Pacific Premier', title: 'Match day\nis live', cta: 'Watch now', href: '/live' },
  { kind: 'hoops', kicker: 'Ocean Hoops League', title: 'Courtside\naction', cta: 'See games', href: { pathname: '/sports', params: { sport: 'basketball' } } },
];

export default function Home() {
  const { matches, serverTime } = useMatches();
  const { user } = useAuth();
  const { width: windowWidth } = useWindowDimensions();
  const cardWidth = Math.min(windowWidth, 520) - 48;
  const [page, setPage] = useState(0);
  const live = matches.filter((m) => m.status === 'live').slice(0, 2);
  const upcoming = matches.filter((m) => m.status === 'upcoming').sort((a, b) => a.startsAt - b.startsAt).slice(0, 6);
  const banners = BANNERS.map((b) => (b.kind === 'welcome' && user
    ? { ...b, kicker: 'Every 24 hours', title: `Daily tide\n${wholeCoins(DAILY_BONUS)} coins`, href: '/wallet' as Href }
    : b));

  return (
    <Screen>
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={styles.stories}>
        {STORIES.map((story) => (
          <Pressable key={story.label} style={styles.story} onPress={() => router.navigate(story.href)} accessibilityRole="button">
            <View style={[styles.ring, { borderColor: story.ring }]}>
              {story.art === 'live' ? <Ionicons name="radio" size={34} color={colors.primary} /> : (
                <Svg width={46} height={46} viewBox="0 0 100 100">
                  {story.art === 'inky' ? <Inky /> : <SportBall sport={story.art} x={50} y={50} r={44} />}
                </Svg>
              )}
            </View>
            <Text style={styles.storyText}>{story.label}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <ScrollView horizontal showsHorizontalScrollIndicator={false} snapToInterval={cardWidth + 12} decelerationRate="fast"
        contentContainerStyle={{ paddingHorizontal: 14, gap: 12 }} scrollEventThrottle={32}
        onScroll={(e) => setPage(Math.round(e.nativeEvent.contentOffset.x / (cardWidth + 12)))}>
        {banners.map((banner) => (
          <Pressable key={banner.kind} style={[styles.banner, { width: cardWidth }]} onPress={() => router.navigate(banner.href)}
            accessibilityRole="button" accessibilityLabel={`${banner.title}. ${banner.cta}`}>
            <View style={StyleSheet.absoluteFill}><BannerArt kind={banner.kind} /></View>
            <Text style={styles.kicker}>{banner.kicker}</Text>
            <Text style={styles.bannerTitle}>{banner.title}</Text>
            <View style={styles.cta}><Text style={styles.ctaText}>{banner.cta}</Text></View>
          </Pressable>
        ))}
      </ScrollView>
      <View style={styles.dots}>
        {banners.map((b, i) => <View key={b.kind} style={[styles.dot, i === page && styles.dotActive]} />)}
      </View>

      <SectionTitle title="Coming up next" action="See all" onAction={() => router.navigate('/sports')} />
      <ScrollView horizontal showsHorizontalScrollIndicator={false} contentContainerStyle={{ paddingHorizontal: 14, gap: 10, paddingTop: 10 }}>
        {upcoming.map((m) => (
          <Pressable key={m.id} style={styles.fixture} onPress={() => router.push(`/match/${m.id}`)} accessibilityRole="button">
            <Text style={styles.fixtureLeague} numberOfLines={1}>{m.league}</Text>
            <View style={styles.crests}>
              <Crest team={m.home} size={46} />
              <Text style={styles.vs}>VS</Text>
              <Crest team={m.away} size={46} />
            </View>
            <Text style={styles.fixtureTeams} numberOfLines={2}>{m.home.name}{'\n'}{m.away.name}</Text>
            <Text style={styles.fixtureTime}>{startsIn(m.startsAt, serverTime)}</Text>
          </Pressable>
        ))}
      </ScrollView>

      <SectionTitle title="Live right now" action="All live" onAction={() => router.navigate('/live')} />
      {[...new Set(live.map((m) => m.league))].map((league) => (
        <MatchGroup key={league} title={league} matches={live.filter((m) => m.league === league)} />
      ))}
      <DemoNotice />
    </Screen>
  );
}

const styles = StyleSheet.create({
  stories: { paddingHorizontal: 14, paddingVertical: 14, gap: 16 },
  story: { alignItems: 'center', width: 70, gap: 6 },
  ring: { width: 66, height: 66, borderRadius: 33, borderWidth: 3, backgroundColor: colors.ink, alignItems: 'center', justifyContent: 'center' },
  storyText: { fontSize: size.xs, color: colors.text, fontWeight: '600' },
  banner: { height: 270, borderRadius: 22, overflow: 'hidden', padding: 20, justifyContent: 'flex-end', backgroundColor: colors.ink },
  kicker: { ...typography.eyebrow, color: colors.highlight },
  bannerTitle: { ...typography.display, color: colors.white, marginTop: 4 },
  cta: { alignSelf: 'flex-start', backgroundColor: colors.primary, borderRadius: 20, paddingHorizontal: 22, paddingVertical: 10, marginTop: 12 },
  ctaText: { color: colors.ink, fontWeight: '700' },
  dots: { flexDirection: 'row', justifyContent: 'center', gap: 6, marginTop: 10 },
  dot: { width: 7, height: 7, borderRadius: 4, backgroundColor: colors.track },
  dotActive: { width: 20, backgroundColor: colors.link },
  fixture: { width: 170, backgroundColor: colors.ink, borderRadius: 16, padding: 14, alignItems: 'center', gap: 10 },
  fixtureLeague: { ...typography.eyebrow, color: colors.secondary },
  crests: { flexDirection: 'row', alignItems: 'center', gap: 12 },
  vs: { color: colors.white, fontFamily: fonts.display, fontSize: size.lg },
  fixtureTeams: { color: colors.white, textAlign: 'center', fontWeight: '700', fontSize: size.sm, lineHeight: 20, minHeight: 38 },
  fixtureTime: { color: colors.highlight, fontSize: size.xs, fontWeight: '700' },
});
