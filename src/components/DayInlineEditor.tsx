import { useState } from 'react';
import { BedDouble, Dumbbell, Footprints, Plus, Trash2, X } from 'lucide-react';
import type { CardioSession, DayPlan, ExerciseCategory, ExerciseItem } from '../types/fitness';
import { DAY_NAMES } from '../utils/planner';

interface DayInlineEditorProps {
  day: DayPlan;
  onChange: (updated: DayPlan) => void;
  onClose?: () => void;
}

const CATEGORIES: Array<{ value: ExerciseCategory; label: string }> = [
  { value: 'push', label: 'Push' },
  { value: 'pull', label: 'Pull' },
  { value: 'heavy_lower', label: 'Heavy Lower' },
  { value: 'legs', label: 'Legs' },
  { value: 'upper', label: 'Upper' },
  { value: 'accessory', label: 'Accessory' },
  { value: 'core', label: 'Core' },
];

export function DayInlineEditor({ day, onChange, onClose }: DayInlineEditorProps) {
  const [newExName, setNewExName] = useState('');
  const [newExSets, setNewExSets] = useState('3');
  const [newExReps, setNewExReps] = useState('8-10');
  const [newExCategory, setNewExCategory] = useState<ExerciseCategory>('push');

  const handleToggleRestDay = (makeRest: boolean) => {
    if (makeRest) {
      onChange({
        ...day,
        isRestDay: true,
        label: day.label && day.label !== '' ? day.label : 'Rest & Recovery',
        exercises: [],
        cardio: null,
      });
    } else {
      onChange({
        ...day,
        isRestDay: false,
        label: day.label === 'Rest & Recovery' ? 'Training Session' : day.label,
      });
    }
  };

  const handleAddExercise = () => {
    const trimmed = newExName.trim();
    if (!trimmed) return;
    const nextItem: ExerciseItem = {
      id: `${day.dayKey}_${Date.now()}`,
      name: trimmed,
      sets: Math.max(1, Math.min(10, Number(newExSets) || 3)),
      targetReps: newExReps.trim() || '8-12',
      category: newExCategory,
    };
    onChange({
      ...day,
      isRestDay: false,
      label: day.label || 'Lifting Session',
      exercises: [...day.exercises, nextItem],
    });
    setNewExName('');
  };

  const handleUpdateExercise = (id: string, patch: Partial<ExerciseItem>) => {
    onChange({
      ...day,
      exercises: day.exercises.map((ex) => (ex.id === id ? { ...ex, ...patch } : ex)),
    });
  };

  const handleRemoveExercise = (id: string) => {
    onChange({
      ...day,
      exercises: day.exercises.filter((ex) => ex.id !== id),
    });
  };

  const handleToggleCardio = () => {
    if (day.cardio) {
      onChange({ ...day, cardio: null });
    } else {
      const nextCardio: CardioSession = {
        id: `${day.dayKey}_cardio_${Date.now()}`,
        type: 'Incline Treadmill Walk',
        durationMinutes: 20,
        intensity: 'easy',
      };
      onChange({
        ...day,
        isRestDay: false,
        label: day.label || 'Conditioning',
        cardio: nextCardio,
      });
    }
  };

  const handleUpdateCardio = (patch: Partial<CardioSession>) => {
    if (!day.cardio) return;
    onChange({
      ...day,
      cardio: { ...day.cardio, ...patch },
    });
  };

  return (
    <div className="rounded-2xl border border-neutral-300 bg-white p-4 sm:p-5 dark:border-[#CEB888]/30 dark:bg-[#161618]">
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-neutral-200 pb-3 dark:border-white/10">
        <div>
          <h3 className="text-base font-semibold text-[#161618] dark:text-[#F5F5F5]">
            Edit {DAY_NAMES[day.dayKey]}
          </h3>
          <p className="text-xs text-[#5A5755] dark:text-[#9D9795]">
            Assign lifting exercises, cardio conditioning, or mark as a Rest Day.
          </p>
        </div>

        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={() => handleToggleRestDay(!day.isRestDay)}
            className={`inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border px-3 py-1.5 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
              day.isRestDay
                ? 'border-[#DAAA00] bg-[#DAAA00] text-black'
                : 'border-neutral-300 bg-transparent text-[#161618] hover:border-[#CEB888] dark:border-white/15 dark:text-[#F5F5F5]'
            }`}
          >
            <BedDouble className="h-3.5 w-3.5" />
            <span>{day.isRestDay ? 'Rest Day Active' : 'Mark as Rest Day'}</span>
          </button>

          {onClose && (
            <button
              type="button"
              onClick={onClose}
              aria-label={`Close ${DAY_NAMES[day.dayKey]} editor`}
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[#5A5755] hover:bg-neutral-100 hover:text-[#161618] dark:text-[#9D9795] dark:hover:bg-white/10 dark:hover:text-[#F5F5F5]"
            >
              <X className="h-4 w-4" />
            </button>
          )}
        </div>
      </div>

      <div className="mt-4 space-y-4">
        <div>
          <label
            htmlFor={`day-label-${day.dayKey}`}
            className="mb-1.5 block text-xs font-medium text-[#5A5755] dark:text-[#9D9795]"
          >
            Session Title
          </label>
          <input
            id={`day-label-${day.dayKey}`}
            type="text"
            value={day.label}
            onChange={(e) => onChange({ ...day, label: e.target.value })}
            placeholder={day.isRestDay ? 'Rest & Recovery' : 'e.g., Push Day or Upper Strength'}
            className="w-full rounded-xl border border-neutral-300 bg-[#F7F7F8] px-3.5 py-2.5 text-sm text-[#161618] placeholder:text-[#9D9795] focus:border-[#DAAA00] focus:outline-none dark:border-white/15 dark:bg-[#1F1F23] dark:text-[#F5F5F5]"
          />
        </div>

        {!day.isRestDay && (
          <>
            {/* Lifting Block Editor */}
            <div className="space-y-2.5">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#161618] dark:text-[#CEB888]">
                  <Dumbbell className="h-3.5 w-3.5" />
                  <span>Lifting Exercises ({day.exercises.length})</span>
                </div>
              </div>

              {day.exercises.length > 0 && (
                <div className="divide-y divide-neutral-200 rounded-xl border border-neutral-200 bg-[#F7F7F8] dark:divide-white/10 dark:border-white/10 dark:bg-[#1F1F23]">
                  {day.exercises.map((ex) => (
                    <div
                      key={ex.id}
                      className="flex flex-wrap items-center gap-2 px-3 py-2.5 sm:flex-nowrap"
                    >
                      <input
                        type="text"
                        aria-label="Exercise name"
                        value={ex.name}
                        onChange={(e) => handleUpdateExercise(ex.id, { name: e.target.value })}
                        className="min-w-0 flex-1 rounded-lg border border-transparent bg-transparent px-2 py-1.5 text-sm font-medium text-[#161618] focus:border-[#DAAA00] focus:bg-white focus:outline-none dark:text-[#F5F5F5] dark:focus:bg-[#161618]"
                      />
                      <div className="flex items-center gap-1.5">
                        <input
                          type="number"
                          min={1}
                          max={10}
                          aria-label={`Sets for ${ex.name}`}
                          value={ex.sets}
                          onChange={(e) =>
                            handleUpdateExercise(ex.id, {
                              sets: Math.max(1, Math.min(10, Number(e.target.value) || 1)),
                            })
                          }
                          className="w-14 rounded-lg border border-neutral-300 bg-white px-2 py-1.5 text-center font-mono text-xs tabular-nums text-[#161618] focus:border-[#DAAA00] focus:outline-none dark:border-white/15 dark:bg-[#161618] dark:text-[#F5F5F5]"
                        />
                        <span className="text-xs text-[#9D9795]">×</span>
                        <input
                          type="text"
                          aria-label={`Target reps for ${ex.name}`}
                          value={ex.targetReps}
                          onChange={(e) =>
                            handleUpdateExercise(ex.id, { targetReps: e.target.value })
                          }
                          className="w-20 rounded-lg border border-neutral-300 bg-white px-2 py-1.5 text-center font-mono text-xs tabular-nums text-[#161618] focus:border-[#DAAA00] focus:outline-none dark:border-white/15 dark:bg-[#161618] dark:text-[#F5F5F5]"
                        />
                        <button
                          type="button"
                          onClick={() => handleRemoveExercise(ex.id)}
                          aria-label={`Remove ${ex.name}`}
                          className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-[#9D9795] hover:bg-red-500/10 hover:text-red-500"
                        >
                          <Trash2 className="h-3.5 w-3.5" />
                        </button>
                      </div>
                    </div>
                  ))}
                </div>
              )}

              {/* Add exercise row */}
              <div className="flex flex-wrap items-center gap-2">
                <input
                  type="text"
                  value={newExName}
                  onChange={(e) => setNewExName(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      handleAddExercise();
                    }
                  }}
                  placeholder="Add exercise (e.g., Barbell Back Squat)"
                  aria-label="New exercise name"
                  className="min-w-[180px] flex-1 rounded-xl border border-neutral-300 bg-[#F7F7F8] px-3 py-2 text-sm text-[#161618] placeholder:text-[#9D9795] focus:border-[#DAAA00] focus:outline-none dark:border-white/15 dark:bg-[#1F1F23] dark:text-[#F5F5F5]"
                />
                <input
                  type="number"
                  min={1}
                  max={10}
                  value={newExSets}
                  onChange={(e) => setNewExSets(e.target.value)}
                  aria-label="New exercise sets"
                  className="w-16 rounded-xl border border-neutral-300 bg-[#F7F7F8] px-2.5 py-2 text-center font-mono text-sm tabular-nums text-[#161618] focus:border-[#DAAA00] focus:outline-none dark:border-white/15 dark:bg-[#1F1F23] dark:text-[#F5F5F5]"
                />
                <input
                  type="text"
                  value={newExReps}
                  onChange={(e) => setNewExReps(e.target.value)}
                  aria-label="New exercise target reps"
                  placeholder="8-10"
                  className="w-20 rounded-xl border border-neutral-300 bg-[#F7F7F8] px-2.5 py-2 text-center font-mono text-sm tabular-nums text-[#161618] focus:border-[#DAAA00] focus:outline-none dark:border-white/15 dark:bg-[#1F1F23] dark:text-[#F5F5F5]"
                />
                <select
                  value={newExCategory}
                  onChange={(e) => setNewExCategory(e.target.value as ExerciseCategory)}
                  aria-label="New exercise category"
                  className="rounded-xl border border-neutral-300 bg-[#F7F7F8] px-2.5 py-2 text-xs text-[#161618] focus:border-[#DAAA00] focus:outline-none dark:border-white/15 dark:bg-[#1F1F23] dark:text-[#F5F5F5]"
                >
                  {CATEGORIES.map((c) => (
                    <option key={c.value} value={c.value}>
                      {c.label}
                    </option>
                  ))}
                </select>
                <button
                  type="button"
                  onClick={handleAddExercise}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#DAAA00] px-3.5 py-2 text-xs font-semibold text-black hover:bg-[#c59a00] whitespace-nowrap shrink-0"
                >
                  <Plus className="h-3.5 w-3.5" />
                  <span>Add Exercise</span>
                </button>
              </div>
            </div>

            {/* Cardio Block Editor */}
            <div className="border-t border-neutral-200 pt-3 dark:border-white/10">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-1.5 text-xs font-semibold text-[#161618] dark:text-[#CEB888]">
                  <Footprints className="h-3.5 w-3.5" />
                  <span>Cardio Session</span>
                </div>
                <button
                  type="button"
                  onClick={handleToggleCardio}
                  className="text-xs font-medium text-[#9A8048] hover:underline dark:text-[#CEB888]"
                >
                  {day.cardio ? 'Remove Cardio' : '+ Add Cardio'}
                </button>
              </div>

              {day.cardio && (
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <input
                    type="text"
                    aria-label="Cardio type"
                    value={day.cardio.type}
                    onChange={(e) => handleUpdateCardio({ type: e.target.value })}
                    placeholder="e.g., 5k Run or Incline Walk"
                    className="min-w-[180px] flex-1 rounded-xl border border-neutral-300 bg-[#F7F7F8] px-3 py-2 text-sm text-[#161618] focus:border-[#DAAA00] focus:outline-none dark:border-white/15 dark:bg-[#1F1F23] dark:text-[#F5F5F5]"
                  />
                  <div className="flex items-center gap-1.5">
                    <input
                      type="number"
                      min={5}
                      max={180}
                      aria-label="Cardio duration in minutes"
                      value={day.cardio.durationMinutes}
                      onChange={(e) =>
                        handleUpdateCardio({
                          durationMinutes: Math.max(5, Math.min(180, Number(e.target.value) || 20)),
                        })
                      }
                      className="w-20 rounded-xl border border-neutral-300 bg-[#F7F7F8] px-2.5 py-2 text-center font-mono text-sm tabular-nums text-[#161618] focus:border-[#DAAA00] focus:outline-none dark:border-white/15 dark:bg-[#1F1F23] dark:text-[#F5F5F5]"
                    />
                    <span className="text-xs text-[#9D9795]">min</span>
                  </div>
                  <select
                    aria-label="Cardio intensity"
                    value={day.cardio.intensity || 'moderate'}
                    onChange={(e) =>
                      handleUpdateCardio({
                        intensity: e.target.value as 'easy' | 'moderate' | 'vigorous',
                      })
                    }
                    className="rounded-xl border border-neutral-300 bg-[#F7F7F8] px-2.5 py-2 text-xs text-[#161618] focus:border-[#DAAA00] focus:outline-none dark:border-white/15 dark:bg-[#1F1F23] dark:text-[#F5F5F5]"
                  >
                    <option value="easy">Easy</option>
                    <option value="moderate">Moderate</option>
                    <option value="vigorous">Vigorous</option>
                  </select>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
