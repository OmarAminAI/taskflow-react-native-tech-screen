import React, { useState } from 'react';
import {
  LayoutAnimation,
  Pressable,
  StyleSheet,
  Text,
  TextInput,
  View,
} from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import {
  addDaysIso,
  CATEGORIES,
  CHAR_COUNTER_THRESHOLD,
  MAX_TASK_LENGTH,
  PRIORITIES,
} from '../constants/tasks';
import { RADII, SPACING } from '../theme/tokens';
import type { TaskCategory, TaskPriority, ThemeColors } from '../types/task';

interface TaskInputProps {
  todayIso: string;
  colors: ThemeColors;
  onAddTask: (
    description: string,
    category: TaskCategory,
    priority: TaskPriority,
    dueDate: string,
  ) => void;
}

type InputDrawer = 'tags' | 'date' | null;

export function TaskInput({ todayIso, colors, onAddTask }: TaskInputProps) {
  const [text, setText] = useState('');
  const [category, setCategory] = useState<TaskCategory>('Personal');
  const [priority, setPriority] = useState<TaskPriority>('Medium');
  const [dueDate, setDueDate] = useState<string>(todayIso);
  const [openDrawer, setOpenDrawer] = useState<InputDrawer>(null);

  const trimmed = text.trim();
  const canSubmit = trimmed.length > 0;
  const showCounter = text.length >= CHAR_COUNTER_THRESHOLD;

  const quickDates = [
    { label: 'Today', value: todayIso },
    { label: 'Tomorrow', value: addDaysIso(todayIso, 1) },
    { label: '+2 Days', value: addDaysIso(todayIso, 2) },
    { label: '+3 Days', value: addDaysIso(todayIso, 3) },
  ];

  const toggleDrawer = (target: Exclude<InputDrawer, null>) => {
    LayoutAnimation.configureNext(LayoutAnimation.Presets.easeInEaseOut);
    setOpenDrawer((prev) => (prev === target ? null : target));
  };

  const handleSubmit = () => {
    if (!canSubmit) return;
    onAddTask(trimmed.slice(0, MAX_TASK_LENGTH), category, priority, dueDate);
    setText('');
    setDueDate(todayIso);
    setOpenDrawer(null);
  };

  const hasCustomDate = dueDate !== todayIso;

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
      <View style={styles.inputRow}>
        <TextInput
          value={text}
          onChangeText={setText}
          placeholder="Add a new task..."
          placeholderTextColor={colors.midGray}
          maxLength={MAX_TASK_LENGTH}
          returnKeyType="done"
          onSubmitEditing={handleSubmit}
          accessibilityLabel="New task description"
          style={[styles.input, { color: colors.ink }]}
        />

        {showCounter && (
          <Text style={[styles.counter, { color: colors.midGray }]}>
            {text.length}/{MAX_TASK_LENGTH}
          </Text>
        )}

        <Pressable
          onPress={() => toggleDrawer('tags')}
          accessibilityRole="button"
          accessibilityLabel="Select tags and priority"
          accessibilityState={{ expanded: openDrawer === 'tags' }}
          hitSlop={8}
          style={[
            styles.iconPill,
            {
              backgroundColor: openDrawer === 'tags' ? colors.accent : 'transparent',
              borderColor: openDrawer === 'tags' ? colors.accent : colors.hairline,
            },
          ]}
        >
          <Ionicons
            name="pricetag-outline"
            size={15}
            color={openDrawer === 'tags' ? colors.accentFg : colors.midGray}
          />
        </Pressable>

        <Pressable
          onPress={() => toggleDrawer('date')}
          accessibilityRole="button"
          accessibilityLabel="Select due date"
          accessibilityState={{ expanded: openDrawer === 'date' }}
          hitSlop={8}
          style={[
            styles.datePill,
            {
              backgroundColor:
                openDrawer === 'date' || hasCustomDate ? colors.accent : 'transparent',
              borderColor:
                openDrawer === 'date' || hasCustomDate ? colors.accent : colors.hairline,
            },
          ]}
        >
          <Ionicons
            name="calendar-outline"
            size={15}
            color={
              openDrawer === 'date' || hasCustomDate ? colors.accentFg : colors.midGray
            }
          />
          {hasCustomDate && (
            <Text style={[styles.dateBadgeText, { color: colors.accentFg }]}>
              {dueDate.slice(5)}
            </Text>
          )}
        </Pressable>

        <Pressable
          onPress={handleSubmit}
          disabled={!canSubmit}
          accessibilityRole="button"
          accessibilityLabel="Add task"
          accessibilityState={{ disabled: !canSubmit }}
          style={({ pressed }) => [
            styles.addButton,
            {
              backgroundColor: colors.accent,
              opacity: !canSubmit ? 0.35 : pressed ? 0.85 : 1,
            },
          ]}
        >
          <Text style={[styles.addButtonText, { color: colors.accentFg }]}>Add</Text>
        </Pressable>
      </View>

      {openDrawer === 'tags' && (
        <View style={[styles.drawer, { borderTopColor: colors.hairline }]}>
          <Text style={[styles.drawerLabel, { color: colors.midGray }]}>
            TAGS & PRIORITY
          </Text>
          <View style={styles.chipGroup}>
            {CATEGORIES.map((cat) => {
              const active = category === cat;
              return (
                <Pressable
                  key={cat}
                  onPress={() => setCategory(cat)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? colors.accent : 'transparent',
                      borderColor: active ? colors.accent : colors.hairline,
                    },
                  ]}
                >
                  <View
                    style={[
                      styles.chipDot,
                      { backgroundColor: colors.categories[cat] },
                    ]}
                  />
                  <Text
                    style={[
                      styles.chipText,
                      { color: active ? colors.accentFg : colors.ink },
                    ]}
                  >
                    {cat}
                  </Text>
                </Pressable>
              );
            })}
          </View>

          <View style={styles.chipGroup}>
            {PRIORITIES.map((pri) => {
              const active = priority === pri;
              return (
                <Pressable
                  key={pri}
                  onPress={() => setPriority(pri)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? colors.accent : 'transparent',
                      borderColor: active ? colors.accent : colors.hairline,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: active ? colors.accentFg : colors.midGray },
                    ]}
                  >
                    {pri}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}

      {openDrawer === 'date' && (
        <View style={[styles.drawer, { borderTopColor: colors.hairline }]}>
          <Text style={[styles.drawerLabel, { color: colors.midGray }]}>
            DUE DATE (DEFAULTS TO TODAY)
          </Text>
          <View style={styles.chipGroup}>
            {quickDates.map((qd) => {
              const active = dueDate === qd.value;
              return (
                <Pressable
                  key={qd.value}
                  onPress={() => setDueDate(qd.value)}
                  accessibilityRole="button"
                  accessibilityState={{ selected: active }}
                  style={[
                    styles.chip,
                    {
                      backgroundColor: active ? colors.accent : 'transparent',
                      borderColor: active ? colors.accent : colors.hairline,
                    },
                  ]}
                >
                  <Text
                    style={[
                      styles.chipText,
                      { color: active ? colors.accentFg : colors.ink },
                    ]}
                  >
                    {qd.label}
                  </Text>
                </Pressable>
              );
            })}
          </View>
        </View>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  card: {
    borderRadius: RADII.interactive + 2,
    borderWidth: 1,
    padding: SPACING.sm + 2,
    paddingLeft: SPACING.md + 2,
  },
  inputRow: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm,
  },
  input: {
    flex: 1,
    fontSize: 15,
    lineHeight: 22,
    paddingVertical: 6,
    minWidth: 0,
  },
  counter: {
    fontSize: 12,
    fontWeight: '500',
    fontVariant: ['tabular-nums'],
  },
  iconPill: {
    width: 34,
    height: 34,
    borderRadius: RADII.pill,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
  datePill: {
    height: 34,
    paddingHorizontal: 9,
    borderRadius: RADII.pill,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
  },
  dateBadgeText: {
    fontSize: 11,
    fontWeight: '600',
    fontVariant: ['tabular-nums'],
  },
  addButton: {
    height: 36,
    paddingHorizontal: 14,
    borderRadius: RADII.interactive,
    alignItems: 'center',
    justifyContent: 'center',
  },
  addButtonText: {
    fontSize: 14,
    fontWeight: '600',
  },
  drawer: {
    marginTop: SPACING.sm + 2,
    paddingTop: SPACING.sm + 2,
    borderTopWidth: 1,
    gap: SPACING.sm,
  },
  drawerLabel: {
    fontSize: 11,
    fontWeight: '600',
    letterSpacing: 0.4,
  },
  chipGroup: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: 6,
  },
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADII.pill,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  chipDot: {
    width: 7,
    height: 7,
    borderRadius: 4,
  },
  chipText: {
    fontSize: 12,
    fontWeight: '500',
  },
});
