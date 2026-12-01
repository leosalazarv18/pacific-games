/**
 * Design tokens. Screens use these role names only, never raw colour values,
 * so the brand palette can change in this one file.
 *
 * Palette: "Pacific sunset" (deep plum sky, sunset orange, blush and sand gold).
 * Every text/background pair used in the app meets WCAG AA (4.5:1).
 */
export const colors = {
  // Surfaces
  ink: '#2A1A3E', // header, tab bar, dark cards; also text on bright fills
  inkSoft: '#3D2A56', // raised elements on ink
  bg: '#FBF6EF', // warm sand
  card: '#FFFFFF',
  chip: '#F3EBE1',
  line: '#E8DDD0',
  scrim: 'rgba(42,26,62,0.55)',
  shadow: 'rgba(42,26,62,0.3)',

  // Text
  text: '#22172F',
  muted: '#6B6075',
  white: '#FFFFFF',
  onInkMuted: '#B9A9CC', // inactive icons on ink

  // Brand
  primary: '#FF7A3D', // sunset orange: main call to action, live badge
  secondary: '#FFA6C9', // blush: accent on ink, selected odds, secondary buttons
  highlight: '#F2C14E', // sand gold: coins, kickers, clocks on ink
  link: '#6B3FA0', // text buttons and icons on light surfaces

  // Meaning
  positive: '#167A43', // winnings, odds up, success
  negative: '#C2362B', // errors, warnings, odds down, red cards
  neutral: '#E2D8E8', // settled-and-lost badge
  track: '#D9CCE0', // inactive carousel dots
  statHome: '#6B3FA0',
  statAway: '#FF7A3D',
  bonusRing: '#B48CFF',
};

/** Colours used only inside illustrations. */
export const artColors = {
  pitch: '#147D5C',
  court: '#B8743A',
  basketball: '#F28C28',
  coinRim: '#B98A1C',
  yellowCard: '#F5C518',
  redCard: '#D62828',
  banners: {
    welcome: ['#5A2E73', '#2A1A3E'],
    matchday: ['#B4492A', '#3A1C3A'],
    hoops: ['#7A2E5C', '#241433'],
  } as Record<'welcome' | 'matchday' | 'hoops', [string, string]>,
};

export const layout = {
  /** Content column width on tablets and desktop browsers. */
  maxWidth: 720,
  /** Bottom sheets (menu, bet slip) are narrower than the page. */
  sheetMaxWidth: 560,
};

export const fonts = {
  display: 'BarlowCondensed_800ExtraBold_Italic',
  displayRegular: 'BarlowCondensed_600SemiBold',
};
