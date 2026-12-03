import type { TextStyle } from 'react-native';

/**
 * Design tokens. Screens use these role names only, never raw values,
 * so the brand can change in this one file.
 *
 * Direction: "matchday programme". Neutral ink chrome on warm paper, one vermilion
 * accent for the main action and live play, sand gold only for coins, and green/red
 * only for results and odds movement.
 * Every text/background pair used in the app meets WCAG AA (4.5:1).
 */
export const colors = {
  // Surfaces
  ink: '#17181C', // header, tab bar, scoreboards; also text on bright fills
  inkSoft: '#2A2C32', // raised elements on ink
  bg: '#F4F1EA', // paper
  card: '#FFFFFF',
  chip: '#ECE7DD', // odds buttons, quick stakes, inactive chips
  line: '#DDD6C9',
  scrim: 'rgba(23,24,28,0.55)',
  shadow: 'rgba(23,24,28,0.18)',

  // Text
  text: '#17181C',
  muted: '#5D6069',
  white: '#FFFFFF',
  onInkMuted: '#9EA1A9', // labels and inactive icons on ink

  // Brand
  primary: '#E4572E', // vermilion: main call to action and live badge only
  secondary: '#E6DFD0', // stone: quiet accent on ink, secondary buttons
  highlight: '#E9B949', // sand gold: coins and clocks on ink
  link: '#B4401F', // text buttons and icons on light surfaces

  // Meaning
  positive: '#1E7A46', // winnings, odds up, success
  positiveSoft: '#D9EBDF', // won badge
  negative: '#C23B2A', // errors, warnings, odds down
  neutral: '#E4DFD5', // settled-and-lost and void badges
  track: '#CFC8BA', // inactive carousel dots, bar backgrounds
  statHome: '#17181C',
  statAway: '#E4572E',
  bonusRing: '#9EA1A9',
};

/** Colours used only inside illustrations. */
export const artColors = {
  pitch: '#2F6B4F',
  court: '#B98552',
  basketball: '#E07B2E',
  coinRim: '#B98A1C',
  yellowCard: '#F5C518',
  redCard: '#D62828',
  banners: {
    welcome: ['#2A2C32', '#17181C'],
    matchday: ['#4A261B', '#1C1817'],
    hoops: ['#3A3223', '#1A1916'],
  } as Record<'welcome' | 'matchday' | 'hoops', [string, string]>,
};

export const layout = {
  /** Content column width on tablets and desktop browsers. */
  maxWidth: 720,
  /** Bottom sheets (menu, bet slip) are narrower than the page. */
  sheetMaxWidth: 560,
};

/** Spacing on a 4-point grid. */
export const space = { xs: 4, sm: 8, md: 12, lg: 16, xl: 24, xxl: 32 };

/** Three corner radii, plus a full round for badges and avatars. */
export const radius = { sm: 6, md: 10, lg: 16, round: 999 };

export const fonts = {
  display: 'BigShoulders_800ExtraBold',
  displayBold: 'BigShoulders_700Bold',
  regular: 'Archivo_400Regular',
  medium: 'Archivo_500Medium',
  semibold: 'Archivo_600SemiBold',
  bold: 'Archivo_700Bold',
};

/** Type scale: 12 / 14 / 16 / 20 / 28 / 44, plus 56 for the wallet balance. */
export const size = { xs: 12, sm: 14, md: 16, lg: 20, xl: 28, xxl: 44, hero: 56 };

/** Text styles. Numbers use tabular figures so columns line up and odds don't jitter. */
export const typography = {
  /** Scores, balances and promo headlines. */
  display: { fontFamily: fonts.display, fontSize: size.xxl, lineHeight: size.xxl },
  /** Screen and section titles, sentence case. */
  title: { fontFamily: fonts.display, fontSize: size.xl, lineHeight: size.xl + 2 },
  heading: { fontFamily: fonts.bold, fontSize: size.lg, lineHeight: 26 },
  body: { fontFamily: fonts.regular, fontSize: size.md, lineHeight: 22 },
  label: { fontFamily: fonts.semibold, fontSize: size.sm, lineHeight: 20 },
  caption: { fontFamily: fonts.medium, fontSize: size.xs, lineHeight: 16 },
  /** Small capitals label above a title or group. */
  eyebrow: { fontFamily: fonts.semibold, fontSize: size.xs, lineHeight: 16, letterSpacing: 1.2, textTransform: 'uppercase' },
  numeric: { fontVariant: ['tabular-nums'] },
} satisfies Record<string, TextStyle>;
