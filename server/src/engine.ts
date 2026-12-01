import { randomUUID } from 'node:crypto';
import { buildMarkets } from './odds.ts';
import { LEAGUES } from './teams.ts';
import type { Match, MatchEvent, Side, Team } from './types.ts';

export type Rng = () => number;

const DURATION = { football: 90 * 60, basketball: 48 * 60 };
const TARGET_LIVE = [3, 2, 2]; // per league, same order as LEAGUES
const TARGET_UPCOMING = 3;
const KEEP_FINISHED_MS = 3 * 60_000;

const between = (rng: Rng, min: number, max: number) => min + rng() * (max - min);

function pickTeams(rng: Rng, teams: Team[], busy: Set<string>): [Team, Team] {
  const free = teams.filter((team) => !busy.has(team.short));
  const pool = free.length >= 2 ? free : [...teams];
  const home = pool.splice(Math.floor(rng() * pool.length), 1)[0]!;
  const away = pool[Math.floor(rng() * pool.length)]!;
  return [home, away];
}

export function createMatch(leagueIndex: number, startsAt: number, rng: Rng, busy = new Set<string>()): Match {
  const league = LEAGUES[leagueIndex]!;
  const [home, away] = pickTeams(rng, league.teams, busy);
  const strength = league.sport === 'football'
    ? { home: between(rng, 0.9, 2.1), away: between(rng, 0.6, 1.7) }
    : { home: between(rng, 100, 118), away: between(rng, 96, 114) };
  const zero = () => ({ home: 0, away: 0 });
  const match: Match = {
    id: randomUUID().slice(0, 8), sport: league.sport, league: league.name, home, away,
    status: 'upcoming', startsAt, clock: 0, duration: DURATION[league.sport],
    score: zero(), stats: { yellow: zero(), red: zero(), corner: zero(), shots: zero() },
    events: [], ball: { x: 0.5, y: 0.5, side: 'home', action: 'Kick-off' },
    suspendedFor: 0, strength, markets: [],
  };
  match.markets = buildMarkets(match);
  return match;
}

function record(m: Match, side: Side, type: MatchEvent['type']) {
  m.events.push({ minute: Math.min(m.duration / 60, Math.floor(m.clock / 60) + 1), side, type });
}

function playFootball(m: Match, gameSeconds: number, rng: Rng) {
  const share = gameSeconds / m.duration;
  for (const side of ['home', 'away'] as const) {
    if (rng() < m.strength[side] * share) {
      m.score[side]++;
      m.stats.shots[side]++;
      record(m, side, 'goal');
      m.suspendedFor = 6;
      m.ball = { x: side === 'home' ? 0.96 : 0.04, y: 0.5, side, action: 'Goal!' };
      return;
    }
    if (rng() < 10 * share) m.stats.shots[side]++;
    if (rng() < 5 * share) { m.stats.corner[side]++; record(m, side, 'corner'); }
    if (rng() < 2 * share) { m.stats.yellow[side]++; record(m, side, 'yellow'); }
    if (rng() < 0.08 * share) { m.stats.red[side]++; record(m, side, 'red'); }
  }
  const side: Side = rng() < 0.52 ? 'home' : 'away';
  const x = side === 'home' ? between(rng, 0.35, 0.88) : between(rng, 0.12, 0.65);
  const attacking = side === 'home' ? x > 0.68 : x < 0.32;
  m.ball = { x, y: between(rng, 0.15, 0.85), side, action: attacking ? 'Dangerous attack' : 'In possession' };
}

function playBasketball(m: Match, gameSeconds: number, rng: Rng) {
  for (const side of ['home', 'away'] as const) {
    const expected = (m.strength[side] * gameSeconds) / m.duration / 2.2; // scoring plays
    let plays = Math.floor(expected) + (rng() < expected % 1 ? 1 : 0);
    while (plays-- > 0) {
      const roll = rng();
      m.score[side] += roll < 0.12 ? 1 : roll < 0.7 ? 2 : 3;
    }
  }
  const side: Side = rng() < 0.5 ? 'home' : 'away';
  m.ball = { x: between(rng, 0.1, 0.9), y: between(rng, 0.15, 0.85), side, action: 'In possession' };
}

/**
 * Advances one match.
 * @param realSeconds wall-clock time elapsed since the last tick
 * @param speed game seconds per real second
 */
export function advance(m: Match, now: number, realSeconds: number, speed: number, rng: Rng) {
  if (m.status === 'finished') return;
  if (m.status === 'upcoming') {
    if (now < m.startsAt) return;
    m.status = 'live';
  } else {
    m.suspendedFor = Math.max(0, m.suspendedFor - realSeconds);
    const gameSeconds = Math.min(realSeconds * speed, m.duration - m.clock);
    m.clock += gameSeconds;
    if (m.sport === 'football') playFootball(m, gameSeconds, rng);
    else playBasketball(m, gameSeconds, rng);
    if (m.clock >= m.duration) {
      // Basketball cannot end level: decide it with one overtime basket.
      if (m.sport === 'basketball' && m.score.home === m.score.away) {
        m.score[rng() < 0.5 ? 'home' : 'away'] += 2;
      }
      m.status = 'finished';
      m.finishedAt = now;
      m.ball.action = 'Full time';
    }
  }
  m.markets = buildMarkets(m);
}

/** Keeps each league stocked with live and upcoming fixtures. */
export function replenish(matches: Map<string, Match>, now: number, rng: Rng) {
  for (const [id, m] of matches) {
    if (m.status === 'finished' && now - (m.finishedAt ?? now) > KEEP_FINISHED_MS) matches.delete(id);
  }
  LEAGUES.forEach((league, i) => {
    const active = () => [...matches.values()].filter((m) => m.league === league.name && m.status !== 'finished');
    const busy = () => new Set(active().flatMap((m) => [m.home.short, m.away.short]));
    while (active().filter((m) => m.status === 'upcoming').length < TARGET_UPCOMING) {
      // Space kick-offs out so the number of simultaneous live games stays bounded.
      const lastKickOff = Math.max(now, ...active().map((m) => (m.status === 'upcoming' ? m.startsAt : now)));
      const gap = active().some((m) => m.status === 'upcoming') ? between(rng, 130_000, 170_000) : between(rng, 60_000, 90_000);
      const m = createMatch(i, lastKickOff + gap, rng, busy());
      matches.set(m.id, m);
    }
  });
}

/** First boot: start some matches part-way through so the demo has action immediately. */
export function seed(now: number, speed: number, rng: Rng): Map<string, Match> {
  const matches = new Map<string, Match>();
  LEAGUES.forEach((_, i) => {
    for (let n = 0; n < TARGET_LIVE[i]!; n++) {
      const busy = new Set([...matches.values()].flatMap((m) => [m.home.short, m.away.short]));
      const m = createMatch(i, now, rng, busy);
      advance(m, now, 0, speed, rng);
      const warmUp = Math.floor(between(rng, 5, 60));
      for (let step = 0; step < warmUp; step++) advance(m, now, 60 / speed, speed, rng);
      m.suspendedFor = 0;
      m.markets = buildMarkets(m);
      matches.set(m.id, m);
    }
  });
  replenish(matches, now, rng);
  return matches;
}
