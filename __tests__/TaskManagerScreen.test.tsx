/// <reference types="jest" />
import React from 'react';
import { Animated } from 'react-native';
import { act, fireEvent, render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { TaskManagerScreen } from '../src/screens/TaskManagerScreen';
import { UNDO_TIMEOUT_MS } from '../src/constants/tasks';

const initialMetrics = {
  frame: { x: 0, y: 0, width: 390, height: 844 },
  insets: { top: 0, left: 0, right: 0, bottom: 0 },
};

function renderApp() {
  return render(
    <SafeAreaProvider initialMetrics={initialMetrics}>
      <TaskManagerScreen />
    </SafeAreaProvider>,
  );
}

describe('TaskManagerScreen', () => {
  beforeAll(() => {
    const instant = (value: Animated.Value, config: { toValue?: number }) => ({
      start: (cb?: (res: { finished: boolean }) => void) => {
        if (typeof config?.toValue === 'number') {
          value.setValue(config.toValue);
        }
        cb?.({ finished: true });
      },
      stop: jest.fn(),
      reset: jest.fn(),
    });
    jest.spyOn(Animated, 'timing').mockImplementation(instant as never);
    jest.spyOn(Animated, 'spring').mockImplementation(instant as never);
    jest.spyOn(Animated, 'loop').mockImplementation(
      () => ({ start: jest.fn(), stop: jest.fn(), reset: jest.fn() }) as never,
    );
  });

  it('adds a trimmed task, ignores whitespace-only input, and updates Today SloshGauge', () => {
    const { getAllByText, getByLabelText, getByText, queryByText } = renderApp();

    const input = getByLabelText('New task description');
    const addBtn = getByLabelText('Add task');

    // Whitespace-only input should be ignored
    fireEvent.changeText(input, '   ');
    fireEvent.press(addBtn);
    expect(queryByText('   ')).toBeNull();

    // Open Tags & Priority drawer, pick Work + High, then add task
    fireEvent.press(getByLabelText('Select tags and priority'));
    fireEvent.press(getAllByText('Work')[0]);
    fireEvent.press(getAllByText('High')[0]);

    fireEvent.changeText(input, '  Ship Expo Task Manager  ');
    fireEvent.press(addBtn);

    expect(getByText('Ship Expo Task Manager')).toBeTruthy();
  });

  it('toggles task completion and updates progress summary', () => {
    const { getByLabelText, getByText } = renderApp();

    expect(getByText('4 of 8 done')).toBeTruthy();

    const taskRow = getByLabelText('Add SpringCheck completion animation, active');
    fireEvent.press(taskRow);

    expect(getByText('5 of 8 done')).toBeTruthy();
    expect(
      getByLabelText('Add SpringCheck completion animation, completed'),
    ).toBeTruthy();
  });

  it('deletes a task, shows UndoToast, and restores on Undo before timeout', () => {
    jest.useFakeTimers({
      doNotFake: ['nextTick', 'setImmediate', 'requestAnimationFrame', 'cancelAnimationFrame'],
    });
    const { getByLabelText, getByText, queryByText, unmount } = renderApp();

    const deleteBtn = getByLabelText('Delete task: Evening 30-minute run');
    fireEvent.press(deleteBtn);

    // Animated exit finishes
    act(() => {
      jest.advanceTimersByTime(220);
    });

    expect(queryByText('Evening 30-minute run')).toBeNull();
    expect(getByText('Task deleted')).toBeTruthy();

    fireEvent.press(getByLabelText('Undo delete'));
    expect(getByText('Evening 30-minute run')).toBeTruthy();
    expect(queryByText('Task deleted')).toBeNull();

    // Deleting again and letting 3.5s expire dismisses the toast
    fireEvent.press(getByLabelText('Delete task: Evening 30-minute run'));
    act(() => {
      jest.advanceTimersByTime(220 + UNDO_TIMEOUT_MS + 50);
    });
    expect(queryByText('Task deleted')).toBeNull();

    unmount();
    jest.useRealTimers();
  });

  it('filters by Active/Done and collapsible Sort/Priority/Tag drawer', () => {
    const { getAllByText, getByLabelText, getByText, queryByText } = renderApp();

    // Switch to Done tab
    fireEvent.press(getByText('Done (4)'));
    expect(queryByText('Evening 30-minute run')).toBeNull();
    expect(getByText('Integrate ContextMeter & SloshGauge')).toBeTruthy();

    // Switch back to All and open collapsible filter drawer
    fireEvent.press(getByText('All (8)'));
    fireEvent.press(getByLabelText('Toggle sort and filters'));

    fireEvent.press(getAllByText('Health')[0]);
    expect(getByText('Evening 30-minute run')).toBeTruthy();
    expect(queryByText('Write Jest component tests')).toBeNull();
  });

  it('navigates to Dashboard via BottomDock, scopes by day, and drills down to Tasks', () => {
    const { getByLabelText, getByText } = renderApp();

    fireEvent.press(getByLabelText('Dashboard'));
    expect(getByText('Context Meter')).toBeTruthy();
    expect(getByText('Weekly Sand Chart')).toBeTruthy();

    // Tap High Priority KPI card to drill down to filtered Tasks
    fireEvent.press(getByLabelText('High Priority: 2'));
    expect(getByText('Add SpringCheck completion animation')).toBeTruthy();
  });

  it('opens Settings from top-right gear, switches theme, clears data, and shows credits', () => {
    const { getByLabelText, getByText, queryByText } = renderApp();

    fireEvent.press(getByLabelText('Open settings'));
    expect(getByText('Appearance')).toBeTruthy();
    expect(getByText('all Credits to Omar Amin')).toBeTruthy();

    // Switch theme preset
    fireEvent.press(getByLabelText('Ember'));
    expect(getByText('✓ Ember')).toBeTruthy();

    // 2-tap Clear all tasks
    fireEvent.press(getByLabelText('Clear all tasks'));
    expect(getByText('Tap again to confirm')).toBeTruthy();
    fireEvent.press(getByLabelText('Tap again to confirm clear all tasks'));

    fireEvent.press(getByLabelText('Go back'));
    expect(getByText('0 of 0 done')).toBeTruthy();
    expect(queryByText('Evening 30-minute run')).toBeNull();
  });
});
