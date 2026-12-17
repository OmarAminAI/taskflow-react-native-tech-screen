import React, { useMemo } from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { formatShortDate, indexTasksByDate } from '../constants/tasks';
import { RADII, SPACING } from '../theme/tokens';
import type {
  Task,
  TaskCategory,
  TaskFilter,
  TaskPriority,
  ThemeColors,
} from '../types/task';
import { CalendarGrid } from './CalendarGrid';
import { ContextMeter } from './ContextMeter';
import { WeeklySparklineChart } from './WeeklySparklineChart';

interface DashboardViewProps {
  tasks: Task[];
  todayIso: string;
  selectedDate: string | null;
  colors: ThemeColors;
  onToggleDate: (iso: string) => void;
  onClearDate: () => void;
  onDrillToTasks: (
    filter: TaskFilter,
    priority: TaskPriority | null,
    category: TaskCategory | null,
    date: string | null,
  ) => void;
}

export function DashboardView({
  tasks,
  todayIso,
  selectedDate,
  colors,
  onToggleDate,
  onClearDate,
  onDrillToTasks,
}: DashboardViewProps) {
  const dailyIndex = useMemo(() => indexTasksByDate(tasks), [tasks]);
  const scopedTasks = selectedDate
    ? dailyIndex.get(selectedDate)?.tasks ?? []
    : tasks;

  const total = scopedTasks.length;
  const done = scopedTasks.filter((t) => t.completed).length;
  const active = total - done;
  const highActive = scopedTasks.filter(
    (t) => !t.completed && t.priority === 'High',
  ).length;

  const kpis: readonly {
    label: string;
    value: number;
    onPress: () => void;
  }[] = [
    {
      label: selectedDate ? 'Day Total' : 'Total Tasks',
      value: total,
      onPress: () => onDrillToTasks('all', null, null, selectedDate),
    },
    {
      label: selectedDate ? 'Day Active' : 'Active',
      value: active,
      onPress: () => onDrillToTasks('active', null, null, selectedDate),
    },
    {
      label: selectedDate ? 'Day Done' : 'Done',
      value: done,
      onPress: () => onDrillToTasks('done', null, null, selectedDate),
    },
    {
      label: 'High Priority',
      value: highActive,
      onPress: () => onDrillToTasks('active', 'High', null, selectedDate),
    },
  ];

  return (
    <View style={styles.container}>
      {selectedDate && (
        <View
          style={[
            styles.scopeBanner,
            {
              backgroundColor: colors.paper,
              borderColor: colors.accent,
            },
          ]}
        >
          <Text style={[styles.scopeText, { color: colors.ink }]}>
            Viewing: {selectedDate}
          </Text>
          <Pressable
            onPress={onClearDate}
            accessibilityRole="button"
            accessibilityLabel="Show all days"
            hitSlop={8}
          >
            <Text style={[styles.clearText, { color: colors.accent }]}>
              Show All Days ×
            </Text>
          </Pressable>
        </View>
      )}

      <ContextMeter
        tasks={scopedTasks}
        scopeLabel={selectedDate ? formatShortDate(selectedDate) : undefined}
        colors={colors}
        onFilterCategory={(cat) => onDrillToTasks('all', null, cat, selectedDate)}
      />

      <View style={styles.kpiGrid}>
        {kpis.map((kpi) => (
          <Pressable
            key={kpi.label}
            onPress={kpi.onPress}
            accessibilityRole="button"
            accessibilityLabel={`${kpi.label}: ${kpi.value}`}
            style={({ pressed }) => [
              styles.kpiCard,
              {
                backgroundColor: colors.paper,
                borderColor: colors.hairline,
                opacity: pressed ? 0.8 : 1,
              },
            ]}
          >
            <Text style={[styles.kpiLabel, { color: colors.midGray }]}>
              {kpi.label}
            </Text>
            <Text style={[styles.kpiValue, { color: colors.ink }]}>
              {kpi.value}
            </Text>
          </Pressable>
        ))}
      </View>

      <WeeklySparklineChart
        dailyIndex={dailyIndex}
        todayIso={todayIso}
        selectedDate={selectedDate}
        colors={colors}
        onSelectDate={onToggleDate}
      />

      <CalendarGrid
        dailyIndex={dailyIndex}
        todayIso={todayIso}
        selectedDate={selectedDate}
        colors={colors}
        onSelectDate={onToggleDate}
        onOpenDayInTasks={(iso) => onDrillToTasks('all', null, null, iso)}
      />
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: SPACING.md,
  },
  scopeBanner: {
    borderRadius: RADII.interactive,
    borderWidth: 1.5,
    paddingHorizontal: SPACING.md + 2,
    paddingVertical: SPACING.sm + 2,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  scopeText: {
    fontSize: 13,
    fontWeight: '600',
  },
  clearText: {
    fontSize: 12,
    fontWeight: '700',
  },
  kpiGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm + 2,
  },
  kpiCard: {
    width: '48.2%',
    borderRadius: RADII.interactive + 2,
    borderWidth: 1,
    padding: SPACING.md + 2,
    gap: 4,
  },
  kpiLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.4,
    textTransform: 'uppercase',
  },
  kpiValue: {
    fontSize: 26,
    fontWeight: '600',
    letterSpacing: -0.5,
    fontVariant: ['tabular-nums'],
  },
});
