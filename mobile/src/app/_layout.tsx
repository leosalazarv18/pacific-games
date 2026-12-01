import { BarlowCondensed_600SemiBold } from '@expo-google-fonts/barlow-condensed/600SemiBold';
import { BarlowCondensed_800ExtraBold_Italic } from '@expo-google-fonts/barlow-condensed/800ExtraBold_Italic';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '@/lib/auth';
import { MatchesProvider } from '@/lib/matches';
import { SlipProvider } from '@/lib/slip';

export default function RootLayout() {
  const [loaded, error] = useFonts({ BarlowCondensed_600SemiBold, BarlowCondensed_800ExtraBold_Italic });
  if (!loaded && !error) return null;
  return (
    <SafeAreaProvider>
      <AuthProvider>
        <MatchesProvider>
          <SlipProvider>
            <StatusBar style="light" />
            <Stack screenOptions={{ headerShown: false }}>
              <Stack.Screen name="(tabs)" />
              <Stack.Screen name="match/[id]" />
              <Stack.Screen name="menu" options={{ presentation: 'transparentModal', animation: 'slide_from_bottom' }} />
              <Stack.Screen name="slip" options={{ presentation: 'transparentModal', animation: 'slide_from_bottom' }} />
              <Stack.Screen name="auth" options={{ presentation: 'modal' }} />
            </Stack>
          </SlipProvider>
        </MatchesProvider>
      </AuthProvider>
    </SafeAreaProvider>
  );
}
