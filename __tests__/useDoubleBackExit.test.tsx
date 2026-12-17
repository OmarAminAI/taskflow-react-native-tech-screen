import React from 'react';
import { act, render } from '@testing-library/react-native';
import { BackHandler, Text, View } from 'react-native';
import type { DockTab } from '../src/components/BottomDock';
import {
  EXIT_CONFIRM_TIMEOUT_MS,
  useDoubleBackExit,
} from '../src/hooks/useDoubleBackExit';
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
  it('navigates back from Settings/Dashboard and exits only on double back press within 2s on Tasks', () => {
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

      // Unmount removes subscription cleanly
      unmount();
      expect(removeSpy).toHaveBeenCalledTimes(1);
    } finally {
      addSpy.mockRestore();
      exitSpy.mockRestore();
      jest.useRealTimers();
    }
  });
});
