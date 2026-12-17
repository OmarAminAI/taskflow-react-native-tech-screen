import { useCallback, useEffect, useRef, useState } from 'react';
import { Animated, Easing } from 'react-native';

export interface SyncedPeriodOptions<T> {
  anchorIso: string;
  selectedDate: string | null;
  resolvePeriod: (iso: string) => T;
  comparePeriods: (next: T, current: T) => number;
  stepPeriod: (current: T, delta: -1 | 1) => T;
  distance?: number;
  duration?: number;
}

/**
 * Deep module owning period state, bidirectional `selectedDate` synchronization,
 * directional comparison, and smooth slide-fade transitions.
 */
export function useSyncedPeriod<T>({
  anchorIso,
  selectedDate,
  resolvePeriod,
  comparePeriods,
  stepPeriod,
  distance = 18,
  duration = 240,
}: SyncedPeriodOptions<T>) {
  const fnsRef = useRef({ resolvePeriod, comparePeriods, stepPeriod });
  fnsRef.current = { resolvePeriod, comparePeriods, stepPeriod };

  const [period, setPeriod] = useState<T>(() =>
    resolvePeriod(selectedDate ?? anchorIso),
  );
  const periodRef = useRef(period);
  periodRef.current = period;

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

  useEffect(() => {
    if (!selectedDate) return;
    const { resolvePeriod: resolve, comparePeriods: compare } = fnsRef.current;
    const target = resolve(selectedDate);
    const cmp = compare(target, periodRef.current);
    if (cmp === 0) return;
    periodRef.current = target;
    setPeriod(target);
    triggerTransition(cmp > 0 ? 1 : -1);
  }, [selectedDate, triggerTransition]);

  const step = useCallback(
    (delta: -1 | 1) => {
      setPeriod((prev) => {
        const next = fnsRef.current.stepPeriod(prev, delta);
        periodRef.current = next;
        return next;
      });
      triggerTransition(delta);
    },
    [triggerTransition],
  );

  const animatedStyle = {
    opacity: fadeAnim,
    transform: [{ translateX: slideX }],
  };

  return { period, step, animatedStyle };
}
