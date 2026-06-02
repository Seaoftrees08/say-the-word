"use client";

import { useState, useEffect, useCallback } from "react";
import type { RoomPublic } from "@/lib/types";

export function useHintRecovery(room: RoomPublic | null) {
  const [availableHints, setAvailableHints] = useState(0);
  const [nextRecoveryIn, setNextRecoveryIn] = useState<number | null>(null);

  const calculateHints = useCallback(() => {
    if (!room || room.status !== "playing") {
      setAvailableHints(0);
      setNextRecoveryIn(null);
      return;
    }

    const now = Date.now();
    let currentCount = room.currentHintCount;
    const lastRecovery = room.lastHintRecoveryTime || now;
    const { m, o } = room.settings;

    // 経過時間に基づく回復計算
    if (m > 0) {
      const elapsed = now - lastRecovery;
      const recoveries = Math.floor(elapsed / (m * 1000));
      currentCount += recoveries * o;

      // 次の回復までの残り時間
      const timeSinceLastRecovery = elapsed - recoveries * m * 1000;
      const remaining = m * 1000 - timeSinceLastRecovery;
      setNextRecoveryIn(Math.ceil(remaining / 1000));
    } else {
      setNextRecoveryIn(null);
    }

    setAvailableHints(currentCount);
  }, [room]);

  useEffect(() => {
    calculateHints();
    const interval = setInterval(calculateHints, 1000);
    return () => clearInterval(interval);
  }, [calculateHints]);

  return { availableHints, nextRecoveryIn };
}
