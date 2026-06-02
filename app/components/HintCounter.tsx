"use client";

import { Sparkles, Clock } from "lucide-react";

interface HintCounterProps {
  availableHints: number;
  nextRecoveryIn: number | null;
}

export default function HintCounter({
  availableHints,
  nextRecoveryIn,
}: HintCounterProps) {
  return (
    <div className="hint-counter">
      <div className="hint-counter-main">
        <Sparkles className="w-4 h-4 text-amber-400" />
        <span className="text-sm font-medium text-zinc-300">ヒント残り</span>
        <span
          className={`hint-count text-lg font-bold ${
            availableHints > 0 ? "text-amber-400" : "text-red-400"
          }`}
        >
          {availableHints}
        </span>
        <span className="text-xs text-zinc-500">回</span>
      </div>
      {nextRecoveryIn !== null && nextRecoveryIn > 0 && (
        <div className="hint-recovery flex items-center gap-1 text-[10px] text-zinc-500">
          <Clock className="w-3 h-3" />
          <span>回復まで {nextRecoveryIn}秒</span>
        </div>
      )}
    </div>
  );
}
