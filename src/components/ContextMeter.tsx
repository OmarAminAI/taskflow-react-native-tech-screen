import React, { useState } from 'react';
import {
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import Svg, { G, Line } from 'react-native-svg';
import { Ionicons } from '@expo/vector-icons';
import { CATEGORIES } from '../constants/tasks';
import { RADII, SPACING } from '../theme/tokens';
import type { Task, TaskCategory, ThemeColors } from '../types/task';
import { AnimatedCollapsible } from './AnimatedCollapsible';

interface ContextMeterProps {
  tasks: Task[];
  scopeLabel?: string;
  colors: ThemeColors;
  onFilterCategory?: (category: TaskCategory) => void;
}

const DIAL_SEGMENTS = 40;

/**
 * Native React Native adaptation of React Bits <ContextMeter />.
 * Renders a 40-mark segmented radial dial with expandable category breakdown & pin-to-inspect.
 */
export function ContextMeter({
  tasks,
  scopeLabel,
  colors,
  onFilterCategory,
}: ContextMeterProps) {
  const [open, setOpen] = useState(true);
  const [pinnedCategory, setPinnedCategory] = useState<TaskCategory | null>(null);

  const total = tasks.length;
  const completed = tasks.filter((t) => t.completed).length;
  const pct = total === 0 ? 0 : Math.round((completed / total) * 100);
  const dialSize = open ? 62 : 36;

  const categoryStats = CATEGORIES.map((category) => {
    const matching = tasks.filter((t) => t.category === category);
    return {
      category,
      count: matching.length,
      done: matching.filter((t) => t.completed).length,
      color: colors.categories[category],
    };
  });

  const safeTotal = Math.max(1, total);
  let running = 0;
  const segmentEnds = categoryStats.map((stat) => {
    running += stat.count;
    return running / safeTotal;
  });

  const pinnedStat = pinnedCategory
    ? categoryStats.find((s) => s.category === pinnedCategory) ?? null
    : null;

  const headline = pinnedStat
    ? pinnedStat.category
    : scopeLabel
      ? `Context (${scopeLabel})`
      : 'Context Meter';

  const caption = pinnedStat
    ? `${pinnedStat.done} of ${pinnedStat.count} completed`
    : `${completed} / ${total} tasks completed`;

  const handleToggleOpen = () => {
    if (open) setPinnedCategory(null);
    setOpen((prev) => !prev);
  };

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
      <Pressable
        onPress={handleToggleOpen}
        accessibilityRole="button"
        accessibilityState={{ expanded: open }}
        accessibilityLabel={`${headline}, ${caption}`}
        style={styles.headerRow}
      >
        <View style={[styles.dialWrap, { width: dialSize, height: dialSize }]}>
          <Svg width={dialSize} height={dialSize} viewBox="0 0 80 80">
            {Array.from({ length: DIAL_SEGMENTS }, (_, i) => {
              const ownerIndex = segmentEnds.findIndex(
                (end) => end > (i + 0.5) / DIAL_SEGMENTS,
              );
              const owner = categoryStats[ownerIndex];
              const lit = !pinnedCategory || (owner && owner.category === pinnedCategory);
              const stroke = owner ? owner.color : colors.hairline;

              return (
                <G key={i} rotation={(360 * i) / DIAL_SEGMENTS} origin="40, 40">
                  <Line
                    x1={40}
                    y1={4}
                    x2={40}
                    y2={lit ? 13 : 11}
                    stroke={stroke}
                    strokeWidth={3.2}
                    strokeLinecap="round"
                    opacity={lit ? 1 : 0.22}
                  />
                </G>
              );
            })}
          </Svg>
          {open && (
            <Text style={[styles.dialPct, { color: colors.ink }]}>{pct}%</Text>
          )}
        </View>

        <View style={styles.readingCol}>
          <Text numberOfLines={1} style={[styles.headline, { color: colors.ink }]}>
            {headline}
          </Text>
          <Text numberOfLines={1} style={[styles.caption, { color: colors.midGray }]}>
            {caption}
          </Text>
        </View>

        <Ionicons
          name={open ? 'chevron-up' : 'chevron-down'}
          size={17}
          color={colors.midGray}
        />
      </Pressable>

      <AnimatedCollapsible expanded={open}>
        <View style={[styles.body, { borderTopColor: colors.hairline }]}>
          {categoryStats.map((stat) => {
            const isPinned = pinnedCategory === stat.category;
            const barWidthPct = total === 0 ? 0 : Math.round((stat.count / total) * 100);

            return (
              <Pressable
                key={stat.category}
                onPress={() =>
                  setPinnedCategory((prev) =>
                    prev === stat.category ? null : stat.category,
                  )
                }
                accessibilityRole="button"
                accessibilityState={{ selected: isPinned }}
                style={[
                  styles.row,
                  {
                    backgroundColor: isPinned ? colors.surfaceAlt : 'transparent',
                  },
                ]}
              >
                <View style={[styles.swatch, { backgroundColor: stat.color }]} />
                <Text style={[styles.rowLabel, { color: colors.ink }]}>
                  {stat.category}
                </Text>
                <View style={[styles.barTrack, { backgroundColor: colors.hairline }]}>
                  <View
                    style={[
                      styles.barFill,
                      { width: `${barWidthPct}%`, backgroundColor: stat.color },
                    ]}
                  />
                </View>
                <Text style={[styles.rowCount, { color: colors.midGray }]}>
                  {stat.done}/{stat.count}
                </Text>
              </Pressable>
            );
          })}

          <View style={styles.remainingRow}>
            <Text style={[styles.remainingText, { color: colors.midGray }]}>
              Remaining active
            </Text>
            {pinnedStat && onFilterCategory ? (
              <Pressable
                onPress={() => onFilterCategory(pinnedStat.category)}
                accessibilityRole="button"
                accessibilityLabel={`Filter tasks by ${pinnedStat.category}`}
                hitSlop={8}
              >
                <Text style={[styles.filterLink, { color: colors.accent }]}>
                  Filter {pinnedStat.category} →
                </Text>
              </Pressable>
            ) : (
              <Text style={[styles.remainingText, { color: colors.midGray }]}>
                {total - completed} {total - completed === 1 ? 'task' : 'tasks'}
              </Text>
            )}
          </View>
        </View>
      </AnimatedCollapsible>
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: RADII.card - 2,
    borderWidth: 1,
    padding: SPACING.md + 2,
    gap: SPACING.sm,
  },
  headerRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.md,
  },
  dialWrap: {
    alignItems: 'center',
    justifyContent: 'center',
    position: 'relative',
  },
  dialPct: {
    position: 'absolute',
    fontSize: 12,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  readingCol: {
    flex: 1,
    minWidth: 0,
    gap: 2,
  },
  headline: {
    fontSize: 14,
    fontWeight: '600',
  },
  caption: {
    fontSize: 12,
  },
  body: {
    paddingTop: SPACING.sm,
    borderTopWidth: 1,
    gap: 4,
  },
  row: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 10,
    paddingHorizontal: 10,
    height: 34,
    borderRadius: 10,
  },
  swatch: {
    width: 9,
    height: 9,
    borderRadius: 3,
  },
  rowLabel: {
    flex: 1,
    fontSize: 13,
  },
  barTrack: {
    width: 72,
    height: 5,
    borderRadius: 5,
    overflow: 'hidden',
  },
  barFill: {
    height: '100%',
    borderRadius: 5,
  },
  rowCount: {
    width: 36,
    textAlign: 'right',
    fontSize: 12,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
  },
  remainingRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    paddingHorizontal: 10,
    paddingTop: 6,
  },
  remainingText: {
    fontSize: 12,
  },
  filterLink: {
    fontSize: 12,
    fontWeight: '600',
  },
});
