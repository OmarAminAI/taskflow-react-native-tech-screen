import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import Svg, { Circle, Defs, LinearGradient, Path, Stop } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import {
  formatIsoDate,
  formatShortDate,
  parseIsoDate,
  WEEKDAYS,
} from '../constants/tasks';
import { useDirectionalSlideFade } from '../hooks/useDirectionalSlideFade';
import { RADII, SPACING } from '../theme/tokens';
import type { Task, ThemeColors } from '../types/task';

interface WeeklySparklineChartProps {
  tasks: Task[];
  todayIso: string;
  selectedDate: string | null;
  colors: ThemeColors;
  onSelectDate: (iso: string) => void;
}

const DEFAULT_CHART_WIDTH = 280;
const CHART_HEIGHT = 82;
const PAD_X = 12;
const PAD_Y = 10;
const MS_PER_WEEK = 7 * 24 * 60 * 60 * 1000;

function getSundayTimestamp(iso: string): number {
  const date = parseIsoDate(iso);
  return new Date(
    date.getFullYear(),
    date.getMonth(),
    date.getDate() - date.getDay(),
  ).getTime();
}

function buildSmoothPath(
  values: number[],
  maxVal: number,
  width: number,
): { line: string; area: string; points: { x: number; y: number }[] } {
  const innerW = Math.max(1, width - PAD_X * 2);
  const innerH = CHART_HEIGHT - PAD_Y * 2;
  const baselineY = PAD_Y + innerH;

  const points = values.map((v, i) => ({
    x: PAD_X + (i / (values.length - 1)) * innerW,
    y: baselineY - (v / maxVal) * innerH,
  }));

  const line = points
    .map((pt, i) => `${i === 0 ? 'M' : 'L'} ${pt.x.toFixed(1)} ${pt.y.toFixed(1)}`)
    .join(' ');
  const area = `${line} L ${points[points.length - 1].x.toFixed(1)} ${baselineY} L ${points[0].x.toFixed(1)} ${baselineY} Z`;

  return { line, area, points };
}

/**
 * Weekly sparkline chart with Prev/Next week navigation and interactive Su–Sa day chips.
 * Displays total vs completed tasks across Su–Sa; tapping a day scopes the Dashboard.
 */
export function WeeklySparklineChart({
  tasks,
  todayIso,
  selectedDate,
  colors,
  onSelectDate,
}: WeeklySparklineChartProps) {
  const [weekOffset, setWeekOffset] = useState(0);
  const weekOffsetRef = useRef(0);
  weekOffsetRef.current = weekOffset;
  const [chartWidth, setChartWidth] = useState(DEFAULT_CHART_WIDTH);
  const { animatedStyle, triggerTransition } = useDirectionalSlideFade();

  useEffect(() => {
    if (!selectedDate) return;
    const targetOffset = Math.round(
      (getSundayTimestamp(selectedDate) - getSundayTimestamp(todayIso)) /
        MS_PER_WEEK,
    );
    if (targetOffset === weekOffsetRef.current) return;
    const direction: -1 | 1 = targetOffset > weekOffsetRef.current ? 1 : -1;
    setWeekOffset(targetOffset);
    triggerTransition(direction);
  }, [selectedDate, todayIso, triggerTransition]);

  const stepWeek = (delta: -1 | 1) => {
    setWeekOffset((w) => w + delta);
    triggerTransition(delta);
  };

  const todayDate = parseIsoDate(todayIso);
  const sunday = new Date(
    todayDate.getFullYear(),
    todayDate.getMonth(),
    todayDate.getDate() - todayDate.getDay() + weekOffset * 7,
  );

  const days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(
      sunday.getFullYear(),
      sunday.getMonth(),
      sunday.getDate() + i,
    );
    const iso = formatIsoDate(date);
    const dayTasks = tasks.filter((t) => t.dueDate === iso);
    return {
      iso,
      dayNumber: date.getDate(),
      label: WEEKDAYS[i],
      total: dayTasks.length,
      done: dayTasks.filter((t) => t.completed).length,
    };
  });

  const maxVal = Math.max(1, ...days.map((d) => d.total));
  const totalSeries = buildSmoothPath(
    days.map((d) => d.total),
    maxVal,
    chartWidth,
  );
  const doneSeries = buildSmoothPath(
    days.map((d) => d.done),
    maxVal,
    chartWidth,
  );

  const weekTotal = days.reduce((sum, d) => sum + d.total, 0);
  const weekDone = days.reduce((sum, d) => sum + d.done, 0);
  const rangeLabel = `${formatShortDate(days[0].iso)} – ${formatShortDate(days[6].iso)}`;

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
      <View style={styles.headerRow}>
        <Pressable
          onPress={() => stepWeek(-1)}
          accessibilityRole="button"
          accessibilityLabel="Previous week"
          hitSlop={8}
          style={[styles.navBtn, { borderColor: colors.hairline }]}
        >
          <Ionicons name="chevron-back" size={16} color={colors.midGray} />
        </Pressable>

        <View style={styles.titleBlock}>
          <Text style={[styles.title, { color: colors.ink }]}>
            Weekly Activity
          </Text>
          <Text style={[styles.rangeText, { color: colors.midGray }]}>
            {rangeLabel} · {weekDone}/{weekTotal} done
          </Text>
        </View>

        <Pressable
          onPress={() => stepWeek(1)}
          accessibilityRole="button"
          accessibilityLabel="Next week"
          hitSlop={8}
          style={[styles.navBtn, { borderColor: colors.hairline }]}
        >
          <Ionicons name="chevron-forward" size={16} color={colors.midGray} />
        </Pressable>
      </View>

      <Animated.View style={animatedStyle}>
        <View
          style={styles.chartWrap}
          onLayout={(e) => {
            const measured = Math.round(e.nativeEvent.layout.width);
            if (measured > 0 && measured !== chartWidth) {
              setChartWidth(measured);
            }
          }}
        >
          <Svg
            width={chartWidth}
            height={CHART_HEIGHT}
            viewBox={`0 0 ${chartWidth} ${CHART_HEIGHT}`}
          >
            <Defs>
              <LinearGradient id="weeklyDoneGrad" x1="0" y1="0" x2="0" y2="1">
                <Stop offset="0%" stopColor={colors.poleFill} stopOpacity={0.32} />
                <Stop offset="100%" stopColor={colors.poleFill} stopOpacity={0.0} />
              </LinearGradient>
            </Defs>

            {/* Total tasks baseline */}
            <Path
              d={totalSeries.line}
              fill="none"
              stroke={colors.poleTrack}
              strokeWidth={2}
              strokeDasharray="4 3"
              strokeLinecap="round"
            />

            {/* Completed tasks area + line */}
            {weekDone > 0 && (
              <Path d={doneSeries.area} fill="url(#weeklyDoneGrad)" />
            )}
            <Path
              d={doneSeries.line}
              fill="none"
              stroke={colors.poleFill}
              strokeWidth={2.5}
              strokeLinecap="round"
              strokeLinejoin="round"
            />

            {doneSeries.points.map((pt, i) => {
              const isSelected = selectedDate === days[i].iso;
              return (
                <Circle
                  key={days[i].iso}
                  cx={pt.x}
                  cy={pt.y}
                  r={isSelected ? 5 : 3.2}
                  fill={isSelected ? colors.accent : colors.poleFill}
                  stroke={colors.paper}
                  strokeWidth={1.5}
                />
              );
            })}
          </Svg>
        </View>

        <View style={styles.daysRow}>
          {days.map((day) => {
            const isSelected = selectedDate === day.iso;
            return (
              <Pressable
                key={day.iso}
                onPress={() => onSelectDate(day.iso)}
                accessibilityRole="button"
                accessibilityLabel={`${day.label} ${day.dayNumber}: ${day.done} of ${day.total} tasks done`}
                accessibilityState={{ selected: isSelected }}
                style={[
                  styles.dayChip,
                  {
                    backgroundColor: isSelected ? colors.accent : 'transparent',
                    borderColor: isSelected ? colors.accent : 'transparent',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.dayLabel,
                    { color: isSelected ? colors.accentFg : colors.ink },
                  ]}
                >
                  {day.label}
                </Text>
                <Text
                  style={[
                    styles.dayCount,
                    { color: isSelected ? colors.accentFg : colors.midGray },
                  ]}
                >
                  {day.total > 0 ? `${day.done}/${day.total}` : '0'}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </Animated.View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: RADII.card,
    borderWidth: 1,
    padding: SPACING.lg,
    gap: SPACING.sm + 2,
    overflow: 'hidden',
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  navBtn: {
    width: 32,
    height: 32,
    borderRadius: 12,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  titleBlock: {
    alignItems: 'center',
  },
  title: {
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  rangeText: {
    fontSize: 11,
  },
  chartWrap: {
    width: '100%',
    paddingVertical: 2,
    alignItems: 'center',
  },
  daysRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    gap: 2,
  },
  dayChip: {
    flex: 1,
    alignItems: 'center',
    paddingVertical: 5,
    borderRadius: 12,
    borderWidth: 1,
    gap: 2,
  },
  dayLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  dayCount: {
    fontSize: 10,
    fontVariant: ['tabular-nums'],
  },
});
