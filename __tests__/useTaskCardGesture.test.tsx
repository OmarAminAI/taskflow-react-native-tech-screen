import React from 'react';
import { act, fireEvent, render } from '@testing-library/react-native';
import { Animated, Pressable, View } from 'react-native';
import { useTaskCardGesture } from '../src/hooks/useTaskCardGesture';
import type { TaskFilter } from '../src/types/task';

interface HarnessProps {
  id?: string;
  completed: boolean;
  activeFilter: TaskFilter;
  onToggle: (id: string) => void;
  onDelete: (id: string) => void;
}

function GestureHarness({
  id = 't-1',
  completed,
  activeFilter,
  onToggle,
  onDelete,
}: HarnessProps) {
  const gesture = useTaskCardGesture({
    id,
    completed,
    activeFilter,
    onToggle,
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
  it('captures horizontal swipes, ignores jitter/vertical drags, and guards delete-button drift', async () => {
    const onToggle = jest.fn();
    const onDelete = jest.fn();
    const { getByTestId } = render(
      <GestureHarness completed={false} activeFilter="all" onToggle={onToggle} onDelete={onDelete} />,
    );

    const card = getByTestId('card');
    const del = getByTestId('delete');

    // Jitter (<= 6px) and vertical drag (|dy| >= |dx|) are not captured
    expect(card.props.onMoveShouldSetResponderCapture(makeTouchEvent(4, 0, 130, true, 100))).toBe(false);
    expect(card.props.onMoveShouldSetResponderCapture(makeTouchEvent(10, 20, 230, true, 200))).toBe(false);

    // Delete-button press with > 6px horizontal drift is not hijacked
    await act(async () => {
      fireEvent(del, 'responderGrant', makeTouchEvent(0, 0, 300, true, 300));
      expect(card.props.onMoveShouldSetResponderCapture(makeTouchEvent(24, 0, 340, true, 300))).toBe(false);
      fireEvent(del, 'responderTerminate', makeTouchEvent(24, 0, 380, false, 300));
      await new Promise((r) => setTimeout(r, 150));
    });
    expect(onDelete).not.toHaveBeenCalled();

    // Horizontal swipe captures after delete release
    expect(card.props.onMoveShouldSetResponderCapture(makeTouchEvent(45, 0, 530, true, 500))).toBe(true);
  });

  it('suppresses same-tick Web click after capture/move while allowing fast taps and preventing double-toggle', () => {
    const onToggle = jest.fn();
    const onDelete = jest.fn();
    const { getByTestId } = render(
      <GestureHarness completed={false} activeFilter="all" onToggle={onToggle} onDelete={onDelete} />,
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
    expect(onToggle).not.toHaveBeenCalled();

    // Fast tap (pressIn -> press) right after a short swipe still toggles once, and rapid second tap is locked
    act(() => {
      card.props.onResponderGrant(makeTouchEvent(0, 0, 200, true, 200));
      card.props.onResponderMove(makeTouchEvent(45, 0, 250, true, 200));
      card.props.onResponderRelease(makeTouchEvent(45, 0, 280, false, 200));
      fireEvent(toggle, 'responderGrant', makeTouchEvent(0, 0, 300, true, 300));
      fireEvent.press(toggle);
      fireEvent.press(toggle);
    });
    expect(onToggle).toHaveBeenCalledTimes(1);

    // Wrong-direction swipe and terminate do not toggle
    act(() => {
      card.props.onResponderGrant(makeTouchEvent(0, 0, 400, true, 400));
      card.props.onResponderMove(makeTouchEvent(-95, 0, 450, true, 400));
      card.props.onResponderRelease(makeTouchEvent(-95, 0, 480, false, 400));
      card.props.onResponderGrant(makeTouchEvent(0, 0, 500, true, 500));
      card.props.onResponderMove(makeTouchEvent(95, 0, 550, true, 500));
      card.props.onResponderTerminate(makeTouchEvent(95, 0, 580, false, 500));
    });
    expect(onToggle).toHaveBeenCalledTimes(1);
  });
});
