import { Ionicons } from '@expo/vector-icons';
import { useLocalSearchParams } from 'expo-router';
import { useState } from 'react';
import { KeyboardAvoidingView, Platform, Pressable, ScrollView, StyleSheet, View, type TextInputProps } from 'react-native';
import { Text, TextInput } from '@/components/Text';
import { useSafeAreaInsets } from 'react-native-safe-area-context';
import { LogoMark } from '@/components/art';
import { close } from '@/components/Sheet';
import { Button, Chips, DemoNotice } from '@/components/ui';
import { useAuth } from '@/lib/auth';
import { wholeCoins } from '@/lib/format';
import { WELCOME_COINS } from '@/lib/rules';
import { colors, layout, radius, size, space, typography } from '@/lib/theme';

export default function Auth() {
  const params = useLocalSearchParams<{ mode?: string }>();
  const insets = useSafeAreaInsets();
  const { signIn } = useAuth();
  const [mode, setMode] = useState<'login' | 'register'>(params.mode === 'register' ? 'register' : 'login');
  const [form, setForm] = useState({ username: '', email: '', password: '' });
  const [isAdult, setAdult] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const joining = mode === 'register';

  async function submit() {
    setBusy(true);
    setError(null);
    try {
      await signIn(mode, joining ? { ...form, isAdult } : { identifier: form.username, password: form.password });
      close();
    } catch (e) {
      setError((e as Error).message);
    } finally {
      setBusy(false);
    }
  }

  const field = (key: keyof typeof form, label: string, props: TextInputProps = {}) => (
    <View>
      <Text style={styles.label}>{label}</Text>
      <TextInput value={form[key]} onChangeText={(v) => setForm((f) => ({ ...f, [key]: v }))} accessibilityLabel={label}
        autoCapitalize="none" autoCorrect={false} style={styles.input} {...props} />
    </View>
  );

  return (
    <KeyboardAvoidingView style={{ flex: 1, backgroundColor: colors.bg }} behavior={Platform.OS === 'ios' ? 'padding' : undefined}>
      <ScrollView contentContainerStyle={{ paddingBottom: insets.bottom + 20 }} keyboardShouldPersistTaps="handled">
        <View style={[styles.hero, { paddingTop: insets.top + 16 }]}>
          <Pressable onPress={close} style={[styles.close, { top: insets.top + 12 }]} accessibilityRole="button" accessibilityLabel="Close">
            <Ionicons name="close" size={24} color={colors.white} />
          </Pressable>
          <LogoMark size={52} />
          <Text style={styles.title}>{joining ? 'Join Pacific Games' : 'Welcome back'}</Text>
          <Text style={styles.subtitle}>{joining ? `Start with ${wholeCoins(WELCOME_COINS)} free Pacific Coins` : 'Sign in to your demo account'}</Text>
        </View>
        <View style={styles.column}>
          <Chips value={mode} onChange={(v) => { setMode(v); setError(null); }}
            options={[{ value: 'login', label: 'Sign in' }, { value: 'register', label: 'Create account' }]} />
          <View style={styles.form}>
            {field('username', joining ? 'Username' : 'Username or email', { textContentType: 'username' })}
            {joining && field('email', 'Email', { keyboardType: 'email-address', textContentType: 'emailAddress' })}
            {field('password', 'Password', { secureTextEntry: true, onSubmitEditing: submit })}
            {joining && (
              <>
                <Pressable style={styles.check} onPress={() => setAdult((v) => !v)} accessibilityRole="checkbox"
                  accessibilityState={{ checked: isAdult }}>
                  <Ionicons name={isAdult ? 'checkbox' : 'square-outline'} size={24} color={colors.text} />
                  <Text style={styles.checkText}>I am 18 or older and understand this is a demo with virtual coins.</Text>
                </Pressable>
                <Text style={styles.hint}>This is a demo, so don’t reuse a password from another account.</Text>
              </>
            )}
            {error && <Text accessibilityLiveRegion="polite" style={styles.error}>{error}</Text>}
            <Button title={joining ? 'Create account' : 'Sign in'} onPress={submit} busy={busy}
              disabled={!form.username || !form.password || (joining && (!form.email || !isAdult))} />
          </View>
          <DemoNotice />
        </View>
      </ScrollView>
    </KeyboardAvoidingView>
  );
}

const styles = StyleSheet.create({
  hero: { backgroundColor: colors.ink, alignItems: 'center', paddingBottom: space.xl, paddingHorizontal: space.lg },
  close: { position: 'absolute', right: space.xs, width: 44, height: 44, alignItems: 'center', justifyContent: 'center' },
  title: { ...typography.title, color: colors.white, marginTop: space.md },
  subtitle: { color: colors.onInkMuted, fontSize: size.sm, marginTop: space.xs, textAlign: 'center' },
  column: { width: '100%', maxWidth: layout.sheetMaxWidth, alignSelf: 'center' },
  form: { margin: space.lg, gap: space.md },
  label: { fontWeight: '600', fontSize: size.sm, color: colors.text, marginBottom: space.xs + 2 },
  input: {
    backgroundColor: colors.card, borderRadius: radius.md, borderWidth: 1, borderColor: colors.line, height: 48,
    paddingHorizontal: space.md + 2, fontSize: size.md, color: colors.text,
  },
  check: { flexDirection: 'row', alignItems: 'center', gap: space.md, marginTop: space.xs },
  checkText: { flex: 1, color: colors.text, fontSize: size.sm, lineHeight: 20 },
  hint: { color: colors.muted, fontSize: size.xs },
  error: { color: colors.negative, fontWeight: '600', textAlign: 'center' },
});
