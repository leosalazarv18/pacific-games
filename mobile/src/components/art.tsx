import Svg, { Circle, Ellipse, G, Path, Rect, Text as SvgText } from 'react-native-svg';
import { artColors, colors } from '@/lib/theme';
import type { Team } from '@/lib/types';

/** Pacific Games mark: a sun rising behind two waves. */
export function LogoMark({ size = 40 }: { size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 100 100">
      <Rect width="100" height="100" rx="26" fill={colors.inkSoft} />
      <Circle cx="50" cy="42" r="21" fill={colors.primary} />
      <Path d="M8 58 C22 44 36 44 50 58 S78 72 92 58 L92 70 C78 84 64 84 50 70 S22 56 8 70 Z" fill={colors.secondary} />
      <Path d="M14 76 C26 66 38 66 50 76 S74 86 86 76 L86 83 C74 93 62 93 50 83 S26 73 14 83 Z" fill={colors.white} />
    </Svg>
  );
}

/** Generated shield crest for the fictional clubs. */
export function Crest({ team, size = 40 }: { team: Team; size?: number }) {
  return (
    <Svg width={size} height={size} viewBox="0 0 60 60">
      <Path d="M8 6 H52 V30 C52 44 42 52 30 57 C18 52 8 44 8 30 Z" fill={team.color} />
      <Path d="M8 38 C16 32 23 32 30 38 S44 44 52 38 C49 47 40 53 30 57 C20 53 11 47 8 38 Z" fill={team.accent} opacity="0.55" />
      <SvgText x="30" y="29" fontSize="15" fontWeight="bold" fill={team.accent} textAnchor="middle">{team.short}</SvgText>
    </Svg>
  );
}

/** "Inky", the Pacific Games octopus mascot. */
export function Inky({ x = 0, y = 0, scale = 1 }: { x?: number; y?: number; scale?: number }) {
  return (
    <G transform={`translate(${x} ${y}) scale(${scale})`}>
      {[
        'M30 62 C18 80 6 82 4 72', 'M40 68 C36 88 24 94 18 88', 'M52 70 C54 90 46 98 38 96',
        'M62 68 C70 88 84 92 88 84', 'M70 62 C84 78 98 76 98 66',
      ].map((d) => <Path key={d} d={d} stroke={colors.primary} strokeWidth="9" strokeLinecap="round" fill="none" />)}
      <Ellipse cx="50" cy="42" rx="32" ry="34" fill={colors.primary} />
      <Ellipse cx="38" cy="24" rx="10" ry="6" fill={colors.white} opacity="0.25" />
      {[39, 61].map((cx) => (
        <G key={cx}>
          <Circle cx={cx} cy="42" r="9" fill={colors.white} />
          <Circle cx={cx + 1.5} cy="43" r="4.5" fill={colors.ink} />
        </G>
      ))}
      <Path d="M40 58 Q50 67 60 58" stroke={colors.ink} strokeWidth="3.5" strokeLinecap="round" fill="none" />
    </G>
  );
}

export function SportBall({ sport, x, y, r }: { sport: 'football' | 'basketball'; x: number; y: number; r: number }) {
  if (sport === 'basketball') {
    return (
      <G>
        <Circle cx={x} cy={y} r={r} fill={artColors.basketball} />
        <Path d={`M${x - r} ${y} H${x + r} M${x} ${y - r} V${y + r} M${x - r * 0.7} ${y - r * 0.7} Q${x} ${y} ${x - r * 0.7} ${y + r * 0.7} M${x + r * 0.7} ${y - r * 0.7} Q${x} ${y} ${x + r * 0.7} ${y + r * 0.7}`}
          stroke={colors.ink} strokeWidth={r * 0.09} fill="none" />
      </G>
    );
  }
  const pentagon = [0, 1, 2, 3, 4].map((i) => {
    const a = (-90 + i * 72) * (Math.PI / 180);
    return `${x + Math.cos(a) * r * 0.42},${y + Math.sin(a) * r * 0.42}`;
  });
  return (
    <G>
      <Circle cx={x} cy={y} r={r} fill={colors.white} />
      <Path d={`M${pentagon.join(' L')} Z`} fill={colors.ink} />
      {[0, 1, 2, 3, 4].map((i) => {
        const a = (-90 + i * 72) * (Math.PI / 180);
        return <Path key={i} d={`M${x + Math.cos(a) * r * 0.42} ${y + Math.sin(a) * r * 0.42} L${x + Math.cos(a) * r} ${y + Math.sin(a) * r}`}
          stroke={colors.ink} strokeWidth={r * 0.09} />;
      })}
    </G>
  );
}
