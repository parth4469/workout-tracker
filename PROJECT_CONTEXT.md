# Kinetic — Project Master Context (`PROJECT_CONTEXT.md`)

> Single source of truth for AI coding agents, LLMs, and engineers working in `c:\Users\Hp\Desktop\workout tracker` (package name `kinetic-homepage`, v`1.0.0`).
> Every file path, TypeScript type/interface, component/hook/function symbol, CSS variable, storage key, and test invariant below is grounded directly in repository source files.

---

## 1. Executive Summary & Product Identity

### What Kinetic Is
**Kinetic** (`KINETIC — Performance Fitness Platform`, tagline `Strength in Motion` / `Move. Track. Improve.`) is a client-side React + TypeScript performance fitness web application built with deterministic domain engines and isolated local browser persistence.

Core athlete workflows:
- **Editorial Showcase (`/`)**: Interactive persuasion landing stage featuring a monochrome 3-tile depth cluster (live 60fps `VELOCITY | FORCE | POWER` telemetry waveform card, recessed 3D perspective coordinate grid, and tilted `KINETIC LOAD` progress card) plus authentication entry triggers.
- **Identity, Auth & Onboarding**: Multi-mode modal (`AuthenticationModal`) supporting local hashed email sign-in/registration (`deriveLocalCredentialDigest`), Google prototype sign-in (`GoogleAuthentication`), a 2-step calibration onboarding wizard (`OnboardingFlow` -> `IdentityStep` -> `FitnessProfileStep`), and an isolated **Guest Demo** sandbox (`Maya Lin` dataset stored separately from personal records).
- **Command Desk (`/app/dashboard`)**: Modular bento overview surfacing today's planned/completed session, 7-day rolling tonnage bars, muscular readiness scores, streak/adherence metrics, and recent session cards.
- **Training Room & Preparation (`/app/workout`)**: Above-the-fold compact preparation workspace (`TodaySessionPrepTile`, `ExerciseSequenceTile`, `MuscleFocusTile`, `TrainingVolumePanelTile`, `RecentSessionTile`, centered studio `WorkoutPrepDrawer` portal, `ExercisePickerModal` portal) with machined hardware controls, live anatomical muscle activation preview, template customization, and popularity/alias exercise discovery.
- **Live Active Session Execution (`/app/workout/active`)**: Full gym-ready live execution studio (`ActiveWorkoutHandoffPage` + 6 modular components under `src/pages/workout/active/` + `src/utils/audioCue.ts`) with isolated elapsed/rest timers, free-order queue switching (`+ Add`, `Swap`, reorder, remove), progressive overload strip, previous-set ghost values, adaptive logging across all 5 `trackingMethod` types (`weight_reps`, `reps`, `duration`, `duration_reps`, `distance_duration`), built-in `Countdown`/`Stopwatch` `ActiveSetTimer`, crash recovery, and finish PR summary (`SessionSummaryView`).
- **Training Cadence & Calendar (`/app/calendar`)**: Flush-left full-height knife-edge slanted navigation rail switching across `Calendar` (Month / Week / List views), `Overview`, `Streaks`, `Plans`, and `Settings`, paired with `SelectedDayPanel` (log/start/plan/mark rest/recovery/missed/reschedule), `Weekly Overview` progress ring, and a 4-column bottom KPI dock.
- **Biomechanics & Catalog (`/app/exercises`, `/app/exercise-library`)**: Interactive 16-muscle anterior/posterior anatomical explorer (`MonochromeAnatomyDiagram`) calibrated to 6 transparent PNG plates, plus a 78-movement searchable catalog ranked by popularity tiers and shorthand aliases with favorites, custom exercise creation, technique instructions, substitutions, history, and one-click queuing into Training Room preparation.
- **Athlete Profile & Data Stewardship (`/app/profile`)**: Unit/metric calibration (`kg`/`lb`), body weight snapshot history, Personal <-> Guest workspace switching, and profile editing.

### Current Implementation Status
| Module / Area | Status | Notes |
| --- | --- | --- |
| Domain Engines & Storage (`src/domain/*`, `src/services/*`) | **Live & Tested** | Pure TS engines for workouts, prep, popularity-ranked exercises (78 canonical movements), anatomy, biometric calories (`calorieEngine.ts`), PRs, overload, calendar, programs, analytics, reports; v2 storage with legacy `apexfit_*` migration & corruption quarantine |
| Showcase Homepage (`src/pages/home/*`) | **Live / Interactive** | Preserved editorial layout, top-lit double-bezel CTAs, interactive telemetry tabs (`VELOCITY`/`FORCE`/`POWER`), 60fps `requestAnimationFrame` ribbon waveform |
| Workspace Shell & Backdrop (`AppShell`, `KineticFrame`) | **Live** | Shared monochrome ambient wave backdrop (`ambientWave = true`) active consistently behind every authenticated `/app/*` route |
| Auth / Onboarding / Guest Sandbox (`src/pages/auth/*`, `src/pages/onboarding/*`) | **Live (Local Prototype)** | Local email digest auth + Google prototype flow (no remote backend/OAuth server); strict personal vs. guest `localStorage` isolation |
| Dashboard (`src/pages/dashboard/*`) | **Live / Interactive** | Real-time selector hydration from `KineticStoreContext` |
| Training Room Prep (`src/pages/workout/TrainingRoomPage.tsx` + portals) | **Live / Interactive** | Above-the-fold compact bento layout, machined `.kinetic-cta-bezel` CTAs, centered portal prep dialog & picker, plan editing, template saving, reordering, substitution, custom exercise creation, anatomical preview |
| Active Session Execution (`/app/workout/active`) | **Live / Full Execution Workspace** | `ActiveWorkoutHandoffPage` + `src/pages/workout/active/*`: live `SessionCommandBar` (elapsed + live `kcal`), free-order `ExerciseQueueRail`, overload-guided `AdaptiveSetWorkbench`, isolated `ActiveSetTimer` (Countdown/Stopwatch + `playCompletionCue`), `RestTimerDock`, confirmation & PR + per-exercise calorie `SessionModals` |
| Calendar (`/app/calendar`) | **Live / Interactive** | Full Month/Week/List grid, flush-left full-width knife-edge rail, day status resolution, rescheduling, rest/recovery/missed recording, weekly split editor, program activation |
| Anatomy & Exercise Library (`/app/exercises`, `/app/exercise-library`) | **Live / Interactive** | Interactive 16-muscle diagram + popularity-first 78-exercise catalog filtering, favorites, custom exercises, prep handoff (`workoutPreparationIntent`) |
| Profile (`/app/profile`) | **Live / Interactive** | Settings edit + synced `bodyMetrics` history + session scope management |
| Progress Analytics (`/app/analytics`) | **Live / Interactive** | `ProgressPage` (`src/pages/analytics/*`): timeframe windows (`7D`/`30D`/`90D`/`ALL`), KPI cards, interactive monochrome SVG `TrajectoryAreaChart` (`Volume Trend`/`Strength 1RM`/`Calories Burned`), muscle volume/calorie share, overload next-targets, filterable PR ledger, body-weight sparkline + quick-log |
| Reports & Gym Utilities (`/app/reports`) | **Live / Interactive** | `ReportsPage` (`src/pages/reports/*`): executive biometric report (`buildPerformanceReportPayload`), expandable session & per-exercise/set calorie audit, `@media print` PDF export, CSV/JSON export & validated JSON import, `GymUtilitiesTile` (1RM & % zones, Plate Loader schematic, Warm-up Ramp) |

### Brand & Visual Philosophy
- **Strictly Monochrome Aesthetic:** Deep obsidian grounds (`#030304`, `#040404`, `#070707`), matte graphite/charcoal tiles (`#0d0d0d`–`#242424`), warm ivory ink (`#f6f5f2`–`#eae8e1`), and muted titanium/silver grays (`#cfceca`–`#4c4b48`). Zero saturated brand accent colors; telemetry status tokens (`emerald`, `amber`, `rose`) are reserved strictly for restrained operate-mode indicators where explicitly mapped, while showcase and calendar chrome remain pure monochrome.
- **Tactile Anodized Materiality:** Layered SVG noise grain (`.kinetic-grain`, `.kinetic-grain-patina`), brushed aluminum striations (`.kinetic-brushed`), upper-left specular corner blooms, masked `1px` specular rim catchlights (`.kinetic-rim::after`), deep multi-stop drop shadows, and signature architectural chamfer/slant geometry (`KineticSlab` right-tilt slab and `CalendarPage` slanted left rail).
- **Editorial Typography:** Light-to-regular weights (`300`/`400`) in geometric sans (`Urbanist`), uppercase tracked micro-eyebrows, and `tabular-nums` alignment on all live metrics and counters.

---

## 2. Tech Stack, Tooling & Scripts

### Dependencies (`package.json`)
| Package | Version | Role |
| --- | --- | --- |
| `react` | `^18.3.1` | UI runtime (`type: "module"`) |
| `react-dom` | `^18.3.1` | DOM renderer |
| `framer-motion` | `^11.15.0` | Architectural easing transitions, `MotionConfig`, shared layout IDs, progress animations |
| `lucide-react` | `^0.468.0` | Monochrome vector UI icons alongside custom stroke icons in `FeatureIcons.tsx` |
| `typescript` | `^5.7.3` | Static type checking |
| `vite` | `^6.2.0` | Dev server & production bundler (`@vitejs/plugin-react` `^4.3.4`) |
| `tailwindcss` | `^3.4.17` | Utility CSS framework (`autoprefixer` `^10.4.20`, `postcss` `^8.5.3`) |
| `@types/react` / `@types/react-dom` | `^18.3.18` / `^18.3.5` | TypeScript React typings |

*(Note: `esbuild` is resolved transitively via Vite in `node_modules` and invoked directly by `scripts/run-domain-tests.cjs`.)*

### CLI Commands (`package.json` `"scripts"`)
| Command | Underlying Script | Behavior |
| --- | --- | --- |
| `npm run dev` | `vite` | Starts local Vite HMR development server |
| `npm run build` | `tsc && vite build` | Runs full TypeScript type check across `src` & `tests` (`noEmit: true`), then builds production bundle into `dist/` |
| `npm run preview` | `vite preview` | Serves production build locally for verification |
| `npm test` | `node scripts/run-domain-tests.cjs` | Bundles all 5 test modules in memory with `esbuild` (`platform: 'node'`, `format: 'cjs'`) and executes assertions in Node without touching disk |

### Compiler, Bundler & Host Configs
- **`tsconfig.json`**: `target: "ES2020"`, `module: "ESNext"`, `moduleResolution: "bundler"`, `jsx: "react-jsx"`, `strict: true`, `noUnusedLocals: true`, `noUnusedParameters: true`, `noFallthroughCasesInSwitch: true`, `include: ["src", "tests"]`.
- **`vite.config.ts`**: Minimal configuration loading `@vitejs/plugin-react`.
- **`tailwind.config.js`**: Scans `./index.html` and `./src/**/*.{js,ts,jsx,tsx}`. Extends `fontFamily.sans` (`"Urbanist"`), `colors.kinetic` (`viewport`, `canvas`, `ivory`, `silver`, `muted`, `subtle`, `emerald`, `amber`, `rose` mapped to CSS vars), and `borderRadius` (`tile`, `tile-lg`).
- **`postcss.config.js`**: Registers `tailwindcss` and `autoprefixer`.
- **`index.html`**: Sets `<html lang="en" class="dark">`, `viewport-fit=cover`, Google Fonts link for `Urbanist` (weights `300;400;500;600` + italics `300;400`), `#root` mount node, and `<script type="module" src="/src/main.tsx">`.

---

## 3. Complete Annotated Project Tree

Excludes `node_modules/`, `dist/`, `.git/`, `.agents/`, and `package-lock.json` (**179 files total**: `src/` 101, `tests/` 6, `scripts/` 1, `public/` 17, root 14, `.agent/` 18, `.impeccable/` 22).

```text
c:\Users\Hp\Desktop\workout tracker\
├── PROJECT_CONTEXT.md                                 # Master architecture, token, file & domain invariant reference
├── index.html                                         # Root HTML shell, Urbanist Google Font import, #root entry
├── package.json                                       # Manifest (kinetic-homepage v1.0.0), deps, dev/build/preview/test scripts
├── postcss.config.js                                  # PostCSS pipeline (tailwindcss, autoprefixer)
├── tailwind.config.js                                 # Tailwind theme bindings to CSS semantic tokens & Urbanist font
├── tsconfig.json                                      # Strict TypeScript config covering src/ and tests/
├── vite.config.ts                                     # Vite bundler configuration with React plugin
├── tree.txt                                           # Generated directory tree text snapshot
├── a_clean_abstract_graphic_design_on_a_transparent_b.png # Root design reference image
├── Building Digital Products with Design Systems and Agents- A Guide for Terrified Designers - Codrops.mp4 # Root reference video
├── ChatGPT Image Dec 15, 2026, 03_25_24 PM.webp       # Root visual concept reference image
├── Luminous Silver Flowing Wave.png                   # Root silver wave texture/reference asset
├── Luminous Silver Wave Contours.png                  # Root contour wave reference asset
├── Silver Wave background.png                         # Root monochrome wave backdrop asset
├── scripts/
│   └── run-domain-tests.cjs                           # In-memory esbuild test runner executing all 4 TypeScript test suites in Node
├── public/
│   ├── anatomy/
│   │   ├── README.md                                  # Calibration guidelines for anatomy PNG + SVG shared viewBox alignment
│   │   ├── body-back.png                              # Full standing posterior anatomy plate (1024x1536 transparent PNG)
│   │   ├── body-front.png                             # Full standing anterior anatomy plate (1024x1536 transparent PNG)
│   │   ├── lower-back-legs.png                        # Posterior thighs/calves detail plate (1024x1536 transparent PNG)
│   │   ├── lower-front.png                            # Anterior quads/shins detail plate (1024x1536 transparent PNG)
│   │   ├── torso-back.png                             # Posterior upper-body detail plate (1199x1312 transparent PNG)
│   │   ├── torso-front.png                            # Anterior upper-body detail plate (1219x1290 transparent PNG)
│   │   └── reference/
│   │       ├── anatomy-board-1.png                    # Reference anatomy board artwork 1
│   │       ├── anatomy-board-2.png                    # Reference anatomy board artwork 2
│   │       └── anatomy-page-height-issue.png          # Reference screenshot of anatomy layout height issue
│   ├── calendar/
│   │   ├── README.md                                  # Visual reference guidance note for Training Calendar
│   │   └── reference/
│   │       └── training-calendar-dashboard-reference.png # Reference mockup for Training Calendar page
│   └── calendar-reference/
│       ├── calendar-current-antigravity.png           # Visual iteration capture of calendar UI
│       ├── calendar-current-revision.png              # Visual revision capture of calendar UI
│       ├── calendar-dashboard-reference.png           # Dashboard/calendar reference mockup
│       ├── calendar-reference-latest.png              # Latest target reference for Training Calendar
│       └── kinetic-wave-background.png                # Monochrome ambient wave reference texture
├── .agent/
│   ├── skills/
│   │   └── frontend-design.md                         # Workspace agent design skill guide
│   └── workflows/                                     # Workspace agent frontend refinement command guides (17 Markdown workflows)
│       ├── adapt.md                                   # Cross-screen responsive adaptation workflow
│       ├── animate.md                                 # Motion & animation choreography workflow
│       ├── audit.md                                   # UX & code quality audit workflow
│       ├── bolder.md                                  # Visual impact amplification workflow
│       ├── clarify.md                                 # UI copy & hierarchy clarity workflow
│       ├── colorize.md                                # Color contrast & tonal adjustment workflow
│       ├── critique.md                                # Design critique workflow
│       ├── delight.md                                 # Micro-interaction polish workflow
│       ├── extract.md                                 # Component/token extraction workflow
│       ├── harden.md                                  # Edge-case & robustness hardening workflow
│       ├── normalize.md                               # Style & layout consistency workflow
│       ├── onboard.md                                 # Onboarding UX workflow
│       ├── optimize.md                                # Performance optimization workflow
│       ├── polish.md                                  # Final detail refinement workflow
│       ├── quieter.md                                 # Visual noise reduction workflow
│       ├── simplify.md                                # Structural simplification workflow
│       └── teach-impeccable.md                        # Impeccable visual QA teaching workflow
├── .impeccable/                                       # Design QA visual regression artifacts & hook cache
│   ├── hook.cache.json                                # Cached verification metadata
│   ├── shots/
│   │   ├── .gitignore                                 # Ignores temporary local shot artifacts
│   │   ├── 1440x900.png                               # Desktop viewport capture (1440x900)
│   │   └── 390x844.png                                # Mobile viewport capture (390x844)
│   ├── baseline/
│   │   ├── 1440x1000.png                              # Baseline desktop verification capture
│   │   └── 390x844.png                                # Baseline mobile verification capture
│   ├── final/
│   │   ├── 1440x1000.png                              # Post-polish desktop verification capture
│   │   └── 390x844.png                                # Post-polish mobile verification capture
│   ├── apexfit-responsive/                            # Initial 7-breakpoint responsive captures:
│   │   ├── 360x800.png                                # Small mobile (360x800)
│   │   ├── 390x844.png                                # Standard mobile (390x844)
│   │   ├── 430x932.png                                # Large mobile (430x932)
│   │   ├── 768x1024.png                               # Tablet portrait (768x1024)
│   │   ├── 1024x768.png                               # Tablet landscape (1024x768)
│   │   ├── 1440x900.png                               # Desktop (1440x900)
│   │   └── 1920x1080.png                              # Full HD desktop (1920x1080)
│   └── apexfit-responsive-final/                      # Final 7-breakpoint responsive verification captures:
│       ├── 360x800.png                                # Final small mobile (360x800)
│       ├── 390x844.png                                # Final standard mobile (390x844)
│       ├── 430x932.png                                # Final large mobile (430x932)
│       ├── 768x1024.png                               # Final tablet portrait (768x1024)
│       ├── 1024x768.png                               # Final tablet landscape (1024x768)
│       ├── 1440x900.png                               # Final desktop (1440x900)
│       └── 1920x1080.png                              # Final Full HD desktop (1920x1080)
├── src/
│   ├── main.tsx                                       # ReactDOM root mount importing App and index.css
│   ├── App.tsx                                        # Top-level provider & route switcher (`RouteView`, `MotionConfig`)
│   ├── index.css                                      # Global stylesheet: imports token layers, Tailwind, grain/brushed/rim/CTA helpers
│   ├── tokens/
│   │   ├── primitives.css                             # Layer 1 raw CSS vars (colors, Urbanist scale, spacing, radii, z-tiers, motion)
│   │   ├── semantic.css                               # Layer 2 semantic CSS vars (surfaces, rims, shadows, text hierarchy, layout)
│   │   ├── components.css                             # Layer 3 component CSS vars (nav compartments, tile defaults, CTAs, strip)
│   │   ├── motion.ts                                  # Framer Motion easing curves, durations, spring config & stage/tile variants
│   │   └── routes.ts                                  # Canonical `KineticRoutePath` metadata and primary/utility nav config
│   ├── utils/
│   │   ├── audioCue.ts                                # Monochrome Web Audio API two-tone completion chime (`playCompletionCue`) for timers
│   │   ├── cn.ts                                      # Lightweight conditional class-name helper
│   │   ├── formatters.ts                              # Time, duration, local YYYY-MM-DD date key math, number, weight & pace formatters
│   │   └── localAuthDigest.ts                         # Non-reversible salted multi-round 32-bit FNV/Murmur-style local credential digest
│   ├── router/
│   │   └── KineticRouter.tsx                          # History-API router (`RouterProvider`, `useKineticRouter`, `KineticLink`)
│   ├── domain/
│   │   ├── index.ts                                   # Barrel export for models, calculations, validators & all 11 engines
│   │   ├── models/
│   │   │   ├── workout.ts                             # Core TypeScript domain contracts (Exercise, Workout, ActiveWorkoutState, PR, Calendar, Auth, UserSettings)
│   │   │   └── storage.ts                             # `KINETIC_SCHEMA_VERSION = 2`, snapshot, diagnostic & import validation types
│   │   ├── calculations/
│   │   │   └── unitsAndMetrics.ts                     # kg<->lb conversion, Epley/Brzycki 1RM (1..12 reps), set/workout volume & stimulus multipliers
│   │   ├── validators/
│   │   │   └── domainValidators.ts                    # Date-key guard, set/exercise sanitization, deduplication & v1/v2 JSON import validator
│   │   └── engines/
│   │       ├── analyticsEngine.ts                     # 7-day volume bars, muscle share, E1RM series, period diffs, weekly adherence, dashboard snapshot
│   │       ├── anatomyEngine.ts                       # 16-muscle catalog, 4-tier exercise->anatomy resolver, workout stimulus & period readiness
│   │       ├── calendarEngine.ts                      # Precedence-based day status resolver, month matrix, streaks, adherence stats, rescheduling
│   │       ├── calorieEngine.ts                       # Biometric BMR scaling & per-rep / per-set / per-exercise / per-workout calorie expenditure
│   │       ├── exerciseEngine.ts                      # Search/filter/sort catalog, custom exercise CRUD, substitutions & exercise history
│   │       ├── overloadEngine.ts                      # Progressive overload engine (double progression + high-RPE >= 9.5 consolidation guard)
│   │       ├── prEngine.ts                            # Deterministic 7-metric PR engine (warmups excluded from max weight/E1RM) & workout highlight annotator
│   │       ├── programEngine.ts                       # Program activation into weekly schedule, split editing, template swaps & 7-day adherence
│   │       ├── reportEngine.ts                        # Date-ranged aggregated performance & per-exercise biometric calorie report builder
│   │       ├── workoutEngine.ts                       # Active session state machine: timestamps, pause/resume, set/exercise mutations & recovery
│   │       └── workoutPrepEngine.ts                   # Pre-workout staging model: template/blank init, add/remove/reorder/sub, duration & anatomy preview
│   ├── services/
│   │   ├── index.ts                                   # Barrel export for storage adapters, KineticStorageService & activity providers
│   │   ├── workoutPreparationIntent.ts                # Transient same-session handoff holding a queued exercise ID per scope
│   │   ├── storage/
│   │   │   ├── storageAdapter.ts                      # `KeyValueStorageAdapter`, `BrowserLocalStorageAdapter`, `InMemoryStorageAdapter`
│   │   │   └── kineticStorage.ts                      # v2 StorageService: Personal/Guest isolation, legacy apexfit_* migration, quarantine, JSON export/import
│   │   └── activity/
│   │       └── activityProvider.ts                    # `WebActivityProvider`, `AndroidHealthConnectProvider` boundary & `haversineDistanceMeters`
│   ├── data/
│   │   ├── defaultExercises.ts                        # Canonical verified Exercise catalog (preserving legacy IDs & anatomy mappings)
│   │   ├── defaultPrograms.ts                         # 2 built-in `TrainingProgram` presets (`Kinetic Foundation 3x`, `Upper / Lower Architecture`)
│   │   ├── defaultTemplates.ts                        # Default split `WorkoutTemplate[]` and `DEFAULT_WEEKLY_SCHEDULE`
│   │   └── guestDemoData.ts                           # Deterministic date-relative Guest demo snapshot (`Maya Lin`)
│   ├── store/
│   │   ├── index.ts                                   # Barrel export for store, session contexts & `KineticProviders`
│   │   ├── KineticProviders.tsx                       # Composes `KineticStoreProvider` wrapping `ActiveSessionProvider`
│   │   ├── KineticStoreContext.tsx                    # Central persisted state reducer/actions & memoized selector hooks
│   │   └── ActiveSessionContext.tsx                   # Isolated active workout state + second-level timer leaf hooks
│   ├── components/
│   │   ├── FeatureIcons.tsx                           # 5 custom monochrome SVG icons (`PulseWaveIcon`, `StackedLayersIcon`, `AscendingBarsIcon`, `InfinityLoopIcon`, `ArrowUpRightThin`)
│   │   ├── auth/
│   │   │   └── AuthModalContext.tsx                   # Modal open/close & intent context (`get-started | login | register-email | guest-switch`)
│   │   ├── anatomy/
│   │   │   ├── anatomyAssets.ts                       # 6 PNG asset configs, calibrated SVG muscle region paths & detail/side selectors
│   │   │   └── MonochromeAnatomyDiagram.tsx           # Image+SVG synchronized monochrome anatomical renderer with accessible clickable muscle regions
│   │   └── kinetic/
│   │       ├── index.ts                               # Barrel export for all architectural shell & surface primitives
│   │       ├── AppShell.tsx                           # Workspace shell combining `KineticFrame` (`ambientWave = true`), `KineticSlab`, `KineticNavBar`, `<main>`, `FeatureStrip`
│   │       ├── FeatureStrip.tsx                       # 4-pillar bottom strip (`Personalized Training`, `Adaptive Programs`, `Real-Time Progress`, `Built for Life`)
│   │       ├── KineticFrame.tsx                       # Global obsidian studio background canvas, optional ambient wave image + SVG arc, 3.95% vertical seam, optional diagonal catchlight
│   │       ├── KineticNavBar.tsx                      # 3-compartment desktop workspace navbar + mobile 5-slot bottom bar & overflow sheet
│   │       ├── KineticSlab.tsx                        # Floating perimeter slabs (`left-bleed` and `right-tilt`)
│   │       ├── KineticTile.tsx                        # Primary glassmorphic card container with obsidian/graphite/elevated/inset skins & anodized textures
│   │       └── SectionStage.tsx                       # Route stage header wrapper (eyebrow + hairline rule, editorial display title, `compact` mode, subtitle, actionSlot)
│   └── pages/
│       ├── LandingPage.tsx                            # Legacy pre-telemetry landing component (NOT imported by App.tsx)
│       ├── home/
│       │   ├── LandingPage.tsx                        # Active `/` showcase page with navbar, hero copy, double-bezel CTAs, and 3 overlapping right tiles
│       │   ├── landing.css                            # Showcase-scoped `.source-home` grain/rim/brushed textures & top-lit double-bezel CTA styling
│       │   ├── MotionTelemetryCard.tsx                # Interactive 60fps canvas-free SVG+CSS telemetry card (`VELOCITY`, `FORCE`, `POWER`, 8 ribbon trails, callouts, scrubber)
│       │   ├── TelemetryPerspectiveGrid.tsx           # Recessed 2-layer blurred horizon perspective floor grid + focal pinpoint glow + trajectory arc
│       │   └── KineticLoadCard.tsx                    # Counter-skewed bottom-right mini card (`KINETIC LOAD 84%`, monochrome sparkline, 2px progress bar)
│       ├── auth/
│       │   ├── AuthenticationModal.tsx                # Dialog orchestrating choice, email, Google prototype, guest entry, and onboarding screens
│       │   ├── EmailAuthentication.tsx                # Tabbed register/login form using local email credential digest
│       │   ├── GoogleAuthentication.tsx               # Explicitly labeled local prototype Google Sign-In screen
│       │   └── GuestEntry.tsx                         # Card launching Maya Lin isolated Guest demo workspace
│       ├── onboarding/
│       │   ├── OnboardingFlow.tsx                     # 2-stage stepper progress container (Identity -> Fitness Calibration)
│       │   ├── IdentityStep.tsx                       # Stage 1 form collecting name, email, password + confirmation
│       │   └── FitnessProfileStep.tsx                 # Stage 2 form collecting age, height (`cm`/`ft`), weight (`kg`/`lb`), experience, goal, weekly target, equipment
│       ├── profile/
│       │   ├── ProfilePage.tsx                        # Athlete profile workspace page: editor, session scope card & body weight metric history
│       │   └── ProfileEditor.tsx                      # Editable settings form syncing unit conversions (`kg`/`lb`) & weight log snapshots
│       ├── dashboard/
│       │   ├── DashboardPage.tsx                      # `/app/dashboard` 12-col bento grid + guest sandbox banner & athlete badge
│       │   ├── TodaySessionTile.tsx                   # Today's resolved/planned/active workout tile with exercise preview & launch CTAs
│       │   ├── WeeklyVolumeTile.tsx                   # 7-day interactive vertical tonnage bar chart + period delta summary
│       │   ├── AnatomyReadinessTile.tsx               # Top 4 recently trained muscle readiness gauges + overall % Ready
│       │   ├── ConsistencyTile.tsx                    # Current streak, weekly workout target bar, week adherence % & best streak
│       │   └── RecentActivityTile.tsx                 # Recent completed session cards + session breakdown modal
│       ├── calendar/
│       │   ├── CalendarPage.tsx                       # `/app/calendar` flush-left slanted rail + Month/Week/List calendar + Weekly Overview + KPI dock + sub-views
│       │   ├── SelectedDayPanel.tsx                   # Selected date inspector card: completed metrics, planned actions, missed/rest/reschedule workflows
│       │   ├── CalendarSecondarySections.tsx          # Sub-views for sidebar sections: `Overview`, `Streaks`, `Plans`, `Settings`
│       │   └── CalendarStatusBadge.tsx                # Status resolver (with cancelled detection), monochrome dot/badge style map & badge component
│       ├── workout/
│       │   ├── active/                                # Modular live execution studio panels for `/app/workout/active`:
│       │   │   ├── ActiveSetTimer.tsx                 # Isolated `performance.now()` Countdown/Stopwatch leaf timer with preset chips & Log & Complete
│       │   │   ├── AdaptiveSetWorkbench.tsx           # Multi-mode set logger (`weight_reps`, `reps`, `duration`, `duration_reps`, `distance_duration`) + overload hint
│       │   │   ├── ExerciseQueueRail.tsx              # Free-order exercise queue + mobile pill switcher + inline Swap/Reorder/Remove controls
│       │   │   ├── RestTimerDock.tsx                  # Isolated between-set rest countdown dock (`-15s`, `+15s`, `Skip`, Web Audio chime)
│       │   │   ├── SessionCommandBar.tsx              # Live header bar with isolated elapsed clock, sets/tonnage counters, Pause/Discard/Finish CTA
│       │   │   └── SessionModals.tsx                  # Portal dialogs (`DiscardConfirmModal`, `FinishConfirmModal`) & `SessionSummaryView` with PRs
│       │   ├── TrainingRoomPage.tsx                   # `/app/workout` compact above-the-fold grid orchestrating prep state, portal modals & library handoff
│       │   ├── ActiveWorkoutHandoffPage.tsx           # `/app/workout/active` full live workout execution workspace + PR completion summary
│       │   ├── TodaySessionPrepTile.tsx               # Elevated hero anchor showing split, stats, queued sets/muscles, "Prepare" & machined "Begin/Resume workout" CTA
│       │   ├── TrainingVolumePanelTile.tsx            # Compact interactive 7-day tonnage column bars with hairline guides & hover day inspection
│       │   ├── MuscleFocusTile.tsx                    # Compact dynamic front/back anatomical preview reflecting prepared plan or focused exercise
│       │   ├── ExerciseSequenceTile.tsx               # Compact ordered 3-row preview queue with click-to-focus anatomy highlight & `+ Add` trigger
│       │   ├── RecentSessionTile.tsx                  # Compact most recent completed workout summary card
│       │   ├── WorkoutPrepDrawer.tsx                  # Centered `createPortal` studio dialog (wrapped template pills, rename, targets, focus anatomy, reorder, sub, save)
│       │   └── ExercisePickerModal.tsx                # `createPortal` modal ranked by popularity/aliases, `'Arms'` filter chip & inline custom builder
│       ├── analytics/
│       │   ├── ProgressPage.tsx                       # `/app/analytics` Measured Progress: KPIs, trajectory charts, muscle share, overload signals, PR ledger & body biometrics
│       │   └── TrajectoryAreaChart.tsx                # Monochrome SVG spline/area chart with hairline guides, radial target nodes & interactive hover readouts
│       ├── reports/
│       │   ├── ReportsPage.tsx                        # `/app/reports` Session Reports: date filters, per-session/exercise/set calorie audit, PDF/CSV export & JSON backup/restore
│       │   └── GymUtilitiesTile.tsx                   # Precision utilities: 1RM & % zones, Barbell Plate Loader schematic, and 4-step Warm-up Ramp
│       └── workspace/
│           ├── AnatomyPage.tsx                        # `/app/exercises` 16-muscle biomechanics map (Full/Detail, Front/Back, 7/30/90d windows, readiness & history)
│           ├── ExerciseLibraryPage.tsx                # `/app/exercise-library` filterable catalog with favorites, custom builder, anatomy stage & prep handoff
│           └── WorkspaceScaffold.tsx                  # Preserved Milestone-1 blueprint grid fallback component
└── tests/
    ├── assert.ts                                      # Zero-dependency assertion utilities (`AssertionError`, `ok`, `equal`, `deepEqual`)
    ├── domain.test.ts                                 # 8 test suites covering units, catalog, workout machine, PRs, overload, anatomy, calendar, analytics/reports
    ├── persistenceAndIntegration.test.ts              # 5 test suites covering v2 init, apexfit_* migration, corruption quarantine, active recovery & ActivityProvider
    ├── m3EntryDashboardProfile.test.ts                # 4 test suites covering guest/personal isolation, local auth digest, adherence rules & guest demo seed
    ├── m4TrainingRoom.test.ts                         # 4 test suites covering preparation mutations, prepared anatomy, handoff recovery & catalog popularity/aliases
    └── m5CaloriesAnalyticsReports.test.ts             # 3 test suites covering biometric calorie scaling, all 5 tracking modes, tenths integrity & report breakdowns
```

---

## 4. High-Level Architecture, Routing & State Flow

### Bootstrapping Flow
1. `src/main.tsx` mounts `<App />` inside `React.StrictMode` and loads `src/index.css`.
2. `src/App.tsx` wraps the app in:
   ```text
   <MotionConfig reducedMotion="user">
     <KineticProviders>          (KineticStoreProvider -> ActiveSessionProvider)
       <AuthModalProvider>       (AuthModalContext)
         <RouterProvider>        (KineticRouter via window.history)
           <RouteView />         (Renders '/' raw OR wraps workspace routes in <AppShell>)
           <AuthenticationModal />
         </RouterProvider>
       </AuthModalProvider>
     </KineticProviders>
   </MotionConfig>
   ```
3. Unknown paths are normalized in `KineticRouter.tsx` (`normalizePath`): paths equal to `/app` or starting with `/app/` redirect to `'/app/dashboard'`; any other unknown path resolves to `'/'`. Trailing slashes are stripped.

### Routing Map
| Route Path (`KineticRoutePath`) | Rendered Component | Shell | Primary Navigation Triggers |
| --- | --- | --- | --- |
| `'/'` | `pages/home/LandingPage` (`Home`) | None (self-contained hero) | Navbar `KINETIC` wordmark, Landing page, Mobile drawer `"Return to KINETIC Showcase"` |
| `'/app/dashboard'` | `DashboardPage` (`Dashboard`) | `AppShell` | Workspace desktop nav `Dashboard`, mobile bottom nav `Home`, Post-auth entry (`AuthenticationModal`) |
| `'/app/workout'` | `TrainingRoomPage` (`Workout`) | `AppShell` | Workspace nav `Workout`, Landing nav `Programs`, Navbar CTA `Start workout` (when idle), Dashboard `TodaySessionTile`, Exercise Library `"Add to workout preparation"` |
| `'/app/workout/active'` | `ActiveWorkoutHandoffPage` (`Active Session`) | `AppShell` | `TrainingRoomPage` (`Begin/Resume workout`), Dashboard `TodaySessionTile`, Navbar CTA `Resume live` (when `hasActiveSession`), Mobile More sheet `Active Session` |
| `'/app/calendar'` | `CalendarPage` (`Calendar`) | `AppShell` | Workspace nav `Calendar`, Landing nav `Coaching`, mobile bottom nav `Calendar`, Dashboard `ConsistencyTile` `"Open Calendar"` |
| `'/app/exercises'` | `AnatomyPage` (`Anatomy & Library`) | `AppShell` | Workspace nav `Anatomy`, Landing nav `Technology`, Dashboard `AnatomyReadinessTile`, `MuscleFocusTile` |
| `'/app/exercise-library'` | `ExerciseLibraryPage` (`Exercise Library`) | `AppShell` | `AnatomyPage` header `"Exercise library"`, back link `"Anatomy"` |
| `'/app/analytics'` | `ProgressPage` (`Progress`) | `AppShell` | Workspace nav `Progress`, Landing nav `About`, mobile bottom nav `Progress`, volume/recent tiles `"Analytics"` / `"Full history"` |
| `'/app/reports'` | `ReportsPage` (`Reports`) | `AppShell` | Desktop navbar right compartment `Reports`, mobile More sheet `Reports & Export` |
| `'/app/profile'` | `ProfilePage` (`Profile`) | `AppShell` | Desktop navbar right compartment `Profile`, mobile More sheet `Profile & Settings`, Dashboard `"Welcome back, <name>"` pill |

### State & Persistence Architecture
```text
+-------------------------------------------------------------------------+
| UI Layer (Pages & Tiles)                                                |
| - Reads via useKineticStore(), selector hooks, useActiveSession()       |
| - Leaf-level clocks subscribe via useSessionElapsedSeconds() / Rest()   |
+------------------------------------+------------------------------------+
                                     | dispatches mutations / session ops
                                     v
+-------------------------------------------------------------------------+
| Context Store Layer (src/store/)                                        |
| - KineticStoreContext (useReducer for persisted domain snapshot)        |
|   - Selector hooks: useDashboardMetrics, useWeeklyAdherenceMetrics,     |
|     useCalendarStatistics, useMuscleReadiness                           |
| - ActiveSessionContext (isolated live workout state + interval timers)  |
+------------------------------------+------------------------------------+
                                     | pure transforms & validations
                                     v
+-------------------------------------------------------------------------+
| Pure Domain Layer (src/domain/)                                         |
| - Models, validators, units/1RM math, 11 deterministic engines          |
+------------------------------------+------------------------------------+
                                     | scope-aware load / save
                                     v
+-------------------------------------------------------------------------+
| Persistence Service Layer (src/services/storage/kineticStorage.ts)      |
| - Personal Scope: 'kinetic_snapshot_v2' + 'kinetic_active_workout_v2'   |
| - Guest Scope: 'kinetic_guest_snapshot_v2' + 'kinetic_guest_active...'  |
| - Active Scope Pointer: 'kinetic_session_mode_v2' ('personal'|'guest')  |
| - Auto-migration from LEGACY_APEXFIT_KEYS ('apexfit_*') on first v2 boot|
| - JSON parse failure -> backup under 'kinetic_corrupt_backup_*' & reset |
+-------------------------------------------------------------------------+
```

**Exact `localStorage` Keys:**
- `kinetic_snapshot_v2` — Personal domain snapshot (`KineticPersistedSnapshot` JSON, `activeWorkout` stripped to `null` and saved separately)
- `kinetic_active_workout_v2` — Personal active workout state (`ActiveWorkoutState`)
- `kinetic_guest_snapshot_v2` — Isolated Guest demo snapshot (`Maya Lin`)
- `kinetic_guest_active_workout_v2` — Isolated Guest active workout state
- `kinetic_session_mode_v2` — `'personal' | 'guest'`
- `kinetic_corrupt_backup_<timestamp>_<key>` — Quarantined malformed JSON string recovered during read
- `kinetic.exercise-favorites.<sessionMode>` — Array of favorite exercise IDs managed by `ExerciseLibraryPage`
- **Legacy (`LEGACY_APEXFIT_KEYS`)**: `apexfit_workouts`, `apexfit_exercises`, `apexfit_prs`, `apexfit_settings`, `apexfit_active_workout`, `apexfit_templates`, `apexfit_weekly_schedule`, `apexfit_planned_workouts`, `apexfit_calendar_day_records`, `apexfit_body_metrics`, `apexfit_activities`

---

## 5. Design System, CSS Architecture & Motion Language

### CSS Import Order & Layering
`src/main.tsx` -> `src/index.css`:
1. `./tokens/primitives.css` (Layer 1 — raw color stops, fonts, spacing, radii, z-tiers, durations, easing)
2. `./tokens/semantic.css` (Layer 2 — gradients, specular rims, tile shadows, text roles, hairlines, layout geometry)
3. `./tokens/components.css` (Layer 3 — 3-compartment navbar backgrounds/dividers, tile defaults, CTA controls, strip borders)
4. `@tailwind base; @tailwind components; @tailwind utilities;`
5. Global classes in `src/index.css`:
   - Scrollbars & tabular numerals: thin `5px` monochrome dark custom scrollbars (global `*::-webkit-scrollbar` + `scrollbar-color` + `.kinetic-scroll`), `.tabular-nums`.
   - Materiality & rims: `.kinetic-grain`, `.kinetic-grain-patina`, `.kinetic-brushed`, `.kinetic-rim::after`, `.kinetic-tile-interactive`.
   - Workspace monochrome hardware controls: `.kinetic-cta-bezel` / `.kinetic-cta-bezel::before` / `.kinetic-cta-bezel-inner` (top-lit dark machined groove + matte-pearl gradient primary CTA), `.kinetic-pill-smoked` (smoked glass pill with `rgba(255,255,255,0.22)` top inset specular highlight), `.kinetic-icon-circle` / `.kinetic-chevron`, plus `.kinetic-cta-ghost`, `.kinetic-cta-solid`, and `@media (prefers-reduced-motion: reduce)`.
   - Print export stylesheet (`@media print` in `src/index.css`): hides navigation/slabs/ground chrome and `.no-print` actions while formatting `[data-print-report="true"]` cleanly on white paper with dark ink and `.print-avoid-break` page hygiene.
6. `src/pages/home/landing.css` (imported only by `pages/home/LandingPage.tsx` under `.source-home`: specialized homepage textures `.home-grain`, `.home-grain-specular`, `.home-grain-patina`, `.home-brushed`, `.home-rim::after`, and top-lit double-bezel pill button classes `.home-cta-bezel-primary` / `.home-cta-bezel-secondary`).
7. Inline component `<style>` blocks in `AnatomyPage.tsx`, `ExerciseLibraryPage.tsx`, and `CalendarPage.tsx` (defining scoped `.k-anatomy-*`, `.k-lib-*`, and `.calendar-section-rail*` CSS).

### Design Tokens Reference (`--*`)

| Category | CSS Custom Properties |
| --- | --- |
| **Raw Obsidian / Charcoal** | `--k-obsidian-950` (`#030304`), `--k-obsidian-900` (`#040404`), `--k-obsidian-850` (`#070707`), `--k-graphite-950` (`#090909`), `--k-graphite-900` (`#0a0a09`), `--k-graphite-850` (`#0d0d0d`), `--k-graphite-800` (`#101010`), `--k-graphite-750` (`#141414`), `--k-graphite-700` (`#171717`), `--k-graphite-650` (`#1e1e1e`), `--k-graphite-600` (`#242424`), `--k-graphite-500` (`#3d3d3d`), `--k-titanium-400` (`#7d7d7d`) |
| **Raw Ivory / Silver Ink** | `--k-ivory-50` (`#f6f5f2`), `--k-ivory-100` (`#f3f2ee`), `--k-ivory-150` (`#f0efeb`), `--k-ivory-200` (`#eae8e1`), `--k-silver-250` (`#e0dfda`), `--k-silver-300` (`#cfceca`), `--k-silver-400` (`#aaa9a4`), `--k-silver-500` (`#a6a5a1`), `--k-silver-600` (`#757470`), `--k-silver-700` (`#4c4b48`) |
| **Status Primitives & Semantics** | `--k-emerald-400` (`#4ade80`), `--k-emerald-500` (`#10b981`), `--k-amber-400` (`#d4a853`), `--k-rose-400` (`#d97373`); mapped to `--signal-active`, `--signal-warning`, `--signal-missed` |
| **Surfaces & Grounds** | `--bg-viewport`, `--bg-canvas`, `--bg-ambient-ground`, `--surface-obsidian`, `--surface-graphite`, `--surface-elevated`, `--surface-slab`, `--surface-inset` |
| **Text Hierarchy** | `--text-primary` (`--k-ivory-100`), `--text-secondary` (`--k-silver-300`), `--text-muted` (`--k-silver-400`), `--text-subtle` (`--k-silver-600`), `--text-inverse` (`--k-graphite-900`) |
| **Borders & Rims** | `--border-hairline` (`rgba(248, 246, 240, 0.09)`), `--border-hairline-strong` (`rgba(248, 246, 240, 0.22)`), `--focus-ring-color`, `--rim-default`, `--rim-subtle`, `--rim-bright` |
| **Typography & Tracking** | `--k-font-sans`, `--k-text-2xs`..`--k-text-4xl`, `--k-track-tight` (`-0.024em`), `--k-track-snug` (`-0.012em`), `--k-track-normal`, `--k-track-eyebrow` (`0.28em`), `--k-track-brand` (`0.58em`) |
| **Spacing & Radii** | `--k-space-1` (`4px`)..`--k-space-12` (`48px`), `--k-radius-sm` (`10px`), `--k-radius-md` (`15px`), `--k-radius-lg` (`18px`), `--k-radius-pill` (`9999px`), `--tile-radius`, `--tile-radius-lg`, `--tile-padding-sm/md/lg` |
| **Shadows & Elevation** | `--shadow-tile-back`, `--shadow-tile-front`, `--shadow-tile-float`, `--shadow-tile-workspace`, `--cta-solid-shadow` |
| **Z-Index Tiers** | `--k-z-ground` (`0`), `--k-z-bleed` (`12`), `--k-z-tile-back` (`15`), `--k-z-content` (`20`), `--k-z-nav` (`30`), `--k-z-tile-front` (`35`), `--k-z-tile-float` (`38`), `--k-z-strip` (`40`), `--k-z-overlay` (`50`) |
| **Motion & Layout** | `--k-dur-press` (`140ms`), `--k-dur-ui` (`200ms`), `--k-dur-panel` (`260ms`), `--k-dur-modal` (`320ms`), `--k-dur-arch` (`950ms`), `--k-ease-ui`, `--k-ease-arch`, `--k-ease-in-out`, `--k-ease-drawer`, `--stage-max-w` (`1440px`), `--stage-gutter-desktop` (`7.48%`), `--nav-mobile-h` (`64px`), `--nav-desktop-h` (`74px`), `--bottom-nav-h` (`68px`) |
| **Navbar & Strip Components** | `--nav-bg-left`, `--nav-bg-center`, `--nav-bg-right`, `--nav-seam-divider`, `--nav-bottom-ridge`, `--tile-grain-opacity`, `--tile-brushed-opacity`, `--cta-solid-bg*`, `--cta-ghost-*`, `--strip-top-ridge`, `--strip-divider` |

### Signature UI Patterns
1. **`KineticTile` Material Isolation (`src/components/kinetic/KineticTile.tsx`)**: Separates decorative anodized skin (`specularBloom`, `diagonalFacet`, `.kinetic-brushed`, `.kinetic-grain`, `.kinetic-rim::after`) inside an `aria-hidden` clipped container from interactive foreground children, preventing text distortion or clipping during motion.
2. **Specular `1px` Masked Rims (`.kinetic-rim::after` & `.home-rim::after`)**: Uses `padding: 1px` with CSS `mask-composite: exclude` (`xor`) and directional `135deg` white-to-transparent gradients so rims illuminate top-left corners smoothly without hard box strokes.
3. **Top-Lit Double-Bezel & Smoked-Glass Hardware Pills (`landing.css`, `src/index.css`)**:
   - Showcase (`landing.css`): `.home-cta-bezel-primary` (machined dark groove `rgba(6,6,8,0.92)`, `::before` top-lit directional border mask `0.34 -> 0.08`, matte-pearl inner pill `#ffffff -> #dfdfe3` with `#0B0B0D` ink) and `.home-cta-bezel-secondary` (matching smoked-glass double-bezel `0.20 -> 0.05`).
   - Workspace (`src/index.css`): Shared `.kinetic-cta-bezel` / `.kinetic-cta-bezel-inner` (used on `Begin workout`, `Resume workout`, `Finish Workout`, `Save & Finish Workout`, `View Dashboard`), `.kinetic-pill-smoked` (secondary controls such as `Prepare`, `+ Add`, template chips, `Pause`, `Discard`), and `.kinetic-icon-circle`.
4. **Full-Width Knife-Edge Slanted Left Rail (`CalendarPage.tsx`)**: On desktop (`xl+`), `.calendar-section-rail` extends to the viewport bottom (`xl:-mb-[74px]`) and uses a `ResizeObserver`-driven SVG `<clipPath>` (`railPaths.clipD`: flush left edge, `rTop = 14` top-right radius, vertical right run, `rTurn = 18` curved bend, zero horizontal bottom edge sweeping cleanly along `slantDrop = min(round(w * 0.62), max(48, floor(h * 0.35)))` straight to bottom-left tip `(0, h)`). A synchronized `0.5px` inset overlay SVG `<path>` (`railPaths.borderD`) traces top, top-right curve, right edge, bend, and diagonal blade, while `.calendar-section-link-active` applies a left-lit frosted metallic wash (`0.18 -> 0.09 -> 0.02` left-to-right), `1px` top/bottom fading hairlines, and a `3px × 36px` glowing right-edge white indicator bar.
5. **Telemetry Card Architecture (`MotionTelemetryCard.tsx`, `TelemetryPerspectiveGrid.tsx`, `KineticLoadCard.tsx`)**:
   - `MotionTelemetryCard`: Dual-layer Cartesian SVG grid aligned to `0.0s..4.8s`, 8 phase-shifted harmonic ribbon paths (`HARMONIC_LAYERS`), 3 Gaussian-peaked smooth wave profiles interpolated on tab change (`velocity`/`force`/`power`), 3 detached tangent micro-arcs ending in white dots, 3 concentric target callout nodes pinned via live DOM refs, and a continuous looping progress scrubber (`8.4s` cycle).
   - `TelemetryPerspectiveGrid`: Two-layer perspective floor grid (`14` rows compressed via `t^2.2`, crisp foreground mask + `1.65px` Gaussian-blurred horizon mask), nested elliptical focal light at `(52, 188)`, and luminous trajectory cubic Bezier arc.
   - `KineticLoadCard`: Parent wrapper applies `skewX(-20.6deg) rotate(1.1deg)`; inner container applies exact inverse `rotate(-1.1deg) skewX(20.6deg)` so typography, sparkline SVG, and animated `2px` progress bar render cleanly upright.
6. **Shared Workspace Ambient Wave Backdrop (`KineticFrame.tsx`, `AppShell.tsx`)**: `AppShell` passes `ambientWave = true` by default to `KineticFrame`, rendering `/calendar-reference/kinetic-wave-background.png` (`opacity-[0.62]`), a sweeping SVG silver wave arc, top/bottom vertical scrims, and a soft radial vignette behind all authenticated `/app/*` stages inside `--k-z-ground` (`pointer-events: none`).

### Motion & Animation System (`src/tokens/motion.ts`)
- Curves: `EASE_ARCH = [0.16, 1, 0.3, 1]`, `EASE_UI = [0.23, 1, 0.32, 1]`, `EASE_IN_OUT = [0.77, 0, 0.175, 1]`, `EASE_DRAWER = [0.32, 0.72, 0, 1]`.
- Durations: `press: 0.14`, `ui: 0.2`, `panel: 0.26`, `modal: 0.32`, `arch: 0.95`; `SPRING_SPATIAL = { type: 'spring', stiffness: 280, damping: 32, mass: 0.9 }`.
- Variants: `WORKSPACE_STAGE_VARIANTS` (6px rise) and `TILE_ENTER_VARIANTS` (custom staggered `index * 0.03` capped at `0.12s`).
- `requestAnimationFrame` & Performance Discipline: `MotionTelemetryCard` mutates SVG `d` / `cx` / `cy` attributes and node `style.left` / `style.top` directly via React refs inside a single `rafId` loop (zero per-frame React re-renders; halts cleanly when `prefersReducedMotion` is true). `ActiveSessionContext` isolates `setInterval` ticks into leaf hooks (`useSessionElapsedSeconds`, `useRestRemainingSeconds`).

### Responsive Strategy
- Desktop primary shell (`md:` >= `768px`, `lg:` >= `1024px`, `xl:` >= `1280px`) uses a 3-compartment top navbar (`grid-cols-[28.47%_43.36%_28.17%]`), 12-column grids, desktop-only perimeter slabs (`left-bleed` / `right-tilt`), and bottom `FeatureStrip`.
- Tablet/mobile (`< 768px` / `< 1280px` for Calendar rail): Top navbar collapses left+right compartments; Workspace mounts a fixed 5-slot one-handed bottom nav bar (`68px` + `env(safe-area-inset-bottom)`) with a `"More"` bottom sheet (`Anatomy`, `Active Session`, `Reports & Export`, `Profile & Settings`, Showcase link). Calendar rail transforms into a horizontal scrollable pill strip below `1280px`.

---

## 6. Exhaustive File-by-File Technical Inventory

### Root Config, Entry, Scripts & Assets
- **Path:** `package.json` | **Role:** NPM manifest & script definitions | **Symbols:** `kinetic-homepage` (`1.0.0`), scripts `dev`, `build`, `preview`, `test` | **Dependencies:** React 18, Framer Motion, Lucide React, Vite, Tailwind, TypeScript.
- **Path:** `index.html` | **Role:** Root document shell loading Urbanist font (`300;400;500;600`) and mounting `#root` -> `/src/main.tsx`.
- **Path:** `tsconfig.json` | **Role:** Strict ES2020/ESNext compiler config indexing `src` and `tests` with `noEmit: true`.
- **Path:** `vite.config.ts` | **Role:** Vite configuration exporting `defineConfig({ plugins: [react()] })`.
- **Path:** `tailwind.config.js` | **Role:** Tailwind content paths + `kinetic.*` semantic color palette and `tile`/`tile-lg` radii.
- **Path:** `postcss.config.js` | **Role:** PostCSS plugins `tailwindcss` and `autoprefixer`.
- **Path:** `scripts/run-domain-tests.cjs` | **Role:** Test runner bundling all 5 TS suites via `esbuild.buildSync` in memory (`format: 'cjs'`) and executing them in Node (`TOTAL PASSED: 24 test cases.`).
- **Path:** `PROJECT_CONTEXT.md` | **Role:** Master architectural context and single source of truth generated from repository source files.
- **Path:** `src/main.tsx` | **Role:** Boots `ReactDOM.createRoot(#root)` with `<App />` and `./index.css`.
- **Path:** `src/App.tsx` | **Role:** Root composition | **Exports:** `App` (named & default) | **Mechanics:** Renders `MotionConfig`, `KineticProviders`, `AuthModalProvider`, `RouterProvider`, `RouteView`, `AuthenticationModal`; switches `/` vs `AppShell`-wrapped routes.
- **Path:** `tree.txt` | **Role:** Historical Windows `tree` output snapshot.
- **Path:** `a_clean_abstract_graphic_design_on_a_transparent_b.png`, `Building Digital Products with Design Systems and Agents- A Guide for Terrified Designers - Codrops.mp4`, `ChatGPT Image Dec 15, 2026, 03_25_24 PM.webp`, `Luminous Silver Flowing Wave.png`, `Luminous Silver Wave Contours.png`, `Silver Wave background.png` | **Role:** Root visual design reference images/videos used during UI exploration.
- **Path:** `public/anatomy/README.md` | **Role:** Documents the anatomy plates and shared `viewBox` SVG overlay alignment rule.
- **Path:** `public/anatomy/body-front.png`, `public/anatomy/body-back.png`, `public/anatomy/torso-front.png`, `public/anatomy/torso-back.png`, `public/anatomy/lower-front.png`, `public/anatomy/lower-back-legs.png` | **Role:** Six transparent monochrome silhouette PNGs loaded by `anatomyAssets.ts` and `MonochromeAnatomyDiagram.tsx`.
- **Path:** `public/anatomy/reference/anatomy-board-1.png`, `public/anatomy/reference/anatomy-board-2.png`, `public/anatomy/reference/anatomy-page-height-issue.png` | **Role:** Source reference boards and layout issue capture for the Anatomy Explorer.
- **Path:** `public/calendar/README.md`, `public/calendar/reference/training-calendar-dashboard-reference.png` | **Role:** Visual reference documentation and target dashboard layout for `CalendarPage.tsx`.
- **Path:** `public/calendar-reference/calendar-current-antigravity.png`, `public/calendar-reference/calendar-current-revision.png`, `public/calendar-reference/calendar-dashboard-reference.png`, `public/calendar-reference/calendar-reference-latest.png`, `public/calendar-reference/kinetic-wave-background.png` | **Role:** Iterative Training Calendar design captures and ambient wave background reference.
- **Path:** `.agent/skills/frontend-design.md`, `.agent/workflows/adapt.md`, `.agent/workflows/animate.md`, `.agent/workflows/audit.md`, `.agent/workflows/bolder.md`, `.agent/workflows/clarify.md`, `.agent/workflows/colorize.md`, `.agent/workflows/critique.md`, `.agent/workflows/delight.md`, `.agent/workflows/extract.md`, `.agent/workflows/harden.md`, `.agent/workflows/normalize.md`, `.agent/workflows/onboard.md`, `.agent/workflows/optimize.md`, `.agent/workflows/polish.md`, `.agent/workflows/quieter.md`, `.agent/workflows/simplify.md`, `.agent/workflows/teach-impeccable.md` | **Role:** AI frontend skill & workflow instruction markdown files (1 skill + 17 workflows).
- **Path:** `.impeccable/hook.cache.json`, `.impeccable/shots/.gitignore`, `.impeccable/shots/1440x900.png`, `.impeccable/shots/390x844.png`, `.impeccable/baseline/1440x1000.png`, `.impeccable/baseline/390x844.png`, `.impeccable/final/1440x1000.png`, `.impeccable/final/390x844.png`, `.impeccable/apexfit-responsive/360x800.png`, `.impeccable/apexfit-responsive/390x844.png`, `.impeccable/apexfit-responsive/430x932.png`, `.impeccable/apexfit-responsive/768x1024.png`, `.impeccable/apexfit-responsive/1024x768.png`, `.impeccable/apexfit-responsive/1440x900.png`, `.impeccable/apexfit-responsive/1920x1080.png`, `.impeccable/apexfit-responsive-final/360x800.png`, `.impeccable/apexfit-responsive-final/390x844.png`, `.impeccable/apexfit-responsive-final/430x932.png`, `.impeccable/apexfit-responsive-final/768x1024.png`, `.impeccable/apexfit-responsive-final/1024x768.png`, `.impeccable/apexfit-responsive-final/1440x900.png`, `.impeccable/apexfit-responsive-final/1920x1080.png` | **Role:** Impeccable audit cache and multi-breakpoint visual regression PNG screenshots.

### Styles & Tokens (`src/index.css`, `src/tokens/*`)
- **Path:** `src/index.css` | **Role:** Global stylesheet importing `primitives.css`, `semantic.css`, `components.css`, Tailwind directives, `5px` monochrome dark scrollbars (`.kinetic-scroll`), SVG grain/brushed/rim textures, `.kinetic-cta-bezel`, `.kinetic-pill-smoked`, `.kinetic-icon-circle`, CTA/tile hover transitions, `@media (prefers-reduced-motion: reduce)`, and `@media print` report rules.
- **Path:** `src/tokens/primitives.css` | **Role:** Layer 1 raw CSS custom properties (`--k-*`).
- **Path:** `src/tokens/semantic.css` | **Role:** Layer 2 semantic material/layout CSS variables (`--bg-*`, `--surface-*`, `--rim-*`, `--shadow-*`, `--text-*`, `--signal-*`, `--stage-*`, `--nav-*`).
- **Path:** `src/tokens/components.css` | **Role:** Layer 3 navbar, tile, CTA, and feature strip tokens.
- **Path:** `src/tokens/motion.ts` | **Role:** Framer Motion curves/variants | **Exports:** `EASE_ARCH`, `EASE_UI`, `EASE_IN_OUT`, `EASE_DRAWER`, `DURATIONS`, `SPRING_SPATIAL`, `WORKSPACE_STAGE_VARIANTS`, `TILE_ENTER_VARIANTS`.
- **Path:** `src/tokens/routes.ts` | **Role:** Route metadata & nav registries | **Exports:** `KineticRoutePath`, `RouteMeta`, `KINETIC_ROUTES`, `NavItemConfig`, `WORKSPACE_PRIMARY_NAV`, `WORKSPACE_UTILITY_NAV`.

### Utilities & Router (`src/utils/*`, `src/router/*`)
- **Path:** `src/utils/audioCue.ts` | **Role:** Zero-asset Web Audio API completion chime (`784 Hz` + `1046.5 Hz` sine tones) with silent headless/browser fallback | **Exports:** `playCompletionCue()`.
- **Path:** `src/utils/cn.ts` | **Role:** Joins truthy CSS class strings | **Exports:** `cn(...inputs)`.
- **Path:** `src/utils/formatters.ts` | **Role:** Formatting & safe local date-key arithmetic | **Exports:** `formatSecondsToTime`, `formatDurationHuman`, `toLocalDateKey`, `parseLocalDateKey`, `addDaysToDateKey`, `diffDateKeysDays`, `getTodayDateString`, `formatDate`, `formatNumber`, `formatWeight`, `formatPace`.
- **Path:** `src/utils/localAuthDigest.ts` | **Role:** Prototype non-plaintext credential hashing (`k1_<16 hex chars>`) | **Exports:** `deriveLocalCredentialDigest(email, password)`.
- **Path:** `src/router/KineticRouter.tsx` | **Role:** History-API SPA router | **Exports:** `RouterProvider`, `useKineticRouter`, `KineticLink` | **Internal:** `normalizePath`, listens to `popstate`, wraps `pushState`/`replaceState`, resets scroll to `top: 0`.

### Domain Layer (`src/domain/*`)
- **Path:** `src/domain/index.ts` | **Role:** Barrel re-export of models, calculations, validators, and all 11 engines.
- **Path:** `src/domain/models/workout.ts` | **Role:** Authoritative TypeScript types for workouts, exercises (`popularityRank?: 1 | 2 | 3`, `aliases?: string[]`), sets, telemetry, anatomy, PRs, templates, programs, schedules, calendar records, body metrics, activities, settings, and auth sessions.
- **Path:** `src/domain/models/storage.ts` | **Role:** Storage snapshot & diagnostic contracts | **Exports:** `KINETIC_SCHEMA_VERSION` (`2`), `KineticPersistedSnapshot`, `StorageDiagnostic`, `ImportValidationResult`.
- **Path:** `src/domain/calculations/unitsAndMetrics.ts` | **Role:** Pure unit/volume/1RM math | **Exports:** `convertWeight`, `roundTo`, `calculateEstimated1RM`, `calculateSetVolume`, `calculateNormalizedWorkoutVolume`, `getSetStimulusMultiplier`.
- **Path:** `src/domain/validators/domainValidators.ts` | **Role:** Input & backup payload sanitization | **Exports:** `isValidDateKey`, `sanitizeWorkoutSet`, `sanitizeWorkoutExercise`, `validateWorkout`, `deduplicateById`, `validateImportedPayload`.
- **Path:** `src/domain/engines/workoutEngine.ts` | **Role:** Active session state machine | **Exports:** `CreateSessionInput`, `buildWorkoutExerciseFromCatalog`, `computeWorkoutTotals`, `computeElapsedSeconds`, `computeRestRemainingSeconds`, `createWorkoutSession`, `addExerciseToSession`, `removeExerciseFromSession`, `reorderExercisesInSession`, `substituteExerciseInSession`, `addSetToExercise`, `updateSetInExercise`, `toggleSetCompletion`, `removeSetFromExercise`, `updateExerciseNotesInSession`, `pauseWorkoutSession`, `resumeWorkoutSession`, `completeWorkoutSession`, `cancelWorkoutSession`, `recoverInterruptedSession`.
- **Path:** `src/domain/engines/workoutPrepEngine.ts` | **Role:** Pre-session plan staging | **Exports:** `PreparedWorkoutPlan`, `createPreparedPlanFromTemplate`, `createBlankPreparedPlan`, `addExerciseToPreparedPlan`, `removeExerciseFromPreparedPlan`, `reorderPreparedPlanExercises`, `substitutePreparedPlanExercise`, `updatePreparedPlanExerciseItem`, `estimatePlanDurationMinutes`, `convertPreparedPlanToTemplate`, `computePreparedPlanAnatomy`, `getPreparedMuscleFocusSummary`.
- **Path:** `src/domain/engines/exerciseEngine.ts` | **Role:** Catalog search/CRUD/history supporting `'Arms'` grouped filtering (`Biceps | Triceps`), alias/prefix relevance scoring (`getSearchRelevance`), and `'popular'` default sort (`popularityRank` `1..3`) | **Exports:** `ExerciseQueryFilter`, `ExerciseSortBy`, `CreateCustomExerciseInput`, `ExerciseHistoryEntry`, `searchAndFilterExercises`, `createCustomExerciseRecord`, `updateExerciseInCatalog`, `deleteCustomExerciseFromCatalog`, `getSubstitutionsForExercise`, `getExerciseHistory`.
- **Path:** `src/domain/engines/anatomyEngine.ts` | **Role:** 16-muscle mapping (`EXERCISE_ANATOMY_MAP` covering all 78 canonical exercises), recovery readiness & unified `calorieEngine` calories | **Exports:** `MuscleMetadata`, `ANATOMICAL_MUSCLES`, `resolveExerciseAnatomy`, `calculateWorkoutAnatomy`, `calculatePeriodAnatomy`.
- **Path:** `src/domain/engines/calorieEngine.ts` | **Role:** Pure deterministic biometric BMR & multi-mode (`weight_reps`, `reps`, `duration`, `duration_reps`, `distance_duration`) per-rep/set/exercise/workout calorie engine | **Exports:** `AthleteBiometrics`, `ExerciseEnergyCategory`, `ExerciseEnergyProfile`, `SetCalorieBreakdown`, `ExerciseCalorieBreakdown`, `WorkoutCalorieBreakdown`, `resolveAthleteBiometrics`, `estimateAthleteBMR`, `resolveExerciseEnergyProfile`, `calculateSetCalories`, `calculateExerciseCalories`, `calculateWorkoutCalories`.
- **Path:** `src/domain/engines/prEngine.ts` | **Role:** PR calculation & workout PR badges | **Exports:** `PRDetectionResult`, `calculateAllPRs`, `detectNewRecordsForWorkout`.
- **Path:** `src/domain/engines/overloadEngine.ts` | **Role:** Progressive overload advisor | **Exports:** `OverloadDimension`, `ExerciseLastPerformance`, `OverloadSuggestion`, `getLastExercisePerformances`, `getOverloadSuggestion`.
- **Path:** `src/domain/engines/calendarEngine.ts` | **Role:** Calendar day resolution & adherence stats | **Exports:** `ResolvedDayStatus`, `CalendarGridCell`, `getDayOfWeekFromDateKey`, `isPastDateKey`, `resolveCalendarDayStatus`, `buildCalendarMonthGrid`, `calculateTrainingStreaks`, `calculateCalendarStatistics`, `reschedulePlannedWorkout`.
- **Path:** `src/domain/engines/programEngine.ts` | **Role:** Program split activation & adherence | **Exports:** `ProgramAdherenceSummary`, `activateTrainingProgram`, `updateProgramSplitDay`, `substituteExerciseInTemplate`, `calculateProgramAdherence`.
- **Path:** `src/domain/engines/analyticsEngine.ts` | **Role:** Time-series, muscle distribution, weekly adherence & dashboard aggregation | **Exports:** `DailyVolumePoint`, `ExerciseProgressionPoint`, `PeriodComparison`, `DashboardSnapshot`, `WeeklyAdherenceMetrics`, `getWeeklyVolumeSeries`, `getMuscleGroupVolumeDistribution`, `getExerciseProgressionSeries`, `compareWorkoutPeriods`, `getWeeklyAdherence`, `buildDashboardSnapshot`.
- **Path:** `src/domain/engines/reportEngine.ts` | **Role:** Aggregated report payload builder integrating biometric `calorieEngine` session & exercise breakdowns | **Exports:** `PerformanceReportPayload`, `buildPerformanceReportPayload`.

### Services & Seed Data (`src/services/*`, `src/data/*`)
- **Path:** `src/services/index.ts` | **Role:** Re-exports storage adapters, `kineticStorage`, and activity providers.
- **Path:** `src/services/workoutPreparationIntent.ts` | **Role:** Module-scoped handoff queue between Exercise Library & Training Room | **Exports:** `queuePreparedExercise(exerciseId, scope)`, `consumePreparedExercise(scope)`.
- **Path:** `src/services/storage/storageAdapter.ts` | **Role:** Abstract key-value storage adapters | **Exports:** `KeyValueStorageAdapter`, `BrowserLocalStorageAdapter`, `InMemoryStorageAdapter`.
- **Path:** `src/services/storage/kineticStorage.ts` | **Role:** Persisted snapshot & migration manager | **Exports:** `SessionStorageScope`, `KINETIC_STORAGE_KEYS`, `LEGACY_APEXFIT_KEYS`, `DEFAULT_USER_SETTINGS`, `createDefaultAuthSession`, `KineticStorageService`, `kineticStorage`.
- **Path:** `src/services/activity/activityProvider.ts` | **Role:** Web & future native activity telemetry abstraction | **Exports:** `ActivityDataProvider`, `summarizeRecordedWorkoutTime`, `WebActivityProvider`, `AndroidHealthConnectProvider`, `haversineDistanceMeters`, `activityDataProvider`.
- **Path:** `src/data/defaultExercises.ts` | **Role:** Canonical 78-exercise movement dataset with `popularityRank` tiers (`1|2|3`) and search `aliases`, preserving all legacy IDs (`jumping-jacks`, `squats`, `bench-press`, etc.) | **Exports:** `DEFAULT_EXERCISES`.
- **Path:** `src/data/defaultPrograms.ts` | **Role:** Built-in training programs | **Exports:** `DEFAULT_PROGRAMS` (`program-full-body-foundation`, `program-upper-lower-4d`).
- **Path:** `src/data/defaultTemplates.ts` | **Role:** Built-in workout split templates & default 7-day weekly split | **Exports:** `DEFAULT_TEMPLATES`, `DEFAULT_WEEKLY_SCHEDULE`.
- **Path:** `src/data/guestDemoData.ts` | **Role:** Generates isolated Maya Lin guest snapshot anchored to `referenceToday` | **Exports:** `buildGuestDemoSnapshot`.

### Store Layer (`src/store/*`)
- **Path:** `src/store/index.ts` | **Role:** Re-exports all store and active-session hooks/providers.
- **Path:** `src/store/KineticProviders.tsx` | **Role:** Provider wrapper | **Exports:** `KineticProviders` (`KineticStoreProvider` -> `ActiveSessionProvider`).
- **Path:** `src/store/KineticStoreContext.tsx` | **Role:** Central persisted app state & actions | **Exports:** `KineticStoreState`, `KineticStoreContextValue`, `KineticStoreProvider`, `useKineticStore`, `useDashboardMetrics`, `useWeeklyAdherenceMetrics`, `useCalendarStatistics`, `useMuscleReadiness`.
- **Path:** `src/store/ActiveSessionContext.tsx` | **Role:** Live session wrapper + isolated leaf timer hooks | **Exports:** `ActiveSessionContextValue`, `ActiveSessionProvider`, `useActiveSession`, `useSessionElapsedSeconds`, `useRestRemainingSeconds`.

### Shared & Kinetic Components (`src/components/*`)
- **Path:** `src/components/FeatureIcons.tsx` | **Role:** Minimalist SVG stroke icons | **Exports:** `PulseWaveIcon`, `StackedLayersIcon`, `AscendingBarsIcon`, `InfinityLoopIcon`, `ArrowUpRightThin`.
- **Path:** `src/components/auth/AuthModalContext.tsx` | **Role:** Controls authentication modal visibility & entry intent | **Exports:** `AuthModalIntent`, `AuthModalProvider`, `useAuthModal`.
- **Path:** `src/components/anatomy/anatomyAssets.ts` | **Role:** Dimensioned configs & calibrated SVG muscle paths for all 6 PNG plates + framing helpers | **Exports:** `AnatomyAssetVariant`, `AnatomyAssetConfig`, `ANATOMY_ASSETS`, `getDualSideInfo`, `getPreferredViewForMapping`, `buildActivationMapFromMapping`, `getDetailVariantForMuscles`.
- **Path:** `src/components/anatomy/MonochromeAnatomyDiagram.tsx` | **Role:** Synchronized PNG+SVG anatomy overlay renderer with interactive accessible muscle groups | **Exports:** `MonochromeAnatomyDiagramProps`, `MonochromeAnatomyDiagram`.
- **Path:** `src/components/kinetic/index.ts` | **Role:** Barrel export for Kinetic shell & tile primitives.
- **Path:** `src/components/kinetic/AppShell.tsx` | **Role:** Authenticated workspace layout shell with `ambientWave = true` default backdrop across all `/app/*` routes | **Exports:** `AppShellProps`, `AppShell`.
- **Path:** `src/components/kinetic/KineticFrame.tsx` | **Role:** Full-viewport ambient ground, optional ambient wave PNG + SVG silver arc (`ambientWave`), and left vertical seam | **Exports:** `KineticFrameProps`, `KineticFrame`.
- **Path:** `src/components/kinetic/KineticSlab.tsx` | **Role:** Perimeter architectural slabs (`left-bleed`, `right-tilt`) | **Exports:** `KineticSlabProps`, `KineticSlab`.
- **Path:** `src/components/kinetic/KineticTile.tsx` | **Role:** Glassmorphic container with 4 surface skins & anodized noise layers | **Exports:** `KineticTileSurface`, `KineticTileElevation`, `KineticTileRim`, `KineticTileSlotRole`, `KineticTileProps`, `KineticTile`.
- **Path:** `src/components/kinetic/KineticNavBar.tsx` | **Role:** 3-compartment top desktop workspace nav, glowing active underline, mobile bottom nav & overflow drawer | **Exports:** `KineticNavBarProps`, `KineticNavBar`.
- **Path:** `src/components/kinetic/SectionStage.tsx` | **Role:** Consistent route stage header + optional `compact` density prop + child slot | **Exports:** `SectionStageProps`, `SectionStage`.
- **Path:** `src/components/kinetic/FeatureStrip.tsx` | **Role:** 4-pillar bottom strip | **Exports:** `FeatureStripProps`, `FeatureStrip`.

### Pages (`src/pages/*`)
- **Path:** `src/pages/LandingPage.tsx` | **Role:** Legacy pre-telemetry landing component preserved on disk; **not mounted** in `App.tsx`.
- **Path:** `src/pages/home/landing.css` | **Role:** Showcase textures (`.source-home`), specular rims, and double-bezel button CSS.
- **Path:** `src/pages/home/LandingPage.tsx` | **Role:** Active `/` homepage with animated navbar, hero headline, top-lit double-bezel CTAs (`Start your journey`, `Get started`), mobile compact tile, and desktop 3-tile depth cluster (`TelemetryPerspectiveGrid` back tile, `MotionTelemetryCard` front tile, `KineticLoadCard` bottom-right skewed slab).
- **Path:** `src/pages/home/MotionTelemetryCard.tsx` | **Role:** 60fps SVG+CSS interactive telemetry card (`VELOCITY`/`FORCE`/`POWER`), harmonic ribbon weave, callouts & looping scrubber | **Exports:** `TelemetryMode`, `MotionTelemetryCardProps`, `MotionTelemetryCard`.
- **Path:** `src/pages/home/TelemetryPerspectiveGrid.tsx` | **Role:** 2-layer depth-blurred receding perspective floor grid, focal pinpoint & trajectory arc | **Exports:** `TelemetryPerspectiveGrid`.
- **Path:** `src/pages/home/KineticLoadCard.tsx` | **Role:** Counter-transformed tilted mini card displaying `KINETIC LOAD 84%`, monochrome sparkline & `2px` bar | **Exports:** `KineticLoadCard`.
- **Path:** `src/pages/auth/AuthenticationModal.tsx` | **Role:** Dialog orchestrator (`choice | email | google | onboarding`), escape key listener & dashboard navigation | **Exports:** `AuthenticationModal`.
- **Path:** `src/pages/auth/EmailAuthentication.tsx` | **Role:** Register/Login email form calling `loginWithLocalEmail` or advancing to onboarding | **Exports:** `EmailAuthenticationProps`, `EmailAuthentication`.
- **Path:** `src/pages/auth/GoogleAuthentication.tsx` | **Role:** Explicit local prototype Google Sign-In UI | **Exports:** `GoogleMarkIcon`, `GoogleAuthenticationProps`, `GoogleAuthentication`.
- **Path:** `src/pages/auth/GuestEntry.tsx` | **Role:** Isolated guest workspace entry tile | **Exports:** `GuestEntryProps`, `GuestEntry`.
- **Path:** `src/pages/onboarding/OnboardingFlow.tsx` | **Role:** 2-step calibration progress orchestrator | **Exports:** `OnboardingFlowProps`, `OnboardingFlow`.
- **Path:** `src/pages/onboarding/IdentityStep.tsx` | **Role:** Onboarding step 1 (name, email, password, confirm) | **Exports:** `IdentityStepData`, `IdentityStepProps`, `IdentityStep`.
- **Path:** `src/pages/onboarding/FitnessProfileStep.tsx` | **Role:** Onboarding step 2 (age, cm/ft height, kg/lb weight, experience, goal, weekly target, equipment) | **Exports:** `FitnessProfileStepProps`, `FitnessProfileStep`.
- **Path:** `src/pages/profile/ProfilePage.tsx` | **Role:** `/app/profile` page displaying `ProfileEditor`, session scope diagnostics/switching & weight history | **Exports:** `ProfilePage`.
- **Path:** `src/pages/profile/ProfileEditor.tsx` | **Role:** Validated profile editor syncing unit toggle (`kg`/`lb`) & weight changes | **Exports:** `ProfileEditorProps`, `ProfileEditor`.
- **Path:** `src/pages/dashboard/DashboardPage.tsx` | **Role:** `/app/dashboard` composing 5 dashboard tiles + guest sandbox banner | **Exports:** `DashboardPage`.
- **Path:** `src/pages/dashboard/TodaySessionTile.tsx` | **Role:** Today's workout/planned/rest/active summary & direct launch | **Exports:** `TodaySessionTileProps`, `TodaySessionTile`.
- **Path:** `src/pages/dashboard/WeeklyVolumeTile.tsx` | **Role:** 7-day interactive monochrome tonnage bars + period delta | **Exports:** `WeeklyVolumeTileProps`, `WeeklyVolumeTile`.
- **Path:** `src/pages/dashboard/AnatomyReadinessTile.tsx` | **Role:** Top 4 recently trained muscles with recency, sets & readiness bar | **Exports:** `AnatomyReadinessTileProps`, `AnatomyReadinessTile`.
- **Path:** `src/pages/dashboard/ConsistencyTile.tsx` | **Role:** Current streak, weekly target progress bar & adherence % | **Exports:** `ConsistencyTileProps`, `ConsistencyTile`.
- **Path:** `src/pages/dashboard/RecentActivityTile.tsx` | **Role:** Recent completed workouts strip + drill-down modal | **Exports:** `RecentActivityTileProps`, `RecentActivityTile`.
- **Path:** `src/pages/calendar/CalendarPage.tsx` | **Role:** `/app/calendar` flush-left full-height knife-edge SVG rail (`Calendar | Overview | Streaks | Plans | Settings`), Month/Week/List grid, selected-day luminous glass tile, Weekly Overview SVG ring & 4-col bottom KPI dock | **Exports:** `CalendarPage`.
- **Path:** `src/pages/calendar/SelectedDayPanel.tsx` | **Role:** Selected date detail card supporting Start Workout, Plan split, Mark Rest/Recovery/Missed + reasons, Reschedule & exercise accordion | **Exports:** `SelectedDayPanelProps`, `SelectedDayPanel`.
- **Path:** `src/pages/calendar/CalendarSecondarySections.tsx` | **Role:** Sub-pages inside Calendar rail (`CalendarOverviewSection`, `CalendarStreaksSection`, `CalendarPlansSection`, `CalendarSettingsSection`).
- **Path:** `src/pages/calendar/CalendarStatusBadge.tsx` | **Role:** Precedence helper with cancelled detection & monochrome dot/badge visual map | **Exports:** `DisplayDayStatus`, `resolveDisplayStatus`, `DAY_STATUS_META`, `DayStatusBadge`.
- **Path:** `src/pages/workout/TrainingRoomPage.tsx` | **Role:** `/app/workout` compact above-the-fold grid orchestrating prep state, portal overlays (`WorkoutPrepDrawer`, `ExercisePickerModal`) & exercise library handoff | **Exports:** `TrainingRoomPage`.
- **Path:** `src/pages/workout/ActiveWorkoutHandoffPage.tsx` | **Role:** `/app/workout/active` full live workout execution workspace orchestrating command bar, free-order queue, adaptive multi-mode set workbench, isolated timers, rest dock, muscle focus & completion PR summary | **Exports:** `ActiveWorkoutHandoffPage`.
- **Path:** `src/pages/workout/active/SessionCommandBar.tsx` | **Role:** Top live execution bar with isolated `ActiveElapsedClock` (`useSessionElapsedSeconds`), sets/tonnage/live `kcal` burn counters, `Pause`/`Resume`, `Discard`, and `Finish Workout ↗` | **Exports:** `SessionCommandBarProps`, `SessionCommandBar`.
- **Path:** `src/pages/workout/active/ExerciseQueueRail.tsx` | **Role:** Free-order queue rail with mobile quick-switcher pills and mid-session `+ Add`, `Swap`, reorder & remove controls | **Exports:** `ExerciseQueueRailProps`, `ExerciseQueueRail`.
- **Path:** `src/pages/workout/active/AdaptiveSetWorkbench.tsx` | **Role:** Multi-mode set logger (`weight_reps`, `reps` + optional weight, `duration`, `duration_reps`, `distance_duration` + `formatPace`), overload hints, prev-set ghosts, set-type cycling, RPE, auto-rest toggle & notes | **Exports:** `AdaptiveSetWorkbenchProps`, `AdaptiveSetWorkbench`.
- **Path:** `src/pages/workout/active/ActiveSetTimer.tsx` | **Role:** Isolated `performance.now()` Countdown/Stopwatch timer for timed & conditioning movements with quick presets, `±15s`, chime toggle & `Log & Complete` | **Exports:** `ActiveSetTimerProps`, `ActiveSetTimer`.
- **Path:** `src/pages/workout/active/RestTimerDock.tsx` | **Role:** Isolated bottom between-set recovery bar subscribed to `useRestRemainingSeconds()` with `-15s`, `+15s`, `Skip`, mute toggle & chime at `00:00` | **Exports:** `RestTimerDockProps`, `RestTimerDock`.
- **Path:** `src/pages/workout/active/SessionModals.tsx` | **Role:** Portal confirmation modals & finish summary showing net duration, completed sets, volume, per-exercise biometric calories & broken PRs | **Exports:** `DiscardConfirmModal`, `FinishConfirmModal`, `SessionSummaryViewProps`, `SessionSummaryView`.
- **Path:** `src/pages/workout/TodaySessionPrepTile.tsx` | **Role:** Compact elevated hero anchor showing split, metrics, queued sets/muscles strip, "Prepare" (`.kinetic-pill-smoked`) & machined `.kinetic-cta-bezel` "Begin/Resume workout" CTA | **Exports:** `TodaySessionPrepTileProps`, `TodaySessionPrepTile`.
- **Path:** `src/pages/workout/TrainingVolumePanelTile.tsx` | **Role:** Compact interactive 7-day bar chart (`58px`/`68px` bars with hairline guides) | **Exports:** `TrainingVolumePanelTileProps`, `TrainingVolumePanelTile`.
- **Path:** `src/pages/workout/MuscleFocusTile.tsx` | **Role:** Compact live prepared-plan or selected-exercise front/back anatomy preview (`h-[112px] xl:h-[126px]`) | **Exports:** `FocusedExerciseRef`, `MuscleFocusTileProps`, `MuscleFocusTile`.
- **Path:** `src/pages/workout/ExerciseSequenceTile.tsx` | **Role:** Compact 3-item preview queue with click-to-focus & quick add | **Exports:** `ExerciseSequenceTileProps`, `ExerciseSequenceTile`.
- **Path:** `src/pages/workout/RecentSessionTile.tsx` | **Role:** Compact latest completed session metric card | **Exports:** `RecentSessionTileProps`, `RecentSessionTile`.
- **Path:** `src/pages/workout/WorkoutPrepDrawer.tsx` | **Role:** Centered `createPortal` studio dialog (`max-w-2xl max-h-[86vh]`) for switching templates, renaming, editing sets/reps/weight/rest, previewing focused muscle anatomy, reordering, substituting, or saving templates | **Exports:** `WorkoutPrepDrawerProps`, `WorkoutPrepDrawer`.
- **Path:** `src/pages/workout/ExercisePickerModal.tsx` | **Role:** `createPortal` catalog modal (`z-[calc(var(--k-z-overlay)+10)]`) with popularity-first sorting, `'Arms'` quick chip, substitution suggestions & custom exercise creation | **Exports:** `ExercisePickerModalProps`, `ExercisePickerModal`.
- **Path:** `src/pages/analytics/ProgressPage.tsx` | **Role:** `/app/analytics` Measured Progress page rendering timeframe pills, 4 KPIs, `TrajectoryAreaChart`, muscle volume/calorie share bars, overload next targets, filterable PR ledger & body weight quick-log sparkline | **Exports:** `ProgressPage`.
- **Path:** `src/pages/analytics/TrajectoryAreaChart.tsx` | **Role:** Interactive monochrome SVG spline/area trajectory chart with blurred glow, vertical area gradient & hover/focus readout strip | **Exports:** `TrajectoryPoint`, `TrajectoryAreaChartProps`, `TrajectoryAreaChart`.
- **Path:** `src/pages/reports/ReportsPage.tsx` | **Role:** `/app/reports` concise executive report preview, expandable session/exercise/set calorie audit (`S1: .. kcal`), CSV download, JSON backup/restore & `@media print` PDF trigger | **Exports:** `ReportsPage`.
- **Path:** `src/pages/reports/GymUtilitiesTile.tsx` | **Role:** Tabbed precision utilities tile (`1RM Zones`, `Plate Loader` visual barbell schematic, `Warm-up Ramp` protocol generator) | **Exports:** `GymUtilitiesTileProps`, `GymUtilitiesTile`.
- **Path:** `src/pages/workspace/AnatomyPage.tsx` | **Role:** `/app/exercises` interactive 16-muscle heatmap, Full/Detail framing, Front/Back toggle, 7/30/90d windows, readiness & logged exercises | **Exports:** `AnatomyPage`.
- **Path:** `src/pages/workspace/ExerciseLibraryPage.tsx` | **Role:** `/app/exercise-library` full searchable catalog (default `'popular'` sort), favorites (`localStorage`), custom movement creator, detail panel & prep queue handoff | **Exports:** `ExerciseLibraryPage`.
- **Path:** `src/pages/workspace/WorkspaceScaffold.tsx` | **Role:** Preserved Milestone-1 `WorkspaceRouteView` tile blueprints fallback | **Exports:** `WorkspaceRouteView`.

### Test Suite (`tests/*`)
- **Path:** `tests/assert.ts` | **Role:** Minimal Node assertion helpers (`AssertionError`, `ok`, `equal`, `deepEqual`).
- **Path:** `tests/domain.test.ts` | **Role:** 8 pure domain engine & math test suites (`runDomainTests`).
- **Path:** `tests/persistenceAndIntegration.test.ts` | **Role:** 5 storage/migration/quarantine/activity integration tests (`runPersistenceAndIntegrationTests`).
- **Path:** `tests/m3EntryDashboardProfile.test.ts` | **Role:** 4 isolation/digest/adherence/guest-seed tests (`runM3Tests`).
- **Path:** `tests/m4TrainingRoom.test.ts` | **Role:** 4 training-room prep, anatomy, crash-recovery handoff & catalog popularity/alias tests (`runM4Tests`).
- **Path:** `tests/m5CaloriesAnalyticsReports.test.ts` | **Role:** 3 M5 test suites verifying biometric sensitivity, all 5 `trackingMethod` calorie formulas, tenths additive integrity & `buildPerformanceReportPayload` breakdowns (`runM5Tests`).

---

## 7. Domain Models, Data Schemas & Business Logic

### Core Contracts (`src/domain/models/workout.ts`, `storage.ts`)
- **Snapshot (`KineticPersistedSnapshot`, `KINETIC_SCHEMA_VERSION = 2`)**: `schemaVersion`, `updatedAt`, `authSession`, `settings` (`UserSettings`), `exercises` (`Exercise[]`), `workouts` (`Workout[]`), `activeWorkout` (`ActiveWorkoutState | null`), `personalRecords` (`PersonalRecord[]`), `templates` (`WorkoutTemplate[]`), `programs` (`TrainingProgram[]`), `weeklySchedule` (`WeeklySchedule`), `plannedWorkouts` (`PlannedWorkout[]`), `dayRecords` (`CalendarDayRecord[]`), `bodyMetrics` (`BodyMetric[]`), `activities` (`ActivityRecord[]`).
- **Workout Hierarchy**: `Workout` (`status: 'in_progress' | 'completed' | 'cancelled'`, `unit: 'kg' | 'lb'`, `duration` net active sec) -> `WorkoutExercise[]` (`trackingMethod: 'reps' | 'weight_reps' | 'duration' | 'duration_reps' | 'distance_duration'`) -> `WorkoutSet[]` (`type: 'warmup' | 'working' | 'dropset' | 'failure'`, `weight`, `reps`, `duration`, `distance`, `rpe`, `completed`, `isPR`, `prBadges`).
- **16 Anatomical Muscles (`AnatomicalMuscle`)**:
  - **Front (8)**: `chest`, `front_delts`, `biceps`, `forearms`, `abs`, `obliques`, `quads`, `calves_front`
  - **Back (8)**: `traps`, `rear_delts`, `lats`, `triceps`, `lower_back`, `glutes`, `hamstrings`, `calves_back`
- **Calendar Day Statuses (`CalendarDayStatus`)**: `'completed' | 'rest' | 'recovery' | 'partial' | 'missed' | 'scheduled' | 'unplanned'` (+ UI-only `'cancelled'` resolved by `resolveDisplayStatus` when neither active workout nor active plan exists).

### Key Formulas & Business Rules

1. **Unit Conversion & Normalized Tonnage (`unitsAndMetrics.ts`)**:
   - Conversion factor: `1 kg = 2.20462262185 lb` (`KG_TO_LB`).
   - `calculateSetVolume(set, fromUnit, targetUnit)`: `0` unless `set.completed && weight > 0 && reps > 0`, otherwise `roundTo(convertWeight(weight, fromUnit, targetUnit, 2) * reps, 2)`.
   - `calculateNormalizedWorkoutVolume(workout, targetUnit)` sums completed set volumes into `targetUnit` so toggling `kg <-> lb` never corrupts historical tonnage.
   - Set stimulus multipliers (`getSetStimulusMultiplier`): `warmup: 0.35`, `working: 1.0`, `dropset: 1.15`, `failure: 1.2`.

2. **Estimated 1RM & Personal Records (`unitsAndMetrics.ts`, `prEngine.ts`)**:
   - `calculateEstimated1RM(weight, reps, formula)`: Guards strictly to `1 <= reps <= 12` (returns `null` above 12 reps to avoid non-physiological high-rep inflation). `reps === 1` returns `roundTo(weight, 1)`.
     - **Epley**: $w \cdot (1 + r / 30)$
     - **Brzycki**: $w \cdot \frac{36}{37 - r}$
   - `calculateAllPRs(workouts, targetUnit)`: Scans completed/non-cancelled workouts chronologically across 7 PR types (`weight`, `reps`, `total_reps`, `estimated_1rm`, `volume`, `duration`, `distance`). **Warmup sets (`type === 'warmup'`) are excluded** from `weight` and `estimated_1rm`.

3. **Progressive Overload Engine (`overloadEngine.ts`)**:
   - Safety deload/consolidation guard: if `last.averageRpe >= 9.5`, returns `trend: 'deload_advised'` advising repetition before adding load.
   - Weighted resistance (Double Progression): `reps >= 12` steps weight `+2.5 kg` (or `+5 lb`); two consecutive identical `(weight, reps)` sessions with `< 4` working sets adds `+1 set`; otherwise adds `+1 rep`.
   - Distance: `+5%` (`Math.round(maxDistance * 1.05)`). Timed holds: `+5s` if `< 60s` else `+10s`. Bodyweight reps: `+1 set` if `reps >= 25 && sets < 4`, else `+2 reps` (`>= 18`) or `+1 rep`.

4. **Muscular Activation, Biometric Calories & Readiness (`anatomyEngine.ts`, `calorieEngine.ts`)**:
   - Anatomy resolution fallback order: (1) explicit `Exercise.primaryMuscles` in catalog -> (2) `EXERCISE_ANATOMY_MAP` canonical ID -> (3) movement name keyword heuristics -> (4) `muscleGroup` fallback.
   - Activation scoring: Primary muscles accumulate `stimulusUnits * 1.0`, secondary muscles accumulate `stimulusUnits * 0.45`; normalized per workout to `0..100` relative to `maxScore`, classified as `high >= 60`, `medium >= 25`, `low < 25`.
   - Biometric BMR & Metabolic Scaling (`calorieEngine.ts`): Uses newest `bodyMetrics` snapshot (converted cleanly to `kg`) or `settings.weight` fallback `70 kg`, `heightCm` (`175 cm`), and `age` (`25 yrs`) in Mifflin-St Jeor $\text{BMR} = 10 w_{\text{kg}} + 6.25 h_{\text{cm}} - 5 \cdot \text{age} - 78$ with clamped multiplier $\text{bmrScale} = \text{clamp}(\text{BMR}/1650, 0.72, 1.45)$.
   - Energy Expenditure Granularity: Evaluates all 5 tracking modes (`weight_reps`, `reps`, `duration`, `duration_reps`, `distance_duration`) incorporating exercise MET + active time-under-tension / speed-pace / bodyweight load factor + mechanical work + set type (`warmup: 0.45`, `working: 1.0`, `dropset: 1.15`, `failure: 1.22`), `rpe` factor, and `epocFactor`; sums via integer tenths (`sumTenths`) so `sum(sets) === exercise.totalCalories` and `sum(exercises) === workout.totalCalories` without drift. Shared identically by `anatomyEngine.calculateWorkoutAnatomy`, `reportEngine.buildPerformanceReportPayload`, live `SessionCommandBar`, `SessionSummaryView`, `ProgressPage`, and `ReportsPage`.
   - Period readiness (`calculatePeriodAnatomy`): `daysSince === 0` -> `30` (`'fatigued'`); `daysSince === 1` -> `52` if `weeklySets >= 10` else `65` (`'recovering'`); `daysSince === 2` -> `85` (`'fresh'`); `>= 3` or never trained -> `100` (`'fresh'`).

5. **Calendar Status Precedence & Adherence (`calendarEngine.ts`, `analyticsEngine.ts`)**:
   - `resolveCalendarDayStatus` strict precedence:
     1. Explicit `CalendarDayRecord` (`rest` | `recovery` | `missed` | `partial`)
     2. Completed non-cancelled `Workout` -> `'completed'`
     3. Active `PlannedWorkout` (`status` not `'cancelled' | 'rescheduled'`) OR enabled `WeeklySchedule` day action (`'template' | 'custom_workout'`): if `dateStr < referenceToday` -> `'missed'`, else `'scheduled'` (never auto-missed/completed for today or future dates!)
     4. WeeklySchedule `'rest'` / `'recovery'` -> `'rest'` / `'recovery'`
     5. Default -> `'unplanned'`
   - `calculateCalendarStatistics` excludes `'rest'` and `'recovery'` days from the adherence (`consistency`) denominator.
   - `getWeeklyAdherence`: Evaluates Monday–Sunday week containing `referenceToday`; future `'scheduled'` days do NOT count as `'missed'`.

6. **Active Session Timing (`workoutEngine.ts`)**:
   - Timestamp-derived timers resilient to browser sleep/reload:
     $$\text{elapsed} = \max\left(0, \left\lfloor \frac{\text{nowMs} - \text{startMs}}{1000} - \text{totalPausedSec} \right\rfloor\right)$$
   - `recoverInterruptedSession` repairs malformed sets/exercises, preserves `pausedDuration` & `lastPauseTimestamp`, and clears expired rest timers.

7. **Telemetry Waveforms (`MotionTelemetryCard.tsx`)**:
   - Baseline plus 3 Gaussian lobes modulated by an envelope breathing harmonic:
     $$y(u, t) = \text{baseline} - \sum_{i=1}^{3} \pm a_i \exp\!\left(-\frac{(u - c_i)^2}{2 w_i^2}\right) + \text{tail}(u) + \sin(\pi u) \cdot \text{breath}(u, t)$$
   - Tab transitions (`velocity` -> `force` -> `power`) linearly interpolate (`lerpAlpha = 0.1`) all 10 `WaveParams` per animation frame while rendering 8 phase-shifted harmonic ribbon layers (`HARMONIC_LAYERS`) via `u + phaseOffset * sin(pi * u)` and twisting oscillations.

---

## 8. Testing, Scripts & Quality Invariants

### Test Execution & Suite Inventory (`npm test` -> `scripts/run-domain-tests.cjs`)
All 5 TypeScript test files execute cleanly without DOM or browser globals using `InMemoryStorageAdapter` and `tests/assert.ts`. Total: **24 test cases**:

| File | Cases | Invariants Protected |
| --- | --- | --- |
| `tests/domain.test.ts` | **8** | (1) `kg <-> lb` conversions & E1RM `1..12` rep cap; (2) Legacy exercise ID retention (`jumping-jacks`, `squats`, `normal-push-ups`, etc.), search/sub & builtin deletion protection; (3) Active session pause/resume timestamp math, set mutations, reorder, sub, expired rest clearing on crash recovery; (4) All 7 PR types + warmup exclusion from weight/E1RM; (5) Overload double-progression steps & `RPE >= 9.5` deload guard; (6) Deterministic single-workout activation & period fatigue recency; (7) Leap-year Feb 29 calendar grid, strict planned/missed/future boundary, audit-trailed reschedule, adherence stats & program adherence; (8) Unit-normalized analytics series, period comparison, dashboard snapshot & report payload |
| `tests/persistenceAndIntegration.test.ts` | **5** | (1) Fresh boot initializes `schemaVersion: 2` snapshot with >=30 exercises & >=2 programs; (2) Legacy `apexfit_*` keys auto-migrate into v2 with PR recomputation; (3) Malformed JSON in snapshot/active keys quarantines to `kinetic_corrupt_backup_*` without crash; (4) Isolated active session recovery & strict import payload validation rejecting invalid `workouts`; (5) `WebActivityProvider` reports `not-connected` cleanly without fabricating steps + Haversine distance accuracy |
| `tests/m3EntryDashboardProfile.test.ts` | **4** | (1) Guest sandbox (`Maya Lin`) mutates `kinetic_guest_snapshot_v2` without touching `kinetic_snapshot_v2`; (2) `deriveLocalCredentialDigest` starts with `k1_`, is case-insensitive on email & never exposes plaintext; (3) `getWeeklyAdherence` excludes future scheduled days from missed/completed counts; (4) `buildGuestDemoSnapshot` anchors recent sessions/planned workout relative to `referenceToday` |
| `tests/m4TrainingRoom.test.ts` | **4** | (1) `workoutPrepEngine` add/reorder/substitute/edit-targets/remove transitions; (2) `computePreparedPlanAnatomy` & `getPreparedMuscleFocusSummary` determinism; (3) Blank prepared plan -> template -> active workout creation -> interrupted reload recovery + guest active-workout isolation; (4) Expanded 78-exercise catalog ranks staples first by `popularityRank`, matches aliases (`rdl`, `ohp`), and groups `Biceps`/`Triceps` under `'Arms'` |
| `tests/m5CaloriesAnalyticsReports.test.ts` | **3** | (1) Biometric sensitivity to weight/height/age, `BodyMetric` overrides & `lb<->kg` parity; (2) All 5 `trackingMethod` calorie calculations, warmup/failure scaling & incomplete exclusion; (3) Exact integer-tenths additive totals & unified `anatomyEngine`/`reportEngine` breakdowns |

### Required Verification Commands
After any TypeScript, domain, store, router, or CSS modification, run:
```powershell
npm run build   # tsc (strict, noUnusedLocals, noUnusedParameters) && vite build
npm test        # node scripts/run-domain-tests.cjs (must print TOTAL PASSED: 24 test cases.)
```

---

## 9. AI Agent Guardrails & Modification Playbook

### Do's
- **Use Semantic CSS Tokens & `KineticTile`**: Compose new workspace cards with `<SectionStage>` and `<KineticTile>` referencing semantic tokens from `src/tokens/semantic.css` (`--surface-*`, `--rim-*`, `--text-*`, `--shadow-*`) rather than hardcoding hex values.
- **Route via `KineticRouter`**: Use `<KineticLink to="..." />` or `useKineticRouter().navigate()`, and register any new path in `KineticRoutePath` & `KINETIC_ROUTES` inside `src/tokens/routes.ts` plus `RouteView` in `src/App.tsx`.
- **Keep Domain Logic Pure**: Put math, calendar resolution, PR detection, and validation inside `src/domain/*` (zero DOM/React/localStorage imports) and expose computed views through `KineticStoreContext` hooks (`useMemo`).
- **Maintain Unit & Timezone Safety**: Always use `toLocalDateKey` / `parseLocalDateKey` / `addDaysToDateKey` (avoid `toISOString().slice(0, 10)` local-timezone drift) and normalize cross-unit tonnage with `convertWeight` / `calculateNormalizedWorkoutVolume`.
- **Honor Personal vs. Guest Isolation**: Pass `state.sessionMode` (`SessionStorageScope`) when persisting scope-specific data (e.g., favorites, prepared exercise handoffs).
- **Respect Accessibility & Reduced Motion**: Keep keyboard focus outlines (`:focus-visible`), `aria-current`, `aria-label` on icon buttons/muscles, and guard `requestAnimationFrame` loops with `useReducedMotion()`.
- **Verify Every Edit**: Always run `npm run build` and `npm test` after changes.

### Don'ts / Common Pitfalls
- **NEVER Break Monochrome Discipline**: Do not introduce saturated neon, blue, purple, cyan, or warm orange UI accents. Preserve obsidian, matte black, brushed silver, and pure/ivory white surfaces.
- **NEVER Alter Preserved Landing Showcase Geometry Unasked**: `src/pages/home/LandingPage.tsx`, `landing.css`, `MotionTelemetryCard.tsx`, `TelemetryPerspectiveGrid.tsx`, and `KineticLoadCard.tsx` share exact percentage coordinates, skew transforms (`skewX(-20.6deg) rotate(1.1deg)` + exact inverse counter-skew), double-bezel CSS masks, and 16:9 layering. Changing dimensions without updating sibling layers breaks overlaps and bottom strip seams.
- **DO NOT Edit the Wrong `LandingPage.tsx`**: `src/App.tsx` imports `./pages/home/LandingPage`, NOT `./pages/LandingPage` (legacy file).
- **DO NOT Add Watermark Glints to Sparklines**: Keep `KineticLoadCard` sparkline clean (the 4-point star from early reference imagery was intentionally removed).
- **DO NOT Break Anatomy Wrapper Geometry**: Inside `MonochromeAnatomyDiagram.tsx` and `anatomyAssets.ts`, `<img />` and `<svg>` must stay inside the same `aspectRatio` wrapper with `object-contain object-center` and matching intrinsic `viewBox`; otherwise calibrated muscle paths (`chest`, `abs`, `glutes`, etc.) drift off-body. Note also `lower-back-legs` excludes `glutes`—use `getDetailVariantForMuscles`.
- **DO NOT Break SVG Border / `clip-path` Pairing on Calendar Sidebar**: `.calendar-section-rail` clips standard CSS borders; any geometry edit to `railPaths.clipD` in `CalendarPage.tsx` must symmetrically update `railPaths.borderD`.
- **DO NOT Let Global Interval Clocks Re-Render Pages**: Never poll `Date.now()` or `performance.now()` inside `KineticStoreContext` or `AppShell`; always isolate ticks inside leaf components (`ActiveSetTimer`, `useSessionElapsedSeconds()`, `useRestRemainingSeconds()`).
- **DO NOT Render Studio Overlays Beneath Sticky Navigation**: Mount preparation/picker/confirmation modals via `createPortal(..., document.body)` at `z-[var(--k-z-overlay)]` (or higher for nested pickers such as `ExercisePickerModal`), with `Escape` guards when nested dialogs stack.
- **DO NOT Remove Legacy `exerciseId`s or `LEGACY_APEXFIT_KEYS`**: Removing canonical IDs from `defaultExercises.ts` or legacy migration keys from `kineticStorage.ts` will break existing workout history, anatomy resolution, and domain tests.
