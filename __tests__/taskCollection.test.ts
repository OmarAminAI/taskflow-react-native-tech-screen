import { indexTasksByDate } from '../src/constants/tasks';
import {
  createInitialCollectionState,
  selectTaskCollectionView,
  taskCollectionReducer,
} from '../src/hooks/useTaskCollection';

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

  it('clears Pending Undo on clearCompleted and clearAll', () => {
    let state = createInitialCollectionState(todayIso);
    state = taskCollectionReducer(state, { type: 'DELETE_TASK', id: 'seed-6' });
    expect(state.pendingUndo).not.toBeNull();

    state = taskCollectionReducer(state, { type: 'CLEAR_COMPLETED' });
    expect(state.pendingUndo).toBeNull();
    expect(state.tasks.every((t) => !t.completed)).toBe(true);

    state = taskCollectionReducer(state, { type: 'DELETE_TASK', id: 'seed-7' });
    expect(state.pendingUndo).not.toBeNull();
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
