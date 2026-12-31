"use client";

import { useState, useEffect } from "react";
import { db } from "@/lib/firebase";
import {
  collection,
  query,
  orderBy,
  onSnapshot,
} from "firebase/firestore";
import type { Message } from "@/lib/types";

export function useMessages(roomId: string | null) {
  const [result, setResult] = useState<{ roomId: string; messages: Message[] } | null>(null);

  useEffect(() => {
    if (!roomId) return;

    const messagesRef = collection(db, "rooms", roomId, "messages");
    const q = query(messagesRef, orderBy("createdAt", "asc"));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const msgs: Message[] = [];
        snapshot.forEach((doc) => {
          msgs.push(doc.data() as Message);
        });
        setResult({ roomId, messages: msgs });
      },
      (err) => {
        console.error("メッセージ監視エラー:", err);
        setResult((previous) => previous?.roomId === roomId ? previous : { roomId, messages: [] });
      }
    );

    return () => unsubscribe();
  }, [roomId]);

  // ターゲット別にフィルタリング
  const current = result?.roomId === roomId ? result : null;
  const messages = current?.messages ?? [];
  const loading = roomId !== null && !current;
  const enemyMessages = messages.filter((m) => m.target === "enemy");
  const godMessages = messages.filter((m) => m.target === "god");

  return { messages, enemyMessages, godMessages, loading };
}
