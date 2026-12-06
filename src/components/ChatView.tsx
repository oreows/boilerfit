import { useEffect, useRef } from 'react';
import {
  CalendarCheck,
  CalendarPlus,
  Check,
  Loader2,
  ShieldAlert,
} from 'lucide-react';
import type {
  ChatMessage,
  DayKey,
  WorkoutAdjustmentPayload,
} from '../types/fitness';
import { DAY_NAMES } from '../utils/planner';
import { MarkdownWithCitations } from './MarkdownWithCitations';

interface ChatViewProps {
  messages: ChatMessage[];
  statusMessage: string | null;
  isSending: boolean;
  todayKey: DayKey;
  onApplyTodayOnly: (messageId: string, adjustment: WorkoutAdjustmentPayload) => void;
  onUpdateWeeklyTemplate: (messageId: string, adjustment: WorkoutAdjustmentPayload) => void;
  onQuickPrompt: (prompt: string) => void;
}

function AssistantMessageBlock({
  message,
  todayKey,
  onApplyTodayOnly,
  onUpdateWeeklyTemplate,
}: {
  message: ChatMessage;
  todayKey: DayKey;
  onApplyTodayOnly: (messageId: string, adjustment: WorkoutAdjustmentPayload) => void;
  onUpdateWeeklyTemplate: (messageId: string, adjustment: WorkoutAdjustmentPayload) => void;
}) {
  return (
    <div className="space-y-3">
      <MarkdownWithCitations
        content={message.content}
        citationCount={0}
        onSelectCitation={() => {}}
      />

      {/* Chat <-> Calendar Action Loop Card */}
      {message.adjustment && (
        <div className="rounded-2xl border border-[#CEB888]/35 bg-[#F7F7F8] p-4 dark:bg-[#161618]">
          <div className="text-xs font-semibold text-[#9A8048] dark:text-[#CEB888]">
            Proposed Schedule Adjustment · {DAY_NAMES[message.adjustment.dayKey || todayKey]}
          </div>
          <div className="mt-1 text-sm font-medium text-[#161618] dark:text-[#F5F5F5]">
            {message.adjustment.summary}
          </div>

          <div className="mt-3 flex flex-wrap items-center gap-2">
            {message.adjustmentApplied ? (
              <div className="inline-flex items-center gap-1.5 text-xs font-semibold text-emerald-700 dark:text-emerald-400">
                <Check className="h-4 w-4" />
                <span>
                  {message.adjustmentApplied === 'today'
                    ? 'Applied to Today Only'
                    : 'Updated Weekly Template'}
                </span>
              </div>
            ) : (
              <>
                <button
                  type="button"
                  onClick={() => onApplyTodayOnly(message.id, message.adjustment!)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl bg-[#DAAA00] px-3.5 py-2 text-xs font-semibold text-black transition-colors hover:bg-[#c59a00] whitespace-nowrap shrink-0"
                >
                  <CalendarCheck className="h-3.5 w-3.5" />
                  <span>Apply to Today Only</span>
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateWeeklyTemplate(message.id, message.adjustment!)}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-xl border border-neutral-300 bg-white px-3.5 py-2 text-xs font-semibold text-[#161618] transition-colors hover:border-[#DAAA00] dark:border-[#CEB888]/30 dark:bg-[#1F1F23] dark:text-[#F5F5F5] dark:hover:border-[#DAAA00] whitespace-nowrap shrink-0"
                >
                  <CalendarPlus className="h-3.5 w-3.5 text-[#CEB888]" />
                  <span>Update Weekly Template</span>
                </button>
              </>
            )}
          </div>
        </div>
      )}

      {/* Subtle Medical Disclaimer for health/science answers */}
      {message.isHealthRelated && (
        <p className="flex items-center gap-1.5 text-[11px] text-[#9D9795]">
          <ShieldAlert className="h-3 w-3 shrink-0" />
          <span>
            Educational fitness &amp; sports-science guidance only; consult a qualified healthcare
            professional for medical advice or injury diagnosis.
          </span>
        </p>
      )}
    </div>
  );
}

export function ChatView({
  messages,
  statusMessage,
  isSending,
  todayKey,
  onApplyTodayOnly,
  onUpdateWeeklyTemplate,
  onQuickPrompt,
}: ChatViewProps) {
  const bottomRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    bottomRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [messages, statusMessage]);

  return (
    <div className="mx-auto w-full max-w-3xl px-4 pt-6 pb-36 sm:px-6">
      {messages.length === 0 ? (
        <div className="py-12 text-center">
          <h1 className="text-2xl font-bold tracking-tight text-[#161618] dark:text-[#F5F5F5]">
            Schedule-Aware AI Coach
          </h1>
          <p className="mx-auto mt-2 max-w-md text-sm text-[#5A5755] dark:text-[#9D9795]">
            Ask about exercise swaps, progressive overload, recovery spacing, or evidence-backed
            sports science.
          </p>

          <div className="mt-6 flex flex-wrap justify-center gap-2">
            {[
              'Swap an exercise for a joint-friendly option',
              'What does research say about creatine timing?',
              'How should I space cardio and leg day?',
            ].map((q) => (
              <button
                key={q}
                type="button"
                onClick={() => onQuickPrompt(q)}
                className="min-h-[40px] rounded-xl border border-neutral-200 bg-[#F7F7F8] px-3.5 py-2 text-xs font-medium text-[#161618] transition-colors hover:border-[#DAAA00] dark:border-[#CEB888]/20 dark:bg-[#161618] dark:text-[#F5F5F5] dark:hover:border-[#DAAA00]"
              >
                {q}
              </button>
            ))}
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          {messages.map((msg) =>
            msg.role === 'user' ? (
              <div key={msg.id} className="flex justify-end">
                <div className="max-w-[85%] rounded-2xl border border-neutral-200 bg-[#F7F7F8] px-4 py-2.5 text-sm leading-relaxed text-[#161618] dark:border-[#CEB888]/20 dark:bg-[#1F1F23] dark:text-[#F5F5F5]">
                  {msg.content}
                </div>
              </div>
            ) : (
              <div key={msg.id} className="w-full">
                <AssistantMessageBlock
                  message={msg}
                  todayKey={todayKey}
                  onApplyTodayOnly={onApplyTodayOnly}
                  onUpdateWeeklyTemplate={onUpdateWeeklyTemplate}
                />
              </div>
            )
          )}

          {isSending && (
            <div
              role="status"
              className="flex items-center gap-2.5 text-xs font-medium text-[#9A8048] dark:text-[#CEB888]"
            >
              <Loader2 className="h-4 w-4 animate-spin text-[#DAAA00]" />
              <span>{statusMessage || 'Thinking...'}</span>
            </div>
          )}

          <div ref={bottomRef} />
        </div>
      )}
    </div>
  );
}
