import React, { useEffect, useRef, useState } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { formatIsoDate } from '../constants/tasks';
import { RADII, SPACING } from '../theme/tokens';
import type { Task, ThemeColors } from '../types/task';

interface WeeklyParticleChartProps {
  tasks: Task[];
  todayIso: string;
  selectedDate: string | null;
  colors: ThemeColors;
  onSelectDate: (iso: string) => void;
}

const WEEKDAY_LABELS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] as const;
const TUBE_HEIGHT = 86;

function GlassSandTube({
  dayLabel,
  dayNumber,
  total,
  done,
  maxTotal,
  selected,
  colors,
  onPress,
}: {
  dayLabel: string;
  dayNumber: number;
  total: number;
  done: number;
  maxTotal: number;
  selected: boolean;
  colors: ThemeColors;
  onPress: () => void;
}) {
  const totalRatio = maxTotal === 0 ? 0 : total / maxTotal;
  const doneRatio = total === 0 ? 0 : done / total;

  const heightAnim = useRef(new Animated.Value(totalRatio)).current;
  const pourAnim = useRef(new Animated.Value(0)).current;

  useEffect(() => {
    Animated.spring(heightAnim, {
      toValue: totalRatio,
      friction: 7,
      tension: 90,
      useNativeDriver: false,
    }).start();

    if (total > 0) {
      pourAnim.setValue(0);
      Animated.timing(pourAnim, {
        toValue: 1,
        duration: 420,
        useNativeDriver: true,
      }).start();
    }
  }, [totalRatio, total, heightAnim, pourAnim]);

  const sandHeight = heightAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [0, TUBE_HEIGHT - 6],
    extrapolate: 'clamp',
  });

  const grainTranslateY = pourAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [-24, 16],
  });

  const grainOpacity = pourAnim.interpolate({
    inputRange: [0, 0.7, 1],
    outputRange: [0.9, 0.6, 0],
  });

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityLabel={`${dayLabel} ${dayNumber}: ${done} of ${total} tasks done`}
      accessibilityState={{ selected }}
      style={styles.tubeCol}
    >
      <Text style={[styles.ratioText, { color: colors.midGray }]}>
        {total > 0 ? `${done}/${total}` : '0'}
      </Text>

      <View
        style={[
          styles.tube,
          {
            backgroundColor: colors.surfaceAlt,
            borderColor: selected ? colors.accent : colors.hairline,
            borderWidth: selected ? 2 : 1,
          },
        ]}
      >
        {/* Subtle glass highlight */}
        <View pointerEvents="none" style={styles.glassHighlight} />

        {/* Falling sand particles */}
        {total > 0 && (
          <Animated.View
            pointerEvents="none"
            style={[
              styles.grainCluster,
              {
                opacity: grainOpacity,
                transform: [{ translateY: grainTranslateY }],
              },
            ]}
          >
            <View style={[styles.grain, { backgroundColor: colors.poleFill }]} />
            <View
              style={[
                styles.grain,
                { backgroundColor: colors.poleFill, marginLeft: 5, marginTop: 3 },
              ]}
            />
          </Animated.View>
        )}

        {/* Total sand column + completed sand settled at bottom */}
        <Animated.View
          style={[
            styles.sandTotal,
            {
              height: sandHeight,
              backgroundColor: colors.poleTrack,
            },
          ]}
        >
          <View
            style={[
              styles.sandDone,
              {
                height: `${Math.round(doneRatio * 100)}%`,
                backgroundColor: colors.poleFill,
              },
            ]}
          />
        </Animated.View>
      </View>

      <Text
        style={[
          styles.dayLabel,
          { color: selected ? colors.accent : colors.ink },
        ]}
      >
        {dayLabel}
      </Text>
      <Text style={[styles.dayNum, { color: colors.midGray }]}>{dayNumber}</Text>
    </Pressable>
  );
}

/**
 * Weekly glass-tube sand chart with Prev/Next week navigation and tap-to-scope day.
 */
export function WeeklyParticleChart({
  tasks,
  todayIso,
  selectedDate,
  colors,
  onSelectDate,
}: WeeklyParticleChartProps) {
  const [weekOffset, setWeekOffset] = useState(0);

  const [y, m, d] = todayIso.split('-').map(Number);
  const todayDate = new Date(y, m - 1, d);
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
      label: WEEKDAY_LABELS[i],
      total: dayTasks.length,
      done: dayTasks.filter((t) => t.completed).length,
    };
  });

  const maxTotal = Math.max(1, ...days.map((day) => day.total));
  const rangeLabel = `${days[0].iso.slice(5)} – ${days[6].iso.slice(5)}`;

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
          onPress={() => setWeekOffset((w) => w - 1)}
          accessibilityRole="button"
          accessibilityLabel="Previous week"
          hitSlop={8}
          style={[styles.navBtn, { borderColor: colors.hairline }]}
        >
          <Ionicons name="chevron-back" size={16} color={colors.midGray} />
        </Pressable>

        <View style={styles.titleBlock}>
          <Text style={[styles.title, { color: colors.ink }]}>
            Weekly Sand Chart
          </Text>
          <Text style={[styles.rangeText, { color: colors.midGray }]}>
            {rangeLabel}
          </Text>
        </View>

        <Pressable
          onPress={() => setWeekOffset((w) => w + 1)}
          accessibilityRole="button"
          accessibilityLabel="Next week"
          hitSlop={8}
          style={[styles.navBtn, { borderColor: colors.hairline }]}
        >
          <Ionicons name="chevron-forward" size={16} color={colors.midGray} />
        </Pressable>
      </View>

      <View style={styles.tubesRow}>
        {days.map((day) => (
          <GlassSandTube
            key={day.iso}
            dayLabel={day.label}
            dayNumber={day.dayNumber}
            total={day.total}
            done={day.done}
            maxTotal={maxTotal}
            selected={selectedDate === day.iso}
            colors={colors}
            onPress={() => onSelectDate(day.iso)}
          />
        ))}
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
  tubesRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-end',
    paddingTop: 4,
  },
  tubeCol: {
    flex: 1,
    alignItems: 'center',
    gap: 5,
  },
  ratioText: {
    fontSize: 10,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
  },
  tube: {
    width: 26,
    height: TUBE_HEIGHT,
    borderRadius: 999,
    padding: 2,
    justifyContent: 'flex-end',
    overflow: 'hidden',
    position: 'relative',
  },
  glassHighlight: {
    position: 'absolute',
    left: 4,
    top: 6,
    bottom: 6,
    width: 3,
    borderRadius: 2,
    backgroundColor: '#ffffff',
    opacity: 0.16,
  },
  grainCluster: {
    position: 'absolute',
    top: 8,
    left: 7,
    flexDirection: 'row',
  },
  grain: {
    width: 3,
    height: 3,
    borderRadius: 1.5,
  },
  sandTotal: {
    width: '100%',
    borderRadius: 999,
    overflow: 'hidden',
    justifyContent: 'flex-end',
  },
  sandDone: {
    width: '100%',
  },
  dayLabel: {
    fontSize: 11,
    fontWeight: '600',
  },
  dayNum: {
    fontSize: 10,
    marginTop: -3,
    fontVariant: ['tabular-nums'],
  },
});
