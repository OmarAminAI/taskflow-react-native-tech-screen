import React, { useState } from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import { Animated, Pressable } from 'react-native';
import { useTaskCardGesture } from '../src/hooks/useTaskCardGesture';
import type { TaskFilter } from '../src/types/task';

interface HarnessProps {
  id?: string;
  initialCompleted?: boolean;
  activeFilter: TaskFilter;
  onToggleSpy?: (id: string) => void;
  onDelete: (id: string) => void;
}

function GestureHarness({
  id = 't-1',
  initialCompleted = false,
  activeFilter,
  onToggleSpy,
  onDelete,
}: HarnessProps) {
  const [completed, setCompleted] = useState(initialCompleted);
  const gesture = useTaskCardGesture({
    id,
    completed,
    activeFilter,
    onToggle: (taskId) => {
      onToggleSpy?.(taskId);
      setCompleted((c) => !c);
    },
    onDelete,
  });

  return (
    <Animated.View testID="card" {...gesture.panHandlers}>
      <Pressable testID="toggle" {...gesture.togglePressHandlers} />
      <Pressable testID="delete" unstable_pressDelay={0} {...gesture.deletePressHandlers} />
    </Animated.View>
  );
}

function makeTouchEvent(
  x: number,
  y: number,
  timestamp: number,
  active: boolean,
  startTs = timestamp,
) {
  return {
    persist: () => {},
    nativeEvent: {
      pageX: x,
      pageY: y,
      timestamp,
      touches: active ? [{ pageX: x, pageY: y }] : [],
    },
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
  };
}

describe('useTaskCardGesture', () => {
  it('captures horizontal swipes, ignores jitter/vertical drags, and guards delete-button drift + release', async () => {
    const onDelete = jest.fn();
    const { getByTestId } = render(
      <GestureHarness activeFilter="all" onDelete={onDelete} />,
    );

    const card = getByTestId('card');
    const del = getByTestId('delete');

    // Jitter (<= 6px) and vertical drag (|dy| >= |dx|) are not captured
    expect(card.props.onMoveShouldSetResponderCapture(makeTouchEvent(4, 0, 130, true, 100))).toBe(false);
    expect(card.props.onMoveShouldSetResponderCapture(makeTouchEvent(10, 20, 230, true, 200))).toBe(false);

    // Delete-button press with > 6px horizontal drift is not hijacked, and release deletes after 180ms exit
    await act(async () => {
      fireEvent(del, 'responderGrant', makeTouchEvent(0, 0, 300, true, 300));
      expect(card.props.onMoveShouldSetResponderCapture(makeTouchEvent(24, 0, 340, true, 300))).toBe(false);
      fireEvent(del, 'responderTerminate', makeTouchEvent(24, 0, 380, false, 300));
      await new Promise((r) => setTimeout(r, 150));
    });
    expect(onDelete).not.toHaveBeenCalled();

    // Horizontal swipe captures after delete terminate
    expect(card.props.onMoveShouldSetResponderCapture(makeTouchEvent(45, 0, 530, true, 500))).toBe(true);

    // Actual delete press runs 180ms exit animation then invokes onDelete
    await act(async () => {
      fireEvent.press(del);
      await new Promise((r) => setTimeout(r, 220));
    });
    expect(onDelete).toHaveBeenCalledWith('t-1');
  });

  it('suppresses same-tick Web click, enforces 120ms double-tap lock across real state updates, and slides out in Active/Done', async () => {
    const onToggleSpy = jest.fn();
    const onDelete = jest.fn();
    const { getByTestId } = render(
      <GestureHarness activeFilter="all" onToggleSpy={onToggleSpy} onDelete={onDelete} />,
    );

    const card = getByTestId('card');
    const toggle = getByTestId('toggle');

    // Capture-then-immediate-release suppresses synthetic onPress
    act(() => {
      expect(card.props.onMoveShouldSetResponderCapture(makeTouchEvent(45, 0, 130, true, 100))).toBe(true);
      card.props.onResponderGrant(makeTouchEvent(0, 0, 100, true, 100));
      card.props.onResponderRelease(makeTouchEvent(45, 0, 160, false, 100));
      fireEvent(toggle, 'press');
    });
    expect(onToggleSpy).not.toHaveBeenCalled();

    // Fast tap toggles once, and immediate second tap within 120ms is locked even after completed state commits
    act(() => {
      card.props.onResponderGrant(makeTouchEvent(0, 0, 200, true, 200));
      card.props.onResponderMove(makeTouchEvent(45, 0, 250, true, 200));
      card.props.onResponderRelease(makeTouchEvent(45, 0, 280, false, 200));
      fireEvent(toggle, 'responderGrant', makeTouchEvent(0, 0, 300, true, 300));
      fireEvent.press(toggle);
    });
    expect(onToggleSpy).toHaveBeenCalledTimes(1);

    act(() => {
      fireEvent.press(toggle);
    });
    expect(onToggleSpy).toHaveBeenCalledTimes(1);

    // After 120ms lock expires, left-swipe on completed task toggles back
    await act(async () => {
      await new Promise((r) => setTimeout(r, 140));
    });
    act(() => {
      card.props.onResponderGrant(makeTouchEvent(0, 0, 400, true, 400));
      card.props.onResponderMove(makeTouchEvent(-95, 0, 450, true, 400));
      card.props.onResponderRelease(makeTouchEvent(-95, 0, 480, false, 400));
    });
    expect(onToggleSpy).toHaveBeenCalledTimes(2);

    // Active (+360) and Done (-360) slide-out animations
    const timingSpy = jest.spyOn(Animated, 'timing');
    const activeSpy = jest.fn();
    const { getByTestId: getActive } = render(
      <GestureHarness activeFilter="active" onToggleSpy={activeSpy} onDelete={jest.fn()} />,
    );
    timingSpy.mockClear();
    fireEvent.press(getActive('toggle'));
    expect(timingSpy).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ toValue: 360, duration: 240 }),
    );
    await act(async () => {
      await new Promise((r) => setTimeout(r, 260));
    });
    expect(activeSpy).toHaveBeenCalledTimes(1);

    const doneSpy = jest.fn();
    const { getByTestId: getDone } = render(
      <GestureHarness initialCompleted activeFilter="done" onToggleSpy={doneSpy} onDelete={jest.fn()} />,
    );
    timingSpy.mockClear();
    fireEvent.press(getDone('toggle'));
    expect(timingSpy).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ toValue: -360, duration: 240 }),
    );
    await act(async () => {
      await new Promise((r) => setTimeout(r, 260));
    });
    expect(doneSpy).toHaveBeenCalledTimes(1);
    timingSpy.mockRestore();
  });
});
