import { useState } from 'react';
import { BedDouble, Dumbbell, Footprints, Loader2, Sparkles } from 'lucide-react';
import type { DayKey, DayPlan, WeeklySchedule } from '../types/fitness';
import {
  analyzeSplitHealth,
  DAY_NAMES,
  DAY_ORDER,
  DAY_SHORT_NAMES,
  PRESET_PROMPTS,
} from '../utils/planner';
import { parseJsonResponse } from '../utils/api';
import { DayInlineEditor } from './DayInlineEditor';
import { SplitHealthBar } from './SplitHealthBar';

interface WeeklyScheduleViewProps {
  schedule: WeeklySchedule;
  onUpdateSchedule: (next: WeeklySchedule) => void;
}

export function WeeklyScheduleView({ schedule, onUpdateSchedule }: WeeklyScheduleViewProps) {
  const [selectedDay, setSelectedDay] = useState<DayKey>('mon');
  const [showAiDrawer, setShowAiDrawer] = useState(false);
  const [prompt, setPrompt] = useState('');
  const [isGenerating, setIsGenerating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const health = analyzeSplitHealth(schedule);

  const handleUpdateDay = (updated: DayPlan) => {
    onUpdateSchedule({
      ...schedule,
      [updated.dayKey]: updated,
    });
  };

  const handleRegenerate = async () => {
    const trimmed = prompt.trim();
    if (!trimmed) return;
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
        onUpdateSchedule(data.schedule);
        setShowAiDrawer(false);
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Failed to regenerate schedule.');
    } finally {
      setIsGenerating(false);
    }
  };

  return (
    <div className="mx-auto w-full max-w-4xl px-4 pt-6 pb-20 sm:px-6">
      <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold tracking-tight text-[#161618] sm:text-2xl dark:text-[#F5F5F5]">
            Weekly Schedule Template
          </h1>
          <p className="mt-0.5 text-sm text-[#5A5755] dark:text-[#9D9795]">
            Edit any day’s exercises, cardio, or rest assignment. Changes sync immediately with your AI coach.
          </p>
        </div>

        <button
          type="button"
          onClick={() => setShowAiDrawer((v) => !v)}
          className="inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-neutral-300 bg-[#F7F7F8] px-4 py-2 text-xs font-semibold text-[#161618] transition-colors hover:border-[#DAAA00] dark:border-[#CEB888]/30 dark:bg-[#161618] dark:text-[#CEB888] dark:hover:border-[#DAAA00] whitespace-nowrap shrink-0"
        >
          <Sparkles className="h-4 w-4 text-[#DAAA00]" />
          <span>{showAiDrawer ? 'Close AI Regenerator' : 'Regenerate with AI'}</span>
        </button>
      </div>

      {showAiDrawer && (
        <div className="mb-6 rounded-2xl border border-neutral-200 bg-[#F7F7F8] p-4 sm:p-5 dark:border-[#CEB888]/20 dark:bg-[#161618]">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-2">
            <span className="text-xs font-semibold text-[#161618] dark:text-[#F5F5F5]">
              Describe your updated weekly split
            </span>
            <div className="flex flex-wrap gap-1.5">
              {PRESET_PROMPTS.map((preset) => (
                <button
                  key={preset.id}
                  type="button"
                  onClick={() => setPrompt(preset.prompt)}
                  className="rounded-lg border border-neutral-300 bg-white px-2.5 py-1 text-xs font-medium text-[#161618] hover:border-[#DAAA00] dark:border-[#CEB888]/25 dark:bg-[#1F1F23] dark:text-[#CEB888]"
                >
                  {preset.label}
                </button>
              ))}
            </div>
          </div>

          <textarea
            rows={2}
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="e.g., Upper Lower 4 days with 30m cycling Wed/Sat and rest Sun"
            className="w-full rounded-xl border border-neutral-300 bg-white px-3.5 py-2.5 text-sm text-[#161618] placeholder:text-[#9D9795] focus:border-[#DAAA00] focus:outline-none dark:border-white/15 dark:bg-[#0B0B0C] dark:text-[#F5F5F5]"
          />

          {error && (
            <div className="mt-2 text-xs text-red-500">{error}</div>
          )}

          <div className="mt-3 flex justify-end">
            <button
              type="button"
              disabled={!prompt.trim() || isGenerating}
              onClick={handleRegenerate}
              className="inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#DAAA00] px-4 py-2 text-xs font-semibold text-black hover:bg-[#c59a00] disabled:opacity-50"
            >
              {isGenerating && <Loader2 className="h-3.5 w-3.5 animate-spin" />}
              <span>Replace Weekly Template</span>
            </button>
          </div>
        </div>
      )}

      {/* 7-Day Grid */}
      <div className="mb-5 grid grid-cols-1 gap-2.5 sm:grid-cols-2 lg:grid-cols-7">
        {DAY_ORDER.map((key) => {
          const day = schedule[key];
          const isSelected = selectedDay === key;

          return (
            <button
              key={key}
              type="button"
              onClick={() => setSelectedDay(key)}
              aria-label={`Select ${DAY_NAMES[key]}`}
              className={`flex min-h-[116px] flex-col justify-between rounded-xl border p-3 text-left transition-colors ${
                isSelected
                  ? 'border-[#DAAA00] bg-[#DAAA00]/10 dark:border-[#DAAA00] dark:bg-[#1F1F23]'
                  : 'border-neutral-200 bg-[#F7F7F8] hover:border-[#CEB888] dark:border-[#CEB888]/20 dark:bg-[#161618]'
              }`}
            >
              <div className="flex w-full items-center justify-between">
                <span className="text-xs font-semibold text-[#5A5755] dark:text-[#9D9795]">
                  {DAY_SHORT_NAMES[key]}
                </span>
                {day.isRestDay ? (
                  <BedDouble className="h-3.5 w-3.5 text-[#9A8048] dark:text-[#CEB888]" />
                ) : day.exercises.length > 0 ? (
                  <Dumbbell className="h-3.5 w-3.5 text-[#DAAA00]" />
                ) : (
                  <Footprints className="h-3.5 w-3.5 text-[#CEB888]" />
                )}
              </div>

              <div className="mt-2">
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
              </div>
            </button>
          );
        })}
      </div>

      {/* Inline Editor */}
      <div className="mb-5">
        <DayInlineEditor
          day={schedule[selectedDay]}
          onChange={handleUpdateDay}
        />
      </div>

      <SplitHealthBar health={health} />
    </div>
  );
}
