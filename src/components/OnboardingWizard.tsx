import { useState } from 'react';
import { ArrowRight, BedDouble, Dumbbell, Footprints, Loader2, RotateCcw, Sparkles } from 'lucide-react';
import type { DailyWorkoutLog, DayKey, DayPlan, WeeklySchedule } from '../types/fitness';
import {
  analyzeSplitHealth,
  countPlannedDays,
  createEmptySchedule,
  createSeedScheduleAndLogs,
  DAY_NAMES,
  DAY_ORDER,
  DAY_SHORT_NAMES,
  isDayPlanned,
  isScheduleComplete,
  PRESET_PROMPTS,
} from '../utils/planner';
import { parseJsonResponse } from '../utils/api';
import { DayInlineEditor } from './DayInlineEditor';
import { SplitHealthBar } from './SplitHealthBar';

interface OnboardingWizardProps {
  onComplete: (schedule: WeeklySchedule, demoLogs?: Record<string, DailyWorkoutLog>) => void;
}

export function OnboardingWizard({ onComplete }: OnboardingWizardProps) {
  const [prompt, setPrompt] = useState('');
  const [schedule, setSchedule] = useState<WeeklySchedule>(() => createEmptySchedule());
  const [demoLogs, setDemoLogs] = useState<Record<string, DailyWorkoutLog> | undefined>(undefined);
  const [selectedDay, setSelectedDay] = useState<DayKey | null>(null);
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const plannedCount = countPlannedDays(schedule);
  const complete = isScheduleComplete(schedule);
  const health = analyzeSplitHealth(schedule);

  const handleGenerateWeek = async () => {
    const trimmed = prompt.trim();
    if (!trimmed) {
      setError('Describe your weekly split, cardio, and rest days first, or click a preset above.');
      return;
    }
    setError(null);
    setIsGenerating(true);

    try {
      const res = await fetch('/api/plan/generate', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ prompt: trimmed }),
      });
      const data = await parseJsonResponse<{ schedule?: WeeklySchedule }>(res);
      if (data.schedule) {
        setSchedule(data.schedule);
        setDemoLogs(undefined);
        setSelectedDay(null);
      }
    } catch (err) {
      setError(
        err instanceof Error
          ? err.message
          : 'Failed to generate schedule. You can still plan each day manually below.'
      );
    } finally {
      setIsGenerating(false);
    }
  };

  const handleUpdateDay = (updated: DayPlan) => {
    setSchedule((prev) => ({
      ...prev,
      [updated.dayKey]: updated,
    }));
  };

  const handleLoadDemoWeek = () => {
    const seed = createSeedScheduleAndLogs(new Date());
    setSchedule(seed.schedule);
    setDemoLogs(seed.logsHistory);
    setSelectedDay(null);
    setError(null);
  };

  return (
    <div className="min-h-screen bg-white text-[#161618] dark:bg-[#0B0B0C] dark:text-[#F5F5F5]">
      <div className="mx-auto max-w-4xl px-4 py-8 sm:px-6 sm:py-12">
        {/* Header */}
        <div className="mb-8 space-y-2">
          <div className="text-xs font-semibold tracking-wide text-[#9A8048] dark:text-[#CEB888]">
            BoilerFit · Weekly Plan Setup
          </div>
          <h1 className="text-2xl font-bold tracking-tight text-balance sm:text-3xl">
            Build your 7-day split, cardio, and rest schedule
          </h1>
          <p className="max-w-2xl text-sm leading-relaxed text-[#5A5755] dark:text-[#9D9795]">
            Your AI coach uses this weekly blueprint to track progressive overload, pace recovery,
            and suggest evidence-backed adjustments. Fill all 7 days (Monday–Sunday) to launch.
          </p>
        </div>

        {/* Natural-Language AI Builder */}
        <section className="mb-6 rounded-2xl border border-neutral-200 bg-[#F7F7F8] p-4 sm:p-6 dark:border-[#CEB888]/20 dark:bg-[#161618]">
          <div className="mb-3 flex flex-wrap items-center justify-between gap-2">
            <label
              htmlFor="split-prompt-input"
              className="text-sm font-semibold text-[#161618] dark:text-[#F5F5F5]"
            >
              Describe your training week in plain English
            </label>
            <div className="flex flex-wrap items-center gap-1.5">
              {PRESET_PROMPTS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => {
                    setPrompt(preset.prompt);
                    setError(null);
                  }}
                  className="min-h-[32px] rounded-lg border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-[#161618] transition-colors hover:border-[#DAAA00] dark:border-[#CEB888]/25 dark:bg-[#1F1F23] dark:text-[#CEB888] dark:hover:border-[#DAAA00] whitespace-nowrap shrink-0"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <textarea
            id="split-prompt-input"
            rows={3}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder='e.g., "PPL Mon–Sat with 20m incline walk Tue/Thu, rest Sun" or "ULUL with 5k runs Wed/Sat, rest Sun"'
            className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-3 text-sm text-[#161618] placeholder:text-[#9D9795] focus:border-[#DAAA00] focus:outline-none dark:border-white/15 dark:bg-[#0B0B0C] dark:text-[#F5F5F5]"
          />

          {error && (
            <div
              role="alert"
              className="mt-3 rounded-xl border border-red-500/30 bg-red-500/10 px-3.5 py-2.5 text-xs text-red-600 dark:text-red-300"
            >
              {error}
            </div>
          )}

          <div className="mt-3 flex flex-wrap items-center justify-between gap-3">
            <span className="text-xs text-[#5A5755] dark:text-[#9D9795]">
              Generates lifting exercises, sets, reps, cardio, and rest days.
            </span>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={handleLoadDemoWeek}
                disabled={isGenerating}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl border border-neutral-300 bg-white px-4 py-2.5 text-sm font-medium text-[#161618] transition-colors hover:border-[#DAAA00] disabled:opacity-60 dark:border-[#CEB888]/30 dark:bg-[#1F1F23] dark:text-[#CEB888] dark:hover:border-[#DAAA00] whitespace-nowrap shrink-0"
              >
                <RotateCcw className="h-4 w-4" />
                <span>Load Demo Week</span>
              </button>
              <button
                type="button"
                onClick={handleGenerateWeek}
                disabled={isGenerating}
                className="inline-flex min-h-[44px] items-center gap-2 rounded-xl bg-[#DAAA00] px-5 py-2.5 text-sm font-semibold text-black transition-colors hover:bg-[#c59a00] disabled:opacity-60 whitespace-nowrap shrink-0"
              >
                {isGenerating ? (
                  <>
                    <Loader2 className="h-4 w-4 animate-spin" />
                    <span>Generating Week...</span>
                  </>
                ) : (
                  <>
                    <Sparkles className="h-4 w-4" />
                    <span>Generate My Week</span>
                  </>
                )}
              </button>
            </div>
          </div>
        </section>

        {/* Interactive 7-Day Calendar Grid */}
        <section className="mb-5 space-y-3">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-[#161618] dark:text-[#F5F5F5]">
              7-Day Schedule (Click any day to customize)
            </h2>
            <span className="font-mono text-xs tabular-nums text-[#5A5755] dark:text-[#CEB888]">
              {plannedCount} / 7 Days Planned
            </span>
          </div>

          <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-7">
            {DAY_ORDER.map((dayKey) => {
              const day = schedule[dayKey];
              const planned = isDayPlanned(day);
              const isSelected = selectedDay === dayKey;

              return (
                <button
                  key={dayKey}
                  type="button"
                  onClick={() => setSelectedDay(isSelected ? null : dayKey)}
                  aria-expanded={isSelected}
                  aria-label={`Edit ${DAY_NAMES[dayKey]}: ${
                    planned ? day.label || (day.isRestDay ? 'Rest Day' : 'Planned') : 'Unplanned'
                  }`}
                  className={`flex min-h-[116px] flex-col justify-between rounded-xl border p-3 text-left transition-colors ${
                    isSelected
                      ? 'border-[#DAAA00] bg-[#DAAA00]/10 dark:border-[#DAAA00] dark:bg-[#1F1F23]'
                      : planned
                        ? 'border-neutral-300 bg-[#F7F7F8] hover:border-[#CEB888] dark:border-[#CEB888]/25 dark:bg-[#161618] dark:hover:border-[#CEB888]/60'
                        : 'border-dashed border-neutral-300 bg-transparent hover:border-[#CEB888] dark:border-white/15 dark:hover:border-[#CEB888]/40'
                  }`}
                >
                  <div className="flex w-full items-center justify-between">
                    <span className="text-xs font-semibold text-[#5A5755] dark:text-[#9D9795]">
                      {DAY_SHORT_NAMES[dayKey]}
                    </span>
                    {day.isRestDay && (
                      <BedDouble className="h-3.5 w-3.5 text-[#9A8048] dark:text-[#CEB888]" />
                    )}
                    {!day.isRestDay && day.exercises.length > 0 && (
                      <Dumbbell className="h-3.5 w-3.5 text-[#DAAA00]" />
                    )}
                    {!day.isRestDay && day.exercises.length === 0 && day.cardio && (
                      <Footprints className="h-3.5 w-3.5 text-[#CEB888]" />
                    )}
                  </div>

                  <div className="mt-2">
                    {planned ? (
                      <>
                        <div className="line-clamp-2 text-xs font-semibold text-[#161618] dark:text-[#F5F5F5]">
                          {day.label || (day.isRestDay ? 'Rest Day' : 'Workout')}
                        </div>
                        <div className="mt-1.5 text-[11px] text-[#5A5755] dark:text-[#9D9795]">
                          {day.isRestDay
                            ? 'Rest Day'
                            : [
                                day.exercises.length > 0 ? `${day.exercises.length} lifts` : null,
                                day.cardio ? `${day.cardio.durationMinutes}m cardio` : null,
                              ]
                                .filter(Boolean)
                                .join(' · ')}
                        </div>
                      </>
                    ) : (
                      <div className="text-xs text-[#9D9795]">Tap to assign</div>
                    )}
                  </div>
                </button>
              );
            })}
          </div>
        </section>

        {/* Inline Editor */}
        {selectedDay && (
          <div className="mb-5">
            <DayInlineEditor
              day={schedule[selectedDay]}
              onChange={handleUpdateDay}
              onClose={() => setSelectedDay(null)}
            />
          </div>
        )}

        {/* Live Split Health Check */}
        <div className="mb-6">
          <SplitHealthBar health={health} />
        </div>

        {/* Strict Gate Footer */}
        <div className="rounded-2xl border border-neutral-200 bg-[#F7F7F8] p-4 sm:p-5 dark:border-[#CEB888]/20 dark:bg-[#161618]">
          <div className="mb-3 flex items-center justify-between text-xs font-medium">
            <span className="text-[#5A5755] dark:text-[#9D9795]">
              {complete
                ? 'All 7 days planned — ready to start training'
                : `Plan all 7 days to unlock your coach (${7 - plannedCount} remaining)`}
            </span>
            <span className="font-mono font-semibold tabular-nums text-[#161618] dark:text-[#DAAA00]">
              {plannedCount} / 7 Days Planned
            </span>
          </div>

          <div className="mb-4 h-2 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-white/10">
            <div
              className="h-full rounded-full bg-[#DAAA00] transition-all duration-300"
              style={{ width: `${Math.round((plannedCount / 7) * 100)}%` }}
            />
          </div>

          <div className="flex justify-end">
            <button
              type="button"
              disabled={!complete}
              onClick={() => onComplete(schedule, demoLogs)}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 rounded-xl bg-[#DAAA00] px-6 py-3 text-sm font-semibold text-black transition-colors hover:bg-[#c59a00] disabled:cursor-not-allowed disabled:bg-neutral-300 disabled:text-neutral-500 sm:w-auto dark:disabled:bg-white/10 dark:disabled:text-[#9D9795]"
            >
              <span>Finish Setup &amp; Launch App</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
