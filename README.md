# ApexFit - Personal Workout Tracker & AI Progress Analytics

ApexFit is a modern, responsive, production-quality web application built for serious workout tracking, dynamic exercise inputs, live timers, rest alarms, automatic Personal Record (PR) detection, progressive overload guidance, a **Long-Term Training Calendar & Planning System**, and publication-grade **AI-Ready PDF Performance Reports**.

---

## 🚀 Key Features

### 1. Active Workout Engine (Mobile-First)
- **Live Workout Clock**: Accurately tracks total duration (Hours:Minutes:Seconds) with Pause, Resume, and Finish actions.
- **Start Workout Flexibility**:
  - **Start Empty Workout**: Blank canvas to build your session on the fly.
  - **Start from Template**: Pre-load Full Body A, Full Body B, Upper Body, Lower Body, Cardio & Core, or custom templates with preset targets.
- **Accidental Refresh & Crash Resilience**: Automatically syncs active workout state to local storage on every set change; if your browser reloads, your session is immediately restored without data loss.
- **Intelligent Input Adaptability**:
  - **Rep-Based Exercises**: Weight input, reps input, completion checkmarks, auto-suggests previous weight.
  - **Bodyweight Exercises**: Reps & sets tracking with optional added load (e.g. 0 kg for pull-ups or weighted vests).
  - **Timed Exercises**: Integrated stopwatch (Start, Pause, Reset, Complete, Manual Edit) for Plank, Wall Sit, Jump Rope, etc.
  - **Hybrid Movements**: Supports both duration and repetition tracking (e.g. Butterfly Legs).
- **Dynamic Rest Timer**: Automatically triggers upon completing a set with countdown, +15s, +30s, and Skip buttons, plus an audible Web Audio chime when rest expires.
- **Perceived Exertion (RPE) & Bio-Feedback**: Prompts for RPE (1-10), Energy (1-10), Mood (1-10), and Soreness (1-10) upon workout completion.
- **Smart Progressive Overload Engine**: Analyzes your last 1-3 sessions and recommends today's target (e.g., "Consistently hitting 15 reps at 5kg. Consider 6kg today!").

---

### 2. Long-Term Training Calendar & Planning System
- **Visual Daily Status Indicators**:
  - 🟢 **COMPLETED**: Workout session completed on this day.
  - ⚪ **REST**: Explicitly marked or scheduled rest day.
  - 🔵 **RECOVERY**: Active recovery day (stretching, light cardio, mobility).
  - 🟡 **PARTIAL**: Session partially completed or aborted early.
  - 🔴 **MISSED**: Workout planned for this day was not completed.
  - ⚫ **UNPLANNED**: Normal day without scheduled workouts or rest.
- **Strict Missed Workout Rule**:
  - A day is **ONLY** classified as MISSED if:
    1. A workout was planned for that day (manually or via weekly schedule),
    2. The day has passed (in the past relative to today),
    3. No completed workout exists for that planned session.
  - Non-workout days without a plan are classified as **UNPLANNED/REST** and never counted as missed.
- **Missed Workout Reason Tracking**:
  - Log reasons when a planned workout is missed: *College, Busy, Work, Travel, Tired, Sore, Sick, No time, Motivation, Other*.
  - Permanent notes capture context for future cycle reviews.
- **Interactive Day Details Modal**:
  - Click any day to view workouts, schedule future workouts, mark rest/recovery with notes, or record missed reasons.
- **Calendar Statistics Ribbon**:
  - **Planned**: Total planned sessions.
  - **Completed**: Total completed sessions.
  - **Missed**: Total missed planned sessions.
  - **Rest**: Explicitly marked rest days.
  - **Recovery**: Active recovery sessions.
  - **Adherence Consistency %**:
    $$\text{Consistency} = \frac{\text{Completed Planned Workouts}}{\text{Total Planned Workouts}} \times 100$$
    *(Planned rest days are explicitly excluded from the denominator)*.

---

### 3. Weekly Blueprint Schedule & Workout Templates
- **Weekly Training Schedule**:
  - Configure Monday through Sunday actions: Template, Custom Workout, Rest, Recovery, Optional, or No Plan.
  - Repeat weekly toggle automatically populates the calendar.
- **Workout Template System**:
  - Preloaded templates: **FULL BODY A**, **FULL BODY B**, **UPPER BODY**, **LOWER BODY**, **CARDIO & CORE**.
  - Custom Template Builder: Add templates with target exercises, target sets, target reps, target weight, target duration, and rest times.
  - One-click launch from the schedule or calendar directly into the live workout tracker.

---

### 4. Streaks & Rest-Day Resilience
- **Current Workout Streak**: Consecutive days with completed workouts.
- **Longest Workout Streak**: All-time consecutive training record.
- **Current Consistency Streak**: Unbroken chain of adherence. **Planned rest and recovery days do NOT break your streak**, rewarding disciplined recovery.

---

### 5. Body Metrics & Weight Trend Engine
- **Metric Logging**: Record Date, Body Weight (kg/lbs), Waist, Chest, Arms, Thighs, and context notes.
- **Trend Telemetry Cards**:
  - **Starting Weight**: Baseline initial measurement.
  - **Current Weight**: Most recent body weight.
  - **Net Change**: +/- delta in kg/lbs.
  - **Lowest & Highest**: Historical bounds.
- **Interactive Weight Progression Area Chart**: Visualizes body composition trajectory over time.

---

### 6. Yearly Contribution Heatmap & Root-Cause Analytics
- **52-Week Training Heatmap**: GitHub-style interactive visualization of training density, volume, and duration across 365 days.
- **Missed Workout Root-Cause Breakdown**: Bar chart analyzing why workouts were missed (College, Work, Tired, Soreness) to identify behavioral bottlenecks.
- **Muscle Group Distribution**: Radar & pie chart balance tracking to spot under-trained or neglected muscles.

---

### 7. Pre-Loaded Exercise Library
All core exercises pre-loaded and organized by muscle group:
- **Cardio**: Jumping Jacks, Jump Rope, Running, Walking, Cycling
- **Legs**: Wall Sit / Invisible Chair, Squats, Butterfly Legs, Bulgarian Split Squats, Lunges, Calf Raises
- **Arms & Shoulders**: Bicep Curls, Overhead Shoulder Press (renamable/customizable), Lateral Raise, Front Raise, Arnold Press
- **Triceps**: Tricep Dips, Overhead Extension, Tricep Pushdown
- **Chest**: Wide Push-ups, Normal Push-ups, Diamond Push-ups, Incline Push-ups, Decline Push-ups, Bench Press, Dumbbell Press
- **Back**: Incline Pull-ups, Pull-ups, Assisted Pull-ups, Dumbbell Rows, Lat Pulldown
- **Core**: Normal Plank, Left Side Plank, Right Side Plank, Push-up Plank, Abdominal Crunches, Left/Right Ankle Touches, Bicycle Crunches, Leg Raises, Russian Twists
- **Custom Exercise Builder**: Add custom movements or edit/rename existing exercises at any time.

---

### 8. Personal Records (PR) Hall of Fame
Automatically detects and celebrates:
- **Weight PR**: Heaviest weight lifted for a movement
- **Rep PR**: Most reps achieved in a single set
- **Total Rep PR**: Most cumulative reps in one session
- **Duration PR**: Longest isometric or cardio hold
- **Volume PR**: Highest overall tonnage in a session

---

### 9. 7-Page AI-Friendly PDF Report Generator
Generates clean, vector-rendered, machine-readable PDFs:
- **Page 1**: Executive Overview (Athlete profile, date bounds, total volume, reps, training time, avg RPE, consistency streak)
- **Page 2**: Calendar & Consistency Section (Planned, completed, missed, rest days, consistency %, longest streak, and missed-workout reasons breakdown table)
- **Page 3**: Body Metrics & Progression (Starting weight, current weight, delta, lowest, highest, and historical measurement logs)
- **Page 4**: Workout History Log (Tabular session history)
- **Page 5**: Exercise Progression & Performance Deltas (First baseline vs latest session recorded, % progression, all-time PRs)
- **Page 6**: Muscle Group Distribution & Volume Breakdown (% share, sets, reps, load, and time under tension)
- **Page 7**: Complete Granular Raw Workout Data Log (Every single workout, date, exercise, set #, weight, reps, duration, rest time, notes) — **100% structured text so an AI assistant can parse every single rep!**
- **AI Prompt Companion**: Includes a one-click copyable prompt engineered for ChatGPT, Claude, or Gemini.

---

### 10. Data Portability & Zero Fake Data
- 100% offline-first using browser storage.
- **Zero Fake Data Initially**: Starts completely empty for a real athlete's journey.
- **Export to JSON**: Full database snapshot backup (workouts, templates, schedules, planned sessions, day records, body metrics, PRs, settings).
- **Export to CSV**: Formatted spreadsheet of all workout sets.
- **Import from JSON**: Seamless restore across devices.
- **Load Demo Data**: Optional demo dataset for instant demonstration and evaluation.
- **Wipe All Data**: Complete reset to an empty state with zero fake data.

---

## 🛠️ Tech Stack

- **Frontend**: React 18, Vite, TypeScript
- **Styling**: Tailwind CSS, custom glassmorphism, responsive mobile-first UI
- **Icons**: Lucide React
- **Charts**: Recharts (Area, Bar, Pie charts)
- **PDF Engine**: jsPDF + jspdf-autotable (clean vector styling, selectable text, multi-page tables)
- **Audio**: HTML5 Web Audio API (zero external assets, 100% offline sound synthesis)
- **Animations**: Canvas Confetti

---

## 📂 Project Structure

```
workout tracker/
├── index.html
├── package.json
├── tsconfig.json
├── tailwind.config.js
├── postcss.config.js
├── vite.config.ts
├── scripts/
│   └── testApp.ts               # 17-part automated test suite (100% passing)
└── src/
    ├── main.tsx
    ├── App.tsx                  # Tab routing & global state pipeline
    ├── index.css
    ├── types/
    │   └── workout.ts           # Type definitions for workouts, templates, calendar, metrics
    ├── data/
    │   ├── defaultExercises.ts  # Pre-loaded exercise library with all user movements
    │   └── defaultTemplates.ts  # Pre-loaded templates & default weekly schedule
    ├── utils/
    │   └── formatters.ts        # Time, duration, date, and number formatters
    ├── services/
    │   ├── storageService.ts    # Abstracted persistence layer (LocalStorage CRUD, JSON/CSV)
    │   ├── calendarEngine.ts    # Status rules, streaks, consistency %, heatmap, missed reasons
    │   ├── prEngine.ts          # Automatic PR detection across 5 distinct categories
    │   ├── overloadEngine.ts    # Progressive overload algorithms & muscle balance insights
    │   ├── pdfReportService.ts  # Multi-page vector PDF report generator
    │   └── soundService.ts      # Web Audio API chimes for set completion & rest alarms
    ├── components/
    │   ├── Navbar.tsx           # Desktop header + mobile bottom dock with active session pill
    │   ├── StopwatchTimer.tsx   # Interactive stopwatch for timed & hybrid movements
    │   ├── RestTimerOverlay.tsx # Floating rest timer overlay with countdown & +15s/+30s/skip
    │   └── YearlyHeatmap.tsx    # 52-week contribution heatmap
    └── pages/
        ├── DashboardPage.tsx    # Summary metrics, weight trend, calendar status, weekly load chart
        ├── ActiveWorkoutPage.tsx# Live workout tracker (empty session or template pre-load)
        ├── TrainingCalendarPage.tsx # Interactive calendar month grid with status emojis & details modal
        ├── WeeklySchedulePage.tsx   # Weekly blueprint schedule & workout templates manager
        ├── BodyMetricsPage.tsx  # Body weight, circumferences, and progress chart
        ├── ExerciseLibraryPage.tsx  # Movement library, search, filtering, custom exercise creator
        ├── WorkoutHistoryPage.tsx   # List & Calendar logs with set breakdowns & delete option
        ├── AnalyticsPage.tsx    # Long-term analytics, missed root causes, and yearly heatmap
        ├── PersonalRecordsPage.tsx  # Hall of fame showcase of all-time benchmarks
        ├── PdfReportsPage.tsx   # PDF export controls + AI Assistant prompt companion
        └── SettingsPage.tsx     # Athlete profile, rest presets, units, backup & restore
```

---

## 🏃 How to Run the Application

### 1. Install Dependencies:
```bash
npm install
```

### 2. Development Mode:
```bash
npm run dev
```
Open [http://localhost:5173/](http://localhost:5173/) in your web browser.

### 3. Run Automated Test Suite:
```bash
npx tsx scripts/testApp.ts
```
Verifies all 17 requirements: exercise library, custom movements, volume calculations, PR detection, progressive overload, workout templates, weekly schedule, planned workouts, day status determination, missed workout rules, rest/recovery logging, missed reason breakdown, calendar statistics & consistency, streak resilience, 52-week heatmap, body metrics trends, and backup/restore.

### 4. Production Build:
```bash
npm run build
npm run preview
```

---

## 💾 Storage Architecture & Future Firebase Compatibility

All persistence is completely abstracted inside `src/services/storageService.ts`. No UI component makes raw `localStorage` calls.

The storage keys used:
- `apexfit_workouts`: Array of completed workout objects.
- `apexfit_exercises`: Preloaded and custom exercise library definitions.
- `apexfit_prs`: Auto-computed personal record objects.
- `apexfit_settings`: User preferences (units, rest durations, athlete metrics).
- `apexfit_active_workout`: Live session cache for crash/reload protection.
- `apexfit_templates`: Workout templates (Full Body, Upper, Lower, Cardio, Custom).
- `apexfit_weekly_schedule`: Monday–Sunday training schedule blueprint.
- `apexfit_planned_workouts`: Calendar planned workouts.
- `apexfit_day_records`: Rest, recovery, and missed workout records with reasons and notes.
- `apexfit_body_metrics`: Body weight and measurement entries.

### How to Add Firebase or a Backend Later:
1. Install `firebase`: `npm install firebase`
2. In `src/services/storageService.ts`, replace the internal `localStorage` getters/setters with Firestore `collection()` and `doc()` operations:
   ```ts
   // Example Firestore drop-in:
   // const workoutsCol = collection(db, 'users', userId, 'workouts');
   // await addDoc(workoutsCol, workout);
   ```
3. Because all return types adhere to strongly-typed TypeScript interfaces (`Workout`, `WorkoutTemplate`, `WeeklySchedule`, `PlannedWorkout`, `CalendarDayRecord`, `BodyMetric`), the UI components require zero changes.
