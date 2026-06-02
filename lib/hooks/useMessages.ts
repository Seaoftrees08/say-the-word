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
  const [messages, setMessages] = useState<Message[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    if (!roomId) {
      setLoading(false);
      return;
    }

    setLoading(true);

    const messagesRef = collection(db, "rooms", roomId, "messages");
    const q = query(messagesRef, orderBy("createdAt", "asc"));

    const unsubscribe = onSnapshot(
      q,
      (snapshot) => {
        const msgs: Message[] = [];
        snapshot.forEach((doc) => {
          msgs.push(doc.data() as Message);
        });
        setMessages(msgs);
        setLoading(false);
      },
      (err) => {
        console.error("メッセージ監視エラー:", err);
        setLoading(false);
      }
    );

    return () => unsubscribe();
  }, [roomId]);

  // ターゲット別にフィルタリング
  const enemyMessages = messages.filter((m) => m.target === "enemy");
  const godMessages = messages.filter((m) => m.target === "god");

  return { messages, enemyMessages, godMessages, loading };
}
