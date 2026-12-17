import React, { useEffect, useRef, useState } from 'react';
import { Animated, Easing, StyleSheet } from 'react-native';

interface AnimatedCollapsibleProps {
  expanded: boolean;
  maxHeight?: number;
  duration?: number;
  children: React.ReactNode;
}

/**
 * Smoothly animates height, opacity, and vertical slide when expanding or collapsing
 * drawers across iOS, Android, and Expo Web.
 */
export function AnimatedCollapsible({
  expanded,
  maxHeight = 240,
  duration = 220,
  children,
}: AnimatedCollapsibleProps) {
  const [rendered, setRendered] = useState(expanded);
  const progress = useRef(new Animated.Value(expanded ? 1 : 0)).current;
  const activeAnimRef = useRef<Animated.CompositeAnimation | null>(null);
  const isFirstRender = useRef(true);

  useEffect(() => {
    if (isFirstRender.current) {
      isFirstRender.current = false;
      return;
    }

    activeAnimRef.current?.stop();

    if (expanded) {
      setRendered(true);
      const anim = Animated.timing(progress, {
        toValue: 1,
        duration,
        easing: Easing.out(Easing.cubic),
        useNativeDriver: false,
      });
      activeAnimRef.current = anim;
      anim.start(({ finished }) => {
        if (finished && activeAnimRef.current === anim) {
          activeAnimRef.current = null;
        }
      });
      return;
    }

    const anim = Animated.timing(progress, {
      toValue: 0,
      duration: Math.round(duration * 0.85),
      easing: Easing.out(Easing.cubic),
      useNativeDriver: false,
    });
    activeAnimRef.current = anim;
    anim.start(({ finished }) => {
      if (finished && activeAnimRef.current === anim) {
        activeAnimRef.current = null;
        setRendered(false);
      }
    });
  }, [expanded, duration, progress]);

  useEffect(() => {
    return () => {
      activeAnimRef.current?.stop();
      progress.stopAnimation();
    };
  }, [progress]);

  if (!rendered) return null;

  const animatedMaxHeight = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [0, maxHeight],
  });

  const translateY = progress.interpolate({
    inputRange: [0, 1],
    outputRange: [-6, 0],
  });

  return (
    <Animated.View
      style={[
        styles.container,
        {
          maxHeight: animatedMaxHeight,
          opacity: progress,
          transform: [{ translateY }],
        },
      ]}
    >
      {children}
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  container: {
    overflow: 'hidden',
  },
});
