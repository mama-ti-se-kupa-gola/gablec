import React, { useEffect, useMemo, useState } from 'react';
import { Animated, Easing, View } from 'react-native';
import Svg, { Circle, Path } from 'react-native-svg';

import { COLORS as c, gradientAt } from '../lib/theme';

// Prsten napretka preuzet iz aplikacije Post: gradijentna linija koja se puni od vrha
// u smjeru kazaljke, s kružićem na kraju. Ovdje pokazuje koliko je dnevnog cilja pojedeno.

const AnimatedPath = Animated.createAnimatedComponent(Path);

type Props = {
  size: number;
  /** 0..1 */
  progress: number;
  colors?: [string, string, string];
  children?: React.ReactNode;
};

const SEGMENTS = 120;

function polar(cx: number, cy: number, r: number, deg: number) {
  const rad = (deg * Math.PI) / 180;
  return { x: cx + r * Math.sin(rad), y: cy - r * Math.cos(rad) };
}

export function Ring({ size, progress, colors, children }: Props) {
  const stops = colors ?? c.gradient;
  const stroke = Math.round(size * 0.085);
  const rub = stroke + 8; // isti razmak od ruba kao u Postu
  const r = (size - rub) / 2 - 2;
  const cx = size / 2;
  const cy = size / 2;
  const circumference = 2 * Math.PI * r;
  const target = Math.max(0, Math.min(1, progress));

  const [anim] = useState(() => new Animated.Value(0));

  useEffect(() => {
    Animated.timing(anim, {
      toValue: target,
      duration: 900,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [target, anim]);

  const segments = useMemo(() => {
    const out: { d: string; color: string }[] = [];
    const step = 360 / SEGMENTS;
    for (let i = 0; i < SEGMENTS; i++) {
      const a0 = i * step;
      const a1 = i === SEGMENTS - 1 ? 360 - 0.01 : a0 + step + 0.9;
      const p0 = polar(cx, cy, r, a0);
      const p1 = polar(cx, cy, r, a1);
      out.push({
        d: `M ${p0.x.toFixed(2)} ${p0.y.toFixed(2)} A ${r} ${r} 0 0 1 ${p1.x.toFixed(2)} ${p1.y.toFixed(2)}`,
        color: gradientAt(stops, i / (SEGMENTS - 1)),
      });
    }
    return out;
  }, [cx, cy, r, stops]);

  // Pokrov: kreće od vrha, ide suprotno od kazaljke i skriva neispunjeni dio prstena
  const coverD = `M ${cx} ${cy - r} A ${r} ${r} 0 1 0 ${cx} ${cy + r} A ${r} ${r} 0 1 0 ${cx} ${cy - r}`;
  const dashOffset = useMemo(
    () => anim.interpolate({ inputRange: [0, 1], outputRange: [0, circumference] }),
    [anim, circumference]
  );
  const rotate = useMemo(() => anim.interpolate({ inputRange: [0, 1], outputRange: ['0deg', '360deg'] }), [anim]);

  const knobD = stroke + 6;
  const headColor = gradientAt(stops, target);

  return (
    <View style={{ width: size, height: size }}>
      <Svg width={size} height={size}>
        <Circle cx={cx} cy={cy} r={r} stroke={c.track} strokeWidth={stroke} fill="none" />
        {segments.map((s, i) => (
          <Path key={i} d={s.d} stroke={s.color} strokeWidth={stroke} fill="none" />
        ))}
        <AnimatedPath
          d={coverD}
          stroke={c.track}
          strokeWidth={stroke + 2}
          fill="none"
          strokeDasharray={`${circumference} ${circumference}`}
          strokeDashoffset={dashOffset}
        />
      </Svg>

      {/* Zaobljeni početak */}
      {target > 0.002 ? (
        <View
          pointerEvents="none"
          style={{
            position: 'absolute',
            left: cx - stroke / 2,
            top: cy - r - stroke / 2,
            width: stroke,
            height: stroke,
            borderRadius: stroke / 2,
            backgroundColor: stops[0],
          }}
        />
      ) : null}

      {/* Kružić koji putuje po prstenu do trenutnog napretka */}
      {target > 0.002 ? (
        <Animated.View
          pointerEvents="none"
          style={{ position: 'absolute', left: 0, top: 0, width: size, height: size, transform: [{ rotate }] }}>
          <View
            style={{
              position: 'absolute',
              left: cx - knobD / 2,
              top: cy - r - knobD / 2,
              width: knobD,
              height: knobD,
              borderRadius: knobD / 2,
              backgroundColor: headColor,
              borderWidth: 3,
              borderColor: '#F5F6FA',
            }}
          />
        </Animated.View>
      ) : null}

      <View
        pointerEvents="box-none"
        style={{
          position: 'absolute',
          left: rub,
          right: rub,
          top: rub,
          bottom: rub,
          alignItems: 'center',
          justifyContent: 'center',
        }}>
        {children}
      </View>
    </View>
  );
}
