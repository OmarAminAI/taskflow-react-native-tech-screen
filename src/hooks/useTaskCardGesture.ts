import { useEffect, useRef } from 'react';
import { Animated, Easing, PanResponder } from 'react-native';
import type { TaskFilter } from '../types/task';

export const SWIPE_THRESHOLD = 80;

export interface TaskCardGestureOptions {
  id: string;
  completed: boolean;
  activeFilter: TaskFilter;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}

/**
 * Deep module encapsulating Task row PanResponder swipe capture, Web click suppression,
 * delete-button drift protection, double-tap locking, and slide-out/spring-back animations.
 */
export function useTaskCardGesture({
  id,
  completed,
  activeFilter,
  onToggle,
  onDelete,
}: TaskCardGestureOptions) {
  const entrance = useRef(new Animated.Value(0)).current;
  const exitAnim = useRef(new Animated.Value(1)).current;
  const swipeX = useRef(new Animated.Value(0)).current;
  const isAnimatingOut = useRef(false);
  const pendingToggleRef = useRef(false);
  const pendingToggleTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const isPressingDeleteRef = useRef(false);
  const prevActiveFilterRef = useRef(activeFilter);
  const didSwipeRef = useRef(false);
  const swipeResetTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => {
    Animated.timing(entrance, {
      toValue: 1,
      duration: 200,
      easing: Easing.out(Easing.cubic),
      useNativeDriver: true,
    }).start();

    return () => {
      if (swipeResetTimerRef.current) clearTimeout(swipeResetTimerRef.current);
      if (pendingToggleTimerRef.current) clearTimeout(pendingToggleTimerRef.current);
      entrance.stopAnimation();
      exitAnim.stopAnimation();
      swipeX.stopAnimation();
    };
  }, [entrance, exitAnim, swipeX]);

  const commitToggle = () => {
    if (isAnimatingOut.current || pendingToggleRef.current) return;

    const shouldSlideOutRight = !completed && activeFilter === 'active';
    const shouldSlideOutLeft = completed && activeFilter === 'done';

    if (shouldSlideOutRight || shouldSlideOutLeft) {
      isAnimatingOut.current = true;
      Animated.parallel([
        Animated.timing(swipeX, {
          toValue: shouldSlideOutRight ? 360 : -360,
          duration: 240,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
        Animated.timing(exitAnim, {
          toValue: 0,
          duration: 240,
          easing: Easing.out(Easing.cubic),
          useNativeDriver: true,
        }),
      ]).start(({ finished }) => {
        if (finished) {
          onToggle(id);
        }
      });
      return;
    }

    pendingToggleRef.current = true;
    if (pendingToggleTimerRef.current) clearTimeout(pendingToggleTimerRef.current);
    pendingToggleTimerRef.current = setTimeout(() => {
      pendingToggleRef.current = false;
      pendingToggleTimerRef.current = null;
    }, 120);
    Animated.spring(swipeX, {
      toValue: 0,
      friction: 7,
      tension: 110,
      useNativeDriver: true,
    }).start();
    onToggle(id);
  };

  const scheduleSwipeFlagReset = () => {
    if (swipeResetTimerRef.current) clearTimeout(swipeResetTimerRef.current);
    swipeResetTimerRef.current = setTimeout(() => {
      didSwipeRef.current = false;
      swipeResetTimerRef.current = null;
    }, 0);
  };

  const latestRef = useRef({ id, completed, activeFilter, onToggle, onDelete, commitToggle });
  latestRef.current = { id, completed, activeFilter, onToggle, onDelete, commitToggle };

  const panResponder = useRef(
    PanResponder.create({
      onMoveShouldSetPanResponderCapture: (_, gesture) =>
        !isAnimatingOut.current &&
        !isPressingDeleteRef.current &&
        Math.abs(gesture.dx) > 6 &&
        Math.abs(gesture.dx) > Math.abs(gesture.dy),
      onMoveShouldSetPanResponder: (_, gesture) =>
        !isAnimatingOut.current &&
        !isPressingDeleteRef.current &&
        Math.abs(gesture.dx) > 6 &&
        Math.abs(gesture.dx) > Math.abs(gesture.dy),
      onPanResponderTerminationRequest: () => false,
      onPanResponderGrant: () => {
        if (swipeResetTimerRef.current) clearTimeout(swipeResetTimerRef.current);
        didSwipeRef.current = true;
      },
      onPanResponderMove: (_, gesture) => {
        if (Math.abs(gesture.dx) > 6) {
          didSwipeRef.current = true;
        }
        const isCompleted = latestRef.current.completed;
        if (gesture.dx > 0) {
          swipeX.setValue(!isCompleted ? gesture.dx : gesture.dx * 0.15);
        } else {
          swipeX.setValue(isCompleted ? gesture.dx : gesture.dx * 0.15);
        }
      },
      onPanResponderRelease: (_, gesture) => {
        if (didSwipeRef.current) {
          scheduleSwipeFlagReset();
        }
        const isCompleted = latestRef.current.completed;
        if (!isCompleted && gesture.dx >= SWIPE_THRESHOLD) {
          latestRef.current.commitToggle();
          return;
        }
        if (isCompleted && gesture.dx <= -SWIPE_THRESHOLD) {
          latestRef.current.commitToggle();
          return;
        }
        Animated.spring(swipeX, {
          toValue: 0,
          friction: 7,
          tension: 110,
          useNativeDriver: true,
        }).start();
      },
      onPanResponderTerminate: () => {
        if (didSwipeRef.current) {
          scheduleSwipeFlagReset();
        }
        Animated.spring(swipeX, {
          toValue: 0,
          friction: 7,
          tension: 110,
          useNativeDriver: true,
        }).start();
      },
    }),
  );

  // Reset swipe/exit state when completion or activeFilter changes,
  // while preserving the spring-back animation when toggling in the All tab.
  useEffect(() => {
    const filterChanged = prevActiveFilterRef.current !== activeFilter;
    prevActiveFilterRef.current = activeFilter;
    if (filterChanged) {
      pendingToggleRef.current = false;
      if (pendingToggleTimerRef.current) {
        clearTimeout(pendingToggleTimerRef.current);
        pendingToggleTimerRef.current = null;
      }
    }

    if (filterChanged || activeFilter !== 'all' || isAnimatingOut.current) {
      swipeX.stopAnimation();
      swipeX.setValue(0);
    }
    exitAnim.stopAnimation();
    isAnimatingOut.current = false;
    exitAnim.setValue(1);
  }, [completed, activeFilter, swipeX, exitAnim]);

  const handleDeletePress = () => {
    isPressingDeleteRef.current = false;
    if (isAnimatingOut.current) return;
    isAnimatingOut.current = true;
    Animated.parallel([
      Animated.timing(swipeX, {
        toValue: 24,
        duration: 180,
        useNativeDriver: true,
      }),
      Animated.timing(exitAnim, {
        toValue: 0,
        duration: 180,
        useNativeDriver: true,
      }),
    ]).start(({ finished }) => {
      if (finished) {
        latestRef.current.onDelete(latestRef.current.id);
      }
    });
  };

  const translateY = entrance.interpolate({
    inputRange: [0, 1],
    outputRange: [-8, 0],
  });

  const greenFlagOpacity = swipeX.interpolate({
    inputRange: [0, 24, SWIPE_THRESHOLD],
    outputRange: [0, 0.7, 1],
    extrapolate: 'clamp',
  });

  const redFlagOpacity = swipeX.interpolate({
    inputRange: [-SWIPE_THRESHOLD, -24, 0],
    outputRange: [1, 0.7, 0],
    extrapolate: 'clamp',
  });

  return {
    panHandlers: panResponder.current.panHandlers,
    wrapperAnimatedStyle: {
      opacity: Animated.multiply(entrance, exitAnim),
      transform: [{ translateY }],
    },
    cardTransformStyle: {
      transform: [{ translateX: swipeX }],
    },
    greenFlagOpacity,
    redFlagOpacity,
    togglePressHandlers: {
      onPressIn: () => {
        didSwipeRef.current = false;
      },
      onPress: () => {
        if (didSwipeRef.current) {
          didSwipeRef.current = false;
          return;
        }
        commitToggle();
      },
    },
    deletePressHandlers: {
      onPressIn: () => {
        isPressingDeleteRef.current = true;
      },
      onPressOut: () => {
        isPressingDeleteRef.current = false;
      },
      onPress: handleDeletePress,
    },
  };
}
