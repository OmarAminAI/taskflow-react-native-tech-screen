import React, { useState } from 'react';
import {
  Modal,
  Pressable,
  StyleSheet,
  Switch,
  Text,
  View,
} from 'react-native';
import { RADII, SPACING, THEME_PRESETS } from '../theme/tokens';
import type { ColorMode, ThemeColors, ThemeId } from '../types/task';

interface SettingsViewProps {
  colorMode: ColorMode;
  themeId: ThemeId;
  pureBlack: boolean;
  hapticsEnabled: boolean;
  completedCount: number;
  totalCount: number;
  colors: ThemeColors;
  onChangeColorMode: (mode: ColorMode) => void;
  onChangeThemeId: (id: ThemeId) => void;
  onTogglePureBlack: () => void;
  onToggleHaptics: () => void;
  onClearCompleted: () => void;
  onClearAll: () => void;
}

type ConfirmAction = 'completed' | 'all';

const MODES: readonly { id: ColorMode; label: string }[] = [
  { id: 'system', label: 'System' },
  { id: 'dark', label: 'Dark' },
  { id: 'light', label: 'Light' },
];

export function SettingsView({
  colorMode,
  themeId,
  pureBlack,
  hapticsEnabled,
  completedCount,
  totalCount,
  colors,
  onChangeColorMode,
  onChangeThemeId,
  onTogglePureBlack,
  onToggleHaptics,
  onClearCompleted,
  onClearAll,
}: SettingsViewProps) {
  const [confirmAction, setConfirmAction] = useState<ConfirmAction>('completed');
  const [modalVisible, setModalVisible] = useState(false);

  const openConfirmModal = (action: ConfirmAction) => {
    setConfirmAction(action);
    setModalVisible(true);
  };

  const closeConfirmModal = () => {
    setModalVisible(false);
  };

  const handleConfirm = () => {
    if (confirmAction === 'completed') {
      onClearCompleted();
    } else {
      onClearAll();
    }
    setModalVisible(false);
  };

  const activeThumb =
    colors.accent.toLowerCase() === '#fafafa' ? '#111111' : '#ffffff';

  const modalTitle =
    confirmAction === 'completed'
      ? 'Clear completed tasks?'
      : 'Clear all tasks?';
  const modalBody =
    confirmAction === 'completed'
      ? `This will permanently remove ${completedCount} completed ${
          completedCount === 1 ? 'task' : 'tasks'
        }.`
      : 'This will permanently remove all tasks from your list.';

  return (
    <View style={styles.container}>
      {/* Mode (System | Dark | Light) */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.midGray }]}>
          MODE
        </Text>
        <View
          accessibilityRole="radiogroup"
          style={[
            styles.modeTrack,
            {
              backgroundColor: colors.paper,
              borderColor: colors.hairline,
            },
          ]}
        >
          {MODES.map((m) => {
            const selected = colorMode === m.id;
            return (
              <Pressable
                key={m.id}
                onPress={() => onChangeColorMode(m.id)}
                accessibilityRole="radio"
                accessibilityState={{ checked: selected }}
                style={[
                  styles.modePill,
                  {
                    backgroundColor: selected ? colors.accent : 'transparent',
                  },
                ]}
              >
                <Text
                  style={[
                    styles.modeText,
                    { color: selected ? colors.accentFg : colors.midGray },
                  ]}
                >
                  {selected ? `✓ ${m.label}` : m.label}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* 3x3 Theme Grid */}
      <View style={styles.section}>
        <Text style={[styles.sectionTitle, { color: colors.midGray }]}>
          THEME
        </Text>
        <View style={styles.themeGrid}>
          {THEME_PRESETS.map((preset) => {
            const active = preset.id === themeId;
            return (
              <Pressable
                key={preset.id}
                onPress={() => onChangeThemeId(preset.id)}
                accessibilityRole="radio"
                accessibilityLabel={preset.name}
                accessibilityState={{ checked: active }}
                style={({ pressed }) => [
                  styles.themeCard,
                  {
                    backgroundColor: colors.paper,
                    borderColor: active ? colors.accent : colors.hairline,
                    borderWidth: active ? 1.5 : 1,
                    transform: [{ scale: pressed ? 0.96 : 1 }],
                  },
                ]}
              >
                <View style={styles.swatchRow}>
                  <View
                    style={[
                      styles.primaryCircle,
                      { backgroundColor: preset.primary },
                    ]}
                  />
                  <View
                    style={[
                      styles.secondaryDot,
                      { backgroundColor: preset.secondary },
                    ]}
                  />
                </View>
                <Text
                  numberOfLines={1}
                  style={[styles.themeName, { color: colors.ink }]}
                >
                  {active ? `✓ ${preset.name}` : preset.name}
                </Text>
              </Pressable>
            );
          })}
        </View>
      </View>

      {/* Toggles */}
      <View
        style={[
          styles.card,
          {
            backgroundColor: colors.paper,
            borderColor: colors.hairline,
          },
        ]}
      >
        <View style={styles.toggleRow}>
          <View style={styles.toggleCopy}>
            <Text style={[styles.rowTitle, { color: colors.ink }]}>
              Pure black (AMOLED)
            </Text>
            <Text style={[styles.rowSub, { color: colors.midGray }]}>
              Dark mode only
            </Text>
          </View>
          <Switch
            value={pureBlack}
            onValueChange={onTogglePureBlack}
            accessibilityLabel="Pure black AMOLED"
            trackColor={{ false: colors.hairline, true: colors.accent }}
            thumbColor={pureBlack ? activeThumb : '#a1a1aa'}
            {...({ activeThumbColor: activeThumb } as object)}
          />
        </View>

        <View style={[styles.divider, { backgroundColor: colors.hairline }]} />

        <View style={styles.toggleRow}>
          <View style={styles.toggleCopy}>
            <Text style={[styles.rowTitle, { color: colors.ink }]}>Haptics</Text>
            <Text style={[styles.rowSub, { color: colors.midGray }]}>
              A light tick when the navigation pill snaps
            </Text>
          </View>
          <Switch
            value={hapticsEnabled}
            onValueChange={onToggleHaptics}
            accessibilityLabel="Haptics"
            trackColor={{ false: colors.hairline, true: colors.accent }}
            thumbColor={hapticsEnabled ? activeThumb : '#a1a1aa'}
            {...({ activeThumbColor: activeThumb } as object)}
          />
        </View>
      </View>

      {/* Clear Data */}
      <View
        style={[
          styles.card,
          {
            backgroundColor: colors.paper,
            borderColor: colors.hairline,
          },
        ]}
      >
        <Text style={[styles.sectionTitle, { color: colors.midGray }]}>
          DATA
        </Text>

        <Pressable
          onPress={() => openConfirmModal('completed')}
          disabled={completedCount === 0}
          accessibilityRole="button"
          accessibilityLabel="Clear completed tasks"
          accessibilityState={{ disabled: completedCount === 0 }}
          style={[
            styles.actionRow,
            {
              borderColor: colors.hairline,
              opacity: completedCount === 0 ? 0.45 : 1,
            },
          ]}
        >
          <Text style={[styles.actionText, { color: colors.ink }]}>
            Clear completed tasks
          </Text>
          <Text style={[styles.actionMeta, { color: colors.midGray }]}>
            {completedCount}
          </Text>
        </Pressable>

        <Pressable
          onPress={() => openConfirmModal('all')}
          disabled={totalCount === 0}
          accessibilityRole="button"
          accessibilityLabel="Clear all tasks"
          accessibilityState={{ disabled: totalCount === 0 }}
          style={[
            styles.actionRow,
            {
              borderColor: colors.hairline,
              opacity: totalCount === 0 ? 0.45 : 1,
            },
          ]}
        >
          <Text style={[styles.actionText, { color: colors.danger }]}>
            Clear all tasks
          </Text>
          <Text style={[styles.actionMeta, { color: colors.danger }]}>
            Reset
          </Text>
        </Pressable>
      </View>

      {/* Credits */}
      <View
        style={[
          styles.creditsCard,
          {
            backgroundColor: colors.paper,
            borderColor: colors.hairline,
          },
        ]}
      >
        <Text style={[styles.creditsText, { color: colors.ink }]}>
          all Credits to Omar Amin
        </Text>
      </View>

      {/* Confirmation Popup Modal */}
      <Modal
        visible={modalVisible}
        transparent
        animationType="fade"
        onRequestClose={closeConfirmModal}
      >
        <View accessibilityViewIsModal style={styles.modalBackdrop}>
          <Pressable
            style={styles.backdropDismiss}
            onPress={closeConfirmModal}
            accessibilityRole="button"
            accessibilityLabel="Dismiss confirmation"
          />
          <View
            style={[
              styles.modalCard,
              {
                backgroundColor: colors.paper,
                borderColor: colors.hairline,
              },
            ]}
          >
            <Text style={[styles.modalTitle, { color: colors.ink }]}>
              {modalTitle}
            </Text>
            <Text style={[styles.modalBody, { color: colors.midGray }]}>
              {modalBody}
            </Text>

            <View style={styles.modalActions}>
              <Pressable
                onPress={closeConfirmModal}
                accessibilityRole="button"
                accessibilityLabel="Cancel clear"
                style={[
                  styles.modalBtn,
                  {
                    backgroundColor: colors.surfaceAlt,
                    borderColor: colors.hairline,
                  },
                ]}
              >
                <Text style={[styles.modalBtnText, { color: colors.ink }]}>
                  Cancel
                </Text>
              </Pressable>

              <Pressable
                onPress={handleConfirm}
                accessibilityRole="button"
                accessibilityLabel="Confirm clear"
                style={[
                  styles.modalBtn,
                  {
                    backgroundColor: colors.danger,
                    borderColor: colors.danger,
                  },
                ]}
              >
                <Text style={[styles.modalBtnText, { color: '#ffffff' }]}>
                  Clear
                </Text>
              </Pressable>
            </View>
          </View>
        </View>
      </Modal>
    </View>
  );
}

const styles = StyleSheet.create({
  container: {
    gap: SPACING.lg,
  },
  section: {
    gap: SPACING.sm,
  },
  sectionTitle: {
    fontSize: 11,
    fontWeight: '700',
    letterSpacing: 0.5,
  },
  modeTrack: {
    flexDirection: 'row',
    padding: 4,
    borderRadius: RADII.interactive + 2,
    borderWidth: 1,
    gap: 4,
  },
  modePill: {
    flex: 1,
    paddingVertical: 8,
    borderRadius: RADII.pill + 2,
    alignItems: 'center',
  },
  modeText: {
    fontSize: 13,
    fontWeight: '600',
  },
  themeGrid: {
    flexDirection: 'row',
    flexWrap: 'wrap',
    gap: SPACING.sm,
  },
  themeCard: {
    width: '31.5%',
    height: 76,
    borderRadius: RADII.interactive - 2,
    padding: SPACING.sm + 2,
    justifyContent: 'space-between',
  },
  swatchRow: {
    flexDirection: 'row',
    justifyContent: 'space-between',
    alignItems: 'flex-start',
  },
  primaryCircle: {
    width: 26,
    height: 26,
    borderRadius: 13,
  },
  secondaryDot: {
    width: 10,
    height: 10,
    borderRadius: 5,
  },
  themeName: {
    fontSize: 11,
    fontWeight: '600',
  },
  card: {
    borderRadius: RADII.card,
    borderWidth: 1,
    padding: SPACING.md + 2,
    gap: SPACING.md,
  },
  toggleRow: {
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
    gap: SPACING.md,
  },
  toggleCopy: {
    flex: 1,
    gap: 2,
  },
  rowTitle: {
    fontSize: 14,
    fontWeight: '500',
  },
  rowSub: {
    fontSize: 11,
  },
  divider: {
    height: 1,
  },
  actionRow: {
    borderRadius: RADII.pill,
    borderWidth: 1,
    paddingHorizontal: SPACING.md,
    paddingVertical: SPACING.sm + 3,
    flexDirection: 'row',
    alignItems: 'center',
    justifyContent: 'space-between',
  },
  actionText: {
    fontSize: 13,
    fontWeight: '600',
  },
  actionMeta: {
    fontSize: 12,
    fontWeight: '500',
  },
  creditsCard: {
    borderRadius: RADII.card,
    borderWidth: 1,
    padding: SPACING.lg,
    alignItems: 'center',
  },
  creditsText: {
    fontSize: 13,
    fontWeight: '600',
  },
  modalBackdrop: {
    flex: 1,
    backgroundColor: 'rgba(0,0,0,0.5)',
    alignItems: 'center',
    justifyContent: 'center',
    padding: SPACING.xl,
  },
  backdropDismiss: {
    position: 'absolute',
    top: 0,
    right: 0,
    bottom: 0,
    left: 0,
  },
  modalCard: {
    width: '100%',
    maxWidth: 360,
    borderRadius: RADII.card,
    borderWidth: 1,
    padding: SPACING.xl,
    gap: SPACING.md,
  },
  modalTitle: {
    fontSize: 18,
    fontWeight: '600',
    letterSpacing: -0.3,
  },
  modalBody: {
    fontSize: 14,
    lineHeight: 20,
  },
  modalActions: {
    flexDirection: 'row',
    gap: SPACING.sm,
    marginTop: SPACING.xs,
  },
  modalBtn: {
    flex: 1,
    paddingVertical: SPACING.sm + 3,
    borderRadius: RADII.interactive,
    borderWidth: 1,
    alignItems: 'center',
  },
  modalBtnText: {
    fontSize: 14,
    fontWeight: '600',
  },
});
