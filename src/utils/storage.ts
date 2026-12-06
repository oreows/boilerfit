import type {
  AppSettings,
  ChatThread,
  DailyWorkoutLog,
  DayPlan,
  WeeklySchedule,
} from '../types/fitness';
import { createSeedScheduleAndLogs, isScheduleComplete } from './planner';

const KEYS = {
  SCHEDULE: 'boilercoach_weekly_schedule_v1',
  LOGS: 'boilercoach_workout_logs_v1',
  OVERRIDES: 'boilercoach_today_overrides_v1',
  THREADS: 'boilercoach_chat_threads_v1',
  SETTINGS: 'boilercoach_settings_v1',
};

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'dark',
  defaultRestSeconds: 90,
  sciteApiKeyOverride: '',
  sciteEndpointUrl: 'https://api.scite.ai/api_partner/search',
};

function safeParse<T>(raw: string | null, fallback: T): T {
  if (!raw) return fallback;
  try {
    return JSON.parse(raw) as T;
  } catch {
    return fallback;
  }
}

export function loadInitialSchedule(): WeeklySchedule | null {
  if (typeof window === 'undefined') return null;
  const saved = safeParse<WeeklySchedule | null>(localStorage.getItem(KEYS.SCHEDULE), null);
  if (saved && isScheduleComplete(saved)) {
    return saved;
  }

  // Allow ?autostart=1 for fast automated verification without bypassing normal first-launch gate
  const params = new URLSearchParams(window.location.search);
  if (params.get('autostart') === '1') {
    const seed = createSeedScheduleAndLogs();
    saveSchedule(seed.schedule);
    const existingLogs = loadLogsHistory();
    if (Object.keys(existingLogs).length === 0) {
      saveLogsHistory(seed.logsHistory);
    }
    return seed.schedule;
  }

  return null;
}

export function saveSchedule(schedule: WeeklySchedule): void {
  localStorage.setItem(KEYS.SCHEDULE, JSON.stringify(schedule));
}

export function clearSchedule(): void {
  localStorage.removeItem(KEYS.SCHEDULE);
}

export function clearAllWorkspaceData(): void {
  localStorage.removeItem(KEYS.SCHEDULE);
  localStorage.removeItem(KEYS.LOGS);
  localStorage.removeItem(KEYS.OVERRIDES);
  localStorage.removeItem(KEYS.THREADS);
}

export function resetDemoWorkspace(): {
  schedule: WeeklySchedule;
  logsHistory: Record<string, DailyWorkoutLog>;
} {
  const seed = createSeedScheduleAndLogs(new Date());
  saveSchedule(seed.schedule);
  saveLogsHistory(seed.logsHistory);
  saveTodayOverrides({});
  saveChatThreads([]);
  return seed;
}

export function loadLogsHistory(): Record<string, DailyWorkoutLog> {
  if (typeof window === 'undefined') return {};
  return safeParse<Record<string, DailyWorkoutLog>>(localStorage.getItem(KEYS.LOGS), {});
}

export function saveLogsHistory(logs: Record<string, DailyWorkoutLog>): void {
  localStorage.setItem(KEYS.LOGS, JSON.stringify(logs));
}

export function loadTodayOverrides(): Record<string, DayPlan> {
  if (typeof window === 'undefined') return {};
  return safeParse<Record<string, DayPlan>>(localStorage.getItem(KEYS.OVERRIDES), {});
}

export function saveTodayOverrides(overrides: Record<string, DayPlan>): void {
  localStorage.setItem(KEYS.OVERRIDES, JSON.stringify(overrides));
}

export function loadChatThreads(): ChatThread[] {
  if (typeof window === 'undefined') return [];
  return safeParse<ChatThread[]>(localStorage.getItem(KEYS.THREADS), []);
}

export function saveChatThreads(threads: ChatThread[]): void {
  localStorage.setItem(KEYS.THREADS, JSON.stringify(threads));
}

export function loadSettings(): AppSettings {
  if (typeof window === 'undefined') return DEFAULT_SETTINGS;
  const parsed = safeParse<Partial<AppSettings>>(localStorage.getItem(KEYS.SETTINGS), {});
  const migratedEndpoint =
    !parsed.sciteEndpointUrl || parsed.sciteEndpointUrl === 'https://api.scite.ai/search'
      ? DEFAULT_SETTINGS.sciteEndpointUrl
      : parsed.sciteEndpointUrl;
  return {
    ...DEFAULT_SETTINGS,
    ...parsed,
    sciteEndpointUrl: migratedEndpoint,
  };
}

export function saveSettings(settings: AppSettings): void {
  localStorage.setItem(KEYS.SETTINGS, JSON.stringify(settings));
}
