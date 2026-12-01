import type { Market, Match } from './types.ts';

/** Bookmaker margin applied to fair probabilities. */
const MARGIN = 1.06;

export function toOdds(probability: number): number {
  const price = 1 / (Math.min(Math.max(probability, 0.005), 0.97) * MARGIN);
  return Math.max(1.01, Math.round(price * 100) / 100);
}

export function poisson(k: number, lambda: number): number {
  let p = Math.exp(-lambda);
  for (let i = 1; i <= k; i++) p *= lambda / i;
  return p;
}

const normalCdf = (x: number) => {
  // Abramowitz–Stegun approximation.
  const t = 1 / (1 + 0.2316419 * Math.abs(x));
  const d = 0.3989423 * Math.exp((-x * x) / 2);
  const p = d * t * (0.3193815 + t * (-0.3565638 + t * (1.781478 + t * (-1.821256 + t * 1.330274))));
  return x > 0 ? 1 - p : p;
};

function remainingShare(m: Match): number {
  return Math.max(0, 1 - m.clock / m.duration);
}

/** The total-score line is fixed per market id, so an open bet keeps its meaning. */
export function totalLine(m: Match): number {
  const { home, away } = m.score;
  if (m.sport === 'football') return Math.max(2.5, home + away + 0.5);
  const projected = home + away + (m.strength.home + m.strength.away) * remainingShare(m);
  return Math.round(projected / 5) * 5 + 0.5;
}

function footballMarkets(m: Match): Omit<Market, 'locked'>[] {
  const share = remainingShare(m);
  const lh = m.strength.home * share;
  const la = m.strength.away * share;
  const line = totalLine(m);
  let win = 0, draw = 0, loss = 0, over = 0, btts = 0;
  for (let h = 0; h <= 10; h++) {
    for (let a = 0; a <= 10; a++) {
      const p = poisson(h, lh) * poisson(a, la);
      const fh = m.score.home + h;
      const fa = m.score.away + a;
      if (fh > fa) win += p; else if (fh === fa) draw += p; else loss += p;
      if (fh + fa > line) over += p;
      if (fh > 0 && fa > 0) btts += p;
    }
  }
  const total = win + draw + loss;
  const markets: Omit<Market, 'locked'>[] = [
    {
      id: '1x2', name: 'Match result',
      selections: [
        { id: 'home', label: m.home.name, odds: toOdds(win / total) },
        { id: 'draw', label: 'Draw', odds: toOdds(draw / total) },
        { id: 'away', label: m.away.name, odds: toOdds(loss / total) },
      ],
    },
    {
      id: `total:${line}`, name: `Total goals ${line}`,
      selections: [
        { id: 'over', label: `Over ${line}`, odds: toOdds(over / total) },
        { id: 'under', label: `Under ${line}`, odds: toOdds(1 - over / total) },
      ],
    },
  ];
  // Once both teams have scored the outcome is decided, so the market closes.
  if (!(m.score.home > 0 && m.score.away > 0)) {
    markets.push({
      id: 'btts', name: 'Both teams to score',
      selections: [
        { id: 'yes', label: 'Yes', odds: toOdds(btts / total) },
        { id: 'no', label: 'No', odds: toOdds(1 - btts / total) },
      ],
    });
  }
  return markets;
}

function basketballMarkets(m: Match): Omit<Market, 'locked'>[] {
  const share = remainingShare(m);
  const lead = m.score.home - m.score.away + (m.strength.home - m.strength.away) * share;
  const sd = Math.max(1.5, 13 * Math.sqrt(share));
  const pHome = normalCdf(lead / sd);
  const line = totalLine(m);
  const projected = m.score.home + m.score.away + (m.strength.home + m.strength.away) * share;
  const pOver = normalCdf((projected - line) / Math.max(1.5, 17 * Math.sqrt(share)));
  return [
    {
      id: 'winner', name: 'Winner (incl. overtime)',
      selections: [
        { id: 'home', label: m.home.name, odds: toOdds(pHome) },
        { id: 'away', label: m.away.name, odds: toOdds(1 - pHome) },
      ],
    },
    {
      id: `total:${line}`, name: `Total points ${line}`,
      selections: [
        { id: 'over', label: `Over ${line}`, odds: toOdds(pOver) },
        { id: 'under', label: `Under ${line}`, odds: toOdds(1 - pOver) },
      ],
    },
  ];
}

export function buildMarkets(m: Match): Market[] {
  if (m.status === 'finished') return [];
  const lateLock = m.status === 'live' && m.clock >= m.duration * 0.97;
  const locked = m.suspendedFor > 0 || lateLock;
  const markets = m.sport === 'football' ? footballMarkets(m) : basketballMarkets(m);
  return markets.map((market) => ({ ...market, locked }));
}

/** Grades one pick against a final score. A market the server does not recognise is void, never an error. */
export function gradeLeg(m: Match, marketId: string, selectionId: string): 'won' | 'lost' | 'void' {
  const { home, away } = m.score;
  const result = home > away ? 'home' : home < away ? 'away' : 'draw';
  const pick = (winner: string) => (selectionId === winner ? 'won' : 'lost');
  if (marketId === '1x2' || marketId === 'winner') return pick(result);
  if (marketId === 'btts') return pick(home > 0 && away > 0 ? 'yes' : 'no');
  if (marketId.startsWith('total:')) {
    const line = Number(marketId.slice('total:'.length));
    if (Number.isFinite(line)) return pick(home + away > line ? 'over' : 'under');
  }
  return 'void';
}

/** Combined decimal odds of a coupon, rounded the same way at placement and settlement. */
export function comboOdds(legOdds: number[]): number {
  return Math.round(legOdds.reduce((total, odds) => total * odds, 1) * 100) / 100;
}
