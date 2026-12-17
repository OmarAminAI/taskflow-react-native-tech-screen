import { useCallback, useEffect, useRef } from 'react';
import { Animated, Easing } from 'react-native';

/**
 * Provides a smooth directional horizontal slide + fade transition
 * with active-animation cancellation and unmount cleanup.
 */
export function useDirectionalSlideFade(distance = 18, duration = 240) {
  const slideX = useRef(new Animated.Value(0)).current;
  const fadeAnim = useRef(new Animated.Value(1)).current;
  const activeAnimRef = useRef<Animated.CompositeAnimation | null>(null);

  useEffect(() => {
    return () => {
      activeAnimRef.current?.stop();
      slideX.stopAnimation();
      fadeAnim.stopAnimation();
    };
  }, [slideX, fadeAnim]);

  const triggerTransition = useCallback(
    (direction: -1 | 1) => {
      activeAnimRef.current?.stop();
      slideX.stopAnimation();
      fadeAnim.stopAnimation();
      slideX.setValue(direction * distance);
      fadeAnim.setValue(0.35);

      const anim = Animated.parallel([
        Animated.timing(slideX, {
          toValue: 0,
          duration,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]);

      activeAnimRef.current = anim;
      anim.start(({ finished }) => {
        if (finished && activeAnimRef.current === anim) {
          activeAnimRef.current = null;
        }
      });
    },
    [distance, duration, fadeAnim, slideX],
  );

  const animatedStyle = {
    opacity: fadeAnim,
    transform: [{ translateX: slideX }],
  };

  return { animatedStyle, triggerTransition };
}
