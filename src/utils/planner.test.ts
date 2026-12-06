import test from 'node:test';
import assert from 'node:assert/strict';
import {
  analyzeSplitHealth,
  applyWorkoutAdjustmentToPlan,
  computeSciteConsensus,
  countPlannedDays,
  createEmptyDayLog,
  createEmptySchedule,
  createSeedScheduleAndLogs,
  getDayCompletionStats,
  getLastSessionForExercise,
  getWeeklyAdherence,
  isScheduleComplete,
  getCurrentWeekDates,
} from './planner';

test('onboarding gate enforces all 7 days planned', () => {
  const schedule = createEmptySchedule();
  assert.equal(countPlannedDays(schedule), 0);
  assert.equal(isScheduleComplete(schedule), false);

  schedule.mon = {
    dayKey: 'mon',
    label: 'Push',
    isRestDay: false,
    exercises: [{ id: '1', name: 'Bench Press', sets: 3, targetReps: '8' }],
    cardio: null,
  };
  assert.equal(countPlannedDays(schedule), 1);
  assert.equal(isScheduleComplete(schedule), false);

  const { schedule: full } = createSeedScheduleAndLogs(new Date('2026-12-05T12:00:00'));
  assert.equal(countPlannedDays(full), 7);
  assert.equal(isScheduleComplete(full), true);
});

test('split health check detects 0 rest days and back-to-back heavy legs + run', () => {
  const schedule = createEmptySchedule();
  const days = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'] as const;
  for (const d of days) {
    schedule[d] = {
      dayKey: d,
      label: d === 'wed' ? 'Heavy Legs' : d === 'thu' ? '5k Tempo Run' : 'Upper',
      isRestDay: false,
      exercises:
        d === 'wed'
          ? [
              { id: 'sq', name: 'Back Squat', sets: 4, targetReps: '5', category: 'heavy_lower' },
              { id: 'rdl', name: 'Romanian Deadlift', sets: 3, targetReps: '8', category: 'heavy_lower' },
            ]
          : d === 'thu'
            ? []
            : [{ id: `u_${d}`, name: 'Bench Press', sets: 3, targetReps: '8', category: 'upper' }],
      cardio: d === 'thu' ? { id: 'run', type: '5k Tempo Run', durationMinutes: 28, intensity: 'vigorous' } : null,
    };
  }

  const health = analyzeSplitHealth(schedule);
  assert.equal(health.restDays, 0);
  assert.equal(health.liftingDays, 6);
  assert.equal(health.cardioDays, 1);
  assert.equal(health.warnings.length, 2);
  assert.match(health.warnings[0], /0 rest days/i);
  assert.match(health.warnings[1], /Back-to-back/i);
});

test('last session ghost placeholders pull from most recent prior date', () => {
  const ref = new Date('2026-12-05T12:00:00');
  const { logsHistory } = createSeedScheduleAndLogs(ref);
  const ghost = getLastSessionForExercise('barbell bench press', '2026-12-05', logsHistory);
  assert.equal(ghost.length, 3);
  assert.equal(ghost[0].weight, '185');
  assert.equal(ghost[0].reps, '8');
});

test('day completion stats & weekly adherence compute accurately for lifting and rest days', () => {
  const ref = new Date('2026-12-05T12:00:00');
  const { schedule } = createSeedScheduleAndLogs(ref);
  const weekDates = getCurrentWeekDates(ref);
  const monLog = createEmptyDayLog(schedule.mon, weekDates.mon);

  // 5 exercises * 3 sets = 15 sets
  monLog.exercises['mon_1'].sets[0].completed = true;
  monLog.exercises['mon_1'].sets[1].completed = true;
  monLog.exercises['mon_1'].sets[2].completed = true;

  const partial = getDayCompletionStats(schedule.mon, monLog);
  assert.equal(partial.totalUnits, 15);
  assert.equal(partial.completedUnits, 3);
  assert.equal(partial.percent, 20);
  assert.equal(partial.isCompleted, false);

  // Rest day
  const sunLog = createEmptyDayLog(schedule.sun, weekDates.sun);
  sunLog.recoveryChecklist = { hydration: true, protein: true, mobility: true, sleep: true };
  const sunStats = getDayCompletionStats(schedule.sun, sunLog);
  assert.equal(sunStats.isCompleted, true);
  assert.equal(sunStats.percent, 100);

  const adherence = getWeeklyAdherence(schedule, { [weekDates.sun]: sunLog }, weekDates);
  assert.equal(adherence.completedDays, 1);
  assert.equal(adherence.totalDays, 7);
});

test('scite consensus meter classifies strong, mixed, and emerging evidence', () => {
  assert.equal(computeSciteConsensus([]), 'emerging');
  assert.equal(
    computeSciteConsensus([
      { id: '1', title: 'A', authors: [], year: 2023, supporting: 12, mentioning: 40, contrasting: 1 },
    ]),
    'strong'
  );
  assert.equal(
    computeSciteConsensus([
      { id: '2', title: 'B', authors: [], year: 2022, supporting: 4, mentioning: 20, contrasting: 4 },
    ]),
    'mixed'
  );
  assert.equal(
    computeSciteConsensus([
      { id: '3', title: 'C', authors: [], year: 2025, supporting: 0, mentioning: 3, contrasting: 0 },
    ]),
    'emerging'
  );
});

test('applyWorkoutAdjustmentToPlan swaps a single exercise in-place cleanly', () => {
  const { schedule } = createSeedScheduleAndLogs();
  const updated = applyWorkoutAdjustmentToPlan(schedule.mon, {
    summary: 'Swap Barbell Bench Press for Dumbbell Floor Press',
    replaceExerciseName: 'Barbell Bench Press',
    exercises: [{ name: 'Dumbbell Floor Press', sets: 3, targetReps: '8-10', category: 'push' }],
  });

  assert.equal(updated.exercises.length, 5);
  assert.equal(updated.exercises[0].name, 'Dumbbell Floor Press');
  assert.equal(updated.exercises[1].name, 'Incline Dumbbell Press');
});

test('demo seed state starts current week at 0/7 adherence with last-week logs intact', () => {
  const ref = new Date('2026-12-05T12:00:00');
  const { schedule, logsHistory } = createSeedScheduleAndLogs(ref);
  const currentDates = getCurrentWeekDates(ref);
  const adherence = getWeeklyAdherence(schedule, logsHistory, currentDates);

  assert.equal(isScheduleComplete(schedule), true);
  assert.equal(adherence.completedDays, 0);
  assert.equal(adherence.totalDays, 7);
  assert.equal(Object.keys(logsHistory).length, 7);
});
