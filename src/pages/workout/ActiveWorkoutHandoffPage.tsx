import React, { useMemo, useState } from 'react';
import { motion } from 'framer-motion';
import { ArrowLeft } from 'lucide-react';
import { KineticTile, SectionStage } from '../../components/kinetic';
import { ArrowUpRightThin } from '../../components/FeatureIcons';
import { MonochromeAnatomyDiagram } from '../../components/anatomy/MonochromeAnatomyDiagram';
import {
  buildActivationMapFromMapping,
  getDetailVariantForMuscles,
  getDualSideInfo,
  getPreferredViewForMapping,
} from '../../components/anatomy/anatomyAssets';
import { ANATOMICAL_MUSCLES, resolveExerciseAnatomy } from '../../domain/engines/anatomyEngine';
import { calculateWorkoutCalories } from '../../domain/engines/calorieEngine';
import { Exercise, PersonalRecord, Workout, WorkoutExercise } from '../../domain/models/workout';
import { WORKSPACE_STAGE_VARIANTS } from '../../tokens/motion';
import { useActiveSession, useKineticStore } from '../../store';
import { useKineticRouter } from '../../router/KineticRouter';
import { ExercisePickerModal } from './ExercisePickerModal';
import { SessionCommandBar } from './active/SessionCommandBar';
import { ExerciseQueueRail } from './active/ExerciseQueueRail';
import { AdaptiveSetWorkbench } from './active/AdaptiveSetWorkbench';
import { RestTimerDock } from './active/RestTimerDock';
import {
  DiscardConfirmModal,
  FinishConfirmModal,
  SessionSummaryView,
} from './active/SessionModals';

/**
 * Full Live Active Workout Execution Workspace (`/app/workout/active`).
 * Receives prepared or crash-recovered sessions from `ActiveSessionContext`
 * and provides free-order queue switching, adaptive multi-mode set logging,
 * built-in exercise timer, between-set rest countdown, and PR finish summary.
 */
export const ActiveWorkoutHandoffPage: React.FC = () => {
  const { state, updateSettings, addCustomExercise } = useKineticStore();
  const {
    activeSession,
    hasActiveSession,
    setCurrentExerciseIndex,
    addExercise,
    removeExercise,
    reorderExercises,
    substituteExercise,
    addSet,
    updateSet,
    toggleSet,
    removeSet,
    updateExerciseNotes,
    pauseSession,
    resumeSession,
    completeSession,
    cancelSession,
  } = useActiveSession();
  const { navigate } = useKineticRouter();

  const [autoRestEnabled, setAutoRestEnabled] = useState(true);
  const [discardOpen, setDiscardOpen] = useState(false);
  const [finishOpen, setFinishOpen] = useState(false);
  const [completedSummary, setCompletedSummary] = useState<{
    savedWorkout: Workout;
    newRecords: PersonalRecord[];
  } | null>(null);

  const [pickerState, setPickerState] = useState<{
    open: boolean;
    mode: 'add' | 'substitute';
    targetWorkoutExercise?: WorkoutExercise | null;
  }>({ open: false, mode: 'add' });

  const [sideOverride, setSideOverride] = useState<{
    id: string;
    view: 'front' | 'back';
  } | null>(null);

  const unit = activeSession?.workout.unit || state.settings.preferredUnit;

  const liveCalorieBreakdown = useMemo(
    () =>
      activeSession
        ? calculateWorkoutCalories(
            activeSession.workout,
            state.exercises,
            state.settings,
            state.bodyMetrics
          )
        : null,
    [activeSession, state.exercises, state.settings, state.bodyMetrics]
  );

  const summaryCalorieBreakdown = useMemo(
    () =>
      completedSummary
        ? calculateWorkoutCalories(
            completedSummary.savedWorkout,
            state.exercises,
            state.settings,
            state.bodyMetrics
          )
        : undefined,
    [completedSummary, state.exercises, state.settings, state.bodyMetrics]
  );
  const exercises = activeSession?.workout.exercises || [];
  const safeIndex =
    exercises.length > 0
      ? Math.max(0, Math.min(activeSession?.currentExerciseIndex || 0, exercises.length - 1))
      : 0;
  const currentExercise = exercises[safeIndex] || null;

  const currentMapping = useMemo(() => {
    if (!currentExercise) return null;
    return resolveExerciseAnatomy(
      currentExercise.exerciseId,
      currentExercise.exerciseName,
      currentExercise.muscleGroup,
      state.exercises
    );
  }, [currentExercise, state.exercises]);

  const currentActivation = useMemo(
    () => (currentMapping ? buildActivationMapFromMapping(currentMapping) : {}),
    [currentMapping]
  );

  const dualSide = useMemo(
    () =>
      currentMapping
        ? getDualSideInfo(currentMapping)
        : { hasFront: true, hasBack: false, isDual: false },
    [currentMapping]
  );

  const activeView: 'front' | 'back' =
    currentExercise && sideOverride?.id === currentExercise.id
      ? sideOverride.view
      : currentMapping
        ? getPreferredViewForMapping(currentMapping)
        : 'front';

  const activeVariant = useMemo(
    () =>
      currentMapping
        ? getDetailVariantForMuscles(
            [...currentMapping.primaryMuscles, ...currentMapping.secondaryMuscles],
            activeView
          )
        : activeView === 'front'
          ? 'torso-front'
          : 'torso-back',
    [currentMapping, activeView]
  );

  if (completedSummary) {
    return (
      <section
        data-stage-id="stage.workout.active"
        className="relative z-[var(--k-z-content)] w-full mx-auto px-5 sm:px-8 md:px-[var(--stage-gutter-desktop)] pt-5 pb-10"
      >
        <SessionSummaryView
          savedWorkout={completedSummary.savedWorkout}
          newRecords={completedSummary.newRecords}
          calorieBreakdown={summaryCalorieBreakdown}
          unit={state.settings.preferredUnit}
          onViewDashboard={() => {
            setCompletedSummary(null);
            navigate('/app/dashboard');
          }}
          onBackToTrainingRoom={() => {
            setCompletedSummary(null);
            navigate('/app/workout');
          }}
        />
      </section>
    );
  }

  if (!hasActiveSession || !activeSession) {
    return (
      <SectionStage
        stageId="stage.workout.active"
        eyebrow="TRAINING / LIVE EXECUTION"
        title="Active Session."
        subtitle="No live session started yet. Prepare your sequence in The Training Room first."
        actionSlot={
          <button
            type="button"
            onClick={() => navigate('/app/workout')}
            className="kinetic-pill-smoked inline-flex items-center gap-2 rounded-full px-4 py-2 text-[13px] text-[#f2f1ed] hover:text-white min-h-[40px]"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>Back to Training Room</span>
          </button>
        }
      >
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4">
          <KineticTile
            tileId="active.empty-entry"
            slotRole="primary"
            surface="graphite"
            elevation="front"
            rim="bright"
            specularBloom
            className="lg:col-span-12"
            contentClassName="p-6 sm:p-8 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
          >
            <div>
              <h2 className="text-[1.45rem] font-normal text-[#f3f2ee]">Ready to Begin</h2>
              <p className="text-[13.5px] font-light text-white/[0.58] mt-1">
                Select a template or customize your movement sequence in The Training Room, then launch Begin Workout.
              </p>
            </div>
            <button
              type="button"
              onClick={() => navigate('/app/workout')}
              className="kinetic-cta-bezel shrink-0 rounded-full p-[3px] cursor-pointer"
            >
              <span className="kinetic-cta-bezel-inner inline-flex items-center gap-2.5 rounded-full px-5 py-2.5 text-[13px] font-medium text-[#0a0a09] min-h-[40px]">
                <span>Open Training Room</span>
                <ArrowUpRightThin className="kinetic-arrow w-3.5 h-3.5 text-[#0a0a09]" />
              </span>
            </button>
          </KineticTile>
        </div>
      </SectionStage>
    );
  }

  const totalSetsCount = exercises.reduce((sum, ex) => sum + ex.sets.length, 0);
  const completedSetsCount = activeSession.workout.totalSets;
  const incompleteSetsCount = Math.max(0, totalSetsCount - completedSetsCount);

  const handleSelectExerciseById = (workoutExerciseId: string) => {
    const idx = exercises.findIndex((ex) => ex.id === workoutExerciseId);
    if (idx >= 0) setCurrentExerciseIndex(idx);
  };

  const handlePickerSelect = (selected: Exercise) => {
    if (pickerState.mode === 'substitute' && pickerState.targetWorkoutExercise) {
      substituteExercise(pickerState.targetWorkoutExercise.id, selected);
    } else {
      addExercise(selected);
    }
    setPickerState({ open: false, mode: 'add', targetWorkoutExercise: null });
  };

  const handleConfirmFinish = (meta: { name: string; rpe?: number; notes?: string }) => {
    const committed = completeSession(meta);
    setFinishOpen(false);
    if (committed) {
      setCompletedSummary(committed);
    } else {
      navigate('/app/dashboard');
    }
  };

  return (
    <>
      <motion.section
        data-stage-id="stage.workout.active"
        variants={WORKSPACE_STAGE_VARIANTS}
        initial="initial"
        animate="animate"
        className="relative z-[var(--k-z-content)] w-full mx-auto px-4 min-[390px]:px-5 sm:px-6 md:px-[var(--stage-gutter-desktop)] pt-3.5 sm:pt-4 pb-28 lg:pb-16 space-y-4"
      >
        {/* 1. Live Session Command Bar */}
        <SessionCommandBar
          workout={activeSession.workout}
          isPaused={activeSession.isPaused}
          unit={unit}
          caloriesBurned={liveCalorieBreakdown?.totalCalories ?? 0}
          onBackToTrainingRoom={() => navigate('/app/workout')}
          onTogglePause={activeSession.isPaused ? resumeSession : pauseSession}
          onRequestDiscard={() => setDiscardOpen(true)}
          onRequestFinish={() => setFinishOpen(true)}
        />

        {/* 2. Three-Column Gym Execution Grid */}
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-4 items-start">
          {/* Left Queue Rail */}
          <ExerciseQueueRail
            exercises={exercises}
            currentExerciseId={currentExercise?.id || null}
            onSelectExercise={handleSelectExerciseById}
            onAddExercise={() =>
              setPickerState({ open: true, mode: 'add', targetWorkoutExercise: null })
            }
            onSubstituteExercise={(ex) =>
              setPickerState({
                open: true,
                mode: 'substitute',
                targetWorkoutExercise: ex,
              })
            }
            onReorderExercise={reorderExercises}
            onRemoveExercise={removeExercise}
          />

          {/* Center Adaptive Logging Workbench */}
          {currentExercise ? (
            <AdaptiveSetWorkbench
              key={currentExercise.id}
              exercise={currentExercise}
              workouts={state.workouts}
              unit={unit}
              defaultRestSeconds={
                currentExercise.sets[0]?.restDuration || state.settings.defaultRestTime
              }
              autoRestEnabled={autoRestEnabled}
              onToggleAutoRest={() => setAutoRestEnabled((v) => !v)}
              soundEnabled={state.settings.soundEnabled}
              onToggleSound={() =>
                updateSettings({ soundEnabled: !state.settings.soundEnabled })
              }
              onSubstitute={() =>
                setPickerState({
                  open: true,
                  mode: 'substitute',
                  targetWorkoutExercise: currentExercise,
                })
              }
              onAddSet={(type) => addSet(currentExercise.id, type)}
              onUpdateSet={(setId, patch) => updateSet(currentExercise.id, setId, patch)}
              onToggleSet={(setId, startRest) => toggleSet(currentExercise.id, setId, startRest)}
              onRemoveSet={(setId) => removeSet(currentExercise.id, setId)}
              onUpdateNotes={(notes) => updateExerciseNotes(currentExercise.id, notes)}
            />
          ) : (
            <KineticTile
              tileId="active.workbench-empty"
              surface="graphite"
              elevation="workspace"
              rim="default"
              className="lg:col-span-6"
              contentClassName="p-8 text-center space-y-3"
            >
              <p className="text-[14px] text-[#f2f1ed]">No exercises queued in this session.</p>
              <button
                type="button"
                onClick={() =>
                  setPickerState({ open: true, mode: 'add', targetWorkoutExercise: null })
                }
                className="kinetic-pill-smoked rounded-full px-4 py-2 text-[12.5px] text-white"
              >
                + Add Exercise
              </button>
            </KineticTile>
          )}

          {/* Right Compact Muscle Focus Panel (Preserving Calibrated Geometry) */}
          <KineticTile
            tileId="active.muscle-focus"
            slotRole="anatomy"
            surface="obsidian"
            elevation="workspace"
            rim="default"
            animateEntrance={false}
            className="lg:col-span-3"
            contentClassName="p-4 sm:p-5 flex flex-col justify-between gap-2.5"
          >
            <div className="flex items-center justify-between gap-2">
              <span className="text-[10.5px] uppercase tracking-[0.22em] text-white/[0.52]">
                MUSCLE FOCUS
              </span>
              {currentExercise && dualSide.isDual && (
                <div
                  className="inline-flex rounded-full bg-[#09090a] p-[3px] border border-white/[0.12] text-[10px]"
                  role="group"
                  aria-label="Current exercise anatomy side"
                >
                  <button
                    type="button"
                    aria-pressed={activeView === 'front'}
                    onClick={() => setSideOverride({ id: currentExercise.id, view: 'front' })}
                    className={`px-2 py-0.5 rounded-full transition-colors ${
                      activeView === 'front'
                        ? 'bg-white/[0.18] text-[#f5f4f0] font-medium'
                        : 'text-white/[0.45]'
                    }`}
                  >
                    Front
                  </button>
                  <button
                    type="button"
                    aria-pressed={activeView === 'back'}
                    onClick={() => setSideOverride({ id: currentExercise.id, view: 'back' })}
                    className={`px-2 py-0.5 rounded-full transition-colors ${
                      activeView === 'back'
                        ? 'bg-white/[0.18] text-[#f5f4f0] font-medium'
                        : 'text-white/[0.45]'
                    }`}
                  >
                    Back
                  </button>
                </div>
              )}
            </div>

            <div className="flex items-center justify-center py-1">
              <MonochromeAnatomyDiagram
                variant={activeVariant}
                view={activeView}
                activationMap={currentActivation}
                className="h-[168px]"
              />
            </div>

            {currentExercise && currentMapping && (
              <div className="text-center border-t border-white/[0.08] pt-2.5 space-y-1">
                <div className="text-[12.5px] font-normal text-[#f5f4f0] truncate">
                  {currentExercise.exerciseName}
                </div>
                <div className="text-[10.5px] font-light text-white/[0.72]">
                  Primary:{' '}
                  {currentMapping.primaryMuscles
                    .map((m) => ANATOMICAL_MUSCLES[m]?.label || m)
                    .join(' · ')}
                </div>
                {currentMapping.secondaryMuscles.length > 0 && (
                  <div className="text-[10px] font-light text-white/[0.45]">
                    Secondary:{' '}
                    {currentMapping.secondaryMuscles
                      .map((m) => ANATOMICAL_MUSCLES[m]?.label || m)
                      .join(' · ')}
                  </div>
                )}
              </div>
            )}
          </KineticTile>
        </div>
      </motion.section>

      {/* Isolated Between-Set Rest Recovery Dock */}
      <RestTimerDock
        soundEnabled={state.settings.soundEnabled}
        onToggleSound={() => updateSettings({ soundEnabled: !state.settings.soundEnabled })}
      />

      {/* Mid-Workout Exercise Picker Modal (Portal, Popularity Ranked) */}
      <ExercisePickerModal
        isOpen={pickerState.open}
        mode={pickerState.mode}
        substitutingExercise={
          pickerState.targetWorkoutExercise
            ? {
                exerciseId: pickerState.targetWorkoutExercise.exerciseId,
                exerciseName: pickerState.targetWorkoutExercise.exerciseName,
              }
            : null
        }
        exercises={state.exercises}
        onSelectExercise={handlePickerSelect}
        onCreateCustomExercise={addCustomExercise}
        onClose={() =>
          setPickerState({ open: false, mode: 'add', targetWorkoutExercise: null })
        }
      />

      {/* Safety Confirmations & Save Flow */}
      <DiscardConfirmModal
        isOpen={discardOpen}
        workoutName={activeSession.workout.name}
        completedSets={completedSetsCount}
        onConfirmDiscard={() => {
          setDiscardOpen(false);
          cancelSession();
          navigate('/app/workout');
        }}
        onClose={() => setDiscardOpen(false)}
      />

      <FinishConfirmModal
        isOpen={finishOpen}
        initialName={activeSession.workout.name}
        completedSets={completedSetsCount}
        incompleteSets={incompleteSetsCount}
        onConfirmFinish={handleConfirmFinish}
        onClose={() => setFinishOpen(false)}
      />
    </>
  );
};
