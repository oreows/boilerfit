import {
  CalendarDays,
  Dumbbell,
  MessageSquare,
  PanelLeftClose,
  Plus,
  RotateCcw,
  Settings,
  Trash2,
  X,
} from 'lucide-react';
import type { ChatThread } from '../types/fitness';

export type ActiveTab = 'home' | 'schedule' | 'chat';

interface SidebarProps {
  activeTab: ActiveTab;
  activeThreadId: string | null;
  threads: ChatThread[];
  adherence: { completedDays: number; totalDays: number };
  isDesktopCollapsed: boolean;
  isMobileOpen: boolean;
  onToggleDesktopCollapse: () => void;
  onCloseMobile: () => void;
  onSelectHome: () => void;
  onSelectSchedule: () => void;
  onNewChat: () => void;
  onSelectThread: (threadId: string) => void;
  onDeleteThread: (threadId: string) => void;
  onResetDemo: () => void;
  onOpenSettings: () => void;
}

export function Sidebar({
  activeTab,
  activeThreadId,
  threads,
  adherence,
  isDesktopCollapsed,
  isMobileOpen,
  onToggleDesktopCollapse,
  onCloseMobile,
  onSelectHome,
  onSelectSchedule,
  onNewChat,
  onSelectThread,
  onDeleteThread,
  onResetDemo,
  onOpenSettings,
}: SidebarProps) {
  const adherencePercent = Math.round((adherence.completedDays / adherence.totalDays) * 100);

  const sidebarContent = (
    <div className="flex h-full w-[268px] flex-col border-r border-neutral-200 bg-[#F7F7F8] text-[#161618] dark:border-white/10 dark:bg-[#161618] dark:text-[#F5F5F5]">
      {/* Top Row: Brand + Collapse */}
      <div className="flex items-center justify-between px-3 pt-3 pb-2">
        <span className="px-2 text-sm font-bold tracking-tight text-[#161618] dark:text-[#CEB888]">
          BoilerFit
        </span>
        <button
          type="button"
          onClick={onToggleDesktopCollapse}
          aria-label="Collapse sidebar"
          className="hidden min-h-[36px] min-w-[36px] items-center justify-center rounded-lg text-[#5A5755] hover:bg-neutral-200/70 hover:text-[#161618] lg:inline-flex dark:text-[#9D9795] dark:hover:bg-white/10 dark:hover:text-[#F5F5F5]"
        >
          <PanelLeftClose className="h-4 w-4" />
        </button>
        <button
          type="button"
          onClick={onCloseMobile}
          aria-label="Close navigation menu"
          className="inline-flex min-h-[40px] min-w-[40px] items-center justify-center rounded-lg text-[#5A5755] hover:bg-neutral-200/70 lg:hidden dark:text-[#9D9795] dark:hover:bg-white/10"
        >
          <X className="h-4 w-4" />
        </button>
      </div>

      {/* Primary Action: + New Chat */}
      <div className="px-3 py-1.5">
        <button
          type="button"
          onClick={() => {
            onNewChat();
            onCloseMobile();
          }}
          className="flex min-h-[42px] w-full items-center gap-2.5 rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-sm font-semibold text-[#161618] transition-colors hover:border-[#DAAA00] dark:border-[#CEB888]/25 dark:bg-[#1F1F23] dark:text-[#F5F5F5] dark:hover:border-[#DAAA00]"
        >
          <Plus className="h-4 w-4 text-[#DAAA00]" />
          <span>New Chat</span>
        </button>
      </div>

      {/* Primary Navigation */}
      <nav aria-label="Main navigation" className="space-y-1 px-3 py-2">
        <button
          type="button"
          onClick={() => {
            onSelectHome();
            onCloseMobile();
          }}
          className={`flex min-h-[42px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium transition-colors ${
            activeTab === 'home'
              ? 'bg-[#DAAA00] font-semibold text-black'
              : 'text-[#161618] hover:bg-neutral-200/70 dark:text-[#F5F5F5] dark:hover:bg-white/8'
          }`}
        >
          <Dumbbell className="h-4 w-4 shrink-0" />
          <span className="truncate">Home / Today&apos;s Workout</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onSelectSchedule();
            onCloseMobile();
          }}
          className={`flex min-h-[42px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium transition-colors ${
            activeTab === 'schedule'
              ? 'bg-[#DAAA00] font-semibold text-black'
              : 'text-[#161618] hover:bg-neutral-200/70 dark:text-[#F5F5F5] dark:hover:bg-white/8'
          }`}
        >
          <CalendarDays className="h-4 w-4 shrink-0" />
          <span className="truncate">Weekly Schedule</span>
        </button>
      </nav>

      {/* Subtle Weekly Adherence Progress Pill */}
      <div className="px-3 py-2">
        <div
          data-testid="weekly-adherence-pill"
          className="rounded-xl border border-neutral-200 bg-white px-3 py-2.5 dark:border-[#CEB888]/20 dark:bg-[#1F1F23]"
        >
          <div className="mb-1.5 flex flex-col gap-0.5 text-xs">
            <span className="text-[11px] font-medium text-[#5A5755] dark:text-[#9D9795]">
              Weekly Adherence
            </span>
            <span className="font-mono font-semibold tabular-nums text-[#161618] dark:text-[#CEB888] whitespace-nowrap">
              {adherence.completedDays} / {adherence.totalDays} Days Completed
            </span>
          </div>
          <div className="h-1.5 w-full overflow-hidden rounded-full bg-neutral-200 dark:bg-white/10">
            <div
              className="h-full rounded-full bg-[#DAAA00] transition-all duration-300"
              style={{ width: `${adherencePercent}%` }}
            />
          </div>
        </div>
      </div>

      {/* Recent Chat History */}
      <div className="mt-2 flex-1 overflow-y-auto px-3">
        <div className="mb-1.5 px-2 text-xs font-medium text-[#5A5755] dark:text-[#9D9795]">
          Recent Chats
        </div>
        {threads.length === 0 ? (
          <p className="px-2 py-2 text-xs text-[#9D9795]">
            Ask your coach a question below to start a thread.
          </p>
        ) : (
          <ul className="space-y-1">
            {threads.map((thread) => {
              const isSelected = activeTab === 'chat' && activeThreadId === thread.id;
              return (
                <li key={thread.id} className="group flex items-center gap-1">
                  <button
                    type="button"
                    onClick={() => {
                      onSelectThread(thread.id);
                      onCloseMobile();
                    }}
                    className={`flex min-h-[38px] min-w-0 flex-1 items-center gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs transition-colors ${
                      isSelected
                        ? 'bg-neutral-200 font-semibold text-[#161618] dark:bg-white/12 dark:text-[#F5F5F5]'
                        : 'text-[#5A5755] hover:bg-neutral-200/60 hover:text-[#161618] dark:text-[#9D9795] dark:hover:bg-white/8 dark:hover:text-[#F5F5F5]'
                    }`}
                  >
                    <MessageSquare className="h-3.5 w-3.5 shrink-0" />
                    <span className="truncate">{thread.title}</span>
                  </button>
                  <button
                    type="button"
                    onClick={() => onDeleteThread(thread.id)}
                    aria-label={`Delete chat '${thread.title}'`}
                    className="inline-flex min-h-[32px] min-w-[32px] items-center justify-center rounded-lg text-[#9D9795] opacity-0 transition-opacity hover:bg-red-500/10 hover:text-red-500 group-hover:opacity-100 focus:opacity-100"
                  >
                    <Trash2 className="h-3.5 w-3.5" />
                  </button>
                </li>
              );
            })}
          </ul>
        )}
      </div>

      {/* Bottom Demo Reset & Settings */}
      <div className="space-y-1 border-t border-neutral-200 p-3 dark:border-white/10">
        <button
          type="button"
          onClick={() => {
            onResetDemo();
            onCloseMobile();
          }}
          className="flex min-h-[40px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium text-[#161618] transition-colors hover:bg-neutral-200/70 dark:text-[#F5F5F5] dark:hover:bg-white/8"
        >
          <RotateCcw className="h-4 w-4 text-[#9A8048] dark:text-[#CEB888]" />
          <span>Reset Demo</span>
        </button>

        <button
          type="button"
          onClick={() => {
            onOpenSettings();
            onCloseMobile();
          }}
          className="flex min-h-[42px] w-full items-center gap-2.5 rounded-xl px-3 py-2 text-left text-sm font-medium text-[#161618] transition-colors hover:bg-neutral-200/70 dark:text-[#F5F5F5] dark:hover:bg-white/8"
        >
          <Settings className="h-4 w-4 text-[#9A8048] dark:text-[#CEB888]" />
          <span>Settings</span>
        </button>
      </div>
    </div>
  );

  return (
    <>
      {/* Desktop Collapsible Sidebar */}
      {!isDesktopCollapsed && (
        <aside className="hidden h-screen shrink-0 lg:block">{sidebarContent}</aside>
      )}

      {/* Mobile Slide-Over Drawer */}
      {isMobileOpen && (
        <div className="fixed inset-0 z-50 flex lg:hidden">
          <div
            className="fixed inset-0 bg-black/60 backdrop-blur-xs"
            onClick={onCloseMobile}
            aria-hidden="true"
          />
          <aside className="relative z-10 h-full">{sidebarContent}</aside>
        </div>
      )}
    </>
  );
}
