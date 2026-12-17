import React, { useEffect, useLayoutEffect, useMemo, useRef, useState } from 'react';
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
import { FilterBar } from '../components/FilterBar';
import { Header } from '../components/Header';
import { SettingsView } from '../components/SettingsView';
import { SloshGauge } from '../components/SloshGauge';
import { TaskInput } from '../components/TaskInput';
import { TaskItem } from '../components/TaskItem';
import { UndoToast } from '../components/UndoToast';
import {
  createInitialTasks,
  formatShortDate,
  getTodayIso,
  PRIORITY_RANK,
  UNDO_TIMEOUT_MS,
} from '../constants/tasks';
import { MAX_CONTAINER_WIDTH, resolveThemeColors, SPACING } from '../theme/tokens';
import type {
  AppView,
  ColorMode,
  PendingUndo,
  SortOption,
  Task,
  TaskCategory,
  TaskFilter,
  TaskPriority,
  ThemeId,
} from '../types/task';
import { triggerLightHaptic, triggerSelectionHaptic } from '../utils/haptics';

const SORT_CYCLE: readonly SortOption[] = ['newest', 'priority', 'dueDate'];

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

  const [tasks, setTasks] = useState<Task[]>(() => createInitialTasks(todayIso));
  const [activeView, setActiveView] = useState<AppView>('tasks');
  const [prevMainView, setPrevMainView] = useState<DockTab>('tasks');

  const [filter, setFilter] = useState<TaskFilter>('all');
  const [priorityFilter, setPriorityFilter] = useState<TaskPriority | null>(null);
  const [categoryFilter, setCategoryFilter] = useState<TaskCategory | null>(null);
  const [dateFilter, setDateFilter] = useState<string | null>(null);
  const [sortBy, setSortBy] = useState<SortOption>('newest');

  const [colorMode, setColorMode] = useState<ColorMode>('system');
  const [themeId, setThemeId] = useState<ThemeId>('dusk');
  const [pureBlack, setPureBlack] = useState(false);
  const [hapticsEnabled, setHapticsEnabled] = useState(true);

  const [selectedDashboardDate, setSelectedDashboardDate] = useState<string | null>(null);
  const [pendingUndo, setPendingUndo] = useState<PendingUndo | null>(null);

  const undoTimerRef = useRef<ReturnType<typeof setTimeout> | null>(null);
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

  useEffect(() => {
    return () => {
      if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    };
  }, []);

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

  const handleAddTask = (
    description: string,
    category: TaskCategory,
    priority: TaskPriority,
    dueDate: string,
  ) => {
    triggerLightHaptic(hapticsEnabled);
    const newTask: Task = {
      id: `${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
      description,
      completed: false,
      category,
      priority,
      dueDate,
      createdAt: Date.now(),
    };
    setTasks((prev) => [newTask, ...prev]);
  };

  const handleToggleTask = (id: string) => {
    triggerSelectionHaptic(hapticsEnabled);
    setTasks((prev) =>
      prev.map((task) =>
        task.id === id ? { ...task, completed: !task.completed } : task,
      ),
    );
  };

  const clearPendingUndo = () => {
    if (undoTimerRef.current) {
      clearTimeout(undoTimerRef.current);
      undoTimerRef.current = null;
    }
    setPendingUndo(null);
  };

  const handleDeleteTask = (id: string) => {
    const index = tasks.findIndex((t) => t.id === id);
    if (index === -1) return;

    triggerLightHaptic(hapticsEnabled);
    const removed = tasks[index];
    setTasks((prev) => prev.filter((t) => t.id !== id));
    setPendingUndo({ task: removed, index });
    if (undoTimerRef.current) clearTimeout(undoTimerRef.current);
    undoTimerRef.current = setTimeout(() => {
      setPendingUndo(null);
    }, UNDO_TIMEOUT_MS);
  };

  const handleUndoDelete = () => {
    if (!pendingUndo) return;
    triggerLightHaptic(hapticsEnabled);
    const { task, index } = pendingUndo;
    clearPendingUndo();
    setTasks((prev) => {
      const insertAt = Math.min(index, prev.length);
      return [...prev.slice(0, insertAt), task, ...prev.slice(insertAt)];
    });
  };

  const handleDrillToTasks = (
    nextFilter: TaskFilter,
    nextPriority: TaskPriority | null,
    nextCategory: TaskCategory | null,
    nextDate: string | null,
  ) => {
    setFilter(nextFilter);
    setPriorityFilter(nextPriority);
    setCategoryFilter(nextCategory);
    setDateFilter(nextDate);
    switchView('tasks');
  };

  const handleCycleSort = () => {
    triggerSelectionHaptic(hapticsEnabled);
    setSortBy((prev) => {
      const nextIndex = (SORT_CYCLE.indexOf(prev) + 1) % SORT_CYCLE.length;
      return SORT_CYCLE[nextIndex];
    });
  };

  const completedCount = useMemo(
    () => tasks.filter((t) => t.completed).length,
    [tasks],
  );

  const counts = useMemo(
    () => ({
      all: tasks.length,
      active: tasks.length - completedCount,
      done: completedCount,
    }),
    [tasks.length, completedCount],
  );

  const todayTasks = useMemo(
    () => tasks.filter((t) => t.dueDate === todayIso),
    [tasks, todayIso],
  );
  const completedToday = useMemo(
    () => todayTasks.filter((t) => t.completed).length,
    [todayTasks],
  );

  const visibleTasks = useMemo(() => {
    const filtered = tasks.filter((task) => {
      if (filter === 'active' && task.completed) return false;
      if (filter === 'done' && !task.completed) return false;
      if (priorityFilter && task.priority !== priorityFilter) return false;
      if (categoryFilter && task.category !== categoryFilter) return false;
      if (dateFilter && task.dueDate !== dateFilter) return false;
      return true;
    });

    return [...filtered].sort((a, b) => {
      if (sortBy === 'priority') {
        return PRIORITY_RANK[a.priority] - PRIORITY_RANK[b.priority];
      }
      if (sortBy === 'dueDate') {
        return a.dueDate.localeCompare(b.dueDate);
      }
      return b.createdAt - a.createdAt;
    });
  }, [tasks, filter, priorityFilter, categoryFilter, dateFilter, sortBy]);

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
                completedCount={completedCount}
                totalCount={tasks.length}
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
                      completedToday={completedToday}
                      totalToday={todayTasks.length}
                      todayLabel={formatShortDate(todayIso)}
                      colors={colors}
                    />

                    <TaskInput
                      todayIso={todayIso}
                      colors={colors}
                      onAddTask={handleAddTask}
                    />

                    <FilterBar
                      filter={filter}
                      counts={counts}
                      sortBy={sortBy}
                      priorityFilter={priorityFilter}
                      categoryFilter={categoryFilter}
                      dateFilter={dateFilter}
                      colors={colors}
                      onChangeFilter={(next) => {
                        triggerSelectionHaptic(hapticsEnabled);
                        setFilter(next);
                      }}
                      onCycleSort={handleCycleSort}
                      onTogglePriority={(pri) => {
                        triggerSelectionHaptic(hapticsEnabled);
                        setPriorityFilter((prev) => (prev === pri ? null : pri));
                      }}
                      onToggleCategory={(cat) => {
                        triggerSelectionHaptic(hapticsEnabled);
                        setCategoryFilter((prev) => (prev === cat ? null : cat));
                      }}
                      onClearDateFilter={() => setDateFilter(null)}
                    />

                    <View style={styles.taskList}>
                      {visibleTasks.length === 0 ? (
                        <EmptyState
                          filter={filter}
                          hasSubFilter={Boolean(
                            priorityFilter || categoryFilter || dateFilter,
                          )}
                          colors={colors}
                        />
                      ) : (
                        visibleTasks.map((task) => (
                          <TaskItem
                            key={task.id}
                            task={task}
                            activeFilter={filter}
                            colors={colors}
                            onToggle={handleToggleTask}
                            onDelete={handleDeleteTask}
                          />
                        ))
                      )}
                    </View>
                  </View>
                )}

                {activeView === 'dashboard' && (
                  <DashboardView
                    tasks={tasks}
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
                    completedCount={completedCount}
                    totalCount={tasks.length}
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
                    onClearCompleted={() => {
                      triggerLightHaptic(hapticsEnabled);
                      clearPendingUndo();
                      setTasks((prev) => prev.filter((t) => !t.completed));
                    }}
                    onClearAll={() => {
                      triggerLightHaptic(hapticsEnabled);
                      clearPendingUndo();
                      setTasks([]);
                    }}
                  />
                )}
              </Animated.View>
            </ScrollView>

            <UndoToast
              visible={pendingUndo !== null}
              colors={colors}
              onUndo={handleUndoDelete}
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
