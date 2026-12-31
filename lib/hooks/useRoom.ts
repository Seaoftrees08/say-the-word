"use client";

import { useState, useEffect } from "react";
import { db } from "@/lib/firebase";
import { doc, onSnapshot } from "firebase/firestore";
import type { RoomPublic } from "@/lib/types";

export function useRoom(roomId: string | null) {
  const [result, setResult] = useState<{
    roomId: string;
    room: RoomPublic | null;
    error: string | null;
  } | null>(null);

  useEffect(() => {
    if (!roomId) return;

    const unsubscribe = onSnapshot(
      doc(db, "rooms", roomId),
      (snapshot) => {
        const room = snapshot.data() as RoomPublic | undefined;
        setResult({ roomId, room: room ?? null, error: room ? null : "ルームが見つかりません" });
      },
      (err) => {
        console.error("ルーム監視エラー:", err);
        setResult({ roomId, room: null, error: "ルーム情報の取得に失敗しました" });
      }
    );

    return () => unsubscribe();
  }, [roomId]);

  const current = result?.roomId === roomId ? result : null;
  return { room: current?.room ?? null, loading: roomId !== null && !current, error: current?.error ?? null };
}
