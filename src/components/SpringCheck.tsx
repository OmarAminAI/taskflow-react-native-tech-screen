import React, { useEffect, useRef } from 'react';
import { Animated, Easing, StyleSheet, View } from 'react-native';
import Svg, { Polyline } from 'react-native-svg';
import { RADII } from '../theme/tokens';
import type { ThemeColors } from '../types/task';

interface SpringCheckProps {
  checked: boolean;
  label: string;
  colors: ThemeColors;
}

const AnimatedPolyline = Animated.createAnimatedComponent(Polyline);
const TICK_LENGTH = 26;

/**
 * Spring-animated checkbox + left-to-right strikethrough label.
 * Uses native Animated spring for box swell, fill scale, SVG tick draw-in, and rule wipe.
 */
export function SpringCheck({ checked, label, colors }: SpringCheckProps) {
  const progress = useRef(new Animated.Value(checked ? 1 : 0)).current;
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }
    progress.stopAnimation();
    if (checked) {
      Animated.spring(progress, {
        toValue: 1,
        friction: 6,
        tension: 120,
        useNativeDriver: false,
      }).start();
      return;
    }

    Animated.timing(progress, {
      toValue: 0,
      duration: 380,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    }).start();
  }, [checked, progress]);

  useEffect(() => {
    return () => {
      progress.stopAnimation();
    };
  }, [progress]);

  const boxScale = progress.interpolate({
    inputRange: [0, 0.5, 1],
    outputRange: [1, 1.09, 1],
    extrapolate: 'clamp',
  });

  const fillScale = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, 1],
    extrapolate: 'clamp',
  });

  const tickOffset = progress.interpolate({
    inputRange: [0.2, 1],
    outputRange: [TICK_LENGTH, 0],
    extrapolate: 'clamp',
  });

  const textOpacity = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [1, 0.55],
    extrapolate: 'clamp',
  });

  const ruleWidth = progress.interpolate({
    inputRange: [0.15, 0.9],
    outputRange: ['0%', '100%'],
    extrapolate: 'clamp',
  });

  return (
    <View style={styles.row}>
      <Animated.View style={[styles.box, { transform: [{ scale: boxScale }] }]}>
        <View style={[styles.ring, { borderColor: colors.midGray }]} />
        <Animated.View
          style={[
            styles.fill,
            {
              backgroundColor: colors.accent,
              transform: [{ scale: fillScale }],
            },
          ]}
        />
        <Svg width={15} height={15} viewBox="0 0 24 24" style={styles.tickSvg}>
          <AnimatedPolyline
            points="20 6 9 17 4 12"
            fill="none"
            stroke={colors.accentFg}
            strokeWidth={2.6}
            strokeLinecap="round"
            strokeLinejoin="round"
            strokeDasharray={TICK_LENGTH}
            strokeDashoffset={tickOffset}
          />
        </Svg>
      </Animated.View>

      <View style={styles.labelWrap}>
        <Animated.Text
          selectable={false}
          style={[
            styles.labelText,
            {
              color: colors.ink,
              opacity: textOpacity,
            },
          ]}
        >
          {label}
        </Animated.Text>
        <Animated.View
          pointerEvents="none"
          style={[
            styles.strikeRule,
            {
              width: ruleWidth,
              backgroundColor: colors.midGray,
            },
          ]}
        />
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  row: {
    flexDirection: 'row',
    alignItems: 'flex-start',
    gap: 12,
    flex: 1,
  },
  box: {
    width: 24,
    height: 24,
    borderRadius: RADII.checkbox,
    marginTop: 1,
    alignItems: 'center',
    justifyContent: 'center',
    overflow: 'hidden',
  },
  ring: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: RADII.checkbox,
    borderWidth: 1.5,
    opacity: 0.45,
  },
  fill: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: RADII.checkbox,
  },
  tickSvg: {
    position: 'relative',
  },
  labelWrap: {
    flex: 1,
    position: 'relative',
    justifyContent: 'center',
  },
  labelText: {
    fontSize: 15,
    lineHeight: 22,
    letterSpacing: -0.1,
  },
  strikeRule: {
    position: 'absolute',
    left: 0,
    top: 11,
    height: 1.5,
    borderRadius: 1,
    opacity: 0.7,
  },
});
