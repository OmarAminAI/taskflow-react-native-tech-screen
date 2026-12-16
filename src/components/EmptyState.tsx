import React from 'react';
import { StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { RADII, SPACING } from '../theme/tokens';
import type { TaskFilter, ThemeColors } from '../types/task';

interface EmptyStateProps {
  filter: TaskFilter;
  hasSubFilter: boolean;
  colors: ThemeColors;
}

const EMPTY_COPY: Record<TaskFilter, { title: string; subtitle: string }> = {
  all: {
    title: 'No tasks yet',
    subtitle: 'Add a brief task above to get started.',
  },
  active: {
    title: 'All caught up',
    subtitle: 'No active tasks remaining.',
  },
  done: {
    title: 'Nothing completed yet',
    subtitle: 'Tap a task to mark it as done.',
  },
};

export function EmptyState({ filter, hasSubFilter, colors }: EmptyStateProps) {
  const copy = hasSubFilter
    ? {
        title: 'No matching tasks',
        subtitle: 'Clear the active filter or add a new task.',
      }
    : EMPTY_COPY[filter];

  return (
    <View
      style={[
        styles.card,
        {
          backgroundColor: colors.paper,
          borderColor: colors.hairline,
        },
      ]}
    >
      <Ionicons
        name="checkmark-done-circle-outline"
        size={28}
        color={colors.midGray}
      />
      <Text style={[styles.title, { color: colors.ink }]}>{copy.title}</Text>
      <Text style={[styles.subtitle, { color: colors.midGray }]}>
        {copy.subtitle}
      </Text>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: RADII.card,
    borderWidth: 1,
    padding: SPACING.xxl + 4,
    alignItems: 'center',
    gap: 6,
  },
  title: {
    fontSize: 18,
    fontWeight: '600',
    letterSpacing: -0.3,
    marginTop: 4,
  },
  subtitle: {
    fontSize: 14,
    textAlign: 'center',
  },
});
