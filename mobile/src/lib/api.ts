import Constants from 'expo-constants';
import { Platform } from 'react-native';

/**
 * Uses EXPO_PUBLIC_API_URL; else a production web build calls the server that served it;
 * else port 4000 on the machine that serves the app bundle.
 */
function defaultBaseUrl(): string {
  if (process.env.EXPO_PUBLIC_API_URL) return process.env.EXPO_PUBLIC_API_URL;
  if (Platform.OS === 'web' && !__DEV__) return '';
  if (Platform.OS === 'web') return `http://${window.location.hostname}:4000`;
  const host = Constants.expoConfig?.hostUri?.split(':')[0];
  return `http://${host ?? (Platform.OS === 'android' ? '10.0.2.2' : 'localhost')}:4000`;
}

export const API_URL = defaultBaseUrl();

export class ApiError extends Error {
  constructor(public status: number, public code: string, message: string, public details?: { odds?: { matchId: string; marketId: string; selectionId: string; odds: number }[] }) {
    super(message);
  }
}

export async function api<T>(path: string, options: { body?: unknown; token?: string | null; method?: string } = {}): Promise<T> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 8000);
  let response: Response;
  try {
    response = await fetch(`${API_URL}/api${path}`, {
      method: options.method ?? (options.body === undefined ? 'GET' : 'POST'),
      headers: {
        'content-type': 'application/json',
        ...(options.token ? { authorization: `Bearer ${options.token}` } : {}),
      },
      body: options.body === undefined ? undefined : JSON.stringify(options.body),
      signal: controller.signal,
    });
  } catch {
    throw new ApiError(0, 'network', 'Can’t reach the server. Check that the API is running.');
  } finally {
    clearTimeout(timer);
  }
  if (response.status === 204) return undefined as T;
  const data = await response.json().catch(() => null);
  if (!response.ok) {
    const error = data?.error;
    throw new ApiError(response.status, error?.code ?? 'unknown', error?.message ?? 'Request failed.', error?.details);
  }
  return data as T;
}
