import { createContext, useContext, type ComponentProps } from 'react';
import { Text as RNText, TextInput as RNTextInput, StyleSheet, type StyleProp, type TextStyle } from 'react-native';
import { fonts } from '@/lib/theme';

/**
 * Custom fonts ship one file per weight, so `fontWeight` alone can't pick them.
 * These wrappers turn the weight in a style into the matching Archivo file.
 * Styles that set their own `fontFamily` (display text) are left alone.
 */
const BY_WEIGHT: Record<string, string> = {
  '500': fonts.medium,
  '600': fonts.semibold,
  '700': fonts.bold,
  '800': fonts.bold,
  '900': fonts.bold,
  bold: fonts.bold,
};

const InsideText = createContext(false);

function withFamily(style: StyleProp<TextStyle>, nested: boolean): StyleProp<TextStyle> {
  const flat = StyleSheet.flatten(style) ?? {};
  if (flat.fontFamily) return style;
  // Nested text with no weight of its own inherits its parent's font.
  if (nested && flat.fontWeight == null) return style;
  const family = BY_WEIGHT[String(flat.fontWeight)] ?? fonts.regular;
  return [style, { fontFamily: family, fontWeight: 'normal' }];
}

export function Text({ style, ...props }: ComponentProps<typeof RNText>) {
  const nested = useContext(InsideText);
  return (
    <InsideText.Provider value>
      <RNText {...props} style={withFamily(style, nested)} />
    </InsideText.Provider>
  );
}

export function TextInput({ style, ...props }: ComponentProps<typeof RNTextInput>) {
  return <RNTextInput {...props} style={withFamily(style, false)} />;
}
