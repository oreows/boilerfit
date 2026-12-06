import type {
  ConsensusLevel,
  DailyWorkoutLog,
  DayKey,
  DayPlan,
  ExerciseCategory,
  ExerciseItem,
  ScitePaper,
  SetLog,
  WeeklySchedule,
  WorkoutAdjustmentPayload,
} from '../types/fitness';

export const DAY_ORDER: DayKey[] = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

export const DAY_NAMES: Record<DayKey, string> = {
  mon: 'Monday',
  tue: 'Tuesday',
  wed: 'Wednesday',
  thu: 'Thursday',
  fri: 'Friday',
  sat: 'Saturday',
  sun: 'Sunday',
};

export const DAY_SHORT_NAMES: Record<DayKey, string> = {
  mon: 'Mon',
  tue: 'Tue',
  wed: 'Wed',
  thu: 'Thu',
  fri: 'Fri',
  sat: 'Sat',
  sun: 'Sun',
};

export const PRESET_PROMPTS: Array<{ id: string; label: string; prompt: string }> = [
  {
    id: 'ppl',
    label: 'PPL',
    prompt: 'Push Pull Legs Mon–Sat (Push Mon/Thu, Pull Tue/Fri, Legs Wed/Sat) with 20 min incline walk Tue/Thu, rest Sunday',
  },
  {
    id: 'ulul',
    label: 'ULUL',
    prompt: 'Upper Lower Upper Lower (Mon, Tue, Thu, Fri) with 5k runs Wed/Sat, rest Sunday',
  },
  {
    id: 'apu',
    label: 'APU',
    prompt: 'Arnold / Push-Pull / Upper hybrid: Chest & Back Mon, Shoulders & Arms Tue, Legs Wed, Rest Thu, Upper Fri, Lower + 20m Zone 2 bike Sat, Rest Sun',
  },
  {
    id: 'upper-lower',
    label: 'Upper / Lower',
    prompt: '3-4 day Upper / Lower strength split: Upper Mon, Lower Tue, Active Recovery 30m walk Wed, Upper Thu, Lower Fri, Rest Sat/Sun',
  },
];

export function createEmptySchedule(): WeeklySchedule {
  return {
    mon: { dayKey: 'mon', label: '', isRestDay: false, exercises: [], cardio: null },
    tue: { dayKey: 'tue', label: '', isRestDay: false, exercises: [], cardio: null },
    wed: { dayKey: 'wed', label: '', isRestDay: false, exercises: [], cardio: null },
    thu: { dayKey: 'thu', label: '', isRestDay: false, exercises: [], cardio: null },
    fri: { dayKey: 'fri', label: '', isRestDay: false, exercises: [], cardio: null },
    sat: { dayKey: 'sat', label: '', isRestDay: false, exercises: [], cardio: null },
    sun: { dayKey: 'sun', label: '', isRestDay: false, exercises: [], cardio: null },
  };
}

export function isDayPlanned(day: DayPlan): boolean {
  return Boolean(day.isRestDay || day.exercises.length > 0 || day.cardio !== null);
}

export function countPlannedDays(schedule: WeeklySchedule): number {
  return DAY_ORDER.filter((key) => isDayPlanned(schedule[key])).length;
}

export function isScheduleComplete(schedule: WeeklySchedule): boolean {
  return countPlannedDays(schedule) === 7;
}

export function normalizeExerciseName(name: string): string {
  return name.trim().toLowerCase().replace(/\s+/g, ' ');
}

function isHeavyLegsDay(day: DayPlan): boolean {
  if (day.isRestDay || day.exercises.length === 0) return false;
  const labelLower = day.label.toLowerCase();
  if (/(leg|lower|squat|deadlift|glute|quad|hamstring)/.test(labelLower)) {
    return true;
  }
  const heavyLegMoves = day.exercises.filter((ex) => {
    if (ex.category === 'heavy_lower' || ex.category === 'legs') return true;
    return /(squat|deadlift|rdl|leg press|lunge|split squat|hip thrust|leg curl)/.test(
      ex.name.toLowerCase()
    );
  });
  return heavyLegMoves.length >= 2;
}

function isLongOrHardRun(day: DayPlan): boolean {
  if (day.isRestDay || !day.cardio) return false;
  const typeLower = day.cardio.type.toLowerCase();
  const isRun = /(run|jog|sprint|5k|10k|tempo|interval|hiit|track)/.test(typeLower);
  if (!isRun) return false;
  return (
    day.cardio.durationMinutes >= 20 ||
    day.cardio.intensity === 'vigorous' ||
    /(5k|10k|tempo|sprint|interval|hiit)/.test(typeLower)
  );
}

export interface SplitHealthResult {
  plannedDays: number;
  liftingDays: number;
  cardioDays: number;
  restDays: number;
  warnings: string[];
}

export function analyzeSplitHealth(schedule: WeeklySchedule): SplitHealthResult {
  let plannedDays = 0;
  let liftingDays = 0;
  let cardioDays = 0;
  let restDays = 0;
  const warnings: string[] = [];

  for (const key of DAY_ORDER) {
    const day = schedule[key];
    if (isDayPlanned(day)) plannedDays += 1;
    if (day.isRestDay) {
      restDays += 1;
    } else {
      if (day.exercises.length > 0) liftingDays += 1;
      if (day.cardio !== null) cardioDays += 1;
    }
  }

  if (plannedDays === 7 && restDays === 0) {
    warnings.push(
      '0 rest days scheduled — add at least 1 recovery day to reduce systemic fatigue and injury risk.'
    );
  }

  // Check consecutive days (Mon->Tue ... Sun->Mon) for conflicting heavy lower sessions
  for (let i = 0; i < DAY_ORDER.length; i += 1) {
    const currKey = DAY_ORDER[i];
    const nextKey = DAY_ORDER[(i + 1) % DAY_ORDER.length];
    const curr = schedule[currKey];
    const next = schedule[nextKey];

    if (isHeavyLegsDay(curr) && isLongOrHardRun(next)) {
      warnings.push(
        `Back-to-back ${DAY_NAMES[currKey]} (${curr.label || 'Legs'}) and ${DAY_NAMES[nextKey]} ${next.cardio?.type} may impair lower-body recovery.`
      );
    } else if (isHeavyLegsDay(curr) && isHeavyLegsDay(next)) {
      warnings.push(
        `Consecutive lower-body lifting on ${DAY_NAMES[currKey]} and ${DAY_NAMES[nextKey]} — consider 48h spacing between heavy leg sessions.`
      );
    }
  }

  return {
    plannedDays,
    liftingDays,
    cardioDays,
    restDays,
    warnings,
  };
}

export function getDayKeyFromDate(date: Date = new Date()): DayKey {
  const jsDay = date.getDay(); // 0=Sun, 1=Mon, ...
  const map: Record<number, DayKey> = {
    0: 'sun',
    1: 'mon',
    2: 'tue',
    3: 'wed',
    4: 'thu',
    5: 'fri',
    6: 'sat',
  };
  return map[jsDay];
}

export function formatLocalDateKey(date: Date = new Date()): string {
  const year = date.getFullYear();
  const month = String(date.getMonth() + 1).padStart(2, '0');
  const day = String(date.getDate()).padStart(2, '0');
  return `${year}-${month}-${day}`;
}

export function getCurrentWeekDates(referenceDate: Date = new Date()): Record<DayKey, string> {
  const jsDay = referenceDate.getDay(); // 0=Sun..6=Sat
  const diffToMonday = jsDay === 0 ? -6 : 1 - jsDay;
  const monday = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate() + diffToMonday
  );

  const result = {} as Record<DayKey, string>;
  DAY_ORDER.forEach((key, idx) => {
    const d = new Date(monday.getFullYear(), monday.getMonth(), monday.getDate() + idx);
    result[key] = formatLocalDateKey(d);
  });
  return result;
}

export function createEmptyDayLog(dayPlan: DayPlan, dateStr: string): DailyWorkoutLog {
  const exercises: DailyWorkoutLog['exercises'] = {};
  for (const ex of dayPlan.exercises) {
    exercises[ex.id] = {
      exerciseId: ex.id,
      exerciseName: ex.name,
      sets: Array.from({ length: Math.max(1, ex.sets) }, () => ({
        weight: '',
        reps: '',
        completed: false,
      })),
    };
  }
  return {
    date: dateStr,
    dayKey: dayPlan.dayKey,
    exercises,
    cardioCompleted: false,
    recoveryChecklist: {
      hydration: false,
      protein: false,
      mobility: false,
      sleep: false,
    },
    updatedAt: new Date().toISOString(),
  };
}

export function syncLogWithPlan(existing: DailyWorkoutLog | undefined, dayPlan: DayPlan, dateStr: string): DailyWorkoutLog {
  if (!existing) return createEmptyDayLog(dayPlan, dateStr);
  const exercises: DailyWorkoutLog['exercises'] = {};
  for (const ex of dayPlan.exercises) {
    const prevEx = existing.exercises[ex.id];
    const targetCount = Math.max(1, ex.sets);
    const sets: SetLog[] = Array.from({ length: targetCount }, (_, i) => {
      const prevSet = prevEx?.sets?.[i];
      return prevSet
        ? { weight: prevSet.weight, reps: prevSet.reps, completed: prevSet.completed }
        : { weight: '', reps: '', completed: false };
    });
    exercises[ex.id] = {
      exerciseId: ex.id,
      exerciseName: ex.name,
      sets,
    };
  }
  return {
    date: dateStr,
    dayKey: dayPlan.dayKey,
    exercises,
    cardioCompleted: existing.cardioCompleted ?? false,
    recoveryChecklist: existing.recoveryChecklist ?? {
      hydration: false,
      protein: false,
      mobility: false,
      sleep: false,
    },
    updatedAt: existing.updatedAt,
  };
}

export interface DayCompletionStats {
  completedUnits: number;
  totalUnits: number;
  percent: number;
  isCompleted: boolean;
}

export function getDayCompletionStats(
  dayPlan: DayPlan,
  log: DailyWorkoutLog | undefined
): DayCompletionStats {
  if (dayPlan.isRestDay) {
    const checklist = log?.recoveryChecklist;
    const checks = checklist
      ? [checklist.hydration, checklist.protein, checklist.mobility, checklist.sleep].filter(Boolean)
          .length
      : 0;
    return {
      completedUnits: checks,
      totalUnits: 4,
      percent: Math.round((checks / 4) * 100),
      isCompleted: checks === 4,
    };
  }

  let totalUnits = 0;
  let completedUnits = 0;

  for (const ex of dayPlan.exercises) {
    const setCount = Math.max(1, ex.sets);
    totalUnits += setCount;
    const loggedSets = log?.exercises?.[ex.id]?.sets ?? [];
    for (let i = 0; i < setCount; i += 1) {
      if (loggedSets[i]?.completed) completedUnits += 1;
    }
  }

  if (dayPlan.cardio) {
    totalUnits += 1;
    if (log?.cardioCompleted) completedUnits += 1;
  }

  if (totalUnits === 0) {
    return { completedUnits: 0, totalUnits: 0, percent: 0, isCompleted: false };
  }

  const percent = Math.round((completedUnits / totalUnits) * 100);
  return {
    completedUnits,
    totalUnits,
    percent,
    isCompleted: completedUnits === totalUnits,
  };
}

export function getWeeklyAdherence(
  schedule: WeeklySchedule,
  logsHistory: Record<string, DailyWorkoutLog>,
  weekDates: Record<DayKey, string>,
  todayOverrides: Record<string, DayPlan> = {}
): { completedDays: number; totalDays: number } {
  let completedDays = 0;
  for (const key of DAY_ORDER) {
    const dateStr = weekDates[key];
    const effectivePlan = todayOverrides[dateStr] ?? schedule[key];
    if (!isDayPlanned(effectivePlan)) continue;
    const stats = getDayCompletionStats(effectivePlan, logsHistory[dateStr]);
    if (stats.isCompleted) completedDays += 1;
  }
  return { completedDays, totalDays: 7 };
}

export function getLastSessionForExercise(
  exerciseName: string,
  currentDate: string,
  logsHistory: Record<string, DailyWorkoutLog>
): Array<{ weight: string; reps: string }> {
  const target = normalizeExerciseName(exerciseName);
  const priorDates = Object.keys(logsHistory)
    .filter((d) => d < currentDate)
    .sort((a, b) => (a > b ? -1 : 1));

  for (const dateKey of priorDates) {
    const log = logsHistory[dateKey];
    if (!log) continue;
    for (const exLog of Object.values(log.exercises)) {
      if (normalizeExerciseName(exLog.exerciseName) === target) {
        const validSets = exLog.sets.filter((s) => s.weight.trim() !== '' || s.reps.trim() !== '');
        if (validSets.length > 0) {
          return exLog.sets.map((s) => ({
            weight: s.weight.trim(),
            reps: s.reps.trim(),
          }));
        }
      }
    }
  }
  return [];
}

export function computeSciteConsensus(papers: ScitePaper[]): ConsensusLevel {
  if (!papers || papers.length === 0) return 'emerging';
  let supporting = 0;
  let contrasting = 0;
  let mentioning = 0;

  for (const p of papers) {
    supporting += Math.max(0, p.supporting || 0);
    contrasting += Math.max(0, p.contrasting || 0);
    mentioning += Math.max(0, p.mentioning || 0);
  }

  const totalEvaluated = supporting + contrasting;
  if (totalEvaluated === 0) {
    return mentioning >= 10 ? 'mixed' : 'emerging';
  }

  const ratio = supporting / totalEvaluated;
  if (supporting >= 3 && ratio >= 0.75) {
    return 'strong';
  }
  if (contrasting > 0 && ratio >= 0.35 && ratio < 0.75) {
    return 'mixed';
  }
  if (contrasting >= supporting && totalEvaluated >= 2) {
    return 'mixed';
  }
  return 'emerging';
}

export function applyWorkoutAdjustmentToPlan(
  basePlan: DayPlan,
  adjustment: WorkoutAdjustmentPayload
): DayPlan {
  const nextExercises: ExerciseItem[] =
    adjustment.exercises && adjustment.exercises.length > 0
      ? adjustment.exercises.map((ex, idx) => ({
          id: `adj_${Date.now()}_${idx}`,
          name: ex.name,
          sets: Math.max(1, Math.min(10, Number(ex.sets) || 3)),
          targetReps: ex.targetReps || '8-12',
          category: ex.category as ExerciseCategory | undefined,
          notes: ex.notes,
        }))
      : [...basePlan.exercises];

  // If replaceExerciseName is specified and adjustment.exercises has 1 replacement, replace in-place cleanly
  let finalExercises = nextExercises;
  if (
    adjustment.replaceExerciseName &&
    adjustment.exercises &&
    adjustment.exercises.length === 1 &&
    basePlan.exercises.length > 1
  ) {
    const targetNorm = normalizeExerciseName(adjustment.replaceExerciseName);
    const matchIdx = basePlan.exercises.findIndex(
      (ex) => normalizeExerciseName(ex.name) === targetNorm
    );
    if (matchIdx !== -1) {
      const replacement = adjustment.exercises[0];
      finalExercises = basePlan.exercises.map((ex, i) =>
        i === matchIdx
          ? {
              id: ex.id,
              name: replacement.name,
              sets: Math.max(1, Math.min(10, Number(replacement.sets) || ex.sets)),
              targetReps: replacement.targetReps || ex.targetReps,
              category: replacement.category ?? ex.category,
              notes: replacement.notes ?? ex.notes,
            }
          : ex
      );
    }
  }

  return {
    dayKey: basePlan.dayKey,
    label: adjustment.newLabel ?? basePlan.label,
    isRestDay: adjustment.isRestDay ?? basePlan.isRestDay,
    exercises: adjustment.isRestDay ? [] : finalExercises,
    cardio:
      adjustment.cardio !== undefined
        ? adjustment.cardio
          ? {
              id: `cardio_${Date.now()}`,
              type: adjustment.cardio.type,
              durationMinutes: adjustment.cardio.durationMinutes,
              intensity: adjustment.cardio.intensity ?? 'moderate',
            }
          : null
        : basePlan.cardio,
  };
}

export function createSeedScheduleAndLogs(referenceDate: Date = new Date()): {
  schedule: WeeklySchedule;
  logsHistory: Record<string, DailyWorkoutLog>;
} {
  const schedule: WeeklySchedule = {
    mon: {
      dayKey: 'mon',
      label: 'Push (Chest, Shoulders, Triceps)',
      isRestDay: false,
      exercises: [
        { id: 'mon_1', name: 'Barbell Bench Press', sets: 3, targetReps: '6-8', category: 'push' },
        { id: 'mon_2', name: 'Incline Dumbbell Press', sets: 3, targetReps: '8-10', category: 'push' },
        { id: 'mon_3', name: 'Overhead Barbell Press', sets: 3, targetReps: '8-10', category: 'push' },
        { id: 'mon_4', name: 'Cable Lateral Raises', sets: 3, targetReps: '12-15', category: 'accessory' },
        { id: 'mon_5', name: 'Triceps Rope Pushdown', sets: 3, targetReps: '10-12', category: 'accessory' },
      ],
      cardio: null,
    },
    tue: {
      dayKey: 'tue',
      label: 'Pull + Zone 2 Cardio',
      isRestDay: false,
      exercises: [
        { id: 'tue_1', name: 'Weighted Pull-Ups', sets: 3, targetReps: '6-8', category: 'pull' },
        { id: 'tue_2', name: 'Chest-Supported Row', sets: 3, targetReps: '8-10', category: 'pull' },
        { id: 'tue_3', name: 'Face Pulls', sets: 3, targetReps: '12-15', category: 'accessory' },
        { id: 'tue_4', name: 'Incline Dumbbell Curl', sets: 3, targetReps: '10-12', category: 'accessory' },
      ],
      cardio: { id: 'tue_c', type: 'Incline Treadmill Walk', durationMinutes: 20, intensity: 'easy' },
    },
    wed: {
      dayKey: 'wed',
      label: 'Legs (Strength & Hypertrophy)',
      isRestDay: false,
      exercises: [
        { id: 'wed_1', name: 'Barbell Back Squat', sets: 3, targetReps: '5-8', category: 'heavy_lower' },
        { id: 'wed_2', name: 'Romanian Deadlift', sets: 3, targetReps: '8-10', category: 'heavy_lower' },
        { id: 'wed_3', name: 'Walking Lunges', sets: 3, targetReps: '10/leg', category: 'legs' },
        { id: 'wed_4', name: 'Seated Calf Raise', sets: 3, targetReps: '12-15', category: 'accessory' },
      ],
      cardio: null,
    },
    thu: {
      dayKey: 'thu',
      label: 'Push (Hypertrophy)',
      isRestDay: false,
      exercises: [
        { id: 'thu_1', name: 'Barbell Bench Press', sets: 3, targetReps: '8-10', category: 'push' },
        { id: 'thu_2', name: 'Seated Dumbbell Shoulder Press', sets: 3, targetReps: '8-10', category: 'push' },
        { id: 'thu_3', name: 'Pec Deck Fly', sets: 3, targetReps: '12-15', category: 'accessory' },
        { id: 'thu_4', name: 'Overhead Cable Triceps Extension', sets: 3, targetReps: '10-12', category: 'accessory' },
      ],
      cardio: { id: 'thu_c', type: 'Incline Treadmill Walk', durationMinutes: 20, intensity: 'easy' },
    },
    fri: {
      dayKey: 'fri',
      label: 'Pull (Back Thickness & Arms)',
      isRestDay: false,
      exercises: [
        { id: 'fri_1', name: 'Barbell Bent-Over Row', sets: 3, targetReps: '6-8', category: 'pull' },
        { id: 'fri_2', name: 'Lat Pulldown', sets: 3, targetReps: '10-12', category: 'pull' },
        { id: 'fri_3', name: 'Rear Delt Fly', sets: 3, targetReps: '12-15', category: 'accessory' },
        { id: 'fri_4', name: 'Hammer Curl', sets: 3, targetReps: '10-12', category: 'accessory' },
      ],
      cardio: null,
    },
    sat: {
      dayKey: 'sat',
      label: 'Legs & Conditioning',
      isRestDay: false,
      exercises: [
        { id: 'sat_1', name: 'Hack Squat', sets: 3, targetReps: '8-10', category: 'heavy_lower' },
        { id: 'sat_2', name: 'Seated Leg Curl', sets: 3, targetReps: '10-12', category: 'legs' },
        { id: 'sat_3', name: 'Leg Extension', sets: 3, targetReps: '12-15', category: 'legs' },
        { id: 'sat_4', name: 'Hanging Leg Raise', sets: 3, targetReps: '12-15', category: 'core' },
      ],
      cardio: { id: 'sat_c', type: 'Stationary Bike', durationMinutes: 15, intensity: 'moderate' },
    },
    sun: {
      dayKey: 'sun',
      label: 'Rest & Recovery',
      isRestDay: true,
      exercises: [],
      cardio: null,
    },
  };

  // Seed a prior week session so "Last Session" ghost placeholders appear immediately
  const lastWeekRef = new Date(
    referenceDate.getFullYear(),
    referenceDate.getMonth(),
    referenceDate.getDate() - 7
  );
  const lastWeekDates = getCurrentWeekDates(lastWeekRef);

  const logsHistory: Record<string, DailyWorkoutLog> = {};
  for (const key of DAY_ORDER) {
    const plan = schedule[key];
    const dateStr = lastWeekDates[key];
    const log = createEmptyDayLog(plan, dateStr);
    if (plan.isRestDay) {
      log.recoveryChecklist = { hydration: true, protein: true, mobility: true, sleep: true };
    } else {
      for (const ex of plan.exercises) {
        const defaultWeight =
          ex.name.includes('Squat') ? '225' :
          ex.name.includes('Bench') ? '185' :
          ex.name.includes('Deadlift') ? '245' :
          ex.name.includes('Row') ? '155' :
          ex.name.includes('Press') ? '115' : '45';
        const defaultReps = ex.targetReps.split('-')[0].replace(/[^0-9]/g, '') || '8';
        log.exercises[ex.id].sets = log.exercises[ex.id].sets.map(() => ({
          weight: defaultWeight,
          reps: defaultReps,
          completed: true,
        }));
      }
      if (plan.cardio) log.cardioCompleted = true;
    }
    logsHistory[dateStr] = log;
  }

  return { schedule, logsHistory };
}
