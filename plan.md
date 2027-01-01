# Kinetic — Full Supabase Database & Cross-Device Offline Sync Plan

> **Target Supabase Project:** `kinetic-app` (ref: `lhjozkgtnwumbjlsnqcl`, region: `eu-west-1`)  
> **Scope:** Full audit of Kinetic's frontend (`src/pages/*`, `src/domain/models/workout.ts`, `src/store/*`, `src/services/*`), every table needed for proper relational Supabase persistence, and the exact offline + multi-device sync architecture.

---

## 1. Where Things Stand Today

Right now, Kinetic uses a **hybrid snapshot model** on 4 live Supabase tables (all with RLS enabled):

| Live Table | Status | What It Stores Today |
| :--- | :--- | :--- |
| `public.profiles` | Live | Athlete identity, units, biometrics, experience, goal, weekly target, equipment, `onboarding_completed`. |
| `public.user_snapshots` | Live | **Everything else** packed into one revisioned JSONB blob (`workouts`, `exercises`, `templates`, `programs`, `weeklySchedule`, `plannedWorkouts`, `dayRecords`, `bodyMetrics`, `activities`, `personalRecords`, `settings`). |
| `public.daily_activities` | Live (ready) | Daily steps, distance, active calories, source (not yet wired to UI writes). |
| `public.activity_sessions` | Live (ready) | Outdoor GPS runs/walks with `route_geojson` (not yet wired to UI writes). |

### Frontend Data Currently NOT in Dedicated Tables
After auditing every page in `src/pages/*`:
- **Workouts, exercises, sets, PRs, templates, programs, schedule, calendar records, body metrics, and activities** all live inside the single JSONB `user_snapshots.snapshot` column.
- **Exercise Favorites** (`src/pages/workspace/ExerciseLibraryPage.tsx`) live in a loose `localStorage` key (`kinetic.exercise-favorites.<scope>`) and **do not sync at all** across devices.
- **Active Workout Session** (`ActiveSessionContext.tsx` → `kinetic_active_workout_v2`) lives only in `localStorage` and **does not sync mid-workout** across devices.
- **Missing User Preferences in `profiles`**: `default_rest_time`, `default_workout_duration`, `training_style`, `sound_enabled`, `reduced_motion_preference`, `week_starts_on_monday` (currently component state in `CalendarPage.tsx`).
- **Reports** (`ReportsPage.tsx`) are computed dynamically on the fly from workouts/metrics—no saved report history exists yet.
- **Deletes**: There are no `deleted_at` tombstones yet, which matters once multiple devices sync individual rows instead of replacing a whole snapshot.

---

## 2. Frontend Page → Supabase Table Map

| Frontend Feature / Page | Source State / Model | Recommended Supabase Table(s) |
| :--- | :--- | :--- |
| **Auth & Onboarding** (`MobileAuthEntry`, `AuthenticationModal`, `OnboardingFlow`) | `auth.users`, `AuthSession`, `UserSettings` | `auth.users` (built-in) + `public.profiles` |
| **Profile & Settings** (`ProfilePage`, `ProfileEditor`) | `UserSettings` | `public.profiles` (expanded with preference columns) |
| **Exercise Library & Custom Exercises** (`ExerciseLibraryPage`, `AnatomyPage`) | `Exercise[]`, `kinetic.exercise-favorites.*` | `public.exercises` (global seed + user custom), `public.exercise_favorites` |
| **Workout History & Logging** (`TrainingRoomPage`, `DashboardPage`, `ProgressPage`) | `Workout[]`, `WorkoutExercise[]`, `WorkoutSet[]` | `public.workouts`, `public.workout_exercises`, `public.workout_sets` |
| **Live In-Progress Workout** (`ActiveWorkoutHandoffPage`, `ActiveSessionContext`) | `ActiveWorkoutState` | `public.active_workouts` *(optional, enables phone → laptop resume)* |
| **Personal Records** (`ProgressPage`, `DashboardPage`, `ReportsPage`) | `PersonalRecord[]` *(derived via `prEngine.ts`)* | Computed client-side from `workout_sets` *(optional cache: `public.personal_records`)* |
| **Workout Templates** (`TrainingRoomPage`, `CalendarPage`) | `WorkoutTemplate[]` | `public.workout_templates`, `public.workout_template_exercises` |
| **Programs & Weekly Split** (`CalendarPage` → Plans / Settings) | `TrainingProgram[]`, `WeeklySchedule` | `public.training_programs`, `public.weekly_schedules` |
| **Calendar & Planned Days** (`CalendarPage`, `SelectedDayPanel`) | `PlannedWorkout[]`, `CalendarDayRecord[]` | `public.planned_workouts`, `public.calendar_day_records` |
| **Body Metrics / Weight Trail** (`ProfilePage`, `ProgressPage`) | `BodyMetric[]` | `public.body_metrics` |
| **Daily Activity & GPS Routes** (`ActivityPage`) | `ActivityDaySummary`, `ActivityRecord[]` | `public.daily_activities` *(existing)*, `public.activity_sessions` *(existing)* |
| **Reports & Exports** (`ReportsPage`) | `PerformanceReportPayload` | Computed on the fly *(optional: `public.saved_reports` + Storage bucket `reports`)* |
| **Sync Engine & Device Tracking** (`SyncManager`) | `kinetic_sync_meta_v2`, `kinetic_sync_queue_v2` | `public.user_devices` *(optional)* + `updated_at` / `deleted_at` on every synced row |

> **Guest Demo Isolation Rule:** Guest mode (`Maya Lin`) stays **100% local** in `kinetic_guest_snapshot_v2` / `kinetic_guest_active_workout_v2` and **never** reads from or writes to any Supabase table.

---

## 3. Complete Table Specifications

All user-owned tables follow four strict rules:
1. **Client-generated IDs** (`id uuid` or `text client_id`) so rows can be created **offline** and upserted idempotently without duplicates when reconnecting.
2. **Sync columns on every mutable table:** `created_at timestamptz`, `updated_at timestamptz` (via hardened `public.set_updated_at()`), `deleted_at timestamptz null` (soft-delete tombstone for cross-device deletion sync).
3. **Strict Row Level Security (RLS):** Enabled on every table, using `(select auth.uid()) = user_id` (initplan-optimized, zero cross-user leakage).
4. **Indexes on `(user_id, updated_at desc)`** for fast delta pulls on login/reconnect.

### A. Identity & Preferences

#### 1. `public.profiles` *(Exists — expand columns)*
Keep existing columns and add missing `UserSettings` fields so every device shares identical preferences:
- Existing: `id` (PK → `auth.users.id`), `display_name`, `email`, `unit` (`'kg'|'lb'`), `age`, `height_cm`, `weight`, `experience`, `goal`, `weekly_target`, `equipment` (`jsonb`), `onboarding_completed`, `created_at`, `updated_at`
- **Add:**
  - `fitness_goals text[] not null default '{}'` *(keep `goal` synced to `fitness_goals[1]` for backwards compatibility)*
  - `default_rest_time integer not null default 60`
  - `default_workout_duration integer not null default 45`
  - `training_style text default 'Full Body / Strength'`
  - `sound_enabled boolean not null default true`
  - `reduced_motion_preference text not null default 'system' check (reduced_motion_preference in ('system','reduce','full'))`
  - `week_starts_on_monday boolean not null default true`

### B. Exercise Catalog & Favorites

#### 2. `public.exercises` *(New)*
Stores user-created custom exercises (and optionally global canonical exercises if you want server-managed catalog updates).
- `id text` (PK — preserves legacy/canonical IDs like `'bench-press'` and custom IDs)
- `user_id uuid null references auth.users(id) on delete cascade` (`null` = global catalog row, non-null = user custom exercise)
- `name text not null`
- `description text`, `muscle_group text not null`, `type text not null`, `tracking_method text not null`
- `equipment text not null`, `difficulty text`, `movement_pattern text`, `popularity_rank smallint`
- `aliases text[] default '{}'`, `primary_muscles text[] default '{}'`, `secondary_muscles text[] default '{}'`
- `instructions text[] default '{}'`, `variations text[] default '{}'`, `substitutions text[] default '{}'`
- `default_rest_seconds integer`, `requires_weight bool`, `requires_reps bool`, `requires_duration bool`, `requires_distance bool`, `has_timer bool`
- `is_custom bool not null default false`, `notes text`
- `created_at`, `updated_at`, `deleted_at`
- **RLS:** `SELECT` allowed where `user_id is null or (select auth.uid()) = user_id`; `INSERT/UPDATE/DELETE` allowed only where `(select auth.uid()) = user_id`.

#### 3. `public.exercise_favorites` *(New — replaces `localStorage` key)*
- `user_id uuid not null references auth.users(id) on delete cascade`
- `exercise_id text not null`
- `created_at timestamptz not null default now()`
- `deleted_at timestamptz null`
- `updated_at timestamptz not null default now()`
- **PK:** `(user_id, exercise_id)`

### C. Workouts (Normalized Core)

#### 4. `public.workouts` *(New)*
- `id text not null` (PK paired with `user_id`, or global `uuid` + `unique(user_id, client_id)`)
- `user_id uuid not null references auth.users(id) on delete cascade`
- `name text not null`, `date_key text not null` (`YYYY-MM-DD`)
- `start_time timestamptz not null`, `end_time timestamptz`
- `status text not null check (status in ('in_progress','completed','cancelled'))`
- `unit text not null check (unit in ('kg','lb'))`
- `duration_sec integer not null default 0`
- `total_sets integer not null default 0`, `total_reps integer not null default 0`, `total_volume numeric not null default 0`
- `total_distance numeric`, `cardio_duration_sec integer not null default 0`, `core_duration_sec integer not null default 0`
- `rpe numeric`, `energy numeric`, `mood numeric`, `soreness numeric`, `notes text`
- `template_id text`, `program_id text`, `planned_workout_id text`
- `highlights jsonb`
- `created_at`, `updated_at`, `deleted_at`
- **Indexes:** `(user_id, date_key desc)`, `(user_id, updated_at desc)`

#### 5. `public.workout_exercises` *(New)*
- `id text not null`, `user_id uuid not null references auth.users(id) on delete cascade`
- `workout_id text not null` (FK → `public.workouts(user_id, id) on delete cascade`)
- `position integer not null` (preserves exercise order)
- `exercise_id text not null`, `exercise_name text not null`, `muscle_group text not null`, `tracking_method text not null`
- `requires_weight bool`, `requires_reps bool`, `requires_duration bool`, `requires_distance bool`, `has_timer bool`
- `notes text`, `substituted_from_id text`
- `updated_at`, `deleted_at`
- **PK:** `(user_id, id)` · **Index:** `(user_id, workout_id, position)`

#### 6. `public.workout_sets` *(New)*
- `id text not null`, `user_id uuid not null references auth.users(id) on delete cascade`
- `workout_exercise_id text not null` (FK → `workout_exercises(user_id, id) on delete cascade`)
- `set_number integer not null`, `set_type text not null check (set_type in ('warmup','working','dropset','failure'))`
- `weight numeric`, `reps integer`, `duration_sec integer`, `distance_m numeric`, `rpe numeric`
- `completed bool not null default false`, `completed_at timestamptz`, `rest_duration_sec integer`
- `notes text`, `is_pr bool not null default false`, `pr_badges text[]`
- `updated_at`, `deleted_at`
- **PK:** `(user_id, id)` · **Index:** `(user_id, workout_exercise_id, set_number)`

#### 7. `public.active_workouts` *(New — Optional for mid-session device switching)*
- `user_id uuid primary key references auth.users(id) on delete cascade`
- `device_id text not null`
- `state jsonb not null` (full `ActiveWorkoutState`: workout, `currentExerciseIndex`, `isPaused`, `pausedDuration`, `restTimer`)
- `last_updated_at timestamptz not null default now()`
- `updated_at timestamptz not null default now()`
- Allows opening Kinetic on your laptop after starting a workout on your phone and seeing **"Resume active workout from another device?"**.

#### 8. `public.personal_records` *(Optional Cache)*
Kinetic already computes PRs deterministically in `prEngine.ts` from `workouts`. Keep computing client-side so PRs never drift, or add this materialized cache table only if you later need leaderboards/SQL analytics:
- `user_id uuid`, `id text`, `exercise_id text`, `exercise_name text`, `muscle_group text`, `pr_type text`, `value numeric`, `unit text`, `workout_id text`, `date_key text`, `achieved_at timestamptz`, `previous_value numeric`, `reps_at_record integer`, `weight_at_record numeric`, `formula text`, `updated_at`
- **PK:** `(user_id, id)`

### D. Templates, Programs & Calendar Planning

#### 9. `public.workout_templates` *(New)*
- `id text not null`, `user_id uuid not null references auth.users(id) on delete cascade`
- `name text not null`, `description text`, `category text`
- `estimated_duration_minutes integer`, `is_default bool not null default false`
- `exercises jsonb not null default '[]'::jsonb` *(ordered array of `WorkoutTemplateExercise` — keeping template exercises as JSONB avoids excessive joins since they are always read/saved together)*
- `created_at`, `updated_at`, `deleted_at`
- **PK:** `(user_id, id)`

#### 10. `public.training_programs` *(New)*
- `id text not null`, `user_id uuid not null references auth.users(id) on delete cascade`
- `name text not null`, `description text`, `goal text not null`, `level text not null`
- `duration_weeks integer not null`, `days_per_week integer not null`
- `template_ids text[] not null default '{}'`
- `weekly_split jsonb not null` (`Record<DayOfWeek, DayScheduleConfig>`)
- `current_week integer not null default 1`, `started_at timestamptz`, `is_active bool not null default false`, `is_default bool not null default false`
- `created_at`, `updated_at`, `deleted_at`
- **PK:** `(user_id, id)`

#### 11. `public.weekly_schedules` *(New)*
- `user_id uuid primary key references auth.users(id) on delete cascade`
- `enabled bool not null default true`
- `repeat_weekly bool not null default true`
- `days jsonb not null` (`Record<DayOfWeek, DayScheduleConfig>`)
- `updated_at timestamptz not null default now()`

#### 12. `public.planned_workouts` *(New)*
- `id text not null`, `user_id uuid not null references auth.users(id) on delete cascade`
- `date_key text not null`, `workout_name text not null`
- `template_id text`, `program_id text`, `completed_workout_id text`
- `exercises jsonb`, `notes text`
- `status text not null check (status in ('planned','completed','missed','cancelled','rescheduled'))`
- `rescheduled_from text`, `missed_reason text`, `missed_notes text`
- `created_at`, `updated_at`, `deleted_at`
- **PK:** `(user_id, id)` · **Index:** `(user_id, date_key)`

#### 13. `public.calendar_day_records` *(New)*
- `id text not null`, `user_id uuid not null references auth.users(id) on delete cascade`
- `date_key text not null`
- `status text not null`, `planned_workout_name text`, `planned_workout_id text`
- `rescheduled_from text`, `rescheduled_to text`
- `missed_reason text`, `missed_notes text`, `rest_reason text`, `rest_notes text`, `recovery_notes text`, `notes text`
- `updated_at`, `deleted_at`
- **PK:** `(user_id, id)` · **Unique:** `(user_id, date_key)`

### E. Body Metrics & Activity Tracking

#### 14. `public.body_metrics` *(New)*
- `id text not null`, `user_id uuid not null references auth.users(id) on delete cascade`
- `date_key text not null`, `weight numeric not null`, `unit text default 'kg'`
- `waist numeric`, `chest numeric`, `arms numeric`, `thighs numeric`, `body_fat_percent numeric`, `notes text`
- `created_at`, `updated_at`, `deleted_at`
- **PK:** `(user_id, id)` · **Index:** `(user_id, date_key desc)`

#### 15. `public.daily_activities` *(Exists — ready to wire)*
- Existing unique `(user_id, date_key)`. Wire `ActivityPage` / Health Connect / Capacitor pedometer sync to `upsertDailyActivity`.

#### 16. `public.activity_sessions` *(Exists — ready to wire)*
- Existing unique `(user_id, client_session_id)`. Wire GPS run/walk/cycle tracking to `upsertActivitySession`. Add `deleted_at` when enabling multi-device deletion.

### F. Optional Reports & Device Metadata

#### 17. `public.saved_reports` *(Optional — only if you want archived reports)*
- `id uuid primary key default gen_random_uuid()`, `user_id uuid not null`
- `title text not null`, `from_date text not null`, `to_date text not null`
- `summary jsonb not null`, `storage_path text` (path inside private Supabase Storage bucket `reports` scoped by `auth.uid()/*`)
- `created_at timestamptz not null default now()`

#### 18. `public.user_devices` *(Optional — helpful for sync diagnostics)*
- `id text not null`, `user_id uuid not null references auth.users(id) on delete cascade`
- `platform text` (`'web' | 'android' | 'ios'`), `device_label text`, `last_seen_at timestamptz`, `last_synced_at timestamptz`
- **PK:** `(user_id, id)`

### G. Legacy / Bridge Table

#### 19. `public.user_snapshots` *(Exists — keep during migration)*
Keep `user_snapshots` live as your safety net and fast bootstrap cache while migrating to normalized tables. Do **not** drop it until all devices run the normalized sync engine and migration is verified.

---

## 4. How Offline Mode Works (Zero Data Loss)

Kinetic uses a **local-first architecture**—the UI always reads and writes to local storage immediately, never blocking on the network.

1. **Instant local write:** Every user action (logging a set, completing a workout, adding a weight entry, editing a template, starring an exercise) saves immediately to local storage (`localStorage` on web today, or **Capacitor Preferences / SQLite** via the already-built `CachedAsyncStorageAdapter` on mobile).
2. **Durable Outbox Queue (`kinetic_sync_queue_v2`):**
   - Each mutation appends a typed operation (`table`, `op: 'upsert' | 'delete'`, `recordId`, `payload`, `queuedAt`, `clientId`) to the persisted queue.
   - Rapid edits to the **same record** (e.g., tweaking weight/reps mid-set) **coalesce** into one queued upsert so you never spam Supabase on every keystroke.
   - If the app crashes, reloads, or the phone restarts while offline, the queue is still on disk and resumes on next launch.
3. **Smart Flush Triggers:**
   - Online + idle: debounced flush (~`1.2s` after last edit).
   - `window.online` event fires (reconnected to Wi-Fi/4G): immediate flush.
   - App returns to foreground (`visibilitychange` / Capacitor `appStateChange`): immediate pull + flush.
   - Manual **Sync now** button in Profile: immediate push + pull.
4. **Retry & Backoff:**
   - Failed network pushes keep the item in the queue and retry with exponential backoff (`2s → 5s → 15s → 30s`), showing `Offline · N queued` or `Retry pending` in the monochrome sync badge.
5. **Idempotent Upserts:**
   - Every table uses client-generated IDs (`id` or `(user_id, client_session_id)`), so even if a request succeeds on the server but the response drops mid-air, retrying the upsert produces **zero duplicate workouts**.

---

## 5. How Cross-Device Sync Works (Any Device, Same Account)

When you log into your Kinetic account on **Device A (Phone)**, **Device B (Laptop)**, or **Device C (Tablet)**, here is the exact sync lifecycle:

```text
  Device A (Phone)                          Supabase (kinetic-app)                      Device B (Laptop)
  ────────────────                          ──────────────────────                      ─────────────────
  1. Log Workout Offline
     ├─ Save local immediately
     └─ Queue in outbox
  2. Reconnect ──► Push (upsert) ─────────► Postgres (RLS: auth.uid())
                                            stamps server updated_at
  3.                                        ◄── Delta Pull (since cursor) ◄──────────── App Open / Focus / Realtime
                                            returns changed + deleted_at rows ────────► Merge into local store
                                                                                        Recompute PRs locally
```

### Step-by-Step Multi-Device Flow
1. **Sign-in Hydration (New Device):**
   - Authenticate via Supabase Auth (`email` or `Google`).
   - Run **Account Isolation check**: if `kinetic_sync_meta_v2.userId` belongs to a *different* account, purge local personal cache & queue immediately so Account A's workouts can never leak into Account B.
   - Pull all user rows (initial full pull when `lastPullCursor` is `null`), hydrate local storage, recompute PRs via `calculateAllPRs()`.
2. **Delta Pull on Every Open / Reconnect / Focus:**
   - Save a per-user `lastPullCursor` (the max server `updated_at` received per table—always use **server** timestamps, never device clocks, to avoid clock-skew bugs!).
   - Query `WHERE user_id = auth.uid() AND updated_at > :cursor` (including rows where `deleted_at IS NOT NULL`).
   - Apply upserts and remove locally any rows with `deleted_at IS NOT NULL`.
3. **Optional Live Sync (Supabase Realtime):**
   - Subscribe to `postgres_changes` filtered by `user_id=eq.<uid>` on `workouts`, `body_metrics`, `planned_workouts`, and `active_workouts`.
   - When Device A finishes a workout while Device B is open, Device B triggers a lightweight delta pull automatically within ~1 second.
4. **Conflict Resolution Rules (If Both Devices Edit Offline):**
   | Entity | Conflict Strategy |
   | :--- | :--- |
   | `workouts` | Union by `id`. Never drop a `completed` workout. If same `id` edited on both devices, keep `completed` over `in_progress`, else newer `updated_at`. |
   | `workout_exercises` / `workout_sets` | Union by `id`; newer `updated_at` wins per set; tombstone (`deleted_at`) removes deleted sets. |
   | `exercises` (custom), `templates`, `programs`, `body_metrics`, `activities` | Union by `id`; newer `updated_at` wins. |
   | `planned_workouts` / `calendar_day_records` | Union by `id` / `date_key`; prefer `completed` status, else newer `updated_at`. |
   | `profiles` / `weekly_schedules` | Last-write-wins using server `updated_at` (or field-level merge for independent settings). |
   | `personal_records` | **Always recomputed** deterministically via `calculateAllPRs()` after merging `workouts`—PRs can never go out of sync. |
   | `active_workouts` | If another device updated `active_workouts` more recently, prompt **"Resume session from [Device]?"** instead of silently overwriting. |
   | **Deletes** | Never hard-delete immediately on the client; push `deleted_at = now()` so offline devices see the deletion on their next delta pull instead of re-uploading the deleted row. |
5. **Sign-Out Safety:**
   - Flush any pending online edits first (warn if offline changes remain queued).
   - Clear personal sync metadata, queue, and local personal cache on sign-out.
   - Guest Demo (`Maya Lin`) remains untouched and isolated.

---

## 6. Recommended Phased Rollout

1. **Phase 1 — Keep Current Snapshot Sync Working + Quick Wins** *(Already Done)*
   - `profiles`, `user_snapshots` (revisioned optimistic lock + zero-data-loss merger), `daily_activities`, `activity_sessions`, offline queue, auth, tests.
2. **Phase 2 — Small Schema Polish**
   - Expand `public.profiles` with `default_rest_time`, `default_workout_duration`, `training_style`, `sound_enabled`, `reduced_motion_preference`, `week_starts_on_monday`, `fitness_goals`.
   - Add `public.exercise_favorites` so starred exercises sync across devices.
3. **Phase 3 — Normalized Relational Tables (Zero Downtime)**
   - Create `exercises`, `workouts`, `workout_exercises`, `workout_sets`, `workout_templates`, `training_programs`, `weekly_schedules`, `planned_workouts`, `calendar_day_records`, `body_metrics` with `updated_at`, `deleted_at`, indexes, and `(select auth.uid())` RLS policies.
   - Dual-write from `SyncManager` to both normalized tables and `user_snapshots`, plus a one-time idempotent backfill script from existing `user_snapshots` rows.
   - Switch reads/delta pulls to normalized tables (`updated_at > cursor`) + soft-delete tombstones.
4. **Phase 4 — Cross-Device Polish & Mobile**
   - Add `public.active_workouts` for mid-workout phone → laptop handoff.
   - Wire `daily_activities` and `activity_sessions` to Capacitor GPS / Health Connect using the existing `SupabaseCloudSyncProvider` methods.
   - Swap `BrowserLocalStorageAdapter` for Capacitor SQLite via `CachedAsyncStorageAdapter`.
   - Optional: enable Supabase Realtime (`postgres_changes`) for instant cross-tab/cross-device refresh and add private `reports` Storage bucket + `saved_reports` if you want downloadable report archives stored in the cloud.

---

## 7. Security & Testing Checklist Before Going Live
- Enable `(select auth.uid()) = user_id` RLS on **every** new table (verify with Supabase MCP `get_advisors`).
- Pin `SET search_path = ''` on every Postgres function/trigger.
- Never ship `service_role` keys to the frontend—use only `VITE_SUPABASE_URL` and `VITE_SUPABASE_ANON_KEY`.
- Extend automated tests (`tests/`) for:
  - Per-table delta pull cursor & clock-skew safety.
  - Soft-delete tombstone propagation (Device A deletes workout offline → Device B removes it on sync instead of resurrecting it).
  - Cross-device `exercise_favorites` & `profiles` preference sync.
  - One-time `user_snapshots` → normalized tables backfill idempotency.
