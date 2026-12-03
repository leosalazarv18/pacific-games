import { useState } from 'react';
import { StyleSheet, View } from 'react-native';
import { Text } from '@/components/Text';
import Svg, { Circle, G, Line, Path, Rect } from 'react-native-svg';
import { artColors, colors, size } from '@/lib/theme';
import type { Match } from '@/lib/types';
import { SportBall } from './art';

const W = 320;
const H = 200;

/** Schematic pitch or court that follows the simulated ball. */
export function PitchTracker({ match }: { match: Match }) {
  const [width, setWidth] = useState(0);
  const football = match.sport === 'football';
  const x = 8 + match.ball.x * (W - 16);
  const y = 8 + match.ball.y * (H - 16);
  const line = { stroke: colors.white, strokeOpacity: 0.7, strokeWidth: 1.5, fill: 'none' } as const;
  const labelLeft = match.ball.x > 0.5;
  return (
    <View onLayout={(e) => setWidth(e.nativeEvent.layout.width)} style={styles.wrap}
      accessible accessibilityLabel={`${match[match.ball.side].name}: ${match.ball.action}`}>
      <Svg width={width} height={(width * H) / W} viewBox={`0 0 ${W} ${H}`}>
        <Rect width={W} height={H} fill={football ? artColors.pitch : artColors.court} />
        {football && [0, 2, 4, 6].map((i) => <Rect key={i} x={i * 40} width={40} height={H} fill={colors.white} opacity={0.05} />)}
        <Rect x={8} y={8} width={W - 16} height={H - 16} {...line} />
        <Line x1={W / 2} y1={8} x2={W / 2} y2={H - 8} {...line} />
        <Circle cx={W / 2} cy={H / 2} r={30} {...line} />
        {football ? (
          <G>
            <Rect x={8} y={50} width={46} height={100} {...line} />
            <Rect x={W - 54} y={50} width={46} height={100} {...line} />
            <Rect x={8} y={76} width={17} height={48} {...line} />
            <Rect x={W - 25} y={76} width={17} height={48} {...line} />
          </G>
        ) : (
          <G>
            <Path d="M8 26 C122 26 122 174 8 174" {...line} />
            <Path d={`M${W - 8} 26 C${W - 122} 26 ${W - 122} 174 ${W - 8} 174`} {...line} />
          </G>
        )}
        <Circle cx={x} cy={y} r={16} fill={match[match.ball.side].color} opacity={0.5} />
        <SportBall sport={match.sport} x={x} y={y} r={7} />
      </Svg>
      {width > 0 && (
        <View style={[styles.label, {
          top: Math.max(6, Math.min((y / H) * (width * H / W) - 20, (width * H) / W - 48)),
          ...(labelLeft ? { right: width - (x / W) * width + 20 } : { left: (x / W) * width + 20 }),
        }]}>
          <Text style={styles.team} numberOfLines={1}>{match[match.ball.side].name}</Text>
          <Text style={styles.action}>{match.ball.action}</Text>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  wrap: { overflow: 'hidden', borderRadius: 12 },
  label: { position: 'absolute', backgroundColor: colors.ink, borderRadius: 8, paddingHorizontal: 10, paddingVertical: 5, maxWidth: 150 },
  team: { color: colors.white, fontWeight: '700', fontSize: size.xs },
  action: { color: colors.secondary, fontSize: size.xs, fontWeight: '600' },
});
