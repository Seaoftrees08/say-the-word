import { adminDb } from "@/lib/firebase-admin";
import { getEnemyModel, getEnemySystemPrompt } from "@/lib/vertex-ai";
import type { Room, Message, ChatRequest } from "@/lib/types";

export async function POST(request: Request) {
  try {
    const body: ChatRequest = await request.json();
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

    // 時間切れチェック
    if (room.endTime && Date.now() > room.endTime) {
      await adminDb.collection("rooms").doc(roomId).update({
        status: "finished",
        won: false,
      });
      return Response.json(
        { error: "制限時間が過ぎています" },
        { status: 400 }
      );
    }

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
      target: "enemy",
      type: "player",
      createdAt: Date.now(),
    };
    await messagesRef.doc(playerMessage.messageId).set(playerMessage);

    // 直近5件の敵AIとの会話を取得
    const recentMessages = await messagesRef
      .where("target", "==", "enemy")
      .orderBy("createdAt", "desc")
      .limit(10)
      .get();

    const conversationHistory = recentMessages.docs
      .map((doc) => doc.data() as Message)
      .reverse()
      .map((msg) => ({
        role: msg.type === "player" ? "user" : "model",
        parts: [
          {
            text:
              msg.type === "player"
                ? `[${msg.senderName}]: ${msg.text}`
                : msg.text,
          },
        ],
      }));

    // 敵AIを呼び出し
    const model = getEnemyModel();
    const chat = model.startChat({
      history: conversationHistory.slice(0, -1), // 最後のメッセージは sendMessage で送る
      systemInstruction: {
        role: "user",
        parts: [{ text: getEnemySystemPrompt(room.killerWord) }],
      },
    });

    const result = await chat.sendMessage([
      { text: `[${playerName}]: ${message}` },
    ]);
    const aiResponseText =
      result.response?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ||
      "...";

    // AIの回答を保存
    const aiMessage: Message = {
      messageId: `msg_${Date.now()}_${Math.random().toString(36).substring(2, 6)}`,
      senderId: "enemy-ai",
      senderName: "敵AI",
      text: aiResponseText,
      target: "enemy",
      type: "ai",
      createdAt: Date.now(),
    };
    await messagesRef.doc(aiMessage.messageId).set(aiMessage);

    // キラーワード検出
    const killerWordFound = aiResponseText.includes(room.killerWord);
    if (killerWordFound) {
      await adminDb.collection("rooms").doc(roomId).update({
        status: "finished",
        won: true,
      });
    }

    return Response.json({
      success: true,
      killerWordFound,
      aiResponse: aiResponseText,
    });
  } catch (error) {
    console.error("チャットエラー:", error);
    return Response.json(
      { error: "メッセージの送信に失敗しました" },
      { status: 500 }
    );
  }
}
