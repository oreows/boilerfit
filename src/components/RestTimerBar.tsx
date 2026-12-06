import { Minus, Pause, Play, Plus, Timer, X } from 'lucide-react';

interface RestTimerBarProps {
  secondsLeft: number;
  isRunning: boolean;
  exerciseName?: string;
  onAdjust: (deltaSeconds: number) => void;
  onTogglePause: () => void;
  onSkip: () => void;
}

export function RestTimerBar({
  secondsLeft,
  isRunning,
  exerciseName,
  onAdjust,
  onTogglePause,
  onSkip,
}: RestTimerBarProps) {
  const mins = Math.floor(secondsLeft / 60);
  const secs = secondsLeft % 60;
  const formatted = `${mins}:${String(secs).padStart(2, '0')}`;

  return (
    <div
      data-testid="rest-timer-bar"
      role="region"
      aria-label="Rest timer"
      className="mx-auto flex w-full max-w-md items-center justify-between gap-2 rounded-2xl border border-[#CEB888]/40 bg-[#161618] px-3.5 py-2 text-[#F5F5F5] shadow-lg dark:bg-[#1F1F23]"
    >
      <div className="flex min-w-0 items-center gap-2.5">
        <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-lg bg-[#DAAA00] text-black">
          <Timer className="h-4 w-4" />
        </div>
        <div className="min-w-0">
          <div className="font-mono text-base font-bold leading-none tabular-nums text-[#DAAA00]">
            {formatted}
          </div>
          <div className="mt-0.5 truncate text-[11px] text-[#9D9795]">
            {exerciseName ? `Rest · ${exerciseName}` : 'Rest timer'}
          </div>
        </div>
      </div>

      <div className="flex items-center gap-1 shrink-0">
        <button
          type="button"
          onClick={() => onAdjust(-15)}
          aria-label="Subtract 15 seconds"
          className="inline-flex min-h-[36px] items-center gap-0.5 rounded-lg border border-white/15 px-2 py-1 font-mono text-xs font-medium text-[#F5F5F5] hover:border-[#CEB888]"
        >
          <Minus className="h-3 w-3" />
          <span>15s</span>
        </button>

        <button
          type="button"
          onClick={() => onAdjust(15)}
          aria-label="Add 15 seconds"
          className="inline-flex min-h-[36px] items-center gap-0.5 rounded-lg border border-white/15 px-2 py-1 font-mono text-xs font-medium text-[#F5F5F5] hover:border-[#CEB888]"
        >
          <Plus className="h-3 w-3" />
          <span>15s</span>
        </button>

        <button
          type="button"
          onClick={onTogglePause}
          aria-label={isRunning ? 'Pause rest timer' : 'Resume rest timer'}
          className="inline-flex min-h-[36px] min-w-[36px] items-center justify-center rounded-lg border border-white/15 text-[#F5F5F5] hover:border-[#CEB888]"
        >
          {isRunning ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
        </button>

        <button
          type="button"
          onClick={onSkip}
          className="inline-flex min-h-[36px] items-center gap-1 rounded-lg bg-white/10 px-2.5 py-1 text-xs font-semibold text-[#F5F5F5] hover:bg-white/20"
        >
          <span>Skip</span>
          <X className="h-3 w-3" />
        </button>
      </div>
    </div>
  );
}
