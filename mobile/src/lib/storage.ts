import * as SecureStore from 'expo-secure-store';
import { Platform } from 'react-native';

// SecureStore (Keychain / Keystore) on devices. It has no web implementation.
export const storage = {
  async get(key: string): Promise<string | null> {
    if (Platform.OS !== 'web') return SecureStore.getItemAsync(key);
    try { return localStorage.getItem(key); } catch { return null; }
  },
  async set(key: string, value: string | null): Promise<void> {
    if (Platform.OS !== 'web') {
      return value === null ? SecureStore.deleteItemAsync(key) : SecureStore.setItemAsync(key, value);
    }
    try {
      if (value === null) localStorage.removeItem(key);
      else localStorage.setItem(key, value);
    } catch { /* private mode */ }
  },
};
