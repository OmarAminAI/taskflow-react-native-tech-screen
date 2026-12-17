/// <reference types="jest" />
import React from 'react';
import { Animated } from 'react-native';
import { act, fireEvent, render } from '@testing-library/react-native';
import { SafeAreaProvider } from 'react-native-safe-area-context';
import { TaskManagerScreen } from '../src/screens/TaskManagerScreen';
import {
  addDaysIso,
  formatIsoDate,
  formatShortDate,
  getWeekOffset,
  getWeekSundayIso,
  UNDO_TIMEOUT_MS,
  WEEKDAYS,
} from '../src/constants/tasks';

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
  let timingSpy: jest.SpyInstance;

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
    timingSpy = jest.spyOn(Animated, 'timing').mockImplementation(instant as never);
    jest.spyOn(Animated, 'spring').mockImplementation(instant as never);
    jest.spyOn(Animated, 'loop').mockImplementation(
      () => ({ start: jest.fn(), stop: jest.fn(), reset: jest.fn() }) as never,
    );
  });

  afterAll(() => {
    jest.restoreAllMocks();
  });

  it('adds a trimmed task, ignores whitespace-only input, and updates Today SloshGauge', () => {
    const { getAllByText, getByLabelText, getByText, queryByText } = renderApp();

    const input = getByLabelText('New task description');
    const addBtn = getByLabelText('Add task');

    // Whitespace-only input should be ignored
    fireEvent.changeText(input, '   ');
    fireEvent.press(addBtn);
    expect(queryByText('   ')).toBeNull();

    // Show 130+ character counter
    fireEvent.changeText(input, 'a'.repeat(135));
    expect(getByText('135/160')).toBeTruthy();

    // Drawers start collapsed
    expect(queryByText('TAGS & PRIORITY')).toBeNull();
    expect(queryByText('DUE DATE (DEFAULTS TO TODAY)')).toBeNull();

    // Open Tags & Priority drawer, pick Work + High, then Date drawer -> Tomorrow
    fireEvent.press(getByLabelText('Select tags and priority'));
    expect(getByText('TAGS & PRIORITY')).toBeTruthy();
    fireEvent.press(getAllByText('Work')[0]);
    fireEvent.press(getAllByText('High')[0]);
    fireEvent.press(getByLabelText('Select due date'));
    expect(getByText('DUE DATE (DEFAULTS TO TODAY)')).toBeTruthy();
    expect(queryByText('TAGS & PRIORITY')).toBeNull();
    fireEvent.press(getByText('Tomorrow'));
    fireEvent.press(getByLabelText('Select due date'));
    expect(queryByText('DUE DATE (DEFAULTS TO TODAY)')).toBeNull();

    fireEvent.changeText(input, '  Ship Expo Task Manager  ');
    fireEvent.press(addBtn);

    expect(getByText('Ship Expo Task Manager')).toBeTruthy();

    // Add a task for Today (default) and verify Today SloshGauge updates from 1/3 (33%) to 1/4 (25%)
    fireEvent.changeText(input, 'Today priority check');
    fireEvent.press(addBtn);
    expect(getByText('1 of 4 tasks done')).toBeTruthy();
    expect(getByText('25%')).toBeTruthy();
  });

  it('toggles task completion in All (slow un-scratch), Active (slides right), Done (slides left), and via swipe gestures', async () => {
    const { getAllByText, getByLabelText, getByTestId, getByText, queryByText } = renderApp();

    expect(getByText('4 of 8 done')).toBeTruthy();

    // Helper to simulate PanResponder gestures with monotonically increasing timestamps
    let nextTs = 100;
    const makeTouchEvent = (x: number, y: number, timestamp: number, active: boolean, startTs = timestamp) => ({
      persist: () => {},
      nativeEvent: { pageX: x, pageY: y, timestamp, touches: active ? [{ pageX: x, pageY: y }] : [] },
      touchHistory: {
        mostRecentTimeStamp: timestamp,
        numberActiveTouches: active ? 1 : 0,
        indexOfSingleActiveTouch: 0,
        touchBank: [
          {
            touchActive: active,
            startTimeStamp: startTs,
            currentTimeStamp: timestamp,
            startPageX: 0,
            startPageY: 0,
            previousPageX: 0,
            previousPageY: 0,
            currentPageX: x,
            currentPageY: y,
          },
        ],
      },
    });

    const swipeCard = (card: ReturnType<typeof getByTestId>, dx: number, dy = 0) => {
      const startTs = nextTs;
      const checkTs = startTs + 30;
      const moveTs = startTs + 60;
      const endTs = startTs + 100;
      nextTs += 200;
      let captured = false;
      let moved = false;
      act(() => {
        captured = card.props.onMoveShouldSetResponderCapture(makeTouchEvent(dx, dy, checkTs, true, startTs));
        moved = card.props.onMoveShouldSetResponder(makeTouchEvent(dx, dy, checkTs + 5, true, startTs));
        if (captured || moved) {
          card.props.onResponderGrant(makeTouchEvent(0, 0, startTs, true, startTs));
          card.props.onResponderMove(makeTouchEvent(dx, dy, moveTs, true, startTs));
          card.props.onResponderRelease(makeTouchEvent(dx, dy, endTs, false, startTs));
        }
      });
      return { captured, moved };
    };

    // Small jitter (<= 6px) and vertical drags (|dy| >= |dx|) are NOT captured
    const activeCard = getByTestId('task-card-seed-6');
    expect(swipeCard(activeCard, 4, 0)).toEqual({ captured: false, moved: false });
    expect(swipeCard(activeCard, 10, 20)).toEqual({ captured: false, moved: false });

    // Delete button press with > 6px horizontal drift is NOT hijacked by PanResponder
    const deleteBtn = getByLabelText('Delete task: Add SpringCheck completion animation');
    const deleteStartTs = nextTs;
    const deleteDriftTs = deleteStartTs + 50;
    const deleteEndTs = deleteStartTs + 150;
    nextTs += 300;
    await act(async () => {
      fireEvent(deleteBtn, 'responderGrant', makeTouchEvent(0, 0, deleteStartTs, true, deleteStartTs));
      expect(
        activeCard.props.onMoveShouldSetResponderCapture(makeTouchEvent(24, 0, deleteDriftTs, true, deleteStartTs)),
      ).toBe(false);
      fireEvent(deleteBtn, 'responderTerminate', makeTouchEvent(24, 0, deleteEndTs, false, deleteStartTs));
      await new Promise((r) => setTimeout(r, 150));
    });

    // Delete button press with > 6px drift + release still triggers delete (tested on seed-7, then undone)
    const runCard = getByTestId('task-card-seed-7');
    const runDeleteBtn = getByLabelText('Delete task: Evening 30-minute run');
    const runDelStart = nextTs;
    nextTs += 200;
    await act(async () => {
      fireEvent(runDeleteBtn, 'responderGrant', makeTouchEvent(0, 0, runDelStart, true, runDelStart));
      expect(
        runCard.props.onMoveShouldSetResponderCapture(makeTouchEvent(24, 0, runDelStart + 40, true, runDelStart)),
      ).toBe(false);
      fireEvent(runDeleteBtn, 'responderRelease', makeTouchEvent(24, 0, runDelStart + 80, false, runDelStart));
      fireEvent.press(runDeleteBtn);
      await new Promise((r) => setTimeout(r, 250));
    });
    expect(queryByText('Evening 30-minute run')).toBeNull();
    fireEvent.press(getByText('Undo'));
    expect(getByText('Evening 30-minute run')).toBeTruthy();

    // Active task renders green Completed flag backdrop; short swipe (< 80px) snaps back without toggling
    expect(getAllByText('Completed').length).toBeGreaterThan(0);
    expect(swipeCard(activeCard, 45)).toEqual({ captured: true, moved: true });
    expect(getByText('4 of 8 done')).toBeTruthy();

    // Synchronous onPress in the same tick as swipe release (simulating Web mouseup -> click without pressIn) is suppressed
    const activeToggle = getByLabelText('Add SpringCheck completion animation, active');
    act(() => {
      const clickStartTs = nextTs;
      nextTs += 200;
      expect(
        activeCard.props.onMoveShouldSetResponderCapture(makeTouchEvent(45, 0, clickStartTs + 30, true, clickStartTs)),
      ).toBe(true);
      activeCard.props.onResponderGrant(makeTouchEvent(0, 0, clickStartTs, true, clickStartTs));
      activeCard.props.onResponderMove(makeTouchEvent(45, 0, clickStartTs + 60, true, clickStartTs));
      activeCard.props.onResponderRelease(makeTouchEvent(45, 0, clickStartTs + 100, false, clickStartTs));
      fireEvent(activeToggle, 'press');
    });
    expect(getByText('4 of 8 done')).toBeTruthy();

    // Capture-then-immediate-release (without a subsequent onResponderMove) also suppresses synthetic onPress
    act(() => {
      const immStartTs = nextTs;
      nextTs += 200;
      expect(
        activeCard.props.onMoveShouldSetResponderCapture(makeTouchEvent(45, 0, immStartTs + 30, true, immStartTs)),
      ).toBe(true);
      activeCard.props.onResponderGrant(makeTouchEvent(0, 0, immStartTs, true, immStartTs));
      activeCard.props.onResponderRelease(makeTouchEvent(45, 0, immStartTs + 60, false, immStartTs));
      fireEvent(activeToggle, 'press');
    });
    expect(getByText('4 of 8 done')).toBeTruthy();

    // Fast tap (pressIn -> press) on the SAME card immediately after a short swipe (< 80px), even before setTimeout(0), works
    act(() => {
      const tapSwipeStartTs = nextTs;
      nextTs += 200;
      activeCard.props.onResponderGrant(makeTouchEvent(0, 0, tapSwipeStartTs, true, tapSwipeStartTs));
      activeCard.props.onResponderMove(makeTouchEvent(45, 0, tapSwipeStartTs + 50, true, tapSwipeStartTs));
      activeCard.props.onResponderRelease(makeTouchEvent(45, 0, tapSwipeStartTs + 100, false, tapSwipeStartTs));
      fireEvent(activeToggle, 'responderGrant', makeTouchEvent(0, 0, tapSwipeStartTs + 120, true, tapSwipeStartTs + 120));
      fireEvent.press(activeToggle);
    });
    expect(getByText('5 of 8 done')).toBeTruthy();

    // Wrong-direction rubber-band swipe (right on completed, left on active) does not toggle
    const completedCard = getByTestId('task-card-seed-6');
    expect(swipeCard(completedCard, 95)).toEqual({ captured: true, moved: true });
    expect(getByText('5 of 8 done')).toBeTruthy();

    // PanResponderTerminate snaps back without toggling
    const termStart = nextTs;
    nextTs += 200;
    act(() => {
      completedCard.props.onResponderGrant(makeTouchEvent(0, 0, termStart, true, termStart));
      completedCard.props.onResponderMove(makeTouchEvent(-95, 0, termStart + 50, true, termStart));
      completedCard.props.onResponderTerminate(makeTouchEvent(-95, 0, termStart + 80, false, termStart));
    });
    expect(getByText('5 of 8 done')).toBeTruthy();

    // Completed task renders red Undone flag; full left swipe (<= -80px) marks it active + slow un-scratch (380ms)
    expect(getAllByText('Undone').length).toBeGreaterThan(0);
    timingSpy.mockClear();
    expect(swipeCard(completedCard, -95)).toEqual({ captured: true, moved: true });
    expect(timingSpy).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ toValue: 0, duration: 380 }),
    );
    expect(getByText('4 of 8 done')).toBeTruthy();

    // Flush 0ms post-swipe flag reset tick before switching tabs
    await act(async () => {
      await new Promise((r) => setTimeout(r, 0));
    });

    // In Active tab: completing (including via right swipe) slides card right (+360) and removes from Active
    fireEvent.press(getByText('Active (4)'));
    timingSpy.mockClear();
    expect(swipeCard(getByTestId('task-card-seed-6'), 95)).toEqual({ captured: true, moved: true });
    expect(timingSpy).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ toValue: 360, duration: 240, useNativeDriver: true }),
    );
    expect(queryByText('Add SpringCheck completion animation')).toBeNull();

    // In Done tab: un-completing (including via left swipe) slides card left (-360) and removes from Done
    fireEvent.press(getByText('Done (5)'));
    timingSpy.mockClear();
    expect(swipeCard(getByTestId('task-card-seed-6'), -95)).toEqual({ captured: true, moved: true });
    expect(timingSpy).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ toValue: -360, duration: 240, useNativeDriver: true }),
    );
    expect(queryByText('Add SpringCheck completion animation')).toBeNull();
  });

  it('deletes a task, shows UndoToast, and restores on Undo before timeout', () => {
    jest.useFakeTimers({
      doNotFake: ['nextTick', 'setImmediate', 'requestAnimationFrame', 'cancelAnimationFrame'],
    });
    try {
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
    } finally {
      jest.useRealTimers();
    }
  });

  it('filters by Active/Done and collapsible Sort/Priority/Tag drawer', () => {
    const { getAllByText, getByLabelText, getByText, queryByText } = renderApp();

    // Switch to Done tab
    fireEvent.press(getByText('Done (4)'));
    expect(queryByText('Evening 30-minute run')).toBeNull();
    expect(getByText('Integrate ContextMeter & SloshGauge')).toBeTruthy();

    // Switch back to All and open collapsible filter drawer (starts collapsed)
    fireEvent.press(getByText('All (8)'));
    expect(queryByText('Sort: Newest')).toBeNull();
    fireEvent.press(getByLabelText('Toggle sort and filters'));
    expect(getByText('Sort: Newest')).toBeTruthy();

    // Cycle Sort -> Priority
    fireEvent.press(getByText('Sort: Newest'));
    expect(getByText('Sort: Priority')).toBeTruthy();

    // Filter by Low Priority
    fireEvent.press(getAllByText('Low')[0]);
    expect(getByText('Evening 30-minute run')).toBeTruthy();
    expect(queryByText('Write Jest component tests')).toBeNull();

    // Clear Low Priority and filter by Health tag, then collapse drawer back shut
    fireEvent.press(getAllByText('Low')[0]);
    fireEvent.press(getAllByText('Health')[0]);
    expect(getByText('Evening 30-minute run')).toBeTruthy();
    expect(queryByText('Write Jest component tests')).toBeNull();
    fireEvent.press(getByLabelText('Toggle sort and filters'));
    expect(queryByText('Sort: Priority')).toBeNull();
  });

  it('navigates to Dashboard via BottomDock, navigates weeks, scopes by day, and drills down to Tasks', () => {
    const { getByLabelText, getByText, queryByText } = renderApp();

    fireEvent.press(getByLabelText('Dashboard'));
    expect(getByText('Context Meter')).toBeTruthy();
    expect(getByText('Remaining active')).toBeTruthy();
    fireEvent.press(getByLabelText('Context Meter, 4 / 8 tasks completed'));
    expect(queryByText('Remaining active')).toBeNull();
    fireEvent.press(getByLabelText('Context Meter, 4 / 8 tasks completed'));
    expect(getByText('Remaining active')).toBeTruthy();
    expect(getByText('Weekly Activity')).toBeTruthy();

    // Navigate WeeklySparklineChart to previous week and rapidly forward 3x / back 2x
    const todayIso = formatIsoDate(new Date());
    const prevSunIso = addDaysIso(getWeekSundayIso(todayIso), -7);
    const prevSatIso = addDaysIso(prevSunIso, 6);
    const expectedPrevRange = `${formatShortDate(prevSunIso)} – ${formatShortDate(prevSatIso)}`;

    timingSpy.mockClear();
    fireEvent.press(getByLabelText('Previous week'));
    expect(getByText(new RegExp(expectedPrevRange))).toBeTruthy();
    expect(timingSpy).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ toValue: 0, duration: 240, useNativeDriver: true }),
    );
    expect(timingSpy).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ toValue: 1, duration: 240, useNativeDriver: true }),
    );
    fireEvent.press(getByLabelText('Next week'));
    fireEvent.press(getByLabelText('Next week'));
    fireEvent.press(getByLabelText('Next week'));
    expect(getByText(/0\/0 done/)).toBeTruthy();

    fireEvent.press(getByLabelText('Previous week'));
    fireEvent.press(getByLabelText('Previous week'));
    expect(queryByText(/0\/0 done/)).toBeNull();

    // Navigate CalendarGrid month rapidly 3x forward and 3x back, verifying month title changes
    const monthNames = [
      'January', 'February', 'March', 'April', 'May', 'June',
      'July', 'August', 'September', 'October', 'November', 'December',
    ];
    const now = new Date();
    const currentTitle = `${monthNames[now.getMonth()]} ${now.getFullYear()}`;
    const threeAhead = new Date(now.getFullYear(), now.getMonth() + 3, 1);
    const threeAheadTitle = `${monthNames[threeAhead.getMonth()]} ${threeAhead.getFullYear()}`;

    expect(getByText(currentTitle)).toBeTruthy();
    timingSpy.mockClear();
    fireEvent.press(getByLabelText('Next month'));
    fireEvent.press(getByLabelText('Next month'));
    fireEvent.press(getByLabelText('Next month'));
    expect(getByText(threeAheadTitle)).toBeTruthy();
    expect(timingSpy).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ toValue: 0, duration: 240, useNativeDriver: true }),
    );
    expect(timingSpy).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ toValue: 1, duration: 240, useNativeDriver: true }),
    );

    fireEvent.press(getByLabelText('Previous month'));
    fireEvent.press(getByLabelText('Previous month'));
    fireEvent.press(getByLabelText('Previous month'));
    expect(getByText(currentTitle)).toBeTruthy();

    // Sync: selecting a day in CalendarGrid 2 months ahead syncs WeeklySparklineChart to that week
    const twoAhead = new Date(now.getFullYear(), now.getMonth() + 2, 15);
    const twoAheadIso = formatIsoDate(twoAhead);
    const twoAheadSunIso = getWeekSundayIso(twoAheadIso);
    const twoAheadSatIso = addDaysIso(twoAheadSunIso, 6);
    const syncedWeekRange = `${formatShortDate(twoAheadSunIso)} – ${formatShortDate(twoAheadSatIso)}`;

    fireEvent.press(getByLabelText('Next month'));
    fireEvent.press(getByLabelText('Next month'));
    fireEvent.press(getByLabelText(`${twoAheadIso}: 0 of 0 tasks done`));
    expect(getByText(new RegExp(syncedWeekRange))).toBeTruthy();

    // Without clearing selectedDate, browse CalendarGrid away, then tap today in WeeklySparklineChart to sync CalendarGrid back
    fireEvent.press(getByLabelText('Next month'));
    const weeksToJumpBack = getWeekOffset(twoAheadIso, todayIso);
    for (let i = 0; i < weeksToJumpBack; i += 1) {
      fireEvent.press(getByLabelText('Previous week'));
    }
    const todayChipLabel = `${WEEKDAYS[now.getDay()]} ${now.getDate()}: 1 of 3 tasks done`;
    fireEvent.press(getByLabelText(todayChipLabel));
    expect(getByText(currentTitle)).toBeTruthy();
    fireEvent.press(getByLabelText('Show all days'));

    // Scope Dashboard to today via WeeklySparklineChart Su–Sa day chip
    const today = new Date();
    const weekdays = ['Su', 'Mo', 'Tu', 'We', 'Th', 'Fr', 'Sa'];
    const dayLabel = weekdays[today.getDay()];
    const dayNum = today.getDate();
    const mm = String(today.getMonth() + 1).padStart(2, '0');
    const dd = String(dayNum).padStart(2, '0');
    const iso = `${today.getFullYear()}-${mm}-${dd}`;

    const sparkChip = getByLabelText(`${dayLabel} ${dayNum}: 1 of 3 tasks done`);
    fireEvent.press(sparkChip);
    expect(sparkChip.props.accessibilityState.selected).toBe(true);
    expect(getByText(`Viewing: ${iso}`)).toBeTruthy();
    expect(getByText('Day Total')).toBeTruthy();

    // Clear day scope back to All-Time
    fireEvent.press(getByLabelText('Show all days'));
    expect(queryByText(`Viewing: ${iso}`)).toBeNull();

    // Tap High Priority KPI card to drill down to filtered Tasks
    fireEvent.press(getByLabelText('High Priority: 2'));
    expect(getByText('Add SpringCheck completion animation')).toBeTruthy();
  });

  it('opens Settings from top-right gear, animates theme switches, confirms/cancels clear data, and shows credits', () => {
    const { getByLabelText, getByText, queryByText } = renderApp();

    // Delete a task first so UndoToast is active, then verify Settings clear dismisses it
    fireEvent.press(getByLabelText('Delete task: Evening 30-minute run'));
    expect(getByText('Task deleted')).toBeTruthy();

    fireEvent.press(getByLabelText('Open settings'));
    expect(getByText('Appearance')).toBeTruthy();
    expect(getByText('all Credits to Omar Amin')).toBeTruthy();

    // Switch Mode (Dark -> Light), Theme, Pure black AMOLED, and Haptics
    fireEvent.press(getByText('Dark'));
    expect(getByText('✓ Dark')).toBeTruthy();
    fireEvent.press(getByText('Light'));
    expect(getByText('✓ Light')).toBeTruthy();

    timingSpy.mockClear();
    fireEvent.press(getByLabelText('Ember'));
    expect(getByText('✓ Ember')).toBeTruthy();
    expect(timingSpy).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ toValue: 1, duration: 260, useNativeDriver: false }),
    );

    const amoledSwitch = getByLabelText('Pure black AMOLED');
    const hapticsSwitch = getByLabelText('Haptics');
    fireEvent(amoledSwitch, 'valueChange', true);
    fireEvent(hapticsSwitch, 'valueChange', false);
    expect(getByLabelText('Pure black AMOLED').props.value).toBe(true);
    expect(getByLabelText('Haptics').props.value).toBe(false);

    // Backdrop dismiss and Cancel clear both preserve tasks
    fireEvent.press(getByLabelText('Clear completed tasks'));
    expect(getByText('Clear completed tasks?')).toBeTruthy();
    fireEvent.press(getByLabelText('Dismiss confirmation'));
    expect(queryByText('Clear completed tasks?')).toBeNull();

    fireEvent.press(getByLabelText('Clear completed tasks'));
    fireEvent.press(getByLabelText('Cancel clear'));
    expect(queryByText('Clear completed tasks?')).toBeNull();

    // Confirm clear completed tasks removes the 4 completed tasks, disables button, and clears pendingUndo
    fireEvent.press(getByLabelText('Clear completed tasks'));
    fireEvent.press(getByLabelText('Confirm clear'));
    expect(getByLabelText('Clear completed tasks').props.accessibilityState.disabled).toBe(true);

    // Clear all tasks opens confirmation popup and disables button once empty
    fireEvent.press(getByLabelText('Clear all tasks'));
    expect(getByText('Clear all tasks?')).toBeTruthy();
    fireEvent.press(getByLabelText('Confirm clear'));
    expect(getByLabelText('Clear all tasks').props.accessibilityState.disabled).toBe(true);

    fireEvent.press(getByLabelText('Go back'));
    expect(getByText('0 of 0 done')).toBeTruthy();
    expect(queryByText('Task deleted')).toBeNull();
    expect(queryByText('Evening 30-minute run')).toBeNull();
  });
});
