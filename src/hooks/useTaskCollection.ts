import { useCallback, useEffect, useMemo, useReducer, useRef } from 'react';
import {
  createInitialTasks,
  PRIORITY_RANK,
  UNDO_TIMEOUT_MS,
} from '../constants/tasks';
import type {
  PendingUndo,
  SortOption,
  Task,
  TaskCategory,
  TaskFilter,
  TaskPriority,
} from '../types/task';

const SORT_CYCLE: readonly SortOption[] = ['newest', 'priority', 'dueDate'];

export interface TaskCollectionState {
  tasks: Task[];
  filter: TaskFilter;
  priorityFilter: TaskPriority | null;
  categoryFilter: TaskCategory | null;
  dateFilter: string | null;
  sortBy: SortOption;
  pendingUndo: PendingUndo | null;
}

export type TaskCollectionAction =
  | { type: 'ADD_TASK'; task: Task }
  | { type: 'TOGGLE_TASK'; id: string }
  | { type: 'DELETE_TASK'; id: string }
  | { type: 'UNDO_DELETE' }
  | { type: 'DISMISS_UNDO' }
  | { type: 'CLEAR_COMPLETED' }
  | { type: 'CLEAR_ALL' }
  | { type: 'SET_FILTER'; filter: TaskFilter }
  | { type: 'TOGGLE_PRIORITY'; priority: TaskPriority }
  | { type: 'TOGGLE_CATEGORY'; category: TaskCategory }
  | { type: 'CLEAR_DATE_FILTER' }
  | { type: 'CYCLE_SORT' }
  | {
      type: 'DRILL_TO_FILTER';
      filter: TaskFilter;
      priority: TaskPriority | null;
      category: TaskCategory | null;
      date: string | null;
    };

export interface TaskCollectionFilterControls {
  filter: TaskFilter;
  sortBy: SortOption;
  priorityFilter: TaskPriority | null;
  categoryFilter: TaskCategory | null;
  dateFilter: string | null;
  onChangeFilter: (next: TaskFilter) => void;
  onCycleSort: () => void;
  onTogglePriority: (pri: TaskPriority) => void;
  onToggleCategory: (cat: TaskCategory) => void;
  onClearDateFilter: () => void;
}

/** Creates the initial Task collection and default Task Filter state. */
export function createInitialCollectionState(todayIso: string): TaskCollectionState {
  return {
    tasks: createInitialTasks(todayIso),
    filter: 'all',
    priorityFilter: null,
    categoryFilter: null,
    dateFilter: null,
    sortBy: 'newest',
    pendingUndo: null,
  };
}

/** Pure state transitions for Tasks, Task Filters, Sort Order, and Pending Undo. */
export function taskCollectionReducer(
  state: TaskCollectionState,
  action: TaskCollectionAction,
): TaskCollectionState {
  switch (action.type) {
    case 'ADD_TASK':
      return { ...state, tasks: [action.task, ...state.tasks] };

    case 'TOGGLE_TASK':
      return {
        ...state,
        tasks: state.tasks.map((task) =>
          task.id === action.id ? { ...task, completed: !task.completed } : task,
        ),
      };

    case 'DELETE_TASK': {
      const index = state.tasks.findIndex((t) => t.id === action.id);
      if (index === -1) return state;
      const removed = state.tasks[index];
      return {
        ...state,
        tasks: state.tasks.filter((t) => t.id !== action.id),
        pendingUndo: { task: removed, index },
      };
    }

    case 'UNDO_DELETE': {
      if (!state.pendingUndo) return state;
      const { task, index } = state.pendingUndo;
      const insertAt = Math.min(index, state.tasks.length);
      return {
        ...state,
        tasks: [
          ...state.tasks.slice(0, insertAt),
          task,
          ...state.tasks.slice(insertAt),
        ],
        pendingUndo: null,
      };
    }

    case 'DISMISS_UNDO':
      return state.pendingUndo ? { ...state, pendingUndo: null } : state;

    case 'CLEAR_COMPLETED': {
      if (!state.tasks.some((t) => t.completed)) return state;
      return {
        ...state,
        tasks: state.tasks.filter((t) => !t.completed),
        pendingUndo: null,
      };
    }

    case 'CLEAR_ALL':
      if (state.tasks.length === 0 && !state.pendingUndo) return state;
      return {
        ...state,
        tasks: [],
        pendingUndo: null,
      };

    case 'SET_FILTER':
      return { ...state, filter: action.filter };

    case 'TOGGLE_PRIORITY':
      return {
        ...state,
        priorityFilter:
          state.priorityFilter === action.priority ? null : action.priority,
      };

    case 'TOGGLE_CATEGORY':
      return {
        ...state,
        categoryFilter:
          state.categoryFilter === action.category ? null : action.category,
      };

    case 'CLEAR_DATE_FILTER':
      return { ...state, dateFilter: null };

    case 'CYCLE_SORT': {
      const nextIndex =
        (SORT_CYCLE.indexOf(state.sortBy) + 1) % SORT_CYCLE.length;
      return { ...state, sortBy: SORT_CYCLE[nextIndex] };
    }

    case 'DRILL_TO_FILTER':
      return {
        ...state,
        filter: action.filter,
        priorityFilter: action.priority,
        categoryFilter: action.category,
        dateFilter: action.date,
      };
  }
}

/** Derives filtered/sorted Tasks, status counts, and Today metrics from collection state. */
export function selectTaskCollectionView(
  state: TaskCollectionState,
  todayIso: string,
) {
  let completedCount = 0;
  let todayTotal = 0;
  let completedToday = 0;

  for (const task of state.tasks) {
    if (task.completed) completedCount += 1;
    if (task.dueDate === todayIso) {
      todayTotal += 1;
      if (task.completed) completedToday += 1;
    }
  }

  const counts = {
    all: state.tasks.length,
    active: state.tasks.length - completedCount,
    done: completedCount,
  };

  const filtered = state.tasks.filter((task) => {
    if (state.filter === 'active' && task.completed) return false;
    if (state.filter === 'done' && !task.completed) return false;
    if (state.priorityFilter && task.priority !== state.priorityFilter) return false;
    if (state.categoryFilter && task.category !== state.categoryFilter) return false;
    if (state.dateFilter && task.dueDate !== state.dateFilter) return false;
    return true;
  });

  const visibleTasks = [...filtered].sort((a, b) => {
    if (state.sortBy === 'priority') {
      return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
    }
    if (state.sortBy === 'dueDate') {
      return a.dueDate.localeCompare(b.dueDate);
    }
    return b.createdAt - a.createdAt;
  });

  const hasSubFilter = Boolean(
    state.priorityFilter || state.categoryFilter || state.dateFilter,
  );

  return {
    completedCount,
    counts,
    todayTotal,
    completedToday,
    visibleTasks,
    hasSubFilter,
  };
}

/**
 * Deep module owning Task collection state, multi-axis Task Filters, Sort Order,
 * and the Pending Undo expiration timer behind a narrow interface.
 */
export function useTaskCollection(
  todayIso: string,
  onFeedback?: (kind: 'light' | 'selection') => void,
) {
  const [state, dispatch] = useReducer(
    taskCollectionReducer,
    todayIso,
    createInitialCollectionState,
  );
  const stateRef = useRef(state);
  stateRef.current = state;
  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
  const feedbackRef = useRef(onFeedback);
  feedbackRef.current = onFeedback;

  const clearUndoTimer = useCallback(() => {
    if (undoTimerRef.current) {
      clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
  }, []);

  useEffect(() => clearUndoTimer, [clearUndoTimer]);

  const addTask = useCallback(
    (
      description: string,
      category: TaskCategory,
      priority: TaskPriority,
      dueDate: string,
    ) => {
      feedbackRef.current?.('light');
      const now = Date.now();
      dispatch({
        type: 'ADD_TASK',
        task: {
          id: `${now}-${Math.random().toString(36).slice(2, 7)}`,
          description,
          completed: false,
          category,
          priority,
          dueDate,
          createdAt: now,
        },
      });
    },
    [],
  );

  const toggleTask = useCallback((id: string) => {
    feedbackRef.current?.('selection');
    dispatch({ type: 'TOGGLE_TASK', id });
  }, []);

  const deleteTask = useCallback(
    (id: string) => {
      if (!stateRef.current.tasks.some((t) => t.id === id)) return;
      feedbackRef.current?.('light');
      dispatch({ type: 'DELETE_TASK', id });
      clearUndoTimer();
      undoTimerRef.current = setTimeout(() => {
        undoTimerRef.current = null;
        dispatch({ type: 'DISMISS_UNDO' });
      }, UNDO_TIMEOUT_MS);
    },
    [clearUndoTimer],
  );

  const undoDelete = useCallback(() => {
    if (!stateRef.current.pendingUndo) return;
    feedbackRef.current?.('light');
    clearUndoTimer();
    dispatch({ type: 'UNDO_DELETE' });
  }, [clearUndoTimer]);

  const clearCompleted = useCallback(() => {
    if (!stateRef.current.tasks.some((t) => t.completed)) return;
    feedbackRef.current?.('light');
    clearUndoTimer();
    dispatch({ type: 'CLEAR_COMPLETED' });
  }, [clearUndoTimer]);

  const clearAll = useCallback(() => {
    if (stateRef.current.tasks.length === 0 && !stateRef.current.pendingUndo) return;
    feedbackRef.current?.('light');
    clearUndoTimer();
    dispatch({ type: 'CLEAR_ALL' });
  }, [clearUndoTimer]);

  const drillToFilter = useCallback(
    (
      filter: TaskFilter,
      priority: TaskPriority | null,
      category: TaskCategory | null,
      date: string | null,
    ) => {
      dispatch({ type: 'DRILL_TO_FILTER', filter, priority, category, date });
    },
    [],
  );

  const onChangeFilter = useCallback((filter: TaskFilter) => {
    feedbackRef.current?.('selection');
    dispatch({ type: 'SET_FILTER', filter });
  }, []);

  const onCycleSort = useCallback(() => {
    feedbackRef.current?.('selection');
    dispatch({ type: 'CYCLE_SORT' });
  }, []);

  const onTogglePriority = useCallback((priority: TaskPriority) => {
    feedbackRef.current?.('selection');
    dispatch({ type: 'TOGGLE_PRIORITY', priority });
  }, []);

  const onToggleCategory = useCallback((category: TaskCategory) => {
    feedbackRef.current?.('selection');
    dispatch({ type: 'TOGGLE_CATEGORY', category });
  }, []);

  const onClearDateFilter = useCallback(() => {
    dispatch({ type: 'CLEAR_DATE_FILTER' });
  }, []);

  const derived = useMemo(
    () => selectTaskCollectionView(state, todayIso),
    [state, todayIso],
  );

  const filterControls: TaskCollectionFilterControls = useMemo(
    () => ({
      filter: state.filter,
      sortBy: state.sortBy,
      priorityFilter: state.priorityFilter,
      categoryFilter: state.categoryFilter,
      dateFilter: state.dateFilter,
      onChangeFilter,
      onCycleSort,
      onTogglePriority,
      onToggleCategory,
      onClearDateFilter,
    }),
    [
      state.filter,
      state.sortBy,
      state.priorityFilter,
      state.categoryFilter,
      state.dateFilter,
      onChangeFilter,
      onCycleSort,
      onTogglePriority,
      onToggleCategory,
      onClearDateFilter,
    ],
  );

  return {
    tasks: state.tasks,
    ...derived,
    canUndo: state.pendingUndo !== null,
    filterControls,
    addTask,
    toggleTask,
    deleteTask,
    undoDelete,
    clearCompleted,
    clearAll,
    drillToFilter,
  };
}
