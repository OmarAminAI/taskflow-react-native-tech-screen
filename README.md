# React Native Task Manager

A clean, tactile **Task Manager** mobile and web application built with **Expo** and **TypeScript** for the Chapter One Front-End Tech Screen.

---

## Features

### Core Task Management (`Tasks` View)
- **Add Task:** Inline input with trimmed validation (1–160 characters), a `130+` character counter, and separate **Tags & Priority** (`Work`, `Personal`, `Design`, `Health` · `Low`, `Medium`, `High`) and **Due Date** (defaults to Today) drawers.
- **Complete Task (`SpringCheck`):** Tap any task row or checkbox to toggle completion with a spring-animated box fill, SVG checkmark draw-in, opacity dim, and strikethrough.
- **Delete & Undo:** Explicit destructive delete button with slide-out animation and a **3.5-second Undo toast** that restores the task at its original index.
- **Today Progress Bottle (`SloshGauge`):** Live animated liquid tank meter on the `Tasks` view tracking Today's completion percentage.
- **Filter & Sort:** Animated `All | Active | Done` segmented tabs with live counts, plus a collapsible **Sort** (`Newest`, `Priority`, `Due Date`), **Priority**, and **Category Tag** filter drawer.

### Interactive Analytics & Calendar (`Dashboard` View)
- **Context Meter:** 40-mark segmented radial dial with an expandable category breakdown and pin-to-filter interaction.
- **2×2 Interactive KPI Grid:** `Total Tasks`, `Active`, `Done`, and `High Priority` cards that drill straight into the filtered `Tasks` view on tap.
- **Weekly Activity Sparkline Chart:** 7-day SVG area+line sparkline (`Su`–`Sa`) with `←` / `→` week navigation and interactive `Su–Sa` day chips.
- **Monthly Calendar Grid:** Each day displays its task count and a rectangular vertical completion pole (theme-colored bottom fill for completed tasks, muted gray track on top for active/missed tasks).
- **Day-Scoped Inspection:** Tapping any day in the Weekly Chart or Calendar scopes `ContextMeter` and the KPI Grid to that specific day's tasks.

### Appearance & Settings (`Settings` View)
- Accessible from the top-right gear icon.
- **Mode:** `System`, `Dark`, or `Light`.
- **9 Theme Presets:** `Dusk`, `Ember`, `Monochrome`, `Catppuccin`, `Nord`, `Rosé Pine`, `Solarized`, `Dracula`, `Everforest`.
- **Toggles:** `Pure black (AMOLED)` and `Haptics`.
- **Data Management:** `Clear completed tasks` and `Clear all tasks` with a themed confirmation modal.

---

## State & Architecture

All application state is managed with React's local `useState` inside [`TaskManagerScreen`](src/screens/TaskManagerScreen.tsx) (no external storage or global state libraries) and passed down via explicit, strictly-typed `props` to pure presentational components:

```text
src/
├── types/task.ts              # Domain & theme TypeScript interfaces
├── theme/tokens.ts            # 9 theme presets + semantic color resolver
├── constants/tasks.ts         # Sample tasks, categories, priorities, date helpers
├── hooks/useDirectionalSlideFade.ts # Smooth directional slide-fade animation hook
├── utils/haptics.ts           # Safe expo-haptics wrapper
├── components/
│   ├── Header.tsx             # Title, progress summary, Settings gear / Back button
│   ├── BottomDock.tsx         # Floating expanding icon+label pill (Tasks | Dashboard)
│   ├── SloshGauge.tsx         # Today's animated liquid bottle
│   ├── TaskInput.tsx          # Inline input + Tag & Date drawers
│   ├── FilterBar.tsx          # Sliding status tabs + collapsible Sort/Priority/Tag drawer
│   ├── TaskItem.tsx           # Task card with SpringCheck & delete action
│   ├── SpringCheck.tsx        # Animated checkbox + strikethrough
│   ├── ContextMeter.tsx       # Segmented radial dial + category breakdown
│   ├── WeeklySparklineChart.tsx # 7-day SVG sparkline chart with week navigation
│   ├── CalendarGrid.tsx       # Monthly grid with theme-colored completion poles
│   ├── DashboardView.tsx      # Day-scoped Dashboard layout
│   ├── SettingsView.tsx       # Mode, 9-theme grid, AMOLED/Haptics, Clear Data, Credits
│   ├── EmptyState.tsx         # Context-aware empty state
│   ├── AnimatedCollapsible.tsx # Smooth height/opacity drawer reveal
│   ├── OptionChip.tsx         # Shared pill chip for TaskInput and FilterBar
│   └── UndoToast.tsx          # 3.5s Undo banner
└── screens/TaskManagerScreen.tsx
```

---

## Third-Party Libraries Used

| Library | Purpose |
|---|---|
| `expo` & `react-native` | Cross-platform mobile & web runtime |
| `expo-status-bar` | Theme-aware status bar styling |
| `@expo/vector-icons` | UI icons (`Ionicons`) for settings, filters, tags, calendar, and delete |
| `expo-haptics` | Tactile feedback on task actions and navigation (gracefully no-ops on Web) |
| `react-native-safe-area-context` | Safe area insets for notched iOS and Android devices |
| `react-native-svg` | Vector rendering for `ContextMeter`, `SloshGauge` wave, `SpringCheck` tick, and `WeeklySparklineChart` |
| `jest-expo` & `@testing-library/react-native` | Dev-only automated component & interaction testing |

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
   - Press `w` to open in **Web**, or scan the QR code with **Expo Go** on iOS/Android.
3. **Run TypeScript check & tests:**
   ```bash
   npm run typecheck
   npm test
   ```
