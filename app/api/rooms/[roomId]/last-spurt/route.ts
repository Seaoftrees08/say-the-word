import { adminDb } from "@/lib/firebase-admin";
import { getGodModel, getLastSpurtPrompt } from "@/lib/vertex-ai";
import type { Room, Message } from "@/lib/types";

export async function POST(
  request: Request,
  { params }: { params: Promise<{ roomId: string }> }
) {
  try {
    const { roomId } = await params;

    const roomDoc = await adminDb.collection("rooms").doc(roomId).get();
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
    const model = getGodModel();
    const result = await model.generateContent(
      getLastSpurtPrompt(room.killerWord)
    );
    const hintText =
      result.response?.candidates?.[0]?.content?.parts?.[0]?.text?.trim() ||
      "最後のヒント: 答えに近づいています！";

    // システムメッセージとして保存
    const messagesRef = adminDb
      .collection("rooms")
      .doc(roomId)
      .collection("messages");

    const systemMessage: Message = {
      messageId: `msg_${Date.now()}_lastspur`,
      senderId: "god-ai",
      senderName: "神AI",
      text: `🔥 ラストスパートヒント 🔥\n${hintText}`,
      target: "god",
      type: "system",
      createdAt: Date.now(),
    };
    await messagesRef.doc(systemMessage.messageId).set(systemMessage);

    // フラグ更新
    await adminDb.collection("rooms").doc(roomId).update({
      lastSpurtHintSent: true,
    });

    return Response.json({ success: true, hint: hintText });
  } catch (error) {
    console.error("ラストスパートエラー:", error);
    return Response.json(
      { error: "ラストスパートヒントの生成に失敗しました" },
      { status: 500 }
    );
  }
}
