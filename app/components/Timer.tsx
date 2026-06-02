"use client";

import { useState, useEffect, useCallback } from "react";
import { Clock, AlertTriangle } from "lucide-react";

interface TimerProps {
  endTime: number | null;
  onTimeUp: () => void;
  onLastMinute: () => void;
  lastMinuteTriggered: boolean;
}

export default function Timer({
  endTime,
  onTimeUp,
  onLastMinute,
  lastMinuteTriggered,
}: TimerProps) {
  const [remaining, setRemaining] = useState<number>(0);
  const [isLastMinute, setIsLastMinute] = useState(false);

  const calculateRemaining = useCallback(() => {
    if (!endTime) return 0;
    return Math.max(0, Math.floor((endTime - Date.now()) / 1000));
  }, [endTime]);

  useEffect(() => {
    const update = () => {
      const secs = calculateRemaining();
      setRemaining(secs);

      if (secs <= 60 && secs > 0 && !isLastMinute) {
        setIsLastMinute(true);
        if (!lastMinuteTriggered) {
          onLastMinute();
        }
      }

      if (secs <= 0) {
        onTimeUp();
      }
    };

    update();
    const interval = setInterval(update, 1000);
    return () => clearInterval(interval);
  }, [
    calculateRemaining,
    onTimeUp,
    onLastMinute,
    isLastMinute,
    lastMinuteTriggered,
  ]);

  const minutes = Math.floor(remaining / 60);
  const seconds = remaining % 60;
  const formatted = `${minutes}:${seconds.toString().padStart(2, "0")}`;

  // 残り時間の割合に基づくカラー
  const getTimerClass = () => {
    if (remaining <= 30) return "timer-critical";
    if (remaining <= 60) return "timer-warning";
    return "timer-normal";
  };

  return (
    <div className={`timer-container ${getTimerClass()}`}>
      <div className="timer-inner">
        {remaining <= 60 ? (
          <AlertTriangle className="w-5 h-5 animate-pulse" />
        ) : (
          <Clock className="w-5 h-5" />
        )}
        <span className="timer-digits font-mono text-2xl font-bold tracking-wider">
          {formatted}
        </span>
      </div>
      {remaining <= 60 && remaining > 0 && (
        <div className="timer-label text-[10px] uppercase tracking-widest mt-0.5 opacity-80">
          ラストスパート
        </div>
      )}
    </div>
  );
}
