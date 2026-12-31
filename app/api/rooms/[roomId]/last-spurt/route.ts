import { adminDb } from "@/lib/firebase-admin";
import { generateGodContent, getLastSpurtPrompt } from "@/lib/genai";
import type { Room, Message } from "@/lib/types";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ roomId: string }> }
) {
  try {
    const { roomId } = await params;

    const roomRef = adminDb.collection("rooms").doc(roomId);
    const roomDoc = await roomRef.get();
    if (!roomDoc.exists) {
      return Response.json(
        { error: "ルームが見つかりません" },
        { status: 404 }
      );
    }

    const room = roomDoc.data() as Room;

    if (room.lastSpurtHintSent) {
      return Response.json(
        { error: "ラストスパートヒントは既に送信済みです" },
        { status: 400 }
      );
    }

    if (room.status !== "playing") {
      return Response.json(
        { error: "ゲームが進行中ではありません" },
        { status: 400 }
      );
    }

    // 神AIでラストスパートヒントを生成
    let hintText: string;
    try {
      hintText = await generateGodContent(
        "あなたはプレイヤーを助けるサポートAIです。",
        getLastSpurtPrompt(room.killerWord)
      );
    } catch (error) {
      console.error("ラストスパートヒント生成エラー:", error);
      return Response.json(
        { error: "AIが利用できません" },
        { status: 503 }
      );
    }

    const createdAt = Date.now();
    const systemMessage: Message = {
      messageId: `msg_${createdAt}_lastspur`,
      senderId: "god-ai",
      senderName: "神AI",
      text: `🔥 ラストスパートヒント 🔥\n${hintText}`,
      target: "god",
      type: "system",
      createdAt,
    };
    const messageRef = roomRef.collection("messages").doc(systemMessage.messageId);

    // 複数の端末から同時に呼ばれても、同じゲームのヒントは1件だけ保存する。
    const result = await adminDb.runTransaction(async (transaction) => {
      const currentDoc = await transaction.get(roomRef);
      const current = currentDoc.data() as Room | undefined;
      if (!current || current.status !== "playing" ||
        current.createdAt !== room.createdAt || current.endTime !== room.endTime) {
        return "roundChanged";
      }
      if (current.lastSpurtHintSent) return "alreadySent";

      transaction.set(messageRef, systemMessage);
      transaction.update(roomRef, { lastSpurtHintSent: true });
      return "sent";
    });

    if (result === "roundChanged") {
      return Response.json({ error: "ゲームの状態が変わりました" }, { status: 409 });
    }
    if (result === "alreadySent") {
      return Response.json({ error: "ラストスパートヒントは既に送信済みです" }, { status: 400 });
    }

    return Response.json({ success: true, hint: hintText });
  } catch (error) {
    console.error("ラストスパートエラー:", error);
    return Response.json(
      { error: "ラストスパートヒントの生成に失敗しました" },
      { status: 500 }
    );
  }
}
