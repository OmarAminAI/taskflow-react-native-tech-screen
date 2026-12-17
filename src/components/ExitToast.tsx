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

  useEffect(() => {
    if (visible) {
      setRendered(true);
      Animated.timing(anim, {
        toValue: 1,
        duration: 180,
        useNativeDriver: true,
      }).start();
      return;
    }

    Animated.timing(anim, {
      toValue: 0,
      duration: 160,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) setRendered(false);
    });
  }, [visible, anim]);

  if (!rendered) return null;

  const translateY = anim.interpolate({
    inputRange: [0, 1],
    outputRange: [12, 0],
  });

  return (
    <Animated.View
      pointerEvents="none"
      accessibilityLiveRegion="polite"
      style={[
        styles.toast,
        {
          bottom: offsetAboveUndo ? 140 : 84,
          backgroundColor: colors.ink,
          opacity: anim,
          transform: [{ translateY }],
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
