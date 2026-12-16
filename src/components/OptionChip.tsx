import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { RADII } from '../theme/tokens';
import type { ThemeColors } from '../types/task';

interface OptionChipProps {
  label: string;
  selected: boolean;
  dotColor?: string;
  bold?: boolean;
  colors: ThemeColors;
  onPress: () => void;
}

/** Shared pill chip used across TaskInput drawers and FilterBar. */
export function OptionChip({
  label,
  selected,
  dotColor,
  bold = false,
  colors,
  onPress,
}: OptionChipProps) {
  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="button"
      accessibilityState={{ selected }}
      style={[
        styles.chip,
        {
          backgroundColor: selected ? colors.accent : 'transparent',
          borderColor: selected ? colors.accent : colors.hairline,
        },
      ]}
    >
      {dotColor && <View style={[styles.dot, { backgroundColor: dotColor }]} />}
      <Text
        style={[
          styles.text,
          {
            color: selected
              ? colors.accentFg
              : dotColor || bold
                ? colors.ink
                : colors.midGray,
            fontWeight: bold ? '600' : '500',
          },
        ]}
      >
        {label}
      </Text>
    </Pressable>
  );
}

const styles = StyleSheet.create({
  chip: {
    paddingHorizontal: 10,
    paddingVertical: 5,
    borderRadius: RADII.pill,
    borderWidth: 1,
    flexDirection: 'row',
    alignItems: 'center',
    gap: 6,
  },
  dot: {
    width: 6,
    height: 6,
    borderRadius: 3,
  },
  text: {
    fontSize: 12,
  },
});
