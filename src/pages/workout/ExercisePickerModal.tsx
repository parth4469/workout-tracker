import React, { useEffect, useMemo, useState } from 'react';
import { createPortal } from 'react-dom';
import { Plus, Search, X } from 'lucide-react';
import {
  AnatomicalMuscle,
  DifficultyLevel,
  Exercise,
  MovementPattern,
  MuscleGroup,
  TrackingMethod,
} from '../../domain/models/workout';
import {
  getSubstitutionsForExercise,
  searchAndFilterExercises,
  CreateCustomExerciseInput,
} from '../../domain/engines/exerciseEngine';
import { ANATOMICAL_MUSCLES, resolveExerciseAnatomy } from '../../domain/engines/anatomyEngine';
import { KineticTile } from '../../components/kinetic';

const MUSCLE_QUICK_CHIPS: ReadonlyArray<MuscleGroup | 'Arms' | 'All'> = [
  'All',
  'Chest',
  'Back',
  'Shoulders',
  'Legs',
  'Arms',
  'Core',
  'Cardio',
];

const CUSTOM_GROUP_OPTIONS: ReadonlyArray<MuscleGroup> = [
  'Chest',
  'Back',
  'Shoulders',
  'Biceps',
  'Triceps',
  'Legs',
  'Core',
  'Cardio',
  'Full Body',
];

const EQUIPMENT_FILTER_OPTIONS = [
  'All',
  'Bodyweight',
  'Dumbbells',
  'Barbell',
  'Pull-up Bar',
  'Mat',
  'Cable',
] as const;

const DIFFICULTY_OPTIONS: Array<DifficultyLevel | 'All'> = [
  'All',
  'beginner',
  'intermediate',
  'advanced',
];

const PATTERN_OPTIONS: Array<MovementPattern | 'All'> = [
  'All',
  'push',
  'pull',
  'squat',
  'hinge',
  'lunge',
  'isolation',
  'cardio',
];

export interface ExercisePickerModalProps {
  isOpen: boolean;
  mode: 'add' | 'substitute';
  substitutingExercise?: { exerciseId: string; exerciseName: string } | null;
  exercises: Exercise[];
  onSelectExercise: (exercise: Exercise) => void;
  onCreateCustomExercise: (input: CreateCustomExerciseInput) => Exercise;
  onClose: () => void;
}

export const ExercisePickerModal: React.FC<ExercisePickerModalProps> = ({
  isOpen,
  mode,
  substitutingExercise,
  exercises,
  onSelectExercise,
  onCreateCustomExercise,
  onClose,
}) => {
  const [search, setSearch] = useState('');
  const [muscleGroup, setMuscleGroup] = useState<MuscleGroup | 'Arms' | 'All'>('All');
  const [equipment, setEquipment] = useState<string>('All');
  const [difficulty, setDifficulty] = useState<DifficultyLevel | 'All'>('All');
  const [movementPattern, setMovementPattern] = useState<MovementPattern | 'All'>('All');
  const [customOnly, setCustomOnly] = useState(false);

  const [showCustomBuilder, setShowCustomBuilder] = useState(false);
  const [customName, setCustomName] = useState('');
  const [customGroup, setCustomGroup] = useState<MuscleGroup>('Chest');
  const [customEquipment, setCustomEquipment] = useState('Dumbbells');
  const [customTracking, setCustomTracking] = useState<TrackingMethod>('weight_reps');
  const [customDifficulty, setCustomDifficulty] = useState<DifficultyLevel>('intermediate');
  const [customError, setCustomError] = useState<string | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopImmediatePropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', handleKeyDown, true);
    return () => window.removeEventListener('keydown', handleKeyDown, true);
  }, [isOpen, onClose]);

  const recommendedSubs = useMemo(() => {
    if (mode !== 'substitute' || !substitutingExercise) return [];
    return getSubstitutionsForExercise(substitutingExercise.exerciseId, exercises, 4);
  }, [mode, substitutingExercise, exercises]);

  const filtered = useMemo(
    () =>
      searchAndFilterExercises(
        exercises,
        {
          search,
          muscleGroup,
          equipment,
          difficulty,
          movementPattern,
          customOnly,
        },
        'popular'
      ),
    [exercises, search, muscleGroup, equipment, difficulty, movementPattern, customOnly]
  );

  if (!isOpen) return null;

  const handleCreateCustom = (e: React.FormEvent) => {
    e.preventDefault();
    setCustomError(null);
    if (customName.trim().length < 2) {
      setCustomError('Enter an exercise name (minimum 2 characters).');
      return;
    }

    const mapping = resolveExerciseAnatomy(undefined, customName, customGroup);
    const created = onCreateCustomExercise({
      name: customName.trim(),
      muscleGroup: customGroup,
      type:
        customTracking === 'duration'
          ? 'timed'
          : customTracking === 'weight_reps'
            ? 'weighted'
            : 'bodyweight',
      trackingMethod: customTracking,
      equipment: customEquipment.trim() || 'Bodyweight',
      difficulty: customDifficulty,
      movementPattern: mapping.movementPattern,
      primaryMuscles: mapping.primaryMuscles,
      secondaryMuscles: mapping.secondaryMuscles,
      requiresWeight: customTracking === 'weight_reps',
      requiresReps: customTracking !== 'duration',
      requiresDuration: customTracking === 'duration' || customTracking === 'duration_reps',
      hasTimer: customTracking === 'duration',
    });

    setCustomName('');
    setShowCustomBuilder(false);
    onSelectExercise(created);
  };

  const modalNode = (
    <div
      role="dialog"
      aria-modal="true"
      aria-label={mode === 'substitute' ? 'Substitute exercise' : 'Exercise Library Picker'}
      className="fixed inset-0 z-[calc(var(--k-z-overlay)+10)] flex items-center justify-center p-3 sm:p-6"
    >
      <button
        type="button"
        aria-label="Close exercise picker"
        onClick={onClose}
        className="fixed inset-0 bg-black/80 backdrop-blur-md cursor-default"
      />

      <div className="relative z-10 w-[94vw] max-w-3xl max-h-[90dvh] flex flex-col">
        <KineticTile
          tileId="workout.exercise-picker"
          surface="obsidian"
          elevation="front"
          rim="bright"
          specularBloom
          animateEntrance={false}
          className="flex flex-col max-h-[90dvh] rounded-[18px] overflow-hidden"
          contentClassName="p-4 sm:p-6 flex flex-col gap-3.5 sm:gap-4 max-h-[90dvh] min-h-0 pb-[calc(1rem+env(safe-area-inset-bottom))] sm:pb-6"
        >
          {/* Header */}
          <div className="flex items-start justify-between gap-3 shrink-0 pb-3 border-b border-white/[0.08]">
            <div>
              <span className="text-[10px] uppercase tracking-[0.24em] text-white/[0.5]">
                {mode === 'substitute'
                  ? `SUBSTITUTE // ${substitutingExercise?.exerciseName || ''}`
                  : `EXERCISE LIBRARY // ${exercises.length} MOVEMENTS`}
              </span>
              <h3 className="text-[1.35rem] sm:text-[1.55rem] font-light text-[#f5f4f0] mt-0.5">
                {mode === 'substitute' ? 'Select Replacement Movement' : 'Select Exercises'}
              </h3>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowCustomBuilder((v) => !v)}
                className="kinetic-pill-smoked inline-flex items-center gap-1.5 rounded-full px-3.5 py-1.5 text-[12px] text-[#f2f1ed] hover:text-white min-h-[36px]"
              >
                <Plus className="w-3.5 h-3.5" />
                <span>{showCustomBuilder ? 'Browse Catalog' : 'New Custom'}</span>
              </button>

              <button
                type="button"
                onClick={onClose}
                aria-label="Close"
                className="kinetic-icon-circle w-9 h-9 rounded-full text-white/[0.65] hover:text-white flex items-center justify-center shrink-0"
              >
                <X className="w-4 h-4" />
              </button>
            </div>
          </div>

          {showCustomBuilder ? (
            <form onSubmit={handleCreateCustom} className="space-y-4 overflow-y-auto kinetic-scroll pr-1">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
                <div className="sm:col-span-2">
                  <label htmlFor="cust-ex-name" className="block text-[10.5px] uppercase tracking-[0.16em] text-white/[0.52] mb-1.5">
                    Exercise Name
                  </label>
                  <input
                    id="cust-ex-name"
                    type="text"
                    placeholder="e.g. Kettlebell Goblet Squat"
                    value={customName}
                    onChange={(e) => setCustomName(e.target.value)}
                    className="w-full rounded-[10px] bg-white/[0.04] border border-white/[0.12] px-3.5 py-2.5 text-[14px] text-[#f2f1ed] focus:border-white/[0.42] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="cust-ex-group" className="block text-[10.5px] uppercase tracking-[0.16em] text-white/[0.52] mb-1.5">
                    Muscle Group
                  </label>
                  <select
                    id="cust-ex-group"
                    value={customGroup}
                    onChange={(e) => setCustomGroup(e.target.value as MuscleGroup)}
                    className="w-full rounded-[10px] bg-[#111113] border border-white/[0.12] px-3 py-2.5 text-[13.5px] text-[#f2f1ed] focus:border-white/[0.42] focus:outline-none"
                  >
                    {CUSTOM_GROUP_OPTIONS.map((g) => (
                      <option key={g} value={g} className="bg-[#101012] text-[#f2f1ed]">
                        {g}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <label htmlFor="cust-ex-equip" className="block text-[10.5px] uppercase tracking-[0.16em] text-white/[0.52] mb-1.5">
                    Equipment
                  </label>
                  <input
                    id="cust-ex-equip"
                    type="text"
                    value={customEquipment}
                    onChange={(e) => setCustomEquipment(e.target.value)}
                    className="w-full rounded-[10px] bg-white/[0.04] border border-white/[0.12] px-3.5 py-2.5 text-[13.5px] text-[#f2f1ed] focus:border-white/[0.42] focus:outline-none"
                  />
                </div>

                <div>
                  <label htmlFor="cust-ex-track" className="block text-[10.5px] uppercase tracking-[0.16em] text-white/[0.52] mb-1.5">
                    Tracking Method
                  </label>
                  <select
                    id="cust-ex-track"
                    value={customTracking}
                    onChange={(e) => setCustomTracking(e.target.value as TrackingMethod)}
                    className="w-full rounded-[10px] bg-[#111113] border border-white/[0.12] px-3 py-2.5 text-[13.5px] text-[#f2f1ed] focus:border-white/[0.42] focus:outline-none"
                  >
                    <option value="weight_reps" className="bg-[#101012]">Weight + Reps</option>
                    <option value="reps" className="bg-[#101012]">Reps Only (Bodyweight)</option>
                    <option value="duration" className="bg-[#101012]">Timed Hold / Duration</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="cust-ex-diff" className="block text-[10.5px] uppercase tracking-[0.16em] text-white/[0.52] mb-1.5">
                    Difficulty
                  </label>
                  <select
                    id="cust-ex-diff"
                    value={customDifficulty}
                    onChange={(e) => setCustomDifficulty(e.target.value as DifficultyLevel)}
                    className="w-full rounded-[10px] bg-[#111113] border border-white/[0.12] px-3 py-2.5 text-[13.5px] text-[#f2f1ed] focus:border-white/[0.42] focus:outline-none"
                  >
                    <option value="beginner" className="bg-[#101012]">Beginner</option>
                    <option value="intermediate" className="bg-[#101012]">Intermediate</option>
                    <option value="advanced" className="bg-[#101012]">Advanced</option>
                  </select>
                </div>
              </div>

              {customError && (
                <div className="rounded-[10px] border border-white/[0.25] bg-white/[0.06] px-3.5 py-2 text-[12.5px] text-[#f2f1ed]">
                  {customError}
                </div>
              )}

              <div className="flex justify-end gap-2.5 pt-2">
                <button
                  type="button"
                  onClick={() => setShowCustomBuilder(false)}
                  className="kinetic-pill-smoked rounded-full px-4 py-2 text-[12.5px] text-[#dcdbd6] hover:text-white"
                >
                  Cancel
                </button>
                <button
                  type="submit"
                  className="kinetic-cta-bezel rounded-full p-[3px]"
                >
                  <span className="kinetic-cta-bezel-inner inline-flex items-center rounded-full px-5 py-2 text-[12.5px] font-medium text-[#0a0a09]">
                    Create & Add Exercise
                  </span>
                </button>
              </div>
            </form>
          ) : (
            <>
              {/* Search & Filter Controls */}
              <div className="space-y-3 shrink-0">
                <div className="relative">
                  <Search className="w-4 h-4 text-white/[0.42] absolute left-3.5 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    autoFocus
                    value={search}
                    onChange={(e) => setSearch(e.target.value)}
                    placeholder="Search movements or shorthand (e.g. bench, rdl, ohp, pulldown)..."
                    className="w-full rounded-[12px] bg-white/[0.04] border border-white/[0.12] pl-10 pr-3.5 py-2.5 text-[13.5px] text-[#f5f4f0] placeholder:text-white/[0.38] focus:border-white/[0.4] focus:bg-white/[0.06] focus:outline-none transition-colors"
                  />
                </div>

                <div className="flex flex-wrap gap-1.5">
                  {MUSCLE_QUICK_CHIPS.map((mg) => {
                    const active = muscleGroup === mg;
                    return (
                      <button
                        key={mg}
                        type="button"
                        onClick={() => setMuscleGroup(mg)}
                        className={`rounded-full px-3.5 py-1.5 text-[11.5px] transition-all min-h-[30px] ${
                          active
                            ? 'bg-gradient-to-b from-white to-[#e3e2dd] text-[#0a0a09] font-medium border border-white shadow-[0_2px_8px_rgba(255,255,255,0.14)]'
                            : 'kinetic-pill-smoked text-[#d8d7d1] hover:text-white'
                        }`}
                      >
                        {mg}
                      </button>
                    );
                  })}
                </div>

                <div className="grid grid-cols-2 sm:grid-cols-4 gap-2">
                  <select
                    aria-label="Filter by equipment"
                    value={equipment}
                    onChange={(e) => setEquipment(e.target.value)}
                    className="rounded-[10px] bg-[#111113] border border-white/[0.10] px-3 py-1.5 text-[12px] text-[#dcdbd6] focus:border-white/35 focus:outline-none"
                  >
                    {EQUIPMENT_FILTER_OPTIONS.map((eq) => (
                      <option key={eq} value={eq} className="bg-[#101012]">
                        {eq === 'All' ? 'All Equipment' : eq}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Filter by difficulty"
                    value={difficulty}
                    onChange={(e) => setDifficulty(e.target.value as DifficultyLevel | 'All')}
                    className="rounded-[10px] bg-[#111113] border border-white/[0.10] px-3 py-1.5 text-[12px] text-[#dcdbd6] capitalize focus:border-white/35 focus:outline-none"
                  >
                    {DIFFICULTY_OPTIONS.map((d) => (
                      <option key={d} value={d} className="bg-[#101012]">
                        {d === 'All' ? 'All Difficulty' : d}
                      </option>
                    ))}
                  </select>

                  <select
                    aria-label="Filter by movement pattern"
                    value={movementPattern}
                    onChange={(e) => setMovementPattern(e.target.value as MovementPattern | 'All')}
                    className="rounded-[10px] bg-[#111113] border border-white/[0.10] px-3 py-1.5 text-[12px] text-[#dcdbd6] capitalize focus:border-white/35 focus:outline-none"
                  >
                    {PATTERN_OPTIONS.map((p) => (
                      <option key={p} value={p} className="bg-[#101012]">
                        {p === 'All' ? 'All Patterns' : p}
                      </option>
                    ))}
                  </select>

                  <button
                    type="button"
                    onClick={() => setCustomOnly((v) => !v)}
                    className={`rounded-[10px] border px-3 py-1.5 text-[12px] transition-colors ${
                      customOnly
                        ? 'bg-white/[0.15] border-white/[0.45] text-white'
                        : 'bg-[#111113] border-white/[0.10] text-white/[0.56] hover:text-white'
                    }`}
                  >
                    Custom Only
                  </button>
                </div>
              </div>

              {/* Scrollable Exercise Results (Sleek Monochrome Scrollbar) */}
              <div className="flex-1 min-h-0 overflow-y-auto kinetic-scroll space-y-4 pr-1">
                {recommendedSubs.length > 0 && (
                  <div>
                    <div className="text-[10px] uppercase tracking-[0.2em] text-white/[0.62] mb-2">
                      Recommended Substitutions
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      {recommendedSubs.map((sub) => {
                        const anatomy = resolveExerciseAnatomy(sub.id, sub.name, sub.muscleGroup, exercises);
                        const primaryLabels = anatomy.primaryMuscles
                          .map((m) => ANATOMICAL_MUSCLES[m as AnatomicalMuscle]?.label || m)
                          .slice(0, 3)
                          .join(' · ');

                        return (
                          <button
                            key={sub.id}
                            type="button"
                            onClick={() => onSelectExercise(sub)}
                            className="text-left rounded-[12px] border border-white/[0.22] bg-white/[0.045] hover:bg-white/[0.09] hover:border-white/[0.38] px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors"
                          >
                            <div className="min-w-0">
                              <div className="text-[13.5px] font-medium text-[#f5f4f0] truncate">
                                {sub.name}
                              </div>
                              <div className="text-[11px] text-white/[0.52] truncate mt-0.5">
                                {sub.equipment} · {primaryLabels}
                              </div>
                            </div>
                            <span className="kinetic-pill-smoked rounded-full px-2.5 py-1 text-[11px] font-medium text-[#f2f1ed] shrink-0">
                              Swap
                            </span>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  {filtered.length === 0 ? (
                    <div className="py-10 text-center text-[13px] text-white/[0.52] border border-dashed border-white/[0.12] rounded-[12px]">
                      No matching movements found. Try clearing filters or creating a custom exercise.
                    </div>
                  ) : (
                    filtered.map((ex) => {
                      const anatomy = resolveExerciseAnatomy(ex.id, ex.name, ex.muscleGroup, exercises);
                      const primaryLabels = anatomy.primaryMuscles
                        .map((m) => ANATOMICAL_MUSCLES[m as AnatomicalMuscle]?.label || m)
                        .slice(0, 3)
                        .join(' · ');

                      return (
                        <div
                          key={ex.id}
                          className="rounded-[12px] border border-white/[0.09] bg-white/[0.025] hover:border-white/[0.24] hover:bg-white/[0.045] px-3.5 py-2.5 flex items-center justify-between gap-3 transition-colors"
                        >
                          <div className="min-w-0">
                            <div className="flex items-center gap-2">
                              <span className="text-[13.5px] font-normal text-[#f5f4f0] truncate">
                                {ex.name}
                              </span>
                              {ex.popularityRank === 1 && (
                                <span className="px-1.5 py-0.5 rounded-full border border-white/[0.14] bg-white/[0.05] text-[9px] uppercase tracking-[0.12em] text-white/[0.68]">
                                  Core
                                </span>
                              )}
                              {ex.isCustom && (
                                <span className="px-1.5 py-0.5 rounded-full bg-white/10 text-[9px] uppercase tracking-[0.12em] text-white/[0.72]">
                                  Custom
                                </span>
                              )}
                            </div>
                            <div className="text-[11.5px] font-light text-white/[0.5] mt-0.5 truncate">
                              {ex.muscleGroup} · {ex.equipment} · {primaryLabels}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => onSelectExercise(ex)}
                            className="kinetic-pill-smoked shrink-0 rounded-full px-3.5 py-1.5 text-[12px] font-normal text-[#f2f1ed] hover:text-white min-h-[34px]"
                          >
                            {mode === 'substitute' ? 'Swap' : 'Add'}
                          </button>
                        </div>
                      );
                    })
                  )}
                </div>
              </div>
            </>
          )}
        </KineticTile>
      </div>
    </div>
  );

  if (typeof document !== 'undefined') {
    return createPortal(modalNode, document.body);
  }
  return modalNode;
};
