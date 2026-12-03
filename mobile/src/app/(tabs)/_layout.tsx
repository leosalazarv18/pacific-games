import { Ionicons } from '@expo/vector-icons';
import { Tabs } from 'expo-router';
import type { IconName } from '@/components/ui';
import { colors, fonts, size } from '@/lib/theme';

const TABS: { name: string; title: string; icon: IconName }[] = [
  { name: 'index', title: 'Home', icon: 'home' },
  { name: 'sports', title: 'Sports', icon: 'football' },
  { name: 'live', title: 'Live', icon: 'radio' },
  { name: 'history', title: 'My bets', icon: 'receipt' },
  { name: 'wallet', title: 'Wallet', icon: 'wallet' },
];

export default function TabLayout() {
  return (
    <Tabs screenOptions={{
      headerShown: false,
      tabBarActiveTintColor: colors.secondary,
      tabBarInactiveTintColor: colors.onInkMuted,
      tabBarStyle: { backgroundColor: colors.ink, borderTopColor: colors.inkSoft },
      tabBarLabelStyle: { fontFamily: fonts.semibold, fontSize: size.xs },
    }}>
      {TABS.map((tab) => (
        <Tabs.Screen key={tab.name} name={tab.name} options={{
          title: tab.title,
          tabBarIcon: ({ color, size, focused }) => (
            <Ionicons name={focused ? tab.icon : (`${tab.icon}-outline` as IconName)} color={color as string} size={size} />
          ),
        }} />
      ))}
    </Tabs>
  );
}
