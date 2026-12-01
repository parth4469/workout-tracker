import React, { useState } from 'react';
import {
  Search,
  Plus,
  BookOpen,
  Edit2,
  Trash2,
  Dumbbell,
  Clock,
  CheckCircle,
} from 'lucide-react';
import { Exercise, MuscleGroup, ExerciseType, TrackingMethod, Workout } from '../types/workout';
import { storageService } from '../services/storageService';
import { overloadEngine } from '../services/overloadEngine';
import { Button, Badge, Modal, Input, EmptyState } from '../components/ui';
import { ExerciseIcon } from '../components/ExerciseIcon';
import { BodyAnatomy } from '../components/BodyAnatomy';
import { anatomyEngine, ANATOMICAL_MUSCLES } from '../services/anatomyEngine';
import { Activity } from 'lucide-react';

interface ExerciseLibraryPageProps {
  exercises: Exercise[];
  allWorkouts: Workout[];
  onRefreshExercises: () => void;
}

export const ExerciseLibraryPage: React.FC<ExerciseLibraryPageProps> = ({
  exercises,
  allWorkouts,
  onRefreshExercises,
}) => {
  const [selectedMuscle, setSelectedMuscle] = useState<string>('All');
  const [searchQuery, setSearchQuery] = useState('');

  // Modal State for Add / Edit Exercise
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [editingExercise, setEditingExercise] = useState<Exercise | null>(null);
  const [inspectingExercise, setInspectingExercise] = useState<Exercise | null>(null);

  // Form State
  const [formName, setFormName] = useState('');
  const [formMuscle, setFormMuscle] = useState<MuscleGroup>('Chest');
  const [formType, setFormType] = useState<ExerciseType>('bodyweight');
  const [formTracking, setFormTracking] = useState<TrackingMethod>('reps');
  const [formEquipment, setFormEquipment] = useState('Bodyweight');
  const [formRequiresWeight, setFormRequiresWeight] = useState(false);
  const [formRequiresReps, setFormRequiresReps] = useState(true);
  const [formRequiresDuration, setFormRequiresDuration] = useState(false);
  const [formHasTimer, setFormHasTimer] = useState(false);
  const [formNotes, setFormNotes] = useState('');

  const muscleGroups: (MuscleGroup | 'All')[] = [
    'All',
    'Chest',
    'Back',
    'Shoulders',
    'Biceps',
    'Triceps',
    'Legs',
    'Core',
    'Cardio',
  ];

  const filteredExercises = exercises.filter(ex => {
    const matchesCategory = selectedMuscle === 'All' || ex.muscleGroup === selectedMuscle;
    const matchesSearch =
      ex.name.toLowerCase().includes(searchQuery.toLowerCase()) ||
      ex.equipment.toLowerCase().includes(searchQuery.toLowerCase()) ||
      (ex.notes || '').toLowerCase().includes(searchQuery.toLowerCase());
    return matchesCategory && matchesSearch;
  });

  const handleOpenAddModal = () => {
    setEditingExercise(null);
    setFormName('');
    setFormMuscle('Chest');
    setFormType('bodyweight');
    setFormTracking('reps');
    setFormEquipment('Bodyweight');
    setFormRequiresWeight(false);
    setFormRequiresReps(true);
    setFormRequiresDuration(false);
    setFormHasTimer(false);
    setFormNotes('');
    setIsModalOpen(true);
  };

  const handleOpenEditModal = (ex: Exercise) => {
    setEditingExercise(ex);
    setFormName(ex.name);
    setFormMuscle(ex.muscleGroup);
    setFormType(ex.type);
    setFormTracking(ex.trackingMethod);
    setFormEquipment(ex.equipment);
    setFormRequiresWeight(ex.requiresWeight);
    setFormRequiresReps(ex.requiresReps);
    setFormRequiresDuration(ex.requiresDuration);
    setFormHasTimer(ex.hasTimer);
    setFormNotes(ex.notes || '');
    setIsModalOpen(true);
  };

  const handleSaveExercise = (e: React.FormEvent) => {
    e.preventDefault();
    if (!formName.trim()) {
      alert('Please enter an exercise name.');
      return;
    }

    if (editingExercise) {
      storageService.updateExercise(editingExercise.id, {
        name: formName.trim(),
        muscleGroup: formMuscle,
        type: formType,
        trackingMethod: formTracking,
        equipment: formEquipment.trim(),
        requiresWeight: formRequiresWeight,
        requiresReps: formRequiresReps,
        requiresDuration: formRequiresDuration,
        hasTimer: formHasTimer,
        notes: formNotes.trim(),
      });
    } else {
      storageService.addCustomExercise({
        name: formName.trim(),
        muscleGroup: formMuscle,
        type: formType,
        trackingMethod: formTracking,
        equipment: formEquipment.trim(),
        requiresWeight: formRequiresWeight,
        requiresReps: formRequiresReps,
        requiresDuration: formRequiresDuration,
        hasTimer: formHasTimer,
        notes: formNotes.trim(),
      });
    }

    onRefreshExercises();
    setIsModalOpen(false);
  };

  const handleDeleteExercise = (id: string, name: string) => {
    if (confirm(`Are you sure you want to delete "${name}"?`)) {
      storageService.deleteExercise(id);
      onRefreshExercises();
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-8">
      {/* 1. Header & New Movement CTA */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-neutral-900">
        <div className="space-y-1">
          <div className="text-[11px] font-mono uppercase tracking-widest text-neutral-500">
            Movement Directory
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-white">
            Exercise Library
          </h1>
          <p className="text-xs sm:text-sm text-neutral-400 max-w-xl">
            Pre-loaded biomechanical movements across all major muscle groups with configurable weights, reps, and hold timers.
          </p>
        </div>

        <Button
          variant="primary"
          size="sm"
          icon={<Plus className="w-4 h-4 text-black" />}
          onClick={handleOpenAddModal}
        >
          New Movement
        </Button>
      </section>

      {/* 2. Search & Category Filters */}
      <section className="space-y-3">
        <Input
          icon={<Search className="w-4 h-4" />}
          value={searchQuery}
          onChange={e => setSearchQuery(e.target.value)}
          placeholder="Filter movements by name, equipment, or notes..."
        />

        <div className="flex items-center gap-1.5 overflow-x-auto pb-1 scrollbar-none">
          {muscleGroups.map(group => (
            <button
              key={group}
              onClick={() => setSelectedMuscle(group)}
              className={`px-3 py-1.5 rounded-lg text-xs font-mono transition-colors whitespace-nowrap cursor-pointer ${
                selectedMuscle === group
                  ? 'bg-white text-black font-semibold'
                  : 'bg-neutral-900/90 text-neutral-400 hover:text-white hover:bg-neutral-800'
              }`}
            >
              {group}
            </button>
          ))}
        </div>
      </section>

      {/* 3. Exercises Grid */}
      <section>
        {filteredExercises.length > 0 ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3">
            {filteredExercises.map(ex => {
              const lastPerf = overloadEngine.getLastPerformance(ex.id, allWorkouts);
              const anatomy = anatomyEngine.getExerciseAnatomy(ex.id, ex.name, ex.muscleGroup);

              return (
                <div
                  key={ex.id}
                  className="p-4 rounded-xl border border-neutral-800 bg-[#0c0c0e] hover:border-neutral-700 transition-colors flex flex-col justify-between space-y-3"
                >
                  <div className="space-y-2">
                    <div className="flex items-start justify-between gap-2">
                      <div className="flex items-start gap-2.5">
                        <div className="mt-0.5 w-8 h-8 rounded-lg bg-neutral-900 border border-neutral-850 flex items-center justify-center text-neutral-300 shrink-0">
                          <ExerciseIcon exerciseId={ex.id} exerciseName={ex.name} muscleGroup={ex.muscleGroup} className="w-4 h-4" />
                        </div>
                        <div>
                          <h3 className="font-semibold text-sm text-white">{ex.name}</h3>
                          <div className="text-[11px] font-mono text-neutral-500 mt-0.5">
                            {ex.equipment} • {ex.trackingMethod.replace('_', ' ')}
                          </div>
                        </div>
                      </div>
                      <Badge variant="outline" size="sm">
                        {ex.muscleGroup}
                      </Badge>
                    </div>

                    {/* Anatomical Targets */}
                    <div className="flex flex-wrap items-center gap-1 text-[10px] font-mono">
                      <span className="text-emerald-400 font-semibold mr-0.5">Target:</span>
                      {anatomy.primaryMuscles.slice(0, 3).map(m => (
                        <span key={m} className="px-1.5 py-0.2 rounded bg-neutral-950 border border-neutral-850 text-neutral-300">
                          {ANATOMICAL_MUSCLES[m]?.label || m}
                        </span>
                      ))}
                    </div>

                    {lastPerf && (
                      <div className="text-[11px] font-mono text-neutral-400 pt-1 border-t border-neutral-900">
                        Last: {lastPerf.setsSummary}
                      </div>
                    )}
                  </div>

                  <div className="flex items-center justify-between pt-2 border-t border-neutral-900">
                    <button
                      type="button"
                      onClick={() => setInspectingExercise(ex)}
                      className="text-[10px] font-mono text-emerald-400 hover:text-emerald-300 transition-colors flex items-center gap-1 cursor-pointer"
                    >
                      <Activity className="w-3 h-3" />
                      <span>Anatomy</span>
                    </button>
                    <div className="flex items-center gap-1">
                      <Button
                        variant="ghost"
                        size="xs"
                        icon={<Edit2 className="w-3 h-3" />}
                        onClick={() => handleOpenEditModal(ex)}
                        title="Edit movement"
                      >
                        Edit
                      </Button>
                      {ex.isCustom && (
                        <Button
                          variant="ghost"
                          size="xs"
                          className="text-neutral-500 hover:text-rose-400"
                          icon={<Trash2 className="w-3 h-3" />}
                          onClick={() => handleDeleteExercise(ex.id, ex.name)}
                          title="Delete custom movement"
                        />
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <EmptyState
            title="No Movements Found"
            description="No exercises match your search query or selected muscle category."
            actionText="Clear Filters"
            onAction={() => {
              setSelectedMuscle('All');
              setSearchQuery('');
            }}
          />
        )}
      </section>

      {/* Add / Edit Exercise Modal */}
      <Modal
        isOpen={isModalOpen}
        onClose={() => setIsModalOpen(false)}
        title={editingExercise ? 'Edit Movement' : 'Add Movement'}
        description="Configure exercise name, muscle targeting, and tracking parameters"
        maxWidth="md"
      >
        <form onSubmit={handleSaveExercise} className="space-y-4 pt-2">
          <Input
            label="Exercise Name"
            value={formName}
            onChange={e => setFormName(e.target.value)}
            placeholder="e.g. Incline Dumbbell Press"
            required
            autoFocus
          />

          <div className="grid grid-cols-2 gap-3">
            <div>
              <label className="text-[11px] font-mono uppercase tracking-wider text-neutral-400 block mb-1.5">
                Target Muscle
              </label>
              <select
                value={formMuscle}
                onChange={e => setFormMuscle(e.target.value as MuscleGroup)}
                className="w-full bg-neutral-950 border border-neutral-800 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-neutral-500"
              >
                {muscleGroups.filter(g => g !== 'All').map(g => (
                  <option key={g} value={g}>
                    {g}
                  </option>
                ))}
              </select>
            </div>

            <Input
              label="Equipment"
              value={formEquipment}
              onChange={e => setFormEquipment(e.target.value)}
              placeholder="e.g. Dumbbell, Barbell"
            />
          </div>

          <div className="space-y-2 pt-2 border-t border-neutral-900">
            <span className="text-[11px] font-mono uppercase tracking-wider text-neutral-400 block">
              Required Tracking Inputs
            </span>
            <div className="grid grid-cols-2 gap-2 text-xs font-mono">
              <label className="flex items-center gap-2 cursor-pointer text-neutral-300">
                <input
                  type="checkbox"
                  checked={formRequiresWeight}
                  onChange={e => setFormRequiresWeight(e.target.checked)}
                  className="rounded border-neutral-800 bg-neutral-900 text-white focus:ring-0"
                />
                <span>Requires Weight</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-neutral-300">
                <input
                  type="checkbox"
                  checked={formRequiresReps}
                  onChange={e => setFormRequiresReps(e.target.checked)}
                  className="rounded border-neutral-800 bg-neutral-900 text-white focus:ring-0"
                />
                <span>Requires Reps</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-neutral-300">
                <input
                  type="checkbox"
                  checked={formRequiresDuration}
                  onChange={e => setFormRequiresDuration(e.target.checked)}
                  className="rounded border-neutral-800 bg-neutral-900 text-white focus:ring-0"
                />
                <span>Requires Duration</span>
              </label>
              <label className="flex items-center gap-2 cursor-pointer text-neutral-300">
                <input
                  type="checkbox"
                  checked={formHasTimer}
                  onChange={e => setFormHasTimer(e.target.checked)}
                  className="rounded border-neutral-800 bg-neutral-900 text-white focus:ring-0"
                />
                <span>Show Stopwatch</span>
              </label>
            </div>
          </div>

          <Input
            label="Movement Notes (Optional)"
            value={formNotes}
            onChange={e => setFormNotes(e.target.value)}
            placeholder="e.g. 45 degree angle, pause at bottom"
          />

          <Button type="submit" variant="primary" size="md" className="w-full">
            Save Movement
          </Button>
        </form>
      </Modal>

      {/* Movement Anatomy Inspection Modal */}
      <Modal
        isOpen={!!inspectingExercise}
        onClose={() => setInspectingExercise(null)}
        title={inspectingExercise ? inspectingExercise.name : 'Movement Anatomy'}
        description="Targeted muscular recruitment & biomechanical activation pattern"
        maxWidth="md"
      >
        {inspectingExercise && (() => {
          const anatomy = anatomyEngine.getExerciseAnatomy(
            inspectingExercise.id,
            inspectingExercise.name,
            inspectingExercise.muscleGroup
          );
          return (
            <div className="space-y-4 pt-1">
              <div className="flex items-center justify-between p-3 rounded-xl bg-neutral-950 border border-neutral-850 text-xs font-mono">
                <div>
                  <span className="text-neutral-500 text-[10px] uppercase">Pattern:</span>{' '}
                  <span className="text-white font-semibold uppercase">{anatomy.movementPattern || 'Standard'}</span>
                </div>
                <div>
                  <span className="text-neutral-500 text-[10px] uppercase">Category:</span>{' '}
                  <span className="text-emerald-400 font-semibold">{inspectingExercise.muscleGroup}</span>
                </div>
              </div>

              <BodyAnatomy
                primaryMuscles={anatomy.primaryMuscles}
                secondaryMuscles={anatomy.secondaryMuscles}
                mode="interactive"
              />
            </div>
          );
        })()}
      </Modal>
    </div>
  );
};
