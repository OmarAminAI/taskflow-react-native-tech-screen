import React, { useCallback, useLayoutEffect, useMemo, useRef, useState } from 'react';
import {
  Animated,
  KeyboardAvoidingView,
  Platform,
  ScrollView,
  StyleSheet,
  useColorScheme,
  View,
} from 'react-native';
import { StatusBar } from 'expo-status-bar';
import { SafeAreaView } from 'react-native-safe-area-context';
import { BottomDock, type DockTab } from '../components/BottomDock';
import { DashboardView } from '../components/DashboardView';
import { EmptyState } from '../components/EmptyState';
import { ExitToast } from '../components/ExitToast';
import { FilterBar } from '../components/FilterBar';
import { Header } from '../components/Header';
import { SettingsView } from '../components/SettingsView';
import { SloshGauge } from '../components/SloshGauge';
import { TaskInput } from '../components/TaskInput';
import { TaskItem } from '../components/TaskItem';
import { UndoToast } from '../components/UndoToast';
import { formatShortDate, getTodayIso } from '../constants/tasks';
import { useDoubleBackExit } from '../hooks/useDoubleBackExit';
import { useTaskCollection } from '../hooks/useTaskCollection';
import { MAX_CONTAINER_WIDTH, resolveThemeColors, SPACING } from '../theme/tokens';
import type {
  AppView,
  ColorMode,
  TaskCategory,
  TaskFilter,
  TaskPriority,
  ThemeId,
} from '../types/task';
import { triggerLightHaptic, triggerSelectionHaptic } from '../utils/haptics';

function interpolateHex(fromHex: string, toHex: string, t: number): string {
  const clamped = Math.max(0, Math.min(1, t));
  const parse = (hex: string) => {
    const clean = hex.replace('#', '');
    return [
      parseInt(clean.slice(0, 2), 16),
      parseInt(clean.slice(2, 4), 16),
      parseInt(clean.slice(4, 6), 16),
    ];
  };
  const [r1, g1, b1] = parse(fromHex);
  const [r2, g2, b2] = parse(toHex);
  const lerp = (a: number, b: number) => Math.round(a + (b - a) * clamped);
  const toHexByte = (n: number) => n.toString(16).padStart(2, '0');
  return `#${toHexByte(lerp(r1, r2))}${toHexByte(lerp(g1, g2))}${toHexByte(lerp(b1, b2))}`;
}

/**
 * Root Task Manager screen.
 * Owns all local component state (`useState`) and passes explicit props down to presentational views.
 */
export function TaskManagerScreen() {
  const systemScheme = useColorScheme();
  const todayIso = useMemo(() => getTodayIso(), []);

  const [activeView, setActiveView] = useState<AppView>('tasks');
  const [prevMainView, setPrevMainView] = useState<DockTab>('tasks');

  const [colorMode, setColorMode] = useState<ColorMode>('system');
  const [themeId, setThemeId] = useState<ThemeId>('dusk');
  const [pureBlack, setPureBlack] = useState(false);
  const [hapticsEnabled, setHapticsEnabled] = useState(true);

  const [selectedDashboardDate, setSelectedDashboardDate] = useState<string | null>(null);

  const handleFeedback = useCallback(
    (kind: 'light' | 'selection') => {
      if (kind === 'light') triggerLightHaptic(hapticsEnabled);
      else triggerSelectionHaptic(hapticsEnabled);
    },
    [hapticsEnabled],
  );

  const collection = useTaskCollection(todayIso, handleFeedback);

  const viewTransition = useRef(new Animated.Value(1)).current;
  const themeAnim = useRef(new Animated.Value(1)).current;
  const [canvasPair, setCanvasPair] = useState<{ from: string; to: string } | null>(null);
  const activePairRef = useRef<{ from: string; to: string } | null>(null);

  const colors = useMemo(
    () => resolveThemeColors(themeId, colorMode, systemScheme, pureBlack),
    [themeId, colorMode, systemScheme, pureBlack],
  );

  useLayoutEffect(() => {
    const currentPair = activePairRef.current;
    if (!currentPair) {
      const initial = { from: colors.canvas, to: colors.canvas };
      activePairRef.current = initial;
      setCanvasPair(initial);
      return;
    }

    if (currentPair.to === colors.canvas) return;

    let startHex = currentPair.to;
    themeAnim.stopAnimation((val) => {
      startHex = interpolateHex(currentPair.from, currentPair.to, val);
    });

    const nextPair = { from: startHex, to: colors.canvas };
    activePairRef.current = nextPair;
    setCanvasPair(nextPair);
    themeAnim.setValue(0);
    Animated.timing(themeAnim, {
      toValue: 1,
      duration: 260,
      useNativeDriver: false,
    }).start();
  }, [colors.canvas, themeAnim]);

  const animateViewTransition = () => {
    viewTransition.setValue(0);
    Animated.timing(viewTransition, {
      toValue: 1,
      duration: 190,
      useNativeDriver: true,
    }).start();
  };

  const switchView = (next: AppView) => {
    if (next === activeView) return;
    triggerSelectionHaptic(hapticsEnabled);
    if (next !== 'settings') {
      setPrevMainView(next);
    }
    setActiveView(next);
    animateViewTransition();
  };

  const { exitPromptVisible } = useDoubleBackExit({
    activeView,
    prevMainView,
    onNavigate: switchView,
  });

  const handleDrillToTasks = (
    nextFilter: TaskFilter,
    nextPriority: TaskPriority | null,
    nextCategory: TaskCategory | null,
    nextDate: string | null,
  ) => {
    collection.drillToFilter(nextFilter, nextPriority, nextCategory, nextDate);
    switchView('tasks');
  };

  const viewTranslateY = viewTransition.interpolate({
    inputRange: [0, 1],
    outputRange: [8, 0],
  });

  const animatedCanvas = themeAnim.interpolate({
    inputRange: [0, 1],
    outputRange: [
      canvasPair?.from ?? colors.canvas,
      canvasPair?.to ?? colors.canvas,
    ],
  });

  const themeContentOpacity = themeAnim.interpolate({
    inputRange: [0, 0.35, 1],
    outputRange: [0.85, 0.94, 1],
  });

  return (
    <Animated.View style={[styles.safeArea, { backgroundColor: animatedCanvas }]}>
      <SafeAreaView
        style={styles.flex}
        edges={['top', 'left', 'right', 'bottom']}
      >
        <StatusBar style={colors.isDark ? 'light' : 'dark'} />

        <KeyboardAvoidingView
          style={styles.flex}
          behavior={Platform.OS === 'ios' ? 'padding' : undefined}
        >
          <Animated.View
            style={[styles.outerCenter, { opacity: themeContentOpacity }]}
          >
          <View style={styles.container}>
            <ScrollView
              contentContainerStyle={styles.scrollContent}
              keyboardShouldPersistTaps="handled"
              showsVerticalScrollIndicator={false}
            >
              <Header
                activeView={activeView}
                completedCount={collection.completedCount}
                totalCount={collection.tasks.length}
                colors={colors}
                onOpenSettings={() => switchView('settings')}
                onCloseSettings={() => switchView(prevMainView)}
              />

              <Animated.View
                style={{
                  opacity: viewTransition,
                  transform: [{ translateY: viewTranslateY }],
                }}
              >
                {activeView === 'tasks' && (
                  <View style={styles.sectionStack}>
                    <SloshGauge
                      completedToday={collection.completedToday}
                      totalToday={collection.todayTotal}
                      todayLabel={formatShortDate(todayIso)}
                      colors={colors}
                    />

                    <TaskInput
                      todayIso={todayIso}
                      colors={colors}
                      onAddTask={collection.addTask}
                    />

                    <FilterBar
                      controls={collection.filterControls}
                      counts={collection.counts}
                      colors={colors}
                    />

                    <View style={styles.taskList}>
                      {collection.visibleTasks.length === 0 ? (
                        <EmptyState
                          filter={collection.filterControls.filter}
                          hasSubFilter={collection.hasSubFilter}
                          colors={colors}
                        />
                      ) : (
                        collection.visibleTasks.map((task) => (
                          <TaskItem
                            key={task.id}
                            task={task}
                            activeFilter={collection.filterControls.filter}
                            colors={colors}
                            onToggle={collection.toggleTask}
                            onDelete={collection.deleteTask}
                          />
                        ))
                      )}
                    </View>
                  </View>
                )}

                {activeView === 'dashboard' && (
                  <DashboardView
                    tasks={collection.tasks}
                    todayIso={todayIso}
                    selectedDate={selectedDashboardDate}
                    colors={colors}
                    onToggleDate={(iso) => {
                      triggerSelectionHaptic(hapticsEnabled);
                      setSelectedDashboardDate((prev) =>
                        prev === iso ? null : iso,
                      );
                    }}
                    onClearDate={() => setSelectedDashboardDate(null)}
                    onDrillToTasks={handleDrillToTasks}
                  />
                )}

                {activeView === 'settings' && (
                  <SettingsView
                    colorMode={colorMode}
                    themeId={themeId}
                    pureBlack={pureBlack}
                    hapticsEnabled={hapticsEnabled}
                    completedCount={collection.completedCount}
                    totalCount={collection.tasks.length}
                    colors={colors}
                    onChangeColorMode={(mode) => {
                      triggerSelectionHaptic(hapticsEnabled);
                      setColorMode(mode);
                    }}
                    onChangeThemeId={(id) => {
                      triggerSelectionHaptic(hapticsEnabled);
                      setThemeId(id);
                    }}
                    onTogglePureBlack={() => setPureBlack((prev) => !prev)}
                    onToggleHaptics={() => setHapticsEnabled((prev) => !prev)}
                    onClearCompleted={collection.clearCompleted}
                    onClearAll={collection.clearAll}
                  />
                )}
              </Animated.View>
            </ScrollView>

            <UndoToast
              visible={collection.canUndo}
              colors={colors}
              onUndo={collection.undoDelete}
            />

            <ExitToast
              visible={exitPromptVisible}
              offsetAboveUndo={collection.canUndo}
              colors={colors}
            />

            {activeView !== 'settings' && (
              <BottomDock
                activeTab={activeView}
                colors={colors}
                onSelectTab={(tab) => switchView(tab)}
              />
            )}
          </View>
          </Animated.View>
        </KeyboardAvoidingView>
      </SafeAreaView>
    </Animated.View>
  );
}

const styles = StyleSheet.create({
  safeArea: {
    flex: 1,
  },
  flex: {
    flex: 1,
  },
  outerCenter: {
    flex: 1,
    alignItems: 'center',
  },
  container: {
    flex: 1,
    width: '100%',
    maxWidth: MAX_CONTAINER_WIDTH,
    position: 'relative',
  },
  scrollContent: {
    paddingHorizontal: SPACING.xl,
    paddingTop: SPACING.md,
    paddingBottom: 110,
  },
  sectionStack: {
    gap: SPACING.md,
  },
  taskList: {
    gap: SPACING.sm + 2,
  },
});
