import React, { useEffect, useRef, useState } from 'react';
import { Animated, StyleSheet, Text } from 'react-native';
import { RADII, SPACING } from '../theme/tokens';
import type { ThemeColors } from '../types/task';

interface ExitToastProps {
  visible: boolean;
  offsetAboveUndo?: boolean;
  colors: ThemeColors;
}

export function ExitToast({
  visible,
  offsetAboveUndo = false,
  colors,
}: ExitToastProps) {
  const [rendered, setRendered] = useState(visible);
  const anim = useRef(new Animated.Value(visible ? 1 : 0)).current;
  const offsetY = useRef(new Animated.Value(offsetAboveUndo ? -56 : 0)).current;
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      if (!visible) return;
    }

    let running: Animated.CompositeAnimation;
    if (visible) {
      setRendered(true);
      running = Animated.timing(anim, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      });
      running.start();
    } else {
      running = Animated.timing(anim, {
        toValue: 0,
        duration: 160,
        useNativeDriver: true,
      });
      running.start(({ finished }) => {
        if (finished) setRendered(false);
      });
    }

    return () => {
      running.stop();
      anim.stopAnimation();
    };
  }, [visible, anim]);

  useEffect(() => {
    const running = Animated.timing(offsetY, {
      toValue: offsetAboveUndo ? -56 : 0,
      duration: 180,
      delay: offsetAboveUndo ? 0 : 140,
      useNativeDriver: true,
    });
    running.start();
    return () => {
      running.stop();
      offsetY.stopAnimation();
    };
  }, [offsetAboveUndo, offsetY]);

  if (!rendered) return null;

  const entryTranslateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [12, 0],
  });

  return (
    <Animated.View
      testID="exit-toast"
      pointerEvents="none"
      accessibilityLiveRegion="polite"
      style={[
        styles.toast,
        {
          backgroundColor: colors.ink,
          opacity: anim,
          transform: [{ translateY: Animated.add(entryTranslateY, offsetY) }],
        },
      ]}
    >
      <Text style={[styles.message, { color: colors.canvas }]}>
        Press back again to exit
      </Text>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    bottom: 84,
    alignSelf: 'center',
    borderRadius: RADII.pill,
    paddingHorizontal: SPACING.xl,
    paddingVertical: SPACING.sm + 2,
    zIndex: 31,
  },
  message: {
    fontSize: 13,
    fontWeight: '600',
  },
});
