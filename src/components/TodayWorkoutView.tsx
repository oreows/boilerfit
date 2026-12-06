import {
  BedDouble,
  Check,
  Dumbbell,
  Footprints,
  MessageSquarePlus,
  Sparkles,
} from 'lucide-react';
import type {
  DailyWorkoutLog,
  DayKey,
  DayPlan,
  RecoveryChecklist,
  WeeklySchedule,
} from '../types/fitness';
import {
  DAY_NAMES,
  DAY_ORDER,
  DAY_SHORT_NAMES,
  getDayCompletionStats,
  getLastSessionForExercise,
} from '../utils/planner';

interface TodayWorkoutViewProps {
  schedule: WeeklySchedule;
  todayKey: DayKey;
  selectedDayKey: DayKey;
  weekDates: Record<DayKey, string>;
  todayOverrides: Record<string, DayPlan>;
  logsHistory: Record<string, DailyWorkoutLog>;
  onSelectDay: (dayKey: DayKey) => void;
  onUpdateSet: (
    dateStr: string,
    dayPlan: DayPlan,
    exerciseId: string,
    setIndex: number,
    patch: { weight?: string; reps?: string; completed?: boolean },
    exerciseName: string
  ) => void;
  onToggleCardio: (dateStr: string, dayPlan: DayPlan) => void;
  onToggleRecoveryItem: (
    dateStr: string,
    dayPlan: DayPlan,
    item: keyof RecoveryChecklist
  ) => void;
  onAskAiForExercise: (exerciseName: string) => void;
  onQuickPrompt: (prompt: string) => void;
}

const RECOVERY_ITEMS: Array<{
  key: keyof RecoveryChecklist;
  title: string;
  subtitle: string;
}> = [
  { key: 'hydration', title: 'Hydration Target', subtitle: '2.5–3.5 L water + electrolytes' },
  { key: 'protein', title: 'Protein Target', subtitle: '1.6–2.2 g/kg lean body mass' },
  { key: 'mobility', title: '10-min Mobility Flow', subtitle: 'Hips, thoracic spine, and shoulders' },
  { key: 'sleep', title: 'Sleep Goal (7.5–9h)', subtitle: 'Consistent wind-down window tonight' },
];

export function TodayWorkoutView({
  schedule,
  todayKey,
  selectedDayKey,
  weekDates,
  todayOverrides,
  logsHistory,
  onSelectDay,
  onUpdateSet,
  onToggleCardio,
  onToggleRecoveryItem,
  onAskAiForExercise,
  onQuickPrompt,
}: TodayWorkoutViewProps) {
  const selectedDate = weekDates[selectedDayKey];
  const dayPlan = todayOverrides[selectedDate] ?? schedule[selectedDayKey];
  const dayLog = logsHistory[selectedDate];
  const stats = getDayCompletionStats(dayPlan, dayLog);
  const isToday = selectedDayKey === todayKey;

  const quickPrompts = dayPlan.isRestDay
    ? [
        'Best 10-minute mobility flow for recovery days?',
        'What does research say about sleep and muscle protein synthesis?',
        'Should I do light Zone 2 walking on my rest day?',
      ]
    : [
        'Swap an exercise for a joint-friendly option',
        'What does research say about creatine timing?',
        'How should I space cardio and leg day?',
      ];

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pt-4 pb-36 sm:px-6 sm:pt-6">
      {/* 7-Day Week Strip */}
      <div
        aria-label="7-Day week strip"
        className="mb-6 grid grid-cols-7 gap-1.5 rounded-2xl border border-neutral-200 bg-[#F7F7F8] p-1.5 dark:border-[#CEB888]/20 dark:bg-[#161618]"
      >
        {DAY_ORDER.map((key) => {
          const dDate = weekDates[key];
          const dPlan = todayOverrides[dDate] ?? schedule[key];
          const dStats = getDayCompletionStats(dPlan, logsHistory[dDate]);
          const active = key === selectedDayKey;
          const isCurrentDay = key === todayKey;
          const dayNum = dDate.split('-')[2];

          return (
            <button
              key={key}
              type="button"
              onClick={() => onSelectDay(key)}
              aria-current={active ? 'date' : undefined}
              className={`flex min-h-[56px] flex-col items-center justify-center rounded-xl px-1 py-1.5 text-center transition-colors ${
                active
                  ? 'bg-[#DAAA00] text-black'
                  : 'text-[#5A5755] hover:bg-neutral-200/70 hover:text-[#161618] dark:text-[#9D9795] dark:hover:bg-white/8 dark:hover:text-[#F5F5F5]'
              }`}
            >
              <span className="text-[11px] font-semibold leading-none">
                {DAY_SHORT_NAMES[key]}
              </span>
              <span className="mt-1 font-mono text-xs font-bold tabular-nums leading-none">
                {dayNum}
              </span>
              <span className="mt-1 flex h-3 items-center justify-center">
                {dStats.isCompleted ? (
                  <Check className={`h-3 w-3 ${active ? 'text-black' : 'text-[#DAAA00]'}`} />
                ) : isCurrentDay ? (
                  <span
                    className={`text-[9px] font-semibold uppercase tracking-tight ${
                      active ? 'text-black/80' : 'text-[#9A8048] dark:text-[#CEB888]'
                    }`}
                  >
                    Today
                  </span>
                ) : null}
              </span>
            </button>
          );
        })}
      </div>

      {/* Today's Workout Card */}
      <section className="rounded-2xl border border-neutral-200 bg-[#F7F7F8] p-4 sm:p-6 dark:border-[#CEB888]/20 dark:bg-[#161618]">
        {/* Header + Live Completion Bar */}
        <div className="mb-5">
          <div className="flex flex-wrap items-baseline justify-between gap-2">
            <div>
              <div className="text-xs font-medium text-[#5A5755] dark:text-[#CEB888]">
                {DAY_NAMES[selectedDayKey]}
                {isToday ? ' · Today' : ''}
                {todayOverrides[selectedDate] ? ' · Custom Today Override' : ''}
              </div>
              <h1 className="mt-0.5 text-xl font-bold tracking-tight text-[#161618] sm:text-2xl dark:text-[#F5F5F5]">
                {dayPlan.label || (dayPlan.isRestDay ? 'Rest & Recovery' : 'Training Session')}
              </h1>
            </div>

            <div className="font-mono text-xs font-semibold tabular-nums text-[#161618] dark:text-[#DAAA00]">
              {stats.completedUnits} / {stats.totalUnits}{' '}
              {dayPlan.isRestDay ? 'Habits' : 'Targets'} ({stats.percent}%)
            </div>
          </div>

          {/* Rush Gold Completion Bar */}
          <div className="mt-3 h-2 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-white/10">
            <div
              data-testid="workout-progress-bar"
              className="h-full rounded-full bg-[#DAAA00] transition-all duration-300"
              style={{ width: `${stats.percent}%` }}
            />
          </div>
        </div>

        {/* Rest Day Mode vs Workout Mode */}
        {dayPlan.isRestDay ? (
          <div className="space-y-4">
            <div className="flex items-center gap-2 text-sm font-semibold text-[#161618] dark:text-[#CEB888]">
              <BedDouble className="h-4 w-4" />
              <span>Recovery Checklist</span>
            </div>

            <div className="divide-y divide-neutral-200 overflow-hidden rounded-xl border border-neutral-200 bg-white dark:divide-white/10 dark:border-white/10 dark:bg-[#1F1F23]">
              {RECOVERY_ITEMS.map((item) => {
                const checked = Boolean(dayLog?.recoveryChecklist?.[item.key]);
                return (
                  <button
                    key={item.key}
                    type="button"
                    role="checkbox"
                    aria-checked={checked}
                    onClick={() => onToggleRecoveryItem(selectedDate, dayPlan, item.key)}
                    className="flex min-h-[60px] w-full items-center justify-between gap-3 px-4 py-3 text-left transition-colors hover:bg-neutral-50 dark:hover:bg-white/5"
                  >
                    <div>
                      <div
                        className={`text-sm font-semibold ${
                          checked
                            ? 'text-[#5A5755] line-through dark:text-[#9D9795]'
                            : 'text-[#161618] dark:text-[#F5F5F5]'
                        }`}
                      >
                        {item.title}
                      </div>
                      <div className="text-xs text-[#5A5755] dark:text-[#9D9795]">
                        {item.subtitle}
                      </div>
                    </div>

                    <div
                      className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-xl border transition-colors ${
                        checked
                          ? 'border-[#DAAA00] bg-[#DAAA00] text-black'
                          : 'border-neutral-300 bg-transparent dark:border-white/20'
                      }`}
                    >
                      {checked && <Check className="h-5 w-5 stroke-[2.5]" />}
                    </div>
                  </button>
                );
              })}
            </div>
          </div>
        ) : (
          <div className="space-y-6">
            {/* Lifting Block */}
            {dayPlan.exercises.length > 0 && (
              <div className="space-y-4">
                <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-[#5A5755] dark:text-[#CEB888]">
                  <Dumbbell className="h-3.5 w-3.5" />
                  <span>Lifting Block · {dayPlan.exercises.length} Exercises</span>
                </div>

                <div className="space-y-4">
                  {dayPlan.exercises.map((ex) => {
                    const exLog = dayLog?.exercises?.[ex.id];
                    const lastSession = getLastSessionForExercise(
                      ex.name,
                      selectedDate,
                      logsHistory
                    );

                    return (
                      <div
                        key={ex.id}
                        className="rounded-xl border border-neutral-200 bg-white p-3.5 sm:p-4 dark:border-white/10 dark:bg-[#1F1F23]"
                      >
                        <div className="mb-3 flex items-start justify-between gap-3">
                          <div>
                            <h2 className="text-sm font-bold text-[#161618] sm:text-base dark:text-[#F5F5F5]">
                              {ex.name}
                            </h2>
                            <div className="mt-0.5 flex flex-wrap items-center gap-x-2 gap-y-0.5 text-xs text-[#5A5755] dark:text-[#9D9795]">
                              <span className="font-mono tabular-nums whitespace-nowrap">
                                {ex.sets} sets × {ex.targetReps} reps
                              </span>
                              {lastSession.length > 0 && lastSession[0].weight && (
                                <span className="font-mono tabular-nums text-[#9D9795] whitespace-nowrap">
                                  · Last: {lastSession[0].weight} × {lastSession[0].reps || ex.targetReps}
                                </span>
                              )}
                            </div>
                          </div>

                          <button
                            type="button"
                            onClick={() => onAskAiForExercise(ex.name)}
                            aria-label={`Ask AI about ${ex.name}`}
                            className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-neutral-300 px-2.5 py-1.5 text-xs font-medium text-[#161618] transition-colors hover:border-[#DAAA00] dark:border-[#CEB888]/25 dark:text-[#CEB888] dark:hover:border-[#DAAA00] whitespace-nowrap shrink-0"
                          >
                            <MessageSquarePlus className="h-3.5 w-3.5" />
                            <span>Ask AI</span>
                          </button>
                        </div>

                        {/* Set Rows (Mobile-First One-Handed Gym UX) */}
                        <div className="space-y-2">
                          <div className="grid grid-cols-[24px_1fr_1fr_44px] items-center gap-1.5 px-1 text-[11px] font-medium text-[#9D9795] sm:grid-cols-[32px_1fr_1fr_44px] sm:gap-2">
                            <span>Set</span>
                            <span>Weight (lb)</span>
                            <span>Reps</span>
                            <span className="text-center">Done</span>
                          </div>

                          {Array.from({ length: Math.max(1, ex.sets) }, (_, setIdx) => {
                            const currentSet = exLog?.sets?.[setIdx] ?? {
                              weight: '',
                              reps: '',
                              completed: false,
                            };
                            const ghostSet = lastSession[setIdx] ?? lastSession[0];
                            const weightPlaceholder = ghostSet?.weight
                              ? `Last: ${ghostSet.weight}`
                              : 'lbs';
                            const repsPlaceholder = ghostSet?.reps
                              ? `Last: ${ghostSet.reps}`
                              : ex.targetReps;

                            return (
                              <div
                                key={setIdx}
                                className={`grid grid-cols-[24px_1fr_1fr_44px] items-center gap-1.5 rounded-xl px-1 py-1 transition-colors sm:grid-cols-[32px_1fr_1fr_44px] sm:gap-2 ${
                                  currentSet.completed
                                    ? 'bg-[#DAAA00]/10 dark:bg-[#DAAA00]/10'
                                    : ''
                                }`}
                              >
                                <span className="text-center font-mono text-xs font-semibold tabular-nums text-[#5A5755] dark:text-[#9D9795]">
                                  {setIdx + 1}
                                </span>

                                <input
                                  type="text"
                                  inputMode="decimal"
                                  aria-label={`${ex.name} set ${setIdx + 1} weight`}
                                  value={currentSet.weight}
                                  placeholder={weightPlaceholder}
                                  onChange={(e) =>
                                    onUpdateSet(
                                      selectedDate,
                                      dayPlan,
                                      ex.id,
                                      setIdx,
                                      { weight: e.target.value },
                                      ex.name
                                    )
                                  }
                                  className="min-h-[44px] w-full rounded-xl border border-neutral-300 bg-[#F7F7F8] px-2.5 text-xs font-mono tabular-nums text-[#161618] placeholder:text-[#9D9795]/85 focus:border-[#DAAA00] focus:outline-none sm:px-3 sm:text-sm dark:border-white/15 dark:bg-[#161618] dark:text-[#F5F5F5]"
                                />

                                <input
                                  type="text"
                                  inputMode="numeric"
                                  aria-label={`${ex.name} set ${setIdx + 1} reps`}
                                  value={currentSet.reps}
                                  placeholder={repsPlaceholder}
                                  onChange={(e) =>
                                    onUpdateSet(
                                      selectedDate,
                                      dayPlan,
                                      ex.id,
                                      setIdx,
                                      { reps: e.target.value },
                                      ex.name
                                    )
                                  }
                                  className="min-h-[44px] w-full rounded-xl border border-neutral-300 bg-[#F7F7F8] px-2.5 text-xs font-mono tabular-nums text-[#161618] placeholder:text-[#9D9795]/85 focus:border-[#DAAA00] focus:outline-none sm:px-3 sm:text-sm dark:border-white/15 dark:bg-[#161618] dark:text-[#F5F5F5]"
                                />

                                <button
                                  type="button"
                                  role="checkbox"
                                  aria-checked={currentSet.completed}
                                  aria-label={`Complete ${ex.name} set ${setIdx + 1}`}
                                  onClick={() =>
                                    onUpdateSet(
                                      selectedDate,
                                      dayPlan,
                                      ex.id,
                                      setIdx,
                                      { completed: !currentSet.completed },
                                      ex.name
                                    )
                                  }
                                  className={`flex h-[44px] w-[44px] items-center justify-center rounded-xl border transition-colors ${
                                    currentSet.completed
                                      ? 'border-[#DAAA00] bg-[#DAAA00] text-black'
                                      : 'border-neutral-300 bg-[#F7F7F8] text-transparent hover:border-[#CEB888] dark:border-white/20 dark:bg-[#161618]'
                                  }`}
                                >
                                  <Check className="h-5 w-5 stroke-[2.5]" />
                                </button>
                              </div>
                            );
                          })}
                        </div>
                      </div>
                    );
                  })}
                </div>
              </div>
            )}

            {/* Cardio Block */}
            {dayPlan.cardio && (
              <div className="space-y-2.5">
                <div className="flex items-center gap-2 text-xs font-semibold tracking-wide text-[#5A5755] dark:text-[#CEB888]">
                  <Footprints className="h-3.5 w-3.5" />
                  <span>Cardio Block</span>
                </div>

                <div className="flex items-center justify-between gap-3 rounded-xl border border-neutral-200 bg-white px-4 py-3.5 dark:border-white/10 dark:bg-[#1F1F23]">
                  <div>
                    <div className="text-sm font-bold text-[#161618] dark:text-[#F5F5F5]">
                      {dayPlan.cardio.type}
                    </div>
                    <div className="mt-0.5 text-xs text-[#5A5755] dark:text-[#9D9795]">
                      <span className="font-mono tabular-nums">
                        {dayPlan.cardio.durationMinutes} min
                      </span>
                      <span aria-hidden="true"> · </span>
                      <span className="capitalize">{dayPlan.cardio.intensity || 'moderate'} intensity</span>
                    </div>
                  </div>

                  <button
                    type="button"
                    role="checkbox"
                    aria-checked={Boolean(dayLog?.cardioCompleted)}
                    aria-label={`Complete cardio: ${dayPlan.cardio.type}`}
                    onClick={() => onToggleCardio(selectedDate, dayPlan)}
                    className={`inline-flex min-h-[44px] items-center gap-2 rounded-xl border px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap shrink-0 ${
                      dayLog?.cardioCompleted
                        ? 'border-[#DAAA00] bg-[#DAAA00] text-black'
                        : 'border-neutral-300 bg-[#F7F7F8] text-[#161618] hover:border-[#CEB888] dark:border-white/20 dark:bg-[#161618] dark:text-[#F5F5F5]'
                    }`}
                  >
                    <Check className="h-4 w-4 stroke-[2.5]" />
                    <span>{dayLog?.cardioCompleted ? 'Completed' : 'Mark Done'}</span>
                  </button>
                </div>
              </div>
            )}
          </div>
        )}
      </section>

      {/* Context-Aware Quick Prompt Chips */}
      <div className="mt-6">
        <div className="mb-2.5 flex items-center gap-1.5 text-xs font-medium text-[#5A5755] dark:text-[#9D9795]">
          <Sparkles className="h-3.5 w-3.5 text-[#DAAA00]" />
          <span>Ask BoilerFit</span>
        </div>
        <div className="flex flex-wrap gap-2">
          {quickPrompts.map((promptText) => (
            <button
              key={promptText}
              type="button"
              onClick={() => onQuickPrompt(promptText)}
              className="min-h-[38px] rounded-xl border border-neutral-200 bg-[#F7F7F8] px-3.5 py-2 text-left text-xs font-medium text-[#161618] transition-colors hover:border-[#DAAA00] dark:border-[#CEB888]/20 dark:bg-[#161618] dark:text-[#F5F5F5] dark:hover:border-[#DAAA00]"
            >
              {promptText}
            </button>
          ))}
        </div>
      </div>
    </div>
  );
}
