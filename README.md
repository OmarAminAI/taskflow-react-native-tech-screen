# Taskflow — React Native Task Manager

A clean, tactile **Task Manager** mobile and web application built with **Expo** and **TypeScript** for the Chapter One React Native Tech Screen.

---

## Features

### Core Task Management (`Tasks` View)
- **Add Task:** Inline input with trimmed validation (1–160 characters), a `130+` character counter, and collapsible **Tags & Priority** (`Work`, `Personal`, `Design`, `Health` · `Low`, `Medium`, `High`) and **Due Date** (defaults to Today) drawers.
- **Mark Task as Complete (`SpringCheck`):** Tap any task row/checkbox or **swipe right** (≥ 80px) on an active task to mark it complete with a spring-animated box fill, SVG checkmark draw-in, opacity dim, and strikethrough. In the `Active` tab, completing a task slides it right and removes it from the active list; in `Done`, un-completing slides it left.
- **Undo Completion by Swipe:** **Swipe left** (≤ -80px) on a completed task to reveal the red `Undone` flag and smoothly un-scratch it back to active.
- **Delete & Undo:** Explicit delete button with a 180ms slide-out animation and a **3.5-second Undo toast** that restores the task at its original index.
- **Task List, Filter & Sort:** Displays all tasks with animated `All | Active | Done` segmented tabs and live counts, plus a collapsible **Sort** (`Newest`, `Priority`, `Due Date`), **Priority**, and **Category** filter drawer.
- **Today Progress Bottle (`SloshGauge`):** Live animated liquid tank meter on the `Tasks` view tracking Today's completion percentage.

### Interactive Analytics & Calendar (`Dashboard` View)
- **Context Meter:** 40-mark segmented radial dial with an expandable category breakdown and pin-to-filter interaction.
- **2×2 Interactive KPI Grid:** `Total Tasks`, `Active`, `Done`, and `High Priority` cards that drill straight into the filtered `Tasks` view on tap.
- **Weekly Activity Sparkline Chart:** 7-day SVG area+line sparkline (`Su`–`Sa`) with `←` / `→` week navigation and interactive `Su–Sa` day chips.
- **Monthly Calendar Grid:** Each day displays its task count and a rectangular vertical completion pole (theme-colored bottom fill for completed tasks, muted gray track on top for active tasks).
- **Bidirectional Sync & Day Scoping:** Selecting any day in either the Weekly Chart or Calendar scopes `ContextMeter` and the KPI Grid to that day and automatically syncs the other view to the matching week/month.

### Appearance, Settings & Navigation
- **Settings (`Settings` View):** Accessible from the top-right gear icon. Includes `System` / `Dark` / `Light` mode, **9 Theme Presets** (`Dusk`, `Ember`, `Monochrome`, `Catppuccin`, `Nord`, `Rosé Pine`, `Solarized`, `Dracula`, `Everforest`), `Pure black (AMOLED)` and `Haptics` toggles, `Clear completed tasks` / `Clear all tasks` with a confirmation modal, and credits (`all Credits to Omar Amin`).
- **Android Double-Back to Exit:** Pressing the hardware back button from `Settings` or `Dashboard` returns to the previous view; on `Tasks` (root), pressing back once shows `"Press back again to exit"` and pressing again within 2 seconds exits the app.

---

## Using the App (Special Instructions)

1. **Quick Task Capture:** Type a task in `"Add a new task..."` and press Return or `+`. Optionally expand the tag or calendar buttons to set `Category`, `Priority`, or `Due Date` before submitting.
2. **Completing & Reopening Tasks:** Tap a task row/checkbox, or swipe **right** on an active task (green `Completed` flag) / swipe **left** on a completed task (red `Undone` flag).
3. **Accidental Delete Recovery:** Tapping the trash icon removes the task and opens the bottom `Undo` banner for **3.5 seconds** to restore it in place.
4. **Scoping Dashboard by Day:** Tap any day on the **Weekly Chart** or **Calendar** to inspect that day's metrics; tap `"Show All Days ×"` (or the same day again) to return to all-time metrics.
5. **Exiting on Android:** Press the system Back button twice within **2 seconds** from the `Tasks` screen.

---

## State & Architecture

All application state is managed locally using React hooks (`useReducer` and `useState` — no external storage or global state libraries) and passed down via explicit TypeScript `props`:

```text
App.tsx
└── src/
    ├── screens/TaskManagerScreen.tsx       # Root screen: view routing, animated theme canvas, modal/toast coordination
    ├── hooks/
    │   ├── useTaskCollection.ts            # Deep module: taskCollectionReducer, selector, filters, sort, 3.5s Pending Undo timer
    │   ├── useSyncedPeriod.ts              # Deep module: period state, bidirectional date/anchor sync, directional slide-fade
    │   ├── useTaskCardGesture.ts           # Deep module: PanResponder swipe capture, Web click suppression, delete guard, exit anims
    │   └── useDoubleBackExit.ts            # Android BackHandler navigation fallback & 2s double-back exit state
    ├── constants/tasks.ts                  # Seed tasks, categories, priorities, date helpers, O(N) indexTasksByDate
    ├── theme/tokens.ts                     # 9 theme presets + semantic ThemeColors resolver
    ├── types/task.ts                       # Domain & theme TypeScript interfaces
    ├── utils/haptics.ts                    # Safe expo-haptics wrapper (no-ops on Web)
    └── components/
        ├── Header.tsx                      # View title, progress summary, Settings gear / Back button
        ├── BottomDock.tsx                  # Floating expanding icon+label pill (Tasks | Dashboard)
        ├── SloshGauge.tsx                  # Today's animated liquid bottle
        ├── TaskInput.tsx                   # Inline input + collapsible Tag/Priority & Due Date drawers
        ├── FilterBar.tsx                   # Animated status tabs + collapsible Sort/Priority/Category drawer
        ├── TaskItem.tsx                    # Visual task row binding useTaskCardGesture, SpringCheck & delete button
        ├── SpringCheck.tsx                 # Spring-animated checkbox + strikethrough
        ├── ContextMeter.tsx                # 40-mark segmented radial dial + category breakdown
        ├── WeeklySparklineChart.tsx        # 7-day SVG sparkline chart with week navigation
        ├── CalendarGrid.tsx                # Monthly grid with theme-colored completion poles
        ├── DashboardView.tsx               # Builds DailyIndex once & renders day-scoped Dashboard modules
        ├── SettingsView.tsx                # Theme Mode, 9-theme grid, AMOLED/Haptics switches, Clear Data modal, Credits
        ├── EmptyState.tsx                  # Context-aware empty state
        ├── AnimatedCollapsible.tsx         # Smooth height/opacity drawer reveal
        ├── OptionChip.tsx                  # Shared pill chip for TaskInput and FilterBar
        ├── UndoToast.tsx                   # 3.5s Undo banner
        └── ExitToast.tsx                   # 2s "Press back again to exit" toast
```

Automated tests live in `__tests__/` (`taskCollection.test.tsx`, `useSyncedPeriod.test.tsx`, `useTaskCardGesture.test.tsx`, `useDoubleBackExit.test.tsx`, `TaskManagerScreen.test.tsx`).

---

## Third-Party Libraries Used

| Library | Purpose |
|---|---|
| `expo` | Managed cross-platform build, bundling, and dev server tooling |
| `react` & `react-native` | Core UI primitives, local state (`useState`/`useReducer`), `Animated`, and `PanResponder` |
| `react-dom` & `react-native-web` | Web rendering support for running Expo in desktop/mobile browsers |
| `expo-status-bar` | Theme-aware status bar styling (`light` / `dark`) |
| `@expo/vector-icons` | `Ionicons` vector icons for settings, filters, tags, calendar, and actions |
| `expo-haptics` | Tactile feedback on task actions and navigation (gracefully no-ops on Web) |
| `react-native-safe-area-context` | Safe area insets for notched iOS and Android devices |
| `react-native-svg` | Vector rendering for `ContextMeter`, `SloshGauge` wave, `SpringCheck` tick, and `WeeklySparklineChart` |
| `typescript` | Static type checking across domain models, hooks, and components |
| `jest`, `jest-expo`, `@testing-library/react-native`, `react-test-renderer` | Dev-only unit and integration testing |

---

## Setup & Running Locally

1. **Install dependencies:**
   ```bash
   npm install
   ```
2. **Start the Expo dev server:**
   ```bash
   npx expo start
   ```
   - Press `w` (or run `npm run web`) to open in **Web**
   - Press `a` / `i` (or scan the QR code with **Expo Go**) to run on **Android** / **iOS**
3. **Run TypeScript check & tests:**
   ```bash
   npm run typecheck
   npm test
   ```
