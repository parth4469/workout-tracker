import React, { useState } from 'react';
import {
  Layers,
  Calendar,
  Plus,
  Play,
  Edit2,
  Trash2,
  Check,
  ChevronDown,
  ChevronUp,
} from 'lucide-react';
import {
  WorkoutTemplate,
  WeeklySchedule,
  DayOfWeek,
  ScheduleActionType,
  Exercise,
  WorkoutTemplateExercise,
} from '../types/workout';
import { storageService } from '../services/storageService';
import { Button, Badge, Modal, Input } from '../components/ui';

interface WeeklySchedulePageProps {
  schedule: WeeklySchedule;
  templates: WorkoutTemplate[];
  exercises: Exercise[];
  onStartWorkoutWithTemplate: (templateId?: string, customName?: string) => void;
  onRefreshData: () => void;
}

export const WeeklySchedulePage: React.FC<WeeklySchedulePageProps> = ({
  schedule,
  templates,
  exercises,
  onStartWorkoutWithTemplate,
  onRefreshData,
}) => {
  const [activeTab, setActiveTab] = useState<'schedule' | 'templates'>('schedule');
  const [scheduleState, setScheduleState] = useState<WeeklySchedule>(schedule);
  const [savedSuccess, setSavedSuccess] = useState(false);

  // Template Modal State
  const [isTemplateModalOpen, setIsTemplateModalOpen] = useState(false);
  const [editingTemplate, setEditingTemplate] = useState<WorkoutTemplate | null>(null);
  const [templateName, setTemplateName] = useState('');
  const [templateDesc, setTemplateDesc] = useState('');
  const [templateCategory, setTemplateCategory] = useState<'full_body' | 'upper' | 'lower' | 'cardio' | 'custom'>('custom');
  const [templateExercises, setTemplateExercises] = useState<WorkoutTemplateExercise[]>([]);
  const [selectedExIdToAdd, setSelectedExIdToAdd] = useState('');

  const daysList: DayOfWeek[] = [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
    'Sunday',
  ];

  const handleUpdateScheduleDay = (
    day: DayOfWeek,
    field: string,
    value: unknown
  ) => {
    setScheduleState(prev => {
      const currentDay = prev.days[day];
      const updatedDay = {
        ...currentDay,
        [field]: value,
      };

      if (field === 'templateId') {
        const foundT = templates.find(t => t.id === value);
        updatedDay.templateName = foundT?.name || '';
      }

      return {
        ...prev,
        days: {
          ...prev.days,
          [day]: updatedDay,
        },
      };
    });
  };

  const handleSaveSchedule = () => {
    storageService.saveWeeklySchedule(scheduleState);
    onRefreshData();
    setSavedSuccess(true);
    setTimeout(() => setSavedSuccess(false), 2000);
  };

  const handleOpenAddTemplate = () => {
    setEditingTemplate(null);
    setTemplateName('');
    setTemplateDesc('');
    setTemplateCategory('custom');
    setTemplateExercises([]);
    setIsTemplateModalOpen(true);
  };

  const handleOpenEditTemplate = (tmpl: WorkoutTemplate) => {
    setEditingTemplate(tmpl);
    setTemplateName(tmpl.name);
    setTemplateDesc(tmpl.description || '');
    setTemplateCategory(tmpl.category || 'custom');
    setTemplateExercises([...tmpl.exercises]);
    setIsTemplateModalOpen(true);
  };

  const handleAddExerciseToTemplate = () => {
    if (!selectedExIdToAdd) return;
    const baseEx = exercises.find(e => e.id === selectedExIdToAdd);
    if (!baseEx) return;

    const newTe: WorkoutTemplateExercise = {
      exerciseId: baseEx.id,
      exerciseName: baseEx.name,
      muscleGroup: baseEx.muscleGroup,
      targetSets: 3,
      targetReps: baseEx.requiresReps ? 12 : undefined,
      targetWeight: baseEx.requiresWeight ? 0 : undefined,
      targetDuration: baseEx.requiresDuration ? 60 : undefined,
      restTime: 60,
    };

    setTemplateExercises(prev => [...prev, newTe]);
    setSelectedExIdToAdd('');
  };

  const handleUpdateTemplateExercise = (
    idx: number,
    field: keyof WorkoutTemplateExercise,
    value: unknown
  ) => {
    setTemplateExercises(prev => {
      const updated = [...prev];
      updated[idx] = {
        ...updated[idx],
        [field]: value,
      };
      return updated;
    });
  };

  const handleRemoveTemplateExercise = (idx: number) => {
    setTemplateExercises(prev => prev.filter((_, i) => i !== idx));
  };

  const handleSaveTemplateModal = () => {
    if (!templateName.trim()) {
      alert('Please enter a template name.');
      return;
    }

    const templateToSave: WorkoutTemplate = {
      id: editingTemplate ? editingTemplate.id : `template-${Date.now()}`,
      name: templateName.trim(),
      description: templateDesc.trim(),
      category: templateCategory,
      exercises: templateExercises,
    };

    storageService.saveTemplate(templateToSave);
    onRefreshData();
    setIsTemplateModalOpen(false);
  };

  const handleDeleteTemplate = (id: string) => {
    if (confirm('Are you sure you want to delete this template?')) {
      storageService.deleteTemplate(id);
      onRefreshData();
    }
  };

  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-8 space-y-10">
      {/* 1. Header & Tab Navigation */}
      <section className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 pb-6 border-b border-neutral-900">
        <div className="space-y-1">
          <div className="text-[11px] font-mono uppercase tracking-widest text-neutral-500">
            Planning & Architecture
          </div>
          <h1 className="text-3xl font-semibold tracking-tight text-white">
            Schedule & Templates
          </h1>
        </div>

        <div className="flex items-center gap-1 p-1 rounded-lg border border-neutral-800 bg-neutral-950">
          <button
            onClick={() => setActiveTab('schedule')}
            className={`px-3 py-1.5 rounded-md text-xs font-mono transition-colors cursor-pointer ${
              activeTab === 'schedule'
                ? 'bg-neutral-800 text-white font-semibold'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            Weekly Blueprint
          </button>
          <button
            onClick={() => setActiveTab('templates')}
            className={`px-3 py-1.5 rounded-md text-xs font-mono transition-colors cursor-pointer ${
              activeTab === 'templates'
                ? 'bg-neutral-800 text-white font-semibold'
                : 'text-neutral-400 hover:text-white'
            }`}
          >
            Templates ({templates.length})
          </button>
        </div>
      </section>

      {/* ======================================================== */}
      {/* TAB 1: WEEKLY BLUEPRINT SCHEDULE */}
      {/* ======================================================== */}
      {activeTab === 'schedule' && (
        <section className="space-y-6">
          <div className="p-5 rounded-xl border border-neutral-800 bg-[#0c0c0e] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-sm font-semibold text-white">Recurring Weekly Schedule Blueprint</h2>
              <p className="text-xs text-neutral-400 mt-0.5">
                Days assigned to a template will automatically appear on your calendar as scheduled training sessions.
              </p>
            </div>

            <div className="flex items-center gap-3">
              <label className="flex items-center gap-2 cursor-pointer text-xs font-mono text-neutral-300 select-none">
                <input
                  type="checkbox"
                  checked={scheduleState.repeatWeekly}
                  onChange={e => setScheduleState({ ...scheduleState, repeatWeekly: e.target.checked })}
                  className="rounded border-neutral-700 bg-neutral-900 text-white focus:ring-0"
                />
                <span>Repeat Weekly</span>
              </label>

              <Button variant="primary" size="sm" onClick={handleSaveSchedule}>
                {savedSuccess ? 'Saved' : 'Save Blueprint'}
              </Button>
            </div>
          </div>

          {/* 7 Days Row Grid */}
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-7 gap-3">
            {daysList.map(dayName => {
              const cfg = scheduleState.days[dayName];

              return (
                <div
                  key={dayName}
                  className="p-4 rounded-xl border border-neutral-800 bg-[#0c0c0e] flex flex-col justify-between space-y-3"
                >
                  <div>
                    <div className="flex items-center justify-between pb-2 border-b border-neutral-900">
                      <span className="font-semibold text-xs text-white">{dayName}</span>
                      <Badge variant="outline" size="sm">
                        {cfg.action}
                      </Badge>
                    </div>

                    <div className="space-y-2 mt-3 font-mono">
                      <div>
                        <label className="text-[10px] text-neutral-500 uppercase tracking-wider block">Action</label>
                        <select
                          value={cfg.action}
                          onChange={e =>
                            handleUpdateScheduleDay(dayName, 'action', e.target.value as ScheduleActionType)
                          }
                          className="w-full bg-[#09090b] border border-neutral-800 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:border-neutral-500 mt-1"
                        >
                          <option value="template">Workout Template</option>
                          <option value="rest">Rest Day</option>
                          <option value="recovery">Recovery Day</option>
                          <option value="optional">Optional Workout</option>
                          <option value="none">No Plan</option>
                        </select>
                      </div>

                      {(cfg.action === 'template' || cfg.action === 'optional') && (
                        <div>
                          <label className="text-[10px] text-neutral-500 uppercase tracking-wider block">Template</label>
                          <select
                            value={cfg.templateId || ''}
                            onChange={e => handleUpdateScheduleDay(dayName, 'templateId', e.target.value)}
                            className="w-full bg-[#09090b] border border-neutral-800 rounded-lg px-2 py-1.5 text-xs text-white focus:outline-none focus:border-neutral-500 mt-1"
                          >
                            <option value="">-- Choose Template --</option>
                            {templates.map(t => (
                              <option key={t.id} value={t.id}>
                                {t.name}
                              </option>
                            ))}
                          </select>
                        </div>
                      )}

                      <div>
                        <label className="text-[10px] text-neutral-500 uppercase tracking-wider block">Notes</label>
                        <input
                          type="text"
                          value={cfg.notes || ''}
                          onChange={e => handleUpdateScheduleDay(dayName, 'notes', e.target.value)}
                          placeholder="e.g. Focus on chest"
                          className="w-full bg-[#09090b] border border-neutral-800 rounded-lg px-2 py-1 text-[11px] text-neutral-300 placeholder:text-neutral-600 focus:outline-none focus:border-neutral-500 mt-1"
                        />
                      </div>
                    </div>
                  </div>

                  {cfg.action === 'template' && cfg.templateId && (
                    <Button
                      variant="secondary"
                      size="xs"
                      className="w-full justify-center"
                      icon={<Play className="w-3 h-3 fill-current" />}
                      onClick={() => onStartWorkoutWithTemplate(cfg.templateId, cfg.templateName)}
                    >
                      Start Session
                    </Button>
                  )}
                </div>
              );
            })}
          </div>
        </section>
      )}

      {/* ======================================================== */}
      {/* TAB 2: WORKOUT TEMPLATES MANAGER */}
      {/* ======================================================== */}
      {activeTab === 'templates' && (
        <section className="space-y-6">
          <div className="flex items-center justify-between pb-3 border-b border-neutral-900">
            <div>
              <h2 className="text-sm font-semibold text-white">Preset & Custom Training Templates</h2>
              <p className="text-xs text-neutral-500">Reusable workout programs configured with exercises and targets</p>
            </div>
            <Button
              variant="primary"
              size="sm"
              icon={<Plus className="w-3.5 h-3.5 text-black" />}
              onClick={handleOpenAddTemplate}
            >
              Create Template
            </Button>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4">
            {templates.map(tmpl => (
              <div
                key={tmpl.id}
                className="p-5 rounded-xl border border-neutral-800 bg-[#0c0c0e] flex flex-col justify-between space-y-4"
              >
                <div className="space-y-3">
                  <div className="flex items-start justify-between gap-2">
                    <div>
                      <h3 className="text-base font-semibold text-white">{tmpl.name}</h3>
                      {tmpl.description && (
                        <p className="text-xs text-neutral-400 mt-0.5">{tmpl.description}</p>
                      )}
                    </div>
                    <Badge variant="outline" size="sm">
                      {tmpl.category || 'Custom'}
                    </Badge>
                  </div>

                  {/* Exercise Targets Summary */}
                  <div className="space-y-1.5 pt-2 border-t border-neutral-900 font-mono text-xs">
                    {tmpl.exercises.slice(0, 4).map((te, idx) => (
                      <div key={idx} className="flex items-center justify-between text-neutral-400">
                        <span className="truncate max-w-[180px]">{te.exerciseName}</span>
                        <span className="text-neutral-500 text-[11px]">
                          {te.targetSets} sets {te.targetReps ? `× ${te.targetReps}` : ''}
                        </span>
                      </div>
                    ))}
                    {tmpl.exercises.length > 4 && (
                      <div className="text-[10px] text-neutral-500 pt-0.5">
                        +{tmpl.exercises.length - 4} more exercises
                      </div>
                    )}
                  </div>
                </div>

                <div className="flex items-center gap-2 pt-3 border-t border-neutral-900">
                  <Button
                    variant="primary"
                    size="sm"
                    className="flex-1 justify-center"
                    icon={<Play className="w-3.5 h-3.5 fill-black" />}
                    onClick={() => onStartWorkoutWithTemplate(tmpl.id, tmpl.name)}
                  >
                    Start Session
                  </Button>
                  <Button
                    variant="secondary"
                    size="sm"
                    icon={<Edit2 className="w-3.5 h-3.5" />}
                    onClick={() => handleOpenEditTemplate(tmpl)}
                    title="Edit Template"
                  >
                    Edit
                  </Button>
                  {!tmpl.isDefault && (
                    <Button
                      variant="ghost"
                      size="sm"
                      className="text-neutral-500 hover:text-rose-400"
                      icon={<Trash2 className="w-3.5 h-3.5" />}
                      onClick={() => handleDeleteTemplate(tmpl.id)}
                      title="Delete Template"
                    />
                  )}
                </div>
              </div>
            ))}
          </div>
        </section>
      )}

      {/* Template Modal (Add / Edit) */}
      <Modal
        isOpen={isTemplateModalOpen}
        onClose={() => setIsTemplateModalOpen(false)}
        title={editingTemplate ? 'Edit Workout Template' : 'Create Workout Template'}
        description="Configure target exercises, target sets, and recovery times"
        maxWidth="xl"
      >
        <div className="space-y-4 pt-2">
          <Input
            label="Template Name"
            value={templateName}
            onChange={e => setTemplateName(e.target.value)}
            placeholder="e.g. UPPER BODY HYPERTROPHY"
            autoFocus
          />

          <Input
            label="Description (Optional)"
            value={templateDesc}
            onChange={e => setTemplateDesc(e.target.value)}
            placeholder="e.g. Chest, shoulders, back volume focus"
          />

          <div>
            <label className="text-[11px] font-mono uppercase tracking-wider text-neutral-400 block mb-1.5">
              Category
            </label>
            <select
              value={templateCategory}
              onChange={e => setTemplateCategory(e.target.value as unknown as typeof templateCategory)}
              className="w-full bg-neutral-950 border border-neutral-800 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-neutral-500"
            >
              <option value="full_body">Full Body</option>
              <option value="upper">Upper Body</option>
              <option value="lower">Lower Body</option>
              <option value="cardio">Cardio & Core</option>
              <option value="custom">Custom</option>
            </select>
          </div>

          {/* Add Exercise Selector to Template */}
          <div className="pt-3 border-t border-neutral-900 space-y-2">
            <label className="text-xs font-mono text-neutral-300 block">Exercises in Template</label>
            <div className="flex gap-2">
              <select
                value={selectedExIdToAdd}
                onChange={e => setSelectedExIdToAdd(e.target.value)}
                className="flex-1 bg-neutral-950 border border-neutral-800 rounded-lg p-2 text-xs text-white focus:outline-none focus:border-neutral-500"
              >
                <option value="">-- Add Movement to Template --</option>
                {exercises.map(ex => (
                  <option key={ex.id} value={ex.id}>
                    {ex.name} ({ex.muscleGroup})
                  </option>
                ))}
              </select>
              <Button
                variant="secondary"
                size="sm"
                icon={<Plus className="w-3.5 h-3.5" />}
                onClick={handleAddExerciseToTemplate}
              >
                Add
              </Button>
            </div>

            {/* List of Exercises configured in template */}
            <div className="space-y-2 max-h-60 overflow-y-auto pr-1 pt-1 font-mono text-xs">
              {templateExercises.map((te, idx) => (
                <div
                  key={idx}
                  className="p-3 rounded-lg border border-neutral-900 bg-neutral-950 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
                >
                  <div className="flex-1">
                    <div className="font-semibold text-white">{te.exerciseName}</div>
                    <div className="text-[10px] text-neutral-500">{te.muscleGroup}</div>
                  </div>

                  <div className="flex items-center gap-2">
                    <div className="flex items-center gap-1">
                      <span className="text-[10px] text-neutral-500">Sets:</span>
                      <input
                        type="number"
                        min="1"
                        value={te.targetSets}
                        onChange={e =>
                          handleUpdateTemplateExercise(idx, 'targetSets', parseInt(e.target.value, 10) || 1)
                        }
                        className="w-12 bg-[#09090b] border border-neutral-800 rounded px-1.5 py-0.5 text-center text-white"
                      />
                    </div>

                    {te.targetReps !== undefined && (
                      <div className="flex items-center gap-1">
                        <span className="text-[10px] text-neutral-500">Reps:</span>
                        <input
                          type="number"
                          min="1"
                          value={te.targetReps}
                          onChange={e =>
                            handleUpdateTemplateExercise(idx, 'targetReps', parseInt(e.target.value, 10) || 1)
                          }
                          className="w-12 bg-[#09090b] border border-neutral-800 rounded px-1.5 py-0.5 text-center text-white"
                        />
                      </div>
                    )}

                    <button
                      onClick={() => handleRemoveTemplateExercise(idx)}
                      className="p-1 text-neutral-500 hover:text-rose-400 transition-colors ml-2"
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          </div>

          <Button variant="primary" size="md" className="w-full" onClick={handleSaveTemplateModal}>
            Save Template
          </Button>
        </div>
      </Modal>
    </div>
  );
};
