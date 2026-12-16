import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text } from 'react-native';
import { RADII, SPACING } from '../theme/tokens';
import type { ThemeColors } from '../types/task';

interface UndoToastProps {
  visible: boolean;
  colors: ThemeColors;
  onUndo: () => void;
}

export function UndoToast({ visible, colors, onUndo }: UndoToastProps) {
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
      accessibilityLiveRegion="polite"
      style={[
        styles.toast,
        {
          backgroundColor: colors.accent,
          opacity: anim,
          transform: [{ translateY }],
        },
      ]}
    >
      <Text style={[styles.message, { color: colors.accentFg }]}>
        Task deleted
      </Text>
      <Pressable
        onPress={onUndo}
        accessibilityRole="button"
        accessibilityLabel="Undo delete"
        hitSlop={10}
      >
        <Text style={[styles.undoText, { color: colors.accentFg }]}>Undo</Text>
      </Pressable>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  toast: {
    position: 'absolute',
    left: SPACING.xl,
    right: SPACING.xl,
    bottom: 84,
    borderRadius: RADII.interactive,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    zIndex: 30,
  },
  message: {
    fontSize: 14,
    fontWeight: '500',
  },
  undoText: {
    fontSize: 14,
    fontWeight: '700',
    textDecorationLine: 'underline',
  },
});
