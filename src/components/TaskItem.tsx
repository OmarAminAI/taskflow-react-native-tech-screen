import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { formatShortDate } from '../constants/tasks';
import { RADII, SPACING } from '../theme/tokens';
import type { Task, ThemeColors } from '../types/task';
import { SpringCheck } from './SpringCheck';

interface TaskItemProps {
  task: Task;
  colors: ThemeColors;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}

export function TaskItem({ task, colors, onToggle, onDelete }: TaskItemProps) {
  const entrance = useRef(new Animated.Value(0)).current;
  const exitAnim = useRef(new Animated.Value(1)).current;

  useEffect(() => {
    Animated.timing(entrance, {
      toValue: 1,
      duration: 200,
      useNativeDriver: true,
    }).start();
  }, [entrance]);

  const handleDeletePress = () => {
    Animated.timing(exitAnim, {
      toValue: 0,
      duration: 180,
      useNativeDriver: true,
    }).start(({ finished }) => {
      if (finished) {
        onDelete(task.id);
      }
    });
  };

  const translateY = entrance.interpolate({
    inputRange: [0, 1],
    outputRange: [-8, 0],
  });

  const translateX = exitAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [24, 0],
  });

  return (
    <Animated.View
      style={[
        styles.card,
        {
          backgroundColor: colors.paper,
          borderColor: colors.hairline,
          opacity: Animated.multiply(entrance, exitAnim),
          transform: [{ translateY }, { translateX }],
        },
      ]}
    >
      <Pressable
        onPress={() => onToggle(task.id)}
        accessibilityRole="checkbox"
        accessibilityState={{ checked: task.completed }}
        accessibilityLabel={`${task.description}, ${task.completed ? 'completed' : 'active'}`}
        style={styles.toggleArea}
      >
        <View style={styles.contentColumn}>
          <SpringCheck checked={task.completed} label={task.description} colors={colors} />
          <View style={styles.metaRow}>
            <View style={styles.categoryBadge}>
              <View
                style={[
                  styles.categoryDot,
                  { backgroundColor: colors.categories[task.category] },
                ]}
              />
              <Text style={[styles.metaText, { color: colors.midGray }]}>
                {task.category}
              </Text>
            </View>
            <Text style={[styles.metaDot, { color: colors.midGray }]}>·</Text>
            <Text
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
            <Text style={[styles.metaDot, { color: colors.midGray }]}>·</Text>
            <Text style={[styles.metaText, { color: colors.midGray }]}>
              {formatShortDate(task.dueDate)}
            </Text>
          </View>
        </View>
      </Pressable>

      <Pressable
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
  );
}

const styles = StyleSheet.create({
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
