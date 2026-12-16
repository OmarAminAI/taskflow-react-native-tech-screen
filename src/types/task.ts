/**
 * Core domain types for the Task Manager application.
 * Canonical terms match the project domain glossary (Task, Active, Completed, Category, Priority).
 */

export type TaskCategory = 'Work' | 'Personal' | 'Design' | 'Health';

export type TaskPriority = 'Low' | 'Medium' | 'High';

export interface Task {
  id: string;
  description: string;
  completed: boolean;
  category: TaskCategory;
  priority: TaskPriority;
  /** ISO calendar date (YYYY-MM-DD) used for Today's SloshGauge, Weekly Chart, and Calendar poles. */
  dueDate: string;
  createdAt: number;
}

export type AppView = 'tasks' | 'dashboard' | 'settings';

export type TaskFilter = 'all' | 'active' | 'done';

export type SortOption = 'newest' | 'priority' | 'dueDate';

export type ColorMode = 'system' | 'dark' | 'light';

export type ThemeId =
  | 'dusk'
  | 'ember'
  | 'monochrome'
  | 'catppuccin'
  | 'nord'
  | 'rosepine'
  | 'solarized'
  | 'dracula'
  | 'everforest';

export interface PendingUndo {
  task: Task;
  index: number;
}

export interface ThemePreset {
  id: ThemeId;
  name: string;
  primary: string;
  secondary: string;
  darkBg: string;
  darkCard: string;
  lightBg: string;
  lightCard: string;
}

export interface ThemeColors {
  isDark: boolean;
  canvas: string;
  paper: string;
  surfaceAlt: string;
  ink: string;
  midGray: string;
  hairline: string;
  accent: string;
  accentFg: string;
  danger: string;
  poleFill: string;
  poleTrack: string;
  categories: Record<TaskCategory, string>;
}
