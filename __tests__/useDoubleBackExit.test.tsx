import React from 'react';
import { act, render } from '@testing-library/react-native';
import { Animated, BackHandler, Text, View } from 'react-native';
import type { DockTab } from '../src/components/BottomDock';
import { ExitToast } from '../src/components/ExitToast';
import {
  EXIT_CONFIRM_TIMEOUT_MS,
  useDoubleBackExit,
} from '../src/hooks/useDoubleBackExit';
import { resolveThemeColors } from '../src/theme/tokens';
import type { AppView } from '../src/types/task';

function BackHarness({
  activeView,
  prevMainView = 'tasks',
  onNavigate,
}: {
  activeView: AppView;
  prevMainView?: DockTab;
  onNavigate: (next: AppView) => void;
}) {
  const { exitPromptVisible } = useDoubleBackExit({
    activeView,
    prevMainView,
    onNavigate,
  });
  return (
    <View>
      <Text testID="prompt">{String(exitPromptVisible)}</Text>
    </View>
  );
}

describe('useDoubleBackExit', () => {
  it('navigates back from Settings/Dashboard, disarms on view change, and exits on double back within 2s', () => {
    jest.useFakeTimers();
    let capturedHandler: Parameters<typeof BackHandler.addEventListener>[1] | null = null;
    const removeSpy = jest.fn();
    const addSpy = jest
      .spyOn(BackHandler, 'addEventListener')
      .mockImplementation((_event, handler) => {
        capturedHandler = handler;
        return { remove: removeSpy };
      });
    const exitSpy = jest.spyOn(BackHandler, 'exitApp').mockImplementation(() => {});
    const fireBack = () => capturedHandler!({} as never);

    try {
      const onNavigate = jest.fn();
      const { getByTestId, rerender, unmount } = render(
        <BackHarness activeView="settings" prevMainView="dashboard" onNavigate={onNavigate} />,
      );

      expect(addSpy).toHaveBeenCalledWith('hardwareBackPress', expect.any(Function));
      expect(capturedHandler).not.toBeNull();

      // Settings -> returns to prevMainView ('dashboard')
      act(() => {
        expect(fireBack()).toBe(true);
      });
      expect(onNavigate).toHaveBeenCalledWith('dashboard');
      expect(exitSpy).not.toHaveBeenCalled();

      // Dashboard -> returns to 'tasks'
      rerender(<BackHarness activeView="dashboard" prevMainView="dashboard" onNavigate={onNavigate} />);
      act(() => {
        expect(fireBack()).toBe(true);
      });
      expect(onNavigate).toHaveBeenCalledWith('tasks');
      expect(exitSpy).not.toHaveBeenCalled();

      // First back on 'tasks' -> arms prompt, does NOT exit
      rerender(<BackHarness activeView="tasks" prevMainView="tasks" onNavigate={onNavigate} />);
      act(() => {
        expect(fireBack()).toBe(true);
      });
      expect(getByTestId('prompt').props.children).toBe('true');
      expect(exitSpy).not.toHaveBeenCalled();

      // Navigating away from 'tasks' while armed disarms the prompt and requires 2 presses upon return
      rerender(<BackHarness activeView="dashboard" prevMainView="dashboard" onNavigate={onNavigate} />);
      expect(getByTestId('prompt').props.children).toBe('false');
      rerender(<BackHarness activeView="tasks" prevMainView="tasks" onNavigate={onNavigate} />);
      act(() => {
        expect(fireBack()).toBe(true);
      });
      expect(getByTestId('prompt').props.children).toBe('true');
      expect(exitSpy).not.toHaveBeenCalled();

      // Timeout expires -> disarms prompt, next press re-arms instead of exiting
      act(() => {
        jest.advanceTimersByTime(EXIT_CONFIRM_TIMEOUT_MS);
      });
      expect(getByTestId('prompt').props.children).toBe('false');

      act(() => {
        expect(fireBack()).toBe(true);
      });
      expect(getByTestId('prompt').props.children).toBe('true');
      expect(exitSpy).not.toHaveBeenCalled();

      // Second press within 2s -> calls BackHandler.exitApp() and disarms prompt
      act(() => {
        jest.advanceTimersByTime(500);
        expect(fireBack()).toBe(true);
      });
      expect(exitSpy).toHaveBeenCalledTimes(1);
      expect(getByTestId('prompt').props.children).toBe('false');

      // Re-arm and unmount while timer is active: cleans up subscription and timer safely
      act(() => {
        expect(fireBack()).toBe(true);
      });
      expect(getByTestId('prompt').props.children).toBe('true');
      unmount();
      expect(removeSpy).toHaveBeenCalledTimes(1);
      act(() => {
        jest.advanceTimersByTime(EXIT_CONFIRM_TIMEOUT_MS);
      });
    } finally {
      addSpy.mockRestore();
      exitSpy.mockRestore();
      jest.useRealTimers();
    }
  });
});

describe('ExitToast', () => {
  it('renders only when visible, supports offsetAboveUndo, and cleans up animations on unmount', () => {
    const colors = resolveThemeColors('dusk', 'light', 'light', false);
    const timingSpy = jest.spyOn(Animated, 'timing');

    // Initial mount with visible=false should not render or run hide animation
    const { queryByText, getByTestId, getByText, rerender, unmount } = render(
      <ExitToast visible={false} offsetAboveUndo={false} colors={colors} />,
    );
    expect(queryByText('Press back again to exit')).toBeNull();
    expect(timingSpy).not.toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ duration: 160 }),
    );

    // Becoming visible renders with pointerEvents="none" and accessibilityLiveRegion="polite"
    rerender(<ExitToast visible offsetAboveUndo colors={colors} />);
    expect(getByText('Press back again to exit')).toBeTruthy();
    const container = getByTestId('exit-toast');
    expect(container.props.pointerEvents).toBe('none');
    expect(container.props.accessibilityLiveRegion).toBe('polite');

    // Toggling offsetAboveUndo off animates with 140ms delay to avoid colliding with UndoToast exit
    timingSpy.mockClear();
    rerender(<ExitToast visible offsetAboveUndo={false} colors={colors} />);
    expect(timingSpy).toHaveBeenCalledWith(
      expect.anything(),
      expect.objectContaining({ toValue: 0, duration: 180, delay: 140 }),
    );

    // Hiding and unmounting mid-animation cleans up safely
    rerender(<ExitToast visible={false} offsetAboveUndo={false} colors={colors} />);
    unmount();
    timingSpy.mockRestore();
  });
});
