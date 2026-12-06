import { AlertTriangle, CheckCircle2 } from 'lucide-react';
import type { SplitHealthResult } from '../utils/planner';

interface SplitHealthBarProps {
  health: SplitHealthResult;
}

export function SplitHealthBar({ health }: SplitHealthBarProps) {
  return (
    <div className="rounded-xl border border-neutral-200 bg-[#F7F7F8] px-4 py-3 dark:border-[#CEB888]/20 dark:bg-[#161618]">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2 text-xs font-medium text-[#5A5755] dark:text-[#9D9795]">
          <span className="text-[#161618] dark:text-[#F5F5F5] font-semibold">Split Health Check</span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums text-[#161618] dark:text-[#CEB888]">
            {health.liftingDays} Lifting
          </span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums text-[#161618] dark:text-[#CEB888]">
            {health.cardioDays} Cardio
          </span>
          <span aria-hidden="true">·</span>
          <span className="tabular-nums text-[#161618] dark:text-[#CEB888]">
            {health.restDays} Rest
          </span>
        </div>

        {health.plannedDays === 7 && health.warnings.length === 0 && (
          <div className="flex items-center gap-1.5 text-xs font-medium text-emerald-700 dark:text-emerald-400">
            <CheckCircle2 className="h-3.5 w-3.5 shrink-0" />
            <span>Balanced recovery spacing</span>
          </div>
        )}
      </div>

      {health.warnings.length > 0 && (
        <div className="mt-2.5 space-y-1.5 border-t border-neutral-200 pt-2.5 dark:border-white/10">
          {health.warnings.map((warning, idx) => (
            <div
              key={idx}
              className="flex items-start gap-2 text-xs leading-relaxed text-amber-700 dark:text-amber-300"
            >
              <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0 text-amber-600 dark:text-amber-400" />
              <span>{warning}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
