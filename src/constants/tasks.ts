import type { Task, TaskCategory, TaskPriority } from '../types/task';

export const CATEGORIES: readonly TaskCategory[] = ['Work', 'Personal', 'Design', 'Health'] as const;

export const PRIORITIES: readonly TaskPriority[] = ['Low', 'Medium', 'High'] as const;

export const PRIORITY_RANK: Record<TaskPriority, number> = {
  High: 0,
  Medium: 1,
  Low: 2,
};

export const WEEKDAYS = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'] as const;

export const MAX_TASK_LENGTH = 160;
export const CHAR_COUNTER_THRESHOLD = 130;
export const UNDO_TIMEOUT_MS = 3500;

/** Formats a Date as local YYYY-MM-DD without UTC timezone drift. */
export function formatIsoDate(date: Date): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function parseIsoDate(iso: string): Date {
  const [y, m, d] = iso.split('-').map(Number);
  return new Date(y, m - 1, d);
}

export function formatShortDate(iso: string): string {
  return iso.slice(5);
}

const MS_PER_WEEK = 7 * 24 * 60 * 60 * 1000;

export function addDaysIso(baseIso: string, offsetDays: number): string {
  const base = parseIsoDate(baseIso);
  return formatIsoDate(
    new Date(base.getFullYear(), base.getMonth(), base.getDate() + offsetDays),
  );
}

/** Returns the Sunday YYYY-MM-DD of the week containing `iso`. */
export function getWeekSundayIso(iso: string): string {
  const date = parseIsoDate(iso);
  return formatIsoDate(
    new Date(date.getFullYear(), date.getMonth(), date.getDate() - date.getDay()),
  );
}

export interface DaySummary {
  total: number;
  completed: number;
  active: number;
  tasks: Task[];
}

export type DailyIndex = ReadonlyMap<string, DaySummary>;

/** Indexes Tasks by dueDate in a single pass for O(1) Dashboard day lookups. */
export function indexTasksByDate(tasks: readonly Task[]): DailyIndex {
  const map = new Map<string, DaySummary>();
  for (const task of tasks) {
    const existing = map.get(task.dueDate);
    if (existing) {
      existing.total += 1;
      if (task.completed) existing.completed += 1;
      else existing.active += 1;
      existing.tasks.push(task);
    } else {
      map.set(task.dueDate, {
        total: 1,
        completed: task.completed ? 1 : 0,
        active: task.completed ? 0 : 1,
        tasks: [task],
      });
    }
  }
  return map;
}

/** Exact DST-safe integer week difference between `targetIso`'s Sunday and `baseIso`'s Sunday. */
export function getWeekOffset(targetIso: string, baseIso: string): number {
  const toUtcSundayMs = (d: Date) =>
    Date.UTC(d.getFullYear(), d.getMonth(), d.getDate() - d.getDay());
  return Math.round(
    (toUtcSundayMs(parseIsoDate(targetIso)) - toUtcSundayMs(parseIsoDate(baseIso))) /
      MS_PER_WEEK,
  );
}

export function getTodayIso(): string {
  return formatIsoDate(new Date());
}

/**
 * Seeds realistic sample tasks anchored relative to today so the SloshGauge,
 * WeeklyParticleChart, and CalendarGrid are immediately populated on first launch.
 */
export function createInitialTasks(todayIso: string = getTodayIso()): Task[] {
  const twoDaysAgo = addDaysIso(todayIso, -2);
  const yesterday = addDaysIso(todayIso, -1);
  const inTwoDays = addDaysIso(todayIso, 2);

  return [
    {
      id: 'seed-1',
      description: 'Review Chapter One tech screen requirements',
      completed: true,
      category: 'Work',
      priority: 'High',
      dueDate: twoDaysAgo,
      createdAt: 1,
    },
    {
      id: 'seed-2',
      description: 'Finalize design system tokens',
      completed: true,
      category: 'Design',
      priority: 'Medium',
      dueDate: twoDaysAgo,
      createdAt: 2,
    },
    {
      id: 'seed-3',
      description: 'Morning mobility & stretch',
      completed: true,
      category: 'Health',
      priority: 'Low',
      dueDate: yesterday,
      createdAt: 3,
    },
    {
      id: 'seed-4',
      description: 'Draft component prop interfaces',
      completed: false,
      category: 'Work',
      priority: 'High',
      dueDate: yesterday,
      createdAt: 4,
    },
    {
      id: 'seed-5',
      description: 'Integrate ContextMeter & SloshGauge',
      completed: true,
      category: 'Design',
      priority: 'High',
      dueDate: todayIso,
      createdAt: 5,
    },
    {
      id: 'seed-6',
      description: 'Add SpringCheck completion animation',
      completed: false,
      category: 'Work',
      priority: 'High',
      dueDate: todayIso,
      createdAt: 6,
    },
    {
      id: 'seed-7',
      description: 'Evening 30-minute run',
      completed: false,
      category: 'Health',
      priority: 'Low',
      dueDate: todayIso,
      createdAt: 7,
    },
    {
      id: 'seed-8',
      description: 'Write Jest component tests',
      completed: false,
      category: 'Work',
      priority: 'Medium',
      dueDate: inTwoDays,
      createdAt: 8,
    },
  ];
}
