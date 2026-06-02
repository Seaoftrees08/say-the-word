"use client";

import { useState, useEffect } from "react";
import { db } from "@/lib/firebase";
import { doc, onSnapshot } from "firebase/firestore";
import type { RoomPublic } from "@/lib/types";

export function useRoom(roomId: string | null) {
  const [room, setRoom] = useState<RoomPublic | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!roomId) {
      setLoading(false);
      return;
    }

    setLoading(true);
    setError(null);

    const unsubscribe = onSnapshot(
      doc(db, "rooms", roomId),
      (snapshot) => {
        if (snapshot.exists()) {
          const data = snapshot.data() as RoomPublic;
          setRoom(data);
        } else {
          setError("ルームが見つかりません");
          setRoom(null);
        }
        setLoading(false);
      },
      (err) => {
        console.error("ルーム監視エラー:", err);
        setError("ルーム情報の取得に失敗しました");
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [roomId]);

  return { room, loading, error };
}
