export type DayKey = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun';

export type ExerciseCategory =
  | 'heavy_lower'
  | 'upper'
  | 'push'
  | 'pull'
  | 'legs'
  | 'accessory'
  | 'core';

export interface ExerciseItem {
  id: string;
  name: string;
  sets: number;
  targetReps: string;
  category?: ExerciseCategory;
  notes?: string;
}

export interface CardioSession {
  id: string;
  type: string;
  durationMinutes: number;
  intensity?: 'easy' | 'moderate' | 'vigorous';
}

export interface DayPlan {
  dayKey: DayKey;
  label: string;
  isRestDay: boolean;
  exercises: ExerciseItem[];
  cardio: CardioSession | null;
}

export type WeeklySchedule = Record<DayKey, DayPlan>;

export interface SetLog {
  weight: string;
  reps: string;
  completed: boolean;
}

export interface ExerciseLog {
  exerciseId: string;
  exerciseName: string;
  sets: SetLog[];
}

export interface RecoveryChecklist {
  hydration: boolean;
  protein: boolean;
  mobility: boolean;
  sleep: boolean;
}

export interface DailyWorkoutLog {
  date: string; // YYYY-MM-DD
  dayKey: DayKey;
  exercises: Record<string, ExerciseLog>;
  cardioCompleted: boolean;
  recoveryChecklist: RecoveryChecklist;
  updatedAt: string;
}

export interface ScitePaper {
  id: string;
  title: string;
  authors: string[];
  year: number | null;
  journal?: string;
  doi?: string;
  url?: string;
  supporting: number;
  mentioning: number;
  contrasting: number;
  snippet?: string;
}

export type ConsensusLevel = 'strong' | 'mixed' | 'emerging';

export interface WorkoutAdjustmentPayload {
  summary: string;
  dayKey?: DayKey;
  newLabel?: string;
  isRestDay?: boolean;
  replaceExerciseName?: string;
  exercises?: Array<{
    name: string;
    sets: number;
    targetReps: string;
    category?: ExerciseCategory;
    notes?: string;
  }>;
  cardio?: {
    type: string;
    durationMinutes: number;
    intensity?: 'easy' | 'moderate' | 'vigorous';
  } | null;
}

export interface ChatMessage {
  id: string;
  role: 'user' | 'assistant';
  content: string;
  createdAt: string;
  scitePapers?: ScitePaper[];
  consensus?: ConsensusLevel;
  sciteFallbackUsed?: boolean;
  isHealthRelated?: boolean;
  adjustment?: WorkoutAdjustmentPayload;
  adjustmentApplied?: 'today' | 'template' | null;
}

export interface ChatThread {
  id: string;
  title: string;
  updatedAt: string;
  messages: ChatMessage[];
}

export interface AppSettings {
  theme: 'dark' | 'light';
  defaultRestSeconds: number;
  sciteApiKeyOverride: string;
  sciteEndpointUrl: string;
}
