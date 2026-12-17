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
  const cfgRef = useRef({
    resolvePeriod,
    comparePeriods,
    stepPeriod,
    distance,
    duration,
  });
  cfgRef.current = {
    resolvePeriod,
    comparePeriods,
    stepPeriod,
    distance,
    duration,
  };

  const [period, setPeriod] = useState<T>(() =>
    resolvePeriod(selectedDate ?? anchorIso),
  );
  const periodRef = useRef(period);
  periodRef.current = period;
  const prevAnchorRef = useRef(anchorIso);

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
      const { distance: dist, duration: dur } = cfgRef.current;
      activeAnimRef.current?.stop();
      slideX.stopAnimation();
      fadeAnim.stopAnimation();
      slideX.setValue(direction * dist);
      fadeAnim.setValue(0.35);

      const anim = Animated.parallel([
        Animated.timing(slideX, {
          toValue: 0,
          duration: dur,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(fadeAnim, {
          toValue: 1,
          duration: dur,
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
    [fadeAnim, slideX],
  );

  useEffect(() => {
    if (!selectedDate) {
      if (prevAnchorRef.current === anchorIso) return;
      prevAnchorRef.current = anchorIso;
      const target = cfgRef.current.resolvePeriod(anchorIso);
      const cmp = cfgRef.current.comparePeriods(target, periodRef.current);
      if (cmp === 0) return;
      periodRef.current = target;
      setPeriod(target);
      triggerTransition(cmp > 0 ? 1 : -1);
      return;
    }

    prevAnchorRef.current = anchorIso;
    const target = cfgRef.current.resolvePeriod(selectedDate);
    const cmp = cfgRef.current.comparePeriods(target, periodRef.current);
    if (cmp === 0) return;
    periodRef.current = target;
    setPeriod(target);
    triggerTransition(cmp > 0 ? 1 : -1);
  }, [selectedDate, anchorIso, triggerTransition]);

  const step = useCallback(
    (delta: -1 | 1) => {
      const next = cfgRef.current.stepPeriod(periodRef.current, delta);
      periodRef.current = next;
      setPeriod(next);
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
