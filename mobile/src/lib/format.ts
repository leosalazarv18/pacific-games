import type { Match } from './types';

/** The API stores coins as integer cents. */
export const coins = (cents: number) =>
  (cents / 100).toLocaleString('en-US', { minimumFractionDigits: 2, maximumFractionDigits: 2 });

/** Whole-coin amounts for headlines, e.g. "1,000". */
export const wholeCoins = (cents: number) => Math.floor(cents / 100).toLocaleString('en-US');

export function clockLabel(m: Match): string {
  if (m.status === 'finished') return 'Full time';
  const minutes = Math.floor(m.clock / 60);
  if (m.sport === 'basketball') {
    const quarter = Math.min(4, Math.floor(m.clock / 720) + 1);
    const left = Math.max(0, Math.ceil(quarter * 720 - m.clock));
    return `Q${quarter} ${Math.floor(left / 60)}:${String(left % 60).padStart(2, '0')}`;
  }
  const seconds = Math.floor(m.clock % 60);
  return `${minutes < 45 ? '1st half' : '2nd half'} · ${minutes}:${String(seconds).padStart(2, '0')}`;
}

export function startsIn(startsAt: number, now: number): string {
  const seconds = Math.max(0, Math.round((startsAt - now) / 1000));
  return seconds < 60 ? `Starts in ${seconds}s` : `Starts in ${Math.ceil(seconds / 60)} min`;
}
