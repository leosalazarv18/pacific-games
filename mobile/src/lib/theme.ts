/**
 * Design tokens. Screens use these role names only, never raw colour values,
 * so the brand palette can change in this one file.
 */
export const colors = {
  // Surfaces
  ink: '#071A2F', // header, tab bar, dark cards; also text on bright fills
  inkSoft: '#10304F', // raised elements on ink
  bg: '#EDF3F6',
  card: '#FFFFFF',
  chip: '#EAF1F5',
  line: '#DCE6EC',
  scrim: 'rgba(7,26,47,0.55)',
  shadow: 'rgba(7,26,47,0.3)',

  // Text
  text: '#0B1B2B',
  muted: '#5C6F80',
  white: '#FFFFFF',
  onInkMuted: '#9DB3C5', // inactive icons on ink

  // Brand
  primary: '#FF6B57', // main call to action, live badge
  secondary: '#12C7B5', // accent on ink, selected odds, secondary buttons
  highlight: '#FFC94A', // coins, kickers, clocks on ink
  link: '#07796F', // text buttons and icons on light surfaces

  // Meaning
  positive: '#07796F', // winnings, odds up, success
  negative: '#C73D2B', // errors, warnings, odds down, red cards
  neutral: '#C9D6DF', // settled-and-lost badge
  track: '#B8C9D4', // inactive carousel dots
  statHome: '#0F5C8C',
  statAway: '#FF6B57',
  bonusRing: '#8E6CEF',
};

/** Colours used only inside illustrations. */
export const artColors = {
  pitch: '#147D5C',
  court: '#B8743A',
  basketball: '#F28C28',
  coinRim: '#B97F00',
  banners: {
    welcome: ['#0F5C8C', '#071A2F'],
    matchday: ['#07796F', '#06253A'],
    hoops: ['#5B2A86', '#0B1B3A'],
  } as Record<'welcome' | 'matchday' | 'hoops', [string, string]>,
};

export const fonts = {
  display: 'BarlowCondensed_800ExtraBold_Italic',
  displayRegular: 'BarlowCondensed_600SemiBold',
};
