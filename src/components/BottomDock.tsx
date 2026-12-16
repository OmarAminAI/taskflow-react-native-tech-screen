import React, { useEffect, useRef } from 'react';
import { Animated, Pressable, StyleSheet, Text, View } from 'react-native';
import { Ionicons } from '@expo/vector-icons';
import { SPACING } from '../theme/tokens';
import type { ThemeColors } from '../types/task';

export type DockTab = 'tasks' | 'dashboard';

interface BottomDockProps {
  activeTab: DockTab;
  colors: ThemeColors;
  onSelectTab: (tab: DockTab) => void;
}

const DOCK_ITEMS: readonly {
  key: DockTab;
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  expandedWidth: number;
}[] = [
  { key: 'tasks', label: 'Tasks', icon: 'home', expandedWidth: 110 },
  { key: 'dashboard', label: 'Dashboard', icon: 'grid', expandedWidth: 132 },
];

function DockPillButton({
  label,
  icon,
  active,
  expandedWidth,
  colors,
  onPress,
}: {
  label: string;
  icon: keyof typeof Ionicons.glyphMap;
  active: boolean;
  expandedWidth: number;
  colors: ThemeColors;
  onPress: () => void;
}) {
  const widthAnim = useRef(new Animated.Value(active ? expandedWidth : 46)).current;

  useEffect(() => {
    Animated.spring(widthAnim, {
      toValue: active ? expandedWidth : 46,
      friction: 7,
      tension: 110,
      useNativeDriver: false,
    }).start();
  }, [active, expandedWidth, widthAnim]);

  return (
    <Pressable
      onPress={onPress}
      accessibilityRole="tab"
      accessibilityLabel={label}
      accessibilityState={{ selected: active }}
    >
      <Animated.View
        style={[
          styles.pillButton,
          {
            width: widthAnim,
            backgroundColor: active ? colors.accent : 'transparent',
          },
        ]}
      >
        <Ionicons
          name={icon}
          size={18}
          color={active ? colors.accentFg : colors.midGray}
        />
        {active && (
          <Text
            numberOfLines={1}
            style={[styles.pillLabel, { color: colors.accentFg }]}
          >
            {label}
          </Text>
        )}
      </Animated.View>
    </Pressable>
  );
}

/**
 * Floating bottom navigation pill inspired by RubberSegment & Material You docks.
 * Inactive tabs render icon-only; the active tab expands to show icon + label.
 */
export function BottomDock({ activeTab, colors, onSelectTab }: BottomDockProps) {
  return (
    <View pointerEvents="box-none" style={styles.dockWrapper}>
      <View
        accessibilityRole="tablist"
        style={[
          styles.track,
          {
            backgroundColor: colors.paper,
            borderColor: colors.hairline,
          },
        ]}
      >
        {DOCK_ITEMS.map((item) => (
          <DockPillButton
            key={item.key}
            label={item.label}
            icon={item.icon}
            active={activeTab === item.key}
            expandedWidth={item.expandedWidth}
            colors={colors}
            onPress={() => onSelectTab(item.key)}
          />
        ))}
      </View>
    </View>
  );
}

const styles = StyleSheet.create({
  dockWrapper: {
    position: 'absolute',
    left: 0,
    right: 0,
    bottom: SPACING.lg,
    alignItems: 'center',
    zIndex: 20,
  },
  track: {
    flexDirection: 'row',
    alignItems: 'center',
    gap: 4,
    padding: 6,
    borderRadius: 999,
    borderWidth: 1,
    shadowColor: '#000000',
    shadowOpacity: 0.16,
    shadowRadius: 14,
    shadowOffset: { width: 0, height: 6 },
    elevation: 6,
  },
  pillButton: {
    height: 40,
    borderRadius: 999,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'center',
    gap: 7,
    overflow: 'hidden',
  },
  pillLabel: {
    fontSize: 13,
    fontWeight: '600',
  },
});
