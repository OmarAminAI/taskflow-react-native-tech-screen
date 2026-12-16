import type { ColorMode, TaskCategory, ThemeColors, ThemeId, ThemePreset } from '../types/task';

/**
 * Nine curated theme presets supporting Light, Dark, and Pure Black (AMOLED) modes.
 * Each preset provides a signature accent & calendar pole color.
 */
export const THEME_PRESETS: readonly ThemePreset[] = [
  { id: 'dusk', name: 'Dusk', primary: '#c4b5fd', secondary: '#86efac', darkBg: '#13111c', darkCard: '#1d1a29', lightBg: '#f5f3ff', lightCard: '#ffffff' },
  { id: 'ember', name: 'Ember', primary: '#fb923c', secondary: '#5eead4', darkBg: '#14100d', darkCard: '#1f1914', lightBg: '#fff7ed', lightCard: '#ffffff' },
  { id: 'monochrome', name: 'Monochrome', primary: '#e4e4e7', secondary: '#a1a1aa', darkBg: '#0a0a0a', darkCard: '#171717', lightBg: '#f5f5f5', lightCard: '#ffffff' },
  { id: 'catppuccin', name: 'Catppuccin', primary: '#cba6f7', secondary: '#a6e3a1', darkBg: '#11111b', darkCard: '#1e1e2e', lightBg: '#eff1f5', lightCard: '#ffffff' },
  { id: 'nord', name: 'Nord', primary: '#88c0d0', secondary: '#a3be8c', darkBg: '#242933', darkCard: '#2e3440', lightBg: '#eceff4', lightCard: '#ffffff' },
  { id: 'rosepine', name: 'Rosé Pine', primary: '#ebbcba', secondary: '#9ccfd8', darkBg: '#191724', darkCard: '#1f1d2e', lightBg: '#faf4ed', lightCard: '#ffffff' },
  { id: 'solarized', name: 'Solarized', primary: '#268bd2', secondary: '#859900', darkBg: '#002b36', darkCard: '#073642', lightBg: '#fdf6e3', lightCard: '#ffffff' },
  { id: 'dracula', name: 'Dracula', primary: '#bd93f9', secondary: '#50fa7b', darkBg: '#1e1f29', darkCard: '#282a36', lightBg: '#f8f8f2', lightCard: '#ffffff' },
  { id: 'everforest', name: 'Everforest', primary: '#a7c080', secondary: '#e69875', darkBg: '#1e2326', darkCard: '#272e33', lightBg: '#f3f5ed', lightCard: '#ffffff' },
] as const;

const CATEGORY_COLORS_DARK: Record<TaskCategory, string> = {
  Work: '#60a5fa',
  Personal: '#fbbf24',
  Design: '#c084fc',
  Health: '#34d399',
};

const CATEGORY_COLORS_LIGHT: Record<TaskCategory, string> = {
  Work: '#2563eb',
  Personal: '#d97706',
  Design: '#7c3aed',
  Health: '#059669',
};

export function resolveThemeColors(
  themeId: ThemeId,
  colorMode: ColorMode,
  systemScheme: string | null | undefined,
  pureBlack: boolean,
): ThemeColors {
  const preset = THEME_PRESETS.find((p) => p.id === themeId) ?? THEME_PRESETS[0];
  const isDark =
    colorMode === 'dark' || (colorMode === 'system' && systemScheme === 'dark');

  const canvas = isDark ? (pureBlack ? '#000000' : preset.darkBg) : preset.lightBg;
  const paper = isDark ? (pureBlack ? '#0c0c0e' : preset.darkCard) : preset.lightCard;
  const isMono = preset.id === 'monochrome';

  const accent = isMono ? (isDark ? '#fafafa' : '#171717') : preset.primary;
  const accentFg = isDark ? '#111111' : isMono ? '#fafafa' : '#111111';
  const poleFill = isMono ? (isDark ? '#22c55e' : '#16a34a') : preset.primary;

  return {
    isDark,
    canvas,
    paper,
    surfaceAlt: isDark ? 'rgba(255,255,255,0.05)' : 'rgba(10,10,10,0.04)',
    ink: isDark ? '#fafafa' : '#0a0a0a',
    midGray: isDark ? '#a1a1aa' : '#737373',
    hairline: isDark ? 'rgba(255,255,255,0.11)' : 'rgba(10,10,10,0.09)',
    accent,
    accentFg,
    danger: isDark ? '#ef4444' : '#e7000b',
    poleFill,
    poleTrack: isDark ? '#27272a' : '#e4e4e7',
    categories: isDark ? CATEGORY_COLORS_DARK : CATEGORY_COLORS_LIGHT,
  };
}

export const SPACING = {
  xs: 4,
  sm: 8,
  md: 12,
  lg: 16,
  xl: 20,
  xxl: 24,
} as const;

export const RADII = {
  card: 24,
  interactive: 18,
  pill: 14,
  checkbox: 9,
} as const;

export const MAX_CONTAINER_WIDTH = 560;
