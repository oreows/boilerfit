import { useEffect, useMemo, useState } from 'react';
import { Menu, PanelLeftOpen } from 'lucide-react';
import type {
  AppSettings,
  ChatMessage,
  ChatThread,
  DailyWorkoutLog,
  DayKey,
  DayPlan,
  RecoveryChecklist,
  WeeklySchedule,
  WorkoutAdjustmentPayload,
} from './types/fitness';
import {
  applyWorkoutAdjustmentToPlan,
  getCurrentWeekDates,
  getDayKeyFromDate,
  getWeeklyAdherence,
  syncLogWithPlan,
} from './utils/planner';
import {
  clearAllWorkspaceData,
  loadChatThreads,
  loadInitialSchedule,
  loadLogsHistory,
  loadSettings,
  loadTodayOverrides,
  resetDemoWorkspace,
  saveChatThreads,
  saveLogsHistory,
  saveSchedule,
  saveSettings,
  saveTodayOverrides,
} from './utils/storage';
import { assertEventStreamResponse, parseSseDataLine } from './utils/api';
import { OnboardingWizard } from './components/OnboardingWizard';
import { Sidebar, type ActiveTab } from './components/Sidebar';
import { TodayWorkoutView } from './components/TodayWorkoutView';
import { WeeklyScheduleView } from './components/WeeklyScheduleView';
import { ChatView } from './components/ChatView';
import { ChatComposer } from './components/ChatComposer';
import { RestTimerBar } from './components/RestTimerBar';
import { SettingsModal } from './components/SettingsModal';

export default function App() {
  const [schedule, setSchedule] = useState<WeeklySchedule | null>(() => loadInitialSchedule());
  const [logsHistory, setLogsHistory] = useState<Record<string, DailyWorkoutLog>>(() =>
    loadLogsHistory()
  );
  const [todayOverrides, setTodayOverrides] = useState<Record<string, DayPlan>>(() =>
    loadTodayOverrides()
  );
  const [threads, setThreads] = useState<ChatThread[]>(() => loadChatThreads());
  const [settings, setSettings] = useState<AppSettings>(() => loadSettings());

  const todayKey = useMemo(() => getDayKeyFromDate(new Date()), []);
  const weekDates = useMemo(() => getCurrentWeekDates(new Date()), []);
  const [selectedDayKey, setSelectedDayKey] = useState<DayKey>(todayKey);

  const [activeTab, setActiveTab] = useState<ActiveTab>('home');
  const [activeThreadId, setActiveThreadId] = useState<string | null>(() => threads[0]?.id ?? null);
  const [composerText, setComposerText] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const [isDesktopCollapsed, setIsDesktopCollapsed] = useState(false);
  const [isMobileSidebarOpen, setIsMobileSidebarOpen] = useState(false);
  const [isSettingsOpen, setIsSettingsOpen] = useState(false);

  // Floating rest timer state
  const [restSecondsLeft, setRestSecondsLeft] = useState<number>(0);
  const [restTimerVisible, setRestTimerVisible] = useState(false);
  const [restTimerRunning, setRestTimerRunning] = useState(false);
  const [restExerciseName, setRestExerciseName] = useState<string | undefined>(undefined);

  // Sync dark mode class on <html>
  useEffect(() => {
    const root = document.documentElement;
    if (settings.theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
  }, [settings.theme]);

  // Persist changes
  useEffect(() => {
    if (schedule) saveSchedule(schedule);
  }, [schedule]);

  useEffect(() => {
    saveLogsHistory(logsHistory);
  }, [logsHistory]);

  useEffect(() => {
    saveTodayOverrides(todayOverrides);
  }, [todayOverrides]);

  useEffect(() => {
    saveChatThreads(threads);
  }, [threads]);

  useEffect(() => {
    saveSettings(settings);
  }, [settings]);

  // Rest timer countdown loop
  useEffect(() => {
    if (!restTimerVisible || !restTimerRunning) return;
    if (restSecondsLeft <= 0) {
      setRestTimerRunning(false);
      setRestTimerVisible(false);
      return;
    }
    const timer = window.setInterval(() => {
      setRestSecondsLeft((prev) => {
        if (prev <= 1) {
          setRestTimerRunning(false);
          setRestTimerVisible(false);
          return 0;
        }
        return prev - 1;
      });
    }, 1000);
    return () => window.clearInterval(timer);
  }, [restTimerVisible, restTimerRunning, restSecondsLeft]);

  // Mandatory 7-day onboarding gate
  if (!schedule) {
    return (
      <OnboardingWizard
        onComplete={(completedSchedule, demoLogs) => {
          saveSchedule(completedSchedule);
          setSchedule(completedSchedule);
          if (demoLogs && Object.keys(logsHistory).length === 0) {
            saveLogsHistory(demoLogs);
            setLogsHistory(demoLogs);
          }
          setSelectedDayKey(todayKey);
          setActiveTab('home');
        }}
      />
    );
  }

  const adherence = getWeeklyAdherence(schedule, logsHistory, weekDates, todayOverrides);
  const activeThread = threads.find((t) => t.id === activeThreadId) ?? null;

  const handleUpdateSet = (
    dateStr: string,
    dayPlan: DayPlan,
    exerciseId: string,
    setIndex: number,
    patch: { weight?: string; reps?: string; completed?: boolean },
    exerciseName: string
  ) => {
    setLogsHistory((prev) => {
      const synced = syncLogWithPlan(prev[dateStr], dayPlan, dateStr);
      const exLog = synced.exercises[exerciseId];
      if (!exLog) return prev;
      const nextSets = exLog.sets.map((s, idx) => (idx === setIndex ? { ...s, ...patch } : s));
      return {
        ...prev,
        [dateStr]: {
          ...synced,
          exercises: {
            ...synced.exercises,
            [exerciseId]: {
              ...exLog,
              sets: nextSets,
            },
          },
          updatedAt: new Date().toISOString(),
        },
      };
    });

    // Auto-start floating rest timer when checking off a lifting set
    if (patch.completed === true) {
      setRestSecondsLeft(settings.defaultRestSeconds);
      setRestExerciseName(exerciseName);
      setRestTimerVisible(true);
      setRestTimerRunning(true);
    }
  };

  const handleToggleCardio = (dateStr: string, dayPlan: DayPlan) => {
    setLogsHistory((prev) => {
      const synced = syncLogWithPlan(prev[dateStr], dayPlan, dateStr);
      return {
        ...prev,
        [dateStr]: {
          ...synced,
          cardioCompleted: !synced.cardioCompleted,
          updatedAt: new Date().toISOString(),
        },
      };
    });
  };

  const handleToggleRecoveryItem = (
    dateStr: string,
    dayPlan: DayPlan,
    item: keyof RecoveryChecklist
  ) => {
    setLogsHistory((prev) => {
      const synced = syncLogWithPlan(prev[dateStr], dayPlan, dateStr);
      return {
        ...prev,
        [dateStr]: {
          ...synced,
          recoveryChecklist: {
            ...synced.recoveryChecklist,
            [item]: !synced.recoveryChecklist[item],
          },
          updatedAt: new Date().toISOString(),
        },
      };
    });
  };

  const handleNewChat = () => {
    setActiveThreadId(null);
    setActiveTab('chat');
  };

  const handleAskAiForExercise = (exerciseName: string) => {
    setComposerText(`How should I progress or substitute ${exerciseName} in my current split?`);
  };

  const sendChatMessage = async (text: string) => {
    const trimmed = text.trim();
    if (!trimmed || isSending) return;

    const userMessage: ChatMessage = {
      id: `msg_u_${Date.now()}`,
      role: 'user',
      content: trimmed,
      createdAt: new Date().toISOString(),
    };

    let targetThreadId = activeThreadId;
    let nextHistoryForApi: Array<{ role: 'user' | 'assistant'; content: string }> = [];

    if (!targetThreadId || !threads.some((t) => t.id === targetThreadId)) {
      const newId = `thread_${Date.now()}`;
      const newThread: ChatThread = {
        id: newId,
        title: trimmed.length > 42 ? `${trimmed.slice(0, 42)}...` : trimmed,
        updatedAt: new Date().toISOString(),
        messages: [userMessage],
      };
      targetThreadId = newId;
      setActiveThreadId(newId);
      setThreads((prev) => [newThread, ...prev]);
      nextHistoryForApi = [{ role: 'user', content: trimmed }];
    } else {
      const existing = threads.find((t) => t.id === targetThreadId)!;
      nextHistoryForApi = [
        ...existing.messages.map((m) => ({ role: m.role, content: m.content })),
        { role: 'user', content: trimmed },
      ];
      setThreads((prev) =>
        prev.map((t) =>
          t.id === targetThreadId
            ? { ...t, updatedAt: new Date().toISOString(), messages: [...t.messages, userMessage] }
            : t
        )
      );
    }

    setActiveTab('chat');
    setComposerText('');
    setIsSending(true);
    setStatusMessage('Analyzing your schedule...');

    const todayDate = weekDates[todayKey];
    const todayPlan = todayOverrides[todayDate] ?? schedule[todayKey];
    const todayLog = logsHistory[todayDate];

    try {
      const headers: Record<string, string> = {
        'Content-Type': 'application/json',
      };
      if (settings.sciteApiKeyOverride.trim()) {
        headers['x-scite-api-key'] = settings.sciteApiKeyOverride.trim();
      }
      if (settings.sciteEndpointUrl.trim()) {
        headers['x-scite-endpoint'] = settings.sciteEndpointUrl.trim();
      }

      const res = await fetch('/api/chat', {
        method: 'POST',
        headers,
        body: JSON.stringify({
          messages: nextHistoryForApi,
          schedule,
          todayKey,
          todayPlan,
          todayLog,
        }),
      });

      await assertEventStreamResponse(res);

      const reader = res.body?.getReader();
      if (!reader) throw new Error('Streaming response unavailable.');

      type ChatDonePayload = {
        reply: string;
        scitePapers?: ChatMessage['scitePapers'];
        consensus?: ChatMessage['consensus'];
        sciteFallbackUsed?: boolean;
        isHealthRelated?: boolean;
        adjustment?: WorkoutAdjustmentPayload;
      };

      const decoder = new TextDecoder();
      let buffer = '';
      let donePayload: ChatDonePayload | null = null;
      let streamError: string | null = null;

      while (true) {
        const { value, done } = await reader.read();
        if (done) break;
        buffer += decoder.decode(value, { stream: true });

        const rawEvents = buffer.split('\n\n');
        buffer = rawEvents.pop() ?? '';

        for (const rawEvent of rawEvents) {
          const lines = rawEvent.split('\n');
          let eventType = 'message';
          let dataLine = '';
          for (const l of lines) {
            if (l.startsWith('event: ')) eventType = l.slice(7).trim();
            if (l.startsWith('data: ')) dataLine += l.slice(6);
          }
          if (!dataLine) continue;
          const parsed = parseSseDataLine(dataLine);
          if (!parsed) continue;
          if (eventType === 'status' && typeof parsed.detail === 'string') {
            setStatusMessage(parsed.detail);
          } else if (eventType === 'done') {
            donePayload = parsed as unknown as ChatDonePayload;
          } else if (eventType === 'error') {
            streamError = typeof parsed.error === 'string' ? parsed.error : 'Chat failed.';
          }
        }
      }

      if (streamError) {
        throw new Error(streamError);
      }

      const assistantMsg: ChatMessage = {
        id: `msg_a_${Date.now()}`,
        role: 'assistant',
        content: donePayload?.reply || 'Done.',
        createdAt: new Date().toISOString(),
        scitePapers: donePayload?.scitePapers,
        consensus: donePayload?.consensus,
        sciteFallbackUsed: donePayload?.sciteFallbackUsed,
        isHealthRelated: donePayload?.isHealthRelated,
        adjustment: donePayload?.adjustment,
        adjustmentApplied: null,
      };

      setThreads((prev) =>
        prev.map((t) =>
          t.id === targetThreadId
            ? { ...t, updatedAt: new Date().toISOString(), messages: [...t.messages, assistantMsg] }
            : t
        )
      );
    } catch (err) {
      const errorText =
        err instanceof Error ? err.message : 'Unable to reach AI coach right now.';
      const errorMsg: ChatMessage = {
        id: `msg_err_${Date.now()}`,
        role: 'assistant',
        content: `I couldn't complete that request: ${errorText}`,
        createdAt: new Date().toISOString(),
      };
      setThreads((prev) =>
        prev.map((t) =>
          t.id === targetThreadId
            ? { ...t, updatedAt: new Date().toISOString(), messages: [...t.messages, errorMsg] }
            : t
        )
      );
    } finally {
      setIsSending(false);
      setStatusMessage(null);
    }
  };

  const handleApplyTodayOnly = (messageId: string, adjustment: WorkoutAdjustmentPayload) => {
    const targetDayKey = adjustment.dayKey || todayKey;
    const targetDate = weekDates[targetDayKey];
    const basePlan = todayOverrides[targetDate] ?? schedule[targetDayKey];
    const updatedPlan = applyWorkoutAdjustmentToPlan(basePlan, adjustment);

    setTodayOverrides((prev) => ({
      ...prev,
      [targetDate]: updatedPlan,
    }));

    setThreads((prev) =>
      prev.map((t) => ({
        ...t,
        messages: t.messages.map((m) =>
          m.id === messageId ? { ...m, adjustmentApplied: 'today' } : m
        ),
      }))
    );
  };

  const handleUpdateWeeklyTemplate = (messageId: string, adjustment: WorkoutAdjustmentPayload) => {
    const targetDayKey = adjustment.dayKey || todayKey;
    const basePlan = schedule[targetDayKey];
    const updatedPlan = applyWorkoutAdjustmentToPlan(basePlan, adjustment);

    setSchedule((prev) => (prev ? { ...prev, [targetDayKey]: updatedPlan } : prev));

    // Also clear any override for that day in the current week so the template takes effect cleanly
    const targetDate = weekDates[targetDayKey];
    setTodayOverrides((prev) => {
      const next = { ...prev };
      delete next[targetDate];
      return next;
    });

    setThreads((prev) =>
      prev.map((t) => ({
        ...t,
        messages: t.messages.map((m) =>
          m.id === messageId ? { ...m, adjustmentApplied: 'template' } : m
        ),
      }))
    );
  };

  const handleDeleteThread = (threadId: string) => {
    setThreads((prev) => prev.filter((t) => t.id !== threadId));
    if (activeThreadId === threadId) {
      setActiveThreadId(null);
    }
  };

  const handleResetDemo = () => {
    const seed = resetDemoWorkspace();
    setSchedule(seed.schedule);
    setLogsHistory(seed.logsHistory);
    setTodayOverrides({});
    setThreads([]);
    setActiveThreadId(null);
    setComposerText('');
    setSelectedDayKey(todayKey);
    setActiveTab('home');
    setRestTimerRunning(false);
    setRestTimerVisible(false);
    setRestSecondsLeft(0);
    setStatusMessage(null);
  };

  const handleResetSchedule = () => {
    clearAllWorkspaceData();
    setSchedule(null);
    setLogsHistory({});
    setTodayOverrides({});
    setThreads([]);
    setActiveThreadId(null);
    setComposerText('');
    setRestTimerRunning(false);
    setRestTimerVisible(false);
    setRestSecondsLeft(0);
    setStatusMessage(null);
  };

  return (
    <div className="flex h-screen overflow-hidden bg-white text-[#161618] dark:bg-[#0B0B0C] dark:text-[#F5F5F5]">
      <Sidebar
        activeTab={activeTab}
        activeThreadId={activeThreadId}
        threads={threads}
        adherence={adherence}
        isDesktopCollapsed={isDesktopCollapsed}
        isMobileOpen={isMobileSidebarOpen}
        onToggleDesktopCollapse={() => setIsDesktopCollapsed((v) => !v)}
        onCloseMobile={() => setIsMobileSidebarOpen(false)}
        onSelectHome={() => setActiveTab('home')}
        onSelectSchedule={() => setActiveTab('schedule')}
        onNewChat={handleNewChat}
        onSelectThread={(id) => {
          setActiveThreadId(id);
          setActiveTab('chat');
        }}
        onDeleteThread={handleDeleteThread}
        onResetDemo={handleResetDemo}
        onOpenSettings={() => setIsSettingsOpen(true)}
      />

      <div className="relative flex min-w-0 flex-1 flex-col">
        {/* Compact Top Header */}
        <header className="flex h-12 shrink-0 items-center justify-between border-b border-neutral-200 px-3 sm:px-4 dark:border-white/10">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => setIsMobileSidebarOpen(true)}
              aria-label="Open navigation menu"
              className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[#5A5755] hover:bg-neutral-100 lg:hidden dark:text-[#9D9795] dark:hover:bg-white/10"
            >
              <Menu className="h-5 w-5" />
            </button>

            {isDesktopCollapsed && (
              <button
                type="button"
                onClick={() => setIsDesktopCollapsed(false)}
                aria-label="Expand sidebar"
                className="hidden min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-[#5A5755] hover:bg-neutral-100 lg:inline-flex dark:text-[#9D9795] dark:hover:bg-white/10"
              >
                <PanelLeftOpen className="h-4 w-4" />
              </button>
            )}

            <span className="text-sm font-semibold text-[#161618] dark:text-[#F5F5F5] whitespace-nowrap">
              {activeTab === 'home'
                ? "Today's Workout"
                : activeTab === 'schedule'
                  ? 'Weekly Schedule'
                  : activeThread?.title || 'AI Coach'}
            </span>
          </div>

          <div className="text-xs font-medium text-[#5A5755] dark:text-[#CEB888] whitespace-nowrap">
            BoilerFit
          </div>
        </header>

        {/* Scrollable Main Content */}
        <main className="flex-1 overflow-y-auto">
          {activeTab === 'home' && (
            <TodayWorkoutView
              schedule={schedule}
              todayKey={todayKey}
              selectedDayKey={selectedDayKey}
              weekDates={weekDates}
              todayOverrides={todayOverrides}
              logsHistory={logsHistory}
              onSelectDay={setSelectedDayKey}
              onUpdateSet={handleUpdateSet}
              onToggleCardio={handleToggleCardio}
              onToggleRecoveryItem={handleToggleRecoveryItem}
              onAskAiForExercise={handleAskAiForExercise}
              onQuickPrompt={sendChatMessage}
            />
          )}

          {activeTab === 'schedule' && (
            <WeeklyScheduleView schedule={schedule} onUpdateSchedule={setSchedule} />
          )}

          {activeTab === 'chat' && (
            <ChatView
              messages={activeThread?.messages ?? []}
              statusMessage={statusMessage}
              isSending={isSending}
              todayKey={todayKey}
              onApplyTodayOnly={handleApplyTodayOnly}
              onUpdateWeeklyTemplate={handleUpdateWeeklyTemplate}
              onQuickPrompt={sendChatMessage}
            />
          )}
        </main>

        {/* Floating Rest Timer + Bottom Pill Chat Composer */}
        {activeTab !== 'schedule' && (
          <div className="pointer-events-none absolute inset-x-0 bottom-0 z-20 px-3 pb-3 pt-6 bg-gradient-to-t from-white via-white/95 to-transparent sm:px-6 sm:pb-4 dark:from-[#0B0B0C] dark:via-[#0B0B0C]/95">
            <div className="pointer-events-auto space-y-2">
              {restTimerVisible && (
                <RestTimerBar
                  secondsLeft={restSecondsLeft}
                  isRunning={restTimerRunning}
                  exerciseName={restExerciseName}
                  onAdjust={(delta) =>
                    setRestSecondsLeft((prev) => Math.max(5, prev + delta))
                  }
                  onTogglePause={() => setRestTimerRunning((v) => !v)}
                  onSkip={() => {
                    setRestTimerRunning(false);
                    setRestTimerVisible(false);
                  }}
                />
              )}

              <ChatComposer
                value={composerText}
                onChange={setComposerText}
                onSubmit={sendChatMessage}
                isLoading={isSending}
              />
            </div>
          </div>
        )}
      </div>

      {isSettingsOpen && (
        <SettingsModal
          settings={settings}
          onUpdateSettings={setSettings}
          onResetDemo={handleResetDemo}
          onResetSchedule={handleResetSchedule}
          onClose={() => setIsSettingsOpen(false)}
        />
      )}
    </div>
  );
}
