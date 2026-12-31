"use client";

import { useSyncExternalStore } from "react";
import type { RoomPublic } from "@/lib/types";

function subscribeToClock(onTick: () => void) {
  const timer = setInterval(onTick, 1000);
  return () => clearInterval(timer);
}

function getClockSnapshot() {
  return Math.floor(Date.now() / 1000) * 1000;
}

export function useHintRecovery(room: RoomPublic | null) {
  const now = useSyncExternalStore(subscribeToClock, getClockSnapshot, () => null);
  if (!room || room.status !== "playing") {
    return { availableHints: 0, nextRecoveryIn: null, isUnlimitedMode: false };
  }

  const { m, o, unlimitedLastMinute } = room.settings;
  const { endTime } = room;
  const elapsed = now !== null && room.lastHintRecoveryTime
    ? Math.max(0, now - room.lastHintRecoveryTime)
    : 0;
  const interval = m * 1000;
  const recoveries = m > 0 ? Math.floor(elapsed / interval) : 0;

  return {
    availableHints: room.currentHintCount + recoveries * o,
    nextRecoveryIn: m > 0 ? Math.ceil((interval - elapsed % interval) / 1000) : null,
    isUnlimitedMode: Boolean(
      unlimitedLastMinute && endTime && now !== null && Math.floor((endTime - now) / 1000) <= 60,
    ),
  };
}
