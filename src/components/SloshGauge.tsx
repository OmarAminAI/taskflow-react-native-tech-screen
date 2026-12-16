import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, Text, View } from 'react-native';
import Svg, { Path } from 'react-native-svg';
import { RADII, SPACING } from '../theme/tokens';
import type { ThemeColors } from '../types/task';

interface SloshGaugeProps {
  completedToday: number;
  totalToday: number;
  todayLabel: string;
  colors: ThemeColors;
}

const BOTTLE_HEIGHT = 96;
const BOTTLE_WIDTH = 76;

/**
 * Animated liquid tank meter tracking Today's task completion percentage.
 * Adapted for React Native using Animated + react-native-svg wave crest.
 */
export function SloshGauge({
  completedToday,
  totalToday,
  todayLabel,
  colors,
}: SloshGaugeProps) {
  const pct = totalToday === 0 ? 0 : Math.round((completedToday / totalToday) * 100);
  const fillAnim = useRef(new Animated.Value(pct)).current;
  const waveAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(fillAnim, {
      toValue: pct,
      damping: 14,
      stiffness: 110,
      useNativeDriver: false,
    }).start();
  }, [pct, fillAnim]);

  useEffect(() => {
    const loop = Animated.loop(
      Animated.timing(waveAnim, {
        toValue: 1,
        duration: 2800,
        easing: Easing.linear,
        useNativeDriver: true,
      }),
    );
    loop.start();
    return () => loop.stop();
  }, [waveAnim]);

  const fillHeight = fillAnim.interpolate({
    inputRange: [0, 100],
    outputRange: [0, BOTTLE_HEIGHT],
    extrapolate: 'clamp',
  });

  const waveTranslateX = waveAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, -BOTTLE_WIDTH],
  });

  const readoutColor = pct >= 35 ? colors.accentFg : colors.ink;

  return (
    <View
      accessible
      accessibilityRole="progressbar"
      accessibilityLabel={`Today's progress: ${pct}% (${completedToday} of ${totalToday} tasks done)`}
      accessibilityValue={{ min: 0, max: 100, now: pct }}
      style={[
        styles.card,
        {
          backgroundColor: colors.paper,
          borderColor: colors.hairline,
        },
      ]}
    >
      <View
        style={[
          styles.bottle,
          {
            backgroundColor: colors.surfaceAlt,
            borderColor: colors.hairline,
          },
        ]}
      >
        <Animated.View
          style={[
            styles.liquidWrap,
            {
              height: fillHeight,
              backgroundColor: colors.accent,
            },
          ]}
        >
          {pct > 0 && pct < 100 && (
            <Animated.View
              style={[
                styles.waveContainer,
                { transform: [{ translateX: waveTranslateX }] },
              ]}
            >
              <Svg width={BOTTLE_WIDTH * 2} height={10} viewBox="0 0 200 12">
                <Path
                  d="M0 6 Q 25 0 50 6 T 100 6 T 150 6 T 200 6 V 12 H 0 Z"
                  fill={colors.accent}
                />
              </Svg>
            </Animated.View>
          )}
        </Animated.View>

        {/* Scale ticks */}
        <View pointerEvents="none" style={styles.ticksCol}>
          {[true, false, true, false, true].map((major, idx) => (
            <View
              key={idx}
              style={[
                styles.tick,
                {
                  width: major ? 10 : 6,
                  height: major ? 1.5 : 1,
                  backgroundColor: colors.ink,
                },
              ]}
            />
          ))}
        </View>

        <Text style={[styles.pctText, { color: readoutColor }]}>{pct}%</Text>
      </View>

      <View style={styles.copyCol}>
        <Text style={[styles.eyebrow, { color: colors.accent }]}>TODAY</Text>
        <Text style={[styles.headline, { color: colors.ink }]}>
          {completedToday} of {totalToday} {totalToday === 1 ? 'task' : 'tasks'} done
        </Text>
        <Text style={[styles.subtext, { color: colors.midGray }]}>
          {todayLabel} · Tap a task below to fill the bottle
        </Text>
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: RADII.card,
    borderWidth: 1,
    padding: SPACING.md + 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md + 2,
  },
  bottle: {
    width: BOTTLE_WIDTH,
    height: BOTTLE_HEIGHT,
    borderRadius: RADII.interactive,
    borderWidth: 1,
    overflow: 'hidden',
    justifyContent: 'flex-end',
    position: 'relative',
  },
  liquidWrap: {
    width: '100%',
    position: 'relative',
  },
  waveContainer: {
    position: 'absolute',
    top: -8,
    left: 0,
    width: BOTTLE_WIDTH * 2,
    height: 10,
  },
  ticksCol: {
    position: 'absolute',
    right: 6,
    top: 10,
    bottom: 10,
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    opacity: 0.45,
  },
  tick: {
    borderRadius: 1,
  },
  pctText: {
    position: 'absolute',
    left: 10,
    bottom: 8,
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: -0.4,
    fontVariant: ['tabular-nums'],
  },
  copyCol: {
    flex: 1,
    gap: 3,
  },
  eyebrow: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.6,
  },
  headline: {
    fontSize: 16,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  subtext: {
    fontSize: 12,
    lineHeight: 17,
  },
});
