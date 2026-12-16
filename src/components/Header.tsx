import React from 'react';
import { Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { RADII, SPACING } from '../theme/tokens';
import type { AppView, ThemeColors } from '../types/task';

interface HeaderProps {
  activeView: AppView;
  completedCount: number;
  totalCount: number;
  colors: ThemeColors;
  onOpenSettings: () => void;
  onCloseSettings: () => void;
}

const VIEW_TITLES: Record<AppView, string> = {
  tasks: 'Tasks',
  dashboard: 'Dashboard',
  settings: 'Appearance',
};

export function Header({
  activeView,
  completedCount,
  totalCount,
  colors,
  onOpenSettings,
  onCloseSettings,
}: HeaderProps) {
  const isSettings = activeView === 'settings';

  return (
    <View style={styles.container}>
      <View style={styles.leftGroup}>
        {isSettings && (
          <Pressable
            onPress={onCloseSettings}
            accessibilityRole="button"
            accessibilityLabel="Go back"
            hitSlop={10}
            style={({ pressed }) => [
              styles.iconButton,
              {
                backgroundColor: colors.paper,
                borderColor: colors.hairline,
                opacity: pressed ? 0.75 : 1,
              },
            ]}
          >
            <Ionicons name="arrow-back" size={18} color={colors.ink} />
          </Pressable>
        )}

        <View>
          <Text style={[styles.title, { color: colors.ink }]}>
            {VIEW_TITLES[activeView]}
          </Text>
          {!isSettings && (
            <Text style={[styles.subtitle, { color: colors.midGray }]}>
              {completedCount} of {totalCount} done
            </Text>
          )}
        </View>
      </View>

      {!isSettings && (
        <Pressable
          onPress={onOpenSettings}
          accessibilityRole="button"
          accessibilityLabel="Open settings"
          hitSlop={10}
          style={({ pressed }) => [
            styles.iconButton,
            {
              backgroundColor: colors.paper,
              borderColor: colors.hairline,
              opacity: pressed ? 0.75 : 1,
            },
          ]}
        >
          <Ionicons name="settings-sharp" size={19} color={colors.ink} />
        </Pressable>
      )}
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    marginBottom: SPACING.md,
  },
  leftGroup: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: SPACING.sm + 2,
  },
  title: {
    fontSize: 28,
    fontWeight: '600',
    lineHeight: 34,
    letterSpacing: -0.7,
  },
  subtitle: {
    fontSize: 14,
    lineHeight: 20,
  },
  iconButton: {
    width: 42,
    height: 42,
    borderRadius: RADII.pill + 2,
    borderWidth: 1,
    alignItems: 'center',
    justifyContent: 'center',
  },
});
