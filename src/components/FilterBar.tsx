import React, { useEffect, useRef, useState } from 'react';
import {
  Animated,
  Pressable,
  StyleSheet,
  Text,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { CATEGORIES, PRIORITIES } from '../constants/tasks';
import { RADII, SPACING } from '../theme/tokens';
import type {
  SortOption,
  TaskCategory,
  TaskFilter,
  TaskPriority,
  ThemeColors,
} from '../types/task';
import { AnimatedCollapsible } from './AnimatedCollapsible';
import { OptionChip } from './OptionChip';

interface FilterBarProps {
  filter: TaskFilter;
  counts: { all: number; active: number; done: number };
  sortBy: SortOption;
  priorityFilter: TaskPriority | null;
  categoryFilter: TaskCategory | null;
  dateFilter: string | null;
  colors: ThemeColors;
  onChangeFilter: (next: TaskFilter) => void;
  onCycleSort: () => void;
  onTogglePriority: (pri: TaskPriority) => void;
  onToggleCategory: (cat: TaskCategory) => void;
  onClearDateFilter: () => void;
}

const STATUS_TABS: readonly TaskFilter[] = ['all', 'active', 'done'];

const SORT_LABELS: Record<SortOption, string> = {
  newest: 'Sort: Newest',
  priority: 'Sort: Priority',
  dueDate: 'Sort: Due Date',
};

export function FilterBar({
  filter,
  counts,
  sortBy,
  priorityFilter,
  categoryFilter,
  dateFilter,
  colors,
  onChangeFilter,
  onCycleSort,
  onTogglePriority,
  onToggleCategory,
  onClearDateFilter,
}: FilterBarProps) {
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [trackWidth, setTrackWidth] = useState(0);
  const slideAnim = useRef(new Animated.Value(STATUS_TABS.indexOf(filter))).current;

  useEffect(() => {
    Animated.spring(slideAnim, {
      toValue: STATUS_TABS.indexOf(filter),
      friction: 8,
      tension: 120,
      useNativeDriver: true,
    }).start();
  }, [filter, slideAnim]);

  const activeCount =
    (priorityFilter ? 1 : 0) +
    (categoryFilter ? 1 : 0) +
    (sortBy !== 'newest' ? 1 : 0);

  const tabWidth = trackWidth > 0 ? (trackWidth - 8) / 3 : 0;
  const thumbTranslateX = slideAnim.interpolate({
    inputRange: [0, 1, 2],
    outputRange: [0, tabWidth, tabWidth * 2],
  });

  const handleToggleDrawer = () => {
    setDrawerOpen((prev) => !prev);
  };

  const tabLabel = (key: TaskFilter) => {
    if (key === 'all') return `All (${counts.all})`;
    if (key === 'active') return `Active (${counts.active})`;
    return `Done (${counts.done})`;
  };

  return (
    <View style={styles.container}>
      <View style={styles.topRow}>
        <View
          onLayout={(e) => setTrackWidth(e.nativeEvent.layout.width)}
          accessibilityRole="tablist"
          style={[
            styles.tabTrack,
            {
              backgroundColor: colors.paper,
              borderColor: colors.hairline,
            },
          ]}
        >
          {tabWidth > 0 && (
            <Animated.View
              pointerEvents="none"
              style={[
                styles.tabThumb,
                {
                  width: tabWidth,
                  backgroundColor: colors.accent,
                  transform: [{ translateX: thumbTranslateX }],
                },
              ]}
            />
          )}

          {STATUS_TABS.map((key) => {
            const selected = filter === key;
            return (
              <Pressable
                key={key}
                onPress={() => onChangeFilter(key)}
                accessibilityRole="tab"
                accessibilityState={{ selected }}
                style={styles.tabButton}
              >
                <Text
                  style={[
                    styles.tabText,
                    { color: selected ? colors.accentFg : colors.midGray },
                  ]}
                >
                  {tabLabel(key)}
                </Text>
              </Pressable>
            );
          })}
        </View>

        <Pressable
          onPress={handleToggleDrawer}
          accessibilityRole="button"
          accessibilityLabel="Toggle sort and filters"
          accessibilityState={{ expanded: drawerOpen }}
          style={[
            styles.funnelButton,
            {
              backgroundColor:
                drawerOpen || activeCount > 0 ? colors.accent : colors.paper,
              borderColor:
                drawerOpen || activeCount > 0 ? colors.accent : colors.hairline,
            },
          ]}
        >
          <Ionicons
            name="funnel-outline"
            size={15}
            color={
              drawerOpen || activeCount > 0 ? colors.accentFg : colors.midGray
            }
          />
          {activeCount > 0 && (
            <Text style={[styles.badgeText, { color: colors.accentFg }]}>
              {activeCount}
            </Text>
          )}
        </Pressable>
      </View>

      <AnimatedCollapsible expanded={drawerOpen}>
        <View
          style={[
            styles.drawer,
            {
              backgroundColor: colors.paper,
              borderColor: colors.hairline,
            },
          ]}
        >
          <OptionChip
            label={SORT_LABELS[sortBy]}
            selected={sortBy !== 'newest'}
            bold
            colors={colors}
            onPress={onCycleSort}
          />

          {PRIORITIES.map((pri) => (
            <OptionChip
              key={pri}
              label={pri}
              selected={priorityFilter === pri}
              colors={colors}
              onPress={() => onTogglePriority(pri)}
            />
          ))}

          {CATEGORIES.map((cat) => (
            <OptionChip
              key={cat}
              label={cat}
              selected={categoryFilter === cat}
              dotColor={colors.categories[cat]}
              colors={colors}
              onPress={() => onToggleCategory(cat)}
            />
          ))}
        </View>
      </AnimatedCollapsible>

      {dateFilter && (
        <View style={styles.subRow}>
          <OptionChip
            label={`Date: ${dateFilter} ×`}
            selected={false}
            bold
            colors={colors}
            onPress={onClearDateFilter}
          />
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: SPACING.sm,
  },
  topRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  tabTrack: {
    flex: 1,
    flexDirection: 'row',
    padding: 4,
    borderRadius: RADII.interactive + 2,
    borderWidth: 1,
    position: 'relative',
  },
  tabThumb: {
    position: 'absolute',
    top: 4,
    bottom: 4,
    left: 4,
    borderRadius: RADII.pill + 2,
  },
  tabButton: {
    flex: 1,
    paddingVertical: 7,
    alignItems: 'center',
    justifyContent: 'center',
    zIndex: 1,
  },
  tabText: {
    fontSize: 13,
    fontWeight: '500',
  },
  funnelButton: {
    height: 40,
    paddingHorizontal: 12,
    borderRadius: RADII.interactive + 2,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 5,
  },
  badgeText: {
    fontSize: 12,
    fontWeight: '600',
  },
  drawer: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
    padding: SPACING.sm + 2,
    borderRadius: RADII.interactive,
    borderWidth: 1,
  },
  subRow: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
});
