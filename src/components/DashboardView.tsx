import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { addDaysIso } from '../constants/tasks';
import { RADII, SPACING } from '../theme/tokens';
import type { Task, TaskFilter, TaskPriority, ThemeColors } from '../types/task';

interface DashboardViewProps {
  tasks: Task[];
  todayIso: string;
  colors: ThemeColors;
  onDrillToTasks: (
    filter: TaskFilter,
    priority: TaskPriority | null,
    date: string | null,
  ) => void;
}

interface MetricCardData {
  id: string;
  label: string;
  value: string;
  badge: string;
  icon: keyof typeof Ionicons.glyphMap;
  accentColor: string;
  series: number[];
  accessibilityLabel: string;
  onPress: () => void;
}

const SPARK_WIDTH = 120;
const SPARK_HEIGHT = 44;

function buildSparklinePaths(values: number[]): { line: string; area: string } {
  const safe = values.length >= 2 ? values : [0, 0];
  const min = Math.min(...safe);
  const max = Math.max(...safe);
  const span = max - min || 1;
  const padY = 4;
  const innerH = SPARK_HEIGHT - padY * 2;

  const points = safe.map((v, idx) => {
    const x = (idx / (safe.length - 1)) * SPARK_WIDTH;
    const y = padY + innerH - ((v - min) / span) * innerH;
    return { x, y };
  });

  const line = points
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');
  const area = `${line} L ${SPARK_WIDTH} ${SPARK_HEIGHT} L 0 ${SPARK_HEIGHT} Z`;

  return { line, area };
}

function SparklineMetricCard({
  card,
  colors,
}: {
  card: MetricCardData;
  colors: ThemeColors;
}) {
  const { line, area } = buildSparklinePaths(card.series);
  const gradId = `spark-${card.id}`;

  return (
    <Pressable
      onPress={card.onPress}
      accessibilityRole="button"
      accessibilityLabel={card.accessibilityLabel}
      style={({ pressed }) => [
        styles.card,
        {
          backgroundColor: colors.paper,
          borderColor: colors.hairline,
          opacity: pressed ? 0.82 : 1,
        },
      ]}
    >
      <View style={styles.cardHeader}>
        <View style={styles.labelRow}>
          <Ionicons name={card.icon} size={14} color={colors.midGray} />
          <Text style={[styles.cardLabel, { color: colors.midGray }]}>
            {card.label}
          </Text>
        </View>
        <View
          style={[
            styles.badge,
            { backgroundColor: colors.surfaceAlt, borderColor: colors.hairline },
          ]}
        >
          <Text style={[styles.badgeText, { color: card.accentColor }]}>
            {card.badge}
          </Text>
        </View>
      </View>

      <View style={styles.cardBottom}>
        <Text style={[styles.cardValue, { color: colors.ink }]}>
          {card.value}
        </Text>

        <Svg width={SPARK_WIDTH} height={SPARK_HEIGHT} viewBox={`0 0 ${SPARK_WIDTH} ${SPARK_HEIGHT}`}>
          <Defs>
            <LinearGradient id={gradId} x1="0" y1="0" x2="0" y2="1">
              <Stop offset="0%" stopColor={card.accentColor} stopOpacity={0.28} />
              <Stop offset="100%" stopColor={card.accentColor} stopOpacity={0.0} />
            </LinearGradient>
          </Defs>
          <Path d={area} fill={`url(#${gradId})`} />
          <Path
            d={line}
            fill="none"
            stroke={card.accentColor}
            strokeWidth={2}
            strokeLinecap="round"
            strokeLinejoin="round"
          />
        </Svg>
      </View>
    </Pressable>
  );
}

/**
 * Dashboard 1 — Interactive metric cards with live 7-day SVG sparklines.
 * Tapping any metric card drills straight into the matching filtered Tasks view.
 */
export function DashboardView({
  tasks,
  todayIso,
  colors,
  onDrillToTasks,
}: DashboardViewProps) {
  const total = tasks.length;
  const done = tasks.filter((t) => t.completed).length;
  const active = total - done;
  const highActive = tasks.filter(
    (t) => !t.completed && t.priority === 'High',
  ).length;
  const completionPct = total === 0 ? 0 : Math.round((done / total) * 100);

  // Build 7-day sparkline series ending today
  const last7Days = Array.from({ length: 7 }, (_, i) =>
    addDaysIso(todayIso, i - 6),
  );

  const totalSeries = last7Days.map(
    (iso) => tasks.filter((t) => t.dueDate === iso).length,
  );
  const doneSeries = last7Days.map(
    (iso) => tasks.filter((t) => t.dueDate === iso && t.completed).length,
  );
  const activeSeries = last7Days.map(
    (iso) => tasks.filter((t) => t.dueDate === iso && !t.completed).length,
  );
  const highSeries = last7Days.map(
    (iso) =>
      tasks.filter(
        (t) => t.dueDate === iso && !t.completed && t.priority === 'High',
      ).length,
  );

  const cards: readonly MetricCardData[] = [
    {
      id: 'total',
      label: 'Total Tasks',
      value: String(total),
      badge: `${done} done`,
      icon: 'layers-outline',
      accentColor: colors.accent,
      series: totalSeries,
      accessibilityLabel: `Total Tasks: ${total}`,
      onPress: () => onDrillToTasks('all', null, null),
    },
    {
      id: 'completed',
      label: 'Completion',
      value: `${completionPct}%`,
      badge: `${done}/${total}`,
      icon: 'checkmark-circle-outline',
      accentColor: colors.poleFill,
      series: doneSeries,
      accessibilityLabel: `Completion: ${completionPct}%`,
      onPress: () => onDrillToTasks('done', null, null),
    },
    {
      id: 'active',
      label: 'Active Tasks',
      value: String(active),
      badge: 'In queue',
      icon: 'flash-outline',
      accentColor: colors.categories.Work,
      series: activeSeries,
      accessibilityLabel: `Active Tasks: ${active}`,
      onPress: () => onDrillToTasks('active', null, null),
    },
    {
      id: 'high',
      label: 'High Priority',
      value: String(highActive),
      badge: highActive > 0 ? 'Focus' : 'Clear',
      icon: 'alert-circle-outline',
      accentColor: colors.danger,
      series: highSeries,
      accessibilityLabel: `High Priority: ${highActive}`,
      onPress: () => onDrillToTasks('active', 'High', null),
    },
  ];

  return (
    <View style={styles.container}>
      {cards.map((card) => (
        <SparklineMetricCard key={card.id} card={card} colors={colors} />
      ))}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: SPACING.md,
  },
  card: {
    borderRadius: RADII.card,
    borderWidth: 1,
    padding: SPACING.lg,
    gap: SPACING.md,
  },
  cardHeader: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  labelRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  cardLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
  badge: {
    paddingHorizontal: 9,
    paddingVertical: 3,
    borderRadius: RADII.pill,
    borderWidth: 1,
  },
  badgeText: {
    fontSize: 11,
    fontWeight: '600',
  },
  cardBottom: {
    flexDirection: 'row',
    alignItems: 'flex-end',
    justifyContent: 'space-between',
  },
  cardValue: {
    fontSize: 32,
    fontWeight: '600',
    letterSpacing: -0.8,
    fontVariant: ['tabular-nums'],
  },
});
