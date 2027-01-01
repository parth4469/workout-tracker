import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ChevronDown } from 'lucide-react';
import { SectionStage } from '../../components/kinetic';
import { useKineticRouter } from '../../router/KineticRouter';
import { useActiveSession, useDashboardMetrics, useKineticStore } from '../../store';
import { compareWorkoutPeriods } from '../../domain/engines/analyticsEngine';
import {
  addExerciseToPreparedPlan,
  computePreparedPlanAnatomy,
  convertPreparedPlanToTemplate,
  createBlankPreparedPlan,
  createPreparedPlanFromTemplate,
  PreparedWorkoutPlan,
  removeExerciseFromPreparedPlan,
  reorderPreparedPlanExercises,
  substitutePreparedPlanExercise,
  updatePreparedPlanExerciseItem,
} from '../../domain/engines/workoutPrepEngine';
import { addDaysToDateKey } from '../../utils/formatters';
import { consumePreparedExercise } from '../../services/workoutPreparationIntent';
import { Exercise, WorkoutTemplate, WorkoutTemplateExercise } from '../../domain/models/workout';
import { TodaySessionPrepTile } from './TodaySessionPrepTile';
import { TrainingVolumePanelTile } from './TrainingVolumePanelTile';
import { MuscleFocusTile } from './MuscleFocusTile';
import { ExerciseSequenceTile } from './ExerciseSequenceTile';
import { RecentSessionTile } from './RecentSessionTile';
import { WorkoutPrepDrawer } from './WorkoutPrepDrawer';
import { ExercisePickerModal } from './ExercisePickerModal';

export const TrainingRoomPage: React.FC = () => {
  const { state, isGuestMode, addCustomExercise, saveTemplate } = useKineticStore();
  const { activeSession, hasActiveSession, startSession } = useActiveSession();
  const dashboard = useDashboardMetrics();
  const { navigate } = useKineticRouter();

  const resolveInitialTemplate = (): WorkoutTemplate | undefined => {
    const scheduledId =
      dashboard.todayStatus.plannedWorkout?.templateId || dashboard.todayStatus.scheduledTemplateId;
    if (scheduledId) {
      const match = state.templates.find((t) => t.id === scheduledId);
      if (match) return match;
    }
    return (
      state.templates.find((t) => t.id === 'template-upper-body') ||
      state.templates[0]
    );
  };

  const [preparedPlan, setPreparedPlan] = useState<PreparedWorkoutPlan>(() => {
    const tpl = resolveInitialTemplate();
    return tpl ? createPreparedPlanFromTemplate(tpl) : createBlankPreparedPlan();
  });

  const initializedScope = useRef<string | null>(null);
  // Initialize the active scope once (also safe under React StrictMode effect replay), then
  // apply any canonical catalog handoff through the existing preparation engine.
  useEffect(() => {
    if (initializedScope.current === state.sessionMode) return;
    initializedScope.current = state.sessionMode;
    const tpl = resolveInitialTemplate();
    let nextPlan = tpl ? createPreparedPlanFromTemplate(tpl) : createBlankPreparedPlan();
    const exerciseId = consumePreparedExercise(state.sessionMode);
    const exercise = exerciseId ? state.exercises.find((item) => item.id === exerciseId) : undefined;
    if (exercise) nextPlan = addExerciseToPreparedPlan(nextPlan, exercise, state.settings.defaultRestTime);
    setPreparedPlan(nextPlan);
    if (exercise) setIsPrepOpen(true);
    // The initializer is intentionally keyed only to the session scope. Other state updates
    // must not reset a user's in-progress preparation plan.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [state.sessionMode]);

  const [isPrepOpen, setIsPrepOpen] = useState(false);
  const [focusedExerciseIndex, setFocusedExerciseIndex] = useState<number | null>(null);
  const [pickerState, setPickerState] = useState<{
    open: boolean;
    mode: 'add' | 'substitute';
    targetIndex?: number;
    targetItem?: WorkoutTemplateExercise | null;
  }>({ open: false, mode: 'add' });

  const periodComparison = useMemo(() => {
    const today = dashboard.todayDate;
    return compareWorkoutPeriods(
      state.workouts,
      addDaysToDateKey(today, -6),
      today,
      addDaysToDateKey(today, -13),
      addDaysToDateKey(today, -7),
      state.settings.preferredUnit
    );
  }, [state.workouts, dashboard.todayDate, state.settings.preferredUnit]);

  const previewAnatomy = useMemo(
    () => computePreparedPlanAnatomy(preparedPlan, state.exercises),
    [preparedPlan, state.exercises]
  );

  const focusedExercise =
    focusedExerciseIndex !== null && preparedPlan.exercises[focusedExerciseIndex]
      ? preparedPlan.exercises[focusedExerciseIndex]
      : null;

  const muscleGroupsCount = useMemo(
    () => new Set(preparedPlan.exercises.map((e) => e.muscleGroup)).size,
    [preparedPlan.exercises]
  );

  const latestWorkout = dashboard.recentWorkouts[0] || null;
  const isScheduledToday = Boolean(
    dashboard.todayStatus.status === 'scheduled' &&
      preparedPlan.sourceTemplateId &&
      preparedPlan.sourceTemplateId ===
        (dashboard.todayStatus.plannedWorkout?.templateId || dashboard.todayStatus.scheduledTemplateId)
  );

  const handleBeginPreparedWorkout = () => {
    if (preparedPlan.exercises.length === 0) {
      setIsPrepOpen(true);
      return;
    }
    const ephemeralTemplate = convertPreparedPlanToTemplate(
      preparedPlan,
      preparedPlan.sourceTemplateId || preparedPlan.id
    );
    startSession({
      name: preparedPlan.name,
      template: ephemeralTemplate,
      plannedWorkoutId: dashboard.todayStatus.plannedWorkout?.id,
    });
    setIsPrepOpen(false);
    navigate('/app/workout/active');
  };

  const handlePickerSelect = (exercise: Exercise) => {
    if (pickerState.mode === 'substitute' && typeof pickerState.targetIndex === 'number') {
      const subIdx = pickerState.targetIndex;
      setPreparedPlan((prev) =>
        substitutePreparedPlanExercise(prev, subIdx, exercise)
      );
      setFocusedExerciseIndex(subIdx);
    } else {
      setPreparedPlan((prev) => {
        const next = addExerciseToPreparedPlan(prev, exercise, state.settings.defaultRestTime);
        setFocusedExerciseIndex(next.exercises.length - 1);
        return next;
      });
    }
    setPickerState({ open: false, mode: 'add' });
  };

  const handleSaveTemplate = (asNew: boolean) => {
    const templateId = asNew
      ? `template-custom-${Date.now().toString(36)}`
      : preparedPlan.sourceTemplateId || `template-custom-${Date.now().toString(36)}`;
    const templateToSave = convertPreparedPlanToTemplate(
      {
        ...preparedPlan,
        name: asNew && preparedPlan.sourceTemplateId ? `${preparedPlan.name} (Custom)` : preparedPlan.name,
      },
      templateId
    );
    saveTemplate(templateToSave);
    setPreparedPlan((prev) => ({
      ...prev,
      sourceTemplateId: templateToSave.id,
      name: templateToSave.name,
      isModified: false,
    }));
  };

  const templateQuickSelector = (
    <div className="flex flex-wrap items-center gap-2.5">
      {isGuestMode && (
        <span className="hidden md:inline-flex items-center gap-2 rounded-full border border-white/[0.18] bg-[#0e0e10]/90 shadow-[inset_0_1px_0_rgba(255,255,255,0.16)] px-3.5 py-2 text-[11px] uppercase tracking-[0.14em] text-[#e6e5df] min-h-[40px] whitespace-nowrap">
          <span className="w-1.5 h-1.5 rounded-full bg-white/80" aria-hidden="true" />
          <span>DEMO MODE</span>
        </span>
      )}
      <div className="relative group">
        <select
          aria-label="Select workout template"
          value={preparedPlan.sourceTemplateId || ''}
          onChange={(e) => {
            const tpl = state.templates.find((t) => t.id === e.target.value);
            if (tpl) {
              setPreparedPlan(createPreparedPlanFromTemplate(tpl));
              setFocusedExerciseIndex(null);
            }
          }}
          className="kinetic-pill-smoked appearance-none rounded-full pl-4 pr-9 py-2 text-[12.5px] font-normal text-[#f2f1ed] hover:text-white min-h-[44px] md:min-h-[40px] cursor-pointer focus-visible:outline-none focus-visible:ring-1 focus-visible:ring-white/75"
        >
          {!preparedPlan.sourceTemplateId && (
            <option value="" className="bg-[#101012] text-[#f2f1ed]">
              Custom Sequence
            </option>
          )}
          {state.templates.map((tpl) => (
            <option key={tpl.id} value={tpl.id} className="bg-[#101012] text-[#f2f1ed]">
              {tpl.name}
            </option>
          ))}
        </select>
        <ChevronDown className="w-3.5 h-3.5 text-white/[0.58] group-hover:text-white/[0.88] transition-colors absolute right-3.5 top-1/2 -translate-y-1/2 pointer-events-none" />
      </div>
    </div>
  );

  return (
    <>
      <SectionStage
        stageId="stage.workout"
        eyebrow="TRAINING / WORKSPACE 01"
        title={<span className="md:whitespace-nowrap">The Training Room.</span>}
        subtitle="Consistency creates strength. Every repetition counts."
        actionSlot={templateQuickSelector}
        compact
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 lg:gap-3 xl:gap-3.5 items-stretch">
          <TodaySessionPrepTile
            plan={preparedPlan}
            muscleGroupsCount={muscleGroupsCount}
            isScheduledToday={isScheduledToday}
            hasActiveSession={hasActiveSession}
            activeSessionName={activeSession?.workout.name}
            onBeginWorkout={handleBeginPreparedWorkout}
            onResumeWorkout={() => navigate('/app/workout/active')}
            onOpenPreparation={() => setIsPrepOpen(true)}
          />

          <div className="grid grid-cols-2 gap-3.5 lg:contents">
            <TrainingVolumePanelTile
              weeklyVolume={dashboard.weeklyVolume}
              dailyBars={dashboard.dailyBars}
              comparison={periodComparison}
              unit={state.settings.preferredUnit}
              onOpenAnalytics={() => navigate('/app/analytics')}
            />

            <MuscleFocusTile
              anatomySummary={previewAnatomy}
              focusedExercise={focusedExercise}
              exercisesCatalog={state.exercises}
              onClearFocus={() => setFocusedExerciseIndex(null)}
              onOpenAnatomyPage={() => navigate('/app/exercises')}
            />
          </div>

          <ExerciseSequenceTile
            exercises={preparedPlan.exercises}
            selectedIndex={focusedExerciseIndex}
            onSelectExercise={setFocusedExerciseIndex}
            onOpenPreparation={() => setIsPrepOpen(true)}
            onQuickAddExercise={() => setPickerState({ open: true, mode: 'add' })}
          />

          <RecentSessionTile
            latestWorkout={latestWorkout}
            unit={state.settings.preferredUnit}
            onOpenAnalytics={() => navigate('/app/analytics')}
          />
        </div>
      </SectionStage>

      <WorkoutPrepDrawer
        isOpen={isPrepOpen}
        suppressEscape={pickerState.open}
        plan={preparedPlan}
        templates={state.templates}
        exercisesCatalog={state.exercises}
        workouts={state.workouts}
        unit={state.settings.preferredUnit}
        onSelectTemplate={(tpl) => {
          setPreparedPlan(createPreparedPlanFromTemplate(tpl));
          setFocusedExerciseIndex(null);
        }}
        onCreateBlankPlan={() => {
          setPreparedPlan(createBlankPreparedPlan());
          setFocusedExerciseIndex(null);
        }}
        onRenamePlan={(name) => setPreparedPlan((prev) => ({ ...prev, name, isModified: true }))}
        onUpdateItem={(idx, patch) =>
          setPreparedPlan((prev) => updatePreparedPlanExerciseItem(prev, idx, patch))
        }
        onMoveItem={(from, to) => {
          setPreparedPlan((prev) => reorderPreparedPlanExercises(prev, from, to));
          if (focusedExerciseIndex === from) setFocusedExerciseIndex(to);
          else if (focusedExerciseIndex === to) setFocusedExerciseIndex(from);
        }}
        onRemoveItem={(idx) => {
          setPreparedPlan((prev) => removeExerciseFromPreparedPlan(prev, idx));
          if (focusedExerciseIndex === idx) setFocusedExerciseIndex(null);
          else if (focusedExerciseIndex !== null && focusedExerciseIndex > idx) {
            setFocusedExerciseIndex(focusedExerciseIndex - 1);
          }
        }}
        selectedIndex={focusedExerciseIndex}
        onSelectIndex={setFocusedExerciseIndex}
        onOpenAddPicker={() => setPickerState({ open: true, mode: 'add' })}
        onOpenSubstitutePicker={(idx, item) =>
          setPickerState({
            open: true,
            mode: 'substitute',
            targetIndex: idx,
            targetItem: item,
          })
        }
        onSaveTemplate={handleSaveTemplate}
        onBeginWorkout={handleBeginPreparedWorkout}
        onClose={() => setIsPrepOpen(false)}
      />

      <ExercisePickerModal
        isOpen={pickerState.open}
        mode={pickerState.mode}
        substitutingExercise={pickerState.targetItem}
        exercises={state.exercises}
        onSelectExercise={handlePickerSelect}
        onCreateCustomExercise={addCustomExercise}
        onClose={() => setPickerState({ open: false, mode: 'add' })}
      />
    </>
  );
};
