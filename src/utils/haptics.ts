import * as Haptics from 'expo-haptics';

/**
 * Triggers a light tactile impact when haptics are enabled.
 * Gracefully ignores unsupported platforms (e.g. Expo Web).
 */
export function triggerLightHaptic(enabled: boolean): void {
  if (!enabled) return;
  void Haptics.impactAsync(Haptics.ImpactFeedbackStyle.Light).catch(() => undefined);
}

/**
 * Triggers a subtle selection tick when switching tabs or toggling tasks.
 */
export function triggerSelectionHaptic(enabled: boolean): void {
  if (!enabled) return;
  void Haptics.selectionAsync().catch(() => undefined);
}
