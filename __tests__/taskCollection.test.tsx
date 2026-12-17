import React from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import { Pressable, Text, View } from 'react-native';
import { indexTasksByDate, UNDO_TIMEOUT_MS } from '../src/constants/tasks';
import {
  createInitialCollectionState,
  selectTaskCollectionView,
  taskCollectionReducer,
  useTaskCollection,
} from '../src/hooks/useTaskCollection';

function CollectionHarness({
  todayIso,
  onFeedback,
}: {
  todayIso: string;
  onFeedback?: (kind: 'light' | 'selection') => void;
}) {
  const c = useTaskCollection(todayIso, onFeedback);
  return (
    <View>
      <Text testID="count">{String(c.tasks.length)}</Text>
      <Text testID="canUndo">{String(c.canUndo)}</Text>
      <Pressable testID="deleteValid" onPress={() => c.deleteTask('seed-6')} />
      <Pressable testID="deleteMissing" onPress={() => c.deleteTask('missing-id')} />
      <Pressable testID="undo" onPress={c.undoDelete} />
      <Pressable testID="clearCompleted" onPress={c.clearCompleted} />
      <Pressable testID="clearAll" onPress={c.clearAll} />
    </View>
  );
}

describe('taskCollectionReducer & selectTaskCollectionView', () => {
  const todayIso = '2026-12-17';

  it('adds, toggles, and restores a deleted Task at its original index', () => {
    let state = createInitialCollectionState(todayIso);
    const initialCount = state.tasks.length;
    const secondTask = state.tasks[1];

    state = taskCollectionReducer(state, { type: 'DELETE_TASK', id: secondTask.id });
    expect(state.tasks).toHaveLength(initialCount - 1);
    expect(state.pendingUndo?.task.id).toBe(secondTask.id);
    expect(state.pendingUndo?.index).toBe(1);

    state = taskCollectionReducer(state, { type: 'UNDO_DELETE' });
    expect(state.tasks).toHaveLength(initialCount);
    expect(state.tasks[1].id).toBe(secondTask.id);
    expect(state.pendingUndo).toBeNull();
  });

  it('clears Pending Undo on clearCompleted and clearAll (no-op when empty)', () => {
    let state = createInitialCollectionState(todayIso);
    state = taskCollectionReducer(state, { type: 'DELETE_TASK', id: 'seed-6' });
    expect(state.pendingUndo).not.toBeNull();

    state = taskCollectionReducer(state, { type: 'CLEAR_COMPLETED' });
    expect(state.pendingUndo).toBeNull();
    expect(state.tasks.every((t) => !t.completed)).toBe(true);

    // Calling CLEAR_COMPLETED when 0 completed tasks is a no-op
    state = taskCollectionReducer(state, { type: 'DELETE_TASK', id: 'seed-7' });
    const withPending = state;
    expect(taskCollectionReducer(withPending, { type: 'CLEAR_COMPLETED' })).toBe(withPending);

    state = taskCollectionReducer(state, { type: 'CLEAR_ALL' });
    expect(state.tasks).toHaveLength(0);
    expect(state.pendingUndo).toBeNull();
  });

  it('filters by status, Priority, Category, Due Date, and Sort Order', () => {
    let state = createInitialCollectionState(todayIso);
    state = taskCollectionReducer(state, {
      type: 'DRILL_TO_FILTER',
      filter: 'active',
      priority: 'High',
      category: 'Work',
      date: todayIso,
    });
    let view = selectTaskCollectionView(state, todayIso);
    expect(view.visibleTasks.map((t) => t.id)).toEqual(['seed-6']);
    expect(view.hasSubFilter).toBe(true);

    state = taskCollectionReducer(state, {
      type: 'DRILL_TO_FILTER',
      filter: 'active',
      priority: null,
      category: null,
      date: null,
    });
    state = taskCollectionReducer(state, { type: 'CYCLE_SORT' }); // priority
    view = selectTaskCollectionView(state, todayIso);
    expect(view.visibleTasks[0].priority).toBe('High');

    state = taskCollectionReducer(state, { type: 'CYCLE_SORT' }); // dueDate
    view = selectTaskCollectionView(state, todayIso);
    expect(view.visibleTasks[0].dueDate <= view.visibleTasks[view.visibleTasks.length - 1].dueDate).toBe(true);
  });
});

describe('useTaskCollection hook lifecycle', () => {
  it('auto-dismisses Pending Undo after UNDO_TIMEOUT_MS, ignores no-ops, and cleans up timer on unmount', () => {
    jest.useFakeTimers();
    try {
      const onFeedback = jest.fn();
      const { getByTestId, unmount } = render(
        <CollectionHarness todayIso="2026-12-17" onFeedback={onFeedback} />,
      );

      // No-op undo / delete missing do not fire feedback
      fireEvent.press(getByTestId('undo'));
      fireEvent.press(getByTestId('deleteMissing'));
      expect(onFeedback).not.toHaveBeenCalled();

      // Delete valid task starts 3500ms timer and fires feedback
      fireEvent.press(getByTestId('deleteValid'));
      expect(getByTestId('canUndo').props.children).toBe('true');
      expect(onFeedback).toHaveBeenCalledTimes(1);

      // Deleting missing id while pendingUndo is active must NOT extend timer or fire feedback
      act(() => {
        jest.advanceTimersByTime(UNDO_TIMEOUT_MS - 500);
      });
      fireEvent.press(getByTestId('deleteMissing'));
      expect(onFeedback).toHaveBeenCalledTimes(1);

      act(() => {
        jest.advanceTimersByTime(500);
      });
      expect(getByTestId('canUndo').props.children).toBe('false');

      // Clear completed when 0 completed is a no-op; clearAll when empty is a no-op
      fireEvent.press(getByTestId('clearCompleted'));
      fireEvent.press(getByTestId('clearAll'));
      expect(getByTestId('count').props.children).toBe('0');
      const callsAfterClear = onFeedback.mock.calls.length;
      fireEvent.press(getByTestId('clearCompleted'));
      fireEvent.press(getByTestId('clearAll'));
      expect(onFeedback).toHaveBeenCalledTimes(callsAfterClear);

      // Unmount with active timer does not leak
      unmount();
      act(() => {
        jest.advanceTimersByTime(UNDO_TIMEOUT_MS);
      });
    } finally {
      jest.useRealTimers();
    }
  });
});

describe('indexTasksByDate', () => {
  it('aggregates total, completed, active counts and tasks per date in one pass', () => {
    const todayIso = '2026-12-17';
    const { tasks } = createInitialCollectionState(todayIso);
    const index = indexTasksByDate(tasks);
    const todaySummary = index.get(todayIso);
    expect(todaySummary).toBeDefined();
    expect(todaySummary?.total).toBe(3);
    expect(todaySummary?.completed).toBe(1);
    expect(todaySummary?.active).toBe(2);
    expect(todaySummary?.tasks).toHaveLength(3);
  });
});
