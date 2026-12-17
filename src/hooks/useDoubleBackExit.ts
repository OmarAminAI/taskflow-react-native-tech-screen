import { useCallback, useEffect, useLayoutEffect, useRef, useState } from 'react';
import { BackHandler, Platform } from 'react-native';
import type { DockTab } from '../components/BottomDock';
import type { AppView } from '../types/task';

export const EXIT_CONFIRM_TIMEOUT_MS = 2000;

export interface DoubleBackExitOptions {
  activeView: AppView;
  prevMainView: DockTab;
  onNavigate: (next: AppView) => void;
}

/**
 * Handles both Android hardware back presses and the top-left Header back button:
 * - In `settings`, navigates back to `prevMainView`.
 * - In `dashboard`, navigates back to `tasks`.
 * - In `tasks` (root), requires two presses within `EXIT_CONFIRM_TIMEOUT_MS` to exit.
 */
export function useDoubleBackExit({
  activeView,
  prevMainView,
  onNavigate,
}: DoubleBackExitOptions) {
  const [exitPromptVisible, setExitPromptVisible] = useState(false);
  const exitArmedRef = useRef(false);
  const exitTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);

  const latestRef = useRef({ activeView, prevMainView, onNavigate });
  useLayoutEffect(() => {
    latestRef.current = { activeView, prevMainView, onNavigate };
  }, [activeView, prevMainView, onNavigate]);

  const disarmExit = useCallback(() => {
    if (exitTimerRef.current) {
      clearTimeout(exitTimerRef.current);
      exitTimerRef.current = null;
    }
    exitArmedRef.current = false;
    setExitPromptVisible(false);
  }, []);

  useEffect(() => {
    if (activeView !== 'tasks' && exitArmedRef.current) {
      disarmExit();
    }
  }, [activeView, disarmExit]);

  const handleBackPress = useCallback(() => {
    const { activeView: view, prevMainView: prev, onNavigate: navigate } =
      latestRef.current;

    if (view === 'settings') {
      disarmExit();
      navigate(prev);
      return true;
    }

    if (view === 'dashboard') {
      disarmExit();
      navigate('tasks');
      return true;
    }

    if (exitArmedRef.current) {
      disarmExit();
      BackHandler.exitApp();
      if (Platform.OS === 'web' && typeof window !== 'undefined') {
        window.close?.();
      }
      return true;
    }

    exitArmedRef.current = true;
    setExitPromptVisible(true);
    if (exitTimerRef.current) clearTimeout(exitTimerRef.current);
    exitTimerRef.current = setTimeout(() => {
      exitTimerRef.current = null;
      exitArmedRef.current = false;
      setExitPromptVisible(false);
    }, EXIT_CONFIRM_TIMEOUT_MS);
    return true;
  }, [disarmExit]);

  useEffect(() => {
    const subscription = BackHandler.addEventListener(
      'hardwareBackPress',
      handleBackPress,
    );

    return () => {
      subscription.remove();
      if (exitTimerRef.current) {
        clearTimeout(exitTimerRef.current);
        exitTimerRef.current = null;
      }
    };
  }, [handleBackPress]);

  return { exitPromptVisible, handleBackPress };
}
