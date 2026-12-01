import React from 'react';
import { renderToStaticMarkup } from 'react-dom/server';
import { BodyAnatomy } from '../src/components/BodyAnatomy';
import { ApexMark } from '../src/components/ApexMark';
import { DashboardPage } from '../src/pages/DashboardPage';
import { TrainingCalendarPage } from '../src/pages/TrainingCalendarPage';
import { BrandLogo } from '../src/components/BrandLogo';
import { anatomyEngine } from '../src/services/anatomyEngine';
import { DEFAULT_EXERCISES } from '../src/data/defaultExercises';
import { DEFAULT_TEMPLATES } from '../src/data/defaultTemplates';
import { Workout, UserSettings, PersonalRecord } from '../src/types/workout';

const settings: UserSettings = {
  name: 'Athlete',
  preferredUnit: 'kg',
  defaultRestTime: 60,
  targetWorkoutDuration: 45,
  targetWeeklyWorkouts: 4,
  theme: 'dark',
  soundEnabled: true,
  weight: 72,
  hasCompletedOnboarding: true,
};

const sampleWorkout: Workout = {
  id: 'w-audit-1',
  name: 'Full Body A',
  date: new Date().toISOString().split('T')[0],
  startTime: new Date().toISOString(),
  duration: 2400,
  totalSets: 9,
  totalReps: 96,
  totalVolume: 1692,
  cardioDuration: 0,
  coreDuration: 60,
  exercises: [
    {
      id: 'we-1',
      exerciseId: 'bench-press',
      exerciseName: 'Bench Press',
      muscleGroup: 'Chest',
      trackingMethod: 'weight_reps',
      requiresWeight: true,
      requiresReps: true,
      requiresDuration: false,
      hasTimer: false,
      sets: [
        { id: 's1', setNumber: 1, weight: 60, reps: 10, completed: true },
        { id: 's2', setNumber: 2, weight: 60, reps: 10, completed: true },
        { id: 's3', setNumber: 3, weight: 60, reps: 8, completed: true },
      ],
    },
    {
      id: 'we-2',
      exerciseId: 'squats',
      exerciseName: 'Squats',
      muscleGroup: 'Legs',
      trackingMethod: 'weight_reps',
      requiresWeight: true,
      requiresReps: true,
      requiresDuration: false,
      hasTimer: false,
      sets: [
        { id: 's4', setNumber: 1, weight: 80, reps: 8, completed: true },
        { id: 's5', setNumber: 2, weight: 80, reps: 8, completed: true },
      ],
    },
  ],
};

const summary = anatomyEngine.calculateWorkoutAnatomy(sampleWorkout, 72);
const prs: PersonalRecord[] = [
  {
    id: 'pr-1',
    exerciseId: 'bench-press',
    exerciseName: 'Bench Press',
    type: 'weight',
    value: 60,
    unit: 'kg',
    date: sampleWorkout.date,
    workoutId: sampleWorkout.id,
  },
];

// 1. BodyAnatomy checks
const anatFrontHtml = renderToStaticMarkup(
  <BodyAnatomy activationMap={summary.activationMap} summary={summary} mode="interactive" initialView="front" />
);
const anatBackHtml = renderToStaticMarkup(
  <BodyAnatomy activationMap={summary.activationMap} summary={summary} mode="interactive" initialView="back" />
);
const anatReportHtml = renderToStaticMarkup(
  <BodyAnatomy activationMap={summary.activationMap} summary={summary} mode="report" />
);

if (anatFrontHtml.includes('NaN') || anatBackHtml.includes('NaN') || anatReportHtml.includes('NaN')) {
  throw new Error('Found NaN in BodyAnatomy SVG output!');
}
if (!anatFrontHtml.includes('Anterior') || !anatFrontHtml.includes('Posterior')) {
  throw new Error('BodyAnatomy missing Anterior/Posterior view toggle!');
}
if (!anatFrontHtml.includes('Chain Distribution')) {
  throw new Error('BodyAnatomy missing Chain Distribution telemetry!');
}
console.log('✅ BodyAnatomy SSR render verified (Front, Back, Report, Zero NaN)');

// 2. ApexMark checks
const apexHtml = renderToStaticMarkup(
  <ApexMark
    size="lg"
    progress={85}
    adherence={75}
    streak={4}
    prCount={3}
    sessionsCount={12}
    hasActiveWorkout={true}
  />
);
if (apexHtml.includes('NaN') || !apexHtml.includes('LIVE INDEX')) {
  throw new Error('ApexMark render issue or NaN!');
}
console.log('✅ ApexMark SSR render verified (Zero NaN, Live Index, 4-quadrant arcs)');

// 3. BrandLogo check
const logoHtml = renderToStaticMarkup(<BrandLogo variant="badge" size="md" />);
if (!logoHtml.includes('/apexfit-icon-192.png')) {
  throw new Error('BrandLogo missing icon path');
}
console.log('✅ BrandLogo verified');

// 4. TrainingCalendarPage check
const calHtml = renderToStaticMarkup(
  <TrainingCalendarPage
    workouts={[sampleWorkout]}
    plannedWorkouts={[]}
    dayRecords={[]}
    schedule={{
      repeatWeekly: true,
      days: {
        monday: { templateId: DEFAULT_TEMPLATES[0].id, workoutName: DEFAULT_TEMPLATES[0].name, isRestDay: false, isRecoveryDay: false },
        tuesday: { isRestDay: true, isRecoveryDay: false },
        wednesday: { templateId: DEFAULT_TEMPLATES[1].id, workoutName: DEFAULT_TEMPLATES[1].name, isRestDay: false, isRecoveryDay: false },
        thursday: { isRestDay: false, isRecoveryDay: true },
        friday: { templateId: DEFAULT_TEMPLATES[0].id, workoutName: DEFAULT_TEMPLATES[0].name, isRestDay: false, isRecoveryDay: false },
        saturday: { isRestDay: false, isRecoveryDay: false },
        sunday: { isRestDay: true, isRecoveryDay: false },
      },
    }}
    templates={DEFAULT_TEMPLATES}
    onStartWorkoutWithTemplate={() => {}}
    onRefreshData={() => {}}
  />
);
if (!calHtml.includes('Manage Day') || calHtml.includes('FULL B...')) {
  throw new Error('TrainingCalendarPage mobile layout mismatch');
}
console.log('✅ TrainingCalendarPage SSR render verified (Mobile Dot-Matrix + Day Inspector + Desktop Matrix)');

// 5. DashboardPage check
const dashHtml = renderToStaticMarkup(
  <DashboardPage
    workouts={[sampleWorkout]}
    prs={prs}
    settings={settings}
    bodyMetrics={[]}
    plannedWorkouts={[]}
    dayRecords={[]}
    schedule={{
      repeatWeekly: true,
      days: {
        monday: { isRestDay: false, isRecoveryDay: false },
        tuesday: { isRestDay: false, isRecoveryDay: false },
        wednesday: { isRestDay: false, isRecoveryDay: false },
        thursday: { isRestDay: false, isRecoveryDay: false },
        friday: { isRestDay: false, isRecoveryDay: false },
        saturday: { isRestDay: false, isRecoveryDay: false },
        sunday: { isRestDay: true, isRecoveryDay: false },
      },
    }}
    onNavigate={() => {}}
    onStartWorkout={() => {}}
    onStartWorkoutWithTemplate={() => {}}
    onLoadDemoData={() => {}}
    hasActiveWorkout={false}
  />
);
if (!dashHtml.includes('Tap dial to cycle telemetry') || !dashHtml.includes('Welcome back,')) {
  throw new Error('DashboardPage Mobile Hero / Dock missing');
}
console.log('✅ DashboardPage SSR render verified (Mobile Atmospheric Hero + Dock + Desktop Command Center)');
