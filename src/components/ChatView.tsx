import { useEffect, useRef, useState } from 'react';
import {
  BookOpen,
  CalendarCheck,
  CalendarPlus,
  Check,
  ChevronDown,
  ChevronUp,
  ExternalLink,
  FlaskConical,
  Loader2,
  ShieldAlert,
} from 'lucide-react';
import type {
  ChatMessage,
  ConsensusLevel,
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

const CONSENSUS_CONFIG: Record<
  ConsensusLevel,
  { label: string; className: string }
> = {
  strong: {
    label: 'Strong Consensus',
    className:
      'border-emerald-500/30 bg-emerald-500/15 text-emerald-700 dark:text-emerald-300',
  },
  mixed: {
    label: 'Mixed Evidence',
    className:
      'border-amber-500/30 bg-amber-500/15 text-amber-700 dark:text-amber-300',
  },
  emerging: {
    label: 'Emerging Research',
    className:
      'border-[#CEB888]/40 bg-[#CEB888]/15 text-[#7A6434] dark:text-[#CEB888]',
  },
};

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
  const [sourcesOpen, setSourcesOpen] = useState(false);
  const [highlightedPaper, setHighlightedPaper] = useState<number | null>(null);

  const papers = message.scitePapers ?? [];

  const handleSelectCitation = (indexOneBased: number) => {
    setSourcesOpen(true);
    setHighlightedPaper(indexOneBased);
  };

  return (
    <div className="space-y-3">
      {/* Consensus Meter Badge or Graceful Fallback Badge */}
      {message.consensus && papers.length > 0 && (
        <div className="flex flex-wrap items-center gap-2">
          <span
            data-testid="consensus-meter-badge"
            className={`inline-flex items-center gap-1.5 rounded-lg border px-2.5 py-1 text-xs font-semibold ${
              CONSENSUS_CONFIG[message.consensus].className
            }`}
          >
            <FlaskConical className="h-3.5 w-3.5" />
            <span>{CONSENSUS_CONFIG[message.consensus].label}</span>
          </span>
          <span className="text-xs text-[#5A5755] dark:text-[#9D9795]">
            Based on {papers.length} peer-reviewed {papers.length === 1 ? 'study' : 'studies'} via Scite
          </span>
        </div>
      )}

      {message.sciteFallbackUsed && (
        <div
          data-testid="scite-fallback-badge"
          className="inline-flex items-center gap-1.5 rounded-lg border border-neutral-300 bg-[#F7F7F8] px-2.5 py-1 text-xs text-[#5A5755] dark:border-white/15 dark:bg-[#161618] dark:text-[#9D9795]"
        >
          <BookOpen className="h-3.5 w-3.5 text-[#CEB888]" />
          <span>Scite not connected — showing general guidance</span>
        </div>
      )}

      {/* Markdown Body with Clickable [1], [2] Citations */}
      <MarkdownWithCitations
        content={message.content}
        citationCount={papers.length}
        onSelectCitation={handleSelectCitation}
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

      {/* Collapsible Scientific Sources (via Scite) Drawer */}
      {papers.length > 0 && (
        <div className="rounded-xl border border-neutral-200 bg-[#F7F7F8] dark:border-[#CEB888]/20 dark:bg-[#161618]">
          <button
            type="button"
            aria-expanded={sourcesOpen}
            onClick={() => setSourcesOpen((v) => !v)}
            className="flex min-h-[42px] w-full items-center justify-between px-3.5 py-2 text-left text-xs font-semibold text-[#161618] dark:text-[#CEB888]"
          >
            <span className="flex items-center gap-2">
              <BookOpen className="h-3.5 w-3.5" />
              <span>Scientific Sources (via Scite) · {papers.length}</span>
            </span>
            {sourcesOpen ? <ChevronUp className="h-4 w-4" /> : <ChevronDown className="h-4 w-4" />}
          </button>

          {sourcesOpen && (
            <div className="divide-y divide-neutral-200 border-t border-neutral-200 dark:divide-white/10 dark:border-white/10">
              {papers.map((paper, idx) => {
                const indexNum = idx + 1;
                const isHighlighted = highlightedPaper === indexNum;
                const doiUrl = paper.doi
                  ? `https://doi.org/${encodeURIComponent(paper.doi)}`
                  : paper.url;

                return (
                  <div
                    key={paper.id}
                    className={`p-3.5 text-xs transition-colors ${
                      isHighlighted ? 'bg-[#DAAA00]/10' : ''
                    }`}
                  >
                    <div className="flex items-start justify-between gap-2">
                      <div className="font-semibold text-[#161618] dark:text-[#F5F5F5]">
                        <span className="mr-1.5 font-mono text-[#9A8048] dark:text-[#DAAA00]">
                          [{indexNum}]
                        </span>
                        {paper.title}
                      </div>
                      {doiUrl && (
                        <a
                          href={doiUrl}
                          target="_blank"
                          rel="noopener noreferrer"
                          aria-label={`Open DOI for ${paper.title}`}
                          className="inline-flex shrink-0 items-center gap-1 text-[11px] font-medium text-[#9A8048] hover:underline dark:text-[#CEB888]"
                        >
                          <span>DOI</span>
                          <ExternalLink className="h-3 w-3" />
                        </a>
                      )}
                    </div>

                    <div className="mt-1 text-[11px] text-[#5A5755] dark:text-[#9D9795]">
                      {[
                        paper.authors.length > 0 ? paper.authors.slice(0, 3).join(', ') : null,
                        paper.year ? String(paper.year) : null,
                        paper.journal || null,
                      ]
                        .filter(Boolean)
                        .join(' · ')}
                    </div>

                    <div className="mt-2 flex flex-wrap items-center gap-3 font-mono text-[11px] tabular-nums">
                      <span className="text-emerald-700 dark:text-emerald-400">
                        Supporting: {paper.supporting}
                      </span>
                      <span className="text-[#5A5755] dark:text-[#9D9795]">
                        Mentioning: {paper.mentioning}
                      </span>
                      <span className="text-amber-700 dark:text-amber-400">
                        Contrasting: {paper.contrasting}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      )}

      {/* Subtle Medical Disclaimer for health/science answers */}
      {(message.isHealthRelated || papers.length > 0 || message.sciteFallbackUsed) && (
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
            sports science via Scite.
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
