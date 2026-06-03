import { adminDb } from "@/lib/firebase-admin";
import { generateGodContent, getGodSystemPrompt } from "@/lib/genai";
import type { Room, Message, HintRequest } from "@/lib/types";

export async function POST(request: Request) {
  try {
    const body: HintRequest = await request.json();
    const { roomId, playerId, playerName, message } = body;

    if (!roomId || !playerId || !message) {
      return Response.json(
        { error: "必要なパラメータが不足しています" },
        { status: 400 }
      );
    }

    // ルーム情報取得
    const roomDoc = await adminDb.collection("rooms").doc(roomId).get();
    if (!roomDoc.exists) {
      return Response.json(
        { error: "ルームが見つかりません" },
        { status: 404 }
      );
    }

    const room = roomDoc.data() as Room;
    if (room.status !== "playing") {
      return Response.json(
        { error: "ゲームが進行中ではありません" },
        { status: 400 }
      );
    }

    // ヒント回数チェック — 回復処理も含む
    const now = Date.now();
    let currentCount = room.currentHintCount;
    let lastRecovery = room.lastHintRecoveryTime || now;

    // 経過時間に基づくヒント回復
    if (room.settings.m > 0) {
      const elapsed = now - lastRecovery;
      const recoveries = Math.floor(elapsed / (room.settings.m * 1000));
      if (recoveries > 0) {
        currentCount += recoveries * room.settings.o;
        lastRecovery = lastRecovery + recoveries * room.settings.m * 1000;
      }
    }

    let isUnlimited = false;
    if (room.settings.unlimitedLastMinute && room.endTime) {
      const remainingSeconds = Math.max(0, Math.floor((room.endTime - now) / 1000));
      if (remainingSeconds <= 60) {
        isUnlimited = true;
      }
    }

    if (!isUnlimited && currentCount <= 0) {
      return Response.json(
        { error: "ヒントの残り回数がありません。回復をお待ちください。" },
        { status: 400 }
      );
    }

    if (!isUnlimited) {
      // ヒント回数をデクリメント
      currentCount -= 1;
    }

    await adminDb.collection("rooms").doc(roomId).update({
      currentHintCount: currentCount,
      lastHintRecoveryTime: lastRecovery,
    });

    const messagesRef = adminDb
      .collection("rooms")
      .doc(roomId)
      .collection("messages");

    // プレイヤーのメッセージを保存
    const playerMessage: Message = {
      messageId: `msg_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      senderId: playerId,
      senderName: playerName,
      text: message,
      target: "god",
      type: "player",
      createdAt: Date.now(),
    };
    await messagesRef.doc(playerMessage.messageId).set(playerMessage);

    // 神AIを呼び出し（1問1答、履歴なし）
    let aiResponseText: string;
    try {
      aiResponseText = await generateGodContent(
        getGodSystemPrompt(room.killerWord),
        message
      );
    } catch (error) {
      console.error("神AI呼び出しエラー:", error);
      return Response.json(
        { error: "AIが利用できません" },
        { status: 503 }
      );
    }

    // AIの回答を保存
    const aiMessage: Message = {
      messageId: `msg_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      senderId: "god-ai",
      senderName: "神AI",
      text: aiResponseText,
      target: "god",
      type: "ai",
      createdAt: Date.now(),
    };
    await messagesRef.doc(aiMessage.messageId).set(aiMessage);

    return Response.json({
      success: true,
      aiResponse: aiResponseText,
      remainingHints: currentCount,
    });
  } catch (error) {
    console.error("ヒントエラー:", error);
    return Response.json(
      { error: "ヒントの取得に失敗しました" },
      { status: 500 }
    );
  }
}
