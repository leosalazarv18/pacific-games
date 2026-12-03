import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import type { ComponentProps } from 'react';
import { Pressable, StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import type { IconName } from '@/components/ui';
import { colors, layout, size } from '@/lib/theme';

const TABS: { name: string; title: string; icon: IconName }[] = [
  { name: 'index', title: 'Home', icon: 'home' },
  { name: 'sports', title: 'Sports', icon: 'football' },
  { name: 'live', title: 'Live', icon: 'radio' },
  { name: 'history', title: 'My bets', icon: 'receipt' },
  { name: 'wallet', title: 'Wallet', icon: 'wallet' },
];

type TabBarProps = Parameters<NonNullable<ComponentProps<typeof Tabs>['tabBar']>>[0];

/** Light tab bar; the active tab is marked by a bar along its top edge, not a colour fill. */
function TabBar({ state, emitter, navigateToTab, insets }: TabBarProps) {
  return (
    <View style={[styles.bar, { paddingBottom: Math.max(insets.bottom, 4) }]}>
      <View style={styles.row} role="tablist">
        {state.routes.map((route, index) => {
          const tab = TABS.find((t) => t.name === route.name);
          if (!tab) return null;
          const focused = index === state.index;
          const onPress = () => {
            const event = emitter.emit({ type: 'tabPress', target: route.key, canPreventDefault: true });
            if (!focused && !event.defaultPrevented) navigateToTab(route.key);
          };
          const tint = focused ? colors.ink : colors.muted;
          return (
            <Pressable key={route.key} onPress={onPress} role="tab" aria-selected={focused}
              accessibilityLabel={tab.title} style={styles.tab}>
              <View style={[styles.indicator, focused && styles.indicatorOn]} />
              <Ionicons name={focused ? tab.icon : (`${tab.icon}-outline` as IconName)} size={22} color={tint} />
              <Text style={[styles.label, { color: tint }, focused && styles.labelOn]}>{tab.title}</Text>
            </Pressable>
          );
        })}
      </View>
    </View>
  );
}

export default function TabLayout() {
  return (
    <Tabs screenOptions={{ headerShown: false }} tabBar={(props) => <TabBar {...props} />}>
      {TABS.map((tab) => <Tabs.Screen key={tab.name} name={tab.name} options={{ title: tab.title }} />)}
    </Tabs>
  );
}

const styles = StyleSheet.create({
  bar: { backgroundColor: colors.card, borderTopWidth: StyleSheet.hairlineWidth, borderTopColor: colors.line },
  row: { flexDirection: 'row', width: '100%', maxWidth: layout.maxWidth, alignSelf: 'center' },
  tab: { flex: 1, alignItems: 'center', gap: 2, paddingBottom: 6, minHeight: 52 },
  indicator: { alignSelf: 'stretch', marginHorizontal: 18, height: 2, marginBottom: 6, backgroundColor: 'transparent' },
  indicatorOn: { backgroundColor: colors.ink },
  label: { fontSize: size.xs, fontWeight: '500' },
  labelOn: { fontWeight: '700' },
});
