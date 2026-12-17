import React, { useEffect, useRef } from 'react';
import {
  Animated,
  Easing,
  PanResponder,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { formatShortDate } from '../constants/tasks';
import { RADII, SPACING } from '../theme/tokens';
import type { Task, TaskFilter, ThemeColors } from '../types/task';
import { SpringCheck } from './SpringCheck';

interface TaskItemProps {
  task: Task;
  activeFilter: TaskFilter;
  colors: ThemeColors;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}

const SWIPE_THRESHOLD = 80;
const COMPLETE_FLAG_GREEN = '#16a34a';

export function TaskItem({
  task,
  activeFilter,
  colors,
  onToggle,
  onDelete,
}: TaskItemProps) {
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

    const shouldSlideOutRight = !task.completed && activeFilter === 'active';
    const shouldSlideOutLeft = task.completed && activeFilter === 'done';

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
          onToggle(task.id);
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
    onToggle(task.id);
  };

  const scheduleSwipeFlagReset = () => {
    if (swipeResetTimerRef.current) clearTimeout(swipeResetTimerRef.current);
    swipeResetTimerRef.current = setTimeout(() => {
      didSwipeRef.current = false;
      swipeResetTimerRef.current = null;
    }, 0);
  };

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
        // PanResponder only grants after |dx| > 6 in onMoveShouldSet*, so a swipe has already started
        didSwipeRef.current = true;
      },
      onPanResponderMove: (_, gesture) => {
        if (Math.abs(gesture.dx) > 6) {
          didSwipeRef.current = true;
        }
        const currentTask = latestRef.current.task;
        if (gesture.dx > 0) {
          swipeX.setValue(!currentTask.completed ? gesture.dx : gesture.dx * 0.15);
        } else {
          swipeX.setValue(currentTask.completed ? gesture.dx : gesture.dx * 0.15);
        }
      },
      onPanResponderRelease: (_, gesture) => {
        if (didSwipeRef.current) {
          scheduleSwipeFlagReset();
        }
        const currentTask = latestRef.current.task;
        if (!currentTask.completed && gesture.dx >= SWIPE_THRESHOLD) {
          latestRef.current.commitToggle();
          return;
        }
        if (currentTask.completed && gesture.dx <= -SWIPE_THRESHOLD) {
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

  // Keep latest task & activeFilter accessible inside the single PanResponder instance
  const latestRef = useRef({ task, activeFilter, onToggle, commitToggle });
  latestRef.current = { task, activeFilter, onToggle, commitToggle };

  // Reset swipe/exit state when task completion or activeFilter changes to prevent wedged cards,
  // while preserving the spring-back animation when toggling in the All tab.
  useEffect(() => {
    const filterChanged = prevActiveFilterRef.current !== activeFilter;
    prevActiveFilterRef.current = activeFilter;
    pendingToggleRef.current = false;
    if (pendingToggleTimerRef.current) {
      clearTimeout(pendingToggleTimerRef.current);
      pendingToggleTimerRef.current = null;
    }

    if (filterChanged || activeFilter !== 'all' || isAnimatingOut.current) {
      swipeX.stopAnimation();
      swipeX.setValue(0);
    }
    exitAnim.stopAnimation();
    isAnimatingOut.current = false;
    exitAnim.setValue(1);
  }, [task.completed, activeFilter, swipeX, exitAnim]);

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
        onDelete(task.id);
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

  return (
    <Animated.View
      style={[
        styles.wrapper,
        {
          opacity: Animated.multiply(entrance, exitAnim),
          transform: [{ translateY }],
        },
      ]}
    >
      {/* Green Completed Flag (revealed on swipe right for Active tasks) */}
      {!task.completed && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.flagBackdrop,
            styles.flagLeft,
            {
              backgroundColor: COMPLETE_FLAG_GREEN,
              opacity: greenFlagOpacity,
            },
          ]}
        >
          <Ionicons name="checkmark-circle" size={16} color="#ffffff" />
          <Text style={styles.flagText}>Completed</Text>
        </Animated.View>
      )}

      {/* Red Undone Flag (revealed on swipe left for Completed tasks) */}
      {task.completed && (
        <Animated.View
          pointerEvents="none"
          style={[
            styles.flagBackdrop,
            styles.flagRight,
            {
              backgroundColor: colors.danger,
              opacity: redFlagOpacity,
            },
          ]}
        >
          <Text style={styles.flagText}>Undone</Text>
          <Ionicons name="arrow-undo" size={16} color="#ffffff" />
        </Animated.View>
      )}

      <Animated.View
        testID={`task-card-${task.id}`}
        {...panResponder.current.panHandlers}
        style={[
          styles.card,
          Platform.OS === 'web'
            ? ({ userSelect: 'none', touchAction: 'pan-y' } as object)
            : null,
          {
            backgroundColor: colors.paper,
            borderColor: colors.hairline,
            transform: [{ translateX: swipeX }],
          },
        ]}
      >
        <Pressable
          onPressIn={() => {
            didSwipeRef.current = false;
          }}
          onPress={() => {
            if (didSwipeRef.current) {
              didSwipeRef.current = false;
              return;
            }
            commitToggle();
          }}
          accessibilityRole="checkbox"
          accessibilityState={{ checked: task.completed }}
          accessibilityLabel={`${task.description}, ${task.completed ? 'completed' : 'active'}`}
          style={styles.toggleArea}
        >
          <View style={styles.contentColumn}>
            <SpringCheck
              checked={task.completed}
              label={task.description}
              colors={colors}
            />
            <View style={styles.metaRow}>
              <View style={styles.categoryBadge}>
                <View
                  style={[
                    styles.categoryDot,
                    { backgroundColor: colors.categories[task.category] },
                  ]}
                />
                <Text selectable={false} style={[styles.metaText, { color: colors.midGray }]}>
                  {task.category}
                </Text>
              </View>
              <Text selectable={false} style={[styles.metaDot, { color: colors.midGray }]}>·</Text>
              <Text
                selectable={false}
                style={[
                  styles.metaText,
                  {
                    color:
                      task.priority === 'High' && !task.completed
                        ? colors.ink
                        : colors.midGray,
                    fontWeight: task.priority === 'High' ? '600' : '400',
                  },
                ]}
              >
                {task.priority}
              </Text>
              <Text selectable={false} style={[styles.metaDot, { color: colors.midGray }]}>·</Text>
              <Text selectable={false} style={[styles.metaText, { color: colors.midGray }]}>
                {formatShortDate(task.dueDate)}
              </Text>
            </View>
          </View>
        </Pressable>

        <Pressable
          unstable_pressDelay={0}
          onPressIn={() => {
            isPressingDeleteRef.current = true;
          }}
          onPressOut={() => {
            isPressingDeleteRef.current = false;
          }}
          onPress={handleDeletePress}
          accessibilityRole="button"
          accessibilityLabel={`Delete task: ${task.description}`}
          hitSlop={10}
          style={({ pressed }) => [
            styles.deleteBtn,
            { opacity: pressed ? 0.65 : 1 },
          ]}
        >
          <Ionicons name="trash-outline" size={18} color={colors.danger} />
        </Pressable>
      </Animated.View>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  wrapper: {
    borderRadius: RADII.card,
    overflow: 'hidden',
    position: 'relative',
  },
  flagBackdrop: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
    borderRadius: RADII.card,
    paddingHorizontal: SPACING.xl,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  flagLeft: {
    justifyContent: 'flex-start',
  },
  flagRight: {
    justifyContent: 'flex-end',
  },
  flagText: {
    color: '#ffffff',
    fontSize: 13,
    fontWeight: '700',
  },
  card: {
    borderRadius: RADII.card,
    borderWidth: 1,
    paddingHorizontal: SPACING.lg,
    paddingVertical: SPACING.md + 2,
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  toggleArea: {
    flex: 1,
  },
  contentColumn: {
    gap: 5,
  },
  metaRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
    paddingLeft: 36,
    flexWrap: 'wrap',
  },
  categoryBadge: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  categoryDot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  metaText: {
    fontSize: 12,
  },
  metaDot: {
    fontSize: 12,
  },
  deleteBtn: {
    width: 36,
    height: 36,
    borderRadius: RADII.interactive,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
