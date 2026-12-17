import React from 'react';
import {
  Animated,
  Platform,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { formatShortDate } from '../constants/tasks';
import { useTaskCardGesture } from '../hooks/useTaskCardGesture';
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

const COMPLETE_FLAG_GREEN = '#16a34a';

export function TaskItem({
  task,
  activeFilter,
  colors,
  onToggle,
  onDelete,
}: TaskItemProps) {
  const {
    panHandlers,
    wrapperAnimatedStyle,
    cardTransformStyle,
    greenFlagOpacity,
    redFlagOpacity,
    togglePressHandlers,
    deletePressHandlers,
  } = useTaskCardGesture({
    id: task.id,
    completed: task.completed,
    activeFilter,
    onToggle,
    onDelete,
  });

  return (
    <Animated.View style={[styles.wrapper, wrapperAnimatedStyle]}>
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
        {...panHandlers}
        style={[
          styles.card,
          Platform.OS === 'web'
            ? ({ userSelect: 'none', touchAction: 'pan-y' } as object)
            : null,
          {
            backgroundColor: colors.paper,
            borderColor: colors.hairline,
          },
          cardTransformStyle,
        ]}
      >
        <Pressable
          {...togglePressHandlers}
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
          {...deletePressHandlers}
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
