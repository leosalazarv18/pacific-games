import { Archivo_400Regular } from '@expo-google-fonts/archivo/400Regular';
import { Archivo_500Medium } from '@expo-google-fonts/archivo/500Medium';
import { Archivo_600SemiBold } from '@expo-google-fonts/archivo/600SemiBold';
import { Archivo_700Bold } from '@expo-google-fonts/archivo/700Bold';
import { BigShoulders_700Bold } from '@expo-google-fonts/big-shoulders/700Bold';
import { BigShoulders_800ExtraBold } from '@expo-google-fonts/big-shoulders/800ExtraBold';
import { useFonts } from 'expo-font';
import { Stack } from 'expo-router';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { AuthProvider } from '@/lib/auth';
import { MatchesProvider } from '@/lib/matches';
import { SlipProvider } from '@/lib/slip';

export default function RootLayout() {
  const [loaded, error] = useFonts({
    Archivo_400Regular, Archivo_500Medium, Archivo_600SemiBold, Archivo_700Bold,
    BigShoulders_700Bold, BigShoulders_800ExtraBold,
  });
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
