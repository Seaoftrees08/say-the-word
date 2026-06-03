import { adminDb } from "@/lib/firebase-admin";
import { generateKillerWord } from "@/lib/genai";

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

    // 新しいキラーワードを生成
    let killerWordData: { word: string, acceptedWords: string[] };
    try {
      killerWordData = await generateKillerWord();
    } catch (error) {
      console.error("キラーワード生成エラー:", error);
      return Response.json(
        { error: "AIが利用できません" },
        { status: 503 }
      );
    }

    // メッセージサブコレクションを全削除
    const messagesRef = adminDb
      .collection("rooms")
      .doc(roomId)
      .collection("messages");

    const messages = await messagesRef.get();
    const batch = adminDb.batch();
    messages.docs.forEach((doc) => {
      batch.delete(doc.ref);
    });

    // ルームのステータスをロビー(waiting)に戻し、ゲームの進行状況をリセット
    const roomRef = adminDb.collection("rooms").doc(roomId);
    batch.update(roomRef, {
      status: "waiting",
      endTime: null,
      killerWord: killerWordData.word,
      acceptedWords: killerWordData.acceptedWords,
      won: false,
      lastSpurtHintSent: false,
    });

    await batch.commit();

    return Response.json({ success: true });
  } catch (error) {
    console.error("リセットエラー:", error);
    return Response.json(
      { error: "ルームのリセットに失敗しました" },
      { status: 500 }
    );
  }
}
