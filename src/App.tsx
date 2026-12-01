import React, { useState, useEffect, useCallback } from 'react';
import { Navbar, NavTab } from './components/Navbar';
import { AtmosphericBackground } from './components/AtmosphericBackground';
import { OnboardingModal } from './components/OnboardingModal';
import { storageService } from './services/storageService';
import { prEngine } from './services/prEngine';
import {
  Workout,
  Exercise,
  PersonalRecord,
  UserSettings,
  WorkoutTemplate,
  WeeklySchedule,
  PlannedWorkout,
  CalendarDayRecord,
  BodyMetric,
} from './types/workout';

const DashboardPage = React.lazy(() => import('./pages/DashboardPage').then(module => ({ default: module.DashboardPage })));
import { ErrorBoundary } from './components/ErrorBoundary';

const ActiveWorkoutPage = React.lazy(() => import('./pages/ActiveWorkoutPage').then(module => ({ default: module.ActiveWorkoutPage })));
const TrainingCalendarPage = React.lazy(() => import('./pages/TrainingCalendarPage').then(module => ({ default: module.TrainingCalendarPage })));
const WeeklySchedulePage = React.lazy(() => import('./pages/WeeklySchedulePage').then(module => ({ default: module.WeeklySchedulePage })));
const BodyMetricsPage = React.lazy(() => import('./pages/BodyMetricsPage').then(module => ({ default: module.BodyMetricsPage })));
const ExerciseLibraryPage = React.lazy(() => import('./pages/ExerciseLibraryPage').then(module => ({ default: module.ExerciseLibraryPage })));
const WorkoutHistoryPage = React.lazy(() => import('./pages/WorkoutHistoryPage').then(module => ({ default: module.WorkoutHistoryPage })));
const AnalyticsPage = React.lazy(() => import('./pages/AnalyticsPage').then(module => ({ default: module.AnalyticsPage })));
const PersonalRecordsPage = React.lazy(() => import('./pages/PersonalRecordsPage').then(module => ({ default: module.PersonalRecordsPage })));
const PdfReportsPage = React.lazy(() => import('./pages/PdfReportsPage').then(module => ({ default: module.PdfReportsPage })));
const SettingsPage = React.lazy(() => import('./pages/SettingsPage').then(module => ({ default: module.SettingsPage })));
const DailyActivityPage = React.lazy(() => import('./pages/DailyActivityPage').then(module => ({ default: module.DailyActivityPage })));

export const App: React.FC = () => {
  const [currentTab, setCurrentTab] = useState<NavTab>('dashboard');
  const [workouts, setWorkouts] = useState<Workout[]>(() => storageService.getWorkouts());
  const [exercises, setExercises] = useState<Exercise[]>(() => storageService.getExercises());
  const [prs, setPrs] = useState<PersonalRecord[]>(() => {
    const existing = storageService.getPersonalRecords();
    if (existing.length > 0) return existing;
    return prEngine.calculateAllPRs(storageService.getWorkouts());
  });
  const [settings, setSettings] = useState<UserSettings>(() => storageService.getSettings());
  const [templates, setTemplates] = useState<WorkoutTemplate[]>(() => storageService.getTemplates());
  const [schedule, setSchedule] = useState<WeeklySchedule>(() => storageService.getWeeklySchedule());
  const [plannedWorkouts, setPlannedWorkouts] = useState<PlannedWorkout[]>(() => storageService.getPlannedWorkouts());
  const [dayRecords, setDayRecords] = useState<CalendarDayRecord[]>(() => storageService.getDayRecords());
  const [bodyMetrics, setBodyMetrics] = useState<BodyMetric[]>(() => storageService.getBodyMetrics());

  // Template preloading parameters when launching workout session
  const [workoutStartTemplateId, setWorkoutStartTemplateId] = useState<string | undefined>(undefined);
  const [workoutStartName, setWorkoutStartName] = useState<string | undefined>(undefined);

  // Active workout state tracking
  const [activeWorkout, setActiveWorkout] = useState(() => storageService.getActiveWorkout());

  // First-time mobile onboarding flow (Hevy-inspired frictionless calibration)
  const [isOnboardingOpen, setIsOnboardingOpen] = useState<boolean>(() => {
    const current = storageService.getSettings();
    return !current.hasCompletedOnboarding;
  });

  const handleCompleteOnboarding = (updatedSettings: UserSettings) => {
    storageService.saveSettings(updatedSettings);
    setSettings(updatedSettings);
    setIsOnboardingOpen(false);
  };

  const handleSkipOnboarding = () => {
    const updated: UserSettings = {
      ...settings,
      hasCompletedOnboarding: true,
    };
    storageService.saveSettings(updated);
    setSettings(updated);
    setIsOnboardingOpen(false);
  };

  const refreshAllData = useCallback(() => {
    const freshWorkouts = storageService.getWorkouts();
    setWorkouts(freshWorkouts);
    setExercises(storageService.getExercises());
    setPrs(prEngine.calculateAllPRs(freshWorkouts));
    setSettings(storageService.getSettings());
    setTemplates(storageService.getTemplates());
    setSchedule(storageService.getWeeklySchedule());
    setPlannedWorkouts(storageService.getPlannedWorkouts());
    setDayRecords(storageService.getDayRecords());
    setBodyMetrics(storageService.getBodyMetrics());
  }, []);

  // Sync state when local events fire
  useEffect(() => {
    const syncWorkouts = () => {
      const updated = storageService.getWorkouts();
      setWorkouts(updated);
      setPrs(prEngine.calculateAllPRs(updated));
    };
    const syncExercises = () => setExercises(storageService.getExercises());
    const syncSettings = () => setSettings(storageService.getSettings());
    const syncPRs = () => setPrs(storageService.getPersonalRecords());
    const syncTemplates = () => setTemplates(storageService.getTemplates());
    const syncSchedule = () => setSchedule(storageService.getWeeklySchedule());
    const syncPlanned = () => setPlannedWorkouts(storageService.getPlannedWorkouts());
    const syncDayRecords = () => setDayRecords(storageService.getDayRecords());
    const syncBodyMetrics = () => setBodyMetrics(storageService.getBodyMetrics());

    window.addEventListener('apexfit_workouts_updated', syncWorkouts);
    window.addEventListener('apexfit_exercises_updated', syncExercises);
    window.addEventListener('apexfit_settings_updated', syncSettings);
    window.addEventListener('apexfit_prs_updated', syncPRs);
    window.addEventListener('apexfit_templates_updated', syncTemplates);
    window.addEventListener('apexfit_schedule_updated', syncSchedule);
    window.addEventListener('apexfit_planned_updated', syncPlanned);
    window.addEventListener('apexfit_day_records_updated', syncDayRecords);
    window.addEventListener('apexfit_body_metrics_updated', syncBodyMetrics);

    return () => {
      window.removeEventListener('apexfit_workouts_updated', syncWorkouts);
      window.removeEventListener('apexfit_exercises_updated', syncExercises);
      window.removeEventListener('apexfit_settings_updated', syncSettings);
      window.removeEventListener('apexfit_prs_updated', syncPRs);
      window.removeEventListener('apexfit_templates_updated', syncTemplates);
      window.removeEventListener('apexfit_schedule_updated', syncSchedule);
      window.removeEventListener('apexfit_planned_updated', syncPlanned);
      window.removeEventListener('apexfit_day_records_updated', syncDayRecords);
      window.removeEventListener('apexfit_body_metrics_updated', syncBodyMetrics);
    };
  }, []);

  // Check active workout timer periodically for navigation badge (avoiding re-renders when on workout tab)
  useEffect(() => {
    if (currentTab === 'workout') return;

    const interval = setInterval(() => {
      const active = storageService.getActiveWorkout();
      setActiveWorkout(prev => {
        if (!active && !prev) return prev;
        if (!active || !prev) return active;
        if (active.workout?.duration === prev.workout?.duration && active.isPaused === prev.isPaused) {
          return prev;
        }
        return active;
      });
    }, 1000);
    return () => clearInterval(interval);
  }, [currentTab]);

  const handleStartWorkout = useCallback(() => {
    setWorkoutStartTemplateId(undefined);
    setWorkoutStartName(undefined);
    setCurrentTab('workout');
  }, []);

  const handleStartWorkoutWithTemplate = useCallback((templateId?: string, customName?: string) => {
    setWorkoutStartTemplateId(templateId);
    setWorkoutStartName(customName);
    setCurrentTab('workout');
  }, []);

  const handleFinishWorkout = (_savedWorkout: Workout) => {
    refreshAllData();
    setActiveWorkout(null);
    setWorkoutStartTemplateId(undefined);
    setWorkoutStartName(undefined);
    setCurrentTab('history');
  };

  const handleCancelWorkout = () => {
    setActiveWorkout(null);
    setWorkoutStartTemplateId(undefined);
    setWorkoutStartName(undefined);
    setCurrentTab('dashboard');
  };

  const handleDeleteWorkout = (id: string) => {
    storageService.deleteWorkout(id);
    refreshAllData();
  };

  const handleLoadDemoData = useCallback(() => {
    storageService.loadDemoData();
    refreshAllData();
  }, [refreshAllData]);

  const handleClearAllData = () => {
    storageService.clearAllWorkoutData();
    refreshAllData();
    setActiveWorkout(null);
  };

  return (
    <div className={`min-h-screen text-neutral-100 flex flex-col antialiased selection:bg-neutral-800 selection:text-white pb-[max(5rem,calc(4rem+env(safe-area-inset-bottom)))] md:pb-0 ${currentTab === 'dashboard' ? 'bg-black' : 'secondary-shell'}`}>
      {currentTab !== 'dashboard' && <AtmosphericBackground imageUrl="/apexfit-secondary-landscape.webp" variant="secondary" />}
      {/* Navigation Header & Mobile Dock */}
      <Navbar
        currentTab={currentTab}
        onSelectTab={setCurrentTab}
        hasActiveWorkout={!!activeWorkout}
        activeWorkoutSeconds={activeWorkout?.workout?.duration}
      />

      {/* Main Content Area */}
      <main className="page-content-layer flex-1 w-full">
        <div key={currentTab} className="page-transition">
          <React.Suspense fallback={<div className="mx-auto max-w-6xl px-4 py-10 text-sm text-neutral-400" role="status" aria-live="polite">Loading section…</div>}>
            {currentTab === 'dashboard' && (
              <DashboardPage
                workouts={workouts}
                prs={prs}
                settings={settings}
                bodyMetrics={bodyMetrics}
                plannedWorkouts={plannedWorkouts}
                dayRecords={dayRecords}
                schedule={schedule}
                onNavigate={setCurrentTab}
                onStartWorkout={handleStartWorkout}
                onStartWorkoutWithTemplate={handleStartWorkoutWithTemplate}
                onLoadDemoData={handleLoadDemoData}
                hasActiveWorkout={!!activeWorkout}
              />
            )}

            {currentTab === 'activity' && <DailyActivityPage workouts={workouts} />}

            {currentTab === 'workout' && (
              <ErrorBoundary onReset={() => setCurrentTab('dashboard')} fallbackTitle="Workout Session Restored">
                <ActiveWorkoutPage
                  settings={settings}
                  exercises={exercises}
                  allWorkouts={workouts}
                  templates={templates}
                  initialTemplateId={workoutStartTemplateId}
                  initialWorkoutName={workoutStartName}
                  onFinishWorkout={handleFinishWorkout}
                  onCancelWorkout={handleCancelWorkout}
                />
              </ErrorBoundary>
            )}

            {currentTab === 'calendar' && (
              <TrainingCalendarPage
                workouts={workouts}
                plannedWorkouts={plannedWorkouts}
                dayRecords={dayRecords}
                schedule={schedule}
                templates={templates}
                onStartWorkoutWithTemplate={handleStartWorkoutWithTemplate}
                onRefreshData={refreshAllData}
              />
            )}

            {currentTab === 'schedule' && (
              <WeeklySchedulePage
                schedule={schedule}
                templates={templates}
                exercises={exercises}
                onStartWorkoutWithTemplate={handleStartWorkoutWithTemplate}
                onRefreshData={refreshAllData}
              />
            )}

            {currentTab === 'metrics' && (
              <BodyMetricsPage
                metrics={bodyMetrics}
                settings={settings}
                onRefreshMetrics={refreshAllData}
              />
            )}

            {currentTab === 'exercises' && (
              <ExerciseLibraryPage
                exercises={exercises}
                allWorkouts={workouts}
                onRefreshExercises={() => setExercises(storageService.getExercises())}
              />
            )}

            {currentTab === 'history' && (
              <WorkoutHistoryPage
                workouts={workouts}
                settings={settings}
                onDeleteWorkout={handleDeleteWorkout}
                onStartWorkout={handleStartWorkout}
              />
            )}

            {currentTab === 'analytics' && (
              <AnalyticsPage
                workouts={workouts}
                exercises={exercises}
                settings={settings}
                plannedWorkouts={plannedWorkouts}
                dayRecords={dayRecords}
                schedule={schedule}
              />
            )}

            {currentTab === 'prs' && (
              <PersonalRecordsPage
                prs={prs}
                settings={settings}
              />
            )}

            {currentTab === 'reports' && (
              <PdfReportsPage
                workouts={workouts}
                exercises={exercises}
                prs={prs}
                settings={settings}
              />
            )}

            {currentTab === 'settings' && (
              <SettingsPage
                settings={settings}
                onUpdateSettings={setSettings}
                onLoadDemoData={handleLoadDemoData}
                onClearAllData={handleClearAllData}
              />
            )}
          </React.Suspense>
        </div>
      </main>

      {/* Frictionless First-time Mobile Onboarding */}
      <OnboardingModal
        isOpen={isOnboardingOpen}
        initialSettings={settings}
        onComplete={handleCompleteOnboarding}
        onSkip={handleSkipOnboarding}
      />
    </div>
    );
};

    export default App;
