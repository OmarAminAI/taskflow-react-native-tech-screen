import React from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  type DailyIndex,
  formatIsoDate,
  parseIsoDate,
  WEEKDAYS,
} from '../constants/tasks';
import { useSyncedPeriod } from '../hooks/useSyncedPeriod';
import { RADII, SPACING } from '../theme/tokens';
import type { ThemeColors } from '../types/task';

interface CalendarGridProps {
  dailyIndex: DailyIndex;
  todayIso: string;
  selectedDate: string | null;
  colors: ThemeColors;
  onSelectDate: (iso: string) => void;
  onOpenDayInTasks: (iso: string) => void;
}

const MONTH_NAMES = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

/**
 * Monthly calendar grid where each day displays its task count and a rectangular
 * vertical completion pole (theme-colored bottom fill for completed, gray track on top).
 */
export function CalendarGrid({
  dailyIndex,
  todayIso,
  selectedDate,
  colors,
  onSelectDate,
  onOpenDayInTasks,
}: CalendarGridProps) {
  const {
    period: { year, monthIndex },
    step: stepMonth,
    animatedStyle,
  } = useSyncedPeriod({
    anchorIso: todayIso,
    selectedDate,
    resolvePeriod: (iso) => {
      const date = parseIsoDate(iso);
      return { year: date.getFullYear(), monthIndex: date.getMonth() };
    },
    comparePeriods: (a, b) =>
      a.year * 12 + a.monthIndex - (b.year * 12 + b.monthIndex),
    stepPeriod: ({ year: y, monthIndex: m }, delta) => {
      const next = m + delta;
      if (next < 0) return { year: y - 1, monthIndex: 11 };
      if (next > 11) return { year: y + 1, monthIndex: 0 };
      return { year: y, monthIndex: next };
    },
  });

  const firstWeekday = new Date(year, monthIndex, 1).getDay();
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();

  const selectedSummary = selectedDate ? dailyIndex.get(selectedDate) : undefined;
  const selectedTotal = selectedSummary?.total ?? 0;
  const selectedDone = selectedSummary?.completed ?? 0;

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
          onPress={() => stepMonth(-1)}
          accessibilityRole="button"
          accessibilityLabel="Previous month"
          hitSlop={8}
          style={[styles.navBtn, { borderColor: colors.hairline }]}
        >
          <Ionicons name="chevron-back" size={16} color={colors.midGray} />
        </Pressable>

        <Text style={[styles.monthTitle, { color: colors.ink }]}>
          {MONTH_NAMES[monthIndex]} {year}
        </Text>

        <Pressable
          onPress={() => stepMonth(1)}
          accessibilityRole="button"
          accessibilityLabel="Next month"
          hitSlop={8}
          style={[styles.navBtn, { borderColor: colors.hairline }]}
        >
          <Ionicons name="chevron-forward" size={16} color={colors.midGray} />
        </Pressable>
      </View>

      <View style={styles.weekdayRow}>
        {WEEKDAYS.map((wd) => (
          <Text key={wd} style={[styles.weekdayText, { color: colors.midGray }]}>
            {wd}
          </Text>
        ))}
      </View>

      <Animated.View style={[styles.grid, animatedStyle]}>
        {Array.from({ length: firstWeekday }, (_, i) => (
          <View key={`empty-${i}`} style={styles.cellSlot} />
        ))}

        {Array.from({ length: daysInMonth }, (_, i) => {
          const day = i + 1;
          const iso = formatIsoDate(new Date(year, monthIndex, day));
          const summary = dailyIndex.get(iso);
          const total = summary?.total ?? 0;
          const done = summary?.completed ?? 0;
          const donePct = total > 0 ? Math.round((done / total) * 100) : 0;
          const isSelected = selectedDate === iso;

          return (
            <View key={iso} style={styles.cellSlot}>
              <Pressable
                onPress={() => onSelectDate(iso)}
                accessibilityRole="button"
                accessibilityLabel={`${iso}: ${done} of ${total} tasks done`}
                accessibilityState={{ selected: isSelected }}
                style={[
                  styles.dayCell,
                  {
                    backgroundColor: isSelected ? colors.surfaceAlt : 'transparent',
                    borderColor: isSelected ? colors.accent : 'transparent',
                  },
                ]}
              >
                <Text style={[styles.dayNum, { color: colors.ink }]}>{day}</Text>

                <View
                  style={[
                    styles.poleTrack,
                    {
                      backgroundColor:
                        total > 0 ? colors.poleTrack : 'transparent',
                    },
                  ]}
                >
                  {total > 0 && done > 0 && (
                    <View
                      style={[
                        styles.poleFill,
                        {
                          height: `${donePct}%`,
                          backgroundColor: colors.poleFill,
                        },
                      ]}
                    />
                  )}
                </View>

                <Text style={[styles.countText, { color: colors.midGray }]}>
                  {total > 0 ? String(total) : '·'}
                </Text>
              </Pressable>
            </View>
          );
        })}
      </Animated.View>

      <View style={[styles.footer, { borderTopColor: colors.hairline }]}>
        <Text style={[styles.calloutText, { color: colors.midGray }]}>
          {selectedDate
            ? `${selectedDate} · ${selectedDone}/${selectedTotal} done`
            : 'All days · Tap a day to inspect'}
        </Text>

        {selectedDate && (
          <Pressable
            onPress={() => onOpenDayInTasks(selectedDate)}
            accessibilityRole="button"
            accessibilityLabel={`View tasks for ${selectedDate}`}
            hitSlop={8}
          >
            <Text style={[styles.viewDayLink, { color: colors.accent }]}>
              View day →
            </Text>
          </Pressable>
        )}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: RADII.card,
    borderWidth: 1,
    padding: SPACING.lg,
    gap: SPACING.md,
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
  monthTitle: {
    fontSize: 15,
    fontWeight: '600',
    letterSpacing: -0.2,
  },
  weekdayRow: {
    flexDirection: 'row',
  },
  weekdayText: {
    width: '14.2857%',
    textAlign: 'center',
    fontSize: 11,
    fontWeight: '500',
  },
  grid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
  },
  cellSlot: {
    width: '14.2857%',
    padding: 2,
  },
  dayCell: {
    borderRadius: 12,
    borderWidth: 1.5,
    paddingVertical: 5,
    alignItems: 'center',
    gap: 4,
  },
  dayNum: {
    fontSize: 11,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  poleTrack: {
    width: 11,
    height: 26,
    borderTopLeftRadius: 3,
    borderTopRightRadius: 3,
    borderBottomLeftRadius: 2,
    borderBottomRightRadius: 2,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  poleFill: {
    width: '100%',
  },
  countText: {
    fontSize: 10,
    fontVariant: ['tabular-nums'],
  },
  footer: {
    paddingTop: SPACING.sm + 2,
    borderTopWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  calloutText: {
    fontSize: 12,
  },
  viewDayLink: {
    fontSize: 12,
    fontWeight: '600',
  },
});
